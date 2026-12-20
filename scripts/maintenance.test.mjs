import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  auditStatus,
  verifyRelease,
  runChecks,
  service,
  protections,
  stale,
} from '../.github/maintenance/check.mjs';
import { repair, propose, packagePatch } from '../.github/maintenance/fix.mjs';
const sha = (x) => createHash('sha256').update(x).digest('hex');
test('severity thresholds distinguish a quiet audit from missing data', () => {
  const counts = {
    critical: 0,
    high: 0,
    moderate: 1,
    low: 0,
    info: 0,
    total: 1,
  };
  assert.equal(auditStatus(counts, false), true);
  assert.equal(auditStatus(counts, true), false);
  assert.equal(auditStatus({ ...counts, high: 1, moderate: 0 }, false), false);
  assert.throws(() => auditStatus({}));
});
test('an outage and a failed request do not leak the response or skip later checks', async () => {
  const output = await runChecks({
    service: async () => {
      throw Error('PRIVATE');
    },
    website: async () => false,
    other: async () => true,
  });
  assert.deepEqual(output, {
    service: 'unavailable',
    website: 'review',
    other: 'ok',
  });
  assert.ok(!JSON.stringify(output).includes('PRIVATE'));
  assert.equal(await service(async () => ({ ok: false, status: 503 })), false);
});
test('published ZIP must match the named checksum, asset hash and immutable status', () => {
  const name = 'emf-design-1.2.3.zip',
    zip = Buffer.from('sample'),
    sum = Buffer.from(sha(zip) + '  ' + name + '\n');
  const release = {
    tag_name: 'chatgpt-v1.2.3',
    immutable: true,
    assets: [
      { name, digest: 'sha256:' + sha(zip) },
      { name: 'SHA256SUMS', digest: 'sha256:' + sha(sum) },
    ],
  };
  assert.ok(verifyRelease(release, zip, sum));
  assert.ok(!verifyRelease(release, Buffer.from('changed'), sum));
  assert.ok(!verifyRelease({ ...release, immutable: false }, zip, sum));
  assert.ok(!verifyRelease(release, zip, Buffer.from('invalid')));
});
test('an unknown protection state cannot be marked healthy', () => {
  assert.equal(protections([], true), false);
  assert.ok(stale({ user: { id: 49699333 }, updated_at: '2020-01-01' }));
  assert.ok(!stale({ user: { id: 2 }, updated_at: '2020-01-01' }));
});
test('repair is idempotent and restricted to known local references', () => {
  const sample = {
    'INSTALL.md': [
      '[Support](support.md)',
      'EMF Design `1.0.0` · [GitHub marketplace](https://github.com/makhataibar/emf-design/releases/tag/claude-v1.0.0)',
      'claude plugin install emf-design --marketplace makhataibar/emf-design#claude-v1.0.0',
      'claude plugin marketplace add makhataibar/emf-design#claude-v1.0.0',
      'claude plugin marketplace add other/repo#claude-v1.0.0',
      '[other](https://example.com/x)',
    ].join('\n'),
    'SUPPORT.md': 'Support',
  };
  const changes = repair(sample, '1.0.1');
  assert.match(changes['INSTALL.md'], /\(SUPPORT.md\)/);
  const guide = changes['INSTALL.md'];
  assert.equal(guide.match(/makhataibar\/emf-design#claude-v1\.0\.1$/gm)?.length, 2);
  assert.ok(guide.includes('EMF Design `1.0.1`'));
  assert.ok(guide.includes('releases/tag/claude-v1.0.1)'));
  assert.ok(guide.includes('other/repo#claude-v1.0.0'));
  assert.match(changes['INSTALL.md'], /example.com\/x/);
  assert.deepEqual(repair({ ...sample, ...changes }, '1.0.1'), {});
});
test('existing Dependabot or maintenance work prevents duplicate writes', async () => {
  for (const path of ['worker/package-lock.json', 'worker/package.json']) {
    let writes = 0;
    const fake = {
      list: async () => [{ number: 1 }],
      files: async () => [{ filename: path }],
      create: async () => writes++,
    };
    await propose(fake, 'worker', { 'worker/package-lock.json': '{}' });
    assert.equal(writes, 0);
  }
});
import { readFileSync } from 'node:fs';
test('repeat submissions produce one deterministic draft', async () => {
  const opened = [];
  const fake = {
    list: () => opened,
    create: (ref) => opened.push({ head: { ref } }),
  };
  for (let i = 0; i < 2; i++)
    await propose(fake, 'references', { 'INSTALL.md': 'docs' });
  assert.equal(opened.length, 1);
  assert.match(
    opened[0].head.ref,
    /^makhataibar\/maintenance-references-[0-9a-f]{16}$/,
  );
});
test('maintenance accepts verified patch versions only', () => {
  function sample(version) {
    const manifest = { dependencies: { example: version } };
    const lock = {
      lockfileVersion: 3,
      packages: {
        '': manifest,
        'node_modules/example': {
          version,
          resolved:
            'https://registry.npmjs.org/example/-/example-' + version + '.tgz',
          integrity: 'sha512-' + 'A'.repeat(86) + '==',
        },
      },
    };
    return { manifest, lock };
  }
  assert.equal(
    Object.keys(packagePatch('worker', sample('1.0.0'), sample('1.0.1')))
      .length,
    2,
  );
  assert.throws(() => packagePatch('worker', sample('1.0.0'), sample('1.1.0')));
  assert.throws(() =>
    packagePatch('.github', sample('1.0.0'), sample('1.0.1')),
  );
});
test('workflow has no PR trigger and scopes write permissions to gated drafts', () => {
  const workflow = readFileSync('.github/workflows/maintenance.yml', 'utf8');
  const [read, write] = workflow.split('  drafts:');
  assert.doesNotMatch(
    workflow,
    /pull_request|workflow_run|push:|permission-workflows|permissions: write-all/,
  );
  assert.doesNotMatch(read, /: write/);
  assert.match(write, /MAINTENANCE_DRAFTS_ENABLED == 'true'/);
  assert.match(write, /github.actor_id == '27006656'/);
  assert.match(write, /github.ref == 'refs\/heads\/main'/);
  assert.match(write, /environment: maintenance/);
  assert.match(write, /permission-pull-requests: write/);
  for (const line of workflow.split('\n').filter((l) => l.includes('uses:')))
    assert.match(line, /@[0-9a-f]{40} /);
});

test('notification test needs one scheduled run number and cannot fire on a retry', () => {
  const workflow = readFileSync('.github/workflows/maintenance.yml', 'utf8');
  const job = workflow.split('  notification-test:\n')[1]?.split('\n  weekly:')[0];
  assert.ok(job);
  for (const guard of [
    "github.repository == 'makhataibar/emf-design'",
    "github.ref == 'refs/heads/main'",
    "github.event_name == 'schedule'",
    "github.event.schedule == '51 11 * * *'",
    "github.run_attempt == '1'",
    "vars.MAINTENANCE_TEST_RUN_NUMBER != ''",
    'github.run_number == vars.MAINTENANCE_TEST_RUN_NUMBER',
    "vars.MAINTENANCE_DRAFTS_ENABLED != 'true'",
    'permissions: {}',
    'exit 1',
  ]) assert.ok(job.includes(guard), guard);
  assert.doesNotMatch(job, /secrets|uses:|environment:|needs:/);
});

test('hidden exemptions require the exact owner-verified ruleset revision', async () => {
  const { verifiedRevision } = await import('../.github/maintenance/check.mjs');
  const rule = { id: 29976111, updated_at: '2026-12-19T09:40:49.541Z' };
  assert.ok(verifiedRevision(rule));
  assert.ok(!verifiedRevision({ ...rule, id: 123 }));
  assert.ok(!verifiedRevision({ ...rule, updated_at: '2026-12-19T09:40:49.542Z' }));
  assert.ok(!verifiedRevision({ id: rule.id }));
});

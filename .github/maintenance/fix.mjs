import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  readFileSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
  lstatSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkPatch } from '../dependency/policy.mjs';
import { api, list, repo, dirs, audit } from './check.mjs';

const stable = /^\d+\.\d+\.\d+$/;
const docs = [
  'INSTALL.md',
  'README.md',
  'SUPPORT.md',
  'PRIVACY.md',
  'TERMS.md',
  'CONTRIBUTING.md',
  'LICENSE',
];
const marketplace = '.claude-plugin/marketplace.json';
const listing = 'distribution/submission/listing.json';
const read = (path) => {
  assert.ok(lstatSync(path).isFile());
  return readFileSync(path, 'utf8');
};
const json = (path) => JSON.parse(read(path));
const cleanEnv = { PATH: process.env.PATH, HOME: process.env.HOME };
function command(file, args, cwd) {
  return execFileSync(file, args, {
    cwd,
    env: cleanEnv,
    timeout: 90000,
    stdio: 'pipe',
    encoding: 'utf8',
  });
}

// Only repair known public destinations. Never infer a URL from network content.
export function repair(files, version) {
  assert.match(version, stable);
  const changes = {};
  for (const file of docs) {
    if (!files[file] || file === 'LICENSE') continue;
    let next = files[file].replace(/\]\((?:\.\/)?([\w.-]+)\)/g, (raw, name) => {
      const target = docs.find((d) => d.toLowerCase() === name.toLowerCase());
      return target && files[target] && name !== target
        ? '](' + target + ')'
        : raw;
    });
    if (file === 'INSTALL.md')
      next = next
        .replace(
          /^(claude plugin (?:marketplace add|install emf-design --marketplace) makhataibar\/emf-design#claude-v)\d+\.\d+\.\d+$/gm,
          (_, prefix) => prefix + version,
        )
        .replace(/^EMF Design `\d+\.\d+\.\d+`/m, 'EMF Design `' + version + '`')
        .replace(
          /(\[GitHub marketplace\]\(https:\/\/github\.com\/makhataibar\/emf-design\/releases\/tag\/claude-v)\d+\.\d+\.\d+\)/g,
          (_, prefix) => prefix + version + ')',
        );
    if (next !== files[file]) {
      changes[file] = next;
      if (files['claude/' + file] === files[file])
        changes['claude/' + file] = next;
    }
  }
  if (files[listing]) {
    const base = 'https://github.com/' + repo + '/blob/main/';
    const values = {
      supportURL: 'SUPPORT.md',
      termsOfServiceURL: 'TERMS.md',
      privacyPolicyURL: 'PRIVACY.md',
    };
    let next = files[listing];
    for (const [key, target] of Object.entries(values)) {
      const old = JSON.parse(next).interface[key];
      if (
        files[target] &&
        typeof old === 'string' &&
        old.startsWith(base) &&
        old !== base + target &&
        !Object.keys(files).includes(old.slice(base.length))
      ) {
        next = next.replace(
          '"' + key + '": ' + JSON.stringify(old),
          '"' + key + '": ' + JSON.stringify(base + target),
        );
      }
    }
    if (next !== files[listing]) changes[listing] = next;
  }
  if (files[marketplace]) {
    const current = JSON.parse(files[marketplace]).plugins[0];
    if (
      current.name === 'emf-design' &&
      stable.test(current.version) &&
      current.version !== version
    ) {
      const next = files[marketplace].replace(
        '"version": "' + current.version + '"',
        '"version": "' + version + '"',
      );
      assert.equal(JSON.parse(next).plugins[0].version, version);
      changes[marketplace] = next;
    }
  }
  return changes;
}
function references() {
  const version = json('.claude-plugin/plugin.json').version;
  assert.match(version, stable);
  const tag = 'claude-v' + version;
  const release = list('releases').find(
    (r) => r.tag_name === tag && !r.draft && !r.prerelease,
  );
  if (!release) return {};
  const files = Object.fromEntries(
    [
      ...docs,
      listing,
      marketplace,
      ...['README', 'PRIVACY', 'TERMS', 'SUPPORT'].map(
        (k) => 'claude/' + k + '.md',
      ),
    ].map((k) => [k, read(k)]),
  );
  return repair(files, version);
}

// Resolve patches without executing package scripts. Reject broader dependency changes.
export function packagePatch(dir, before, after) {
  assert.ok(dirs.includes(dir));
  const out = {};
  for (const [field, file] of [
    ['manifest', 'package.json'],
    ['lock', 'package-lock.json'],
  ]) {
    if (JSON.stringify(before[field]) !== JSON.stringify(after[field]))
      out[dir + '/' + file] = JSON.stringify(after[field], null, 2) + '\n';
  }
  if (Object.keys(out).length) checkPatch(Object.keys(out), before, after);
  return out;
}
function patches(dir) {
  // Dependabot owns advisory-based updates. Do not turn private findings into public drafts.
  if (!audit(dir, true)) return {};
  const before = {
    manifest: json(dir + '/package.json'),
    lock: json(dir + '/package-lock.json'),
  };
  const tmp = mkdtempSync(join(tmpdir(), 'emf-maint-'));
  try {
    const target = structuredClone(before.manifest);
    let changed = false;
    for (const field of ['dependencies', 'devDependencies']) {
      for (const [name, spec] of Object.entries(target[field] ?? {})) {
        const current = before.lock.packages['node_modules/' + name].version;
        if (
          !stable.test(current) ||
          !/^[@a-z0-9][a-z0-9./_-]*$/i.test(name) ||
          !/^([~^]?)\d+\.\d+\.\d+$/.test(spec)
        )
          continue;
        const prefix = current.slice(0, current.lastIndexOf('.') + 1);
        const versions = JSON.parse(
          command(
            'npm',
            ['view', name, 'versions', '--json', '--ignore-scripts'],
            tmp,
          ),
        );
        const candidate = versions
          .filter((v) => stable.test(v) && v.startsWith(prefix))
          .sort((a, b) => Number(b.split('.')[2]) - Number(a.split('.')[2]))[0];
        if (
          !candidate ||
          Number(candidate.split('.')[2]) <= Number(current.split('.')[2])
        )
          continue;
        target[field][name] = spec.match(/^[~^]?/)[0] + candidate;
        changed = true;
      }
    }
    if (!changed) return {};
    writeFileSync(join(tmp, 'package.json'), JSON.stringify(target));
    writeFileSync(join(tmp, 'package-lock.json'), JSON.stringify(before.lock));
    command(
      'npm',
      [
        'install',
        '--ignore-scripts',
        '--package-lock-only',
        '--no-audit',
        '--no-fund',
      ],
      tmp,
    );
    if (!audit(tmp, true)) return {};
    return packagePatch(dir, before, {
      manifest: target,
      lock: json(join(tmp, 'package-lock.json')),
    });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
export async function propose(client, group, changes) {
  const paths = Object.keys(changes);
  if (!paths.length) return;
  const branch =
    'makhataibar/maintenance-' +
    group.replace('/', '-') +
    '-' +
    createHash('sha256')
      .update(JSON.stringify(changes))
      .digest('hex')
      .slice(0, 16);
  for (const pr of await client.list()) {
    if (pr.head?.ref === branch) return;
    const files = await client.files(pr.number);
    if (
      files.some(
        (f) =>
          paths.includes(f.filename) ||
          (dirs.includes(group) && f.filename.startsWith(group + '/')),
      )
    )
      return;
  }
  return client.create(branch, changes);
}
const client = {
  list: () => list('pulls?state=open'),
  files: (n) => list('pulls/' + n + '/files'),
  create(branch, changes) {
    const sha = process.env.GITHUB_SHA;
    assert.equal(api('commits/main').sha, sha);
    const prior = list('pulls?state=all&head=makhataibar:' + branch);
    if (prior.length) return;
    const tree = api('git/trees', {
      base_tree: api('git/commits/' + sha).tree.sha,
      tree: Object.entries(changes).map(([path, content]) => ({
        path,
        mode: '100644',
        type: 'blob',
        content,
      })),
    });
    const title = branch.includes('rehearsal')
      ? 'Maintenance rehearsal — close without merging'
      : branch.includes('references')
        ? 'Refresh verified EMF references'
        : 'Refresh compatible npm patches';
    const existing = list('branches').find((b) => b.name === branch);
    if (existing) {
      const head = api('git/commits/' + existing.commit.sha);
      assert.equal(head.tree.sha, tree.sha);
      assert.deepEqual(
        head.parents.map((p) => p.sha),
        [sha],
      );
    } else {
      const commit = api('git/commits', {
        message: title,
        tree: tree.sha,
        parents: [sha],
      });
      api('git/refs', { ref: 'refs/heads/' + branch, sha: commit.sha });
    }
    assert.equal(api('commits/main').sha, sha);
    const pr = api('pulls', {
      title,
      head: branch,
      base: 'main',
      draft: true,
      body: 'Routine maintenance for @makhataibar. Review the diff and required tests before merging.',
    });
    assert.equal(pr.draft, true);
  },
};
if (import.meta.main) {
  try {
    const mode = process.argv[2];
    const rehearsal = mode === 'rehearse';
    const write = mode === 'draft' || rehearsal;
    assert.ok(write || mode === 'preview');
    if (write) {
      assert.equal(process.env.GITHUB_REF, 'refs/heads/main');
      assert.equal(process.env.GITHUB_REPOSITORY, repo);
      assert.equal(
        process.env.GITHUB_EVENT_NAME,
        rehearsal ? 'workflow_dispatch' : 'schedule',
      );
      if (rehearsal) assert.equal(process.env.GITHUB_ACTOR_ID, '27006656');
      assert.equal(
        command('git', ['rev-parse', 'HEAD']).trim(),
        process.env.GITHUB_SHA,
      );
      assert.ok(process.env.GH_TOKEN);
    }
    const jobs = rehearsal
      ? [
          [
            'rehearsal',
            () => ({
              'docs/maintenance-rehearsal.md':
                'Maintenance notification test. Close without merging.\n',
            }),
          ],
        ]
      : [['references', references]];
    if (!rehearsal && (!write || new Date().getUTCDate() <= 7))
      for (const dir of dirs) jobs.push([dir, () => patches(dir)]);
    for (const [group, prepare] of jobs) {
      const changes = prepare();
      if (write) await propose(client, group, changes);
      else
        console.log(
          group,
          Object.keys(changes).length ? 'candidate' : 'no draft',
        );
    }
  } catch {
    console.error(
      'Maintenance preparation requires review. No automatic merge.',
    );
    process.exitCode = 1;
  }
}

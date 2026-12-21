import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

export const repo = 'makhataibar/emf-design';
export const dirs = ['worker', 'tools/claude'];
const base = 'https://makhataibar.github.io/emf-design/';
const digest = (data) => createHash('sha256').update(data).digest('hex');

// Capture both streams. API and audit responses never go into Actions logs.
export function api(path, body, asset = false) {
  const data = execFileSync(
    'gh',
    [
      'api',
      'repos/' + repo + '/' + path,
      ...(body ? ['--input', '-'] : []),
      ...(asset ? ['-H', 'Accept: application/octet-stream'] : []),
    ],
    {
      input: body ? JSON.stringify(body) : undefined,
      stdio: 'pipe',
      timeout: 60000,
      maxBuffer: 32 * 1024 * 1024,
    },
  );
  return asset ? data : JSON.parse(data);
}
export function list(path) {
  const rows = [];
  for (let page = 1; page <= 20; page++) {
    const batch = api(
      path + (path.includes('?') ? '&' : '?') + 'per_page=100&page=' + page,
    );
    assert.ok(Array.isArray(batch));
    rows.push(...batch);
    if (batch.length < 100) return rows;
  }
  throw Error('Incomplete pagination');
}
export function auditStatus(counts, weekly) {
  for (const k of ['high', 'critical', 'moderate', 'low', 'info', 'total'])
    assert.ok(Number.isSafeInteger(counts[k]) && counts[k] >= 0);
  assert.equal(
    counts.high + counts.critical + counts.moderate + counts.low + counts.info,
    counts.total,
  );
  return (
    !counts.critical &&
    !counts.high &&
    (!weekly || (!counts.moderate && !counts.low))
  );
}
export function audit(dir, weekly) {
  const result = spawnSync(
    'npm',
    ['audit', '--json', '--package-lock-only', '--ignore-scripts'],
    {
      cwd: dir,
      encoding: 'utf8',
      timeout: 90000,
      env: { PATH: process.env.PATH, HOME: process.env.HOME },
    },
  );
  assert.ok([0, 1].includes(result.status));
  const report = JSON.parse(result.stdout);
  assert.ok(!report.error && report.auditReportVersion === 2);
  return auditStatus(report.metadata.vulnerabilities, weekly);
}
export async function service(request = fetch) {
  async function rpc(method, params) {
    const r = await request(
      'https://emf-design-mcp.makhataibar.workers.dev/mcp',
      {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      },
    );
    if (!r.ok) return null;
    return (await r.json()).result;
  }
  const tools = (await rpc('tools/list', {}))?.tools;
  if (
    !Array.isArray(tools) ||
    tools.length !== 3 ||
    !tools.every((t) => t.annotations?.readOnlyHint === true)
  )
    return false;
  const token = '--emf-radius-table';
  const call = async (name, args) => {
    const result = await rpc('tools/call', { name, arguments: args });
    if (!result || result.isError) return null;
    return JSON.parse(result.content[0].text);
  };
  return (
    (await call('get_design_tokens', { name: token }))?.[token] === '16px' &&
    !!(await call('get_component_patterns', { component: 'table' }))
      ?.guidance &&
    (
      await call('validate_ui_styles', {
        styles: [{ property: 'border-radius', token, value: '16px' }],
      })
    )?.[0]?.matches === true
  );
}
export async function website(request = fetch, baseline = false) {
  for (const lang of ['en', 'ru', 'kk']) {
    for (const route of [
      '',
      'docs/',
      'examples/',
      'tokens/',
      'prompts/',
      ...(baseline ? [] : ['validator/', 'checklists/']),
      'start/',
      'chatgpt/',
      'claude/',
    ]) {
      const url = base + lang + '/' + route;
      const r = await request(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) return false;
      const html = await r.text();
      if (
        !html.includes('<html lang="' + lang + '">') ||
        !html.includes('rel="canonical" href="' + url + '"') ||
        (route === 'validator/' && !html.includes('id="table-radius"')) ||
        (route === 'checklists/' && !html.includes('id="checklist-run"')) ||
        (route === 'tokens/' && !html.includes('id="token-radius-table"')) ||
        (route === 'prompts/' && !html.includes('id="prompt-analyst-template"')) ||
        !html.includes(route ? 'type="search"' : 'class="hero"')
      )
        return false;
    }
  }
  for (const name of [
    'style.css',
    'variables.css',
    'search.mjs',
    'ui.mjs',
    ...(baseline ? [] : [
      'validator-ui.mjs', 'validator-core.mjs', 'validator.css',
      'practice.mjs', 'runs.mjs', 'checklist-ui.mjs', 'checklists.css',
    ]),
    'index.mjs',
    'en.vtt',
    'ru.vtt',
    'kk.vtt',
  ]) {
    const r = await request(base + name, {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok || !(await r.text()).trim()) return false;
  }
  return true;
}
// The first rollback predates the two new routes. Require a recovery receipt
// for that precise version before relaxing any daily checks.
export async function publishedWebsite(request = fetch) {
  const response = await request(base + 'emf-release.json', {
    redirect: 'error', signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) return false;
  const receipt = await response.json();
  const baseline = receipt.sha === '096a81bf9e53908cfd8c1680d6ba8709e33e625f'
    && Array.isArray(receipt.blocked) && receipt.blocked.length > 0;
  return website(request, baseline);
}
const legacy = 'claude-v1.0.0';
export function verifyRelease(release, zip, sum) {
  const match = /^(claude|chatgpt)-v(\d+\.\d+\.\d+)$/.exec(release.tag_name);
  if (!match) return false;
  const name =
    match[1] === 'claude'
      ? 'emf-design.zip'
      : 'emf-design-' + match[2] + '.zip';
  const hash = digest(zip);
  if (release.tag_name === legacy) {
    if (
      hash !==
      '8eb936e0dad3b127832c86bd12a29501158983679d5b8209e096d1bc5b36668f'
    )
      return false;
  } else if (release.immutable !== true) return false;
  return (
    release.assets.length === 2 &&
    sum.toString() === hash + '  ' + name + '\n' &&
    [
      [name, hash],
      ['SHA256SUMS', digest(sum)],
    ].every(
      ([file, h]) =>
        release.assets.find((a) => a.name === file)?.digest === 'sha256:' + h,
    )
  );
}
function releases() {
  const tags = list('tags').filter((t) =>
    /^(claude|chatgpt)-v\d+\.\d+\.\d+$/.test(t.name),
  );
  const published = list('releases').filter(
    (r) => !r.draft && !r.prerelease && /^(claude|chatgpt)-v/.test(r.tag_name),
  );
  if (
    !tags.some(
      (t) =>
        t.name === legacy &&
        t.commit.sha === '7d76f3ff2a73bcc0346f1ef58f0493e6bb0a5f7d',
    ) ||
    published.length !== tags.length
  )
    return false;
  return tags.every((t) => {
    const release = published.find((r) => r.tag_name === t.name);
    if (!release) return false;
    const load = (name) => {
      const asset = release.assets.find((a) => a.name.endsWith(name));
      assert.ok(
        asset &&
          Number.isSafeInteger(asset.id) &&
          asset.size < 32 * 1024 * 1024,
      );
      return api('releases/assets/' + asset.id, null, true);
    };
    return verifyRelease(release, load('.zip'), load('SHA256SUMS'));
  });
}
// Verified with owner access on 2026-12-19. Read-only App tokens do not
// receive bypass_actors. Any ruleset edit needs a fresh owner verification.
const reviewed = new Map([
  [29974838, '2026-12-19T09:24:18.615Z'],
  [29976111, '2026-12-19T09:40:49.541Z'],
  [29974840, '2026-12-19T09:26:15.611Z'],
  [29974841, '2026-12-19T09:08:30.810Z'],
]);
export function verifiedRevision(rule) {
  return reviewed.has(rule.id) &&
    Date.parse(rule.updated_at) === Date.parse(reviewed.get(rule.id));
}
export function protections(sets, immutable) {
  if (immutable !== true || sets.length !== 4) return false;
  const [base, review, create, lock] = sets;
  for (const rule of sets) {
    const branch = rule === base || rule === review;
    const refs = branch
      ? ['refs/heads/main']
      : ['refs/tags/claude-v**', 'refs/tags/chatgpt-v**'];
    if (
      rule.enforcement !== 'active' ||
      rule.target !== (branch ? 'branch' : 'tag') ||
      rule.conditions.ref_name.exclude.length ||
      !refs.every((r) => rule.conditions.ref_name.include.includes(r))
    )
      return false;
    if (!verifiedRevision(rule)) return false;
    if (!Object.hasOwn(rule, 'bypass_actors')) continue;
    assert.ok(Array.isArray(rule.bypass_actors));
    const mode =
      rule === review ? 'pull_request' : rule === create ? 'always' : null;
    if (
      rule.bypass_actors.length !== (mode ? 1 : 0) ||
      rule.bypass_actors.some(
        (a) =>
          a.actor_id !== 27006656 ||
          a.actor_type !== 'User' ||
          a.bypass_mode !== mode,
      )
    )
      return false;
  }
  const checks = base.rules.find(
    (r) => r.type === 'required_status_checks',
  )?.parameters;
  const pr = review.rules.find((r) => r.type === 'pull_request')?.parameters;
  return !!(
    base.rules.some((r) => r.type === 'pull_request') &&
    checks?.strict_required_status_checks_policy &&
    checks.required_status_checks.some(
      (c) => c.context === 'test' && c.integration_id === 15368,
    ) &&
    pr?.require_code_owner_review &&
    pr.dismiss_stale_reviews_on_push &&
    pr.required_approving_review_count >= 1 &&
    create.rules.some((r) => r.type === 'creation') &&
    ['update', 'deletion'].every((type) =>
      lock.rules.some((r) => r.type === type),
    )
  );
}
export const stale = (pr) =>
  pr.user.id === 49699333 &&
  Date.parse(pr.updated_at) < Date.now() - 7 * 86400000;
function pending() {
  return !list('pulls?state=open')
    .filter((p) => p.user.id === 49699333)
    .some((p) => {
      if (stale(p)) return true;
      assert.match(p.head.sha, /^[a-f0-9]{40}$/);
      const runs = api('commits/' + p.head.sha + '/check-runs?per_page=100');
      assert.equal(runs.total_count, runs.check_runs.length);
      return runs.check_runs.some((s) =>
        ['failure', 'timed_out', 'cancelled', 'action_required'].includes(
          s.conclusion,
        ),
      );
    });
}
export async function runChecks(checks) {
  const status = {};
  for (const [name, fn] of Object.entries(checks)) {
    try {
      status[name] = (await fn()) ? 'ok' : 'review';
    } catch {
      status[name] = 'unavailable';
    }
  }
  return status;
}
if (import.meta.main) {
  const mode = process.argv[2];
  assert.ok(['day', 'week', 'controls'].includes(mode));
  const checks =
    mode === 'controls'
      ? {
          protections: () =>
            protections(
              [29974838, 29976111, 29974840, 29974841].map((id) =>
                api('rulesets/' + id),
              ),
              api('immutable-releases').enabled,
            ),
        }
      : mode === 'day'
        ? { website: publishedWebsite, service }
        : { releases, pending };
  if (mode !== 'controls')
    for (const dir of dirs) checks[dir] = () => audit(dir, mode === 'week');
  const result = await runChecks(checks);
  if (!process.env.GITHUB_ACTIONS) console.log(result);
  const dashboard = 'https://github.com/' + repo + '/security/dependabot';
  const weekly =
    mode === 'week'
      ? '[Moderate](' +
        dashboard +
        '?query=is%3Aopen+severity%3Amoderate) · [Low](' +
        dashboard +
        '?query=is%3Aopen+severity%3Alow) · [Pending updates](https://github.com/' +
        repo +
        '/pulls?q=is%3Aopen+author%3Aapp%2Fdependabot)'
      : '[Security dashboard](' + dashboard + ')';
  const states = Object.values(result);
  const status = states.includes('unavailable')
    ? 'Incomplete checks. Review required.'
    : states.includes('review')
      ? 'Review required.'
      : 'Checks completed.';
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      status + '\n\n' + weekly + '\n',
    );
  if (states.some((v) => v !== 'ok')) {
    console.log(status);
    process.exitCode = 1;
  }
}

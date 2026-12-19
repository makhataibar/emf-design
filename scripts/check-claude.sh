#!/usr/bin/env bash
set -euo pipefail
profile=$(mktemp -d)
trap 'rm -rf "$profile"' EXIT
export CLAUDE_CONFIG_DIR="$profile"
claude plugin validate .claude-plugin/marketplace.json
claude plugin validate ./claude
claude plugin marketplace add "$PWD"
claude plugin install emf-design@emf-design
claude plugin list --json > "$profile/installed.json"
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
const profile = process.env.CLAUDE_CONFIG_DIR;
const installed = JSON.parse(readFileSync(join(profile,'installed.json')));
const plugin = installed.find(p=>p.id==='emf-design@emf-design');
assert.ok(plugin?.enabled);
assert.equal(plugin.version,JSON.parse(readFileSync('claude/.claude-plugin/plugin.json')).version);
const dir = realpathSync(plugin.installPath);
assert.ok(dir.startsWith(realpathSync(profile)+'/'));
for (const name of ['analyst','designer','emf-design','implement','screenshot','tokens']) {
  const file = join('skills',name,'SKILL.md');
  assert.deepEqual(readFileSync(join(dir,file)), readFileSync(join('claude',file)));
}
console.log('Verified all six installed Claude skills at '+plugin.version);
JS

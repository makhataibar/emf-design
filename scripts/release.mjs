import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function releaseFor(tag) {
  const match = /^(claude|chatgpt)-v((?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2})$/.exec(tag);
  assert.ok(match, 'Expected a stable platform tag');
  const [,platform,version] = match;
  const claude = platform === 'claude';
  const config = claude ? '.claude-plugin/plugin.json' : 'distribution/submission/version.json';
  assert.equal(version, JSON.parse(readFileSync(config)).version, 'Tag and package version differ');
  const asset = claude ? 'emf-design.zip' : 'emf-design-'+version+'.zip';
  return {asset, path: join('dist',claude ? 'claude' : 'submission',asset)};
}

export function checkRef(expected, current, onMain) {
  assert.equal(current,expected,'Release tag moved or disappeared');
  assert.ok(onMain,'Commit is not on main');
}

function checkGit(tag) {
  const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim();
  const sha = git('rev-parse','HEAD');
  assert.equal(sha,process.env.GITHUB_SHA);
  const ref = 'refs/tags/'+tag;
  // Resolve lightweight and annotated tags to their commit, even on reruns.
  const refs = new Map(git('ls-remote','origin',ref,ref+'^{}').split('\n')
    .map(line=>line.split('\t').reverse()));
  checkRef(sha,refs.get(ref+'^{}') ?? refs.get(ref),
    git('merge-base','origin/main',sha)===sha);
}

const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const sums = (hash,name) => hash+'  '+name+'\n';

export function verify(tag, dir, hash) {
  const {asset} = releaseFor(tag);
  assert.deepEqual(readdirSync(dir).sort(), ['SHA256SUMS',asset]);
  assert.equal(digest(join(dir,asset)),hash,'Unexpected ZIP digest');
  assert.equal(readFileSync(join(dir,'SHA256SUMS'),'utf8'),sums(hash,asset));
  return asset;
}

export function stage(tag,dir) {
  const {asset,path} = releaseFor(tag);
  const hash = digest(path);
  mkdirSync(dir,{recursive:true});
  copyFileSync(path,join(dir,asset));
  writeFileSync(join(dir,'SHA256SUMS'),sums(hash,asset));
  verify(tag,dir,hash);
  return hash;
}

if (import.meta.main) {
  const [mode,tag,dir,hash] = process.argv.slice(2);
  releaseFor(tag);
  checkGit(tag);
  if (mode==='stage') console.log('digest='+stage(tag,dir));
  else if (mode==='verify') console.log(verify(tag,dir,hash));
  else throw Error('Expected stage or verify');
}

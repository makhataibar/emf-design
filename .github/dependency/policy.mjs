import assert from 'node:assert/strict';
import {isDeepStrictEqual as same} from 'node:util';

const repoId=1501841826;
const isBot=user=>user?.id===49699333 && user.login==='dependabot[bot]';

export function checkSource(run,pr,commits,main) {
  assert.equal(run.workflow_id,460192292);
  assert.equal(run.path,'.github/workflows/packages.yml');
  assert.equal(run.event,'pull_request');
  assert.equal(run.conclusion,'success');
  assert.equal(pr.state,'open');
  assert.equal(pr.draft,false);
  assert.ok(isBot(pr.user));
  for (const repo of [run.head_repository,pr.head.repo,pr.base.repo]) assert.equal(repo.id,repoId);
  assert.equal(pr.base.ref,'main');
  assert.equal(pr.base.sha,main);
  assert.match(pr.head.ref,/^dependabot\/npm_and_yarn\//);
  assert.equal(run.head_branch,pr.head.ref);
  assert.equal(run.head_sha,pr.head.sha);
  assert.equal(commits.at(-1)?.sha,pr.head.sha);
  assert.ok(commits.every(c=>isBot(c.author) && c.commit.verification.verified===true));
}

function patch(oldVersion,newVersion) {
  const stable=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
  assert.match(oldVersion,stable);
  assert.match(newVersion,stable);
  const [major,minor,oldPatch]=oldVersion.split('.');
  const [nextMajor,nextMinor,nextPatch]=newVersion.split('.');
  assert.equal(major,nextMajor);
  assert.equal(minor,nextMinor);
  assert.ok(BigInt(nextPatch)>BigInt(oldPatch));
}

const keys=obj=>Object.keys(obj).sort();
function checkManifest(before,after,packages) {
  const {dependencies,devDependencies,...rest}=before;
  const {dependencies:deps,devDependencies:dev,...other}=after;
  assert.deepEqual(rest,other);
  for (const [a,b] of [[dependencies,deps],[devDependencies,dev]]) {
    if (same(a,b)) continue;
    assert.deepEqual(keys(a),keys(b));
    for (const name of keys(a)) {
      if (a[name]===b[name]) continue;
      const prefix=a[name].match(/^[~^]?/)[0];
      assert.ok(b[name].startsWith(prefix));
      const version=b[name].slice(prefix.length);
      patch(a[name].slice(prefix.length),version);
      assert.equal(packages['node_modules/'+name].version,version);
    }
  }
}

// Read JSON as data only. A package path change or an unfamiliar lock format needs a person.
export function checkPatch(files,before,after) {
  const dir=['worker','tools/claude'].find(d=>files.includes(d+'/package-lock.json'));
  assert.ok(dir && files.every(f=>[dir+'/package.json',dir+'/package-lock.json'].includes(f)));
  const {packages:old,...meta}=before.lock;
  const {packages:next,...newMeta}=after.lock;
  assert.equal(meta.lockfileVersion,3);
  assert.deepEqual(meta,newMeta);
  assert.deepEqual(keys(old),keys(next));
  checkManifest(before.manifest,after.manifest,next);
  checkManifest(old[''],next[''],next);
  for (const field of ['dependencies','devDependencies']) {
    assert.deepEqual(after.manifest[field],next[''][field]);
  }
  let count=0;
  for (const path of keys(next)) {
    if (!path || same(old[path],next[path])) continue;
    const pkg=next[path];
    patch(old[path].version,pkg.version);
    const name=path.split('node_modules/').at(-1);
    assert.equal(pkg.resolved,'https://registry.npmjs.org/'+name+'/-/'+name.split('/').at(-1)+'-'+pkg.version+'.tgz');
    assert.match(pkg.integrity,/^sha512-[A-Za-z0-9+/]{86}==$/);
    assert.ok(!pkg.link && !pkg.inBundle);
    count++;
  }
  assert.ok(count>0);
}

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkSource,checkPatch} from './policy.mjs';

export async function processRun(run,read,write) {
  assert.equal(run.actor.id,49699333);
  assert.equal(run.pull_requests.length,1);
  const number=run.pull_requests[0].number;
  assert.ok(Number.isSafeInteger(number));
  const path='pulls/'+number;
  const {jobs}=await read('actions/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs');
  const tests=jobs.filter(job=>job.name==='test');
  assert.equal(tests.length,1);
  assert.equal(tests[0].conclusion,'success');
  const pr=await read(path);
  assert.equal(run.pull_requests[0].base.sha,pr.base.sha);
  assert.ok(pr.commits>0 && pr.commits<=100 && pr.changed_files<=2);
  const commits=await read(path+'/commits?per_page=100');
  assert.equal(commits.length,pr.commits);
  checkSource(run,pr,commits,(await read('commits/main')).sha);
  const changes=await read(path+'/files?per_page=100');
  assert.equal(changes.length,pr.changed_files);
  assert.ok(changes.every(f=>f.status==='modified'));
  const files=changes.map(f=>f.filename);
  const dir=['worker','tools/claude'].find(d=>files.includes(d+'/package-lock.json'));
  assert.ok(dir);
  async function load(ref) {
    const json=async name=>{
      const file=await read('contents/'+dir+'/'+name+'?ref='+ref);
      assert.equal(file.type,'file');
      assert.equal(file.encoding,'base64');
      return JSON.parse(Buffer.from(file.content,'base64').toString());
    };
    return {manifest:await json('package.json'),lock:await json('package-lock.json')};
  }
  const sha=pr.head.sha;
  checkPatch(files,await load(pr.base.sha),await load(sha));
  const fresh=async()=>{
    const current=await read(path);
    assert.equal(current.base.sha,pr.base.sha);
    checkSource(run,current,commits,(await read('commits/main')).sha);
  };
  await fresh();
  if (!write) return;
  const review=await write(path+'/reviews','POST',{event:'APPROVE',commit_id:sha});
  assert.equal(review.state,'APPROVED');
  assert.equal(review.commit_id,sha);
  await fresh();
  const result=await write(path+'/merge','PUT',{sha});
  assert.equal(result.merged,true);
}

if (import.meta.main) {
  const {GITHUB_EVENT_PATH,GH_TOKEN,APP_TOKEN,GITHUB_REPOSITORY}=process.env;
  assert.equal(GITHUB_REPOSITORY,'makhataibar/emf-design');
  const run=JSON.parse(readFileSync(GITHUB_EVENT_PATH)).workflow_run;
  async function request(path,method='GET',body) {
    const res=await fetch('https://api.github.com/repos/makhataibar/emf-design/'+path,{
      method,redirect:'error',body:JSON.stringify(body),
      headers:{Authorization:'Bearer '+(method==='GET'?GH_TOKEN:APP_TOKEN),
        Accept:'application/vnd.github+json','Content-Type':'application/json'}
    });
    if (!res.ok) throw Error(method+' '+path+' failed with '+res.status);
    return res.json();
  }
  const apply=process.argv[2]==='apply';
  if (apply) assert.ok(APP_TOKEN);
  await processRun(run,request,apply?request:undefined);
  console.log(apply?'Approved and merged the tested patch':'Patch eligible for approval');
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPatch,checkSource} from '../.github/dependency/policy.mjs';

const sha='a'.repeat(40);
const user={id:49699333,login:'dependabot[bot]'};
const repo={id:1501841826};
const pr={state:'open',draft:false,user,head:{repo,sha,ref:'dependabot/npm_and_yarn/worker/pkg-1.0.2'},
  base:{repo,sha:'b'.repeat(40),ref:'main'},changed_files:2};
const run={head_sha:sha,head_branch:pr.head.ref,head_repository:repo,event:'pull_request',
  conclusion:'success',path:'.github/workflows/packages.yml',workflow_id:460192292};
const commit={sha,author:user,commit:{verification:{verified:true}}};

test('only a successful package run on the current signed Dependabot head qualifies',()=>{
  checkSource(run,pr,[commit],pr.base.sha);
  for (const change of [{conclusion:'failure'},{event:'push'},{head_sha:'c'.repeat(40)},
    {head_repository:{id:2}},{workflow_id:1}]) {
    assert.throws(()=>checkSource({...run,...change},pr,[commit],pr.base.sha));
  }
  for (const change of [{user:{id:1}},{draft:true},{head:{...pr.head,repo:{id:3}}},
    {base:{...pr.base,ref:'other'}}]) {
    assert.throws(()=>checkSource(run,{...pr,...change},[commit],pr.base.sha));
  }
  assert.throws(()=>checkSource(run,pr,[commit],sha));
  assert.throws(()=>checkSource(run,pr,[{...commit,author:{id:2}}],pr.base.sha));
  assert.throws(()=>checkSource(run,pr,[{...commit,commit:{verification:{verified:false}}}],pr.base.sha));
});

function fixture(version) {
  const root={dependencies:{pkg:version}};
  const entry={version,resolved:'https://registry.npmjs.org/pkg/-/pkg-'+version+'.tgz',
    integrity:'sha512-'+Buffer.alloc(64,version).toString('base64')};
  return {manifest:root,lock:{lockfileVersion:3,packages:{'':structuredClone(root),'node_modules/pkg':entry}}};
}
const files=['worker/package.json','worker/package-lock.json'];
test('allow stable npm patches including lock-only security fixes',()=>{
  checkPatch(files,fixture('1.0.1'),fixture('1.0.2'));
  checkPatch(files.map(f=>f.replace('worker','tools/claude')),fixture('1.0.1'),fixture('1.0.2'));
  const before=fixture('1.0.1'), after=fixture('1.0.2');
  for (const f of [before,after]) f.lock.packages['']=f.manifest={};
  checkPatch(files.slice(1),before,after);
});
test('leave workflow edits, mixed changes, larger updates and ambiguous lock changes for review',()=>{
  const base=fixture('1.0.1');
  for (const names of [['.github/workflows/packages.yml'],[...files,'README.md'],
    [files[0],'tools/claude/package-lock.json'],['worker/package.json']]) {
    assert.throws(()=>checkPatch(names,base,fixture('1.0.2')));
  }
  for (const v of ['1.1.0','2.0.0','1.0.2-beta','1.0.0','1.0.1']) {
    assert.throws(()=>checkPatch(files,base,fixture(v)));
  }
  for (const mutate of [
    f=>f.manifest.scripts={postinstall:'echo unexpected'},
    f=>f.lock.packages['node_modules/pkg'].resolved='https://example.com/pkg.tgz',
    f=>f.lock.packages['node_modules/other']={version:'2.0.0'},
    f=>f.lock.packages['node_modules/pkg'].version='2.0.0',
    f=>f.lock.packages[''].dependencies.pkg='1.1.0'
  ]) {
    const f=fixture('1.0.2'); mutate(f);
    assert.throws(()=>checkPatch(files,base,f));
  }
});

test('bind approval and merge to the same tested head and stop on changes',async()=>{
  const {processRun}=await import('../.github/dependency/review.mjs');
  for (const fault of ['none','changed','red','manual','dry','mixed','stale-base']) {
    const writes=[];
    const event={...run,pull_requests:[{number:9,base:{sha:fault==='stale-base'?'c'.repeat(40):pr.base.sha}}],id:7,actor:user,run_attempt:1};
    const read=async path=>{
      if (path==='pulls/9') return {...pr,commits:1,head:{...pr.head,
        sha:fault==='changed' && writes.length?'f'.repeat(40):sha}};
      if (path==='commits/main') return {sha:pr.base.sha};
      if (path.includes('/jobs')) return {jobs:[{name:'test',conclusion:fault==='red'?'failure':'success'}]};
      if (path.includes('/commits')) return [commit];
      if (path.includes('/files')) return files.map((filename,i)=>({
        filename:fault==='mixed' && !i?'.github/workflows/packages.yml':filename,status:'modified'}));
      if (path.startsWith('contents/worker/')) {
        const data=fixture(path.endsWith(sha)?'1.0.2':'1.0.1');
        const body=path.includes('-lock')?data.lock:data.manifest;
        return {type:'file',encoding:'base64',content:Buffer.from(JSON.stringify(body)).toString('base64')};
      }
      throw Error('Unexpected request '+path);
    };
    const write=async (path,method,body)=>{
      writes.push([path,method,body]);
      return {merged:true,state:'APPROVED',commit_id:sha};
    };
    if (fault==='manual') event.actor={id:3};
    const action=()=>processRun(event,read,fault==='dry'?undefined:write);
    if (['none','dry'].includes(fault)) await action();
    else await assert.rejects(action);
    assert.equal(writes.length,fault==='none'?2:fault==='changed'?1:0);
    if (writes.length) assert.deepEqual(writes[0],['pulls/9/reviews','POST',{event:'APPROVE',commit_id:sha}]);
    if (writes.length===2) assert.deepEqual(writes[1],['pulls/9/merge','PUT',{sha}]);
  }
});

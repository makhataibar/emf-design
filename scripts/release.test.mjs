import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, rmSync, appendFileSync, readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {releaseFor, stage, verify, checkRef} from './release.mjs';

const claude = JSON.parse(readFileSync('.claude-plugin/plugin.json')).version;
const chat = JSON.parse(readFileSync('distribution/submission/version.json')).version;
for (const [platform,version] of [['claude',claude],['chatgpt',chat]]) {
  test(platform+' stages only its matching ZIP and detects corruption', t => {
    const tag = platform+'-v'+version;
    const dir = mkdtempSync(join(tmpdir(),'emf-test-'));
    t.after(()=>rmSync(dir,{recursive:true,force:true}));
    const asset = platform==='claude' ? 'emf-design.zip' : 'emf-design-'+version+'.zip';
    const hash = stage(tag,dir);
    assert.deepEqual(readdirSync(dir).sort(),['SHA256SUMS',asset]);
    assert.equal(verify(tag,dir,hash),asset);
    assert.throws(()=>verify(tag,dir,'0'.repeat(64)),/digest/);
    appendFileSync(join(dir,asset),'changed');
    assert.throws(()=>verify(tag,dir,hash),/digest/);
    assert.throws(()=>releaseFor(tag+'0.1'),/tag/);
    assert.throws(()=>releaseFor(platform+'-v9'+version),/version/);
  });
}
test('refuses unstable, malformed and unrelated tags',()=>{
  for (const tag of ['v1.0.0','chatgpt-v01.2.3','claude-v1.0.0-beta','chatgpt-v1.2','claude-v1.2.3/extra'])
    assert.throws(()=>releaseFor(tag),/tag/);
});
test('requires unchanged remote tag and a commit on main',()=>{
  assert.throws(()=>checkRef('aaa','bbb',true),/moved/);
  assert.throws(()=>checkRef('aaa','aaa',false),/main/);
  checkRef('aaa','aaa',true);
});

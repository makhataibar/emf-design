import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

// Keep refs local and substitute a file-backed gh, even inside GitHub Actions.
test('dry-run both release jobs and fail closed on conflicts', t=>{
  const cwd=mkdtempSync(join(tmpdir(),'emf-local-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  for(const file of ['scripts/release.mjs','scripts/publish.sh','distribution/submission/version.json',
    '.claude-plugin/plugin.json','dist/claude','dist/submission']) {
    cpSync(resolve(file),join(cwd,file),{recursive:true});
  }
  const env={TMPDIR:tmpdir(),PATH:cwd+':'+process.env.PATH,HOME:cwd,GH_REPO:'test/local'};
  const git=(...args)=>execFileSync('git',args,{cwd,env,encoding:'utf8'}).trim();
  git('init','-q','-b','main');
  git('remote','add','origin',cwd);
  git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','--allow-empty','-qm','test');
  env.GITHUB_SHA=git('rev-parse','HEAD');
  git('update-ref','refs/remotes/origin/main',env.GITHUB_SHA);
  writeFileSync(join(cwd,'gh'),readFileSync('scripts/mock-gh.sh'),{mode:0o755});
  const publish=(extra={})=>spawnSync('bash',['scripts/publish.sh','payload'],
    {cwd,env:{...env,...extra},encoding:'utf8'});
  for(const [platform,config] of [['claude','.claude-plugin/plugin.json'],['chatgpt','distribution/submission/version.json']]) {
    const tag=platform+'-v'+JSON.parse(readFileSync(config)).version;
    env.GITHUB_REF_NAME=tag;
    git('tag',tag);
    const output=execFileSync(process.execPath,['scripts/release.mjs','stage',tag,'payload'],{cwd,env,encoding:'utf8'});
    assert.match(output,/^digest=[a-f0-9]{64}\n$/);
    env.EXPECTED_DIGEST=output.trim().slice(7);
    assert.match(publish({EXISTING:tag}).stderr,/already exists/);
    assert.ok(!existsSync(join(cwd,'published')));
    for (const fault of ['interrupted','zip','checksum','replaced']) {
      const result=publish({FAULT:fault});
      assert.notEqual(result.status,0,fault);
      assert.ok(existsSync(join(cwd,'draft')),fault);
      assert.ok(!existsSync(join(cwd,'published')),fault);
      assert.match(publish().stderr,/already exists/);
      rmSync(join(cwd,'draft'),{recursive:true});
      rmSync(join(cwd,'downloaded'),{force:true});
    }
    const ok=publish();
    assert.equal(ok.status,0,ok.stderr);
    assert.ok(existsSync(join(cwd,'published')));
    rmSync(join(cwd,'published'),{recursive:true});
    rmSync(join(cwd,'downloaded'));
    assert.notEqual(publish({FAULT:'public'}).status,0);
    rmSync(join(cwd,'published'),{recursive:true});
    rmSync(join(cwd,'downloaded'));
    git('tag','-d',tag);
    assert.match(publish().stderr,/moved or disappeared/);
    assert.ok(!existsSync(join(cwd,'published')));
    rmSync(join(cwd,'payload'),{recursive:true});
  }
});

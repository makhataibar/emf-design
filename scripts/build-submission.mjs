import assert from 'node:assert/strict';
import {execFileSync as run} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'distribution/submission');
const out = join(root, 'dist/submission');

const read = (zip, path) => run('unzip', ['-p', zip, path]);
const names = zip => run('unzip', ['-Z1', zip], {encoding:'utf8'}).trim().split('\n').sort();
const listing = JSON.parse(readFileSync(join(source, 'listing.json')));
const ui = listing.interface;

const mcpSource = join(root, 'distribution/mcp');
{
  ui.category = "Developer Tools";
  ui.longDescription = 'Look up EMF tokens, retrieve component patterns and check individual CSS values against the EMF catalog. Six bundled skills support requirements, responsive layouts, implementation and screenshot review. The remote tools use public references and do not require an EMF login.';
  ui.defaultPrompt = [
    'Fetch the current EMF spacing tokens and explain their roles.',
    'Look up the EMF dialog pattern and explain focus restoration.',
    'Validate border-radius 12px against --emf-radius-table.'
  ];
  listing.review.test_cases = JSON.parse(readFileSync(join(mcpSource,'review.json')));
  const {positive,negative} = listing.review.test_cases;
  assert.equal(positive.length,5);
  assert.equal(negative.length,3);
  for(const item of [...positive,...negative]) assert.ok(item.description && item.prompt);
  for(const item of positive) assert.ok(item.tools_triggered && item.expected_behavior);
  listing.publication = {release_notes:'Adds three read-only EMF tools for token lookup, component guidance and CSS value comparison.'};
  {
    const demo = new URL(process.env.EMF_DEMO_URL || 'https://raw.githubusercontent.com/makhataibar/emf-design/b764b2ac1814cc2a629cc286da61729f2eba9ee1/emf-design-1.1.mp4');
    assert.ok(demo.protocol === 'https:' && !demo.username && !demo.password);
    listing.review.demo_recording_url = demo.href;
  }
}
const prompts = listing.review.prompts;
const skills = ['emf-design','analyst','designer','implement','tokens','screenshot'];
assert.equal(ui.displayName, 'EMF Design');
assert.equal(ui.category, 'Developer Tools');
for (const [field,max] of [['shortDescription',30],['longDescription',4000]]) {
  assert.ok(ui[field].trim() && ui[field].length <= max);
}
assert.equal(ui.defaultPrompt.length, 3);
assert.equal(new Set(ui.defaultPrompt.map(p => p.trim().replace(/\s+/g,' '))).size, 3);
assert.ok(ui.defaultPrompt.every(p => p.trim() && !/[\r\n@]/.test(p) && p.length <= 128));
assert.equal(prompts.length, skills.length);
skills.forEach((name,i) => assert.ok(prompts[i].startsWith('Use '+name+' ') && prompts[i].length <= 4000));
const site = 'https://github.com/makhataibar/emf-design';
assert.equal(ui.websiteURL, site);
for (const [key,page] of [['supportURL','SUPPORT'],['privacyPolicyURL','PRIVACY'],['termsOfServiceURL','TERMS']]) {
  assert.equal(ui[key], site+'/blob/main/'+page+'.md');
}
// Share the plugin ID without copying Claude Directory fields into the ChatGPT schema.
const {name} = JSON.parse(readFileSync(join(root,'.claude-plugin/plugin.json')));
assert.equal(name,'emf-design');
const manifest = {
  $schema:'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
  name,
  version:JSON.parse(readFileSync(join(source,'version.json'))).version,
  description:ui.longDescription,
  extensions:{'com.openai':listing}
};
assert.match(manifest.version, /^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/);
assert.ok(!('apps' in manifest) && !('apps' in listing));
const entries = {'plugin.json':Buffer.from(JSON.stringify(manifest,null,2)+'\n'),
  'README.md':readFileSync(join(root,'README.md'))};
{
  entries['mcp.json'] = readFileSync(join(mcpSource,'mcp.json'));
  const server = JSON.parse(entries['mcp.json']).mcpServers['emf-design'];
  assert.equal(server.url, 'https://emf-design-mcp.makhataibar.workers.dev/mcp');
  assert.equal(server.extensions['com.openai'].auth.type,'none');
}
for (const page of ['SUPPORT','PRIVACY','TERMS']) {
  entries[page+'.md'] = readFileSync(join(root,page+'.md'));
}
for (const skill of skills) {
  for (const file of ['SKILL.md','references/design.md','references/variables.css']) {
    const path = 'skills/'+skill+'/'+file;
    entries[path] = readFileSync(join(root,path));
  }
}
for (const [key,size] of [['logo',512],['composerIcon',64]]) {
  const filename = 'icon-'+size+'.png';
  assert.equal(ui[key],'./assets/'+filename);
  const data = readFileSync(join(source,filename));
  assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.ok(data.length <= 5*1024*1024);
  assert.equal(data.readUInt32BE(16),size);
  assert.equal(data.readUInt32BE(20),size);
  assert.ok(!data.includes(Buffer.from('eXIf')));
  entries['assets/'+filename] = data;
}
mkdirSync(out,{recursive:true});
const temp = mkdtempSync(join(out,'.stage-'));
try {
  const zip = join(temp,'emf-design.zip');
  for (const [path,data] of Object.entries(entries)) {
    if (!path.endsWith('.png')) assert.doesNotMatch(data.toString(), /figma\.com|mb-|\/Users\/|private key|<script|emf-design\.git/i);
    mkdirSync(join(temp,path,'..'),{recursive:true});
    writeFileSync(join(temp,path),data);
  }
  run('zip',['-Xq',zip,...Object.keys(entries)],{cwd:temp,env:{PATH:process.env.PATH}});
  run('unzip',['-tq',zip]);
  assert.deepEqual(names(zip), Object.keys(entries).sort());
  for (const [path,data] of Object.entries(entries)) assert.deepEqual(read(zip,path),data);
  const filename = 'emf-design-'+manifest.version+'.zip';
  renameSync(zip,join(out,filename));

  console.log('Submission verified: 6 skills, 18 unchanged skill files, 6 review prompts, 2 PNGs, 4 listing URLs.');
} finally {
  rmSync(temp,{recursive:true,force:true});
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';

const claude = 'dist/claude/emf-design.zip';
const chatVersion = JSON.parse(readFileSync('distribution/submission/version.json')).version;
const chat = 'dist/submission/emf-design-'+chatVersion+'.zip';
const read = (zip, file) => execFileSync('unzip', ['-p',zip,file]);
const list = zip => execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).trim().split('\n');
test('both releases contain exactly the same six public skills', () => {
  const skills = ['analyst','designer','emf-design','implement','screenshot','tokens'];
  const paths = skills.flatMap(name => ['SKILL.md','references/design.md','references/variables.css'].map(file => 'skills/'+name+'/'+file));
  for (const zip of [claude,chat]) {
    const files = list(zip);
    assert.deepEqual(files.filter(f=>f.startsWith('skills/')).sort(),paths.sort());
    for (const path of paths) assert.deepEqual(read(zip,path),readFileSync(path));
    for (const file of files.filter(f=>!f.endsWith('.png'))) {
      assert.doesNotMatch(read(zip,file).toString(), /figma\.com|\/Users\/|BEGIN .*PRIVATE KEY|<script|emf-design-public/i);
    }
  }
  assert.equal(list(claude).length, 25);
  assert.equal(JSON.parse(read(claude,'.claude-plugin/plugin.json')).author.name,'Aibar Makhat');
  assert.equal(read(claude,'LICENSE').toString().trim(),readFileSync('TERMS.md','utf8').split('[Support]')[0].trim());
  assert.ok(!list(claude).includes('mcp.json'));
  assert.equal(JSON.parse(read(chat,'plugin.json')).$schema,'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  const manifest = JSON.parse(read(chat,'plugin.json'));
  assert.equal(manifest.version,chatVersion);
  const listing = manifest.extensions['com.openai'];
  assert.equal(listing.interface.displayName,'EMF Design');
  assert.equal(listing.review.test_cases.positive.length,5);
  assert.equal(listing.review.test_cases.negative.length,3);
  assert.deepEqual(read(chat,'mcp.json'),readFileSync('distribution/mcp/mcp.json'));
  assert.equal(Object.keys(JSON.parse(read(chat,'mcp.json')).mcpServers).length,1);
});
test('reviewer video matches the approved recording', () => {
  assert.equal(createHash('sha256').update(readFileSync('emf-design-1.1.mp4')).digest('hex'),
    'f6c7bad11ccaf5731024390b17fa3ed8feee7a0baccc8e3333986086308d0c65');
});

test('Claude Directory folder and ZIP exactly match the public sources', () => {
  const files = list(claude).sort();
  const folder = readdirSync('claude', {recursive:true}).filter(path => {
    const stat = lstatSync('claude/'+path);
    assert.ok(stat.isFile() || stat.isDirectory(), 'Unexpected file type: '+path);
    return stat.isFile();
  });
  assert.deepEqual(folder.sort(),files);
  for (const file of files) {
    const source = readFileSync(file);
    assert.deepEqual(read(claude,file),source,'ZIP differs: '+file);
    assert.deepEqual(readFileSync('claude/'+file),source,'Run npm run sync:claude for '+file);
  }
});

test('stable marketplace installs only the dedicated Claude package', () => {
  const catalog = JSON.parse(readFileSync('.claude-plugin/marketplace.json'));
  const plugin = JSON.parse(readFileSync('claude/.claude-plugin/plugin.json'));
  assert.equal(catalog.name, 'emf-design');
  assert.equal(catalog.plugins.length, 1);
  assert.equal(catalog.plugins[0].source, './claude');
  assert.equal(catalog.plugins[0].name, plugin.name);
  assert.equal(catalog.plugins[0].version, plugin.version);
  const guide = readFileSync('INSTALL.md','utf8');
  const source = 'makhataibar/emf-design#claude-v'+plugin.version;
  const id = plugin.name+'@'+catalog.name;
  assert.deepEqual(guide.match(/^claude plugin .+$/gm).slice(0,4), [
    'claude plugin install '+plugin.name+' --marketplace '+source,
    'claude plugin marketplace add '+source,
    'claude plugin install '+id,
    'claude plugin list',
  ]);
  assert.ok(guide.includes('EMF Design `'+plugin.version+'`'));
  assert.doesNotMatch(guide, /\/(?:plugin |emf-design:tokens|reload-plugins)/);
});

test('each packaged review scenario has its instructions and example data', () => {
  const scenarios = {
    'emf-design': ['## analyst', '## implement', '## screenshot', 'carry acceptance criteria'],
    analyst: ['Given/When/Then', 'Orchard | Draft', 'Meadow | Complete', 'clearing all selections restores both rows'],
    designer: ['keyboard order', 'two columns', 'reading order', 'validation failure'],
    implement: ['Without source files', 'integration outline', 'Reset pagination', 'localization system'],
    tokens: ['exact declaration', 'var()', '--emf-radius-table: 16px;'],
    screenshot: ['Request a redacted screenshot if absent', 'viewport', 'Never claim pixel accuracy'],
  };
  const {prompts} = JSON.parse(read(chat, 'plugin.json')).extensions['com.openai'].review;
  assert.deepEqual(prompts.map(prompt => prompt.split(' ')[1]).sort(), Object.keys(scenarios).sort());
  for (const [name, phrases] of Object.entries(scenarios)) {
    const context = ['SKILL.md', 'references/design.md', 'references/variables.css']
      .map(file => read(chat, `skills/${name}/${file}`).toString()).join('\n');
    for (const phrase of phrases) assert.ok(context.includes(phrase), `${name} is missing "${phrase}"`);
  }
});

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
const skills = ['analyst','designer','emf-design','implement','screenshot','tokens'];
test('Claude Directory skills link to fenced copies of the original CSS without shipping stylesheets', () => {
  const files = list(claude);
  assert.deepEqual(files.filter(file => file.endsWith('.css')), []);
  for (const skill of skills) {
    const base = 'skills/'+skill+'/';
    const tokens = read(claude,base+'references/variables.md').toString();
    const css = tokens.match(/^```css\n([\s\S]*?)^```$/m)?.[1];
    assert.equal(css,readFileSync(base+'references/variables.css','utf8'),skill);
    assert.match(read(claude,base+'SKILL.md').toString(), /\]\(references\/variables\.md\)/);
    assert.match(read(claude,base+'references/design.md').toString(), /\]\(variables\.md\)/);
  }
});

test('both releases contain the same six public skills and design guidance', () => {
  for (const zip of [claude,chat]) {
    const tokens = zip === claude ? 'references/variables.md' : 'references/variables.css';
    const paths = skills.flatMap(name => ['SKILL.md','references/design.md',tokens].map(file => 'skills/'+name+'/'+file));
    const files = list(zip);
    assert.deepEqual(files.filter(f=>f.startsWith('skills/')).sort(),paths.sort());
    for (const path of paths) {
      if (zip === claude && path.endsWith('/variables.md')) continue;
      const packaged = read(zip,path).toString();
      const original = zip === claude ? packaged.replaceAll('variables.md)', 'variables.css)') : packaged;
      assert.equal(original,readFileSync(path,'utf8'),path);
    }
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
test('the Claude listing preserves the EMF name and points reviewers to the public policies', () => {
  const plugin = JSON.parse(read(claude,'.claude-plugin/plugin.json'));
  const submission = JSON.parse(read(chat,'plugin.json'));
  const listing = submission.extensions['com.openai'].interface;
  assert.equal(plugin.displayName,listing.displayName);
  assert.equal(plugin.privacyPolicyUrl,listing.privacyPolicyURL);
  assert.equal(plugin.supportUrl,listing.supportURL);
  assert.equal(plugin.termsOfServiceUrl,listing.termsOfServiceURL);
  assert.equal(plugin.repository,listing.websiteURL);
  assert.deepEqual(Object.keys(submission).sort(),['$schema','description','extensions','name','version']);
});

test('reviewer video matches the approved recording', () => {
  assert.equal(createHash('sha256').update(readFileSync('emf-design-1.1.mp4')).digest('hex'),
    'f6c7bad11ccaf5731024390b17fa3ed8feee7a0baccc8e3333986086308d0c65');
});

test('Claude Directory folder matches the ZIP and public metadata', () => {
  const files = list(claude).sort();
  const folder = readdirSync('claude', {recursive:true}).filter(path => {
    const stat = lstatSync('claude/'+path);
    assert.ok(stat.isFile() || stat.isDirectory(), 'Unexpected file type: '+path);
    return stat.isFile();
  });
  assert.deepEqual(folder.sort(),files);
  for (const file of files) {
    const packaged = read(claude,file);
    if (!file.startsWith('skills/')) assert.deepEqual(packaged,readFileSync(file),'ZIP differs: '+file);
    assert.deepEqual(readFileSync('claude/'+file),packaged,'Run npm run sync:claude for '+file);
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

function checkProjects(prompt, design) {
  const rows = design.split('\n').map(line => line.split('|').map(cell => cell.trim()));
  // Ignore connecting words, but keep sentence boundaries and the order of names and statuses.
  const facts = prompt.match(/\b(?:Orchard|Meadow|Draft|Complete)\b|[.!?]/gi) ?? [];
  for (const [project, status] of [['Orchard', 'Draft'], ['Meadow', 'Complete']]) {
    assert.ok(rows.some(([, name, state]) => name === project && state === status),
      'Missing reference row for ' + project);
    const index = facts.findIndex(word => word.toLowerCase() === project.toLowerCase());
    assert.ok(index >= 0 && facts[index + 1]?.toLowerCase() === status.toLowerCase(),
      project + ' must have status ' + status);
  }
}

test('each packaged review scenario has its instructions and example data', () => {
  const scenarios = {
    'emf-design': ['## analyst', '## implement', '## screenshot', 'carry acceptance criteria'],
    analyst: ['Given/When/Then', 'clearing all selections restores both rows'],
    designer: ['keyboard order', 'two columns', 'reading order', 'validation failure'],
    implement: ['Without source files', 'integration outline', 'Reset pagination', 'localization system'],
    tokens: ['exact declaration', 'var()', '--emf-radius-table: 16px;'],
    screenshot: ['Request a redacted screenshot if absent', 'viewport', 'Never claim pixel accuracy'],
  };
  const sharedTerms = {
    'emf-design': [/\bStudio\s+Alpha\b/i],
    analyst: [/\bStudio\s+Alpha\b/i],
    designer: [/\bOrchard\b/i, /\bEdit project\b/i],
    implement: [/\bstatus\b/i, /\bpagination\b/i],
    tokens: [/\btable\b/i, /\bradius\b/i],
    screenshot: [/\bMeadow\b/i],
  };
  const {prompts} = JSON.parse(read(chat, 'plugin.json')).extensions['com.openai'].review;
  const bySkill = new Map(prompts.map(prompt => [prompt.split(/\s+/)[1], prompt]));
  assert.equal(bySkill.size, prompts.length, 'duplicate review prompt');
  assert.deepEqual([...bySkill.keys()].sort(), Object.keys(scenarios).sort());
  for (const [name, phrases] of Object.entries(scenarios)) {
    const prompt = bySkill.get(name);
    const load = file => read(chat, 'skills/' + name + '/' + file).toString();
    const design = load('references/design.md');
    for (const term of sharedTerms[name]) {
      assert.match(prompt, term, name + ' prompt is missing ' + term);
      assert.match(design, term, name + ' reference is missing ' + term);
    }
    if (name === 'analyst') checkProjects(prompt, design);
    const context = [load('SKILL.md'), design, load('references/variables.css')].join('\n');
    for (const phrase of phrases) assert.ok(context.includes(phrase), `${name} is missing "${phrase}"`);
  }
});

test('analyst scenario checks project and status together, independent of sentence order', () => {
  const design = read(chat, 'skills/analyst/references/design.md').toString();
  const verify = prompt => checkProjects(prompt, design);
  assert.doesNotThrow(() => verify('Meadow: Complete. Orchard is currently Draft.'));
  assert.throws(() => verify('Birch is Draft and Meadow is Complete.'), /Orchard/);
  assert.throws(() => verify('Orchard is Complete and Meadow is Draft.'), /Orchard/);
});

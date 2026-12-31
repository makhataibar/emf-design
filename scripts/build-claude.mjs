import {dirname, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';

const files = ['.claude-plugin/plugin.json','LICENSE','README.md','SUPPORT.md','PRIVACY.md','TERMS.md','icon.svg'];
for (const name of ['analyst','designer','emf-design','implement','screenshot','tokens']) {
  for (const file of ['SKILL.md','references/design.md','references/variables.css']) {
    files.push('skills/'+name+'/'+file);
  }
}
function checkPath(path) {
  for (let part=path; part!=='.'; part=dirname(part)) {
    if (lstatSync(part,{throwIfNoEntry:false})?.isSymbolicLink()) {
      throw new Error('Refusing to follow a symlink: '+part);
    }
  }
}

// Build from the source files even when the tracked Directory folder is stale.
const sync = process.argv.includes('--sync');
mkdirSync('dist/claude',{recursive:true});
const stage = mkdtempSync('dist/claude/.build-');
try {
  const entries = [];
  for (const file of files) {
    checkPath(file);
    // Community Directory plugins can include CSS examples in Markdown.
    const entry = file.replace(/variables\.css$/, 'variables.md');
    const staged = stage+'/'+entry;
    mkdirSync(dirname(staged),{recursive:true});
    if (file.startsWith('skills/')) {
      const source = readFileSync(file,'utf8');
      const content = file.endsWith('.css')
        ? '# EMF design tokens\n\n```css\n'+source+'```\n'
        : source.replaceAll('variables.css)', 'variables.md)');
      writeFileSync(staged,content);
    } else {
      copyFileSync(file,staged);
    }
    entries.push(entry);
    if (sync) {
      const target = 'claude/'+entry;
      checkPath(target);
      mkdirSync(dirname(target),{recursive:true});
      copyFileSync(staged,target);
    }
  }
  const zip = resolve(stage,'emf-design.zip');
  execFileSync('zip',['-Xq',zip,...entries],{cwd:stage,env:{PATH:process.env.PATH}});
  execFileSync('unzip',['-tq',zip]);
  renameSync(zip,'dist/claude/emf-design.zip');
} finally {
  rmSync(stage,{recursive:true,force:true});
}

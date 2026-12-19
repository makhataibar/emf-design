import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, renameSync, rmSync} from 'node:fs';

const files = ['.claude-plugin/plugin.json','LICENSE','README.md','SUPPORT.md','PRIVACY.md','TERMS.md','icon.svg'];
for (const name of ['analyst','designer','emf-design','implement','screenshot','tokens']) {
  for (const file of ['SKILL.md','references/design.md','references/variables.css']) {
    files.push('skills/'+name+'/'+file);
  }
}
mkdirSync('dist/claude',{recursive:true});
const stage = mkdtempSync('dist/claude/.build-');
try {
  const zip = stage+'/emf-design.zip';
  execFileSync('zip',['-Xq',zip,...files],{env:{PATH:process.env.PATH}});
  execFileSync('unzip',['-tq',zip]);
  renameSync(zip,'dist/claude/emf-design.zip');
} finally {
  rmSync(stage,{recursive:true,force:true});
}

import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
const css = readFileSync('../skills/tokens/references/variables.css','utf8');
const tokens = Object.fromEntries([...css.matchAll(/(--emf-[\w-]+): ([^;]+);/g)].map(([,key,value])=>[key,value]));
if (Object.keys(tokens).length !== 31) throw Error('Review token changes before release');
await build({entryPoints:['server.ts'],bundle:true,format:'esm',platform:'browser',
  conditions:['workerd','browser'],target:'es2022',minify:true,outfile:'dist/index.js',
  external:['node:*'],define:{PUBLIC_TOKENS:JSON.stringify(tokens)}});

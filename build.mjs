import {build} from 'esbuild'; import {readFileSync as r,writeFileSync as w} from 'node:fs';
const o=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',minify:true,target:'es2022',write:false,legalComments:'none'});
const js=o.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
w('index.html',r('src/index.html','utf8').replace('/*CSS*/',()=>r('src/style.css','utf8')).replace('/*JS*/',()=>js)); console.log('index.html',(js.length/1024|0)+' KB of script');

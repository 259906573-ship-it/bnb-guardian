import { mkdirSync, rmSync, cpSync, copyFileSync, writeFileSync } from 'node:fs';
rmSync('dist-pages',{recursive:true,force:true});
mkdirSync('dist-pages',{recursive:true});
cpSync('dist-web','dist-pages',{recursive:true});
copyFileSync('dist-worker/worker.js','dist-pages/_worker.js');
writeFileSync('dist-pages/_routes.json',JSON.stringify({version:1,include:['/*'],exclude:[]})+'\n');
console.log('Pages advanced-mode artifact prepared locally. Nothing deployed.');

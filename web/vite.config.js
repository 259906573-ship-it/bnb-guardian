import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const root=fileURLToPath(new URL('.',import.meta.url));
const outDir=fileURLToPath(new URL('../dist-web/',import.meta.url));
const guides=['API_REFERENCE.md','TRANSACTION_PRECHECK.md','MCP_INTEGRATION.md','AGENT_ID_INTEGRATION.md','SECURITY_SCORING.md','USER_GUIDE_EN.md','USER_GUIDE_CN.md','DEVELOPER_QUICKSTART.md'];
const bundledNotices=[
  'ethers/LICENSE.md','@adraffy/ens-normalize/LICENSE','@noble/curves/LICENSE','@noble/hashes/LICENSE',
  'aes-js/LICENSE.txt','tslib/LICENSE.txt','tslib/CopyrightNotice.txt','ws/LICENSE','@fontsource-variable/geist/LICENSE'
];
export default defineConfig({
  root, envPrefix:'AG_PUBLIC_',
  build:{outDir,emptyOutDir:true},
  plugins:[{name:'public-interface-documents',async closeBundle(){
    await mkdir(outDir+'guide',{recursive:true});
    const notices=await Promise.all(bundledNotices.map(async name=>
      name+'\n\n'+await readFile(new URL('../node_modules/'+name,import.meta.url),'utf8')));
    notices.push(await readFile(new URL('../docs/QR_CODE_NOTICE.txt',import.meta.url),'utf8'));
    await Promise.all([
      ...guides.map(name=>copyFile(new URL('../docs/'+name,import.meta.url),outDir+'guide/'+name)),
      writeFile(outDir+'guide/THIRD_PARTY_NOTICES.txt',notices.join('\n\n')),
      copyFile(new URL('../scripts/examples/agent-integration.mjs',import.meta.url),outDir+'guide/agent-integration.mjs')
    ]);
  }}]
});

import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { copyFile, mkdir } from 'node:fs/promises';

const root=fileURLToPath(new URL('.',import.meta.url));
const outDir=fileURLToPath(new URL('../dist-web/',import.meta.url));
const guides=['API_REFERENCE.md','TRANSACTION_PRECHECK.md','MCP_INTEGRATION.md','AGENT_ID_INTEGRATION.md','SECURITY_SCORING.md'];
export default defineConfig({
  root, envPrefix:'AG_PUBLIC_',
  build:{outDir,emptyOutDir:true},
  plugins:[{name:'public-interface-documents',async closeBundle(){
    await mkdir(outDir+'guide',{recursive:true});
    await Promise.all([
      ...guides.map(name=>copyFile(new URL('../docs/'+name,import.meta.url),outDir+'guide/'+name)),
      copyFile(new URL('../scripts/examples/agent-integration.mjs',import.meta.url),outDir+'guide/agent-integration.mjs')
    ]);
  }}]
});

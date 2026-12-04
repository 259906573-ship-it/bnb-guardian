import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const live='http://127.0.0.1:18841';
const demo='http://127.0.0.1:18842';
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || (existsSync(chrome)?chrome:undefined);
export default defineConfig({
 testDir:'test/web',fullyParallel:false,workers:1,timeout:90000,retries:0,reporter:'list',
 use:{baseURL:demo,viewport:{width:1440,height:1000},browserName:'chromium',launchOptions:{executablePath},
  trace:'retain-on-failure',screenshot:'only-on-failure',acceptDownloads:true},
 webServer:[
  {command:'node src/server.js',url:live+'/v1/ui/config',timeout:90000,reuseExistingServer:false,
   env:{PORT:'18841',HOST:'127.0.0.1',PUBLIC_BASE_URL:live,LOCAL_DB_PATH:'work/phase56/browser.sqlite',AGENT_SECURITY_MODE:'mainnet',
     AGENT_MAINNET_RPC_URL:process.env.AGENT_MAINNET_RPC_URL||'https://bsc-rpc.publicnode.com',
     RPC_URL:process.env.RPC_URL||'https://data-seed-prebsc-1-s1.bnbchain.org:8545',AI_PROVIDER:'',AGENT_GUARDIAN_REGISTRY_ADDRESS:''}},
  {command:'node scripts/web/demo-server.js',url:demo+'/v1/ui/config',timeout:90000,reuseExistingServer:false,env:{DEMO_PORT:'18842'}}
 ]
});

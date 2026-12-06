import { test,expect } from '@playwright/test';
import { existsSync,mkdirSync,readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const live='http://127.0.0.1:18841';
const demo='http://127.0.0.1:18842';
const screenshotDir=fileURLToPath(new URL('../../work/phase56/screenshots/',import.meta.url));
mkdirSync(screenshotDir,{recursive:true});
const reportPath=fileURLToPath(new URL('../../work/phase03-live-report.json',import.meta.url));
const observed=existsSync(reportPath)?JSON.parse(readFileSync(reportPath,'utf8')):null;
const holder=process.env.LIVE_AGENT_ADDRESS??observed?.walletAddress;
const name=process.env.LIVE_AGENT_NAME??observed?.agentIdentity?.agentName;
const publicSample='0x000000000000000000000000000000000000dEaD';
const capture=(page,name)=>page.screenshot({path:screenshotDir+name+'.png',fullPage:true,animations:'disabled'});
const scope=(page)=>page.getByRole('main');

async function open(page,url){
 const runtime=page.waitForResponse(response=>response.url().endsWith('/v1/ui/config')&&response.ok());
 const response=await page.goto(url);
 expect(response?.ok(),url).toBeTruthy();
 await runtime;
}
async function go(page,label){
 await page.getByRole('link',{name:label,exact:true}).first().click();
}
async function noOverflow(page,detail){
 const measurements=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}));
 expect(measurements.content,detail).toBeLessThanOrEqual(measurements.viewport+1);
}

test('desktop landing and actual favicon/PWA assets hold CSP and branding',async({page})=>{
 await open(page,live);
 await expect(scope(page).getByRole('heading',{level:1})).toContainText('Every AI Agent');
 await expect(scope(page).getByText('Trust your Agent. Verify its actions.')).toBeVisible();
 await expect(page.getByRole('link',{name:'Start Security Scan',exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'Explore Developer API',exact:true}).first()).toBeVisible();
 await page.locator('.hero-mascot').evaluate(img=>img.decode());
 expect(await page.locator('.hero-mascot').evaluate(img=>img.complete&&img.naturalWidth>500)).toBeTruthy();
 const headers=await (await page.request.get(live+'/',{headers:{Accept:'text/html'}})).headers();
 expect(headers['content-security-policy']).toContain("script-src 'self'");
 expect(headers['content-security-policy']).not.toContain("'unsafe-inline'");
 expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
 expect(await page.locator('link[rel=icon]').getAttribute('href')).toBe('/media/icon-32.png');
 const manifest=await(await page.request.get(live+'/manifest.webmanifest')).json();
 expect(manifest.display).toBe('standalone');
 expect(manifest.icons.map(x=>x.sizes)).toEqual(['192x192','512x512']);
 for(const icon of manifest.icons)expect((await page.request.get(live+icon.src)).ok()).toBeTruthy();
 await expect.poll(()=>page.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>Boolean(r?.active)))).toBeTruthy();
 await capture(page,'01-desktop-landing');
});

test('Agent discovery is crawlable and serves the frozen Chain 56 ABI and machine resources',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const docs=await page.goto(live+'/agents');
 expect(docs.ok()).toBeTruthy();
 await expect(page.getByRole('heading',{name:'Agent Security on BNB Chain'})).toBeVisible();
 await noOverflow(page,'Agent access on mobile');
 const manifest=await page.request.get(live+'/agent.json');
 expect(manifest.headers()['content-type']).toContain('application/json');
 const data=await manifest.json();
 expect(data.contract.chainId).toBe(56);
 expect(data.contract.address).toBe('0xDCe03257Eb55071257a64a5ba255563dE8d566f9');
 expect(data.fees.reads.networkFeeWei).toBe('0');
 expect(data.mcp.tools.every(tool=>tool.annotations.readOnlyHint)).toBe(true);
 for(const route of ['/llms.txt','/SKILL.md']){
  const response=await page.request.get(live+route);
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toContain('text/plain');
  expect(await response.text()).toContain('BNB Chain');
 }
 const abi=await (await page.request.get(live+new URL(data.contract.abi).pathname)).json();
 expect(abi.find(item=>item.name==='hasAgentId').stateMutability).toBe('view');
 expect(data.contract.verification.sourcify).toBe('exact_match');
 const guide=await page.request.get(live+new URL(data.links.registryIntegrationGuide).pathname);
 expect(guide.ok()).toBeTruthy();
 expect(await guide.text()).toContain('0.00003405518358193 BNB');
});

test('live Verify accepts address and official name association, then scans the same real holder',async({page})=>{
 test.skip(!holder,'A public Chain 56 Agent ID holder address is required for live verification');
 await open(page,live+'/verify');
 await page.locator('#lookup').fill('not-an-address');
 await scope(page).getByRole('button',{name:'Verify identity',exact:true}).click();
 await expect(scope(page).getByRole('alert')).toContainText('valid BSC address');
 await page.locator('#lookup').fill(holder);
 await scope(page).getByRole('button',{name:'Verify identity',exact:true}).click();
 await expect(scope(page).getByText('VERIFIED',{exact:true}).first()).toBeVisible({timeout:25000});
 await expect(scope(page).getByRole('button',{name:'Copy address',exact:true})).toHaveAttribute('data-copy',new RegExp(holder,'i'));
 if(name){
  await page.locator('#lookup').fill(name);
  await scope(page).getByRole('button',{name:'Verify identity',exact:true}).click();
  await expect(scope(page).getByText('REGISTERED NAME',{exact:true})).toBeVisible({timeout:25000});
  await expect(scope(page).locator('.result-panel a[href*="bscscan.com/address/"]').first()).not.toHaveAttribute('href',new RegExp(holder,'i'));
  await page.locator('#corroborate').fill(holder);
  await scope(page).getByRole('button',{name:'Verify identity',exact:true}).click();
  await expect(scope(page).getByText('VERIFIED',{exact:true}).first()).toBeVisible({timeout:25000});
 }
 await go(page,'Start Security Scan');
 await expect(page).toHaveURL(live+'/scan');
 await page.locator('#address').fill(holder);
 await scope(page).getByRole('button',{name:'Run Security Scan',exact:true}).click();
 await expect(scope(page).getByRole('heading',{name:'Assets',exact:true})).toBeVisible({timeout:28000});
 await expect(scope(page).getByText('Insufficient Coverage',{exact:true}).first()).toBeVisible();
 await expect(scope(page).getByText('BNB Smart Chain · Mainnet',{exact:true})).toBeVisible();
 const download=page.waitForEvent('download');
 await scope(page).getByRole('button',{name:'Download JSON',exact:true}).click();
 const file=await download;
 expect(file.suggestedFilename()).toBe('agent-guardian-report.json');
 const data=JSON.parse(readFileSync(await file.path(),'utf8'));
 expect(data.chainId).toBe(56);
 expect(data.securityScore).toBeNull();
 expect(data.assets.map(asset=>asset.symbol)).toEqual(['BNB','WBNB','USDT','USDC']);
 expect(data.reportHash).toMatch(/^0x[0-9a-f]{64}$/);
 await capture(page,'03-security-scan');
});

test('RPC failure shows retry; untrusted runtime fields render as text',async({page})=>{
 await open(page,live+'/verify');
 let hits=0;
 const text='<img src=x onerror=window.__injected=true>';
 await page.route('**/v1/agent/verify?*',async route=>{
  hits++;
  if(hits===1){await route.fulfill({status:503,json:{error:'RPC_UNAVAILABLE'}});return;}
  await route.fulfill({status:200,json:{agentName:text,address:publicSample,verificationStatus:'verified_holder',hasAgentId:true,
   sourceContract:'javascript:window.__injected=true',chainId:56,blockNumber:123,checkedAt:'2026-12-04T00:00:00.000Z'}});
 });
 await page.locator('#lookup').fill(publicSample);
 await scope(page).getByRole('button',{name:'Verify identity',exact:true}).click();
 await expect(scope(page).getByRole('alert')).toContainText('RPC unavailable');
 await scope(page).getByRole('button',{name:'Retry',exact:true}).click();
 await expect(scope(page).getByText(text,{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>window.__injected)).toBeUndefined();
 await expect(scope(page).locator('a[href^="javascript:"]')).toHaveCount(0);
 expect(hits).toBe(2);
});

test('browser aborts a slow query and coalesces duplicate submissions',async({page})=>{
 await page.addInitScript(()=>{
  const set=window.setTimeout;
  window.setTimeout=(fn,ms,...args)=>set(fn,ms===24000?200:ms,...args);
 });
 await open(page,live+'/verify');
 let calls=0;
 await page.route('**/v1/agent/verify?*',async route=>{
  calls++;
  await new Promise(resolve=>setTimeout(resolve,700));
  try{await route.fulfill({status:200,json:{verificationStatus:'no_agent_id',address:publicSample,hasAgentId:false}});}catch{}
 });
 await page.locator('#lookup').fill(publicSample);
 const submit=scope(page).getByRole('button',{name:'Verify identity',exact:true});
 await submit.click();
 await submit.click();
 await expect(scope(page).getByRole('alert')).toContainText('timed out');
 expect(calls).toBe(1);
});

test('local browser dashboard, passport, policy and three precheck decisions with real local Registry',async({page,request})=>{
 await open(page,demo+'/dashboard');
 await expect(scope(page).getByText('Insufficient Coverage',{exact:true})).toBeVisible({timeout:20000});
 await expect(scope(page).getByText('Active Approvals',{exact:true})).toBeVisible();
 await expect(page.locator('.environment-strip')).toContainText('LOCAL DEMO');
 await capture(page,'02-desktop-dashboard');
 for(const width of [375,390,768,1024,1440]){await page.setViewportSize({width,height:844});await noOverflow(page,'local dashboard with full address at '+width);}
 await page.setViewportSize({width:390,height:844});
 await capture(page,'08-mobile-dashboard');
 await page.setViewportSize({width:1440,height:1000});
 await go(page,'Security Scan');
 await scope(page).getByRole('button',{name:'Load seeded demo report',exact:true}).click();
 const risk=scope(page).locator('.finding summary').filter({hasText:'Policy not registered'});
 await expect(risk).toBeVisible();
 await risk.click();
 await expect(risk.locator('..')).toHaveAttribute('open','');
 await expect(scope(page).getByText('No policy was found.',{exact:false}).first()).toBeVisible();
 await go(page,'Passport');
 await scope(page).getByRole('button',{name:'Load demo registered report',exact:true}).click();
 await expect(scope(page).getByText('Self-reported',{exact:true}).first()).toBeVisible({timeout:12000});
 await scope(page).getByRole('button',{name:'Verify report hash',exact:true}).click();
 await expect(scope(page).getByText('Report matches the on-chain hash.',{exact:true})).toBeVisible();
 await scope(page).getByRole('button',{name:'Update parameters',exact:true}).click();
 await expect(scope(page).getByText('Unsigned draft',{exact:true})).toBeVisible();
 await expect(scope(page).locator('.draft pre')).toContainText('updatePassport');
 const share=page.waitForEvent('download');
 await scope(page).getByRole('button',{name:'Download share card',exact:true}).click();
 await (await share).saveAs(screenshotDir+'passport-share-1200x630.png');
 const image=readFileSync(screenshotDir+'passport-share-1200x630.png');
 expect(image.readUInt32BE(16)).toBe(1200);
 expect(image.readUInt32BE(20)).toBe(630);
 await capture(page,'04-passport');
 await go(page,'Policy');
 await scope(page).getByRole('button',{name:'Read policy',exact:true}).click();
 await scope(page).getByText('Advanced Details',{exact:true}).click({timeout:12000});
 await expect(scope(page).getByText('PASS',{exact:true}).first()).toBeVisible({timeout:12000});
 await expect(scope(page).getByText('Registered Policy — Not Wallet-Enforced',{exact:true})).toBeVisible();
 await page.locator('#policyName').fill('Demo session policy');
 await page.locator('#single').fill('0.000001');
 await page.locator('#daily').fill('0.00001');
 await scope(page).getByRole('button',{name:'Calculate hash',exact:true}).click();
 await expect(scope(page).locator('.draft pre')).toContainText('"policyHash": "0x');
 await scope(page).getByRole('button',{name:'Update parameters',exact:true}).click();
 await expect(scope(page).locator('.draft pre')).toContainText('updatePolicy');
 await capture(page,'05-policy');
 await go(page,'Precheck');
 await scope(page).getByRole('button',{name:'Finite approval',exact:true}).click();
 await expect(scope(page).locator('.decision-intro')).toContainText('ALLOW',{timeout:12000});
 await expect(scope(page).getByText('Human approval required',{exact:true})).toBeVisible();
 await scope(page).getByRole('button',{name:'Unlimited approval',exact:true}).click();
 await expect(scope(page).locator('.decision-intro')).toContainText('DENY',{timeout:12000});
 await expect(scope(page).getByText('Unlimited allowance',{exact:true})).toBeVisible();
 await capture(page,'06-precheck-deny');
 await page.getByRole('button',{name:'中文',exact:true}).click();
 await expect(scope(page).getByRole('heading',{name:'交易预检查',exact:true})).toBeVisible();
 await expect(scope(page).getByText('有已检查规则明确拒绝该提案。请在签名前停止。')).toBeVisible();
 await capture(page,'09-chinese-interface');
 await page.getByRole('button',{name:'EN',exact:true}).click();
 await scope(page).getByRole('button',{name:'Daily data unavailable',exact:true}).click();
 await expect(scope(page).locator('.decision-intro')).toContainText('UNKNOWN',{timeout:12000});
 await expect(scope(page).getByText('Complete daily BNB spending evidence is unavailable.').first()).toBeVisible();
 const conf=await(await request.get(demo+'/v1/ui/config')).json();
 const response=await request.post(demo+'/mcp',{data:{jsonrpc:'2.0',id:7,method:'tools/call',params:{name:'agent_transaction_precheck',arguments:conf.demo.cases.unlimited}}});
 expect(response.ok()).toBeTruthy();
 const answer=(await response.json()).result.structuredContent;
 expect(answer.decision).toBe('DENY');
 expect(answer.broadcast).toBe(false);
});

test('mainnet shows undeployed Registry and local presets cannot impersonate a live result',async({page})=>{
 await open(page,live+'/passport');
 await expect(scope(page).getByText('Not Deployed',{exact:true}).first()).toBeVisible();
 await page.locator('#address').fill(publicSample);
 await scope(page).getByRole('button',{name:'Read passport',exact:true}).click();
 await expect(scope(page).getByText('The active network has no verified registry for call preparation.')).toBeVisible();
 await expect(scope(page).getByRole('button',{name:'Registration parameters',exact:true})).toBeDisabled();
 await go(page,'Precheck');
 await scope(page).getByRole('button',{name:'Unknown contract',exact:true}).click();
 await expect(scope(page).locator('.decision-panel')).toContainText('DENY');
 await expect(scope(page).locator('.decision-intro')).toHaveCount(0);
 await expect(scope(page).getByText('RECORDED LOCAL DEMO · CHAIN 31337')).toBeVisible();
 await scope(page).locator('#walletAddress').fill(publicSample);
 await expect(scope(page).locator('.decision-intro')).toHaveCount(0);
 await scope(page).getByRole('button',{name:'Simple',exact:true}).click();
 await scope(page).locator('#transaction-method').selectOption('APPROVE');
 await expect(scope(page).locator('#transaction-token')).toBeVisible();
 await expect(scope(page).getByLabel('Unlimited approval',{exact:true})).toBeVisible();
});

test('developer page copies a real MCP request and provides the official CLI flow',async({page,context,request})=>{
 await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:live});
 await open(page,live+'/developers');
 await expect(scope(page).getByRole('heading',{name:'Developers',exact:true})).toBeVisible();
 await scope(page).getByRole('button',{name:'Copy MCP request',exact:true}).click();
 const captured=JSON.parse(await page.evaluate(()=>navigator.clipboard.readText()));
 expect(captured.params.name).toBe('agent_transaction_precheck');
 expect(captured.params.arguments.data).toMatch(/^0x095ea7b3/);
 expect(captured.params.arguments.chainId).toBe(56);
 const rpc=await request.post(live+'/mcp',{data:captured});
 expect(rpc.ok()).toBeTruthy();
 const review=(await rpc.json()).result.structuredContent;
 expect(['DENY','UNKNOWN']).toContain(review.decision);
 expect(review.broadcast).toBe(false);
 await expect(scope(page).getByText('Enable Developer Mode in the official app.',{exact:false})).toBeVisible();
 await expect(scope(page).getByRole('button',{name:/connect wallet|sign|broadcast/i})).toHaveCount(0);
 await expect(scope(page).getByRole('link',{name:'MCP integration guide',exact:true})).toBeVisible();
 await capture(page,'07-developers');
});

test('ten routes refresh at five widths in both languages and mobile navigation remains usable',async({page})=>{
 await open(page,live);
 const paths=['/','/verify','/dashboard','/scan','/passport','/policy','/precheck','/developers','/activate','/quick-start'];
 for(const lang of ['en','zh']){
  if(lang==='zh')await page.getByRole('button',{name:'中文',exact:true}).click();
  for(const path of paths){
   const result=await page.goto(live+path);
   expect(result?.status(),lang+' '+path).toBe(200);
   await expect(page.locator('html')).toHaveAttribute('lang',lang==='zh'?'zh-Hans':'en');
   await expect(scope(page).getByRole('heading',{level:1})).toBeVisible();
   for(const width of [375,390,768,1024,1440]){
    await page.setViewportSize({width,height:840});
    await noOverflow(page,lang+' '+path+' '+width+'px');
   }
  }
 }
 await page.setViewportSize({width:375,height:820});
 await page.getByRole('button',{name:'展开导航',exact:true}).click();
 await expect(page.locator('#mobile-nav')).toBeVisible();
 await page.locator('#mobile-nav').getByRole('link',{name:'身份验证',exact:true}).click();
 await expect(scope(page).getByRole('heading',{name:'身份验证',exact:true})).toBeVisible();
 await page.reload();
 await expect(scope(page).getByRole('heading',{name:'身份验证',exact:true})).toBeVisible();
});

test('mobile onboarding verifies a real holder, reviews evidence and exposes a downloadable report',async({page})=>{
 test.skip(!holder,'A public BSC Agent ID holder is required');
 await page.setViewportSize({width:390,height:844});
 await open(page,live);
 await go(page,'Get Started');
 await expect(scope(page).getByRole('heading',{name:'Activate Your Guardian'})).toBeVisible();
 await page.locator('#lookup').fill(holder);
 await scope(page).getByRole('button',{name:'Verify identity'}).click();
 await expect(scope(page).getByText('VERIFIED',{exact:true})).toBeVisible({timeout:25000});
 await scope(page).getByRole('button',{name:'Run Free Security Scan'}).click();
 await expect(scope(page).getByRole('heading',{name:'Scan summary'})).toBeVisible({timeout:25000});
 await expect(scope(page).getByText('Risks outside coverage remain unknown.')).toBeVisible();
 await expect(scope(page).getByText('Not Deployed',{exact:true})).toBeVisible();
 const download=page.waitForEvent('download');
 await scope(page).getByRole('button',{name:'Download JSON'}).click();
 expect((await download).suggestedFilename()).toBe('agent-guardian-report.json');
 await noOverflow(page,'mobile activation with live data');
 await capture(page,'10-mobile-activation');
});

test('precheck immediately invalidates a result on proposal, wallet, network and policy version edits',async({page})=>{
 await open(page,demo+'/precheck');
 const finite=scope(page).getByRole('button',{name:'Finite approval',exact:true});
 for(const [field,value] of [['#valueWei','1'],['#walletAddress',publicSample],['#chainId','56'],['#policyVersion','2']]){
   await finite.click();
   await expect(scope(page).locator('.decision-intro')).toContainText('ALLOW');
   await expect(scope(page).getByText('Awaiting Human Approval',{exact:true})).toBeVisible();
   if(field==='#policyVersion')await scope(page).locator('.policy-pin summary').click();
   await scope(page).locator(field).fill(value);
   await expect(scope(page).locator('.decision-intro')).toHaveCount(0);
   await expect(scope(page).getByText('Transaction changed. Run a fresh check.')).toBeVisible();
 }
});

test('an expired or out-of-order response cannot display a current decision',async({page})=>{
 await page.clock.install();
 await open(page,demo+'/precheck');
 const finite=scope(page).getByRole('button',{name:'Finite approval',exact:true});
 await finite.click();
 await expect(scope(page).locator('.decision-intro')).toContainText('ALLOW');
 await page.clock.fastForward(46_000);
 await expect(scope(page).locator('.decision-intro')).toHaveCount(0);
 await expect(scope(page).getByText('Expired · check again')).toBeVisible();
 await page.clock.setSystemTime(Date.now());
 let release;
 const hold=new Promise(resolve=>{release=resolve;});
 let requestArrival;
 const received=new Promise(resolve=>{requestArrival=resolve;});
 await page.route('**/v1/agent/precheck',async route=>{
   const response=await route.fetch();
   const finiteRequest=!route.request().postDataJSON().data.endsWith('f'.repeat(64));
   if(finiteRequest){requestArrival();await hold;}
   await route.fulfill({response}).catch(()=>{});
 });
 await finite.click();
 await received;
 await scope(page).getByRole('button',{name:'Unlimited approval',exact:true}).click();
 await expect(scope(page).locator('.decision-intro')).toContainText('DENY');
 release();
 await expect(scope(page).locator('.decision-intro')).toContainText('DENY');
});

test('public Passport address refreshes current validity and produces a QR share image with configured HTTPS',async({page,request})=>{
 const cfg=await(await request.get(demo+'/v1/ui/config')).json();
 const row=await(await request.get(demo+'/v1/agent/passport?address='+cfg.demo.walletAddress)).json();
 const origin='https://guardian.example.com';
 let uiStatus='ACTIVE';
 await page.route('**/v1/ui/config',route=>route.fulfill({json:{
   version:cfg.version,environment:'BSC_MAINNET',chainId:56,registryAddress:row.sourceContract,publicPassportOrigin:origin,tokens:[]
 }}));
 await page.route('**/v1/agent/passport?*',route=>{
   expect(new URL(route.request().url()).searchParams.get('address')).toBe(row.address);
   return route.fulfill({json:{...row,status:uiStatus,environment:'BSC_MAINNET',chainId:56,
     record:{...row.record,revoked:uiStatus!=='ACTIVE',valid:uiStatus==='ACTIVE'}}});
 });
 await page.route('**/v1/agent/verify?*',route=>route.fulfill({json:{chainId:56,address:row.address,agentName:'example.ai',verificationStatus:'verified_holder'}}));
 await open(page,live+'/passport?address='+row.address);
 await expect(scope(page).getByText('example.ai',{exact:true})).toBeVisible();
 await expect(scope(page).getByText('ACTIVE',{exact:true})).toBeVisible();
 const download=page.waitForEvent('download');
 await scope(page).getByRole('button',{name:'Download share card'}).click();
 await (await download).saveAs(screenshotDir+'passport-qr-test-fixture.png');
 await page.context().grantPermissions(['clipboard-read','clipboard-write'],{origin:live});
 await scope(page).getByRole('button',{name:'Copy X share text'}).click();
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain(origin+'/passport?address='+row.address);
 await scope(page).getByRole('button',{name:'Copy Chinese X text'}).click();
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('核验这份 Agent Guardian 安全护照');
 uiStatus='INACTIVE';
 await page.reload();
 await expect(scope(page).getByText('INACTIVE',{exact:true})).toBeVisible();
});

test('Quick Start uses the active origin and serves a standalone unsigned example',async({page})=>{
 await open(page,demo+'/developers');
 await go(page,'Quick Start');
 await expect(scope(page).getByRole('heading',{level:1})).toContainText('Quick Start');
 const cmd=scope(page).getByText('node agent-integration.mjs '+demo+' --demo',{exact:true});
 await expect(cmd).toBeVisible();
 const script=await page.request.get(demo+'/guide/agent-integration.mjs');
 expect(script.ok()).toBeTruthy();
 expect(await script.text()).toContain('unsigned approval proposal');
 await capture(page,'11-quick-start');
});

test('the public stats view distinguishes missing data and project counts',async({page})=>{
 const registry='0xDCe03257Eb55071257a64a5ba255563dE8d566f9';
 await page.route('**/v1/ui/config',route=>route.fulfill({json:{
  environment:'BSC_MAINNET',chainId:56,registryAddress:registry,tokens:[]
 }}));
 let count=null;
 await page.route('**/v1/agent/stats',route=>route.fulfill({json:{
  chainId:56,registryAddress:registry,status:count===null?'AWAITING_INDEX':'INDEXED',
  uniquePassportAddresses:count,uniquePolicyAddresses:count,uniqueVerifiedAgentIdAddresses:count,
  successfulBusinessTransactions:count===null?null:2,unknownAgentIdAddresses:count===null?null:0
 }}));
 await open(page,live+'/stats');
 await expect(scope(page).getByRole('heading',{name:'On-chain Stats'})).toBeVisible();
 await expect(scope(page).getByText('AWAITING_INDEX',{exact:true})).toBeVisible();
 await expect(scope(page).getByText('0',{exact:true})).toHaveCount(0);
 count=1;
 await scope(page).getByRole('button',{name:'Refresh',exact:true}).click();
 await expect(scope(page).getByText('INDEXED',{exact:true})).toBeVisible();
 await expect(scope(page).getByText('2',{exact:true})).toBeVisible();
 await expect(scope(page).getByText('Candidate Agent ID addresses',{exact:true})).toBeVisible();
});

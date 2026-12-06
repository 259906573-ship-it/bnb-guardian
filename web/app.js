import '@fontsource-variable/geist';
import './style.css';
import { AGENT_GUARDIAN_VERSION } from '../src/version.js';
import { shell, views } from './views.js';
import { addressOk, NAME, HASH, pair, tx, esc, hrefFor, date, verifiedPassportName } from './base.js';

const storage={get(key){try{return localStorage.getItem(key);}catch{return null;}},set(key,value){try{localStorage.setItem(key,value);}catch{}}};
const routes=new Set(Object.keys(views));
const page=()=>location.pathname==='/'?'overview':location.pathname.replace(/^\/|\/$/g,'');
const state={
 lang:storage.get('ag.language')==='zh'?'zh':'en',route:routes.has(page())?page():'overview',menu:false,
 config:{chainId:56,environment:'BSC_MAINNET',registryAddress:null,tokens:[]},address:'',lookup:'',corroborate:'',
 jobs:{},precheckMode:'simple',demoCase:null
};
const app=document.querySelector('#app'), toastNode=document.querySelector('#toast');
const controllers=new Map();
let generation=0, proposalRevision=0, toastTimer=null;
const t=(en,zh)=>pair(state,en,zh);
const values=form=>Object.fromEntries(new FormData(form));
const validHash=value=>HASH.test(value??'');

function toast(message){
 clearTimeout(toastTimer);toastNode.textContent=message;toastNode.classList.add('visible');
 toastTimer=setTimeout(()=>toastNode.classList.remove('visible'),3400);
}
function render(){
 document.documentElement.lang=state.lang==='zh'?'zh-Hans':'en';
 document.querySelector('.skip').textContent=t('Skip to content','跳到主要内容');
 document.title=(state.route==='overview'?'Agent Guardian | AI Agent Security on BNB Chain':tx(state,state.route)+' · Agent Guardian')+' · '+AGENT_GUARDIAN_VERSION;
 app.innerHTML=shell(state,views[state.route](state));
 refreshExpiry();
}
function refreshExpiry(){
 if(state.passport?.status==='ACTIVE'&&state.passport.record?.validUntil*1000<=Date.now()){
   state.passport={...state.passport,status:'INACTIVE'};
   render();
   return;
 }
 if(state.precheck&&!(Date.parse(state.precheck.expiresAt)>Date.now())){
   invalidatePrecheck('expired');
 }

 for(const element of document.querySelectorAll('[data-expiry]')){
   const remaining=Number(element.dataset.expiry)-Date.now();
   let label;
   if(!Number.isFinite(remaining))label=t('Expiry unavailable','有效期未知');
   else if(remaining<=0)label=element.dataset.expiryKind==='scan'?t('Snapshot is older than 15 min','快照已超过 15 分钟'):t('Expired · check again','已过期，请重新检查');
   else label=element.dataset.expiryKind==='scan'?t('Recorded snapshot','已记录快照'):t('Valid for '+Math.ceil(remaining/1000)+'s','剩余 '+Math.ceil(remaining/1000)+' 秒');
   if(element.textContent!==label)element.textContent=label;
   element.classList.toggle('stale',remaining<=0);
 }
}
setInterval(refreshExpiry,1000);

function navigate(href,{pop=false}={}){
 const target=new URL(href,location.origin);
 if(target.origin!==location.origin)return;
 const next=target.pathname==='/'?'overview':target.pathname.replace(/^\/|\/$/g,'');
 if(!routes.has(next))return;
 if(state.route==='precheck'&&next!=='precheck')invalidatePrecheck();
 if(!pop)history.pushState({},'',target.pathname+target.search+target.hash);
 state.route=next;state.menu=false;render();
 if(state.ready&&next==='passport'){
   const address=sharedAddress(target);
   if(address)void readRecord('passport',address);
 }
 if(next==='stats'&&state.ready)void loadStats();
 const id=target.hash.slice(1);
 if(id&&/^[a-z0-9-]+$/i.test(id))document.getElementById(id)?.scrollIntoView({block:'start'});
 else scrollTo(0,0);
 document.querySelector('#main')?.focus({preventScroll:true});
}
window.addEventListener('popstate',()=>navigate(location.href,{pop:true}));

const errors={
 ADDRESS:['Enter a valid checksum or lowercase wallet address.','请输入符合校验和规则或全小写的钱包地址。'],
 AMOUNT:['Enter a non-negative amount in the stated units and precision.','请输入符合标注单位和精度的非负金额。'],
 LIMIT:['Daily BNB limit must be equal to or greater than the single limit.','每日 BNB 额度必须大于或等于单笔额度。'],
 VERSION:['Enter the next integer policy version, or a valid chain ID.','请输入下一个整数策略版本，或有效的链 ID。'],
 TARGETS:['Use at most 24 distinct valid contract addresses.','请填写最多 24 个不同的有效合约地址。'],
 HASH:['Use a 32-byte hexadecimal hash.','请输入 32 字节十六进制哈希。'],
 DATA:['Use valid 0x-prefixed calldata within 1,536 bytes.','请输入最长 1,536 字节且以 0x 开头的 calldata。'],
 TOKEN:['Choose a supported token from the list.','请从列表选择受支持的代币。'],
 POLICY_CONTEXT:['Read a valid policy from this registry and choose the appropriate operation.','请先从此登记合约读取有效策略，再选择对应操作。'],
 PASSPORT_CONTEXT:['Read the passport state for the report’s wallet and choose the corresponding operation.','请先读取报告钱包的护照状态，再选择对应操作。'],
 INVALID_PASSPORT_DRAFT:['Run a fresh scan before preparing a Passport call.','准备护照调用前请重新扫描。'],
 REPORT_INTEGRITY_MISMATCH:['The selected report does not match its own hash.','报告与自带哈希不一致。']
};
function message(error){
 if(error?.body?.messages?.[state.lang])return String(error.body.messages[state.lang]).slice(0,360);
 if(error?.name==='TimeoutError'||error?.name==='AbortError')return tx(state,'timeout');
 if(error?.status===429)return t('Rate limit reached. Try again shortly.','请求达到限流，请稍后重试。');
 if(error?.status===503)return t('RPC unavailable. Try again.','RPC 暂不可用，请重试。');
 return errors[error?.message]?pair(state,...errors[error.message]):tx(state,'error');
}

async function jsonFetch(path,{body,signal}={}){
 const response=await fetch(path,{method:body?'POST':'GET',headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},
   ...(body?{body:JSON.stringify(body)}:{}),signal:signal??AbortSignal.timeout(24_000),cache:'no-store',credentials:'omit',redirect:'error'});
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data||typeof data!=='object'||Array.isArray(data))throw Object.assign(new Error('REQUEST'),{status:response.status,body:data});
 return data;
}
function validEnvironment(data){
 if(data.chainId!==state.config.chainId||data.environment!==state.config.environment)throw new Error('ENVIRONMENT');
 return data;
}
async function run(key,signature,loader,apply){
 if(state.jobs[key]?.pending&&state.jobs[key].signature===signature)return;
 controllers.get(key)?.abort();
 const controller=new AbortController(), id=++generation;
 controllers.set(key,controller);
 const timeout=setTimeout(()=>controller.abort(new DOMException('Timed out','TimeoutError')),24_000);
 const retry=()=>run(key,signature,loader,apply);
 state.jobs[key]={pending:true,signature,id,retry};render();
 try{const data=await loader(controller.signal);if(state.jobs[key]?.id!==id)return;apply(data);state.jobs[key]={};}
 catch(error){if(state.jobs[key]?.id===id)state.jobs[key]={error:message(error),retry};}
 finally{clearTimeout(timeout);if(controllers.get(key)===controller)controllers.delete(key);render();}
}
function fail(key,description){controllers.get(key)?.abort();state.jobs[key]={error:description};render();}
function setAddress(value){
 if(state.address.toLowerCase()===value.toLowerCase()){state.address=value;return;}
 invalidatePrecheck();
 state.address=value;state.report=null;state.passport=null;state.policy=null;
 state.passportDraft=null;state.policyDraft=null;state.hashStatus=null;state.importedReport=null;
 for(const key of ['scan','passport','policy','dashboardPassport']){controllers.get(key)?.abort();state.jobs[key]={};}
}
function sharedAddress(url){
 const addresses=url.searchParams.getAll('address');
 return addresses.length===1&&validWallet(addresses[0])?addresses[0]:null;
}
function trim(value){return typeof value==='string'?value.trim():'';}
function validWallet(value){return addressOk(value);}
function cleanAddress(value,key){const clean=trim(value);if(!validWallet(clean)){fail(key,tx(state,'invalid'));return null;}return clean;}

function runVerify(fields){
 const lookup=trim(fields.lookup), corroborate=trim(fields.corroborate);
 state.lookup=lookup;state.corroborate=corroborate;state.identity=null;
 if(state.route==='activate')state.activationWallet=null;
 let path;
 if(NAME.test(lookup)){
   if(corroborate&&!validWallet(corroborate)){fail('verify',tx(state,'invalid'));return;}
   const query=new URLSearchParams({name:lookup.toLowerCase()});if(corroborate)query.set('address',corroborate);
   path='/v1/ui/identity?'+query;
 }else if(validWallet(lookup))path='/v1/agent/verify?address='+encodeURIComponent(lookup);
 else {fail('verify',t('Enter a valid BSC address or .ai name.','请输入有效的 BSC 地址或 .ai 名称。'));return;}
 return run('verify',path,(signal)=>jsonFetch(path,{signal}),data=>{
   state.identity=data;
   if(data.address&&validWallet(data.address))setAddress(data.address);
   if(state.route==='activate')state.activationWallet=data.hasAgentId===true?data.address:null;
 });
}

function scan(value){
 const wallet=cleanAddress(value,'scan');if(!wallet)return;
 setAddress(wallet);state.report=null;
 const path='/v1/agent/scan?'+new URLSearchParams({address:wallet,language:state.lang});
 return run('scan',path,signal=>jsonFetch(path,{signal}).then(validEnvironment),data=>{
   state.report=data;
   if(state.route==='dashboard')void readRecord('passport',wallet,'dashboardPassport');
 });
}

function readRecord(type,value,job=type){
 const wallet=cleanAddress(value,job);if(!wallet)return;
 setAddress(wallet);state[type]=null;
 if(type==='policy'){state.policyForm=null;state.policyDraft=null;}
 if(type==='passport'){state.hashStatus=null;state.passportDraft=null;}
 const path='/v1/agent/'+type+'?address='+encodeURIComponent(wallet);
 return run(job,path,async signal=>{
   const row=validEnvironment(await jsonFetch(path,{signal}));
   if(type==='passport'){
     if(state.config.environment==='BSC_MAINNET')row.identity=await jsonFetch('/v1/agent/verify?address='+encodeURIComponent(wallet),{signal}).catch(()=>null);
     else if(state.report?.walletAddress?.toLowerCase()===wallet.toLowerCase())row.identity=state.report.agentIdentity;
   }
   return row;
 },row=>{state[type]=row;});
}

function loadStats(){
 const path='/v1/agent/stats';
 state.stats=null;
 return run('stats',path,async signal=>{
   const row=await jsonFetch(path,{signal});
   if(row.chainId!==56||!['INDEXED','PARTIAL','AWAITING_INDEX','NOT_DEPLOYED'].includes(row.status)||
     (row.registryAddress&&row.registryAddress.toLowerCase()!==state.config.registryAddress?.toLowerCase()))throw new Error('STATS_BINDING');
   return row;
 },row=>{state.stats=row;});
}

function invalidatePrecheck(message=null){
 ++proposalRevision;
 controllers.get('precheck')?.abort();
 state.jobs.precheck={};state.precheck=null;state.demoCase=null;state.precheckNotice=message;
 const panel=document.querySelector('.decision-panel');
 if(panel&&message){
   panel.className='panel decision-panel';panel.textContent=message==='expired'
     ?t('Expired · check again','已过期，请重新检查')
     :t('Transaction changed. Run a fresh check.','交易参数已变更，请重新检查。');
 }
}

async function checkProposal(input,revision){
 if(revision!==proposalRevision)return;
 return run('precheck',JSON.stringify(input),async signal=>{
   const {transactionProposalHash,precheckResultHash}=await import('../src/security/precheck.js');
   const result=validEnvironment(await jsonFetch('/v1/agent/precheck',{body:input,signal}));
   if(result.proposalHash!==transactionProposalHash(input)||result.resultHash!==precheckResultHash(result)||
      !['ALLOW','DENY','UNKNOWN'].includes(result.decision)||result.broadcast!==false||
      !Number.isFinite(Date.parse(result.expiresAt)))throw new Error('PRECHECK_BINDING');
   return result;
 },result=>{if(revision===proposalRevision)state.precheck=result;});
}

function loadCase(key){
 if(!['finite','unlimited','unknown','daily'].includes(key))return;
 invalidatePrecheck();
 state.demoCase=key;
 const input=state.config.demo?.cases?.[key];
 if(state.config.environment!=='LOCAL_MOCK'){render();return;}
 if(!input){fail('precheck',tx(state,'error'));return;}
 state.precheckMode='developer';state.precheckForm={input};
 return checkProposal(input,proposalRevision);
}
function precheckValues(form){
 const current=state.precheckForm??{};
 const obj={...current};
 const p={...current.input};
 for(const key of ['walletAddress','chainId','to','valueWei','data','policyVersion','policyHash']){
   if(form.elements.namedItem(key))p[key]=form.elements.namedItem(key).value;
 }
 for(const key of ['method','token','recipient','units']){
   if(form.elements.namedItem(key))obj[key]=form.elements.namedItem(key).value;
 }
 if(form.elements.namedItem('unlimited'))obj.unlimited=form.elements.namedItem('unlimited').checked;
 obj.input=p;
 state.precheckForm=obj;
 return obj;
}
async function runPrecheck(form){
 const fields=values(form), mode=state.precheckMode, revision=proposalRevision;
 precheckValues(form);
 state.precheck=null;state.precheckNotice=null;state.demoCase=null;
 try{
   const {makePrecheck}=await import('./tools.js');
   if(revision!==proposalRevision||state.route!=='precheck')return;
   const body=makePrecheck(fields,mode,state.config);
   await checkProposal(body,revision);
 }catch(error){if(revision===proposalRevision)fail('precheck',message(error));}
}
function clearDemo(){
 invalidatePrecheck();state.precheckForm={};state.precheckMode='simple';render();
}
async function demoReport(){
 if(state.config.environment!=='LOCAL_MOCK')return;
 try{
   const result=await jsonFetch('/v1/ui/demo-report');
   if(result.environment!=='LOCAL_MOCK'||result.chainId!==31337)throw new Error();
   setAddress(result.walletAddress);state.report=result;state.importedReport=result;render();
   if(state.route==='passport')await readRecord('passport',state.address);
 }catch(error){fail(state.route==='passport'?'passport':'scan',message(error));}
}

async function verifyHash(form){
 const text=trim(values(form).reportText);
 try{
   const {verifyReportHash}=await import('./tools.js');
   if(text.length>262144)throw new Error();
   const report=text?JSON.parse(text):state.importedReport??state.report;
   if(!report)throw new Error();
   state.importedReport=report;
   const p=state.passport?.record;
   const sameSubject=!p||(String(report.walletAddress).toLowerCase()===p.address.toLowerCase()&&report.chainId===state.passport.chainId);
   const ok=sameSubject&&verifyReportHash(report,p?.reportHash??report.reportHash);
   state.hashStatus={ok,text:ok?(p?t('Report matches the on-chain hash.','报告与链上哈希一致。'):t('Report integrity verified. No on-chain record was compared.','报告内容完整性已验证，未比对链上记录。')):t('Hash mismatch or wrong subject.','哈希不一致或报告对象不对应。')};
 }catch{state.hashStatus={ok:false,text:t('Load valid report JSON first.','请先加载有效的报告 JSON。')};}
 render();
}
async function passportDraft(action){
 try{
   const {preparePassport}=await import('./tools.js');
   state.passportDraft=preparePassport(state.importedReport??state.report,state.passport,action);
   render();
 }catch(error){toast(message(error));}
}
async function policyDraft(form,action){
 const fields=values(form);
 state.policyForm={...fields,...Object.fromEntries(['requiresHumanConfirmation','blockUnknownContracts','blockUnlimitedApprovals'].map(key=>[key,fields[key]==='on']))};
 state.policyDraft=null;state.jobs.policyDraft={};
 try{
   const {makePolicy}=await import('./tools.js');state.policyDraft=makePolicy(state,fields,action);render();
   if(state.policyDraft.localDraftHash)toast(t('Local draft hash only. The registry is not verified.','仅计算了本地草稿哈希。登记合约尚未核验。'));
 }catch(error){fail('policyDraft',message(error));}
}
function download(data,name,type='application/json'){
 const blob=data instanceof Blob?data:new Blob([data],{type});
 const url=URL.createObjectURL(blob), anchor=document.createElement('a');
 anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function clipboard(value){
 if(value===undefined)return;
 try{await navigator.clipboard.writeText(value);toast(tx(state,'copied'));}
 catch{const box=document.createElement('textarea');box.className='clipboard-box';box.value=value;document.body.append(box);box.select();
  if(document.execCommand('copy'))toast(tx(state,'copied'));else toast(t('Copy unavailable. Select and copy the text.','无法自动复制，请选中文本手动复制。'));
  box.remove();}
}
function passportLink(record){
 if(record?.environment!=='BSC_MAINNET'||record.chainId!==56||!record.sourceContract||
    !addressOk(record.address)||!state.config.publicPassportOrigin)return null;
 try{
   const url=new URL('/passport',state.config.publicPassportOrigin);
   if(url.protocol!=='https:')return null;
   url.searchParams.set('address',record.address);
   return url.href;
 }catch{return null;}
}
async function shareImage(){
 const record=state.passport,p=record?.record;
 if(!p)return;
 const link=passportLink(record);
 const local=record.environment==='LOCAL_MOCK';
 if(!local&&!link)return;
 const name=verifiedPassportName(state);
 if(!local&&!name)return;
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=630;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#0d1015';ctx.fillRect(0,0,1200,630);
 ctx.fillStyle='#191e27';ctx.roundRect(35,35,1130,560,34);ctx.fill();
 ctx.fillStyle='#f0b90b';ctx.fillRect(76,99,34,4);
 ctx.font='600 22px sans-serif';ctx.fillText('AGENT GUARDIAN',126,110);
 ctx.fillStyle='#ffffff';ctx.font='700 56px sans-serif';
 ctx.fillText(name??t('Security Passport','数字安全护照'),76,209,740);
 ctx.font='600 30px sans-serif';ctx.fillText(t('Security Passport','数字安全护照')+' · '+tx(state,p.reportType),76,268,720);
 ctx.fillStyle=record.status==='ACTIVE'&&p.validUntil>Date.now()/1000?'#4bd3a0':'#f0b90b';
 ctx.font='600 23px sans-serif';
 const status=record.status==='ACTIVE'&&p.validUntil<=Date.now()/1000?'INACTIVE':record.status;
 ctx.fillText(tx(state,status)+' · '+t('Snapshot','查询快照'),76,334,720);
 ctx.fillStyle='#a7b1bf';ctx.font='21px monospace';ctx.fillText(t('REPORT','报告')+'  '+p.reportHash.slice(0,14)+'…'+p.reportHash.slice(-8),76,401);
 ctx.font='21px sans-serif';ctx.fillText(t('Issued ','签发时间 ')+date(state,p.updatedAt??p.createdAt),76,447);
 ctx.fillText(local?tx(state,'demo'):tx(state,'live'),76,489);
 ctx.fillText(link?new URL(link).origin:t('Local demonstration record','本地演示记录'),76,540,630);
 ctx.font='17px sans-serif';
 ctx.fillText(t('Record status only. No wallet safety guarantee.','仅表示护照记录状态，不保证钱包安全。'),76,573,710);
 const img=new Image();img.src='/media/icon-512.png';await img.decode();
 if(link){
   const {default:qrcode}=await import('qrcode-generator');
   const qr=qrcode(0,'M');qr.addData(link);qr.make();
   const cells=qr.getModuleCount(), scale=4, offsetX=855, offsetY=312;
   ctx.drawImage(img,869,83,188,188);
   ctx.fillStyle='#fff';ctx.fillRect(offsetX-16,offsetY-16,(cells+8)*scale,(cells+8)*scale);
   ctx.fillStyle='#000';
   for(let y=0;y<cells;y++)for(let x=0;x<cells;x++)if(qr.isDark(y,x))ctx.fillRect(offsetX+x*scale,offsetY+y*scale,scale,scale);
   ctx.fillStyle='#a7b1bf';ctx.fillText(t('Scan for current status','扫码查询当前状态'),offsetX-16,538,230);
 }else ctx.drawImage(img,827,162,270,270);
 canvas.toBlob(blob=>{if(blob)download(blob,'agent-guardian-passport.png','image/png');},'image/png');
}

app.addEventListener('click',event=>{
 const target=event.target.closest('[data-nav],[data-action]');
 if(!target)return;
 if(target.hasAttribute('data-nav')&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();navigate(target.href);return;}
 const a=target.dataset.action;
 if(a==='language'){state.lang=target.dataset.lang==='zh'?'zh':'en';storage.set('ag.language',state.lang);render();}
 if(a==='menu'){state.menu=!state.menu;render();}
 if(a==='retry')state.jobs[target.dataset.job]?.retry?.();
 if(a==='refresh-stats'&&state.ready)void loadStats();
 if(a==='copy')void clipboard(target.dataset.copy);
 if(a==='download-report'&&state.report)download(JSON.stringify(state.report,null,2),'agent-guardian-report.json');
 if(a==='copy-report'&&state.report)void clipboard(JSON.stringify(state.report,null,2));
 if(a==='demo-report')void demoReport();
 if(a==='case')void loadCase(target.dataset.case);
 if(a==='clear-demo')clearDemo();
 if(a==='precheck-mode'){
   const form=target.closest('.panel')?.querySelector('[data-form="precheck"]');if(form)precheckValues(form);
   if(state.precheckMode!==target.dataset.mode)invalidatePrecheck();
   state.precheckMode=target.dataset.mode;render();
 }
 if(a==='activation-rescan'&&state.activationWallet)void scan(state.activationWallet);
 if(a==='activation-passport'&&state.activationWallet){
   const address=state.activationWallet;
   navigate('/passport?'+new URLSearchParams({address}));
 }
 if(a==='passport-draft')void passportDraft(target.dataset.type);
 if(a==='share-card')void shareImage().catch(()=>toast(tx(state,'error')));
 if(a==='share-text'){
   const p=state.passport?.record;
   const link=passportLink(state.passport);
   const language={lang:target.dataset.shareLang==='zh'?'zh':'en'};
   const name=verifiedPassportName(state)??pair(language,'Agent ID record','Agent ID 记录');
   if(p&&link)void clipboard(pair(language,'Verify this Agent Guardian Passport','核验这份 Agent Guardian 安全护照')+' · '+name+' · '+tx(language,p.reportType)+' · '+tx(language,state.passport.status)+' · BNB Smart Chain\n'+pair(language,'This records passport status. It does not certify wallet safety.','护照仅记录登记状态，不代表钱包安全认证。')+'\n'+link);
 }
});
app.addEventListener('submit',event=>{
 const form=event.target;
 if(!form.dataset.form)return;
 event.preventDefault();const data=values(form);
 if(form.dataset.form==='verify')void runVerify(data);
 if(form.dataset.form==='scan')void scan(data.address);
 if(['policy','passport'].includes(form.dataset.form))void readRecord(form.dataset.form,data.address);
 if(form.dataset.form==='hash')void verifyHash(form);
 if(form.dataset.form==='policy-draft')void policyDraft(form,event.submitter?.value??'hash');
 if(form.dataset.form==='precheck')void runPrecheck(form);
 if(form.dataset.form==='receipt'){
   const hash=trim(data.txHash);state.receiptHash=hash;
   const url=hrefFor('tx',hash);if(url)window.open(url,'_blank','noopener,noreferrer');
   else fail('receipt',errors.HASH[state.lang==='zh'?1:0]);
 }
});
app.addEventListener('change',async event=>{
 const input=event.target;
 if(input.id==='transaction-method'){
   precheckValues(input.form);invalidatePrecheck();render();
 }
 if(input.id==='report-file'){
   const file=input.files?.[0];
   if(!file)return;
   try{if(file.size>262144)throw new Error();state.importedReport=JSON.parse(await file.text());state.hashStatus=null;render();}
   catch{toast(t('Invalid report file or file too large.','报告文件无效或过大。'));}
 }
});
app.addEventListener('input',event=>{
 const form=event.target.form;
 if(form?.dataset.form==='precheck'){
   precheckValues(form);
   invalidatePrecheck(state.precheck||state.jobs.precheck?.pending?'changed':state.precheckNotice);

 }
});

render();
try{
 const config=await jsonFetch('/v1/ui/config');
 if(!['BSC_MAINNET','LOCAL_MOCK'].includes(config.environment)||!(config.chainId===56&&config.environment==='BSC_MAINNET'||config.chainId===31337&&config.environment==='LOCAL_MOCK'))throw new Error();
 state.config=config;state.ready=true;
 if(config.demo?.walletAddress&&state.route!=='verify')state.address=config.demo.walletAddress;
 if(state.route==='dashboard'&&state.address)void scan(state.address);
 else if(state.route==='passport'&&sharedAddress(new URL(location.href)))void readRecord('passport',sharedAddress(new URL(location.href)));
 else if(['passport','policy'].includes(state.route)&&state.address)void readRecord(state.route,state.address);
 else if(state.route==='stats')void loadStats();
 render();
}catch{toast(t('Runtime information is unavailable. Retry a query when the server is ready.','运行环境信息不可用，待服务就绪后重试。'));}
if('serviceWorker' in navigator)void navigator.serviceWorker.register('/sw.js').catch(()=>{});

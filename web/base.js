import { copy } from './locale.js';

export const GITHUB='https://github.com/259906573-ship-it/bnb-guardian/tree/agent-guardian-v1';
export const BSC='https://bscscan.com';
export const ZERO='0x0000000000000000000000000000000000000000';
export const SAMPLE='0x000000000000000000000000000000000000dEaD';
export const ADDRESS=/^0x[0-9a-fA-F]{40}$/;
export const HASH=/^0x[0-9a-fA-F]{64}$/;
export const NAME=/^[a-z0-9]{1,63}\.ai$/i;
export function verifiedPassportName(state){
  const address=state.passport?.address?.toLowerCase();
  if(!address)return null;
  const records=[state.passport.identity,state.identity];
  const verified=records.find(row=>row?.address?.toLowerCase()===address&&row.verificationStatus==='verified_holder'&&NAME.test(row.agentName??''));
  if(verified)return verified.agentName;
  const report=state.report;
  if(report?.walletAddress?.toLowerCase()===address&&report.agentIdentity?.hasAgentId===true&&NAME.test(report.agentIdentity.agentName??''))return report.agentIdentity.agentName;
  return null;
}
export const ERC20='0x55d398326f99059fF775485246999027B3197955';
export const ROUTER='0x10ED43C718714eb63d5aA57B78B54704E256024E';

export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const nice=value=>String(value??'').replace(/_/g,' ').toLowerCase().replace(/^./,c=>c.toUpperCase());
export const pair=(state,en,zh)=>state.lang==='zh'?zh:en;
export const tx=(state,key)=>copy[key]?.[state.lang==='zh'?1:0]??nice(key);
export const addressOk=value=>ADDRESS.test(value??'')&&value.toLowerCase()!==ZERO;
export function amount(raw,decimals=18,places=6){
  if(typeof raw!=='string'||!/^\d+$/.test(raw)||!Number.isInteger(decimals)||decimals<0||decimals>36)return '—';
  const str=raw.padStart(decimals+1,'0');
  const i=decimals?str.slice(0,-decimals):str;
  const d=decimals?str.slice(-decimals).slice(0,places).replace(/0+$/,''):'';
  if(!d&&i==='0'&&BigInt(raw)>0n)return '< 0.'+'0'.repeat(places-1)+'1';
  return i.replace(/(?<=\d)(?=(\d{3})+$)/g,',')+(d?'.'+d:'');
}
export function date(state,value){
  if(value===undefined||value===null||value===0)return '—';
  const d=new Date(typeof value==='number'?value*1000:value);
  if(!Number.isFinite(d.valueOf()))return '—';
  return new Intl.DateTimeFormat(state.lang==='zh'?'zh-CN':'en-GB',{dateStyle:'medium',timeStyle:'medium',timeZone:'UTC'}).format(d)+' UTC';
}
export const hrefFor=(type,value)=>((type==='address'?ADDRESS:HASH).test(value??''))?BSC+'/'+type+'/'+value:null;
export function safeSource(value){
  try{
    const url=new URL(value);
    const hosts=['github.com','docs-v4.venus.io','docs.pancakeswap.finance','developer.pancakeswap.finance','docs.space.id','bscscan.com','docs.bnbchain.org','www.binance.com','web3.binance.com'];
    if(url.protocol==='https:'&&hosts.includes(url.hostname)&&!url.username&&!url.password)return url.href;
  }catch{}
  return null;
}

export const nav=(state,url,label,kind='')=>`<a class="button ${kind}" href="${esc(url)}" data-nav>${esc(label)}</a>`;
export const btn=(action,label,classes='',extra='')=>`<button type="button" class="button ${classes}" data-action="${action}" ${extra}>${esc(label)}</button>`;
export const ext=(url,label)=>url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`:'—';
export function badge(state,value,label){
  const tone={VERIFIED:'green',verified_holder:'green',HOLDER:'green',ACTIVE:'green',ALLOW:'green',PASS:'green',LOW:'green',HIGH:'red',CRITICAL:'red',DENY:'red',FAIL:'red',name_mismatch:'red',UNAVAILABLE:'amber',unavailable:'amber',UNKNOWN:'amber',MEDIUM:'amber',name_registered:'amber'}[value]??'neutral';
  return `<span class="badge ${tone}">${esc(label??tx(state,value??'unknown'))}</span>`;
}
export const k=(label,value)=>`<div class="kv"><dt>${esc(label)}</dt><dd>${value??'—'}</dd></div>`;
export const title=(label,heading,description='')=>`<div class="section-title"><div class="eyebrow">${esc(label)}</div><h1>${esc(heading)}</h1>${description?`<p>${esc(description)}</p>`:''}</div>`;
export const field=(label,name,value='',options={})=>`<label class="field"><span>${esc(label)}</span><input id="${name}" name="${name}" value="${esc(value)}" placeholder="${esc(options.placeholder??'')}" ${options.required?'required':''} ${options.mode?`inputmode="${options.mode}"`:''} autocomplete="off" spellcheck="false"></label>`;
export const copyBtn=(state,value,label=tx(state,'copy'))=>btn('copy',label,'tiny',`data-copy="${esc(value)}"`);
export const shortAddress=(state,value)=>addressOk(value)?`<span class="mono">${esc(value.slice(0,8)+'…'+value.slice(-4))}</span> ${copyBtn(state,value,pair(state,'Copy address','复制地址'))}`:'—';
export const explorer=(state,address,environment,kind='address')=>environment!=='LOCAL_MOCK'?ext(hrefFor(kind,address),pair(state,'View on BscScan','在 BscScan 查看')):'';
export const reportEnvironment=(state,env)=>env==='LOCAL_MOCK'?tx(state,'demo'):tx(state,'live');

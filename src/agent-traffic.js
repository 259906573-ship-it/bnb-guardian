import { isSecurityTool } from './security/service.js';

const domains={
 binance:['binance.com','bnbchain.org'],
 github:['github.com','github.io'],
 x:['x.com','twitter.com','t.co'],
 ai:['chatgpt.com','openai.com','claude.ai','perplexity.ai','gemini.google.com'],
 search:['google.com','bing.com','duckduckgo.com','baidu.com']
};
const sources=new Set(['direct_or_unattributed','internal','other_external',...Object.keys(domains)]);
const isAgents=path=>path==='/agents'||path==='/agents/';
const enabled=env=>env.AGENT_TRAFFIC_ENABLED==='true'&&env.AGENT_SECURITY_MODE!=='local';
const date=time=>new Date(time).toISOString().slice(0,10);

function classify(referer,origin) {
 if(!referer)return 'direct_or_unattributed';
 try{
  const url=new URL(referer);
  if(!['https:','http:'].includes(url.protocol))return 'direct_or_unattributed';
  if(url.origin===origin)return 'internal';
  for(const [source,hosts] of Object.entries(domains)){
   if(hosts.some(host=>url.hostname===host||url.hostname.endsWith('.'+host)))return source;
  }
  return 'other_external';
 }catch{return 'direct_or_unattributed';}
}

export async function recordAgentEntry(request,response,env,now) {
 const url=new URL(request.url),headers=request.headers;
 if(!enabled(env)||request.method!=='GET'||!isAgents(url.pathname)||!response.ok||
   !(headers.get('accept')??'').includes('text/html')||
   /prefetch|prerender/i.test([headers.get('purpose'),headers.get('sec-purpose')].join(' ')))return;
 try{
  await env.MONITOR_DB.prepare(
   'INSERT INTO agent_entry_sources(day,source,visits) VALUES(?,?,1) ON CONFLICT(day,source) DO UPDATE SET visits=visits+1'
  ).bind(date(now),classify(headers.get('referer'),url.origin)).run();
 }catch{
  // A telemetry storage failure must not interrupt the public documentation.
 }
}

export async function readAgentTraffic(env,now) {
 const base={status:enabled(env)?'UNAVAILABLE':'DISABLED',scope:'AGENTS_HTML_REQUESTS',sources:null};
 if(!enabled(env))return base;
 const start=date(now-29*86_400_000),end=date(now);
 try{
  const {results}=await env.MONITOR_DB.prepare(
   'SELECT source,SUM(visits) AS requests FROM agent_entry_sources WHERE day BETWEEN ? AND ? GROUP BY source ORDER BY requests DESC,source'
  ).bind(start,end).all();
  const rows=results.filter(row=>sources.has(row.source)&&Number.isSafeInteger(row.requests)&&row.requests>0)
   .map(({source,requests})=>({source,requests}));
  return {...base,status:'AVAILABLE',windowStartDate:start,windowEndDate:end,sources:rows};
 }catch{return base;}
}

function apiStart(env,now) {
 const value=env.AGENT_API_METRICS_SINCE;
 const start=typeof value==='string'&&value.endsWith('Z')?Date.parse(value):NaN;
 return enabled(env)&&Number.isFinite(start)&&start<=now?start:null;
}

export async function recordAgentCall(env,now,transport,tool) {
 if(apiStart(env,now)===null)return;
 try{
  await env.MONITOR_DB.prepare(
   'INSERT INTO agent_api_requests(day,transport,tool,requests) VALUES(?,?,?,1) ON CONFLICT(day,transport,tool) DO UPDATE SET requests=requests+1'
  ).bind(date(now),transport,tool).run();
 }catch{
  // Public checks can still complete if their usage counter is unavailable.
 }
}

export async function readAgentApiUsage(env,now) {
 const start=apiStart(env,now);
 const base={status:'DISABLED',scope:'SUCCESSFUL_PUBLIC_SECURITY_CALLS',requests:null,
  transports:null,tools:null,trackingStartedAt:null,windowStartDate:null,windowEndDate:null};
 if(start===null)return base;
 const windowStartDate=date(Math.max(start,now-29*86_400_000)),windowEndDate=date(now);
 const period={trackingStartedAt:new Date(start).toISOString(),windowStartDate,windowEndDate};
 try{
  const {results}=await env.MONITOR_DB.prepare(
   'SELECT transport,tool,SUM(requests) AS requests FROM agent_api_requests WHERE day BETWEEN ? AND ? GROUP BY transport,tool ORDER BY transport,tool'
  ).bind(windowStartDate,windowEndDate).all();
  const transports={http:0,mcp:0},tools=[];
  for(const {transport,tool,requests} of results){
   if(!Object.hasOwn(transports,transport)||!isSecurityTool(tool)||!Number.isSafeInteger(requests)||requests<1)
    throw new Error('INVALID_API_USAGE');
   transports[transport]+=requests;
   tools.push({transport,tool,requests});
  }
  return {...base,...period,status:'AVAILABLE',requests:transports.http+transports.mcp,transports,tools};
 }catch{return {...base,...period,status:'UNAVAILABLE'};}
}

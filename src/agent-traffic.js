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

import test from 'node:test';import assert from 'node:assert/strict';
import {createWorker} from '../src/worker.js';import {rpcTransport,network} from '../src/chain.js';
const wallet='0x9F81A9588c310b90A0636E8D2fb31523a57fbaDC';
function db(){
 const beats=new Map(),positions=new Map();
 function stmt(sql){return {args:[],bind(...args){this.args=args;return this;},async first(){return beats.get(this.args[0])||null;},async all(){return {results:[...positions.values()]};},async run(){if(sql.startsWith('DELETE'))return {success:true};const [name,time,payload]=this.args,target=sql.includes('monitored_positions')?positions:beats;const old=target.get(name);if(!old||old.observed_at<=time)target.set(name,{observed_at:time,payload});return {success:true};}};}
 return {prepare:stmt,async batch(statements){for(const s of statements)await s.run();return statements.map(()=>({success:true}));}};
}
function fixture(){let time=1000000,fail=false,destroyed=0;const database=db();const options={now:()=>time,createProvider:()=>({destroy(){destroyed++;}}),readBlock:async()=>{if(fail)throw new Error('secret-RPC-url');return {number:123,hash:'0xblock'};},readPosition:async(_,account)=>({account,chainId:97,blockNumber:123,debtUsdWad:0n,weightedCollateralUsdWad:0n,healthFactorWad:null,markets:[]})};const worker=createWorker(options);const env={RATE_LIMITER:{limit:async()=>({success:true})},MONITOR_DB:database,CAMPAIGN_WALLET:wallet,PUBLIC_BASE_URL:'https://guardian.example.org'};return {worker,env,newWorker:()=>createWorker(options),setTime:t=>time=t,setFail:f=>fail=f,destroyed:()=>destroyed};}
const request=(path,options)=>new Request('https://guardian.example.org'+path,options);
test('Fresh monitor requires a real successful scheduled run, not just a live HTTP route',async()=>{const f=fixture();assert.equal((await f.worker.fetch(request('/healthz'),f.env)).status,503);await f.worker.scheduled({scheduledTime:1000000},f.env);const r=await f.worker.fetch(request('/healthz'),f.env);assert.equal(r.status,200);assert.equal((await r.json()).monitor.transactionsSent,0);assert.ok(f.destroyed()>=3);});
test('Persisted monitor survives new Worker isolate and stale cron returns 503',async()=>{const f=fixture();await f.worker.scheduled({scheduledTime:1000000},f.env);const restarted=f.newWorker();assert.equal((await restarted.fetch(request('/v1/watch'),f.env)).status,200);f.setTime(1180001);assert.equal((await restarted.fetch(request('/healthz'),f.env)).status,503);const card=await (await restarted.fetch(request('/agent-registration.json'),f.env)).json();assert.equal(card.active,false);});
test('Scheduler failure records failure without exposing RPC credentials',async()=>{const f=fixture();await f.worker.scheduled({scheduledTime:1000000},f.env);f.setTime(1001000);f.setFail(true);await assert.rejects(f.worker.scheduled({scheduledTime:1001000},f.env),/MONITOR_OR_CHAIN_FAILED/);f.setFail(false);const r=await f.worker.fetch(request('/healthz'),f.env),text=await r.text();assert.equal(r.status,503);assert.ok(!text.includes('secret-RPC-url'));assert.ok(text.includes('MONITOR_OR_CHAIN_FAILED'));});
test('Canonical host and platform rate limiter refuse inappropriate requests',async()=>{const f=fixture();assert.equal((await f.worker.fetch(new Request('https://attacker.example/healthz'),f.env)).status,403);assert.equal((await f.worker.fetch(request('/v1/position?account='+wallet),{...f.env,RATE_LIMITER:{limit:async()=>({success:false})}})).status,429);});
test('MCP calls contain current version; malformed and oversized bodies are bounded',async()=>{const f=fixture();const invoke=body=>f.worker.fetch(request('/mcp',{method:'POST',body,headers:{'Content-Type':'application/json'}}),f.env);assert.equal((await invoke('{bad')).status,400);assert.equal((await invoke('x'.repeat(9000))).status,413);const r=await invoke(JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize'}));assert.equal((await r.json()).result.serverInfo.version,'0.0.3');const data=await (await invoke(JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'venus_position',arguments:{account:wallet}}}))).json();assert.equal(JSON.parse(data.result.content[0].text).risk.action,'none');});
test('No public HTTP scheduler or signing route is exposed',async()=>{const f=fixture();assert.equal((await f.worker.fetch(request('/trigger-cron',{method:'POST'}),f.env)).status,404);assert.equal((await f.worker.fetch(request('/execute',{method:'POST'}),f.env)).status,404);});
test('RPC transport blocks signing and broadcast before touching the network',async()=>{let called=0;const transport=rpcTransport(network.rpcUrl,async()=>{called++;return Response.json({result:'0x61'});},1);await assert.rejects(transport.request({method:'eth_sendRawTransaction',params:['0x']}),/METHOD_DENIED/);assert.equal(called,0);assert.equal(await transport.request({method:'eth_chainId'}),'0x61');await assert.rejects(transport.request({method:'eth_chainId'}),/BUDGET_EXCEEDED/);assert.equal(called,1);});
test('Private-key URL credentials and unsupported schemes are refused',()=>{assert.throws(()=>rpcTransport('https://user:secret@example.org'),/HTTPS_REQUIRED/);assert.throws(()=>rpcTransport('http://example.org'),/HTTPS_REQUIRED/);});

test('production worker rejects the local fixture mode and cross-origin review requests',async()=>{
 const worker=createWorker();
 const base='https://guardian.example';
 const config=await worker.fetch(new Request(base+'/v1/ui/config'),{PUBLIC_BASE_URL:base,AGENT_SECURITY_MODE:'local'});
 assert.equal(config.status,503);
 assert.equal((await config.json()).error,'LOCAL_SECURITY_ENVIRONMENT_DISABLED');
 const cross=await worker.fetch(new Request(base+'/mcp',{method:'POST',headers:{origin:'https://other.example'},body:'{}'}),{PUBLIC_BASE_URL:base});
 assert.equal(cross.status,403);
 assert.equal((await cross.json()).error,'ORIGIN_DENIED');
});

test('read-only RPC transport uses manual redirects and refuses redirected responses',async()=>{
 const transport=rpcTransport(network.rpcUrl,async(_url,options)=>{
  assert.equal(options.redirect,'manual');
  return new Response(null,{status:302,headers:{location:'https://redirect.example'}});
 });
 await assert.rejects(transport.request({method:'eth_chainId'}),/RPC_HTTP_FAILED/);
});

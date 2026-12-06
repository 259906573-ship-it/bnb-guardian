import assert from 'node:assert/strict';
import test from 'node:test';
import { Interface } from 'ethers';
import abi from '../deployments/AgentGuardianRegistry.abi.json' with {type:'json'};
import { AGENT_ID_CONTRACT } from '../src/agent-verify.js';
import { collectParticipation } from '../scripts/security/participation.js';
import { localStore } from '../src/local-store.js';
import { createWorker } from '../src/worker.js';
import { PARTICIPATION_KEY,participationSummary } from '../src/participation-stats.js';
import { readAgentTraffic,recordAgentEntry } from '../src/agent-traffic.js';

const registry='0x'+'1'.repeat(40), agent='0x'+'2'.repeat(40), digest='0x'+'f'.repeat(64);
const iface=new Interface(abi);
const quantity=n=>'0x'+n.toString(16);
const bytes32=n=>'0x'+n.toString(16).padStart(64,'0');
const ts=1_800_000_000;
const interval={registry,fromBlock:10,toBlock:20,start:new Date((ts+10)*1000).toISOString(),end:new Date((ts+21)*1000).toISOString()};

function mock(chain,identityUnavailable=false){
 const log=(name,args,tx,position)=>({
  ...iface.encodeEventLog(iface.getEvent(name),args),address:registry,blockNumber:quantity(15),
  blockHash:bytes32(15),logIndex:quantity(position),transactionHash:bytes32(tx),removed:false
 });
 const passport=log('PassportRegistered',[agent,digest,agent,0],1,0);
 const policy=log('PolicyRegistered',[agent,digest,1],2,1);
 const failed=log('PolicyUpdated',[agent,digest,2],3,2);
 const logs=[passport,passport,policy,failed];
 return {async request({method,params}){
  if(method==='eth_chainId')return quantity(chain);
  if(method==='eth_blockNumber')return quantity(70);
  if(method==='eth_getBlockByNumber'){
   const height=Number(params[0]);
   return {number:quantity(height),hash:bytes32(height),timestamp:quantity(ts+height)};
  }
  if(method==='eth_call'){
   if(params[0].to===registry)return iface.encodeFunctionResult('agentId',[AGENT_ID_CONTRACT]);
   if(identityUnavailable)throw new Error('Archive unavailable');
   return bytes32(1);
  }
  if(method==='eth_getLogs')return logs;
  if(method==='eth_getTransactionReceipt'){
   const row=logs.find(item=>item.transactionHash===params[0]);
   return {transactionHash:params[0],blockHash:row.blockHash,from:agent,to:registry,
     status:params[0]===failed.transactionHash?'0x0':'0x1',logs:[row]};
  }
  throw new Error('Unexpected read');
 }};
}

test('activity counts distinct wallets and successful receipts only, deduplicates logs and excludes local networks',async()=>{
 await assert.rejects(collectParticipation(interval,mock(31337)),/MAINNET_REQUIRED/);
 const report=await collectParticipation(interval,mock(56));
 assert.equal(report.passportRegistrants,1);
 assert.equal(report.policyRegistrants,1);
 assert.equal(report.onchainUsers,1);
 assert.equal(report.successfulBusinessTransactions,2);
 assert.equal(report.eligibleAgentIdCandidates,1);
 assert.equal(report.evidence.length,2);
});

test('missing historical Agent ID evidence is kept unknown',async()=>{
 const report=await collectParticipation(interval,mock(56,true));
 assert.equal(report.onchainUsers,1);
 assert.equal(report.eligibleAgentIdCandidates,0);
 assert.equal(report.membershipUnknown,1);
 assert.equal(report.completeMembershipEvidence,false);
});

test('daily first use and repeat usage deduplicate verified addresses and UTC days',async()=>{
 const report=await collectParticipation(interval,mock(56));
 const next='2027-01-16T02:00:00.000Z';
 report.window.start='2027-01-15T08:00:00.000Z';
 report.window.end=next;
 report.evidence=report.evidence.map(row=>({...row,observedAt:report.window.start}));
 const sameDay=participationSummary(report,Date.parse(next));
 assert.deepEqual(sameDay.dailyNewAgents,[{date:'2027-01-15',count:1},{date:'2027-01-16',count:0}]);
 assert.equal(sameDay.repeatUsage.rateBasisPoints,0);
 report.evidence.push({...report.evidence[0],observedAt:'2027-01-16T01:00:00.000Z'});
 assert.equal(participationSummary(report,Date.parse(next)).repeatUsage.rateBasisPoints,10_000);
});

test('Agent access traffic stores daily source aggregates without raw referrers',async t=>{
 const db=localStore(':memory:');
 t.after(()=>db.close());
 const env={MONITOR_DB:db,AGENT_TRAFFIC_ENABLED:'true'};
 const stamp=Date.parse('2026-12-06T00:00:00Z');
 const worker=createWorker({now:()=>stamp});
 env.ASSETS={fetch:async request=>new Response(request.method==='HEAD'?null:'Agent access')};
 const request=(path,headers={})=>new Request('https://guardian.example'+path,
  {headers:{accept:'text/html',...headers}});
 assert.equal((await worker.fetch(request('/agents',{referer:'https://x.com/link?identity=discard'}),env)).status,200);
 await worker.fetch(request('/agents/',{referer:'https://docs.github.com/page'}),env);
 await worker.fetch(request('/agents',{'sec-purpose':'prefetch',referer:'https://binance.com/'}),env);
 await recordAgentEntry(request('/agents',{referer:'https://claude.ai/'}),new Response(null,{status:404}),env,stamp);
 const rows=await readAgentTraffic(env,stamp);
 assert.deepEqual(rows.sources,[{source:'github',requests:1},{source:'x',requests:1}]);
 const stored=await db.prepare('SELECT * FROM agent_entry_sources').all();
 assert.equal(JSON.stringify(stored).includes('identity'),false);
});

test('free API usage separates HTTP and MCP decisions from chain stats and excludes discovery and errors',async t=>{
 const db=localStore(':memory:');
 t.after(()=>db.close());
 const time=Date.parse('2026-12-06T02:00:00Z');
 const env={MONITOR_DB:db,AGENT_GUARDIAN_REGISTRY_ADDRESS:registry,AGENT_TRAFFIC_ENABLED:'true',
  AGENT_API_METRICS_SINCE:'2026-12-06T01:59:00.000Z'};
 const worker=createWorker({now:()=>time,lookupAgent:async address=>({verificationStatus:address?'verified_holder':'invalid_address'}),
  runSecurity:async(name,input)=>input.invalid?{status:400,data:{error:'INVALID_INPUT'}}:{status:200,data:{decision:'DENY',broadcast:false}}});
 const call=(path,body)=>worker.fetch(new Request('https://guardian.example'+path,{
  ...(body?{method:'POST',body:JSON.stringify(body)}:{})
 }),env);
 assert.equal((await call('/v1/agent/verify?address='+agent)).status,200);
 assert.equal((await call('/v1/agent/verify?address=invalid')).status,400);
 for(const [method,params] of [['tools/list',{}],['tools/call',{name:'agent_transaction_precheck',arguments:{}}],
  ['tools/call',{name:'agent_transaction_precheck',arguments:{invalid:true}}]]){
  assert.equal((await call('/mcp',{jsonrpc:'2.0',id:1,method,params})).status,200);
 }
 for(let i=0;i<2;i++){
  const {apiUsage,successfulBusinessTransactions,uniqueVerifiedAgentIdAddresses}=await (await call('/v1/agent/stats')).json();
  assert.equal(apiUsage.status,'AVAILABLE');
  assert.equal(apiUsage.requests,2);
  assert.deepEqual(apiUsage.transports,{http:1,mcp:1});
  assert.deepEqual(apiUsage.tools,[{transport:'http',tool:'agent_verify',requests:1},
   {transport:'mcp',tool:'agent_transaction_precheck',requests:1}]);
  assert.equal(successfulBusinessTransactions,null);
  assert.equal(uniqueVerifiedAgentIdAddresses,null);
 }
});

test('public stats use only mainnet aggregates for the configured registry',async t=>{
 const db=localStore(':memory:');
 t.after(()=>db.close());
 const now=Date.parse(interval.end)+1000;
 const worker=createWorker({now:()=>now});
 const get=address=>worker.fetch(new Request('https://guardian.example/v1/agent/stats'),
   {MONITOR_DB:db,AGENT_GUARDIAN_REGISTRY_ADDRESS:address});
 let response=await get();
 let data=await response.json();
 assert.equal(data.status,'NOT_DEPLOYED');
 assert.equal(data.uniqueVerifiedAgentIdAddresses,null);
 assert.equal((await (await get(registry)).json()).status,'AWAITING_INDEX');
 const report=await collectParticipation(interval,mock(56,true));
 const row={...participationSummary(report,now),privateEvidence:report.evidence};
 db.prepare('INSERT INTO monitor_state(name,observed_at,payload) VALUES(?,?,?)').bind(PARTICIPATION_KEY,now,JSON.stringify(row)).run();
 data=await (await get(registry)).json();
 assert.equal(data.status,'PARTIAL');
 assert.equal(data.uniquePassportAddresses,1);
 assert.equal(data.unknownAgentIdAddresses,1);
 assert.equal(data.lastIndexedBlock,20);
 assert.equal(Object.hasOwn(data,'privateEvidence'),false);
 response=await get(agent);
 assert.equal(response.status,503);
 assert.equal((await response.json()).uniquePassportAddresses,null);
});

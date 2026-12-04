import assert from 'node:assert/strict';
import test from 'node:test';
import { Interface } from 'ethers';
import abi from '../deployments/AgentGuardianRegistry.abi.json' with {type:'json'};
import { AGENT_ID_CONTRACT } from '../src/agent-verify.js';
import { collectParticipation } from '../scripts/security/participation.js';
import { localStore } from '../src/local-store.js';
import { createWorker } from '../src/worker.js';
import { PARTICIPATION_KEY,participationSummary } from '../src/participation-stats.js';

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

import { AGENT_CHAIN_ID, AGENT_GUARDIAN_VERSION, agentAddress } from './agent-verify.js';

export const PARTICIPATION_KEY='agent-guardian-participation';
const countFields=['uniquePassportAddresses','uniquePolicyAddresses','uniqueVerifiedAgentIdAddresses','successfulBusinessTransactions'];
const utc=value=>typeof value==='string'&&value.endsWith('Z')?Date.parse(value):NaN;

function summary(row,registry,now){
 if(row?.chainId!==AGENT_CHAIN_ID||row.registryAddress!==registry||
   !countFields.every(field=>Number.isSafeInteger(row[field])&&row[field]>=0)||
   !Number.isSafeInteger(row.lastIndexedBlock)||row.lastIndexedBlock<1||
   !Number.isSafeInteger(row.unknownAgentIdAddresses)||row.unknownAgentIdAddresses<0||
   !Number.isFinite(utc(row.updatedAt))||utc(row.updatedAt)>now||
   !(utc(row.windowStart)<utc(row.windowEnd)&&utc(row.windowEnd)<=utc(row.updatedAt)))throw new Error('INVALID_PARTICIPATION_SNAPSHOT');
 return {
  registryAddress:registry,chainId:AGENT_CHAIN_ID,
  ...Object.fromEntries(countFields.map(field=>[field,row[field]])),
  lastIndexedBlock:row.lastIndexedBlock,updatedAt:row.updatedAt,windowStart:row.windowStart,windowEnd:row.windowEnd,
  unknownAgentIdAddresses:row.unknownAgentIdAddresses
 };
}

export function participationSummary(report,now=Date.now()){
 return summary({
  chainId:report.chainId,registryAddress:agentAddress(report.registry).toLowerCase(),
  uniquePassportAddresses:report.passportRegistrants,uniquePolicyAddresses:report.policyRegistrants,
  uniqueVerifiedAgentIdAddresses:report.eligibleAgentIdCandidates,
  successfulBusinessTransactions:report.successfulBusinessTransactions,
  lastIndexedBlock:report.window.toBlock,updatedAt:new Date(now).toISOString(),
  windowStart:report.window.start,windowEnd:report.window.end,unknownAgentIdAddresses:report.membershipUnknown
 },agentAddress(report.registry).toLowerCase(),now);
}

export async function readParticipationStats(env,now){
 const base={version:AGENT_GUARDIAN_VERSION,chainId:AGENT_CHAIN_ID,registryAddress:null,
  ...Object.fromEntries(countFields.map(field=>[field,null])),
  lastIndexedBlock:null,updatedAt:null,windowStart:null,windowEnd:null,unknownAgentIdAddresses:null,
  method:'PROJECT_EVENT_AND_RECEIPT_INDEX'};
 if(env.AGENT_SECURITY_MODE==='local'||!env.AGENT_GUARDIAN_REGISTRY_ADDRESS)return {...base,status:'NOT_DEPLOYED'};
 let registry;
 try{registry=agentAddress(env.AGENT_GUARDIAN_REGISTRY_ADDRESS).toLowerCase();}
 catch{return {...base,status:'UNAVAILABLE'};}
 try{
  const row=await env.MONITOR_DB.prepare('SELECT payload FROM monitor_state WHERE name = ?').bind(PARTICIPATION_KEY).first();
  if(!row)return {...base,registryAddress:registry,status:'AWAITING_INDEX'};
  const snapshot=summary(JSON.parse(row.payload),registry,now);
  return {...base,...snapshot,status:snapshot.unknownAgentIdAddresses>0?'PARTIAL':'INDEXED'};
 }catch{return {...base,registryAddress:registry,status:'UNAVAILABLE'};}
}

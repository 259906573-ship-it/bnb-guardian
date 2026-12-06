import { AGENT_CHAIN_ID, AGENT_GUARDIAN_VERSION, agentAddress } from './agent-verify.js';

export const PARTICIPATION_KEY='agent-guardian-participation';
const countFields=['uniquePassportAddresses','uniquePolicyAddresses','uniqueVerifiedAgentIdAddresses','successfulBusinessTransactions'];
const utc=value=>typeof value==='string'&&value.endsWith('Z')?Date.parse(value):NaN;
const dayMs=86_400_000;
const utcDay=time=>new Date(time).toISOString().slice(0,10);
const nonnegative=value=>Number.isSafeInteger(value)&&value>=0;

function usage(report) {
 if(!Array.isArray(report.evidence))return null;
 const daysByAgent=new Map();
 for(const row of report.evidence){
  if(!row.direct||row.agentIdAtBlock!==true)continue;
  const day=utcDay(utc(row.observedAt));
  if(!daysByAgent.has(row.agent))daysByAgent.set(row.agent,new Set());
  daysByAgent.get(row.agent).add(day);
 }
 const start=Math.floor(utc(report.window.start)/dayMs)*dayMs,end=utc(report.window.end);
 const counts=new Map();
 let returning=0;
 for(const days of daysByAgent.values()){
  const first=[...days].sort()[0];
  counts.set(first,(counts.get(first)??0)+1);
  if(days.size>1)returning++;
 }
 const dailyNewAgents=[];
 for(let time=start;time<end;time+=dayMs){
  const date=utcDay(time);
  dailyNewAgents.push({date,count:counts.get(date)??0});
 }
 return {dailyNewAgents,repeatUsage:{returningAgents:returning,definition:'ACTIVE_ON_MULTIPLE_UTC_DAYS'}};
}

function summary(row,registry,now){
 if(row?.chainId!==AGENT_CHAIN_ID||row.registryAddress!==registry||
   !countFields.every(field=>Number.isSafeInteger(row[field])&&row[field]>=0)||
   !Number.isSafeInteger(row.lastIndexedBlock)||row.lastIndexedBlock<1||
   !Number.isSafeInteger(row.unknownAgentIdAddresses)||row.unknownAgentIdAddresses<0||
   !Number.isFinite(utc(row.updatedAt))||utc(row.updatedAt)>now||
   !(utc(row.windowStart)<utc(row.windowEnd)&&utc(row.windowEnd)<=utc(row.updatedAt)))throw new Error('INVALID_PARTICIPATION_SNAPSHOT');
 const agents=row.uniqueVerifiedAgentIdAddresses;
 let dailyNewAgents=null,repeatUsage=null;
 if(row.dailyNewAgents!=null){
  const input=row.dailyNewAgents;
  const start=Math.floor(utc(row.windowStart)/dayMs)*dayMs;
  const span=Math.ceil((utc(row.windowEnd)-start)/dayMs);
  if(!Array.isArray(input)||input.length!==span||span>1000||
   !input.every((item,index)=>item?.date===utcDay(start+index*dayMs)&&nonnegative(item.count))||
   input.reduce((sum,item)=>sum+item.count,0)!==agents)throw new Error('INVALID_PARTICIPATION_USAGE');
  dailyNewAgents=input.map(({date,count})=>({date,count}));
  const returning=row.repeatUsage?.returningAgents;
  if(!nonnegative(returning)||returning>agents)throw new Error('INVALID_PARTICIPATION_USAGE');
  repeatUsage={returningAgents:returning,eligibleAgents:agents,
   rateBasisPoints:agents?Math.round(returning/agents*10_000):null,definition:'ACTIVE_ON_MULTIPLE_UTC_DAYS'};
 }
 return {
  registryAddress:registry,chainId:AGENT_CHAIN_ID,
  ...Object.fromEntries(countFields.map(field=>[field,row[field]])),
  lastIndexedBlock:row.lastIndexedBlock,updatedAt:row.updatedAt,windowStart:row.windowStart,windowEnd:row.windowEnd,
  unknownAgentIdAddresses:row.unknownAgentIdAddresses,dailyNewAgents,repeatUsage
 };
}

export function participationSummary(report,now=Date.now()){
 return summary({
  chainId:report.chainId,registryAddress:agentAddress(report.registry).toLowerCase(),
  uniquePassportAddresses:report.passportRegistrants,uniquePolicyAddresses:report.policyRegistrants,
  uniqueVerifiedAgentIdAddresses:report.eligibleAgentIdCandidates,
  successfulBusinessTransactions:report.successfulBusinessTransactions,
  lastIndexedBlock:report.window.toBlock,updatedAt:new Date(now).toISOString(),
  windowStart:report.window.start,windowEnd:report.window.end,unknownAgentIdAddresses:report.membershipUnknown,...usage(report)
 },agentAddress(report.registry).toLowerCase(),now);
}

export async function readParticipationStats(env,now){
 const base={version:AGENT_GUARDIAN_VERSION,chainId:AGENT_CHAIN_ID,registryAddress:null,
  ...Object.fromEntries(countFields.map(field=>[field,null])),
  lastIndexedBlock:null,updatedAt:null,windowStart:null,windowEnd:null,unknownAgentIdAddresses:null,dailyNewAgents:null,repeatUsage:null,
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

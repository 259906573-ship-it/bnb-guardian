import { pathToFileURL } from 'node:url';
import { Interface,keccak256,toQuantity } from 'ethers';
import abi from '../../deployments/AgentGuardianRegistry.abi.json' with {type:'json'};
import frozen from '../../deployments/mainnet/deployment.json' with {type:'json'};
import knownBusiness from '../../deployments/mainnet/business-evidence.json' with {type:'json'};
import { AGENT_CHAIN_ID,AGENT_ID_ABI,AGENT_ID_CONTRACT,BSC_MAINNET_RPC,agentAddress } from '../../src/agent-verify.js';
import { rpcTransport } from '../../src/chain.js';
import { PARTICIPATION_KEY, participationSummary } from '../../src/participation-stats.js';

const registryInterface=new Interface(abi);
const identityInterface=new Interface(AGENT_ID_ABI);
const events=['PassportRegistered','PassportUpdated','PassportRevoked','PolicyRegistered','PolicyUpdated','PolicyDisabled'];
const holderGatedEvents=new Set(['PassportRegistered','PassportUpdated','PolicyRegistered','PolicyUpdated']);
const topics=events.map(name=>registryInterface.getEvent(name).topicHash);
const hash=/^0x[0-9a-f]{64}$/i;
const number=value=>Number(BigInt(value));

export async function collectParticipation({registry,fromBlock,toBlock,start,end},rpc){
 const address=agentAddress(registry).toLowerCase(), startMs=Date.parse(start), endMs=Date.parse(end);
 if(![fromBlock,toBlock].every(Number.isSafeInteger)||fromBlock<1||toBlock<fromBlock||toBlock-fromBlock>=10_000_000||
    ![start,end].every(value=>typeof value==='string'&&value.endsWith('Z'))||!(startMs<endMs))throw new Error('INVALID_WINDOW');
 const read=(method,...params)=>rpc.request({method,params});
 if(number(await read('eth_chainId'))!==AGENT_CHAIN_ID)throw new Error('MAINNET_REQUIRED');
 const latest=number(await read('eth_blockNumber'));
 if(toBlock+16>latest)throw new Error('WAIT_FOR_CONFIRMATIONS');
 const blocks=new Map();
 async function block(height){
   if(!blocks.has(height)){
     const row=await read('eth_getBlockByNumber',toQuantity(height),false);
     if(!hash.test(row?.hash)||number(row.number)!==height)throw new Error('BLOCK_UNAVAILABLE');
     blocks.set(height,row);
   }
   return blocks.get(height);
 }
 const first=await block(fromBlock-1), cutoff=await block(toBlock), next=await block(toBlock+1);
 const expectedCutoff=cutoff.hash;
 if(number(first.timestamp)*1000>=startMs||number(next.timestamp)*1000<endMs)throw new Error('WINDOW_NOT_COVERED_BY_BLOCK_RANGE');
 const actualIdentity=await read('eth_call',{to:address,data:registryInterface.encodeFunctionData('agentId')},toQuantity(toBlock));
 if(registryInterface.decodeFunctionResult('agentId',actualIdentity)[0].toLowerCase()!==AGENT_ID_CONTRACT.toLowerCase())throw new Error('REGISTRY_IDENTITY_MISMATCH');
 const frozenRegistry=address===frozen.registry.toLowerCase();
 if(frozenRegistry&&keccak256(await read('eth_getCode',address,toQuantity(toBlock)))!==frozen.runtimeKeccak256)
   throw new Error('REGISTRY_RUNTIME_MISMATCH');

 const receipts=new Map(), observed=new Set(), verifiedIds=new Map(), evidence=[];
 const ranges=[];
 for(let cursor=fromBlock;cursor<=toBlock;cursor+=1000)ranges.push([cursor,Math.min(cursor+999,toBlock)]);
 for(let offset=0;offset<ranges.length;offset+=4){
  const batch=ranges.slice(offset,offset+4);
  const batches=await Promise.all(batch.map(([first,last])=>
   read('eth_getLogs',{address,fromBlock:toQuantity(first),toBlock:toQuantity(last),topics:[topics]})));
  for(const [index,logs] of batches.entries()){
   const [cursor,last]=batch[index];
   if(!Array.isArray(logs)||logs.length>5000)throw new Error('LOG_RESPONSE_OUT_OF_BOUNDS');
   for(const log of logs){
     if(log.removed||log.address?.toLowerCase()!==address||!hash.test(log.transactionHash))throw new Error('INVALID_LOG');
     const parsed=registryInterface.parseLog(log);
     if(!parsed||!events.includes(parsed.name))throw new Error('INVALID_EVENT');
     const height=number(log.blockNumber);
     if(!Number.isSafeInteger(height)||height<cursor||height>last)throw new Error('INVALID_LOG_BLOCK');
     const head=await block(height), time=number(head.timestamp)*1000;
     if(log.blockHash!==head.hash)throw new Error('LOG_REORG');
     if(time<startMs||time>=endMs)continue;
     const txHash=log.transactionHash.toLowerCase(), logIndex=number(log.logIndex), key=txHash+'/'+logIndex;
     if(observed.has(key))continue;
     observed.add(key);
     if(!receipts.has(txHash))receipts.set(txHash,await read('eth_getTransactionReceipt',txHash));
     const receipt=receipts.get(txHash);
     if(!receipt||receipt.blockHash!==head.hash||receipt.transactionHash?.toLowerCase()!==txHash)throw new Error('RECEIPT_UNAVAILABLE');
     if(number(receipt.status)!==1)continue;
     const validLog=receipt.logs.some(item=>number(item.logIndex)===logIndex&&item.address?.toLowerCase()===address&&
       item.data===log.data&&item.topics?.length===log.topics.length&&item.topics.every((value,index)=>value===log.topics[index]));
     if(!validLog)throw new Error('RECEIPT_LOG_MISMATCH');
     const agent=agentAddress(parsed.args.agent).toLowerCase(), membershipKey=agent+'/'+height;
     if(!verifiedIds.has(membershipKey)){
       try{
         const data=identityInterface.encodeFunctionData('balanceOf',[agent]);
         const result=await read('eth_call',{to:AGENT_ID_CONTRACT,data},toQuantity(height));
         verifiedIds.set(membershipKey,identityInterface.decodeFunctionResult('balanceOf',result)[0]>0n);
       }catch{verifiedIds.set(membershipKey,null);}
     }
     const archived=verifiedIds.get(membershipKey);
     // These events can only be emitted after the frozen contract checks official Agent ID ownership.
     const gated=frozenRegistry&&holderGatedEvents.has(parsed.name);
     evidence.push({agent,event:parsed.name,txHash,blockNumber:height,blockHash:head.hash,logIndex,
       observedAt:new Date(time).toISOString(),direct:receipt.to?.toLowerCase()===address&&receipt.from?.toLowerCase()===agent,
       agentIdAtBlock:archived??(gated?true:null),
       identityEvidence:archived===null?(gated?'FROZEN_REGISTRY_HOLDER_GATE':'UNAVAILABLE'):'HISTORICAL_BALANCE_OF'});
   }
  }
 }
 const finalHead=await read('eth_getBlockByNumber',toQuantity(toBlock),false);
 if(finalHead?.hash!==expectedCutoff)throw new Error('WINDOW_REORG');
 if(frozenRegistry){
  for(const known of [knownBusiness.passport,knownBusiness.policy]){
   const time=Date.parse(known.registeredAt);
   if(known.block>=fromBlock&&known.block<=toBlock&&time>=startMs&&time<endMs&&
      !evidence.some(row=>row.txHash===known.txHash&&row.blockNumber===known.block))
    throw new Error('KNOWN_BUSINESS_RECEIPT_MISSING_FROM_LOG_INDEX');
  }
 }
 const count=(rows,key)=>new Set(rows.map(row=>row[key])).size;
 return {
   chainId:56,registry:address,window:{start,end,fromBlock,toBlock,endExclusive:true,observedAtBlock:latest},
   passportRegistrants:count(evidence.filter(row=>row.event==='PassportRegistered'),'agent'),
   policyRegistrants:count(evidence.filter(row=>row.event==='PolicyRegistered'),'agent'),
   successfulBusinessTransactions:count(evidence,'txHash'),onchainUsers:count(evidence,'agent'),
   eligibleAgentIdCandidates:count(evidence.filter(row=>row.direct&&row.agentIdAtBlock===true),'agent'),
   membershipUnknown:count(evidence.filter(row=>row.agentIdAtBlock===null),'agent'),
   websiteVisitors:null,scanUsers:null,completeMembershipEvidence:evidence.every(row=>row.agentIdAtBlock!==null),
   evidence
 };
}

async function latestWindow(rpc) {
 const read=(method,...params)=>rpc.request({method,params});
 const block=height=>read('eth_getBlockByNumber',toQuantity(height),false);
 const time=b=>new Date(number(b.timestamp)*1000).toISOString();
 const latest=number(await read('eth_blockNumber'));
 let toBlock=latest-16;
 const [deployment,next]=await Promise.all([block(frozen.deploymentBlock),block(toBlock+1)]);
 if(deployment.hash!==frozen.deploymentBlockHash)throw new Error('DEPLOYMENT_BLOCK_MISMATCH');
 while(number((await block(toBlock)).timestamp)>=number(next.timestamp))toBlock--;
 return {registry:frozen.registry,fromBlock:frozen.deploymentBlock-10,toBlock,start:time(deployment),end:time(next)};
}

function indexTransport() {
 const urls=[...new Set([process.env.AGENT_PARTICIPATION_RPC_URL||BSC_MAINNET_RPC,
   'https://bsc-rpc.publicnode.com','https://bsc-dataseed1.bnbchain.org',
   'https://rpc.sentio.xyz/bsc','https://bsc.rpc.blxrbdn.com'])];
 const nodes=urls.map(url=>rpcTransport(url,fetch,100_000));
 let primary=0,logSources;
 return {async request(input){
  if(input.method==='eth_getLogs'){
   logSources??=Promise.all(nodes.map(async node=>{
    const known=knownBusiness.passport,block=toQuantity(known.block);
    try{
     const logs=await node.request({method:'eth_getLogs',params:[{
      address:frozen.registry.toLowerCase(),fromBlock:block,toBlock:block,topics:[topics]
     }]});
     return logs.some(log=>log.transactionHash===known.txHash)?node:null;
    }catch{return null;}
   })).then(results=>results.filter(Boolean));
   let last=new Error('HISTORICAL_LOG_SOURCE_UNAVAILABLE');
   for(const node of await logSources){
    try{return await node.request(input);}
    catch(error){last=error;}
   }
   throw last;
  }
  if(input.method==='eth_call'&&input.params[0]?.to===AGENT_ID_CONTRACT){
   // The frozen holder gate supplies registration evidence when archive data is unavailable.
   return nodes[primary].request(input);
  }
  let last;
  for(let offset=0;offset<nodes.length;offset++){
   const slot=(primary+offset)%nodes.length;
   try{const result=await nodes[slot].request(input);primary=slot;return result;}
   catch(error){last=error;}
  }
  throw last;
 }};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
   const args=process.argv.slice(2),latest=args[0]==='--latest';
   const [registry,from,to,start,end]=args;
   const format=args[latest?1:5],extra=args.slice(latest?2:6);
   if(extra.length||(format&&!['--summary','--d1-sql'].includes(format)))throw new Error('INVALID_ARGUMENTS');
   const rpc=latest?indexTransport():rpcTransport(process.env.AGENT_PARTICIPATION_RPC_URL||BSC_MAINNET_RPC,fetch,100_000);
   const window=latest?await latestWindow(rpc):{registry,fromBlock:Number(from),toBlock:Number(to),start,end};
   const report=await collectParticipation(window,rpc);
   const data=format?participationSummary(report):report;
   if(format==='--d1-sql'){
     const payload=JSON.stringify(data).replaceAll("'","''");
     const time=Date.parse(data.updatedAt);
     console.log(`INSERT INTO monitor_state(name,observed_at,payload) VALUES ('${PARTICIPATION_KEY}',${time},'${payload}')
ON CONFLICT(name) DO UPDATE SET observed_at=excluded.observed_at,payload=excluded.payload
WHERE excluded.observed_at >= monitor_state.observed_at
AND json_extract(excluded.payload,'$.lastIndexedBlock') >= json_extract(monitor_state.payload,'$.lastIndexedBlock');`);
   }else console.log(JSON.stringify(data,null,2));
 }catch(error){console.error('Participation unavailable: '+String(error.message).split('\n')[0]);process.exitCode=1;}
}

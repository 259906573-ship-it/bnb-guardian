import { AGENT_GUARDIAN_VERSION, agentAddress, verifyAgent } from '../agent-verify.js';
import { aiConfigured } from '../ai.js';
import { createSnapshot, SecurityError } from './rpc.js';
import { registrySource, readPassport, readPolicy } from './registry.js';
import { parsePrecheck, precheckTransaction } from './precheck.js';
import { scanWallet } from './scan.js';
import { explainScan } from './explanation.js';

const commonAddress={ type:'string',pattern:'^0x[0-9a-fA-F]{40}$' };
const hash={ type:'string',pattern:'^0x[0-9a-fA-F]{64}$' };
const str={ type:'string' };
const int={ type:'integer' };
const obj={ type:'object' };
const bool={ type:'boolean' };
const nullable=schema=>({ anyOf:[schema,{ type:'null' }] });
const array=items=>({ type:'array',items });
const shape=(properties,required=Object.keys(properties),strict=false)=>({
  type:'object',properties,required,...(strict?{ additionalProperties:false }:{})
});
const network = { chainId:int, environment:{ enum:['BSC_MAINNET','LOCAL_MOCK'] }, blockNumber:nullable(int),blockHash:nullable(hash) };
const settingsSchema=shape({ dailyLimitWei:str,perTransactionLimitWei:str,effectiveAt:int,requiresHumanConfirmation:bool,
  blockUnknownContracts:bool,blockUnlimitedApprovals:bool,allowedTargets:array(commonAddress) });
const policyRecord=shape({ address:commonAddress,version:int,updatedAt:int,disabled:bool,active:nullable(bool),
  policyHash:hash,hashVerified:bool,settings:settingsSchema });
const passportRecord=shape({ address:commonAddress,reportHash:hash,ruleVersion:int,scanBlock:int,validUntil:int,createdAt:int,
  updatedAt:int,issuer:commonAddress,issuerEpoch:str,revoked:bool,reportType:{enum:['SELF_REPORTED','ATTESTED']},
  valid:nullable(bool),reportContentVerified:bool });
const registryFields={ ...network,address:commonAddress,status:{ enum:['NOT_DEPLOYED','UNAVAILABLE','NOT_REGISTERED','ACTIVE','INACTIVE','UNVERIFIED'] },
  sourceContract:nullable(commonAddress),error:nullable(str),checkedAt:str };
const reportIdentity=shape({ sourceContract:nullable(commonAddress),hasAgentId:nullable(bool),agentIdBalance:nullable(str),
  agentName:nullable(str),status:{enum:['HOLDER','NOT_HELD','UNAVAILABLE']} });
const asset=shape({ address:nullable(commonAddress),symbol:str,decimals:int,balanceRaw:nullable(str),priceUsd:nullable(str),
  metadataVerified:bool,error:nullable(str) },['address','symbol','decimals','balanceRaw','priceUsd','error']);
const approval=shape({ token:commonAddress,spender:commonAddress,name:nullable(str),support:{enum:['supported','unknown']},
  code:{enum:['CONTRACT','NO_CODE','UNKNOWN']},knownHighRisk:bool,allowanceRaw:nullable(str),unlimited:nullable(bool),relationship:str,error:nullable(str) });
const findings=shape({dimension:str,code:str,severity:str,penalty:int,subject:str,evidence:obj});
const explanation=shape({ locale:{enum:['zh','en']},mode:str,aiError:nullable(str),authority:{const:'explanation-only'},
  reportHash:hash,items:array(shape({code:str,text:str})) });
const defi=shape({ protocol:str,status:str,sourceContract:nullable(commonAddress),oracle:nullable(commonAddress),sources:array(str),
  markets:array(obj),unsupportedEnteredMarkets:array(commonAddress),liquidityStatus:str,liquidityUsdWad:nullable(str),
  protocolShortfallUsdWad:nullable(str),liquidationRisk:str,collateralUsdWad:nullable(str),weightedCollateralUsdWad:nullable(str),
  debtUsdWad:nullable(str),coverageRatioWad:nullable(str),blockNumber:int,updatedAt:str,warning:nullable(str) });
const precheckInput = shape({
  walletAddress:commonAddress,chainId:{ type:'integer',minimum:1 },to:commonAddress,
  valueWei:{ type:'string',pattern:'^(0|[1-9][0-9]{0,77})$' },data:{ type:'string',pattern:'^0x([0-9a-fA-F]{2}){0,1536}$' },
  policyVersion:{ type:'integer',minimum:1,maximum:4294967295 },policyHash:hash
},['walletAddress','chainId','to','valueWei','data'],true);
const outputCheck=shape({ code:str,status:{ enum:['PASS','FAIL','UNKNOWN','NOT_APPLICABLE'] },evidence:{} });
const all = {
  agent_verify: {
    note:'Verify BSC Chain 56 membership and optional .ai display name. Membership does not establish wallet security.',
    input:shape({address:commonAddress},['address'],true),cost:5,
    output:shape({ address:nullable(commonAddress),chainId:int,hasAgentId:nullable(bool),agentIdBalance:nullable(str),
      agentName:nullable(str),agentNameStatus:str,verificationStatus:str,blockNumber:nullable(int),blockHash:nullable(hash),checkedAt:str,sourceContract:commonAddress,error:nullable(str) })
  },
  agent_security_scan: {
    note:'Read balances, allowances for listed pairs and scoped Venus Core positions. Unknown data can suppress the score. No signing.',
    input:shape({ address:commonAddress,language:{enum:['zh','en']} },['address'],true),cost:48,
    output:shape({ ...network, schemaVersion:str,walletAddress:commonAddress,agentIdentity:reportIdentity,scannedAt:str,
      ruleVersion:int,coverage:obj,assets:array(asset),approvals:array(approval),defiPositions:array(defi),policyStatus:shape({ status:str,sourceContract:nullable(commonAddress),record:nullable(policyRecord),error:nullable(str) }),
      findings:array(findings),securityScore:nullable(int),riskLevel:str,unknownData:array(shape({scope:str,reason:str})),reportHash:hash,
      confidenceLevel:str,observedSeverity:nullable(str),explanation })
  },
  agent_get_passport: {
    note:'Read registry passport, recorded hash and validity. Hash integrity does not verify report accuracy.',
    input:shape({address:commonAddress,reportHash:hash},['address'],true),cost:14,output:shape({...registryFields,record:nullable(passportRecord),expectedReportHashMatches:nullable(bool)})
  },
  agent_get_policy: {
    note:'Read registry policy and recompute the policy hash. Policies are advisory outside integrated precheck flows.',
    input:shape({address:commonAddress},['address'],true),cost:14,output:shape({...registryFields,record:nullable(policyRecord)})
  },
  agent_transaction_precheck: {
    note:'Evaluate a proposed transaction without broadcast. Stop for DENY, UNKNOWN, expiry, or pending human approval. Bind each result to its exact proposal and current policy.',
    input:precheckInput,cost:32,
    output:shape({ ...network, proposalHash:hash,resultHash:hash,requestedChainId:int,registryAddress:nullable(commonAddress),
      walletAddress:commonAddress,to:commonAddress,valueWei:str,method:nullable(obj),
      decision:{enum:['ALLOW','DENY','UNKNOWN']},riskLevel:str,checks:array(outputCheck),reasons:array(str),reasonDetails:array(shape({code:str,zh:str,en:str})),
      policyVersion:nullable(int),policyHash:nullable(hash),simulated:bool,simulation:str,
      checkedAt:str,expiresAt:str,requiresHumanApproval:bool,broadcast:{const:false} })
  }
};
const subtitles = {
  INVALID_AGENT_INPUT:['输入无效，请检查地址和请求字段。','Invalid input. Check the address and request fields.'],
  SECURITY_RATE_LIMIT:['安全查询额度已达到上限，请稍后重试。','Security query rate limit reached. Retry later.'],
  RPC_CHAIN_MISMATCH:['RPC 网络与选择的链不一致。','The RPC network does not match the selected chain.'],
  RPC_BLOCK_CHANGED:['查询区块已改变，请重新检查。','The observed block changed. Run the check again.'],
  SECURITY_DATA_UNAVAILABLE:['安全数据当前不可用。','Security data is currently unavailable.']
};
function failure(status,error) {
  const [zh,en]=subtitles[error]??subtitles.SECURITY_DATA_UNAVAILABLE;
  return { status,data:{ error,messages:{ zh,en } } };
}
export const securityTools = Object.entries(all).map(([name,entry])=>({
  name,description:entry.note,inputSchema:entry.input,outputSchema:entry.output,
  annotations:{ readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:true }
}));
export const securityRoutes = {
  '/v1/agent/scan':['GET','agent_security_scan'],
  '/v1/agent/passport':['GET','agent_get_passport'],
  '/v1/agent/policy':['GET','agent_get_policy'],
  '/v1/agent/precheck':['POST','agent_transaction_precheck']
};
const owns = (map,key)=>Object.hasOwn(map,key);
export const isSecurityTool = name => typeof name==='string' && owns(all,name);

export function parseSecurityQuery(parameters) {
  const entries=[...parameters];
  if(new Set(entries.map(([key])=>key)).size!==entries.length)throw new Error('INVALID_AGENT_INPUT');
  return Object.fromEntries(entries);
}

function validate(name,input,strict) {
  const spec=all[name].input;
  if(!input||Object.getPrototypeOf(input)!==Object.prototype)throw new Error();
  if(name==='agent_transaction_precheck'&&!strict) { parsePrecheck(input); return; }
  if(Object.keys(input).some(key=>!owns(spec.properties,key))||spec.required.some(key=>!owns(input,key)))throw new Error();
  if(name==='agent_transaction_precheck'){parsePrecheck(input);return;}
  agentAddress(input.address);
  if(owns(input,'language')&&!['zh','en'].includes(input.language))throw new Error();
  if(owns(input,'reportHash')&&(typeof input.reportHash!=='string'||!new RegExp(hash.pattern).test(input.reportHash)))throw new Error();
}

export async function reserveSecurityBudget(env,time,cost,key='agent-security-global',limit=240) {
  if(!env.MONITOR_DB)return false;
  const bucket=Math.floor(time/60000);
  const row=await env.MONITOR_DB.prepare(
    'INSERT INTO request_limits(ip_hash,bucket,hits) VALUES(?,?,?) ON CONFLICT(ip_hash,bucket) DO UPDATE SET hits=hits+excluded.hits WHERE hits+excluded.hits<=? RETURNING hits'
  ).bind(key,bucket,cost,limit).first();
  return Boolean(row);
}

export async function securityService(name,input,env,{
  now=Date.now,fetcher=fetch,lookupAgent=verifyAgent,modelFetcher=fetch,authorization=null,strict=false
}={}) {
  try { validate(name,input,strict); } catch { return failure(400,'INVALID_AGENT_INPUT'); }
  try {
    if(!await reserveSecurityBudget(env,now(),all[name].cost,'agent-security-global',env.AGENT_SECURITY_MODE==='local'?12_000:240))return failure(429,'SECURITY_RATE_LIMIT');
    const settings={now,fetcher};
    if(name==='agent_verify') {
      const data=await lookupAgent(input.address,{rpcUrl:env.AGENT_MAINNET_RPC_URL,now,fetcher});
      return { status:data.verificationStatus==='unavailable'?503:200,data };
    }
    if(name==='agent_security_scan') {
      const report=await scanWallet(input,env,settings);
      const canUseAi = Boolean(input.language&&aiConfigured(env)
        && (env.AI_PROVIDER!=='openai'||(env.EXPLAIN_API_TOKEN&&authorization==='Bearer '+env.EXPLAIN_API_TOKEN)));
      const useAi = canUseAi&&await reserveSecurityBudget(env,now(),1,'ai-global',2);
      return {status:200,data:{ ...report,explanation:await explainScan(report,input.language??'zh',{ env,fetcher:modelFetcher,useAi }) }};
    }
    if(name==='agent_transaction_precheck') return {status:200,data:await precheckTransaction(input,env,settings)};
    const address=agentAddress(input.address).toLowerCase();
    const passport=name==='agent_get_passport';
    if(env.AGENT_SECURITY_MODE!=='local'&&!env.AGENT_GUARDIAN_REGISTRY_ADDRESS){
      return {status:200,data:{version:AGENT_GUARDIAN_VERSION,address,chainId:56,environment:'BSC_MAINNET',
        blockNumber:null,blockHash:null,checkedAt:new Date(now()).toISOString(),status:'NOT_DEPLOYED',
        sourceContract:null,error:null,record:null,...(passport?{expectedReportHashMatches:null}:{})}};
    }
    const rpc=await createSnapshot(env,settings), source=await registrySource(rpc,env);
    const state=await (passport?readPassport:readPolicy)(rpc,source,address);
    await rpc.confirmBlock();
    const data={ version:AGENT_GUARDIAN_VERSION,address,chainId:rpc.chainId,environment:rpc.environment,
      blockNumber:rpc.blockNumber,blockHash:rpc.blockHash,checkedAt:new Date(now()).toISOString(),...state };
    if(passport) data.expectedReportHashMatches=input.reportHash&&state.record
      ? input.reportHash.toLowerCase()===state.record.reportHash : null;
    return {status:state.status==='UNAVAILABLE'?503:200,data};
  } catch(error) { return failure(503,error instanceof SecurityError?error.code:'SECURITY_DATA_UNAVAILABLE'); }
}

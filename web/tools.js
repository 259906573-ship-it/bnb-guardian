import { Interface, getAddress, isAddress, keccak256, parseUnits, toUtf8Bytes } from 'ethers';
import { canonicalJson } from '../src/agent-report.js';
import { preparePassportDraft,verifyReportHash } from '../src/security/report.js';
import { calculatePolicyHash } from '../src/security/registry.js';
import abi from '../deployments/AgentGuardianRegistry.abi.json' with {type:'json'};
import { addressOk, HASH, ZERO } from './base.js';

const tokenInterface=new Interface(['function transfer(address,uint256) returns(bool)','function approve(address,uint256) returns(bool)']);
const registryInterface=new Interface(abi);
const UINT=(1n<<256n)-1n;

export function address(value) {
  const candidate=String(value??'').trim();
  if(!addressOk(candidate)||!isAddress(candidate))throw new Error('ADDRESS');
  return getAddress(candidate);
}
function decimal(value,decimals,max=UINT){
  const str=String(value??'').trim();
  if(!/^(0|[1-9]\d*)(\.\d+)?$/.test(str)||str.length>100)throw new Error('AMOUNT');
  let result;
  try{result=parseUnits(str,decimals);}catch{throw new Error('AMOUNT');}
  if(result>max)throw new Error('AMOUNT');
  return result;
}
function count(value,max){
  const str=String(value??'').trim(), n=Number(str);
  if(!/^[1-9]\d*$/.test(str)||!Number.isSafeInteger(n)||n>max)throw new Error('VERSION');
  return n;
}
function cliPreview(draft){
  if(draft.chainId!==56)return null;
  return `baw contract-call preview --binanceChainId 56 --from ${draft.from} --to ${draft.to} --value 0 --inputData ${draft.data} --json`;
}
export function makePrecheck(fields,mode,config){
  const walletAddress=address(fields.walletAddress);
  const input={walletAddress,chainId:config.chainId,to:null,valueWei:'0',data:'0x'};
  if(mode==='developer'){
    input.chainId=count(fields.chainId,4294967295);
    input.to=address(fields.to);
    const value=String(fields.valueWei??'').trim();
    if(!/^(0|[1-9]\d{0,77})$/.test(value)||BigInt(value)>UINT)throw new Error('AMOUNT');
    input.valueWei=value;
    input.data=String(fields.data??'').trim().toLowerCase();
    if(!/^0x(?:[0-9a-f]{2}){0,1536}$/.test(input.data))throw new Error('DATA');
  }else{
    const method=fields.method;
    const recipient=address(fields.recipient);
    if(method==='BNB'){input.to=recipient;input.valueWei=decimal(fields.units,18).toString();}
    else{
      if(!['TRANSFER','APPROVE'].includes(method))throw new Error('DATA');
      const token=config.tokens.find(t=>t.address.toLowerCase()===String(fields.token).toLowerCase());
      if(!token)throw new Error('TOKEN');
      input.to=address(token.address);
      const amount=method==='APPROVE'&&fields.unlimited==='on'?UINT:decimal(fields.units,token.decimals);
      input.data=tokenInterface.encodeFunctionData(method.toLowerCase(),[recipient,amount]);
    }
  }
  if(String(fields.policyVersion??'').trim())input.policyVersion=count(fields.policyVersion,0xffffffff);
  if(String(fields.policyHash??'').trim()){
    input.policyHash=fields.policyHash.trim().toLowerCase();
    if(!HASH.test(input.policyHash))throw new Error('HASH');
  }
  return input;
}

export function makePolicy(s,fields,action){
  const chainId=s.config.chainId, from=address(s.address), current=s.policy?.record;
  const validSource=s.policy?.address?.toLowerCase()===from.toLowerCase()&&s.policy?.chainId===chainId
    &&['ACTIVE','INACTIVE','NOT_REGISTERED'].includes(s.policy?.status)&&s.policy?.sourceContract;
  const to=validSource?address(s.policy.sourceContract):null;
  if(action==='disablePolicy'){
    if(!to||!current?.hashVerified||current.disabled)throw new Error('POLICY_CONTEXT');
    const draft={action,chainId,from,to,valueWei:'0',policyVersion:current.version,policyHash:current.policyHash,
      data:registryInterface.encodeFunctionData(action),broadcast:false};
    if(chainId===56)draft.cli=cliPreview(draft);
    return draft;
  }
  const policyName=String(fields.policyName??'').trim().slice(0,72);
  const version=count(fields.policyVersion,0xffffffff);
  const perTransactionLimitWei=decimal(fields.single,18,(1n<<128n)-1n);
  const dailyLimitWei=decimal(fields.daily,18,(1n<<128n)-1n);
  if(perTransactionLimitWei>dailyLimitWei)throw new Error('LIMIT');
  const targets=String(fields.targets??'').trim().split(/\s+/).filter(Boolean).map(x=>address(x).toLowerCase()).sort();
  if(targets.length>24||targets.length!==new Set(targets).size)throw new Error('TARGETS');
  const settings={dailyLimitWei:dailyLimitWei.toString(),perTransactionLimitWei:perTransactionLimitWei.toString(),effectiveAt:0,
    requiresHumanConfirmation:fields.requiresHumanConfirmation==='on',blockUnknownContracts:fields.blockUnknownContracts==='on',
    blockUnlimitedApprovals:fields.blockUnlimitedApprovals==='on',allowedTargets:targets};
  const expectedVersion=(current?.version??0)+1;
  if(to&&version!==expectedVersion)throw new Error('VERSION');
  const policyHash=to?calculatePolicyHash(chainId,to,{address:from,version,settings}):null;
  const draft={action,chainId,from,policyName,policyVersion:version,settings,policyHash,broadcast:false};
  if(!policyHash)draft.localDraftHash=keccak256(toUtf8Bytes(canonicalJson({chainId,from:from.toLowerCase(),version,settings})));
  if(action==='hash')return draft;
  if(!to||!['registerPolicy','updatePolicy'].includes(action)||(action==='registerPolicy'&&current)||(action==='updatePolicy'&&!current?.hashVerified))throw new Error('POLICY_CONTEXT');
  Object.assign(draft,{to,valueWei:'0',data:registryInterface.encodeFunctionData(action,[settings])});
  if(chainId===56)draft.cli=cliPreview(draft);
  return draft;
}

export function preparePassport(report,row,action){
  if(!row?.sourceContract||!['ACTIVE','INACTIVE','NOT_REGISTERED'].includes(row.status)
    || !report?.walletAddress ||row.address.toLowerCase()!==report.walletAddress.toLowerCase()
    ||row.chainId!==report.chainId||row.environment!==report.environment
    ||(action==='registerPassport'&&row.record)||(action==='updatePassport'&&!row.record))throw new Error('PASSPORT_CONTEXT');
  const draft=preparePassportDraft(report,{registryAddress:row.sourceContract,action,validUntil:Math.floor(Date.now()/1000)+86400});
  if(draft.chainId===56)draft.cli=cliPreview(draft);
  return draft;
}
export { verifyReportHash };

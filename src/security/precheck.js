import { id,toQuantity,keccak256,toUtf8Bytes } from 'ethers';
import { AGENT_GUARDIAN_VERSION, agentAddress } from '../agent-verify.js';
import { TOKEN_ABI, WRAPPED_ABI, MAX_UINT256, catalogFor, reviewedExposure } from './catalog.js';
import { SecurityError, createSnapshot, securitySettings, uintInput } from './rpc.js';
import { canonicalJson } from '../agent-report.js';
import { registrySource, readPolicy } from './registry.js';

const ALLOWED_FIELDS = new Set(['walletAddress','address','chainId','to','value','valueWei','data','policyVersion','policyHash','expectedPolicyHash']);
const HASH = /^0x[0-9a-f]{64}$/i;
const PROXY_SLOTS = ['eip1967.proxy.implementation','eip1967.proxy.beacon'].map(label=>toQuantity(BigInt(id(label))-1n));
const addr = value => agentAddress(value).toLowerCase();
const CHECK_TEXT = {
  CHECK_EVIDENCE_EXPIRED:['本次检查的区块证据已超过有效期。','The block evidence expired during this check.'],
  WRONG_CHAIN:['交易网络与检查网络不一致。','The proposed chain does not match the checked chain.'],
  ACTIVE_POLICY:['未能验证一份已生效的策略。','No active, verified policy was available.'],
  EXPECTED_POLICY:['提交的策略版本或哈希与当前链上记录不一致，或当前记录无法核验。','The expected policy version or digest is stale or cannot be checked.'],
  SINGLE_NATIVE_LIMIT:['原生 BNB 金额超过单笔额度。','The native BNB value exceeds the single-transaction limit.'],
  DAILY_NATIVE_LIMIT:['原生 BNB 金额已超过每日额度。','The native BNB value alone exceeds the daily limit.'],
  DAILY_NATIVE_HISTORY_UNAVAILABLE:['无法核对完整的每日 BNB 支出。','Complete daily BNB spending evidence is unavailable.'],
  UNKNOWN_CONTRACT_OR_CALL_FORBIDDEN:['策略禁止该未知合约或调用。','The policy forbids this unknown contract or call.'],
  CALL_CANNOT_BE_DECODED:['当前支持范围无法解码此调用。','This call cannot be decoded within the supported scope.'],
  UNLIMITED_APPROVAL:['请求授予无限额度，需要拒绝或取得进一步证据。','The request grants unlimited approval and is denied or requires further evidence.'],
  REVIEWED_HIGH_RISK_TARGET:['目标合约在已核对的高风险清单中。','The target is in the reviewed high-risk list.'],
  REVIEWED_HIGH_RISK_SPENDER:['授权对象在已核对的高风险清单中。','The spender is in the reviewed high-risk list.'],
  REVIEWED_HIGH_RISK_RECIPIENT:['接收对象在已核对的高风险清单中。','The recipient is in the reviewed high-risk list.'],
  CONTRACT_TARGET_ALLOWLIST:['调用目标超出已登记的合约范围。','The call target is outside the registered allowlist.'],
  SPENDER_ALLOWLIST:['授权对象超出已登记的合约范围。','The spender is outside the registered allowlist.'],
  SPENDER_SUPPORT:['未能确认授权对象在支持范围。','The spender could not be confirmed as supported.'],
  UNVERIFIED_PROXY_IMPLEMENTATION:['识别到代理，当前实现未经核对。','A proxy was detected and its implementation is unverified.'],
  ETH_CALL_REVERTED:['交易在当前区块的只读仿真中回退。','The read-only simulation reverted at this block.'],
  ERC20_FALSE_RETURN:['代币合约返回 false。','The token returned false.']
};

export function parsePrecheck(input) {
  if (!input || Object.getPrototypeOf(input)!==Object.prototype || Object.keys(input).some(key=>!ALLOWED_FIELDS.has(key))
    || !Number.isSafeInteger(input.chainId) || input.chainId<1
    || ('walletAddress' in input && 'address' in input) || ('value' in input && 'valueWei' in input)
    || ('policyHash' in input && 'expectedPolicyHash' in input)) throw new Error('INVALID_PRECHECK_INPUT');
  const policyHash = input.policyHash??input.expectedPolicyHash??null;
  const policyVersion = input.policyVersion??null;
  const data = input.data;
  if (typeof data!=='string' || !/^0x(?:[0-9a-f]{2}){0,1536}$/i.test(data)
    || (policyHash!==null && (typeof policyHash!=='string'||!HASH.test(policyHash)))
    || (policyVersion!==null && (!Number.isInteger(policyVersion)||policyVersion<1||policyVersion>0xffffffff))) {
    throw new Error('INVALID_PRECHECK_INPUT');
  }
  return { address:addr(input.walletAddress??input.address), to:addr(input.to),chainId:input.chainId,
    data:data.toLowerCase(),value:uintInput(input.valueWei??input.value),policyVersion,policyHash:policyHash?.toLowerCase()??null };
}

const digest = data => keccak256(toUtf8Bytes(canonicalJson(data)));

export function transactionProposalHash(input) {
  const tx=parsePrecheck(input);
  return digest({ schema:'agent-guardian/transaction-proposal/1', ...tx, value:tx.value.toString() });
}

export function precheckResultHash(result) {
  const {proposalHash,chainId,requestedChainId,environment,walletAddress,to,valueWei,policyVersion,policyHash,registryAddress,
    blockNumber,blockHash,checkedAt,expiresAt,decision,requiresHumanApproval}=result;
  return digest({schema:'agent-guardian/precheck-result/1',proposalHash,chainId,requestedChainId,environment,walletAddress,to,valueWei,
    policyVersion,policyHash,registryAddress,blockNumber,blockHash,checkedAt,expiresAt,decision,requiresHumanApproval});
}

function decode(tx,catalog,code) {
  if (code==='0x' && tx.data==='0x' && BigInt(tx.to)>0xffffn) return { method:'NATIVE_TRANSFER' };
  if (code==='0x') return { method:'UNKNOWN_CALL' };
  const token = catalog.tokens.find(row=>row.address===tx.to);
  if (!token) return { method:'UNKNOWN_CALL' };
  for (const [iface,names] of [[TOKEN_ABI,['transfer','approve']],
    ...(tx.to===catalog.wrapped?[[WRAPPED_ABI,['deposit','withdraw']]]:[])]) {
    for(const name of names) {
      if (!tx.data.startsWith(iface.getFunction(name).selector)) continue;
      try {
        const args=Array.from(iface.decodeFunctionData(name,tx.data));
        if (iface.encodeFunctionData(name,args).toLowerCase()!==tx.data) continue;
        const result = { method:name.toUpperCase(), token:token.address,symbol:token.symbol };
        if (name==='approve'||name==='transfer') return { ...result, counterparty:addr(args[0]),amountRaw:args[1].toString() };
        return args.length?{ ...result,amountRaw:args[0].toString() }:result;
      } catch { return { method:'UNKNOWN_CALL' }; }
    }
  }
  return { method:'UNKNOWN_CALL' };
}

export async function precheckTransaction(input,env={},options={}) {
  const tx = parsePrecheck(input);
  const settings = securitySettings(env), now = options.now??Date.now;
  const checks = [];
  const add=(code,status,evidence=null)=>checks.push({ code,status,evidence });
  let rpc, policy, source, method=null, simulated=false;
  const proposalHash=transactionProposalHash(input);
  let simulation='NOT_RUN';
  const route = (check) => checks.some(row=>row.status===check);
  const finish = () => {
    const checkedAt=now();
    const validUntil=Math.min(checkedAt+45_000,rpc&&!settings.local?rpc.blockTimestamp*1000+120_000:Infinity);
    if(validUntil<=checkedAt)add('CHECK_EVIDENCE_EXPIRED','UNKNOWN');
    const decision = route('FAIL') ? 'DENY' : route('UNKNOWN') ? 'UNKNOWN' : 'ALLOW';
    const reasons=checks.filter(row=>row.status==='FAIL'||row.status==='UNKNOWN').map(row=>row.code);
    const result={
      proposalHash,requestedChainId:tx.chainId,registryAddress:source?.sourceContract??null,
      version:AGENT_GUARDIAN_VERSION,chainId:settings.chainId,environment:settings.environment,
      walletAddress:tx.address,to:tx.to,valueWei:tx.value.toString(),method,
      decision,riskLevel:decision==='DENY'?'HIGH':decision==='UNKNOWN'?'UNKNOWN':method?.method==='APPROVE'?'MEDIUM':'LOW',
      checks,reasons,reasonDetails:reasons.map(code=>{
        const [zh,en]=CHECK_TEXT[code]??['该条件失败或缺少可核验数据，请查看对应检查结果。','This check failed or lacks verifiable data. Review its details.'];
        return {code,zh,en};
      }),
      policyVersion:policy?.version??null,policyHash:policy?.policyHash??null,simulated,simulation,
      blockNumber:rpc?.blockNumber??null,blockHash:rpc?.blockHash??null,
      checkedAt:new Date(checkedAt).toISOString(),
      expiresAt:new Date(Math.max(checkedAt,validUntil)).toISOString(),
      requiresHumanApproval:decision!=='ALLOW'||method?.method==='APPROVE'||policy?.settings.requiresHumanConfirmation!==false,
      broadcast:false
    };
    return {...result,resultHash:precheckResultHash(result)};
  };
  if (tx.chainId!==settings.chainId) { add('WRONG_CHAIN','FAIL',{ requested:tx.chainId,expected:settings.chainId }); return finish(); }
  add('CHAIN','PASS');
  try {
    rpc = await createSnapshot(env,options);
    const catalog = catalogFor(env,rpc.local), reviewed=reviewedExposure(env,now());
    source = await registrySource(rpc,env);
    const [policyStatus,code] = await Promise.all([
      readPolicy(rpc,source,tx.address),rpc.code(tx.to).catch(()=>null)
    ]);
    policy = policyStatus.record;
    if (policyStatus.status==='ACTIVE'&&policy?.hashVerified) add('ACTIVE_POLICY','PASS');
    else add('ACTIVE_POLICY','UNKNOWN',policyStatus.status);
    if (policy?.hashVerified) {
      const mismatch = (tx.policyVersion!==null&&tx.policyVersion!==policy.version)||(tx.policyHash!==null&&tx.policyHash!==policy.policyHash);
      add('EXPECTED_POLICY',mismatch?'FAIL':'PASS',{ version:policy.version,hash:policy.policyHash });
    } else if (tx.policyVersion!==null || tx.policyHash!==null) add('EXPECTED_POLICY','UNKNOWN');
    const controls = policyStatus.status==='ACTIVE'&&policy?.hashVerified?policy.settings:null;
    if (controls) {
      add('SINGLE_NATIVE_LIMIT',tx.value>BigInt(controls.perTransactionLimitWei)?'FAIL':'PASS',{ scope:'BNB_NATIVE_VALUE_EXCLUDING_GAS',limitWei:controls.perTransactionLimitWei });
      if (tx.value===0n) add('DAILY_NATIVE_LIMIT','NOT_APPLICABLE',{ scope:'ZERO_NATIVE_VALUE_EXCLUDING_GAS' });
      else if (tx.value>BigInt(controls.dailyLimitWei)) add('DAILY_NATIVE_LIMIT','FAIL',{ limitWei:controls.dailyLimitWei });
      else add('DAILY_NATIVE_HISTORY_UNAVAILABLE','UNKNOWN',{ limitWei:controls.dailyLimitWei,completeHistory:false });
    }
    if (code===null) { add('TARGET_CODE_UNAVAILABLE','UNKNOWN'); return finish(); }
    method=decode(tx,catalog,code);
    if (code!=='0x' && method.method!=='UNKNOWN_CALL') {
      try {
        const slots=await Promise.all(PROXY_SLOTS.map(slot=>rpc.storage(tx.to,slot)));
        const clone=/^0x363d3d373d3d3d363d73[0-9a-f]{40}5af43d82803e903d91602b57fd5bf3$/i.test(code);
        if (clone||slots.some(value=>value!==0n)) add('UNVERIFIED_PROXY_IMPLEMENTATION','UNKNOWN');
      } catch { add('PROXY_CHECK_UNAVAILABLE','UNKNOWN'); }
    }

    const reviewedRisk = account=>reviewed?.entries.some(row=>row.address===account&&row.classification==='HIGH_RISK');
    if (reviewedRisk(tx.to)) add('REVIEWED_HIGH_RISK_TARGET','FAIL',{ source:reviewed.source });
    if (method.method==='UNKNOWN_CALL') {
      if (controls?.blockUnknownContracts) add('UNKNOWN_CONTRACT_OR_CALL_FORBIDDEN','FAIL');
      else add('CALL_CANNOT_BE_DECODED','UNKNOWN');
    } else {
      add('SUPPORTED_METHOD','PASS',{ method:method.method });
      if (['TRANSFER','APPROVE','WITHDRAW'].includes(method.method)&&tx.value!==0n) add('UNEXPECTED_NATIVE_VALUE','FAIL');
    }
    if (controls && code!=='0x' && controls.allowedTargets.length) {
      add('CONTRACT_TARGET_ALLOWLIST',controls.allowedTargets.includes(tx.to)?'PASS':'FAIL');
    }
    if (method.method==='APPROVE') {
      const amount=BigInt(method.amountRaw);
      add('UNLIMITED_APPROVAL',amount===MAX_UINT256?(controls?.blockUnlimitedApprovals?'FAIL':'UNKNOWN'):'PASS');
      if (amount>0n) {
        if (reviewedRisk(method.counterparty)) add('REVIEWED_HIGH_RISK_SPENDER','FAIL',{ source:reviewed.source });
        const spenderKnown = catalog.pairs.some(row=>row.token===tx.to&&row.spender===method.counterparty);
        const spenderCode = spenderKnown ? await rpc.code(method.counterparty).catch(()=>null) : null;
        if (!spenderKnown) add('SPENDER_SUPPORT',controls?.blockUnknownContracts?'FAIL':'UNKNOWN');
        else add('SPENDER_SUPPORT',spenderCode&&spenderCode!=='0x'?'PASS':'UNKNOWN');
        if (controls?.allowedTargets.length) add('SPENDER_ALLOWLIST',controls.allowedTargets.includes(method.counterparty)?'PASS':'FAIL');
      }
    }
    if (method.method==='TRANSFER' && reviewedRisk(method.counterparty)) add('REVIEWED_HIGH_RISK_RECIPIENT','FAIL',{ source:reviewed.source });
    if (method.method==='TRANSFER' && !route('FAIL')) {
      const recipientCode = await rpc.code(method.counterparty).catch(()=>null);
      if (recipientCode===null) add('RECIPIENT_CODE_UNAVAILABLE','UNKNOWN');
      else if (recipientCode!=='0x'||BigInt(method.counterparty)<=0xffffn) {
        if (controls?.blockUnknownContracts&&!controls.allowedTargets.includes(method.counterparty)) add('UNKNOWN_TOKEN_RECIPIENT','FAIL');
        else add('CONTRACT_RECIPIENT_OUTSIDE_SIMULATION_SCOPE','UNKNOWN');
      }
    }
    if (method.method!=='UNKNOWN_CALL' && !route('FAIL')) {
      try {
        const raw=await rpc.callRaw({ from:tx.address,to:tx.to,value:toQuantity(tx.value),data:tx.data });
        if (typeof raw!=='string'||!/^0x(?:[0-9a-f]{2})*$/i.test(raw)||raw.length>1024) throw new SecurityError('INVALID_SIMULATION_RESPONSE');
        simulated=true;
        simulation='PASSED';
        if (method.method==='TRANSFER'||method.method==='APPROVE') {
          if (raw.length!==66 || (BigInt(raw)!==0n&&BigInt(raw)!==1n)) throw new SecurityError('INVALID_ERC20_RETURN');
          if (BigInt(raw)===0n) { add('ERC20_FALSE_RETURN','FAIL'); simulation='REVERTED'; }
        } else if (raw!=='0x') throw new SecurityError('INVALID_SIMULATION_RESPONSE');
        if (simulation==='PASSED') add('ETH_CALL_SIMULATION','PASS');
      } catch (error) {
        simulated=error.code==='RPC_CALL_REVERTED';
        simulation=simulated?'REVERTED':'UNAVAILABLE';
        add(simulated?'ETH_CALL_REVERTED':'ETH_CALL_UNAVAILABLE',simulated?'FAIL':'UNKNOWN');
      }
    }
    try { await rpc.confirmBlock(); }
    catch (error) {
      // A changed snapshot cannot support a stale outcome based on chain evidence.
      if (route('FAIL')) {
        for (const row of checks) if (row.status==='FAIL'&&!['UNEXPECTED_NATIVE_VALUE'].includes(row.code)) row.status='UNKNOWN';
      }
      add(error.code??'RPC_SNAPSHOT_UNAVAILABLE','UNKNOWN');
    }
  } catch (error) {
    add(error.code??'PRECHECK_DATA_UNAVAILABLE','UNKNOWN');
  }
  return finish();
}

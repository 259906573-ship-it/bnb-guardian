import { AGENT_GUARDIAN_VERSION, agentAddress } from '../agent-verify.js';
import { TOKEN_ABI, MAX_UINT256, TOKEN_SOURCE, ROUTER_SOURCE, cmp, catalogFor, reviewedExposure } from './catalog.js';
import { createSnapshot } from './rpc.js';
import { readPolicy, registrySource, scanIdentity } from './registry.js';
import { scanVenus } from './venus.js';
import { RULE_VERSION, scoreWallet } from './scoring.js';
import { SCHEMA_VERSION, securityReportHash } from './report.js';

async function readAssets(rpc, catalog, address) {
  return Promise.all([
    rpc.balance(address).then(amount=>({ symbol:'BNB',decimals:18,address:null,balanceRaw:amount.toString(),priceUsd:null,error:null }),
      ()=>({ symbol:'BNB',decimals:18,address:null,balanceRaw:null,priceUsd:null,error:'NATIVE_BALANCE_UNAVAILABLE' })),
    ...catalog.tokens.map(async token=>{
      const item = { ...token, metadataVerified:false,balanceRaw:null,priceUsd:null,error:null };
      const [balance,symbol,decimals] = await Promise.allSettled([
        rpc.call(token.address,TOKEN_ABI,'balanceOf',[address]),
        rpc.call(token.address,TOKEN_ABI,'symbol'),
        rpc.call(token.address,TOKEN_ABI,'decimals')
      ]);
      if (balance.status==='fulfilled') item.balanceRaw=balance.value[0].toString();
      item.metadataVerified = symbol.status==='fulfilled' && symbol.value[0]===token.symbol &&
        decimals.status==='fulfilled' && Number(decimals.value[0])===token.decimals;
      if (!item.metadataVerified) item.error='TOKEN_METADATA_UNVERIFIED';
      else if (item.balanceRaw===null) item.error='TOKEN_BALANCE_UNAVAILABLE';
      return item;
    })
  ]);
}

async function readApprovals(rpc, catalog, address, assets, exposure) {
  const pairs = new Map(catalog.pairs.map(row=>[row.token+':'+row.spender,row]));
  for (const entry of exposure?.entries??[]) for (const token of catalog.tokens) {
    const key = token.address+':'+entry.address;
    if (!pairs.has(key)) pairs.set(key,{ token:token.address,spender:entry.address,name:null,support:'unknown' });
  }
  const checkedSpenders = new Map([...new Set([...pairs.values()].map(row=>row.spender))]
    .map(spender=>[spender,rpc.code(spender).then(code=>code==='0x' ? 'NO_CODE' : 'CONTRACT',()=>'UNKNOWN')]));
  const rows = await Promise.all([...pairs].sort(([a],[b])=>cmp(a,b)).map(async ([,row])=>{
    const asset = assets.find(item=>item.address===row.token);
    const code = await checkedSpenders.get(row.spender);
    const knownHighRisk = exposure?.entries.some(entry=>entry.address===row.spender && entry.classification==='HIGH_RISK')??false;
    const item = { ...row,code,knownHighRisk,allowanceRaw:null,unlimited:null,relationship:'UNKNOWN',error:null };
    if (code==='UNKNOWN') item.error='SPENDER_CODE_UNAVAILABLE';
    if (row.support==='supported' && code!=='CONTRACT') item.support='unknown';
    try {
      const [allowance] = await rpc.call(row.token,TOKEN_ABI,'allowance',[address,row.spender]);
      item.allowanceRaw=allowance.toString();
      item.unlimited=allowance===MAX_UINT256;
      const balance = asset?.balanceRaw;
      item.relationship = allowance===0n ? 'NO_ACTIVE_ALLOWANCE' : balance==null ? 'UNKNOWN'
        : allowance>BigInt(balance) ? 'EXCEEDS_BALANCE' : 'WITHIN_BALANCE';
      if (asset?.error) item.error=asset.error;
    } catch { item.error='ALLOWANCE_UNAVAILABLE'; }
    return item;
  }));
  return rows;
}

export async function scanWallet(input, env = {}, options = {}) {
  const address = agentAddress(input.address).toLowerCase();
  const now = options.now??Date.now;
  const rpc = await createSnapshot(env,options);
  const catalog = catalogFor(env,rpc.local);
  const exposure = reviewedExposure(env,now());
  const source = await registrySource(rpc,env);
  const [assets,defi,policyStatus,agentIdentity] = await Promise.all([
    readAssets(rpc,catalog,address), scanVenus(rpc,catalog,address), readPolicy(rpc,source,address), scanIdentity(rpc,source,address)
  ]);
  const approvals = await readApprovals(rpc,catalog,address,assets,exposure);
  await rpc.confirmBlock();
  const score = scoreWallet({ approvals,defi,policy:policyStatus,identity:agentIdentity,exposure:exposure?.entries.length>0 });
  const unknownData = [{ scope:'wallet.assets_outside_catalog',reason:'NO_WALLET_WIDE_INDEX' },
    { scope:'wallet.authorization_pairs_outside_catalog',reason:'NO_APPROVAL_HISTORY_INDEX' },
    { scope:'wallet.asset_prices',reason:'NO_SPOT_PRICE_FEED' },
    { scope:'wallet.defi_outside_core_markets',reason:'SCOPED_VENUS_ADAPTER' }];
  if (agentIdentity.status==='UNAVAILABLE') unknownData.push({ scope:'identity',reason:'AGENT_ID_UNAVAILABLE' });
  if (defi.warning) unknownData.push({ scope:'venus',reason:defi.warning });
  if (!exposure) unknownData.push({ scope:'exposure',reason:'NO_REVIEWED_EXPOSURE_LIST' });
  if (['UNAVAILABLE','NOT_DEPLOYED','UNVERIFIED'].includes(policyStatus.status)) unknownData.push({ scope:'policy',reason:policyStatus.status });
  for(const row of assets) if(row.error)unknownData.push({ scope:'asset:'+(row.address??'BNB'),reason:row.error });
  for(const row of approvals) if(row.error)unknownData.push({ scope:'approval:'+row.token+':'+row.spender,reason:row.error });
  const core = {
    schemaVersion:SCHEMA_VERSION, version:AGENT_GUARDIAN_VERSION, environment:rpc.environment,
    walletAddress:address,chainId:rpc.chainId,agentIdentity,blockNumber:rpc.blockNumber,blockHash:rpc.blockHash,
    scannedAt:new Date(now()).toISOString(),ruleVersion:RULE_VERSION,
    coverage:{ status:score.securityScore===null?'INSUFFICIENT_COVERAGE':'LIMITED_SCOPE',
      assets:{ native:true,tokenAddresses:catalog.tokens.map(row=>row.address),source:rpc.local?null:TOKEN_SOURCE },
      approvals:{ pairs:approvals.map(row=>({ token:row.token,spender:row.spender,support:row.support })),
        historicalDiscovery:false,sources:rpc.local?[]:[ROUTER_SOURCE] },
      defi:{ markets:catalog.venus?.markets.map(row=>row.address)??[], sources:defi.sources },
      exposure:exposure?{ source:exposure.source,reviewedAt:exposure.reviewedAt,addresses:exposure.entries.map(row=>row.address) }:null,
      dimensions:score.dimensions },
    assets,approvals,defiPositions:[defi],policyStatus,
    unknownData,findings:score.findings,securityScore:score.securityScore,riskLevel:score.riskLevel,
    confidenceLevel:score.confidenceLevel,observedSeverity:score.observedSeverity
  };
  return { ...core,reportHash:securityReportHash(core) };
}

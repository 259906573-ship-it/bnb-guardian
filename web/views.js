import { AGENT_GUARDIAN_VERSION } from '../src/version.js';
import { ADDRESS,HASH,NAME,GITHUB,BSC,esc,pair,tx,amount,date,nav,btn,ext,badge,k,title,field,copyBtn,explorer,safeSource,reportEnvironment,nice,shortAddress } from './base.js';
import { passportView, policyView, precheckView, developerView, quickStartView } from './workbench.js';

const FEATURES=[
  ['verify','◎',['Verify an Agent ID against its address and check the identity at a specific block.','按指定区块核验 Agent ID 与地址的对应关系。']],
  ['scan','⌁',['Inspect wallet balances, active allowances and Venus Core positions.','查看钱包余额、当前授权与 Venus Core 仓位。']],
  ['passport','▣',['Read security records, compare report hashes and distinguish issuance types.','读取安全记录、比对报告哈希并区分签发类型。']],
  ['policy','≡',['Prepare and review spending limits and contract permissions.','准备并审阅额度与合约权限。']],
  ['precheck','◇',['Evaluate a proposed transaction before it reaches your wallet.','在拟议交易进入钱包前完成检查。']],
  ['developers','⌘',['Use HTTP or MCP to bring Guardian checks into your own agent.','通过 HTTP 或 MCP 把 Guardian 检查接入你的 Agent。']]
];
const featureLabel={verify:['Agent Verify','Agent 身份验证'],scan:['Agent Scan','Agent 安全扫描'],passport:['Agent Passport','Agent 安全护照'],
 policy:['Agent Policy','Agent 安全策略'],precheck:['Transaction Precheck','交易预检查'],developers:['Guardian MCP','Guardian MCP']};
const pathMap={overview:'/',verify:'/verify',dashboard:'/dashboard',scan:'/scan',passport:'/passport',policy:'/policy',precheck:'/precheck',developers:'/developers',activate:'/activate','quick-start':'/quick-start',stats:'/stats'};
const pageNav=(state,key)=>`<a href="${pathMap[key]}" data-nav ${state.route===key?'aria-current="page"':''}>${esc(tx(state,key))}</a>`;
export const addressForm=(s,action,button,address=s.address)=>`<form class="address-form" data-form="${action}">${field(tx(s,'address'),'address',address,{placeholder:'0x…',required:true})}<button class="button primary" type="submit">${esc(button)}</button></form>`;

export function requestState(s,key){
  const job=s.jobs[key];
  if(job?.pending)return `<div class="notice busy" role="status"><i></i>${esc(tx(s,'checking'))}</div>`;
  if(job?.error)return `<div class="notice alert" role="alert"><span>${esc(job.error)}</span>${job.retry?btn('retry',tx(s,'retry'),'tiny',`data-job="${key}"`):''}</div>`;
  return '';
}

export function shell(s,body){
  return `<header class="site-header"><div class="frame masthead">
   <a href="/" data-nav class="brand" aria-label="Agent Guardian"><img src="/media/icon-192.png" alt="" width="34" height="34"><span>Agent<span class="brand-accent"> Guardian</span></span></a>
   <nav class="desktop-nav" aria-label="${esc(pair(s,'Primary navigation','主导航'))}">${['overview','verify','dashboard','scan','passport','policy','precheck','developers'].map(key=>pageNav(s,key)).join('')}</nav>
   <div class="mast-actions"><a class="github" href="${GITHUB}" target="_blank" rel="noopener noreferrer">GitHub</a>
   <div class="lang" aria-label="Language"><button type="button" data-action="language" data-lang="en" aria-pressed="${s.lang==='en'}">EN</button><button type="button" data-action="language" data-lang="zh" aria-pressed="${s.lang==='zh'}">中文</button></div>
   <button type="button" class="mobile-toggle" data-action="menu" aria-expanded="${s.menu}" aria-controls="mobile-nav" aria-label="${esc(pair(s,'Toggle navigation','展开导航'))}"><span aria-hidden="true">☰</span></button></div>
   </div><nav class="mobile-nav" id="mobile-nav" ${s.menu?'':'hidden'} aria-label="${esc(pair(s,'Mobile navigation','移动端导航'))}">${Object.keys(pathMap).map(key=>pageNav(s,key)).join('')}<a href="${GITHUB}" target="_blank" rel="noopener noreferrer">GitHub</a></nav>
   ${s.config.environment==='LOCAL_MOCK'?`<div class="environment-strip"><span>${tx(s,'demo')}</span><span>${esc(pair(s,'Local contract transactions only','仅本地合约交易'))}</span></div>`:''}
   </header>
   <main id="main" tabindex="-1">${body}</main>
   <footer class="footer"><div class="frame"><div class="footer-main"><a class="brand" href="/" data-nav><img src="/media/icon-192.png" alt="" width="30" height="30">Agent Guardian</a>
   <div class="footer-links">${ext(GITHUB,'GitHub')}<a href="/quick-start#user-guide" data-nav>${pair(s,'User guide','使用教程')}</a><a href="/stats" data-nav>${esc(tx(s,'stats'))}</a><a href="/agents">${pair(s,'Agent access','Agent 接入')}</a><a href="/developers" data-nav>${pair(s,'API Documentation','API 文档')}</a>
   ${s.config.registryAddress&&s.config.environment!=='LOCAL_MOCK'?explorer(s,s.config.registryAddress,s.config.environment):`<span>${pair(s,'Smart Contract','智能合约')} · ${esc(s.config.environment==='LOCAL_MOCK'?pair(s,'Local Registry','本地 Registry'):tx(s,'notDeployed'))}</span>`}
   ${ext('https://docs.bnbchain.org/','BNB Chain')}<a href="#disclaimer">${pair(s,'Security Disclaimer','安全声明')}</a><span class="mono">${AGENT_GUARDIAN_VERSION}</span></div></div>
   <p id="disclaimer">${esc(tx(s,'disclaimer'))}</p></div></footer>`;
}

function landing(s){
 const en=s.lang==='en';
 const steps=en?['Verify','Scan','Understand Risks','Register Passport','Set Policy','Precheck Transactions']:['验证身份','扫描钱包','理解风险','登记护照','设置策略','交易预检查'];
 const snippet=en?'# Read-only identity check':'# 只读身份检查';
 return `<div class="landing">
  <section class="frame hero" aria-labelledby="hero-title"><div class="hero-copy">
    <div class="eyebrow hero-label"><span class="mini-diamond"></span>${esc(tx(s,'nonCustodial'))}</div>
    <h1 id="hero-title">${en?'Every AI Agent<br>Needs a <em>Guardian.</em>':'每个 AI Agent<br>都需要一位<em>守护者。</em>'}</h1>
    <p class="hero-kicker">${pair(s,'Trust your Agent. Verify its actions.','信任你的 Agent，验证它的每一次行动。')}</p>
    <p class="hero-sub">${pair(s,'Verify Agent identities, detect wallet risks, register security policies and check transactions before execution.','验证 Agent 身份、检测钱包风险、登记安全策略，并在交易执行前完成检查。')}</p>
    <div class="actions">${nav(s,'/activate',pair(s,'Get Started','开始使用'),'primary')}${nav(s,'/scan',tx(s,'start'))}${nav(s,'/developers',tx(s,'explore'))}</div>
    <p class="muted">${pair(s,'Verify and scan for free. On-chain registration is optional and uses BNB for network gas.','验证和扫描免费。链上登记可选，需要支付 BNB 网络 Gas。')}</p>
    <div class="hero-meta"><span class="status-dot"></span>${esc(s.config.environment==='LOCAL_MOCK'?tx(s,'demo'):tx(s,'live'))}<span class="vertical"></span><a href="/dashboard" data-nav>${pair(s,'Open dashboard','打开安全控制台')}</a></div>
  </div><div class="hero-art">
    <div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div><div class="orbit-cross">+</div>
    <img class="hero-mascot" src="/media/guardian-mascot.webp" width="1254" height="1254" alt="${esc(pair(s,'Xiao Chuang, the Guardian assistant, holding a gold shield','小创安全助手手持金色盾牌'))}">
    <div class="art-caption"><span class="art-label">⌁ ${pair(s,'GUARDIAN ASSISTANT','安全助手')}</span><strong>${pair(s,'Meet Xiao Chuang','认识小创')}</strong></div>
  </div></section>
  <section class="network-band"><div class="frame band-inner">
    <span><b>◇</b> BNB Smart Chain</span><span><b>◎</b> ${pair(s,'Agent ID verification','Agent ID 验证')}</span><span><b>▣</b> ${pair(s,'Non-custodial workflow','非托管流程')}</span><span><b>⌘</b> HTTP API + MCP</span>
  </div></section>
  <section class="frame landing-section"><div class="landing-heading"><div class="eyebrow">${pair(s,'Capabilities','核心能力')}</div><h2>${pair(s,'Verify, inspect and review','从身份核验到交易审查')}</h2><p>${pair(s,'Trace checks to the observed network, block and scope.','每项检查都有可追溯的网络、区块和覆盖范围。')}</p></div>
   <div class="feature-grid">${FEATURES.map(([key,icon,text])=>`<a class="feature-card" href="${pathMap[key]}" data-nav><span class="feature-icon" aria-hidden="true">${icon}</span><h3>${esc(pair(s,...featureLabel[key]))}</h3><p>${esc(pair(s,...text))}</p></a>`).join('')}</div>
  </section><section class="frame landing-section workflow"><div class="landing-heading"><div class="eyebrow">${pair(s,'Workflow','工作流程')}</div><h2>${pair(s,'From identity to transaction review','从验证身份到审查交易')}</h2></div><ol class="step-list">${steps.map(label=>`<li>${esc(label)}</li>`).join('')}</ol></section>
  <section class="frame landing-section dev-banner"><div><div class="eyebrow">${pair(s,'Developer access','开发者接入')}</div><h2>${pair(s,'Add a precheck to your agent','给你的 Agent 加一道预检查')}</h2><p>${pair(s,'Call the same deterministic checks from HTTP or MCP and handle the returned decision.','通过 HTTP 或 MCP 调用同一套确定性规则，并处理返回的决策。')}</p><div class="actions"><a class="button primary" href="/agents">${pair(s,'Integrate an agent','接入 Agent')}</a>${nav(s,'/developers',tx(s,'explore'))}</div></div>
    <div><pre>${esc(snippet+'\ncurl "'+location.origin+'/v1/agent/verify?address=0x000000000000000000000000000000000000dEaD"')}</pre><pre>${esc('{"jsonrpc":"2.0","id":1,"method":"tools/list"}')}</pre></div>
  </section>
 </div>`;
}

function verifyView(s,{guided=false}={}){
 const r=s.identity;
 return `<div${guided?'':' class="frame product"'}>${(guided?'':title(pair(s,'Identity registry','身份登记系统'),tx(s,'verify'),pair(s,'Verify a public BSC wallet or check a .ai handle. No wallet connection is needed.','验证公开 BSC 钱包或查询 .ai 名称状态，无需连接钱包。')))}
 <section class="panel"><form class="verify-form" data-form="verify">
 ${field(pair(s,'BSC address or .ai name','BSC 地址或 .ai 名称'),'lookup',s.lookup,{placeholder:'.ai / 0x…',required:true})}
 ${field(pair(s,'Known wallet address (optional for .ai)','已知钱包地址（查 .ai 时选填）'),'corroborate',s.corroborate,{placeholder:'0x…'})}
 <div><button type="submit" class="button primary">${pair(s,'Verify identity','验证身份')}</button></div></form>
 <p class="muted">${pair(s,'Name checks expose registration status. Enter the wallet address you already know to verify the match. Verified means Agent ID ownership.','名称查询显示登记状态。输入你已知的钱包地址即可核对是否匹配。已验证表示持有 Agent ID。')}</p>
 ${requestState(s,'verify')}</section>
 ${r?`<section class="panel result-panel"><header class="panel-head"><h2>${tx(s,'identity')}</h2>${badge(s,r.verificationStatus)}</header>
 <dl class="kv-grid">${k(pair(s,'Agent name','Agent 名称'),esc(r.agentName??'—'))}${k(tx(s,'address'),shortAddress(s,r.address))}
 ${k(pair(s,'Agent ID held','持有 Agent ID'),r.hasAgentId!==null&&r.hasAgentId!==undefined?tx(s,r.hasAgentId?'YES':'NO'):'—')}
 ${k(tx(s,'network'),esc('BSC · 56'))}${k(tx(s,'block'),esc(r.blockNumber??'—'))}${k(tx(s,'time'),esc(date(s,r.checkedAt)))}
 ${k(pair(s,'Official identity contract','官方身份合约'),`<span class="mono wrap">${esc(r.sourceContract??'—')}</span>`)}
 ${k('BscScan',ext(r.address&&ADDRESS.test(r.address)?BSC+'/address/'+r.address:r.sourceContract&&ADDRESS.test(r.sourceContract)?BSC+'/address/'+r.sourceContract:null,pair(s,'View on BscScan','在 BscScan 查看')))}</dl>
 <div class="actions">${r.address&&!guided?nav(s,'/scan',tx(s,'start'),'primary'):''}</div></section>`:`<div class="empty-state"><span>◎</span><h2>${tx(s,'ready')}</h2><p class="muted">${pair(s,'Identity results include the chain, block and observation time.','查询结果包含链、区块和观测时间。')}</p></div>`}</div>`;
}

function tiles(s,r){
 const v=r?.defiPositions?.[0], p=s.passport, pl=r?.policyStatus, active=r?.approvals?.filter(a=>a.allowanceRaw!==null&&BigInt(a.allowanceRaw)>0n).length;
 const knownApprovals=r?.approvals?.filter(a=>a.allowanceRaw!==null).length??0;
 const partial=r?.approvals?.some(a=>a.allowanceRaw===null||a.error);
 const vals=[
  [tx(s,'score'),esc(r?.securityScore==null?(r?tx(s,'insufficient'):'—'):r.securityScore+' / 100'),'score-value',r?.confidenceLevel==='SCOPED'?pair(s,'Within checked scope','仅限已检范围'):''],
  [tx(s,'risk'),r?badge(s,r.riskLevel):'—','',r?.observedSeverity?pair(s,'Observed: ','已发现：')+tx(s,r.observedSeverity):''],
  [tx(s,'approvals'),esc(r&&knownApprovals===0?tx(s,'missing'):active??'—'),'metric-number',r?partial?tx(s,'partial'):pair(s,'Within checked pairs','仅限已查授权组合'):''],
  [tx(s,'defi'),v?badge(s,v.liquidationRisk??v.status,localState(s,v.liquidationRisk??v.status)):'—','',v?esc(v.protocol??''):''],
  [pair(s,'Passport status','护照状态'),p?badge(s,p.status):'—','',''],
  [pair(s,'Policy status','策略状态'),pl?badge(s,pl.status):'—','','']
 ];
 return `<div class="metric-grid">${vals.map(([name,value,cls,sub],i)=>`<div class="metric"><header><span>${esc(name)}</span><span aria-hidden="true">${['⌁','◇','≋','◎','▣','≡'][i]}</span></header><div class="${cls||'metric-result'}">${value}</div>${sub?`<small>${esc(sub)}</small>`:''}</div>`).join('')}</div>`;
}

function dashboardView(s){
 const r=s.report;
 return `<div class="frame product">${title(pair(s,'Guardian Workbench','Guardian 工作台'),pair(s,'Security Dashboard','安全控制台'),pair(s,'See the current identity, scan scope and security records in one place.','集中查看当前身份、扫描范围与安全记录。'))}
  <section class="panel dashboard-top">${addressForm(s,'scan',pair(s,'Run Security Scan','运行安全扫描'))}
  <dl class="kv-grid">${k(tx(s,'identity'),r?badge(s,r.agentIdentity?.status):'—')}${k(tx(s,'address'),shortAddress(s,r?.walletAddress))}
  ${k(tx(s,'network'),esc(r?reportEnvironment(s,r.environment):tx(s,'network')))}${k(tx(s,'lastscan'),esc(date(s,r?.scannedAt))+(r?`<br><span class="muted" data-expiry="${esc(Date.parse(r.scannedAt)+900000)}" data-expiry-kind="scan"></span>`:''))}</dl>${requestState(s,'scan')}</section>
  ${tiles(s,r)}
  <section class="quick-links">
    ${nav(s,'/scan#approvals',pair(s,'Review Token Approvals','查看代币授权'))}
    ${nav(s,'/passport',pair(s,'View Agent Passport','查看安全护照'))}
    ${nav(s,'/policy',pair(s,'Configure Security Policy','配置安全策略'))}
    ${nav(s,'/precheck',pair(s,'Check a Transaction','检查一笔交易'),'primary')}
  </section>${r&&s.jobs.dashboardPassport?.error?`<div class="notice">${esc(s.jobs.dashboardPassport.error)}</div>`:''}
  </div>`;
}

const rawNames={
  PROTOCOL_SHORTFALL:['Protocol liquidity shortfall','协议流动性缺口'],NEAR_GUARDIAN_THRESHOLD:['Near the Guardian threshold','接近项目预警线'],
  NO_PROTOCOL_SHORTFALL:['No protocol shortfall in scope','覆盖范围内无协议缺口'],INSUFFICIENT_COVERAGE:['Insufficient coverage','覆盖不足'],
  LIMITED_SCOPE:['Limited scope','有限范围'],NO_ACTIVE_ALLOWANCE:['No active allowance','无有效授权'],WITHIN_BALANCE:['Within balance','在余额范围内'],
  EXCEEDS_BALANCE:['Exceeds balance','超过当前余额'],VENUS_CORE:['Venus Core','Venus Core'],
  UNLIMITED_ALLOWANCE:['Unlimited allowance','无限额度授权'],POLICY_FORBIDS_UNLIMITED:['Unlimited approval against policy','无限授权违反策略'],
  REVIEWED_HIGH_RISK_SPENDER:['Reviewed high-risk spender','已核验的高风险授权对象'],SPENDER_OUTSIDE_POLICY:['Spender outside policy','授权对象超出策略范围'],
  ALLOWANCE_EXCEEDS_BALANCE:['Allowance exceeds balance','授权额度超过余额'],VENUS_PROTOCOL_SHORTFALL:['Protocol liquidity shortfall','协议流动性缺口'],
  VENUS_NEAR_THRESHOLD:['Near the Guardian coverage threshold','接近 Guardian 覆盖率预警线'],POLICY_INACTIVE:['Inactive policy','策略未生效'],POLICY_NOT_REGISTERED:['Policy not registered','策略未登记'],
  NO_WALLET_WIDE_INDEX:['Wallet-wide asset index unavailable','缺少全钱包资产索引'],NO_APPROVAL_HISTORY_INDEX:['Historical approval index unavailable','缺少历史授权索引'],
  NO_SPOT_PRICE_FEED:['Spot price unavailable','缺少现货价格'],SCOPED_VENUS_ADAPTER:['Only selected Venus markets covered','仅覆盖选定的 Venus 市场'],
  NO_REVIEWED_EXPOSURE_LIST:['Reviewed exposure list unavailable','缺少已核验的暴露名单'],AGENT_ID_UNAVAILABLE:['Identity data unavailable','身份数据不可用'],
  VENUS_SCOPE_INCOMPLETE:['Venus scope is incomplete','Venus 覆盖不完整'],VENUS_RPC_UNAVAILABLE:['Venus RPC unavailable','Venus RPC 不可用'],
  VENUS_ORACLE_CHANGED:['Venus oracle differs from the reference','Venus 预言机与参考地址不一致'],VENUS_VAI_DEBT_OUTSIDE_SCOPE:['VAI debt outside scope','VAI 债务超出范围'],
  VENUS_PROTOCOL_ACCOUNTING_MISMATCH:['Venus accounting could not be reconciled','Venus 协议会计核对失败'],NO_LOCAL_VENUS_FIXTURE:['Local Venus fixture unavailable','本地演示没有 Venus 数据'],
  TOKEN_BALANCE_UNAVAILABLE:['Token balance unavailable','代币余额不可用'],TOKEN_METADATA_UNVERIFIED:['Token metadata unverified','代币元数据未经核对'],
  ALLOWANCE_UNAVAILABLE:['Allowance unavailable','授权额度不可用'],SPENDER_CODE_UNAVAILABLE:['Spender code unavailable','授权对象字节码不可用'],
  NATIVE_BALANCE_UNAVAILABLE:['Native balance unavailable','原生币余额不可用'],VENUS_MARKET_UNAVAILABLE:['Venus market unavailable','Venus 市场不可用'],
  VENUS_MARKET_VALUATION_UNAVAILABLE:['Venus market valuation unavailable','Venus 市场估值不可用']
};
export const localState=(s,key)=>rawNames[key]?pair(s,...rawNames[key]):s.lang==='zh'&&!['UNKNOWN','ALLOWED','DENY','LOW','HIGH','MEDIUM','CRITICAL','NOT_APPLICABLE','ACTIVE','INACTIVE','NOT_DEPLOYED','UNAVAILABLE','NOT_REGISTERED','UNVERIFIED'].includes(key)?pair(s,nice(key),'状态待核验'):tx(s,key);

const findingText={
  COVERAGE_LIMITED:['The scan covers listed assets, pairs and markets. Other risks remain unknown.','扫描只覆盖所列资产、授权组合和市场，其他风险仍未知。'],
  SCORE_UNAVAILABLE:['Key evidence is missing. Review unknown items before using the report.','关键证据不足。使用报告前请检查未知项。'],
  SCOPED_SCORE:['The score uses checked evidence only. Review the current wallet state.','评分只使用已检查的证据，请复核钱包当前状态。'],
  UNLIMITED_ALLOWANCE:['Review the spender and whether it still needs an unlimited allowance.','核对授权对象，以及是否仍需要无限额度。'],
  POLICY_FORBIDS_UNLIMITED:['The registered policy disallows an allowance without a limit. Review the approval in your wallet.','登记策略禁止无限额度。请在钱包中复核这笔授权。'],
  REVIEWED_HIGH_RISK_SPENDER:['An active allowance matches the reviewed exposure list. Verify the evidence and spender.','有效授权命中已核验名单，请查验依据和授权对象。'],
  SPENDER_OUTSIDE_POLICY:['The active spender was outside the policy’s allowed scope. Review the target list.','当前授权对象超出策略范围，请核对允许目标。'],
  ALLOWANCE_EXCEEDS_BALANCE:['The allowance can also apply to future deposits. Review the limit.','授权可能覆盖未来到账资产，请复核额度。'],
  VENUS_PROTOCOL_SHORTFALL:['Venus reported a liquidity shortfall. Review the position and current protocol status.','Venus 报告了流动性缺口，请查看仓位及最新协议状态。'],
  VENUS_NEAR_THRESHOLD:['The Guardian ratio crossed its monitoring threshold. Check actual protocol liquidity.','项目覆盖率触发预警，请进一步查看协议实际流动性。'],
  POLICY_INACTIVE:['The stored policy is inactive. Review its version and activation.','已存策略尚未生效或已禁用，请复核版本和状态。'],
  POLICY_NOT_REGISTERED:['No policy was found. Consider recording limits and approved targets.','暂无登记策略，可配置额度和允许目标。']
};
const sourceLink=(s,value,label)=>safeSource(value)?ext(safeSource(value),label??tx(s,'source')):'';
function findings(s,r){
 if(!r.findings?.length)return `<p class="muted">${pair(s,'No finding was reported in checked data. Other risks remain unknown.','已检查数据未返回风险项。其他风险仍未知。')}</p>`;
 return r.findings.map(f=>`<details class="finding"><summary>${badge(s,f.severity)} <strong>${esc(localState(s,f.code))}</strong><span class="muted wrap">${esc(f.subject??'')}</span></summary>
 <p>${esc(findingText[f.code]?pair(s,...findingText[f.code]):pair(s,'Review the rule evidence and the latest on-chain state.','请核对规则证据与最新链上状态。'))}</p>
 <pre>${esc(JSON.stringify(f.evidence??{},null,2))}</pre>
 <p class="muted">${esc(tx(s,'block'))} ${esc(r.blockNumber)} · ${sourceLink(s,f.dimension==='defi'?r.coverage?.defi?.sources?.[0]:f.dimension==='exposure'?r.coverage?.exposure?.source:f.dimension==='approvals'?r.coverage?.approvals?.sources?.[0]:null)}</p></details>`).join('');
}
function table(headers,rows){
 return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((v,i)=>`<td data-label="${esc(headers[i])}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function scanView(s){
 const r=s.report;
 const v=r?.defiPositions?.[0];
 return `<div class="frame product">${title(pair(s,'Wallet intelligence','钱包风险信息'),tx(s,'scan'),pair(s,'Review supported balances, live allowances and Venus Core risk at a recorded block.','在固定区块查看支持范围内的余额、当前授权和 Venus Core 风险。'))}
 <section class="panel">${addressForm(s,'scan',pair(s,'Run Security Scan','运行安全扫描'))}${requestState(s,'scan')}
 ${s.config.environment==='LOCAL_MOCK'?btn('demo-report',pair(s,'Load seeded demo report','加载已登记的演示报告'),'tiny'):''}</section>
 ${r?`<div class="scan-status"><span class="environment-pill">${esc(reportEnvironment(s,r.environment))}</span><span>${shortAddress(s,r.walletAddress)}</span><span>${tx(s,'block')} ${esc(r.blockNumber)}</span><span data-expiry="${esc(Date.parse(r.scannedAt)+900000)}" data-expiry-kind="scan"></span></div>
 ${scanSummary(s,r)}
 ${tiles(s,r)}
 <div class="scan-grid">
 <section id="scan-identity" class="panel"><header class="panel-head"><h2>${tx(s,'identity')}</h2>${badge(s,r.agentIdentity?.status)}</header><dl class="kv-grid">${k(pair(s,'Agent name','Agent 名称'),esc(r.agentIdentity?.agentName??'—'))}${k(tx(s,'lastscan'),esc(date(s,r.scannedAt)))}</dl></section>
 <section id="assets" class="panel"><header class="panel-head"><h2>${tx(s,'assets')}</h2>${sourceLink(s,r.coverage?.assets?.source)}</header><p class="muted">${pair(s,'Tracked balances only. USD portfolio value is unavailable.','仅显示已跟踪余额，暂无美元资产总值。')}</p>
 ${table([tx(s,'symbol'),tx(s,'balance'),tx(s,'contract'),tx(s,'status')],(r.assets??[]).map(a=>[`<strong>${esc(a.symbol)}</strong>`,esc(amount(a.balanceRaw,a.decimals)),a.address?`<span class="mono wrap">${esc(a.address)}</span>`:pair(s,'Native asset','原生资产'),a.error?esc(localState(s,a.error)):pair(s,'Read','已读取')]))}</section>
 <section id="approvals" class="panel"><header class="panel-head"><h2>${pair(s,'Token Approvals','代币授权')}</h2><span class="muted">${esc(r.approvals?.filter(a=>a.allowanceRaw!=null).length??0)} ${pair(s,'checked pairs','组已检查')}</span></header>
 <p class="muted">${pair(s,'Current allowances within the listed token and spender pairs. Historical approvals and other pairs are outside coverage.','以下为所列代币和授权对象组合的当前额度。历史授权与其他组合不在覆盖范围。')}</p>
 ${table([tx(s,'symbol'),tx(s,'spender'),tx(s,'allowance'),tx(s,'status')],(r.approvals??[]).map(a=>[`<span class="mono wrap">${esc(r.assets?.find(x=>x.address===a.token)?.symbol??a.token)}</span>`,`<strong>${esc(a.name??tx(s,'unknown'))}</strong><br><span class="mono wrap muted">${esc(a.spender)}</span>`,a.unlimited?badge(s,'MEDIUM',tx(s,'unlimited')):esc(amount(a.allowanceRaw,r.assets?.find(x=>x.address===a.token)?.decimals??18)),esc(localState(s,a.error??a.relationship))]))}
 </section>
 <section id="defi" class="panel"><header class="panel-head"><h2>Venus Core</h2>${badge(s,v?.liquidationRisk,localState(s,v?.liquidationRisk??'UNKNOWN'))}</header>
 <p class="muted">${pair(s,'Protocol-reported liquidity shortfall and the Guardian Coverage Ratio are separate indicators.','协议报告的流动性缺口和 Guardian 自定义覆盖率是两项独立指标。')}</p>
 <dl class="kv-grid">${k(pair(s,'Collateral value (USD)','抵押价值（USD）'),esc(amount(v?.collateralUsdWad,18,2)))}${k(pair(s,'Debt value (USD)','借贷价值（USD）'),esc(amount(v?.debtUsdWad,18,2)))}
 ${k(pair(s,'Protocol shortfall (USD)','协议缺口（USD）'),esc(amount(v?.protocolShortfallUsdWad,18,2)))}${k('Coverage Ratio',esc(amount(v?.coverageRatioWad,18,4)))}${k(tx(s,'time'),esc(date(s,v?.updatedAt)))}</dl>
 ${table([tx(s,'symbol'),pair(s,'Supplied','存入'),pair(s,'Borrowed','借出')],(v?.markets??[]).map(x=>[esc(x.symbol),esc(amount(x.suppliedRaw,x.decimals)),esc(amount(x.borrowedRaw,x.decimals))]))}
 </section>
 <section id="findings" class="panel"><header class="panel-head"><h2>${tx(s,'findings')}</h2><span class="muted">${esc(r.findings?.length??0)}</span></header>${findings(s,r)}</section>
 <section class="panel ai-panel"><img src="/media/icon-192.png" alt="" width="72" height="72"><div><header class="panel-head"><h2>${tx(s,'ai')}</h2><span class="muted">${esc(r.explanation?.mode==='rules-only'||!r.explanation?tx(s,'explanation'):pair(s,'AI-assisted explanation','AI 辅助解读'))}</span></header><ul>${(r.explanation?.items??[]).map(item=>`<li>${esc(r.explanation?.locale===s.lang?item.text:findingText[item.code]?pair(s,...findingText[item.code]):localState(s,item.code))}</li>`).join('')||`<li>${pair(s,'Review verified findings and data coverage before acting.','请先核对已验证的风险发现与数据覆盖。')}</li>`}</ul></div></section>
 <section id="coverage" class="panel"><header class="panel-head"><h2>${tx(s,'coverage')}</h2>${badge(s,r.coverage?.status,localState(s,r.coverage?.status??'UNKNOWN'))}</header>
 <dl class="kv-grid">${k(pair(s,'Rule version','规则版本'),esc(r.ruleVersion))}${k(pair(s,'Token contracts','代币合约'),esc(r.coverage?.assets?.tokenAddresses?.length??'—'))}${k(pair(s,'Covered spender pairs','授权覆盖组合'),esc(r.approvals?.length??'—'))}${k(pair(s,'Covered Venus markets','已覆盖 Venus 市场'),esc(v?.markets?.length??'—'))}</dl>
 <ul class="unknown-list">${(r.unknownData??[]).map(x=>`<li>${esc(localState(s,x.reason))}${s.lang==='en'?`<small class="mono wrap"> ${esc(x.scope)}</small>`:''}</li>`).join('')}</ul></section>
 <section class="panel"><header class="panel-head"><h2>${tx(s,'report')}</h2></header><code class="wrap">${esc(r.reportHash??'—')}</code><div class="actions padded">${btn('download-report',pair(s,'Download JSON','下载 JSON'),'primary')}${btn('copy-report',pair(s,'Copy JSON','复制 JSON'))}${r.reportHash?copyBtn(s,r.reportHash,pair(s,'Copy hash','复制哈希')):''}${nav(s,'/passport',tx(s,'passport'))}</div></section>
 </div>`:`<div class="empty-state"><span>⌁</span><h2>${pair(s,'No scan yet','暂无扫描报告')}</h2><p class="muted">${pair(s,'Enter a public wallet address to review the verified scope.','输入公开钱包地址即可查看已核验的范围。')}</p></div>`}</div>`;
}

function scanSummary(s,r){
 const assets=r.assets??[], approvals=r.approvals??[], venus=r.defiPositions?.[0];
 const assetsRead=assets.filter(row=>row.balanceRaw!=null).length;
 const pairsRead=approvals.filter(row=>row.allowanceRaw!=null).length;
 const active=approvals.filter(row=>row.allowanceRaw!=null&&BigInt(row.allowanceRaw)>0n).length;
 const serious=(r.findings??[]).filter(row=>['HIGH','CRITICAL'].includes(row.severity));
 const venusState=venus?.status==='KNOWN'?pair(s,'Venus Core position checked.','已检查 Venus Core 仓位。')
   :venus?.status==='NOT_APPLICABLE'?pair(s,'Venus Core checked · no covered position.','已检查 Venus Core，覆盖范围内无仓位。')
   :pair(s,'Venus Core data incomplete or unavailable.','Venus Core 查询不完整或不可用。');
 const findings=(r.findings??[]).filter(row=>!['COVERAGE_LIMITED'].includes(row.code));
 return `<section class="panel"><header class="panel-head"><h2>${pair(s,'Scan summary','扫描摘要')}</h2>${badge(s,r.riskLevel)}</header>
 ${serious.length?`<div class="notice alert"><b>${pair(s,'Confirmed high-risk findings','已确认的高风险项')}</b><ul>${serious.map(row=>`<li>${esc(localState(s,row.code))}</li>`).join('')}</ul><a data-nav href="/scan#findings">${tx(s,'riskdetail')}</a></div>`:''}
 <ul class="summary-list"><li>${pair(s,'Agent ID: ','Agent ID：')}${badge(s,r.agentIdentity?.status)}</li>
 <li>${esc(pair(s,`${assetsRead} of ${assets.length} listed assets checked.`,`已读取 ${assetsRead} / ${assets.length} 项列出的资产。`))}</li>
 <li>${esc(pair(s,`${pairsRead} of ${approvals.length} token-spender pairs checked.`,`已读取 ${pairsRead} / ${approvals.length} 组代币授权。`))}
 ${pairsRead?esc(active?pair(s,` ${active} active allowances found.`,` 发现 ${active} 项有效授权。`):pair(s,' No active allowances found within checked pairs.',' 已查组合未发现有效授权。')):''}</li>
 <li>${venusState}</li><li>${findings.length?pair(s,'Verified findings are listed in the report.','报告列出了已核实的发现。'):pair(s,'No findings reported within available evidence.','已有证据范围内未报告风险发现。')}</li>
 <li>${pair(s,'Risks outside coverage remain unknown.','覆盖范围之外的风险仍未知。')}</li></ul></section>`;
}

function activationView(s){
 const wallet=s.activationWallet, report=wallet&&s.report?.walletAddress?.toLowerCase()===wallet.toLowerCase()?s.report:null;
 const steps=[[ 'Verify Agent ID','核验 Agent ID' ],['Run Free Security Scan','运行免费安全扫描'],['Activate Security Passport','激活安全护照']];
 const wrap=(index,body)=>`<section class="panel"><header class="panel-head"><h2>${index+1}. ${pair(s,...steps[index])}</h2></header>${body}</section>`;
 return `<div class="frame product">${title('',pair(s,'Activate Your Guardian','激活你的 Guardian'))}
 ${wrap(0,verifyView(s,{guided:true}))}
 ${wrap(1,wallet?`<div class="actions">${btn('activation-rescan',pair(s,'Run Free Security Scan','运行免费安全扫描'),'primary')}</div>
 ${requestState(s,'scan')}${report?scanSummary(s,report):''}`:pair(s,'Verify the wallet address in step 1.','请在第一步核验钱包地址。'))}
 ${wrap(2,report?`<code class="wrap">${esc(report.reportHash)}</code>
 <div class="actions">${nav(s,'/scan#findings',pair(s,'View full report','查看完整报告'))}${btn('download-report',pair(s,'Download JSON','下载 JSON'))}
 ${s.config.registryAddress?btn('activation-passport',pair(s,'Register Passport','登记护照'),'primary'):badge(s,'NOT_DEPLOYED')}</div>
 <p class="muted">${pair(s,'Keep the report for free. To register, use Binance App and the official Agentic Wallet CLI on a computer. You approve the call yourself and pay network gas only.','可免费保存报告。若要登记，请在手机使用 Binance App，并在电脑使用官方 Agentic Wallet CLI。交易由本人确认，仅支付网络 Gas。')} <a href="/quick-start#user-guide" data-nav>${pair(s,'Registration guide','登记教程')}</a></p>`:pair(s,'Complete the scan to generate your report hash.','完成扫描即可生成报告哈希。'))}
 </div>`;
}

function statsView(s){
 const row=s.stats;
 const fields=[['uniqueVerifiedAgentIdAddresses','Candidate Agent ID addresses','候选有效 Agent ID 地址'],['uniquePassportAddresses','Passport registrants','Passport 登记地址'],
  ['uniquePolicyAddresses','Policy registrants','Policy 登记地址'],['successfulBusinessTransactions','Successful business transactions','成功业务交易'],
  ['unknownAgentIdAddresses','Historical identity checks unresolved','历史身份未核实地址']];
 const count=key=>Number.isSafeInteger(row?.[key])&&row[key]>=0?new Intl.NumberFormat(s.lang).format(row[key]):'—';
 const recent=Array.isArray(row?.dailyNewAgents)?row.dailyNewAgents.slice(-14):null;
 const repeat=row?.repeatUsage;
 const percent=Number.isSafeInteger(repeat?.rateBasisPoints)?new Intl.NumberFormat(s.lang,{style:'percent',maximumFractionDigits:2}).format(repeat.rateBasisPoints/10000):'—';
 const traffic=row?.traffic;
 const api=row?.apiUsage;
 const channels={binance:['Binance / BNB Chain','Binance / BNB Chain'],github:['GitHub','GitHub'],x:['X','X'],
  ai:['AI assistants','AI 助手'],search:['Search','搜索'],internal:['Internal','站内'],
  other_external:['Other external','其他外部来源'],direct_or_unattributed:['Direct or unattributed','直接访问或来源未知']};
 return `<div class="frame product">${title('',tx(s,'stats'),pair(s,'Confirmed mainnet activity from the Agent Guardian Registry.','Agent Guardian Registry 已确认的主网交互。'))}
 <section class="panel">${requestState(s,'stats')}
 <dl class="kv-grid">${fields.map(([key,en,zh])=>k(pair(s,en,zh),esc(count(key)))).join('')}
 ${k(pair(s,'Last indexed block','最新索引区块'),esc(count('lastIndexedBlock')))}${k(pair(s,'Updated at','更新时间'),esc(date(s,row?.updatedAt)))}
 ${k(pair(s,'Window','统计窗口'),esc(date(s,row?.windowStart)+' → '+date(s,row?.windowEnd)))}${k(tx(s,'status'),esc(row?.status??'—'))}
 ${k(pair(s,'Registry','登记合约'),explorer(s,row?.registryAddress,'BSC_MAINNET'))}</dl>
 <p class="muted">${pair(s,'Project snapshot of successful, directly recorded on-chain business events. Candidate addresses are deduplicated. The organizers determine official eligibility.','这是项目对已成功上链的业务事件和回执做的快照，候选地址按钱包去重。正式资格由主办方判定。')}</p>
 <div class="actions">${btn('refresh-stats',pair(s,'Refresh','刷新'),'tiny')}<a class="button tiny" href="/v1/agent/stats">${pair(s,'View JSON','查看 JSON')}</a></div></section>
 <section class="panel"><h2>${pair(s,'Free API usage','免费 API 调用')}</h2>
 <dl class="kv-grid">${k(pair(s,'Successful calls','成功调用'),esc(api?.requests??'—'))}
 ${k('HTTP',esc(api?.transports?.http??'—'))}${k('MCP',esc(api?.transports?.mcp??'—'))}
 ${k(pair(s,'From (UTC)','起始日期（UTC）'),esc(api?.windowStartDate??'—'))}</dl>
 <p class="muted">${pair(s,'Successful read-only calls over up to 30 UTC dates, since tracking began. Results include policy decisions such as DENY.','从启用统计开始，汇总最近最多 30 个 UTC 日期内成功返回的只读请求。策略拒绝等正常返回也计入。')}</p>
 </section><div class="two-col"><section class="panel"><h2>${pair(s,'Agent activity','Agent 活跃度')}</h2>
 <dl class="kv-grid">${k(pair(s,'Repeat usage','重复使用率'),esc(percent))}</dl>
 <p class="muted">${pair(s,'Share of verified addresses with successful activity on two or more UTC dates. Daily first-time users are shown for the last 14 indexed dates.','核验地址在两个或以上 UTC 日期成功交互的比例。下方显示最近 14 个已索引日期的首次交互人数。')}</p>
 ${recent?table([pair(s,'Date (UTC)','日期（UTC）'),pair(s,'New agents','新增 Agent')],recent.map(item=>[esc(item.date),esc(item.count)])):`<p class="muted">${tx(s,'missing')}</p>`}
 </section><section class="panel"><h2>${pair(s,'Agent access sources','Agent 接入来源')}</h2>
 <p class="muted">${pair(s,'Aggregate /agents page requests over 30 UTC dates. Source is inferred from the referrer when available. Counts may include crawlers and repeat requests.','最近 30 个 UTC 日期内 /agents 页面请求汇总。按可用的来源头分类，可能包含爬虫和重复请求。')}</p>
 ${traffic?.status==='AVAILABLE'?(traffic.sources.length?table([pair(s,'Source','来源'),pair(s,'Requests','请求量')],traffic.sources.map(item=>[esc(pair(s,...(channels[item.source]??channels.other_external))),esc(item.requests)])):`<p class="muted">${pair(s,'No requests recorded yet.','尚无记录。')}</p>`):`<p class="muted">${tx(s,'missing')}</p>`}
 </section></div></div>`;
}

export const views={overview:landing,verify:verifyView,dashboard:dashboardView,scan:scanView,passport:passportView,policy:policyView,precheck:precheckView,developers:developerView,activate:activationView,'quick-start':quickStartView,stats:statsView};

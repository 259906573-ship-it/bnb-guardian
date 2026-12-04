import { esc,pair,tx,badge,k,title,field,btn,nav,copyBtn,explorer,date,amount,shortAddress,verifiedPassportName,SAMPLE,ERC20,ROUTER } from './base.js';
import { addressForm,requestState } from './views.js';

const advanced=(s,html)=>`<details class="advanced"><summary>${pair(s,'Advanced Details','高级详情')}</summary>${html}</details>`;
const draftOutput=(s,draft)=>draft?`<details class="draft advanced"><summary>${pair(s,'Unsigned draft','未签名草稿')}</summary>
 <div class="actions">${copyBtn(s,JSON.stringify(draft,null,2),pair(s,'Copy parameters','复制参数'))}
 ${draft.cli?copyBtn(s,draft.cli,pair(s,'Copy official preview command','复制官方预览命令')):''}</div>
 <pre>${esc(JSON.stringify(draft,null,2))}</pre></details>`:'';

export function passportView(s){
 const r=s.passport, p=r?.record;
 const local=r?.environment==='LOCAL_MOCK';
 const shareReady=Boolean(p&&(local||s.config.publicPassportOrigin));
 const name=verifiedPassportName(s);
 return `<div class="frame product">${title(pair(s,'Verifiable security record','可核验安全记录'),pair(s,'Agent Passport','Agent 安全护照'),pair(s,'Read on-chain records and prove that a report matches its published hash.','读取链上记录，验证报告是否匹配已登记的哈希。'))}
 <section class="panel">${addressForm(s,'passport',pair(s,'Read passport','读取护照'))}${requestState(s,'passport')}
 ${s.config.environment==='LOCAL_MOCK'?btn('demo-report',pair(s,'Load demo registered report','加载已登记的演示报告'),'tiny'):''}</section>
 <div class="passport-layout">
 <section class="passport-card">
  <header><div><div class="eyebrow">AGENT GUARDIAN</div><h2>${pair(s,'Security Passport','数字安全护照')}</h2></div><img src="/media/icon-192.png" alt="" width="82" height="82"></header>
  ${badge(s,r?.status??(s.config.registryAddress?'unknown':'NOT_DEPLOYED'))}
  <p>${shortAddress(s,r?.address??s.address)}</p>
  <dl class="kv-grid">
   ${k(pair(s,'Agent name','Agent 名称'),esc(name??'—'))}
   ${k(tx(s,'identity'),r?.identity?badge(s,r.identity.verificationStatus??r.identity.status):s.report?.walletAddress?.toLowerCase()===r?.address?.toLowerCase()?badge(s,s.report?.agentIdentity?.status):'—')}
   ${k(pair(s,'Verification type','验证类型'),p?badge(s,p.reportType):'—')}
   ${k(pair(s,'Rule version','规则版本'),esc(p?.ruleVersion??'—'))}
   ${k(pair(s,'Issued at','签发时间'),esc(date(s,p?.updatedAt??p?.createdAt)))}
   ${k(pair(s,'Valid until','有效期'),esc(date(s,p?.validUntil)))}
   ${k(pair(s,'Issuer','签发者'),shortAddress(s,p?.issuer))}
   ${k(pair(s,'Revoked','是否撤销'),p?badge(s,p.revoked?'DENY':'neutral',tx(s,p.revoked?'YES':'NO')):'—')}
  </dl><div class="report-glyph"><span>${tx(s,'report')}</span><code class="mono wrap">${esc(p?.reportHash??'—')}</code></div>
  <p class="muted">${pair(s,'Self-reported means submitted by the wallet. Attested identifies a designated attester. Neither provides an official Binance certification or a safety guarantee.','自报由钱包地址自行提交。签发表明指定签发方确认。两者均不属于 Binance 官方认证，也不保证安全。')}</p>
  <div class="actions">${r?.sourceContract?explorer(s,r.sourceContract,r.environment):''}
  ${shareReady&&(local||name)?btn('share-card',pair(s,'Download share card','下载分享卡片'),'primary'):''}
  ${shareReady&&!local?btn('share-text',pair(s,'Copy X share text','复制 X 分享文案'),'tiny',`data-share-lang="${s.lang}"`):''}
  ${shareReady&&!local?btn('share-text',pair(s,'Copy Chinese X text','复制英文 X 文案'),'tiny',`data-share-lang="${s.lang==='zh'?'en':'zh'}"`):''}</div>
  ${shareReady&&!local&&!name?`<p class="muted">${pair(s,'A verified .ai name is needed for the image. Retry the address lookup or copy the public verification link from the share text.','分享图片需要已核验的 .ai 名称。可以重新查询地址，或从分享文案复制公开核验链接。')}</p>`:''}
  ${p&&!shareReady?`<p class="muted">${pair(s,'Public sharing becomes available with the verified HTTPS site.','配置可公开验证的 HTTPS 网站后即可分享。')}</p>`:''}
 </section>
 <section class="panel"><header class="panel-head"><h2>${pair(s,'Validate a report','核验扫描报告')}</h2></header>
  <p class="muted">${pair(s,'Compare the report against the on-chain record. A matching hash proves report integrity only. Share cards exclude asset balances.','将报告与链上记录比对。哈希一致只证明报告完整性。分享卡片不包含资产余额。')}</p>
  <form data-form="hash">${advanced(s,`<label class="field"><span>${pair(s,'Report JSON (optional if a scan is loaded)','报告 JSON（已有扫描可留空）')}</span><textarea name="reportText" rows="5" spellcheck="false" placeholder="{ … }"></textarea></label>
  <label class="upload"><span>${pair(s,'Load report file','载入报告文件')}</span><input type="file" accept=".json,application/json" id="report-file"></label>`)}
  <p class="muted">${s.importedReport?pair(s,'Imported report loaded','已载入报告文件'):s.report?pair(s,'Current scan is available','可使用当前扫描报告'):pair(s,'Run a scan or provide report JSON.','请运行扫描或提供报告 JSON。')}</p>
  <div class="actions"><button class="button primary" type="submit">${pair(s,'Verify report hash','核验报告哈希')}</button>
  ${p?copyBtn(s,p.reportHash,pair(s,'Copy on-chain hash','复制链上哈希')):''}</div></form>
  ${s.hashStatus?`<div role="status" class="notice ${s.hashStatus.ok?'good':'alert'}">${esc(s.hashStatus.text)}</div>`:''}
  <h3 class="subheading">${pair(s,'Register Passport','登记护照')}</h3>
  <p class="muted">${r?.sourceContract?pair(s,'Use a fresh scan for a self-reported registration or update.','使用新鲜扫描报告准备自报登记或更新。'):pair(s,'The active network has no verified registry for call preparation.','当前网络没有可核验的登记合约，无法准备调用。')}</p>
  <div class="actions">${btn('passport-draft',pair(s,'Registration parameters','登记参数'),'tiny','data-type="registerPassport"'+(!r?.sourceContract?' disabled':''))}
   ${btn('passport-draft',pair(s,'Update parameters','更新参数'),'tiny','data-type="updatePassport"'+(!r?.sourceContract?' disabled':''))}</div>
  ${draftOutput(s,s.passportDraft)}
  <ol><li>${pair(s,'Generate parameters from a fresh report for your address.','使用本人地址的新鲜扫描报告生成登记参数。')}</li>
  <li>${pair(s,'Preview in the official CLI with Developer Mode enabled, then confirm personally if the preview matches.','启用 Developer Mode，用官方 CLI 预览。核对无误后由本人确认。')}</li>
  <li>${pair(s,'Check the successful receipt in BscScan. Confirm Chain 56, the sender, Registry and Passport event. Read the record again to confirm its current status.','在 BscScan 核对回执的成功状态、链 56、发送地址、登记合约和护照事件。再次读取护照确认当前状态。')}</li></ol>
  <a class="button tiny" href="/developers#receipt" data-nav>${pair(s,'Find a transaction receipt','查询交易回执')}</a>
 </section></div></div>`;
}

const checkbox=(s,name,label,checked)=>`<label class="toggle"><input type="checkbox" name="${name}" ${checked?'checked':''}><span>${esc(label)}</span></label>`;
export function policyView(s){
 const p=s.policy?.record, f=s.policyForm??{};
 const checked=(name)=>f[name]??p?.settings?.[name]??true;
 const setting=(name)=>f[name]??(p?.settings?.[name]!=null?amount(p.settings[name],18,18).replaceAll(',',''):'0');
 return `<div class="frame product">${title(pair(s,'Execution policy registry','执行策略登记'),pair(s,'Agent Policy','Agent 安全策略'),pair(s,'Define checks your agent and integrations can inspect before proposing a transaction.','定义可供 Agent 或集成方在提出交易前读取的规则。'))}
 <section class="panel">${addressForm(s,'policy',pair(s,'Read policy','读取策略'))}${requestState(s,'policy')}</section>
 <div class="notice amber-note"><b>${pair(s,'Registered Policy — Not Wallet-Enforced','已登记策略，不代表钱包已强制执行。')}</b><p>${pair(s,'Amount limits cover native BNB value, excluding gas. ERC-20 amounts are outside these limits. The daily total stays unknown without complete BNB spending evidence.','额度仅覆盖原生 BNB 金额，手续费和 ERC-20 代币金额不计入。缺少完整的 BNB 每日支出证据时，累计额度状态保持未知。')}</p></div>
 <div class="two-col"><section class="panel"><header class="panel-head"><h2>${tx(s,'onchain')}</h2>${badge(s,s.policy?.status??(s.config.registryAddress?'unknown':'NOT_DEPLOYED'))}</header>
 <dl class="kv-grid">${k(tx(s,'version'),esc(p?.version??'—'))}${k(tx(s,'network'),esc(s.policy?.chainId??s.config.chainId))}
 ${k(tx(s,'limit'),p?esc(amount(p.settings.perTransactionLimitWei,18,18))+' BNB':'—')}${k(tx(s,'daily'),p?esc(amount(p.settings.dailyLimitWei,18,18))+' BNB':'—')}
 ${k(pair(s,'Allowed contracts','允许的合约'),p?.settings?.allowedTargets?.length?p.settings.allowedTargets.map(a=>shortAddress(s,a)).join('<br>'):'—')}
 ${k(pair(s,'Human review','人工确认'),p?tx(s,p.settings.requiresHumanConfirmation?'YES':'NO'):'—')}
 ${k(pair(s,'Block unknown contracts','拒绝未知合约'),p?tx(s,p.settings.blockUnknownContracts?'YES':'NO'):'—')}
 ${k(pair(s,'Block unlimited approvals','拒绝无限授权'),p?tx(s,p.settings.blockUnlimitedApprovals?'YES':'NO'):'—')}</dl>
 ${p?advanced(s,`<dl class="kv-grid">${k(tx(s,'policyHash'),`<code class="wrap">${esc(p.policyHash)}</code>`)}
 ${k(pair(s,'Hash verification','哈希核验'),badge(s,p.hashVerified?'PASS':'FAIL'))}
 ${k(pair(s,'Single limit (wei)','单笔额度（wei）'),esc(p.settings.perTransactionLimitWei))}
 ${k(pair(s,'Daily limit (wei)','每日额度（wei）'),esc(p.settings.dailyLimitWei))}</dl>${copyBtn(s,p.policyHash)}`):''}
 </section><section class="panel"><header class="panel-head"><h2>${pair(s,'Edit draft','编辑草稿')}</h2></header>
 <form data-form="policy-draft">
 <div class="form-grid">${field(pair(s,'Policy name (local draft label)','策略名称（本地草稿标签）'),'policyName',f.policyName??'')}
 ${field(pair(s,'Next policy version','下一策略版本'),'policyVersion',f.policyVersion??(p?.version??0)+1,{mode:'numeric',required:true})}
 ${field(tx(s,'limit')+' (BNB)','single',setting('perTransactionLimitWei'),{mode:'decimal',required:true})}
 ${field(tx(s,'daily')+' (BNB)','daily',setting('dailyLimitWei'),{mode:'decimal',required:true})}</div>
 <label class="field"><span>${pair(s,'Allowed contract addresses, one per line','允许调用的合约地址，每行一个')}</span><textarea name="targets" rows="4" spellcheck="false">${esc(f.targets??p?.settings?.allowedTargets?.join('\n')??'')}</textarea></label>
 ${checkbox(s,'requiresHumanConfirmation',pair(s,'Require human confirmation','要求人工确认'),checked('requiresHumanConfirmation'))}
 ${checkbox(s,'blockUnknownContracts',pair(s,'Block unknown contracts','禁止未知合约'),checked('blockUnknownContracts'))}
 ${checkbox(s,'blockUnlimitedApprovals',pair(s,'Block unlimited approvals','禁止无限授权'),checked('blockUnlimitedApprovals'))}
 <p class="muted">${pair(s,'Enter BNB amounts, for example 0.05 per transaction and 0.1 daily. The policy name stays in the local draft.','以 BNB 填写额度，例如单笔 0.05、每日 0.1。策略名称仅保存在本地草稿。')}</p>
 <div class="actions">
 <button type="submit" name="draftAction" value="hash" class="button primary">${pair(s,'Calculate hash','计算哈希')}</button>
 <button type="submit" name="draftAction" value="registerPolicy" class="button" ${s.config.registryAddress&&!p?'':'disabled'}>${pair(s,'Register parameters','登记参数')}</button>
 <button type="submit" name="draftAction" value="updatePolicy" class="button" ${s.config.registryAddress&&p?'':'disabled'}>${pair(s,'Update parameters','更新参数')}</button>
 <button type="submit" name="draftAction" value="disablePolicy" class="button" ${s.config.registryAddress&&p?'':'disabled'}>${pair(s,'Disable parameters','禁用参数')}</button>
 </div></form>${requestState(s,'policyDraft')}${draftOutput(s,s.policyDraft)}
 </section></div></div>`;
}

const caseLabels={
 finite:['Finite approval','有限额度授权'],unlimited:['Unlimited approval','无限额度授权'],
 unknown:['Unknown contract','未知合约调用'],daily:['Daily data unavailable','每日额度数据不足']
};
const statusCopy={
 ALLOW:['No policy violation detected within checked scope.','在已检查范围内未发现策略违规。'],
 DENY:['A checked rule rejected this proposal. Stop before signing.','有已检查规则明确拒绝该提案。请在签名前停止。'],
 UNKNOWN:['Insufficient evidence. Do not proceed automatically.','证据不足，请勿自动继续。']
};
function simulation(s,status){
 const m={PASSED:['Passed','通过'],REVERTED:['Reverted','已回退'],UNAVAILABLE:['Unavailable','不可用'],NOT_RUN:['Not run','未运行']};
 return m[status]?pair(s,...m[status]):'—';
}
function checkLabel(s,check,r){
 const reason=r.reasonDetails?.find(x=>x.code===check.code);
 const fields={
 CHAIN:['Chain ID','链 ID'],ACTIVE_POLICY:['Active verified policy','有效且已核验的策略'],EXPECTED_POLICY:['Policy version and hash','策略版本与哈希'],
 SINGLE_NATIVE_LIMIT:['Single native BNB limit','单笔 BNB 原生额度'],DAILY_NATIVE_LIMIT:['Daily native BNB limit','每日 BNB 原生额度'],
 SUPPORTED_METHOD:['Supported method','支持的方法'],CONTRACT_TARGET_ALLOWLIST:['Contract target list','调用合约清单'],
 UNLIMITED_APPROVAL:['Unlimited allowance','无限额度授权'],
 SPENDER_SUPPORT:['Supported spender','受支持的授权对象'],SPENDER_ALLOWLIST:['Allowed spender','允许的授权对象'],
 ETH_CALL_SIMULATION:['Read-only simulation','只读仿真']
 };
 return fields[check.code]?pair(s,...fields[check.code]):reason?.[s.lang]??pair(s,check.code,'检查未达条件');
}
export function precheckView(s){
 const f=s.precheckForm??{}, r=s.precheck;
 const tokenItems=s.config.tokens??[];
 const method=f.method??'BNB';
 const inp=f.input??{};
 const simple=s.precheckMode!=='developer';
 const options=[['BNB','BNB Transfer','BNB 转账'],['TRANSFER','ERC-20 Transfer','ERC-20 转账'],['APPROVE','ERC-20 Approve','ERC-20 授权']];
 return `<div class="frame product">${title(pair(s,'Transaction review','交易审查'),pair(s,'Transaction Precheck','交易预检查'),pair(s,'Inspect a proposed transaction against current evidence and the registered policy before you sign.','在签名前按最新证据和已登记策略审阅拟议交易。'))}
  <section class="panel presets"><header class="panel-head"><h2>${pair(s,'Demo transactions','演示交易')}</h2><span class="badge amber">Demo Transaction</span></header>
   <div class="actions">${Object.entries(caseLabels).map(([key,label])=>btn('case',pair(s,...label),'tiny',`data-case="${key}"`)).join('')}</div>
   <p class="muted">${pair(s,'The local environment checks demo proposals. The mainnet interface shows recorded demo outcomes for comparison.','本地环境检查演示提案。主网界面显示已记录的演示结论供参考。')}</p>
  </section>
 <div class="precheck-layout"><section class="panel">
  <header class="panel-head"><h2>${pair(s,'Proposed transaction','拟议交易')}</h2>${s.demoCase?badge(s,'MEDIUM','Demo Transaction'):''}</header>
  <div class="segmented" aria-label="${tx(s,'mode')}"><button type="button" data-action="precheck-mode" data-mode="simple" aria-pressed="${simple}">${pair(s,'Simple','简单模式')}</button>
  <button type="button" data-action="precheck-mode" data-mode="developer" aria-pressed="${!simple}">${pair(s,'Developer','开发者模式')}</button></div>
  <form data-form="precheck">
   ${field(tx(s,'address'),'walletAddress',inp.walletAddress??s.address,{required:true,placeholder:'0x…'})}
   ${simple?`<label class="field"><span>${tx(s,'operation')}</span><select name="method" id="transaction-method">${options.map(([val,en,zh])=>`<option value="${val}" ${method===val?'selected':''}>${pair(s,en,zh)}</option>`).join('')}</select></label>
    ${method==='BNB'?'':`<label class="field"><span>${tx(s,'symbol')}</span><select name="token" id="transaction-token">${tokenItems.map(t=>`<option value="${esc(t.address)}" ${f.token?.toLowerCase()===t.address.toLowerCase()?'selected':''}>${esc(t.symbol)}</option>`).join('')}</select></label>`}
    ${field(method==='APPROVE'?tx(s,'spender'):pair(s,'Recipient','接收方'),'recipient',f.recipient??'',{required:true,placeholder:'0x…'})}
    ${field(method==='BNB'?pair(s,'Native value (BNB)','原生金额（BNB）'):pair(s,'Token amount','代币数量'),'units',f.units??'0',{mode:'decimal'})}
    ${method==='APPROVE'?checkbox(s,'unlimited',pair(s,'Unlimited approval','无限额度授权'),f.unlimited):''}
    <p class="muted">${esc(reportLine(s))}</p>`:`<div class="form-grid">${field('Chain ID','chainId',inp.chainId??s.config.chainId,{required:true,mode:'numeric'})}
    ${field(pair(s,'Native value (wei)','原生金额（wei）'),'valueWei',inp.valueWei??'0',{required:true,mode:'numeric'})}</div>
    ${field(pair(s,'Target contract or address','目标合约或地址'),'to',inp.to??'',{required:true,placeholder:'0x…'})}
    <label class="field"><span>Calldata</span><textarea name="data" rows="4" spellcheck="false">${esc(inp.data??'0x')}</textarea></label>`}
   <details class="policy-pin" ${inp.policyVersion||inp.policyHash?'open':''}><summary>${pair(s,'Expected policy (optional)','预期策略（选填）')}</summary>
   ${field(pair(s,'Policy version','策略版本'),'policyVersion',inp.policyVersion??'',{mode:'numeric'})}
   ${field(tx(s,'policyHash'),'policyHash',inp.policyHash??'',{placeholder:'0x…'})}</details>
   <div class="actions"><button class="button primary" type="submit">${pair(s,'Check transaction','检查交易')}</button>
   ${s.demoCase?btn('clear-demo',pair(s,'Clear demo','退出演示'),'tiny'):''}</div></form>${requestState(s,'precheck')}
 </section><section class="panel decision-panel ${['ALLOW','DENY','UNKNOWN'].includes(r?.decision)?r.decision.toLowerCase():''}"><header class="panel-head"><h2>${pair(s,'Review result','审查结果')}</h2>${r?badge(s,r.decision):''}</header>
 ${r?`<div class="decision-intro"><strong>${esc(r.decision)}</strong><p>${esc(pair(s,...(statusCopy[r.decision]??statusCopy.UNKNOWN)))}</p></div>
  <div class="result-environment">${esc(r.environment==='LOCAL_MOCK'?tx(s,'demo'):tx(s,'live'))}</div>
  ${r.decision==='ALLOW'&&r.requiresHumanApproval?`<div class="notice amber-note"><b>${pair(s,'Awaiting Human Approval','等待本人确认')}</b></div>`:''}
  ${r.reasonDetails?.[0]?`<p><b>${pair(s,'Primary reason','主要原因')}</b><br>${esc(r.reasonDetails[0][s.lang])}</p>`:''}
  <p class="muted">${pair(s,'Checked scope includes the registered policy and supported calls at the reported block.','检查范围为所列区块的已登记策略和受支持调用。')}</p>
  <dl class="kv-grid">${k(tx(s,'risk'),badge(s,r.riskLevel))}${k(pair(s,'Human approval required','需要人工确认'),tx(s,r.requiresHumanApproval?'YES':'NO'))}
   ${k(pair(s,'Simulation','仿真'),esc(simulation(s,r.simulation)))}${k(tx(s,'time'),esc(date(s,r.checkedAt)))}
   ${k(pair(s,'Expires at','有效期'),esc(date(s,r.expiresAt)))}${k(pair(s,'Current status','当前状态'),`<span data-expiry="${esc(Date.parse(r.expiresAt))}" data-expiry-kind="precheck"></span>`)}
   ${k(pair(s,'Policy version','策略版本'),esc(r.policyVersion??'—'))}${k(tx(s,'policyHash'),`<code class="wrap">${esc(r.policyHash??'—')}</code>`)}
   ${k(tx(s,'block'),esc(r.blockNumber??'—'))}${k(pair(s,'Proposed wallet','提案钱包'),shortAddress(s,r.walletAddress))}
   ${k(pair(s,'Proposal hash','提案哈希'),`<code class="wrap">${esc(r.proposalHash)}</code>`)}</dl>
  <h3>${pair(s,'Rule checks','规则检查')}</h3><ul class="check-list">${(r.checks??[]).map(c=>`<li>${badge(s,c.status)}<span>${esc(checkLabel(s,c,r))}</span></li>`).join('')}</ul>
  ${copyBtn(s,JSON.stringify(r,null,2),pair(s,'Copy result','复制结果'))}`:s.demoCase&&s.config.environment==='BSC_MAINNET'?`<div class="notice"><b>${esc(tx(s,'archive'))}</b><p>${esc(pair(s,...caseLabels[s.demoCase]))} · ${esc({finite:'ALLOW',unlimited:'DENY',unknown:'DENY',daily:'UNKNOWN'}[s.demoCase])}</p><p>${pair(s,'Run a check to obtain a current decision for your transaction.','请运行检查以获取当前交易的判断。')}</p></div>`:s.precheckNotice?`<div class="notice" role="status">${s.precheckNotice==='expired'?pair(s,'Expired · check again','已过期，请重新检查'):pair(s,'Transaction changed. Run a fresh check.','交易参数已变更，请重新检查。')}</div>`:`<div class="empty-state"><span>◇</span><h3>${pair(s,'Awaiting a proposal','等待交易提案')}</h3><p class="muted">${pair(s,'Load a labeled demo or enter the transaction you want to check.','可加载已标注的演示，或输入待审查的交易。')}</p></div>`}
 </section></div></div>`;
}
function reportLine(s){return s.config.environment==='LOCAL_MOCK'?pair(s,'Local Chain 31337. Value uses the local native unit.','本地链 31337，金额使用本地原生单位。'):pair(s,'BSC Chain 56. BNB and token units are converted to their smallest units.','BSC 链 56。BNB 和代币数量会转换为各自的最小单位。');}

export function developerView(s){
 const root=location.origin;
 const demo=s.config.demo;
 const address=s.address||demo?.walletAddress||SAMPLE;
 const route='/v1/agent/verify?address='+encodeURIComponent(address);
 const mcpSetup=JSON.stringify({mcpServers:{'agent-guardian':{type:'streamable-http',url:root+'/mcp'}}},null,2);
 const proposal=demo?.cases?.unlimited??{
   walletAddress:address,chainId:s.config.chainId,to:ERC20,valueWei:'0',data:'0x095ea7b3'+ROUTER.slice(2).toLowerCase().padStart(64,'0')+'f'.repeat(64)
 };
 const mcpCall=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'agent_transaction_precheck',arguments:proposal}},null,2);
 const samples=[
  ['curl',`curl -sS "${root}${route}"`],
  ['JavaScript',`const url = ${JSON.stringify(root+route)};\nconst response = await fetch(url);\nif (!response.ok) throw new Error(String(response.status));\nconsole.log(await response.json());`],
  ['Python',`import json\nfrom urllib.request import urlopen\nwith urlopen(${JSON.stringify(root+route)}, timeout=20) as response:\n    print(json.load(response))`],
  ['MCP',mcpSetup]
 ];
 const catalog=[
 ['GET','/v1/ui/identity',pair(s,'Check a .ai name or match it against an address you already know.','查询 .ai 名称登记状态，或核对已知地址。')],
 ['GET','/v1/agent/verify',pair(s,'Check Agent ID ownership on BSC 56.','核验 BSC 56 上的 Agent ID 持有状态。')],
 ['GET','/v1/agent/scan',pair(s,'Read covered balances, approvals, Venus risk and the report hash.','读取覆盖范围内的余额、授权、Venus 风险和报告哈希。')],
 ['GET','/v1/agent/passport',pair(s,'Read on-chain passport status and compare a supplied report hash.','读取链上护照状态并比对提供的报告哈希。')],
 ['GET','/v1/agent/policy',pair(s,'Read policy version, effective status and the verified hash.','读取策略版本、生效状态和已核验哈希。')],
 ['POST','/v1/agent/precheck',pair(s,'Inspect an unsigned proposal and obtain ALLOW, DENY or UNKNOWN.','审查未签名提案并获得 ALLOW、DENY 或 UNKNOWN。')],
 ['POST','/mcp',pair(s,'Discover and call read-only security tools.','发现并调用只读安全工具。')]
 ];
 return `<div class="frame product developer">${title(pair(s,'Agent integration','Agent 集成'),pair(s,'Developers','开发者'),pair(s,'Integrate Guardian checks through HTTP or MCP, using the same read-only engine as the console.','通过 HTTP 或 MCP 接入与控制台相同的只读安全引擎。'))}
 <section class="panel"><header class="panel-head"><h2>Agent Guardian API</h2><span class="badge neutral">Chain ${esc(s.config.chainId)}</span></header>
 <div class="endpoint-list">${catalog.map(([method,path,content])=>`<article><span class="method">${method}</span><code>${path}</code><p>${esc(content)}</p></article>`).join('')}</div>
 <p class="muted">${pair(s,'HTTP 400: invalid input. 429: rate limit. 503: RPC unavailable. A 200 response can still carry DENY, UNKNOWN or NOT_DEPLOYED.','HTTP 400 表示输入无效，429 表示限流，503 表示 RPC 不可用。200 响应也可能包含 DENY、UNKNOWN 或尚未部署。')}</p>
 <div class="actions">${nav(s,'/quick-start',tx(s,'quick-start'),'primary')}<a class="button tiny" href="/guide/API_REFERENCE.md">${pair(s,'API reference','API 参考')}</a>
 <a class="button tiny" href="/guide/MCP_INTEGRATION.md">${pair(s,'MCP integration guide','MCP 接入文档')}</a>
 <a class="button tiny" href="/guide/TRANSACTION_PRECHECK.md">${pair(s,'Precheck contract','预检查约定')}</a></div></section>
 <section class="panel"><header class="panel-head"><h2>${pair(s,'Integration samples','接入示例')}</h2></header><div class="snippet-grid">${samples.map(([label,example])=>`<article><div class="panel-head"><h3>${label}</h3>${copyBtn(s,example)}</div><pre>${esc(example)}</pre></article>`).join('')}</div></section>
 <section class="panel"><header class="panel-head"><h2>Guardian MCP</h2>${copyBtn(s,mcpCall,pair(s,'Copy MCP request','复制 MCP 请求'))}</header>
 <p>${pair(s,'Agent proposes a transaction → Guardian checks it → DENY → Agent stops or requests human review.','Agent 提出交易 → Guardian 检查 → DENY → Agent 停止或请求人工复核。')}</p>
 <pre>${esc(mcpCall)}</pre><div class="actions">${nav(s,'/precheck',pair(s,'Run a read-only precheck','运行只读预检查'),'primary')}
 ${nav(s,'/verify',pair(s,'Run a read-only identity query','运行只读身份查询'))}</div></section>
 <section class="panel wallet-guide"><img src="/media/icon-192.png" alt="" width="56" height="56"><div><h2>${pair(s,'Official Agentic Wallet workflow','官方 Agentic Wallet 流程')}</h2>
 <p>${pair(s,'Enable Developer Mode in the official app. Preview with the official CLI, confirm personally and verify the receipt. Guardian provides unsigned parameters.','在官方 App 中启用 Developer Mode，用官方 CLI 预览，由本人确认并核验回执。Guardian 仅提供未签名参数。')}</p>
 <p class="muted">${pair(s,'For a regular wallet, public address lookup works without a connection. This site does not request secrets or wallet sessions.','普通钱包可直接查询公开地址，无需连接。本站不请求私钥、助记词或钱包会话。')}</p>
 <div class="actions">${copyBtn(s,'baw wallet settings --json',pair(s,'Copy settings command','复制设置命令'))}<a class="button tiny" href="/guide/AGENT_ID_INTEGRATION.md">${pair(s,'Official workflow guide','官方流程指引')}</a></div>
 <form id="receipt" class="receipt-form" data-form="receipt">${field(pair(s,'Mainnet transaction hash','主网交易哈希'),'txHash',s.receiptHash??'',{placeholder:'0x…',required:true})}<button class="button" type="submit">${pair(s,'Open BscScan receipt','在 BscScan 查看回执')}</button></form>
 ${requestState(s,'receipt')}</div></section></div>`;
}

export function quickStartView(s){
 const root=location.origin;
 const address=s.address||s.config.demo?.walletAddress||SAMPLE;
 const route=path=>root+'/v1/agent/'+path+'?address='+encodeURIComponent(address);
 const command='node agent-integration.mjs '+root+(s.config.demo?' --demo':' '+address+' '+ERC20+' '+ROUTER);
 const steps=[
  [pair(s,'Verify Agent ID','核验 Agent ID'),`curl -fsS "${route('verify')}"`,pair(s,'Check hasAgentId and the BSC snapshot. Substitute the public wallet you want to verify.','核对 hasAgentId 和 BSC 快照。将示例替换为你要查询的公开地址。')],
  [pair(s,'Read registered policy','读取登记策略'),`curl -fsS "${route('policy')}"`,pair(s,'Read the chain-verified policy version and hash.','读取经链上核验的策略版本和哈希。')],
  [pair(s,'Check proposed transaction','检查拟议交易'),command,pair(s,'Download and run the example program. It constructs an unsigned proposal and checks it.','下载并运行示例程序。程序构造未签名提案并检查。')]
 ];
 return `<div class="frame product">${title('',tx(s,'quick-start'),pair(s,'Your first read-only Guardian integration.','完成第一次 Guardian 只读接入。'))}
 <section class="panel" id="user-guide"><h2>${pair(s,'Start with your wallet address','从钱包地址开始')}</h2>
 <p>${pair(s,'Verify your Agent ID and scan for free on any device. To register a Passport or Policy, use the Binance App with the official Agentic Wallet CLI on a computer. Review the call and its network fee before you confirm.','在任意设备免费验证 Agent ID 和扫描。登记 Passport 或 Policy 需要使用 Binance App 和电脑端官方 Agentic Wallet CLI。确认前请核对交易和网络费用。')}</p>
 <div class="actions">${nav(s,'/activate',tx(s,'activate'),'primary')}<a class="button tiny" href="/guide/USER_GUIDE_EN.md">English guide</a><a class="button tiny" href="/guide/USER_GUIDE_CN.md">中文教程</a>${nav(s,'/stats',tx(s,'stats'))}</div></section>
 ${s.config.environment==='LOCAL_MOCK'?`<p class="notice">${pair(s,'The identity endpoint queries BSC mainnet. The policy and proposal examples use the local fixture.','身份接口查询 BSC 主网。策略和交易提案示例使用本地演示。')}</p>`:''}
 ${steps.map(([heading,snippet,description],i)=>`<section class="panel"><header class="panel-head"><h2>${i+1}. ${heading}</h2>${copyBtn(s,snippet)}</header><p>${description}</p><pre>${esc(snippet)}</pre></section>`).join('')}
 <section class="panel"><p>${pair(s,'Stop for DENY, UNKNOWN, expired or mismatched results, or pending human approval. Your integration enforces this choice in its own workflow.','遇到 DENY、UNKNOWN、结果过期或不匹配、仍待人工确认时请停止。由接入方在自己的流程中执行这一决策。')}</p>
 <div class="actions"><a class="button primary" href="/guide/agent-integration.mjs" download>${pair(s,'Download integration example','下载接入示例')}</a><a class="button tiny" href="/guide/DEVELOPER_QUICKSTART.md">${pair(s,'Mainnet MCP demo guide','主网 MCP 演示指南')}</a>${nav(s,'/developers',tx(s,'developers'))}</div></section></div>`;
}

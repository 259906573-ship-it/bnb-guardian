import { explain } from '../ai.js';

const TEXT = {
  REVIEWED_HIGH_RISK_SPENDER:['存在对已人工核对的高风险对象的当前授权。请核对来源、币种与授权对象。','An active allowance points to a reviewed high-risk spender. Check the evidence, token and spender.'],
  POLICY_FORBIDS_UNLIMITED:['有无限额度授权违反当前已登记策略。请在钱包中核对当前授权。','An unlimited allowance conflicts with the registered policy. Inspect the active allowance in your wallet.'],
  SPENDER_OUTSIDE_POLICY:['授权对象超出已登记策略范围。请核对目标列表。','An approved spender is outside the registered policy. Review the target list.'],
  UNLIMITED_ALLOWANCE:['发现无限额度授权。请确认是否仍需要该授权及其范围。','An unlimited allowance was found. Review whether the approval is still needed and its scope.'],
  ALLOWANCE_EXCEEDS_BALANCE:['有限额度超过当前余额，未来到账资产也可能落入授权范围。','An allowance exceeds the current balance and may also cover future deposits.'],
  VENUS_PROTOCOL_SHORTFALL:['Venus 协议报告流动性缺口。请核对仓位与协议最新状态。','Venus reports a liquidity shortfall. Check the position and current protocol state.'],
  VENUS_NEAR_THRESHOLD:['Venus 覆盖率接近本项目监控阈值。请查看协议实际流动性。','Venus coverage is near the Guardian monitoring threshold. Check protocol liquidity.'],
  POLICY_INACTIVE:['当前登记的策略未生效或已禁用。请核对状态与版本。','The registered policy is inactive. Check its status and version.'],
  POLICY_NOT_REGISTERED:['未发现该地址已登记的策略。可先明确允许的合约、额度和人工确认条件。','No registered policy was found. Define target, amount and human review requirements.'],
  COVERAGE_LIMITED:['查询仅覆盖列出的代币、授权对象和协议市场，其他风险未知。','The scan covers only the listed tokens, approval pairs and protocol markets. Other risks remain unknown.'],
  SCORE_UNAVAILABLE:['关键维度数据不足，总分暂不可用，请优先补齐未知项。','Key evidence is missing, so no overall score is available. Review the missing data first.'],
  SCOPED_SCORE:['评分依据已核验的有限范围，建议结合实际钱包状态复核。','The score is scoped to the checked evidence. Review the current wallet state as well.']
};

const MODEL_PROMPT = 'Prioritize fixed risk fact IDs. Return only a JSON array of unique IDs from the input, in order of importance. Do not write prose, add assets or evidence, propose a transaction, or claim approval.';

export async function explainScan(report, locale = 'zh', { env={}, fetcher=fetch, useAi=false }={}) {
  const facts = [...new Set(report.findings.map(row=>row.code).filter(code=>Object.hasOwn(TEXT,code)))];
  facts.push(report.securityScore===null?'SCORE_UNAVAILABLE':'SCOPED_SCORE','COVERAGE_LIMITED');
  let ordered=facts;
  let mode='rules-only';
  let aiError=null;
  if (useAi) {
    // Send only rule-owned IDs and structured numbers. No on-chain strings, accounts, URLs or calldata.
    const result=await explain({ facts, dimensions:report.coverage.dimensions.map(row=>({ name:row.name,status:row.status })) },
      { securityScore:report.securityScore,riskLevel:report.riskLevel,explanation:'[]' },env,fetcher,MODEL_PROMPT);
    if (result.aiVerified) {
      try {
        const chosen=JSON.parse(result.text);
        if (!Array.isArray(chosen)||!chosen.length||chosen.length>facts.length||new Set(chosen).size!==chosen.length
          ||chosen.some(code=>typeof code!=='string'||!facts.includes(code))) throw new Error();
        ordered=[...chosen,...facts.filter(code=>!chosen.includes(code))];
        mode=result.mode;
      } catch { aiError='AI_OUTPUT_REJECTED'; }
    } else aiError=result.aiError;
  }
  return { locale,mode,aiError,authority:'explanation-only',reportHash:report.reportHash,
    items:ordered.map(code=>({ code,text:TEXT[code][locale==='en'?1:0] })) };
}

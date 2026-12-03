import { cmp } from './catalog.js';

export const RULE_VERSION = 1;
const WEIGHTS = { approvals:40, defi:30, policy:20, exposure:10 };
const riskRank = { LOW:0,MEDIUM:1,HIGH:2,CRITICAL:3 };
const finding = (dimension, code, severity, penalty, subject, evidence = {}) => ({ dimension,code,severity,penalty,subject,evidence });

export function scoreWallet({ approvals, defi, policy, identity, exposure }) {
  const findings = [];
  const policyRecord = policy.status==='ACTIVE' && policy.record.hashVerified ? policy.record : null;
  const allowed = policyRecord?.settings.allowedTargets ?? [];
  for (const row of approvals) {
    const { token,spender,allowanceRaw,relationship,knownHighRisk,unlimited,support } = row;
    if (allowanceRaw===null || allowanceRaw==='0') continue;
    const evidence = { token,spender,allowanceRaw,relationship };
    if (knownHighRisk) findings.push(finding('exposure','REVIEWED_HIGH_RISK_SPENDER','HIGH',10,token+':'+spender,evidence));
    else if (unlimited && policyRecord?.settings.blockUnlimitedApprovals) findings.push(finding('approvals','POLICY_FORBIDS_UNLIMITED','HIGH',38,token+':'+spender,evidence));
    else if (policyRecord && ((policyRecord.settings.blockUnknownContracts&&support!=='supported') || (allowed.length&&!allowed.includes(spender)))) {
      findings.push(finding('approvals','SPENDER_OUTSIDE_POLICY','HIGH',32,token+':'+spender,evidence));
    } else if (unlimited) findings.push(finding('approvals','UNLIMITED_ALLOWANCE','MEDIUM',25,token+':'+spender,evidence));
    else if (relationship==='EXCEEDS_BALANCE') findings.push(finding('approvals','ALLOWANCE_EXCEEDS_BALANCE','MEDIUM',12,token+':'+spender,evidence));
  }
  if (defi.liquidationRisk==='PROTOCOL_SHORTFALL') findings.push(finding('defi','VENUS_PROTOCOL_SHORTFALL','CRITICAL',30,'VENUS_CORE',{ shortfallUsdWad:defi.protocolShortfallUsdWad }));
  else if (defi.liquidationRisk==='NEAR_GUARDIAN_THRESHOLD') findings.push(finding('defi','VENUS_NEAR_THRESHOLD','HIGH',22,'VENUS_CORE',{ coverageRatioWad:defi.coverageRatioWad }));
  if (policy.status==='INACTIVE') findings.push(finding('policy','POLICY_INACTIVE','MEDIUM',12,'REGISTRY'));
  else if (policy.status==='NOT_REGISTERED' && identity.hasAgentId===true) findings.push(finding('policy','POLICY_NOT_REGISTERED','MEDIUM',10,'REGISTRY'));

  const states = {
    approvals:approvals.length && approvals.every(row=>!row.error && row.allowanceRaw!==null) ? 'KNOWN' : 'UNKNOWN',
    defi:defi.status==='NOT_APPLICABLE' ? 'NOT_APPLICABLE' : defi.status==='KNOWN' ? 'KNOWN' : 'UNKNOWN',
    policy:policy.status==='NOT_REGISTERED' && identity.hasAgentId===false ? 'NOT_APPLICABLE'
      : ['ACTIVE','INACTIVE'].includes(policy.status) || (policy.status==='NOT_REGISTERED'&&identity.hasAgentId===true) ? 'KNOWN' : 'UNKNOWN',
    exposure:exposure && approvals.length && approvals.every(row=>!row.error && row.allowanceRaw!==null) ? 'KNOWN' : 'UNKNOWN'
  };
  const dimensions = Object.entries(WEIGHTS).map(([name,weight])=>({
    name,weight,status:states[name],deduction:states[name]==='UNKNOWN' ? null
      : Math.max(0,...findings.filter(row=>row.dimension===name).map(row=>row.penalty))
  }));
  const weight = dimensions.reduce((n,row)=>n+(row.status==='KNOWN'?row.weight:0),0);
  const enough = dimensions.every(row=>row.status!=='UNKNOWN') && weight>0;
  const score = enough ? Math.round(100*(weight-dimensions.reduce((n,row)=>n+(row.deduction??0),0))/weight) : null;
  const ordering = (a,b)=>riskRank[b.severity]-riskRank[a.severity] || cmp(a.code,b.code) || cmp(a.subject,b.subject);
  findings.sort(ordering);
  const knownMax = findings[0]?.severity??'LOW';
  const byScore = score===null ? 'UNKNOWN' : score<40 ? 'CRITICAL' : score<65 ? 'HIGH' : score<85 ? 'MEDIUM' : 'LOW';
  return { findings, dimensions,
    securityScore:score, riskLevel:score===null ? 'UNKNOWN' : riskRank[knownMax]>riskRank[byScore] ? knownMax : byScore,
    confidenceLevel:enough ? 'SCOPED' : 'INSUFFICIENT_COVERAGE', observedSeverity:findings[0]?.severity??null };
}

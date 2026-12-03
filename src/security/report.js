import { Interface, ZeroAddress, keccak256, toUtf8Bytes } from 'ethers';
import { agentAddress } from '../agent-verify.js';
import { canonicalJson } from '../agent-report.js';
import abi from '../../deployments/AgentGuardianRegistry.abi.json' with { type:'json' };

export const SCHEMA_VERSION = '1.0.0';
const iff = new Interface(abi);
const FIELDS = [
  'schemaVersion','environment','walletAddress','chainId','agentIdentity','blockNumber','blockHash','scannedAt','ruleVersion',
  'coverage','assets','approvals','defiPositions','policyStatus','findings','securityScore','riskLevel','unknownData',
  'confidenceLevel','observedSeverity'
];
const HASH = /^0x[0-9a-f]{64}$/;
const RISK = ['LOW','MEDIUM','HIGH','CRITICAL','UNKNOWN'];
const ADDRESS = /^0x[0-9a-f]{40}$/;

function normalize(value) {
  if (typeof value==='string' && /^0x[0-9a-f]{40}$/i.test(value)) return value.toLowerCase();
  if (Array.isArray(value)) {
    if (Object.keys(value).length!==value.length) throw new Error('INVALID_SECURITY_REPORT');
    return value.map(normalize);
  }
  if (value && Object.getPrototypeOf(value)===Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,normalize(item)]));
  }
  return value;
}

export function canonicalSecurityReport(report) {
  if (!report || !FIELDS.every(field=>Object.hasOwn(report,field))
    || report.schemaVersion!==SCHEMA_VERSION
    || !((report.chainId===56&&report.environment==='BSC_MAINNET')||(report.chainId===31337&&report.environment==='LOCAL_MOCK'))
    || !Number.isSafeInteger(report.blockNumber) || report.blockNumber<1 || !HASH.test(report.blockHash)
    || !Number.isInteger(report.ruleVersion) || report.ruleVersion<1 || report.ruleVersion>0xffffffff
    || typeof report.scannedAt!=='string' || !Number.isFinite(Date.parse(report.scannedAt)) || new Date(report.scannedAt).toISOString()!==report.scannedAt
    || ![report.agentIdentity,report.coverage,report.policyStatus].every(item=>item&&Object.getPrototypeOf(item)===Object.prototype)
    || ![report.assets,report.approvals,report.defiPositions,report.findings,report.unknownData].every(Array.isArray)
    || !RISK.includes(report.riskLevel)
    || (report.securityScore!==null && (!Number.isInteger(report.securityScore)||report.securityScore<0||report.securityScore>100))
    || (report.riskLevel==='UNKNOWN')!==(report.securityScore===null)
    || !['SCOPED','INSUFFICIENT_COVERAGE'].includes(report.confidenceLevel)
    || (report.observedSeverity!==null && !RISK.slice(0,4).includes(report.observedSeverity))) {
    throw new Error('INVALID_SECURITY_REPORT');
  }
  const core = Object.fromEntries(FIELDS.map(key=>[key,report[key]]));
  core.walletAddress=agentAddress(core.walletAddress).toLowerCase();
  if (!ADDRESS.test(core.walletAddress)) throw new Error('INVALID_SECURITY_REPORT');
  return canonicalJson(normalize(core));
}

export function securityReportHash(report) {
  return keccak256(toUtf8Bytes(canonicalSecurityReport(report)));
}

export function verifyReportHash(report, expected = report?.reportHash) {
  try { return typeof expected==='string' && HASH.test(expected) && securityReportHash(report)===expected; }
  catch { return false; }
}

export function preparePassportDraft(report, { registryAddress, action, validUntil, now = Date.now() }) {
  if (!verifyReportHash(report)) throw new Error('REPORT_INTEGRITY_MISMATCH');
  if (!['registerPassport','updatePassport'].includes(action) || !Number.isSafeInteger(validUntil)
    || validUntil<=Math.floor(now/1000) || validUntil>Math.floor(now/1000)+30*86400
    || now-Date.parse(report.scannedAt)>900_000 || Date.parse(report.scannedAt)>now+5000) throw new Error('INVALID_PASSPORT_DRAFT');
  const target = agentAddress(registryAddress);
  const args = [[report.reportHash,report.ruleVersion,report.blockNumber,validUntil],[ZeroAddress,0,0,0,'0x']];
  return { action,args,chainId:report.chainId,environment:report.environment,from:report.walletAddress.toLowerCase(),
    to:target,valueWei:'0',data:iff.encodeFunctionData(action,args),reportHash:report.reportHash,
    reportType:'SELF_REPORTED',expiresAt:new Date(Math.min(now+60_000,validUntil*1000)).toISOString(),broadcast:false };
}

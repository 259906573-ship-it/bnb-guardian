import { keccak256, toUtf8Bytes } from 'ethers';
import { AGENT_CHAIN_ID, agentAddress } from './agent-verify.js';

const REPORT_FIELDS = [
  'walletAddress', 'chainId', 'blockNumber', 'scanTimestamp', 'ruleVersion',
  'coverage', 'findings', 'riskLevel', 'securityScore', 'unknownData'
];
const RISK_LEVELS = new Set(['low', 'medium', 'high', 'critical', 'unknown']);

export function canonicalJson(value) {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' && Number.isSafeInteger(value)) return JSON.stringify(value);
  if (Array.isArray(value) && Object.keys(value).length === value.length) {
    return '[' + Array.from(value, canonicalJson).join(',') + ']';
  }
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonicalJson(value[key])).join(',') + '}';
  }
  throw new Error('INVALID_REPORT_VALUE');
}

export function canonicalScanReport(report) {
  const { chainId, blockNumber, scanTimestamp, ruleVersion, coverage, findings, riskLevel, securityScore, unknownData } = report;
  if (chainId !== AGENT_CHAIN_ID || !Number.isSafeInteger(blockNumber) || blockNumber < 1
    || !Number.isInteger(ruleVersion) || ruleVersion < 1 || ruleVersion > 0xffffffff
    || typeof scanTimestamp !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d\d\dZ$/.test(scanTimestamp)
    || !Number.isFinite(Date.parse(scanTimestamp)) || new Date(scanTimestamp).toISOString() !== scanTimestamp
    || !coverage || !['complete', 'partial', 'insufficient'].includes(coverage.status)
    || !Array.isArray(findings) || !Array.isArray(unknownData) || !RISK_LEVELS.has(riskLevel)
    || (securityScore !== null && (!Number.isInteger(securityScore) || securityScore < 0 || securityScore > 100))
    || (riskLevel === 'unknown') !== (securityScore === null)
    || (coverage.status === 'insufficient' && securityScore !== null)) throw new Error('INVALID_SCAN_REPORT');

  const payload = Object.fromEntries(REPORT_FIELDS.map(key => [key, report[key]]));
  payload.walletAddress = agentAddress(report.walletAddress).toLowerCase();
  return canonicalJson(payload);
}

export function scanReportHash(report) {
  return keccak256(toUtf8Bytes(canonicalScanReport(report)));
}

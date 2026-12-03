import { AbiCoder, Interface, ZeroAddress, id, keccak256 } from 'ethers';
import registryAbi from '../../deployments/AgentGuardianRegistry.abi.json' with { type:'json' };
import { AGENT_ID_CONTRACT, AGENT_ID_ABI, agentAddress } from '../agent-verify.js';
import { SecurityError } from './rpc.js';

const registry = new Interface(registryAbi);
const identity = new Interface(AGENT_ID_ABI);
const coder = AbiCoder.defaultAbiCoder();
const POLICY_TYPE = id('Policy(uint256 chainId,address registry,address agent,uint32 version,uint128 dailyLimitWei,uint128 perTransactionLimitWei,uint64 effectiveAt,bool requiresHumanConfirmation,bool blockUnknownContracts,bool blockUnlimitedApprovals,bytes32 allowedTargetsHash)');
const lower = address => agentAddress(address).toLowerCase();

export function calculatePolicyHash(chainId, source, policy) {
  const values = policy.settings;
  const targets = keccak256(coder.encode(['address[]'],[values.allowedTargets]));
  return keccak256(coder.encode(
    ['bytes32','uint256','address','address','uint32','uint128','uint128','uint64','bool','bool','bool','bytes32'],
    [POLICY_TYPE,chainId,source,policy.address,policy.version,values.dailyLimitWei,values.perTransactionLimitWei,
      values.effectiveAt,values.requiresHumanConfirmation,values.blockUnknownContracts,values.blockUnlimitedApprovals,targets]
  ));
}

export async function registrySource(rpc, env) {
  if (!env.AGENT_GUARDIAN_REGISTRY_ADDRESS) return { status:'NOT_DEPLOYED', sourceContract:null, identityContract:null };
  try {
    const sourceContract = lower(env.AGENT_GUARDIAN_REGISTRY_ADDRESS);
    const [address] = await rpc.call(sourceContract,registry,'agentId');
    const identityContract = lower(address);
    if (!rpc.local && identityContract !== AGENT_ID_CONTRACT.toLowerCase()) throw new SecurityError('REGISTRY_AGENT_ID_MISMATCH');
    return { status:'AVAILABLE', sourceContract, identityContract };
  } catch (error) {
    return { status:'UNAVAILABLE', sourceContract:null, identityContract:null, error:error.code ?? 'REGISTRY_UNAVAILABLE' };
  }
}

async function registryRecord(rpc, source, address, kind) {
  if (source.status !== 'AVAILABLE') return { status:source.status, sourceContract:source.sourceContract, record:null, error:source.error ?? null };
  const passport = kind === 'Passport';
  const activeCall = passport ? 'isPassportValid' : 'isPolicyActive';
  try {
    const [row] = await rpc.call(source.sourceContract,registry,'get'+kind,[address]);
    if (row.agent === ZeroAddress) return { status:'NOT_REGISTERED', sourceContract:source.sourceContract, record:null, error:null };
    if (lower(row.agent) !== address.toLowerCase()) throw new SecurityError('REGISTRY_SUBJECT_MISMATCH');
    const activeResult = await rpc.call(source.sourceContract,registry,activeCall,[address]).catch(()=>[null]);
    const active = activeResult[0];
    const common = { status:active === null ? 'UNAVAILABLE' : active ? 'ACTIVE' : 'INACTIVE', sourceContract:source.sourceContract, error:active === null ? 'REGISTRY_VALIDITY_UNAVAILABLE' : null };
    if (passport) {
      return { ...common, record:{
        address:lower(row.agent), reportHash:row.report.reportHash, ruleVersion:Number(row.report.ruleVersion),
        scanBlock:Number(row.report.scanBlock), validUntil:Number(row.report.validUntil), createdAt:Number(row.createdAt),
        updatedAt:Number(row.updatedAt), issuer:lower(row.issuer), issuerEpoch:row.issuerEpoch.toString(),
        revoked:row.revoked, reportType:row.reportType === 0n ? 'SELF_REPORTED' : 'ATTESTED', valid:active,
        reportContentVerified:false
      } };
    }
    const settings = {
      dailyLimitWei:row.settings.dailyLimitWei.toString(), perTransactionLimitWei:row.settings.perTransactionLimitWei.toString(),
      effectiveAt:Number(row.settings.effectiveAt), requiresHumanConfirmation:row.settings.requiresHumanConfirmation,
      blockUnknownContracts:row.settings.blockUnknownContracts, blockUnlimitedApprovals:row.settings.blockUnlimitedApprovals,
      allowedTargets:Array.from(row.settings.allowedTargets,lower)
    };
    const record = { address:lower(row.agent), version:Number(row.version), updatedAt:Number(row.updatedAt),
      disabled:row.disabled, active, policyHash:row.policyHash, hashVerified:false, settings };
    record.hashVerified = calculatePolicyHash(rpc.chainId,source.sourceContract,record) === record.policyHash;
    if (!record.hashVerified) return { ...common,status:'UNVERIFIED',error:'REGISTRY_POLICY_HASH_MISMATCH',record };
    return { ...common,record };
  } catch (error) {
    return { status:'UNAVAILABLE', sourceContract:source.sourceContract, record:null, error:error.code ?? 'REGISTRY_UNAVAILABLE' };
  }
}

export const readPolicy = (rpc, source, address) => registryRecord(rpc,source,address,'Policy');
export const readPassport = (rpc, source, address) => registryRecord(rpc,source,address,'Passport');

export async function scanIdentity(rpc, source, address) {
  const contract = rpc.local ? source.identityContract : AGENT_ID_CONTRACT.toLowerCase();
  const base = { sourceContract:contract, hasAgentId:null, agentIdBalance:null, agentName:null, status:'UNAVAILABLE' };
  if (!contract) return base;
  try {
    const [balance] = await rpc.call(contract,identity,'balanceOf',[address]);
    base.hasAgentId = balance > 0n;
    base.agentIdBalance = balance.toString();
    base.status = balance > 0n ? 'HOLDER' : 'NOT_HELD';
    if (balance > 0n && !rpc.local) {
      const [handle] = await rpc.call(contract,identity,'handleOf',[address]).catch(()=>[null]);
      if (typeof handle === 'string' && /^[a-z0-9]{1,63}$/.test(handle)) base.agentName=handle+'.ai';
    }
    return base;
  } catch { return base; }
}

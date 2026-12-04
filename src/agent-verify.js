import { Interface, ZeroAddress, getAddress } from 'ethers';
import { rpcTransport } from './chain.js';

import { AGENT_GUARDIAN_VERSION } from './version.js';
export { AGENT_GUARDIAN_VERSION };
export const AGENT_CHAIN_ID = 56;
export const AGENT_ID_CONTRACT = getAddress('0x60b9262456de011f7d15a54cdd8c48baaa8b022f');
export const BSC_MAINNET_RPC = 'https://bsc-dataseed.bnbchain.org';
export const AGENT_ID_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function handleOf(address owner) view returns (string)'
];

const identity = new Interface(AGENT_ID_ABI);

export function agentAddress(value) {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(value)) throw new Error('INVALID_ADDRESS');
  const address = getAddress(value);
  if (address === ZeroAddress) throw new Error('INVALID_ADDRESS');
  return address;
}

export async function verifyAgent(address, {
  rpcUrl = BSC_MAINNET_RPC, fetcher = fetch, now = Date.now
} = {}) {
  const result = {
    version: AGENT_GUARDIAN_VERSION,
    address: null,
    chainId: AGENT_CHAIN_ID,
    hasAgentId: null,
    agentIdBalance: null,
    agentName: null,
    agentNameStatus: 'not_queried',
    verificationStatus: 'unavailable',
    blockNumber: null,
    blockHash: null,
    checkedAt: null,
    sourceContract: AGENT_ID_CONTRACT,
    error: null
  };
  try {
    result.address = agentAddress(address);
  } catch {
    return { ...result, verificationStatus: 'invalid_address', checkedAt: new Date(now()).toISOString(), error: 'INVALID_ADDRESS' };
  }

  try {
    const rpc = rpcTransport(rpcUrl, fetcher, 5);
    const chain = await rpc.request({ method: 'eth_chainId' });
    if (BigInt(chain) !== BigInt(AGENT_CHAIN_ID)) {
      return { ...result, checkedAt: new Date(now()).toISOString(), error: 'RPC_CHAIN_MISMATCH' };
    }
    const block = await rpc.request({ method: 'eth_getBlockByNumber', params: ['latest', false] });
    const blockNumber = Number(BigInt(block.number));
    const blockTime = Number(BigInt(block.timestamp)) * 1000;
    if (!Number.isSafeInteger(blockNumber) || blockNumber < 1 || !/^0x[0-9a-f]{64}$/i.test(block.hash)
      || !Number.isSafeInteger(blockTime) || Math.abs(now() - blockTime) > 120_000) {
      return { ...result, checkedAt: new Date(now()).toISOString(), error: 'RPC_BLOCK_UNAVAILABLE' };
    }
    result.blockNumber = blockNumber;
    result.blockHash = block.hash;

    const code = await rpc.request({ method: 'eth_getCode', params: [AGENT_ID_CONTRACT, block.number] });
    if (!/^0x(?:[0-9a-f]{2})+$/i.test(code)) {
      return { ...result, checkedAt: new Date(now()).toISOString(), error: 'AGENT_ID_CONTRACT_UNAVAILABLE' };
    }
    const data = identity.encodeFunctionData('balanceOf', [result.address]);
    const raw = await rpc.request({
      method: 'eth_call', params: [{ to: AGENT_ID_CONTRACT, data }, block.number]
    });
    if (!/^0x[0-9a-f]{64}$/i.test(raw)) throw new Error('INVALID_BALANCE_RESPONSE');
    const [balance] = identity.decodeFunctionResult('balanceOf', raw);
    const hasAgentId = balance > 0n;
    let agentName = null;
    let agentNameStatus = 'not_applicable';
    if (hasAgentId) {
      agentNameStatus = 'unavailable';
      try {
        const nameData = identity.encodeFunctionData('handleOf', [result.address]);
        const rawName = await rpc.request({
          method: 'eth_call', params: [{ to: AGENT_ID_CONTRACT, data: nameData }, block.number]
        });
        if (typeof rawName === 'string' && rawName.length <= 514) {
          const [handle] = identity.decodeFunctionResult('handleOf', rawName);
          if (/^[a-z0-9]{1,63}$/.test(handle)) {
            agentName = handle + '.ai';
            agentNameStatus = 'resolved';
          }
        }
      } catch {
        // The NFT balance remains authoritative when the optional display name is unavailable.
      }
    }
    return {
      ...result,
      hasAgentId,
      agentName,
      agentNameStatus,
      agentIdBalance: balance.toString(),
      verificationStatus: hasAgentId ? 'verified_holder' : 'no_agent_id',
      checkedAt: new Date(now()).toISOString()
    };
  } catch {
    return { ...result, checkedAt: new Date(now()).toISOString(), error: 'RPC_UNAVAILABLE' };
  }
}

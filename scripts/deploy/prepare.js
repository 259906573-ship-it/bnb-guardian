import { ContractFactory, formatEther, toQuantity } from 'ethers';
import { AGENT_CHAIN_ID, AGENT_GUARDIAN_VERSION, AGENT_ID_CONTRACT, BSC_MAINNET_RPC, agentAddress } from '../../src/agent-verify.js';
import { json, network, rpcTransport } from '../../src/chain.js';
import { readFrozenRegistry } from './frozen-registry.js';

try {
  const [flag, selected, ...extra] = process.argv.slice(2);
  if (flag !== '--chain' || !['56', '97'].includes(selected) ||
      (extra.length && !(selected === '56' && extra.length === 2 && extra[0] === '--artifacts' && extra[1]))) {
    throw new Error('USE_--chain_56_OR_97');
  }

  const chainId = Number(selected);
  const mainnet = chainId === AGENT_CHAIN_ID;
  const owner = agentAddress(process.env.AGENT_GUARDIAN_OWNER);
  const from = agentAddress(process.env.AGENT_GUARDIAN_DEPLOYER);
  const identity = mainnet ? AGENT_ID_CONTRACT : agentAddress(process.env.AGENT_GUARDIAN_TESTNET_ID_REGISTRY);
  const url = mainnet ? (process.env.AGENT_MAINNET_RPC_URL || BSC_MAINNET_RPC) : (process.env.RPC_URL || network.rpcUrl);
  const rpc = rpcTransport(url, fetch, 6);
  if (BigInt(await rpc.request({ method: 'eth_chainId' })) !== BigInt(chainId)) throw new Error('RPC_CHAIN_MISMATCH');

  const code = await rpc.request({ method: 'eth_getCode', params: [identity, 'latest'] });
  if (!/^0x(?:[0-9a-f]{2})+$/i.test(code)) throw new Error('IDENTITY_CONTRACT_HAS_NO_CODE');
  const { abi, bytecode } = extra.length ? await readFrozenRegistry(extra[1]) :
    await (await import('hardhat')).artifacts.readArtifact('AgentGuardianRegistry');
  const { data } = await new ContractFactory(abi, bytecode).getDeployTransaction(identity, owner);
  const tx = { from, data, value: '0x0' };
  const gasEstimate = BigInt(await rpc.request({ method: 'eth_estimateGas', params: [tx] }));
  const gasPriceWei = BigInt(await rpc.request({ method: 'eth_gasPrice' }));
  const gasLimit = (gasEstimate * 120n + 99n) / 100n;
  const checkedAt = Date.now();
  console.log(json({
    version: AGENT_GUARDIAN_VERSION, chainId, identity, owner,
    identityEnvironment: mainnet ? 'official-mainnet' : 'operator-supplied-testnet',
    checkedAt: new Date(checkedAt).toISOString(), expiresAt: new Date(checkedAt + 120_000).toISOString(),
    tx: { ...tx, chainId, gasLimit: toQuantity(gasLimit) },
    gasEstimate, gasPriceWei, estimatedFeeBNB: formatEther(gasEstimate * gasPriceWei),
    gasBudgetBNB: formatEther(gasLimit * gasPriceWei),
    maximumApprovedBudgetBNB: null,
    requiresUserConfirmation: true, broadcast: false
  }));
} catch {
  console.error('Deployment plan unavailable. Check --chain, addresses, identity contract and RPC. No transaction broadcast.');
  process.exitCode = 1;
}

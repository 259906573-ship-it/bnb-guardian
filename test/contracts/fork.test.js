import assert from 'node:assert/strict';
import test from 'node:test';
import { BrowserProvider, Contract, ContractFactory } from 'ethers';
import { artifacts, network } from 'hardhat';
import { AGENT_CHAIN_ID, AGENT_ID_ABI, AGENT_ID_CONTRACT, BSC_MAINNET_RPC } from '../../src/agent-verify.js';
import { rpcTransport } from '../../src/chain.js';

test('BSC mainnet fork uses the official Agent ID ABI and gates local registry writes', async t => {
  const upstream = rpcTransport(process.env.AGENT_FORK_RPC_URL || BSC_MAINNET_RPC, fetch, 1);
  assert.equal(Number(await upstream.request({ method: 'eth_chainId' })), AGENT_CHAIN_ID);
  const connection = await network.connect('bscFork');
  const provider = new BrowserProvider(connection.provider, undefined, { cacheTimeout: -1 });
  t.after(async () => { provider.destroy(); await connection.close(); });
  const signer = await provider.getSigner(0);
  const balanceSource = new Contract(AGENT_ID_CONTRACT, AGENT_ID_ABI, provider);
  assert.notEqual(await provider.getCode(AGENT_ID_CONTRACT), '0x');
  assert.equal(await balanceSource.balanceOf(signer.address), 0n);
  assert.equal(await balanceSource.handleOf(signer.address), '');

  const { abi, bytecode } = await artifacts.readArtifact('AgentGuardianRegistry');
  const registry = await new ContractFactory(abi, bytecode, signer).deploy(AGENT_ID_CONTRACT, signer.address);
  const receipt = await registry.deploymentTransaction().wait();
  assert.equal(await registry.agentId(), AGENT_ID_CONTRACT);
  assert.equal(await registry.hasAgentId(signer.address), false);
  await assert.rejects(registry.registerPolicy.staticCall([0, 0, 0, true, true, true, []]),
    error => error.revert?.name === 'AgentIdRequired' || error.data?.startsWith(registry.interface.getError('AgentIdRequired').selector));
  t.diagnostic('Fork registry deployment gas: ' + receipt.gasUsed);
});

import { readFileSync } from 'node:fs';
import { Interface } from 'ethers';
import { AGENT_CHAIN_ID, AGENT_GUARDIAN_VERSION, agentAddress } from '../../src/agent-verify.js';
import { json } from '../../src/chain.js';

const actions = new Set(['registerPassport', 'updatePassport', 'revokePassport', 'registerPolicy', 'updatePolicy', 'disablePolicy']);

try {
  const [file, ...extra] = process.argv.slice(2);
  if (!file || extra.length) throw new Error('INPUT_FILE_REQUIRED');
  const input = JSON.parse(readFileSync(file, 'utf8'));
  if (input.chainId !== AGENT_CHAIN_ID || !actions.has(input.action) || !Array.isArray(input.args)) {
    throw new Error('INVALID_WALLET_INTENT');
  }
  const abi = JSON.parse(readFileSync(new URL('../../deployments/AgentGuardianRegistry.abi.json', import.meta.url), 'utf8'));
  const data = new Interface(abi).encodeFunctionData(input.action, input.args);
  const from = agentAddress(input.from);
  const to = agentAddress(input.registryAddress);
  const created = Date.now();
  console.log(json({
    version: AGENT_GUARDIAN_VERSION, action: input.action, args: input.args,
    chainId: AGENT_CHAIN_ID, from, to, valueWei: '0', inputData: data,
    createdAt: new Date(created).toISOString(), expiresAt: new Date(created + 120_000).toISOString(),
    requiresUserConfirmation: true, broadcast: false
  }));
} catch {
  console.error('Wallet intent unavailable. Use a valid input JSON and the exported registry ABI.');
  process.exitCode = 1;
}

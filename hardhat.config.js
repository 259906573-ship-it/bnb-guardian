import { fileURLToPath } from 'node:url';
import { defineConfig } from 'hardhat/config';
import { BSC_MAINNET_RPC, AGENT_CHAIN_ID } from './src/agent-verify.js';

const forkUrl = process.env.AGENT_FORK_RPC_URL || BSC_MAINNET_RPC;
const forkBlock = process.env.AGENT_FORK_BLOCK;
if (forkBlock && !/^[1-9]\d*$/.test(forkBlock)) throw new Error('AGENT_FORK_BLOCK must be a positive integer');

export default defineConfig({
  solidity: {
    version: '0.8.34',
    path: fileURLToPath(import.meta.resolve('solc/soljson.js')),
    settings: { evmVersion: 'cancun', optimizer: { enabled: true, runs: 200 } }
  },
  networks: {
    mock: { type: 'edr-simulated', chainId: 31337 },
    bscFork: {
      type: 'edr-simulated', chainId: AGENT_CHAIN_ID,
      forking: { url: forkUrl, ...(forkBlock ? { blockNumber: Number(forkBlock) } : {}) }
    }
  }
});

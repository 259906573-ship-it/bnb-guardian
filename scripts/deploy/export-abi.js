import { writeFileSync } from 'node:fs';
import { artifacts } from 'hardhat';

const { abi } = await artifacts.readArtifact('AgentGuardianRegistry');
writeFileSync(new URL('../../deployments/AgentGuardianRegistry.abi.json', import.meta.url), JSON.stringify(abi, null, 2) + '\n');

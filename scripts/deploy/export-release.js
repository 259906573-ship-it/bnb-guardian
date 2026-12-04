import { createHash } from 'node:crypto';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getBytes,keccak256 } from 'ethers';
import { artifacts } from 'hardhat';
import { AGENT_CHAIN_ID,AGENT_ID_CONTRACT,AGENT_GUARDIAN_VERSION } from '../../src/agent-verify.js';

const target=process.argv[2];
if(!target||process.argv.length!==3)throw new Error('Usage: node scripts/deploy/export-release.js OUTPUT_DIRECTORY');
const artifact=await artifacts.readArtifact('AgentGuardianRegistry');
const url=new URL('../../artifacts/build-info/'+artifact.buildInfoId+'.json',import.meta.url);
const {input,solcLongVersion}=JSON.parse(await readFile(url,'utf8'));
const source=Object.keys(input.sources).find(path=>path.endsWith('/contracts/AgentGuardianRegistry.sol'));
if(!source)throw new Error('Missing Registry source in compiler input');

await mkdir(target,{recursive:true});
const encode=data=>JSON.stringify(data,null,2)+'\n';
const standard=encode(input);
const manifest={
 appVersion:AGENT_GUARDIAN_VERSION,chainId:AGENT_CHAIN_ID,officialAgentId:AGENT_ID_CONTRACT,
 compiler:solcLongVersion,optimizer:input.settings.optimizer,evmVersion:input.settings.evmVersion,
 contract:source+':AgentGuardianRegistry',
 constructor:['identityContract','initialOwner'],administratorConfirmed:false,
 creationBytecodeKeccak256:keccak256(artifact.bytecode),
 runtimeTemplateKeccak256:keccak256(artifact.deployedBytecode),
 runtimeImmutables:artifact.immutableReferences,
 standardInputSha256:createHash('sha256').update(standard).digest('hex'),
 deploymentStatus:'NOT_DEPLOYED'
};
await Promise.all([
 writeFile(join(target,'registry-standard-input.json'),standard),
 writeFile(join(target,'AgentGuardianRegistry.abi.json'),encode(artifact.abi)),
 writeFile(join(target,'registry-creation-bytecode.hex'),artifact.bytecode+'\n'),
 writeFile(join(target,'registry-runtime-template.hex'),artifact.deployedBytecode+'\n'),
 writeFile(join(target,'registry-manifest.json'),encode(manifest))
]);
console.log(encode({...manifest,creationBytecodeSize:getBytes(artifact.bytecode).length}));

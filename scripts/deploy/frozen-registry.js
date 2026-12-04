import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getBytes,hexlify,keccak256 } from 'ethers';
import { AGENT_CHAIN_ID,AGENT_ID_CONTRACT,AGENT_GUARDIAN_VERSION } from '../../src/agent-verify.js';
import trackedAbi from '../../deployments/AgentGuardianRegistry.abi.json' with {type:'json'};

const mainnetRelease={version:'V1.0.4',standardInputSha256:'e2569bfefeaeb902b46bbf5e87ee5f128c6bde84ed945ddc276a234939733354',
 creationBytecodeKeccak256:'0x751d6331d7028c528d90a1a4ba2fc94c6e99a6eb3d173d9fd1c38c29fcd839dd',
 runtimeTemplateKeccak256:'0xcc3eb93ff50971caf46cfdd846a9f9a2a5a9d80ac5023d51cdd3560802c925f7'};

export async function readFrozenRegistry(dir){
 const read=name=>readFile(join(dir,name),'utf8');
 const [standard,metadata,abiJson,creationHex,runtimeHex]=await Promise.all([
  'registry-standard-input.json','registry-manifest.json','AgentGuardianRegistry.abi.json',
  'registry-creation-bytecode.hex','registry-runtime-template.hex'
 ].map(read));
 const manifest=JSON.parse(metadata), abi=JSON.parse(abiJson);
 const bytecode=creationHex.trim(), runtime=runtimeHex.trim();
 const deployedRelease=manifest.appVersion===mainnetRelease.version&&Object.keys(mainnetRelease)
  .filter(key=>key!=='version').every(key=>manifest[key]===mainnetRelease[key]);
 if(manifest.chainId!==AGENT_CHAIN_ID||manifest.officialAgentId!==AGENT_ID_CONTRACT||
    (!deployedRelease&&manifest.appVersion!==AGENT_GUARDIAN_VERSION)||JSON.stringify(abi)!==JSON.stringify(trackedAbi)||
    createHash('sha256').update(standard).digest('hex')!==manifest.standardInputSha256||
    keccak256(bytecode)!==manifest.creationBytecodeKeccak256||keccak256(runtime)!==manifest.runtimeTemplateKeccak256){
   throw new Error('FROZEN_ARTIFACT_MISMATCH');
 }
 return {standard,manifest,abi,bytecode,runtime};
}

export function runtimeMatches(actual,template,immutables){
 const bytes=getBytes(actual), expected=getBytes(template);
 if(bytes.length!==expected.length)return false;
 for(const {start,length} of Object.values(immutables).flat()){
   if(!Number.isSafeInteger(start)||length!==32||start<0||start+length>bytes.length||
      expected.subarray(start,start+length).some(value=>value!==0))return false;
   bytes.fill(0,start,start+length);
 }
 return hexlify(bytes)===template;
}

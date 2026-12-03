import { id } from 'ethers';
import { AGENT_ID_CONTRACT, BSC_MAINNET_RPC, agentAddress } from '../../src/agent-verify.js';
import { rpcTransport } from '../../src/chain.js';
import { scanWallet } from '../../src/security/scan.js';
import { explainScan } from '../../src/security/explanation.js';
import { preparePassportDraft, verifyReportHash } from '../../src/security/report.js';

const [mode,wallet,registryAddress,action,validUntil]=process.argv.slice(2);
if (mode==='local') {
  const { localSecurityFixture }=await import('./local-demo.js');
  const fixture=await localSecurityFixture();
  try { console.log(JSON.stringify(await fixture.run(),null,2)); }
  finally { await fixture.close(); }
} else if(mode==='live') {
  const url=process.env.AGENT_MAINNET_RPC_URL||BSC_MAINNET_RPC;
  let address=wallet;
  if(!address){
    const rpc=rpcTransport(url,fetch,3);
    if(Number(await rpc.request({method:'eth_chainId'}))!==56)throw new Error('RPC_CHAIN_MISMATCH');
    const tip=Number(await rpc.request({method:'eth_blockNumber'}));
    const logs=await rpc.request({method:'eth_getLogs',params:[{address:AGENT_ID_CONTRACT,
      fromBlock:'0x'+(tip-2400).toString(16),toBlock:'0x'+tip.toString(16),
      topics:[[id('Registered(bytes32,address,string)'),id('AdminRegistered(bytes32,address,string)')]]}]});
    const owner=logs.at(-1)?.topics?.[2];
    if(!owner)throw new Error('No recent Agent ID registration data. Supply a public wallet address.');
    address=agentAddress('0x'+owner.slice(-40));
  }
  const report=await scanWallet({address},{...process.env,AGENT_SECURITY_MODE:'mainnet',AGENT_MAINNET_RPC_URL:url});
  if(report.agentIdentity.status!=='HOLDER'||!verifyReportHash(report))throw new Error('Agent ID holder and valid report required');
  console.log(JSON.stringify({ ...report,explanation:await explainScan(report,'zh'),integrityVerified:true,broadcast:false },null,2));
} else if(mode==='verify'&&wallet) {
  const { readFile }=await import('node:fs/promises');
  const report=JSON.parse(await readFile(wallet,'utf8'));
  const integrityVerified=verifyReportHash(report);
  console.log(JSON.stringify({ integrityVerified,reportHash:report.reportHash },null,2));
  if(!integrityVerified)process.exitCode=1;
} else if(mode==='passport'&&wallet&&registryAddress&&action&&validUntil){
  const { readFile }=await import('node:fs/promises');
  const report=JSON.parse(await readFile(wallet,'utf8'));
  console.log(JSON.stringify(preparePassportDraft(report,{registryAddress,action,validUntil:Number(validUntil)}),null,2));
} else {
  console.error('Usage: npm run demo:security -- live [public address] | local | verify <report.json> | passport <report.json> <registry> <registerPassport|updatePassport> <validUntilUnixSeconds>');
  process.exitCode=1;
}

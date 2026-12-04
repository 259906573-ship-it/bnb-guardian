import { ContractFactory,Interface,ZeroAddress,keccak256 } from 'ethers';
import { AGENT_CHAIN_ID,AGENT_ID_CONTRACT,BSC_MAINNET_RPC,agentAddress } from '../../src/agent-verify.js';
import { rpcTransport } from '../../src/chain.js';
import { readFrozenRegistry,runtimeMatches } from './frozen-registry.js';

try{
 const [dir,registryArg,txHash,...extra]=process.argv.slice(2);
 if(extra.length||!dir||!/^0x[0-9a-f]{64}$/i.test(txHash))throw new Error('USAGE_RC_DIR_REGISTRY_DEPLOYMENT_TX');
 const registry=agentAddress(registryArg), owner=agentAddress(process.env.AGENT_GUARDIAN_OWNER);
 const deployer=agentAddress(process.env.AGENT_GUARDIAN_DEPLOYER);
 const {manifest,abi,bytecode,runtime}=await readFrozenRegistry(dir);
 const rpc=rpcTransport(process.env.AGENT_MAINNET_RPC_URL||BSC_MAINNET_RPC,fetch,14);
 const read=(method,...params)=>rpc.request({method,params});
 if(Number(await read('eth_chainId'))!==AGENT_CHAIN_ID)throw new Error('MAINNET_REQUIRED');
 const [receipt,transaction,latest]=await Promise.all([
  read('eth_getTransactionReceipt',txHash),read('eth_getTransactionByHash',txHash),read('eth_blockNumber')
 ]);
 const expected=await new ContractFactory(abi,bytecode).getDeployTransaction(AGENT_ID_CONTRACT,owner);
 if(!receipt||!transaction||Number(receipt.status)!==1||transaction.to!==null||
    agentAddress(receipt.contractAddress)!==registry||agentAddress(receipt.from)!==deployer||
    receipt.transactionHash?.toLowerCase()!==txHash.toLowerCase()||
    transaction.hash?.toLowerCase()!==txHash.toLowerCase()||transaction.blockHash!==receipt.blockHash||
    transaction.input?.toLowerCase()!==expected.data.toLowerCase()||BigInt(transaction.value)!==0n){
   throw new Error('DEPLOYMENT_RECEIPT_MISMATCH');
 }
 const blockNumber=Number(receipt.blockNumber);
 if(Number(latest)-blockNumber<15)throw new Error('WAIT_FOR_CONFIRMATIONS');
 const block=await read('eth_getBlockByNumber',receipt.blockNumber,false);
 if(block?.hash!==receipt.blockHash)throw new Error('DEPLOYMENT_BLOCK_CHANGED');
 const code=await read('eth_getCode',registry,receipt.blockNumber);
 if(!runtimeMatches(code,runtime,manifest.runtimeImmutables))throw new Error('RUNTIME_BYTECODE_MISMATCH');
 const iface=new Interface(abi);
 const call=async name=>iface.decodeFunctionResult(name,await read('eth_call',
  {to:registry,data:iface.encodeFunctionData(name)},receipt.blockNumber));
 const [[id],[actualOwner],[pendingOwner],domain]=await Promise.all([
  call('agentId'),call('owner'),call('pendingOwner'),call('eip712Domain')
 ]);
 if(id!==AGENT_ID_CONTRACT||actualOwner!==owner||pendingOwner!==ZeroAddress||
    domain.name!=='Agent Guardian Registry'||domain.version!=='1'||Number(domain.chainId)!==AGENT_CHAIN_ID||
    domain.verifyingContract!==registry)throw new Error('DEPLOYMENT_CONFIGURATION_MISMATCH');
 console.log(JSON.stringify({chainId:AGENT_CHAIN_ID,registry,owner,deployer,officialAgentId:id,
  transactionHash:txHash,blockNumber,blockHash:block.hash,runtimeBytecodeKeccak256:keccak256(code),
  status:'VERIFIED_DEPLOYMENT',broadcast:false},null,2));
}catch(error){
 console.error('Deployment verification failed: '+String(error.message).split('\n')[0]);
 process.exitCode=1;
}

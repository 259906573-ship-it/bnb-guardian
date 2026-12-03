import { agentAddress, AGENT_ID_CONTRACT } from './agent-verify.js';
import { createSnapshot } from './security/rpc.js';

export const NAME_PATTERN=/^[a-z0-9]{1,63}\.ai$/;
const ABI=['function ownerOfHandle(string) view returns (address)','function balanceOf(address) view returns (uint256)'];
const ZERO='0x0000000000000000000000000000000000000000';

export async function lookupNamedIdentity(input,env,options) {
  const {name,address}=input;
  const row={agentName:name,chainId:56,address:null,sourceContract:AGENT_ID_CONTRACT,verificationStatus:'unavailable',
    hasAgentId:null,blockNumber:null,blockHash:null,checkedAt:new Date((options?.now??Date.now)()).toISOString()};
  try{
    const rpc=await createSnapshot({...env,AGENT_SECURITY_MODE:'mainnet'},options);
    const [found]=await rpc.call(AGENT_ID_CONTRACT,ABI,'ownerOfHandle',[name.slice(0,-3)]);
    const owner=found.toLowerCase();
    row.blockNumber=rpc.blockNumber;
    row.blockHash=rpc.blockHash;
    if(owner===ZERO)Object.assign(row,{verificationStatus:'not_registered',hasAgentId:false});
    else if(!address)row.verificationStatus='name_registered';
    else if(agentAddress(address).toLowerCase()!==owner)row.verificationStatus='name_mismatch';
    else{
      const [balance]=await rpc.call(AGENT_ID_CONTRACT,ABI,'balanceOf',[address]);
      if(balance>0n)Object.assign(row,{address:agentAddress(address),verificationStatus:'verified_holder',hasAgentId:true});
      else row.verificationStatus='name_mismatch';
    }
    await rpc.confirmBlock();
    return row;
  }catch{
    return {...row,verificationStatus:'unavailable',hasAgentId:null,address:null,error:'RPC_UNAVAILABLE'};
  }
}

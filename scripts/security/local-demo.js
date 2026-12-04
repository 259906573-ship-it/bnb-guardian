import { BrowserProvider, ContractFactory, MaxUint256, ZeroAddress } from 'ethers';
import { artifacts, network } from 'hardhat';
import { localStore } from '../../src/local-store.js';
import { createWorker } from '../../src/worker.js';
import { TOKEN_ABI } from '../../src/security/catalog.js';
import { preparePassportDraft, verifyReportHash } from '../../src/security/report.js';

const BASE='http://127.0.0.1:18819';

export async function localSecurityFixture() {
  const connection=await network.connect('mock');
  const provider=new BrowserProvider(connection.provider,undefined,{cacheTimeout:-1});
  const db=localStore(':memory:');
  async function close() { db.close(); provider.destroy(); await connection.close(); }
  try {
    const [owner,user,other]=await Promise.all([0,1,2].map(i=>provider.getSigner(i)));
    async function deploy(name,...args) {
      const artifact=await artifacts.readArtifact(name);
      const contract=await new ContractFactory(artifact.abi,artifact.bytecode,owner).deploy(...args);
      await contract.waitForDeployment();
      return contract;
    }
    const id=await deploy('MockAgentId');
    const token=await deploy('MockScanToken',user.address);
    const registry=await deploy('AgentGuardianRegistry',id.target,owner.address);
    await (await id.setHolder(user.address,true)).wait();
    await (await token.connect(user).approve(id.target,50n)).wait();
    const env={ MONITOR_DB:db,PUBLIC_BASE_URL:BASE,AGENT_SECURITY_MODE:'local',AGENT_SECURITY_LOCAL_RPC_URL:BASE,
      AGENT_GUARDIAN_REGISTRY_ADDRESS:registry.target,AGENT_LOCAL_TOKEN:token.target,AGENT_LOCAL_SPENDER:id.target };
    async function fetcher(url,options) {
      if(new URL(url).origin!==BASE)throw new Error('Non-local RPC denied by demo bridge');
      const request=JSON.parse(options.body);
      const shell={jsonrpc:'2.0',id:request.id};
      try { return Response.json({ ...shell,result:await connection.provider.request({method:request.method,params:request.params}) }); }
      catch(error) { return Response.json({ ...shell,error:{code:/revert/i.test(error.message)?3:-32000,message:error.message} }); }
    }
    const worker=createWorker({allowLocalSecurity:true,securityFetcher:fetcher});
    async function call(path,body) {
      const response=await worker.fetch(new Request(BASE+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{}),env);
      return { status:response.status,data:await response.json() };
    }
    function approval(amount) {
      return { walletAddress:user.address,chainId:31337,to:token.target,valueWei:'0',
        data:TOKEN_ABI.encodeFunctionData('approve',[id.target,amount]) };
    }
    const native={ walletAddress:user.address,chainId:31337,to:other.address,data:'0x',valueWei:'1' };
    const connectPolicy=async settings=>{
      const defaults=[1000n,500n,0,true,true,true,[token.target,id.target].map(a=>a.toLowerCase()).sort()];
      if(!settings)settings=defaults;
      const existing=await registry.getPolicy(user.address);
      const tx=existing.version===0n ? await registry.connect(user).registerPolicy(settings) : await registry.connect(user).updatePolicy(settings);
      return tx.wait();
    };
    async function run() {
      const {status,data:report}=await call('/v1/agent/scan?address='+user.address);
      if(status!==200||!verifyReportHash(report))throw new Error('LOCAL_SCAN_REPORT_FAILED');
      const draft=preparePassportDraft(report,{registryAddress:registry.target,action:'registerPassport',validUntil:Math.floor(Date.now()/1000)+300});
      const decoded=registry.interface.parseTransaction({data:draft.data});
      const passport=await registry.connect(user).registerPassport(decoded.args[0].toArray(),[ZeroAddress,0,0,0,'0x']);
      await passport.wait();
      await connectPolicy();
      const passportRead=await call('/v1/agent/passport?address='+user.address+'&reportHash='+report.reportHash);
      const policyRead=await call('/v1/agent/policy?address='+user.address);
      const deny=await call('/v1/agent/precheck',approval(MaxUint256));
      const allow=await call('/v1/agent/precheck',approval(25n));
      const unknown=await call('/v1/agent/precheck',native);
      const mcp=await call('/mcp',{jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'agent_transaction_precheck',arguments:approval(MaxUint256)}});
      const mcpDecision=mcp.data.result?.structuredContent?.decision;
      if(passportRead.data.expectedReportHashMatches!==true||policyRead.data.record?.hashVerified!==true
        ||deny.data.decision!=='DENY'||allow.data.decision!=='ALLOW'||unknown.data.decision!=='UNKNOWN'||mcpDecision!=='DENY') {
        throw new Error('LOCAL_SECURITY_INTEGRATION_FAILED '+JSON.stringify({passportRead,policyRead,deny,allow,unknown,mcp}));
      }
      return { environment:'LOCAL_MOCK',chainId:31337,report,passport:passportRead.data,policy:policyRead.data,
        deny:deny.data,allow:allow.data,unknown:unknown.data,mcp:mcp.data,hypotheticalApprovalsBroadcast:false,
        localPassportAndPolicyWritten:true };
    }
    return { close, call, run, user, other, id, token,registry, approval,native,connectPolicy,fetcher,env };
  } catch(error) { await close(); throw error; }
}

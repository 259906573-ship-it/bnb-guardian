import { createServer } from 'node:http';
import { writeFile } from 'node:fs/promises';
import { MaxUint256 } from 'ethers';
import { AGENT_GUARDIAN_VERSION } from '../../src/agent-verify.js';
import { localSecurityFixture } from '../security/local-demo.js';
import { readSiteAsset } from '../../src/site-node.js';

const fixture=await localSecurityFixture();
const seed=await fixture.run();
const cases={
 finite:fixture.approval(25n),unlimited:fixture.approval(MaxUint256),
 unknown:{...fixture.native,to:fixture.registry.target,data:'0x12345678',valueWei:'0'},
 daily:fixture.native
};
const unknown=(await fixture.call('/v1/agent/precheck',cases.unknown)).data;
const results={finite:seed.allow,unlimited:seed.deny,unknown,daily:seed.unknown};
if(unknown.decision!=='DENY')throw new Error('Precheck fixture verification failed');
const archive={environment:'LOCAL_MOCK',capturedAt:new Date().toISOString(),cases:Object.fromEntries(
 Object.entries(cases).map(([key,input])=>[key,{input,result:results[key]}])
)};
if(process.argv[2]==='--record'){
 await writeFile(new URL('../../docs/examples/phase04-local-prechecks.json',import.meta.url),JSON.stringify(archive,null,2)+'\n');
 await fixture.close();
}else{
 const port=Number(process.env.DEMO_PORT??8815), base='http://127.0.0.1:'+port;
 // Start the interactive local demo with a fresh budget after setup and seed proof checks.
 fixture.env.MONITOR_DB.prepare('DELETE FROM request_limits').run();
 const config={
  version:AGENT_GUARDIAN_VERSION,environment:'LOCAL_MOCK',chainId:31337,registryAddress:fixture.registry.target,
  tokens:[{address:fixture.token.target,symbol:'MOCK',decimals:18}],
  demo:{walletAddress:fixture.user.address,cases}
 };
 function json(res,status,payload){
  res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});
  res.end(JSON.stringify(payload));
 }
 const server=createServer(async(req,res)=>{
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)||!req.url?.startsWith('/')||req.url.startsWith('//')){
   json(res,403,{error:'HOST_DENIED'});return;
  }
  if(req.method==='POST'&&req.headers.origin&&req.headers.origin!==base&&req.headers.origin!=='http://localhost:'+port){
   json(res,403,{error:'ORIGIN_DENIED'});return;
  }
  try{
   const reqURL=new URL(base+req.url);
   const asset=await readSiteAsset(new Request(reqURL,{method:req.method,headers:req.headers}));
   if(asset){res.writeHead(asset.status,Object.fromEntries(asset.headers));res.end(Buffer.from(await asset.arrayBuffer()));return;}
   if(req.method==='GET'&&reqURL.pathname==='/v1/ui/config'){json(res,200,config);return;}
   if(req.method==='GET'&&reqURL.pathname==='/v1/ui/demo-report'){json(res,200,seed.report);return;}
   if(req.method==='GET'&&!reqURL.pathname.startsWith('/v1/agent/')&&!['/v1/ui/identity','/healthz'].includes(reqURL.pathname)){
    json(res,404,{error:'NOT_FOUND'});return;
   }
   if(!['GET','POST'].includes(req.method)||(req.method==='POST'&&!['/mcp','/v1/agent/precheck'].includes(reqURL.pathname))){
    json(res,405,{error:'METHOD_NOT_ALLOWED'});return;
   }
   if(reqURL.pathname==='/healthz'){json(res,200,{environment:'LOCAL_MOCK',chainId:31337,ready:true});return;}
   const chunks=[];let size=0;
   for await(const chunk of req){
    size+=chunk.length;
    if(size>8192){json(res,413,{error:'BODY_TOO_LARGE'});return;}
    chunks.push(chunk);
   }
   let input;
   if(req.method==='POST'){
    try{input=JSON.parse(Buffer.concat(chunks).toString());}catch{json(res,400,{error:'INVALID_JSON'});return;}
    if(!input||typeof input!=='object'||Array.isArray(input)){json(res,400,{error:'INVALID_JSON'});return;}
   }
   const result=await fixture.call(reqURL.pathname+reqURL.search,input);
   json(res,result.status,result.data);
  }catch{json(res,503,{error:'REQUEST_UNAVAILABLE'});}
 });
 server.listen(port,'127.0.0.1',()=>console.log('Agent Guardian '+AGENT_GUARDIAN_VERSION+' LOCAL DEMO · Chain 31337 at '+base));
 process.on('SIGTERM',()=>server.close(()=>fixture.close()));
 process.on('SIGINT',()=>server.close(()=>fixture.close()));
}

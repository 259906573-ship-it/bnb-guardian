import assert from 'node:assert/strict';

const [web='http://127.0.0.1:8816',cron='http://127.0.0.1:8817']=process.argv.slice(2);
for(const input of [web,cron]){
 const url=new URL(input);
 assert.equal(url.protocol,'http:');
 assert.equal(url.hostname,'127.0.0.1');
 assert.equal(url.origin,input);
}
const call=(base,path,options={})=>fetch(base+path,{signal:AbortSignal.timeout(20000),redirect:'manual',...options});
for(const path of ['/','/verify','/dashboard','/scan','/passport','/policy','/precheck','/developers','/activate','/quick-start']){
 const r=await call(web,path,{headers:{Accept:'text/html'}});
 assert.equal(r.status,200,path);
 assert.equal(r.headers.get('content-type'),'text/html; charset=utf-8',path);
 assert.match(r.headers.get('content-security-policy')??'',/frame-ancestors 'none'/);
 assert.match(await r.text(),/Agent Guardian/);
}
const icon=await call(web,'/media/icon-192.png');
assert.equal(icon.status,200);
assert.equal(icon.headers.get('content-type'),'image/png');
const manifest=await(await call(web,'/manifest.webmanifest')).json();
assert.equal(manifest.display,'standalone');
const cfg=await(await call(web,'/v1/ui/config')).json();
assert.equal(cfg.chainId,56);
const tick=await call(cron,'/cdn-cgi/local/scheduled?format=json');
assert.equal(tick.status,200);
assert.equal((await tick.json()).outcome,'ok');
const health=await call(web,'/healthz');
assert.equal(health.status,200);
const old=await health.json();
assert.equal(old.version,'V0.0.3'); assert.equal(old.chainId,97); assert.equal(old.monitorFresh,true);
const mcp=await call(web,'/mcp',{method:'POST',headers:{'content-type':'application/json'},
 body:JSON.stringify({jsonrpc:'2.0',method:'tools/list',id:1})});
assert.equal(mcp.status,200);
assert.equal((await mcp.json()).result.tools.some(row=>row.name==='venus_position'),true);
console.log(JSON.stringify({cloudflare:'LOCAL_WORKERD',spaRoutes:10,legacy:old.version,legacyChain:old.chainId,agentChain:cfg.chainId,
 icon:true,manifest:true,mcp:true,cron:true},null,2));

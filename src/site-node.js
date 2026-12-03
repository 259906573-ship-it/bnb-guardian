import { readFile } from 'node:fs/promises';
import { siteAssetPath,siteHeaders } from './site-routing.js';

export async function readSiteAsset(request, root=new URL('../dist-web/',import.meta.url)) {
  const path=siteAssetPath(request);
  if(!path)return null;
  try{
    const file=await readFile(new URL(path.slice(1),root));
    return new Response(request.method==='HEAD'?null:file,{headers:siteHeaders(path)});
  }catch{
    return path==='/index.html'?null:new Response('Asset not found',{status:404,headers:siteHeaders(path)});
  }
}

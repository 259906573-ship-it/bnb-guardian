const pages=new Set(['/','/verify','/dashboard','/scan','/passport','/policy','/precheck','/developers','/activate','/quick-start','/stats']);
const discoveryFiles=new Set(['/llms.txt','/agent.json','/SKILL.md']);
const fileType={ '.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8',
  '.mjs':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8' };

export const siteSecurity={
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy':'same-origin'
};

export function siteAssetPath(request) {
  if(!['GET','HEAD'].includes(request.method))return null;
  const path=new URL(request.url).pathname;
  if(path==='/agents'||path==='/agents/'||path==='/agents.html')return '/agents.html';
  if(discoveryFiles.has(path))return path;
  if((pages.has(path)||pages.has(path.replace(/\/$/,''))) && (path!=='/'||(request.headers.get('accept')??'').includes('text/html')))return '/index.html';
  if(path==='/index.html'||path==='/manifest.webmanifest'||path==='/sw.js'||path==='/offline.html')return path;
  if(path==='/favicon.ico')return '/media/icon-32.png';
  if(/^\/(assets|media|guide)\/[a-zA-Z0-9_.-]+$/.test(path)&&!path.includes('..'))return path;
  return null;
}

export function siteHeaders(path) {
  const ext=path.slice(path.lastIndexOf('.'));
  return { ...siteSecurity,'Cache-Control':path.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache',
    'Content-Type':fileType[ext]??'application/octet-stream' };
}

export async function servePagesSite(request,assets,path) {
  const url=new URL(request.url);
  url.pathname=path;
  url.search='';
  const fetchAsset=()=>assets.fetch(new Request(url,{method:request.method,redirect:'manual'}));
  let res=await fetchAsset();
  // Pages can redirect its physical index to '/'. Fetch it internally for nested routes.
  if((path==='/index.html'||path==='/agents.html')&&[301,302,307,308].includes(res.status)){
    url.pathname=path==='/index.html'?'/':'/agents';
    res=await fetchAsset();
  }
  const headers=new Headers(res.headers);
  for(const [key,value] of Object.entries(siteHeaders(path)))headers.set(key,value);
  return new Response(res.body,{status:res.status,headers});
}

/* Mallqui Gym: cache exclusivamente de recursos publicos del frontend.
 * Ninguna respuesta /api ni /uploads se guarda: los datos privados y
 * operaciones de Laravel/MySQL requieren una conexion real. */
const VERSION='mallqui-estaticos-2026-12-03-v1';
const BASE_FILES=[
  '/','/index.html','/assets/mallqui-logo.svg',
  '/assets/mallqui/mallqui-foto-real-cardio-4k.webp',
  '/assets/mallqui/mallqui-hero-interior-4k.webp',
  '/assets/mallqui/mallqui-referencia-foto-personas-4k.webp',
  '/assets/mallqui/mallqui-referencia-gym-equipos-4k.webp'
];
const STATIC_FILE=/\.(?:js|mjs|css|ts|png|jpg|jpeg|webp|svg|ico|woff2?|webmanifest)$/i;
function allowed(url){
  return url.origin===self.location.origin
    && !/^\/(?:api|uploads)(?:\/|$)/.test(url.pathname)
    && (STATIC_FILE.test(url.pathname) || url.pathname==='/' || url.pathname==='/index.html');
}
async function save(cache, url){
  try{
    const parsed=new URL(url,self.location.origin);
    if(!allowed(parsed))return;
    const res=await fetch(parsed.href,{cache:'reload'});
    if(res.ok && res.type!=='opaque') await cache.put(parsed.href,res.clone());
  }catch(_error){/* Recurso no disponible: no bloquear la instalacion. */}
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(VERSION);
    await Promise.all(BASE_FILES.map(url=>save(cache,url)));
    const home=await cache.match('/index.html');
    if(home){
      const html=await home.text();
      const assets=[...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|mjs|css)(?:\?[^"']*)?)["']/g)].map(x=>x[1]);
      await Promise.all(assets.map(url=>save(cache,url)));
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith('mallqui-estaticos-') && key!==VERSION)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  if(event.data?.type!=='MALLQUI_CACHE_URLS'||!Array.isArray(event.data.urls))return;
  event.waitUntil((async()=>{
    const cache=await caches.open(VERSION);
    const urls=event.data.urls.slice(0,250).filter(u=>{
      try{return allowed(new URL(u,self.location.origin));}catch{return false;}
    });
    await Promise.all(urls.map(u=>save(cache,u)));
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin||/^\/(?:api|uploads)(?:\/|$)/.test(url.pathname))return;
  if(req.mode==='navigate'){
    event.respondWith((async()=>{
      const cache=await caches.open(VERSION);
      try{
        const res=await fetch(req);
        if(res.ok && res.type==='basic')await cache.put('/index.html',res.clone());
        return res;
      }catch{
        return (await cache.match('/index.html')) || Response.error();
      }
    })());
    return;
  }
  if(!STATIC_FILE.test(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(VERSION);
    try{
      const res=await fetch(req);
      if(res.ok && res.type==='basic')await cache.put(req,res.clone());
      return res;
    }catch{
      return (await cache.match(req)) || Response.error();
    }
  })());
});

/* Mallqui Gym - archivos públicos para consulta sin Internet externo.
 * Precarga las fotos oficiales que sí existen en public/assets.
 * NO guarda /api, perfiles, pagos, credenciales ni respuestas privadas.
 * Para acceder sin red se debe abrir una vez la aplicación con servidor activo.
 */
const VERSION = 'mallqui-estaticos-2026-12-10-ligero-v5';
// No descargar el catálogo completo de fotos 4K al abrir la primera página.
// Las imágenes que el cliente visita se guardan individualmente por fetch.
const BASE_FILES = [
  '/',
  '/index.html',
  '/assets/mallqui-logo.png',
  '/assets/mallqui-logo.svg'
];
const STATIC_FILE = /\.(?:js|mjs|css|png|jpe?g|webp|svg|ico|woff2?|webmanifest)$/i;
const IMAGE_FILE = /\.(?:png|jpe?g|webp|svg|gif)$/i;
// Cuando falta una foto, la ruta de Angular puede devolver index.html con estado 200.
const isImage = (response) => /^image\//i.test(response.headers.get('content-type') || '');
const PRIVATE_PATH = /^\/(?:api|uploads|storage|sanctum|auth)(?:\/|$)/i;
const CACHE_NAME_PREFIX = 'mallqui-estaticos-';
/* Imágenes públicas que ya utiliza Mallqui Gym.
 * La copia se guarda en el navegador tras abrir el proyecto con Internet.
 * Únicamente Unsplash: nunca se almacenan fotografías privadas de socios.
 */
const REMOTE_PHOTOS = [
  "https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=1000&q=88",
  "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1000&q=88",
  "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=1000&q=88",
  "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=1500&q=90",
  "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1500&q=88",
  "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=1800&q=92",
  "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1800&q=90",
  "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=2200&q=92",
  "https://images.unsplash.com/photo-1728486145245-d4cb0c9c3470?auto=format&fit=crop&w=2400&q=90"
];
const PHOTO_FALLBACK = '/assets/mallqui/mallqui-hero-interior-4k.webp';
const isAllowedRemotePhoto = (url) =>
  url.protocol === 'https:' &&
  url.hostname === 'images.unsplash.com' &&
  /^\/photo-[a-zA-Z0-9-]+$/.test(url.pathname);

const cacheableUrl = (value) => {
  try {
    const u = new URL(value, self.location.origin);
    return u.origin === self.location.origin &&
      !PRIVATE_PATH.test(u.pathname) &&
      (STATIC_FILE.test(u.pathname) || u.pathname === '/' || u.pathname === '/index.html');
  } catch {
    return false;
  }
};
async function cacheFile(cache, value) {
  if (!cacheableUrl(value)) return false;
  const url = new URL(value,self.location.origin);
  try {
    const res = await fetch(url.href, {cache:'reload', credentials:'same-origin'});
    if (!res.ok || res.type === 'opaque' || (IMAGE_FILE.test(url.pathname) && !isImage(res))) return false;
    await cache.put(url.href, res.clone());
    return true;
  } catch { return false; }
}
async function cacheBatch(cache, urls) {
  const list=[...new Set(urls)].filter(cacheableUrl);
  // Limitar peticiones paralelas para evitar saturar el servidor o el móvil.
  for(let start=0;start<list.length;start+=6) {
    await Promise.all(list.slice(start,start+6).map(u=>cacheFile(cache,u)));
  }
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(VERSION);
    // La portada y los archivos visuales se guardan ANTES de activar la versión.
    await cacheBatch(cache, BASE_FILES);
    // Las fotografías externas se cachean solamente cuando se muestran.
    const index=await cache.match('/index.html');
    if(index) {
      const html=await index.text();
      const assets=[...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|mjs|css)(?:\?[^"']*)?)["']/g)].map(m=>m[1]);
      await cacheBatch(cache,assets);
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const name of await caches.keys()) {
      if (name.startsWith(CACHE_NAME_PREFIX) && name!==VERSION)
        await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  if (event.data?.type!=='MALLQUI_CACHE_URLS' || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async()=>{
    const cache=await caches.open(VERSION);
    await cacheBatch(cache,event.data.urls.slice(0,400));
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET') return;
  const url=new URL(request.url);
  if(isAllowedRemotePhoto(url) && request.destination === 'image') {
    event.respondWith((async()=>{
      const cache=await caches.open(VERSION);
      const cached=await cache.match(request);
      if(cached) return cached;
      try {
        const response=await fetch(request);
        if(response.ok || response.type==='opaque')
          await cache.put(request,response.clone()).catch(()=>{});
        return response;
      } catch {
        // La pantalla conserva una fotografía real local, nunca un recuadro roto.
        return (await cache.match(PHOTO_FALLBACK)) || Response.error();
      }
    })());
    return;
  }
  if(url.origin!==self.location.origin || PRIVATE_PATH.test(url.pathname)) return;
  if(request.mode==='navigate') {
    event.respondWith((async()=>{
      const cache=await caches.open(VERSION);
      try {
        const res=await fetch(request);
        if(res.ok && res.type==='basic') await cache.put('/index.html',res.clone());
        return res;
      } catch {
        return (await cache.match('/index.html')) ||
          new Response('La interfaz aún no se ha guardado en este dispositivo.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }
  if(!STATIC_FILE.test(url.pathname)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(VERSION);
    // Imágenes: priorizar lo guardado para no depender de una descarga en cada visita.
    if(IMAGE_FILE.test(url.pathname)){
      const saved=await cache.match(request);
      if(saved && isImage(saved)) return saved;
      if(saved) await cache.delete(request);
      try {
        const res=await fetch(request);
        if(res.ok && res.type==='basic' && isImage(res)) await cache.put(request,res.clone());
        return res;
      } catch { return Response.error(); }
    }
    // Código y estilos: intentar la versión más reciente, volver a la copia sin red.
    try {
      const res=await fetch(request);
      if(res.ok && res.type==='basic') await cache.put(request,res.clone());
      return res;
    } catch {
      return (await cache.match(request)) || Response.error();
    }
  })());
});

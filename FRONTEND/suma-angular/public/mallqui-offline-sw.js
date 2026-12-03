/* Mallqui Gym - archivos públicos para consulta sin Internet externo.
 * Precarga las fotos oficiales que sí existen en public/assets.
 * NO guarda /api, perfiles, pagos, credenciales ni respuestas privadas.
 * Para acceder sin red se debe abrir una vez la aplicación con servidor activo.
 */
const VERSION = 'mallqui-estaticos-2026-12-03-v2';
const BASE_FILES = ['/', '/index.html',  "/assets/exercises/deadbug_human.webp",
  "/assets/mallqui-logo.png",
  "/assets/mallqui-logo.svg",
  "/assets/mallqui/fotos-reales/foto-01.jpg",
  "/assets/mallqui/fotos-reales/foto-02.jpg",
  "/assets/mallqui/fotos-reales/foto-03.jpg",
  "/assets/mallqui/fotos-reales/foto-04.jpg",
  "/assets/mallqui/fotos-reales/foto-05.jpg",
  "/assets/mallqui/fotos-reales/foto-06.jpg",
  "/assets/mallqui/fotos-reales/foto-07.jpg",
  "/assets/mallqui/fotos-reales/foto-08.jpg",
  "/assets/mallqui/fotos-reales/foto-09.jpg",
  "/assets/mallqui/fotos-reales/foto-10.jpg",
  "/assets/mallqui/fotos-reales/foto-11.jpg",
  "/assets/mallqui/fotos-reales/foto-12.jpg",
  "/assets/mallqui/fotos-reales/foto-13.jpg",
  "/assets/mallqui/fotos-reales/foto-14.jpg",
  "/assets/mallqui/fotos-reales/foto-15.jpg",
  "/assets/mallqui/fotos-reales/foto-16.jpg",
  "/assets/mallqui/fotos-reales/foto-17.jpg",
  "/assets/mallqui/fotos-reales/foto-18.jpg",
  "/assets/mallqui/fotos-reales/foto-19.jpg",
  "/assets/mallqui/fotos-reales/foto-20.jpg",
  "/assets/mallqui/fotos-reales/foto-21.jpg",
  "/assets/mallqui/fotos-reales/foto-22.jpg",
  "/assets/mallqui/fotos-reales/foto-23.jpg",
  "/assets/mallqui/fotos-reales/foto-24.jpg",
  "/assets/mallqui/fotos-reales/foto-25.jpg",
  "/assets/mallqui/fotos-reales/foto-26.jpg",
  "/assets/mallqui/fotos-reales/foto-27.jpg",
  "/assets/mallqui/fotos-reales/foto-28.jpg",
  "/assets/mallqui/fotos-reales/foto-29.jpg",
  "/assets/mallqui/fotos-reales/foto-30.jpg",
  "/assets/mallqui/fotos-reales/foto-31.jpg",
  "/assets/mallqui/fotos-reales/foto-32.jpg",
  "/assets/mallqui/fotos-reales/foto-33.jpg",
  "/assets/mallqui/fotos-reales/foto-34.jpg",
  "/assets/mallqui/mallqui-beginner-ai-4k.webp",
  "/assets/mallqui/mallqui-cover.webp",
  "/assets/mallqui/mallqui-fondo-referencia-exacto.webp",
  "/assets/mallqui/mallqui-foto-real-cardio-4k.webp",
  "/assets/mallqui/mallqui-foto-real-panorama-4k.webp",
  "/assets/mallqui/mallqui-gallery-1.webp",
  "/assets/mallqui/mallqui-gallery-2.webp",
  "/assets/mallqui/mallqui-gallery-3.webp",
  "/assets/mallqui/mallqui-gallery-4.webp",
  "/assets/mallqui/mallqui-gym-ai.png",
  "/assets/mallqui/mallqui-gym-exterior-4k.webp",
  "/assets/mallqui/mallqui-gym-exterior-natural.webp",
  "/assets/mallqui/mallqui-hero-4k.webp",
  "/assets/mallqui/mallqui-hero-interior-4k.webp",
  "/assets/mallqui/mallqui-hero.jpg",
  "/assets/mallqui/mallqui-pro-ai-4k.webp",
  "/assets/mallqui/mallqui-referencia-foto-personas-4k.webp",
  "/assets/mallqui/mallqui-referencia-gym-equipos-4k.webp",
  "/assets/mallqui/mallqui-trainer-4k.svg",
  "/assets/mallqui/mallqui-trainer-4k.webp",
  "/assets/mallqui/mallqui-trainer-ai-4k.webp",
  "/assets/mallqui/mallqui-trainer-real.webp",
  "/assets/mallqui/mallqui-trainer.webp",
  "/assets/mallqui/producto-sin-imagen.svg",
  "/assets/showcase/class-showcase.svg",
  "/assets/showcase/coach-showcase.svg",
  "/assets/showcase/hero-showcase.svg",
];
const STATIC_FILE = /\.(?:js|mjs|css|png|jpe?g|webp|svg|ico|woff2?|webmanifest)$/i;
const IMAGE_FILE = /\.(?:png|jpe?g|webp|svg|gif)$/i;
const PRIVATE_PATH = /^\/(?:api|uploads|storage|sanctum|auth)(?:\/|$)/i;
const CACHE_NAME_PREFIX = 'mallqui-estaticos-';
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
    if (!res.ok || res.type === 'opaque') return false;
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
      if(saved) return saved;
      try {
        const res=await fetch(request);
        if(res.ok && res.type==='basic') await cache.put(request,res.clone());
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
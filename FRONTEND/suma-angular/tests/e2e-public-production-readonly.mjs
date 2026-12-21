/**
 * Mallqui Gym - prueba de solo lectura de la web pública.
 * NO crea socios, NO autentica cuentas y NO escribe en producción.
 * El navegador permite service workers para detectar bloqueos reales de la PWA.
 */
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

if (process.env.CI !== 'true') throw new Error('Solo CI.');
const base='https://api-persona-rouge.vercel.app';
const navegador=await chromium.launch({headless:true});
const errores=[];
const resultados=[];
try {
  const contexto=await navegador.newContext({
    viewport:{width:390,height:844},
    locale:'es-PE',
    serviceWorkers:'allow'
  });
  const pagina=await contexto.newPage();
  const red=[];
  const consola=[];
  pagina.on('console',msg=>{
    if(msg.type()==='error' || msg.type()==='warning')consola.push(msg.type()+': '+msg.text());
  });
  pagina.on('requestfailed',r=>red.push('FAILED '+r.url()+': '+r.failure()?.errorText));
  pagina.on('pageerror',e=>errores.push('JS: '+e.message));
  pagina.on('response',r=>{
    if (/\\.(?:js|mjs|css)(?:\\?|$)/i.test(new URL(r.url()).pathname)) {
      red.push(r.status()+' '+r.url()+' CT:'+(r.headers()['content-type']||''));
    }
    if (r.status()>=400 && /\.(?:js|mjs|css)(?:\?|$)/i.test(new URL(r.url()).pathname))
      errores.push('Recurso '+r.status()+': '+r.url());
  });

  const rutas=[
    {url:'/',selector:'app-root h1',nombre:'Inicio'},
    {url:'/login',selector:'.mq-login-submit',nombre:'Login'},
    {url:'/registro',selector:'.register-card input[name="nuevoNombreGym"]',nombre:'Registro'},
    {url:'/clases-gym',selector:'.classes-page h1',nombre:'Clases'},
    {url:'/planes',selector:'.planes-page h1',nombre:'Membresías'},
    {url:'/usuario?modulo=rutinas',selector:'.mq-login-submit',nombre:'Usuario protegido'}
  ];

  // Primer ciclo + repetir: reproduce el problema visto después de visitar
  // Inicio, iniciar el service worker y volver a navegar entre rutas.
  for (let vuelta=1;vuelta<=2;vuelta++){
    for (const ruta of rutas){
      const inicio=Date.now();
      const r=await pagina.goto(base+ruta.url,{waitUntil:'domcontentloaded',timeout:45000});
      assert.equal(r?.status(),200,'HTML inesperado en '+ruta.nombre);
      try {
        await pagina.locator(ruta.selector).first().waitFor({state:'visible',timeout:25000});
        await pagina.waitForFunction(()=>!document.querySelector('app-root .mallqui-preboot'),null,{timeout:5000});
      } catch(err) {
        const diagnose=await pagina.evaluate(()=>({
          scripts:Array.from(document.scripts).map(x=>({src:x.src,type:x.type})),
          root:!!document.querySelector('app-root .mallqui-preboot'),
          readyState:document.readyState,
          sw:navigator.serviceWorker?.controller?.scriptURL||'none',
          head:document.head.innerHTML.slice(-1200),
          resources:performance.getEntriesByType('resource').filter(x=>/\\.(js|mjs|css)/.test(x.name)).map(x=>({url:x.name,duration:Math.round(x.duration),size:x.transferSize})).slice(0,30)
        }));
        console.error('DIAGNOSTICO_PUBLICO',JSON.stringify({red,consola,errores,diagnose}));
        const visible=(await pagina.locator('body').innerText()).slice(0,250);
        throw new Error('Bloqueo en '+ruta.nombre+' / vuelta '+vuelta+
          '; URL '+pagina.url()+'; pantalla '+visible+'; '+err.message);
      }
      if (ruta.nombre==='Usuario protegido')
        assert.ok(new URL(pagina.url()).pathname==='/login',
          'La ruta privada no redirigió a Login sin credenciales.');
      const size=await pagina.evaluate(()=>({
        ancho:document.documentElement.scrollWidth,
        viewport:window.innerWidth
      }));
      assert.ok(size.ancho <= size.viewport+4,
        'Desbordamiento horizontal en '+ruta.nombre+': '+JSON.stringify(size));
      const duracion=Date.now()-inicio;
      resultados.push({vuelta,ruta:ruta.nombre,ms:duracion});
      console.log('OK '+ruta.nombre+' vuelta '+vuelta+' -> '+duracion+'ms');
    }
  }
  assert.deepEqual(errores,[],'Recursos o scripts fallidos: '+errores.join('; '));
  console.log('OK: todas las rutas públicas cargaron tras instalar el service worker.');
  console.log(JSON.stringify(resultados));
} finally {
  await navegador.close();
}

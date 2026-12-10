/**
 * Aceptación del Usuario: navegación, móviles y persistencia de sesión.
 * Este recorrido REGISTRA UN SOCIO FICTICIO: ejecución EXCLUSIVA en CI
 * y en una BD efímera mallqui_gym_e2e. Nunca usar sobre datos reales.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, request } from 'playwright';

if (process.env.CI !== 'true' || process.env.APP_ENV !== 'testing' ||
    process.env.DB_DATABASE !== 'mallqui_gym_e2e') {
  throw new Error('SEGURIDAD: usuario E2E solo en MySQL temporal mallqui_gym_e2e.');
}
const base='http://127.0.0.1:4200';
const evidence='evidencias-usuario';
await fs.mkdir(evidence,{recursive:true});
const api=await request.newContext({baseURL:base,extraHTTPHeaders:{Accept:'application/json'}});
const codigo=Math.random().toString(36).slice(2,10);
const socio={
  nombre_usuario:'usuario.e2e.'+codigo,
  nombres:'Socio',
  apellidos:'CI Temporal',
  dni:String(Math.floor(90000000+Math.random()*9999999)),
  correo:'socio.'+codigo+'@example.test',
  telefono:'900000000',
  contrasena:'ClaveTemporal2026!'
};
const registro=await api.post('/api/auth/register',{data:socio});
assert.equal(registro.status(),201,
  'No se registró el socio temporal: HTTP '+registro.status()+' '+(await registro.text()).slice(0,550));
console.log('OK: socio ficticio registrado en MySQL temporal');
const browser=await chromium.launch({headless:true});
const fallos=[];
const resultados=[];
const capturar=(page)=>{
  page.on('pageerror',e=>fallos.push(e.message));
};
try{
  const context=await browser.newContext({viewport:{width:390,height:844},locale:'es-PE'});
  const page=await context.newPage();
  capturar(page);

  await page.goto(base+'/login',{waitUntil:'domcontentloaded'});
  const correo=page.locator('input[name="identificadorAcceso"]');
  const clave=page.locator('input[name="claveAcceso"]');
  await correo.click();await correo.fill(socio.correo);
  await clave.click();await clave.fill(socio.contrasena);
  await page.locator('.mq-login-submit').click();
  await page.waitForURL(/\/usuario(?:\?|$)/,{timeout:25000});
  await page.locator('.member-page').waitFor({timeout:20000});
  console.log('OK: login de socio en interfaz real y rol Cliente');

  const modulos=[
    {id:'inicio',selector:'.member-dashboard',nombre:'Inicio'},
    {id:'rutinas',selector:'.mg-routines-page h1',nombre:'Mis rutinas'},
    {id:'clases',selector:'.classes-live-page h1',nombre:'Clases'},
    {id:'pagos',selector:'.membership-real-module h1',nombre:'Membresía'},
    {id:'productos',selector:'.member-shop-page h1',nombre:'Productos'},
    {id:'soporte',selector:'app-cliente-experiencia',nombre:'Ayuda'},
    {id:'perfil',selector:'.hero-photo-perfil h1',nombre:'Perfil'}
  ];
  for(const modulo of modulos){
    const t0=Date.now();
    await page.goto(base+'/usuario?modulo='+modulo.id,{waitUntil:'domcontentloaded'});
    await page.locator(modulo.selector).first().waitFor({state:'visible',timeout:30000});
    const navegacionMs=Date.now()-t0;
    const dimensiones=await page.evaluate(()=>({
      ancho:innerWidth,
      documento:document.documentElement.scrollWidth,
      barraMovil:!!document.querySelector('.member-mobile-bottom-nav')
    }));
    assert.ok(dimensiones.barraMovil,'Falta menú móvil en '+modulo.nombre);
    assert.ok(dimensiones.documento<=dimensiones.ancho+3,
      'Desbordamiento horizontal en '+modulo.nombre+': '+JSON.stringify(dimensiones));
    assert.ok(!(await page.locator('.member-loading-card').count()),
      'El portal volvió a bloquearse con pantalla de carga completa: '+modulo.nombre);
    if(modulo.id!=='inicio'){
      const ubicacion=page.locator('.member-task-breadcrumb');
      assert.ok(await ubicacion.isVisible(),'Falta ubicación en '+modulo.nombre);
      assert.match(await ubicacion.innerText(),/Inicio/);
      assert.ok(await page.locator('.member-task-return').isVisible(),
        'No hay botón para regresar desde '+modulo.nombre);
    }
    const nombreArchivo=modulo.id.replace(/[^a-z]+/g,'-');
    await page.screenshot({path:evidence+'/movil-'+nombreArchivo+'.png',animations:'disabled'});
    resultados.push({modulo:modulo.nombre,ms:navegacionMs,ancho:dimensiones.ancho,desborde:false});
    console.log('OK: '+modulo.nombre+' a 390px, '+navegacionMs+' ms');
  }

  // Submódulos no regresan a una pantalla arbitraria: conservan su área lógica.
  for(const [modulo,origen] of [['reservas','clases'],['pedidos','productos']]){
    await page.goto(base+'/usuario?modulo='+modulo,{waitUntil:'domcontentloaded'});
    await page.locator('.member-task-return').waitFor({state:'visible',timeout:15000});
    await page.locator('.member-task-return').click();
    await page.waitForFunction(destino=>new URLSearchParams(location.search).get('modulo')===destino,
      origen,{timeout:15000});
    console.log('OK: Volver desde '+modulo+' lleva a '+origen);
  }

  await page.goto(base+'/usuario?modulo=productos',{waitUntil:'domcontentloaded'});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.member-shop-page h1').waitFor({state:'visible',timeout:30000});
  assert.ok(page.url().includes('modulo=productos'),'F5 perdió la sección del socio');
  const token=await page.evaluate(()=>
    sessionStorage.getItem('mallqui_token')||localStorage.getItem('mallqui_token'));
  assert.ok(token,'F5 perdió la sesión autenticada');
  const me=await api.get('/api/auth/me',{headers:{Authorization:'Bearer '+token}});
  assert.equal(me.status(),200,'La API no recupera la sesión después de F5');
  const cuenta=await me.json();
  assert.equal(cuenta.usuario.correo,socio.correo,
    'F5 recuperó datos de otra cuenta');
  console.log('OK: sesión y cuenta persistentes después de F5');

  await page.setViewportSize({width:1366,height:768});
  await page.goto(base+'/usuario?modulo=rutinas',{waitUntil:'domcontentloaded'});
  await page.locator('.mg-routines-page h1').waitFor({state:'visible',timeout:30000});
  await page.screenshot({path:evidence+'/escritorio-rutinas.png',animations:'disabled'});
  assert.ok(await page.locator('.mallqui-apex-menu').isVisible(),
    'Falta navegación de escritorio');
  console.log('OK: navegación escritorio 1366px');

  assert.deepEqual(fallos,[],'Errores JavaScript: '+fallos.join('; '));
  await fs.writeFile(evidence+'/resultados.json',JSON.stringify({
    ambiente:'MySQL efímero mallqui_gym_e2e',
    login:'aprobado',movil:'390px',sesionTrasF5:'aprobado',
    modulos:resultados,
    nota:'No certifica los datos reales de Mallqui Gym ni las 10 aceptaciones manuales.'
  },null,2));
} finally {
  await browser.close();
  await api.dispose();
}

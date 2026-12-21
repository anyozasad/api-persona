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
  // La portada pública se sirve antes del inicio de sesión del socio.
  for(const width of [1366,390]){
    const portada=await browser.newPage({viewport:{width,height:width===390?844:634},locale:'es-PE'});
    capturar(portada);
    try{
      await portada.goto(base+(width===390?'/':'/#victorias'),{waitUntil:'domcontentloaded'});
      if(width===390){
        await portada.locator('.mq-mobile-toggle').click();
        await portada.locator('.mq-menu a[href="#victorias"]').click();
      }
      const victorias=portada.locator('#victorias');
      await victorias.getByRole('heading',{name:/Nuestras\s+victorias/i}).waitFor({timeout:15000});
      await portada.waitForFunction(()=>{
        const rect=document.querySelector('#victorias').getBoundingClientRect();
        return Math.abs(rect.top-document.querySelector('.mq-topbar').offsetHeight)<4;
      },null,{timeout:10000});
      assert.equal(await portada.locator('.mq-menu a[href="#victorias"]').getAttribute('aria-current'),'location');
      assert.equal(await victorias.locator('.mq-gallery,.mq-gallery-cta').count(),0);
      const ancho=await victorias.locator('.mq-victorias-wix-backdrop').evaluate(async el=>{
        const imagen=new Image();
        imagen.src=getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)[1];
        await imagen.decode();
        return imagen.naturalWidth;
      });
      assert.ok(ancho>=1200,'El fondo de Victorias debe cargar en alta resolución');
      await portada.screenshot({path:evidence+'/victorias-'+width+'.png',animations:'disabled'});
      console.log('OK: Nuestras victorias a '+width+'px, fondo de '+ancho+'px');

      // El listado público debe conservar los enlaces, el orden y la foto de cada
      // clase al ocultar el segundo turno de Entrenamiento inicial.
      const clases=[
        [4,'Entrenamiento inicial','Lunes','08:00','09:00',15],
        [1,'Entrenamiento inicial','Lunes','18:00','19:00',20],
        [2,'Fuerza y masa muscular','Miércoles','18:00','19:00',20],
        [3,'Acondicionamiento avanzado','Viernes','19:00','20:00',20]
      ].map(([id_clase,nombre,dia_semana,hora_inicio,hora_fin,cupo_maximo])=>
        ({id_clase,nombre,dia_semana,hora_inicio,hora_fin,cupo_maximo,estado:'Activo'}));
      const membresias=[1,2,3].map(m=>({id_membresia:m,nombre:'Plan '+m,precio:50*m,duracion_meses:m}));
      // El interceptor añade ?_ts=... a cada GET. Comparar solo la ruta.
      await portada.route(url=>url.pathname==='/api/informacion-gym',route=>route.fulfill({json:{clases,membresias}}));
      await portada.route(url=>url.pathname==='/api/disponibilidad-clase/4',route=>route.fulfill({json:{id_clase:4,fechas:[]}}));
      if(width===390)await portada.locator('.mq-mobile-toggle').click();
      await portada.locator('.mq-menu a[href="/clases-gym"]').click();
      await portada.waitForURL('**/clases-gym');
      const tarjetas=portada.locator('.class-grid article');
      await tarjetas.first().waitFor();
      assert.deepEqual(await tarjetas.locator('h2').allTextContents(),[clases[0].nombre,clases[2].nombre,clases[3].nombre]);
      assert.match(await tarjetas.first().innerText(),/08:00/);
      assert.match(await tarjetas.nth(1).locator('img').getAttribute('src'),/photo-1583454110551/);
      assert.deepEqual(await tarjetas.locator('a').evaluateAll(links=>links.map(a=>new URL(a.href).searchParams.get('clase'))),['4','2','3']);
      await tarjetas.first().scrollIntoViewIfNeeded();
      await portada.screenshot({path:evidence+'/clases-publicas-'+width+'.png',animations:'disabled'});
      await tarjetas.first().locator('a').click();
      await portada.locator('.service-details').waitFor();
      assert.match(await portada.locator('.service-details').textContent(),/08:00/);
      console.log('OK: Reservar sesión conserva tres tarjetas y abre el turno de las 08:00 a '+width+'px');

      // Ningún cobro. Probar la vuelta tras cancelar y una respuesta controlada de la API.
      await portada.route(url=>url.pathname==='/api/pagos/mercadopago/planes/invitado',route=>
        route.fulfill({status:503,json:{mensaje:'Plan de prueba sin cobro'}}));
      await portada.goto(base+'/planes?compra=12345678-1234-1234-1234-123456789012&estado=fallido',{waitUntil:'domcontentloaded'});
      await portada.waitForURL(base+'/planes');
      const elegir=portada.locator('.plan-select-action');
      await elegir.first().waitFor();
      assert.equal(await elegir.count(),3);
      assert.equal(await portada.locator('.plan-guest-result,.plan-pay-dialog').count(),0);
      // Contacto y los precios comparten la misma ruta. Pulsar otra vez debe
      // volver a las tarjetas sin recargar, perder el formulario ni abrir un pago.
      const barra=portada.locator('.planes-nav nav');
      await barra.getByText('CONTACTO',{exact:true}).click();
      await portada.waitForFunction(()=>document.querySelector('#contacto-planes').getBoundingClientRect().top<innerHeight/2);
      const asunto=portada.locator('#contacto-planes input').first();
      await asunto.fill('Prueba');
      await barra.getByText('PLANES Y PRECIOS',{exact:true}).click();
      await portada.waitForFunction(()=>window.scrollY<=1 && document.querySelector('.plan-grid').getBoundingClientRect().top<innerHeight);
      // Interrumpir también un desplazamiento que todavía está animándose.
      await barra.getByText('CONTACTO',{exact:true}).click();
      await portada.waitForFunction(()=>window.scrollY>50);
      await barra.getByText('PLANES Y PRECIOS',{exact:true}).press('Enter');
      await portada.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      assert.equal(await portada.evaluate(()=>window.scrollY),0);
      const bajoElMenu=await portada.evaluate(()=>
        document.querySelector('.pricing .title').getBoundingClientRect().top >=
        document.querySelector('.planes-nav').getBoundingClientRect().bottom);
      assert.ok(bajoElMenu,'El menú debe dejar visible el título de Planes y precios');
      assert.equal(await asunto.inputValue(),'Prueba');
      assert.equal(await elegir.count(),3);
      await portada.screenshot({path:evidence+'/volver-a-planes-'+width+'.png',animations:'disabled'});
      console.log('OK: Contacto vuelve al inicio de Planes y precios a '+width+'px');
      await elegir.first().click();
      await portada.locator('.plan-payment-error').waitFor();
      assert.ok(await elegir.first().isEnabled());
      assert.equal(portada.url(),base+'/planes');
      await portada.goto(base+'/registro',{waitUntil:'domcontentloaded'});
      const dni=portada.locator('input[name="nuevoDniGym"]');
      await dni.waitFor();
      assert.equal(await dni.getAttribute('maxlength'),'8');
      await dni.fill('1234567890');
      assert.equal(await dni.inputValue(),'12345678');
      console.log('OK: Planes, cancelación y límite de ocho dígitos del DNI a '+width+'px');

      // Un doble de la API permite verificar el valor enviado sin buscar una cuenta
      // real ni generar códigos de recuperación.
      const enviados=[];
      await portada.route(url=>url.pathname==='/api/auth/recovery-dni',route=>{
        enviados.push(route.request().postDataJSON().dni);
        return route.fulfill({status:422,json:{mensaje:'Prueba local de DNI'}});
      });
      await portada.goto(base+'/restablecer',{waitUntil:'domcontentloaded'});
      const documento=portada.locator('input[name="dni"]');
      const buscar=portada.getByRole('button',{name:/Buscar mi cuenta/});
      await documento.waitFor();
      assert.equal(await documento.getAttribute('maxlength'),'8');
      await documento.pressSequentially('0a12-3456');
      assert.equal(await documento.inputValue(),'0123456');
      assert.ok(await buscar.isDisabled());
      await documento.press('Enter');
      assert.equal(enviados.length,0);
      await documento.pressSequentially('7899');
      assert.equal(await documento.inputValue(),'01234567');
      assert.ok(await buscar.isEnabled());
      await documento.fill('');
      assert.ok(await buscar.isDisabled());
      await documento.evaluate(input=>{
        const data=new DataTransfer();
        data.setData('text/plain','01 234-56789');
        input.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
      });
      assert.equal(await documento.inputValue(),'01234567');
      assert.ok(await buscar.isEnabled());
      await portada.screenshot({path:evidence+'/dni-'+width+'.png',animations:'disabled'});
      await buscar.click();
      await portada.getByText('Prueba local de DNI').waitFor();
      assert.deepEqual(enviados,['01234567']);
      console.log('OK: Recuperación exige 8 dígitos al escribir y pegar a '+width+'px');
    }finally{await portada.close();}
  }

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

  // Comprobar la portada de socios en el mismo tamaño que el navegador de escritorio.
  await page.setViewportSize({width:1366,height:636});
  await page.goto(base+'/usuario?modulo=inicio',{waitUntil:'domcontentloaded'});
  const resumen=page.locator('#mg-informacion-inicio');
  await resumen.waitFor({state:'visible',timeout:30000});
  assert.equal(await page.locator('.mg-home-shortcuts-title').count(),0);
  assert.ok(!(await page.locator('body').innerText()).includes('EXPLORA TU ESPACIO'));
  const nav=page.locator('.mallqui-apex-menu.mg-overview-nav');
  assert.deepEqual((await nav.locator('button').allTextContents()).map(t=>t.trim()),
    ['Inicio','Mi rutina','Mi progreso','Mis pagos','Productos','Ayuda']);
  await page.screenshot({path:evidence+'/escritorio-inicio.png',animations:'disabled'});
  await page.locator('.mallqui-apex-copy .apex-primary').click();
  await page.waitForFunction(()=>document.querySelector('#mg-informacion-inicio').getBoundingClientRect().top<innerHeight/2);
  for (const bloque of ['routine','payment','progress','membership']) {
    await resumen.locator('.mg-overview-'+bloque).waitFor({state:'visible'});
  }
  await resumen.screenshot({path:evidence+'/escritorio-resumen.png',animations:'disabled'});
  await resumen.getByRole('button',{name:'Ver pagos',exact:true}).click();
  await page.locator('.mg-pay-reference-history').waitFor({state:'visible'});
  await page.screenshot({path:evidence+'/escritorio-pagos.png',animations:'disabled'});
  console.log('OK: Inicio, Más información y Ver pagos del portal recuperado');
  await page.setViewportSize({width:390,height:844});

  const modulos=[
    {id:'inicio',selector:'.member-dashboard',nombre:'Inicio'},
    {id:'rutinas',selector:'.mg-routines-page h1',nombre:'Mis rutinas'},
    {id:'progreso',selector:'app-cliente-experiencia',nombre:'Mi progreso'},
    {id:'clases',selector:'.classes-live-page h1',nombre:'Clases'},
    {id:'pagos',selector:'.mg-pay-reference-top h2',nombre:'Mis pagos'},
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
    if(['rutinas','pagos'].includes(modulo.id)){
      const volver=page.locator('.member-mobile-bottom-nav button').filter({hasText:'Inicio'});
      assert.ok(await volver.isVisible(),'Inicio debe quedar disponible desde '+modulo.nombre);
    }else if(modulo.id!=='inicio'){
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

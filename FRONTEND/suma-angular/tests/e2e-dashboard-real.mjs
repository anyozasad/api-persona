/**
 * Prueba del dashboard Angular y API Laravel REALES, no mocks.
 * Solo puede ejecutarse en GitHub Actions con MySQL temporal.
 */
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

if (process.env.CI !== 'true' || process.env.DB_DATABASE !== 'mallqui_gym_e2e') {
  throw new Error('Solo se permite en base temporal de CI.');
}
const base='http://127.0.0.1:4200';
const usuario='admin_pruebas_e2e';
const clave=process.env.E2E_ADMIN_PASSWORD;
if (!clave) throw new Error('Falta clave E2E temporal.');

await fs.mkdir('evidencias-dashboard',{recursive:true});
const incidencias=[];
const pasos=[];
const browser=await chromium.launch({headless:true});
try {
  const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-PE'});
  const page=await context.newPage();
  page.on('pageerror',error=>incidencias.push({tipo:'javascript',detalle:error.message,url:page.url()}));
  page.on('response',response=>{
    if(response.url().includes('/api/') && response.status()>=500){
      incidencias.push({tipo:'api',detalle:'HTTP '+response.status(),url:response.url()});
    }
  });

  async function paso(nombre,fn){
    await fn();
    pasos.push({nombre,resultado:'OK',fecha:new Date().toISOString()});
    console.log('OK: '+nombre);
  }
  /** Una ruta explícita abre el mismo módulo que la búsqueda superior del panel. */
  async function elegirModulo(_menu,id){
    await page.goto(base+'/admin?modulo='+encodeURIComponent(id),{waitUntil:'domcontentloaded'});
    await page.waitForFunction(modulo=>
      new URLSearchParams(location.search).get('modulo')===modulo &&
      Boolean(document.querySelector('.mg-current-topbar h1')?.textContent?.trim()),
      id,{timeout:20000});
  }

  async function pantalla(ruta,esperado,nombre){
    await page.goto(base+ruta,{waitUntil:'domcontentloaded'});
    await page.locator('.mg-current-topbar h1').waitFor({timeout:25000});
    const titulo=String(await page.locator('.mg-current-topbar h1').first().textContent()||'').trim();
    assert.ok(titulo && titulo.toLowerCase()!=='dashboard',nombre+' volvió incorrectamente al Dashboard: '+titulo);
    assert.ok(page.url().endsWith(ruta),nombre+' cambió incorrectamente la URL: '+page.url());
    if(esperado){
      const body=(await page.locator('body').innerText()).toLowerCase();
      assert.ok(body.includes(esperado.toLowerCase()),nombre+' sin contenido del módulo: '+esperado);
    }
    await page.screenshot({
      path:'evidencias-dashboard/'+nombre.replaceAll(' ','_')+'.png',
      fullPage:true,animations:'disabled'
    });
  }

  async function ingresar(pagina,cuenta,contrasena){
    await pagina.goto(base+'/login',{waitUntil:'domcontentloaded'});
    // Ambos campos se habilitan al recibir el foco.
    const campoUsuario=pagina.locator('input[name="identificadorAcceso"]');
    const campoClave=pagina.locator('input[name="claveAcceso"]');
    await campoUsuario.click();
    await campoUsuario.fill(cuenta);
    await campoClave.click();
    await campoClave.fill(contrasena);
    await pagina.locator('.mq-login-submit').click();
  }

  await paso('Entrenador conserva el menú de Mallqui Gym, Rutinas y la ventana de salida en PC y móvil',async()=>{
    const sesion=await browser.newContext({viewport:{width:1366,height:700},locale:'es-PE'});
    try{
      const coach=await sesion.newPage();
      const fallos=[];
      coach.on('pageerror',e=>fallos.push(e.message));
      await ingresar(coach,'entrenador_pruebas_e2e',clave);
      await coach.waitForURL('**/entrenador',{timeout:25000});
      await coach.locator('.trainer-overview').waitFor();
      const menu=coach.locator('.gd-trainer-figma-nav');
      const enlaces=[
        ['Resumen','.trainer-overview'],
        ['Mis estudiantes','.gd-students-screen'],
        ['Horarios y cupos','.mg-coach-schedule'],
        ['Rutinas','#trainer-routines-list']
      ];
      assert.deepEqual((await menu.locator('button').allTextContents()).map(s=>s.trim()),
        ['Resumen','Mis estudiantes','Rutinas','Horarios y cupos']);
      assert.equal((await coach.locator('.trainer-sidebar .brand b').textContent()).trim(),'Mallqui Gym');
      const salida=coach.locator('.trainer-confirm-dialog-logout');
      for(const [width,height] of [[1366,700],[390,844]]){
        await coach.setViewportSize({width,height});
        for(const [etiqueta,vista] of enlaces){
          if(width===390)await coach.locator('.trainer-mobile-menu-open').click();
          const boton=menu.getByRole('button',{name:etiqueta,exact:true});
          await boton.click();
          await coach.locator(vista).waitFor({state:'visible'});
          assert.equal(await boton.getAttribute('aria-current'),'page');
        }
        assert.ok(!/Rutinas de mis socios|Prepara la rutina|Mis rutinas registradas/.test(await coach.locator('body').innerText()));
        const captura=nombre=>coach.screenshot({path:'evidencias-dashboard/coach_'+nombre+'_'+width+'.png',animations:'disabled'});
        await captura('rutinas');
        assert.ok(await coach.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Rutinas debe caber en la pantalla');
        if(width===1366){
          await coach.locator('.trainer-gd-account').click();
          await coach.locator('.gd-coach-account-menu').getByRole('button',{name:'Cerrar sesión'}).click();
        }else{
          await coach.locator('.trainer-mobile-menu-open').click();
          await coach.locator('.trainer-logout-nav').click();
          await coach.locator('.trainer-sidebar').waitFor({state:'hidden'});
          assert.equal(await coach.locator('.trainer-mobile-menu-open').getAttribute('aria-expanded'),'false');
        }
        await salida.locator('.mallqui-exit-door-svg').waitFor();
        assert.match(await salida.locator('h2').innerText(),/seguro de que quieres cerrar sesión/i);
        await captura('salir');
        assert.ok(await salida.evaluate(el=>{
          const caja=el.getBoundingClientRect(),ico=el.querySelector('.mallqui-exit-door-svg').getBoundingClientRect();
          return caja.left>=0 && caja.right<=innerWidth+1 && Math.abs(ico.x+ico.width/2-caja.x-caja.width/2)<5;
        }));
        if(width===1366){
          await salida.locator('.trainer-confirm-cancel').click();
          await salida.waitFor({state:'hidden'});
          await coach.locator('#trainer-routines-list').waitFor();
        }else{
          await salida.locator('.trainer-confirm-submit').click();
          await coach.waitForURL(/\/login(?:[?#].*)?$/,{timeout:20000});
        }
      }
      assert.deepEqual(fallos,[]);
    }finally{
      await sesion.close();
    }
  });

  await paso('Angular abre login',async()=>{
    await ingresar(page,usuario,clave);
    await page.waitForURL('**/admin',{timeout:30000});
    await page.locator('.mg-current-topbar h1').waitFor({timeout:30000});
    await page.screenshot({path:'evidencias-dashboard/Inicio_Dashboard.png',fullPage:true});
  });

  await paso('Configuración, Notificaciones y Facturación conservan el panel de Mallqui Gym',async()=>{
    const menu=page.locator('.gd-figma-nav');
    await menu.getByRole('button',{name:'Configuración',exact:true}).click();
    const config=page.locator('.gd-figma-config');
    await config.getByRole('heading',{name:'Información del Gimnasio'}).waitFor();
    assert.deepEqual(await config.getByRole('tab').allTextContents(),
      ['General','Notificaciones','Seguridad','Facturación','Avanzado']);
    assert.equal(await config.locator('.config-maintenance').count(),0);
    await page.screenshot({path:'evidencias-dashboard/01_configuracion_recuperada.png',animations:'disabled'});
    await config.getByRole('tab',{name:'Avanzado'}).click();
    await config.getByRole('heading',{name:'Configuración Avanzada'}).waitFor();
    await config.getByRole('tab',{name:'Facturación'}).click();
    await config.getByRole('button',{name:'Pagos y SUNAT'}).click();
    await page.getByRole('heading',{name:'Historial de pagos de membresías'}).waitFor();
    await page.getByRole('button',{name:'Comprobantes de ventas'}).click();
    await page.getByRole('heading',{name:/Historial de ventas/i}).first().waitFor();
    await menu.getByRole('button',{name:'Notificaciones',exact:true}).click();
    const avisos=page.locator('#gymdash-notificaciones-figma');
    await avisos.locator('.mg-expiry-notices').waitFor();
    await avisos.locator('.gd-notif-filter-button').click();
    await avisos.locator('.gd-notif-filters').waitFor();
    await avisos.locator('.gd-notif-filter-button').click();
    await page.screenshot({path:'evidencias-dashboard/02_notificaciones_recuperadas.png',animations:'disabled'});
    const modal=page.locator('app-admin-comunicacion dialog.gd-notif-modal');
    for (const width of [1440,390]){
      await page.setViewportSize({width,height:850});
      await avisos.locator('.gd-notif-new-button').click();
      await modal.waitFor({state:'visible'});
      await modal.locator('input[name=notif_titulo]').waitFor();
      assert.ok(await modal.evaluate(el=>el.getBoundingClientRect().width<=innerWidth+2));
      if(width===390)await page.screenshot({path:'evidencias-dashboard/03_nueva_notificacion_movil.png',animations:'disabled'});
      await modal.getByRole('button',{name:'Cerrar ventana de notificación'}).click();
      await modal.waitFor({state:'hidden'});
    }
    await page.goto(base+'/admin?modulo=configuracion',{waitUntil:'domcontentloaded'});
    await config.getByRole('tab',{name:'General'}).waitFor();
    await config.getByRole('tab',{name:'Seguridad'}).click();
    await config.getByRole('heading',{name:'Configuración de Seguridad'}).waitFor();
    await page.screenshot({path:'evidencias-dashboard/04_configuracion_movil.png',animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
  });

  await paso('Inspeccionar F12: consola, Red/Network y recursos de módulos principales',async()=>{
    // La prueba del resto del recorrido simula algunos errores deliberadamente.
    // Esta página independiente revisa solo llamadas REALES y no debe ocultar
    // fallos de JavaScript, imágenes, CSS o llamadas HTTP.
    const inspect=await context.newPage();
    // El login puede usar sessionStorage, que NO se comparte entre pestañas.
    // Clonar únicamente la sesión temporal de CI antes de navegar.
    const sesion=await page.evaluate(()=>{
      const st=localStorage.getItem('mallqui_token')?localStorage:sessionStorage;
      return {token:st.getItem('mallqui_token'),usuario:st.getItem('mallqui_usuario')};
    });
    assert.ok(sesion.token,'La pestaña de inspección necesita el token de prueba.');
    await inspect.addInitScript(credenciales=>{
      localStorage.setItem('mallqui_token',credenciales.token);
      localStorage.setItem('mallqui_usuario',credenciales.usuario);
    },sesion);
    const fallos=[];
    const esLocal=(url)=>{
      try{return new URL(url).origin===base;}catch{return false;}
    };
    inspect.on('pageerror',error=>{
      fallos.push({tipo:'Javascript',detalle:error.message,ruta:inspect.url()});
    });
    inspect.on('console',mensaje=>{
      if(mensaje.type()==='error'){
        fallos.push({tipo:'Consola',detalle:mensaje.text(),ruta:inspect.url()});
      }
    });
    inspect.on('requestfailed',solicitud=>{
      if(esLocal(solicitud.url())){
        fallos.push({tipo:'Network',detalle:solicitud.failure()?.errorText||'Solicitud fallida',
          url:solicitud.url(),ruta:inspect.url()});
      }
    });
    inspect.on('response',respuesta=>{
      const url=respuesta.url();
      if(esLocal(url) && respuesta.status()>=400){
        fallos.push({tipo:'HTTP',detalle:String(respuesta.status()),url,ruta:inspect.url()});
      }
    });
    try{
      for(const ruta of ['/admin','/clientes','/productos','/reservas',
        '/ventas','/pagos','/reportes','/configuracion','/verificacion-efsrt']){
        const respuesta=await inspect.goto(base+ruta,{waitUntil:'domcontentloaded'});
        assert.equal(respuesta?.status(),200,'No abrió la pantalla '+ruta);
        await inspect.locator('.mg-current-topbar h1').waitFor({timeout:20000});
        // La API carga diversos módulos en paralelo al entrar. No recargar
        // prematuramente: una navegación forzada cancelaría solicitudes sanas,
        // ensuciando Network con net::ERR_ABORTED provocados por la prueba.
        await inspect.waitForLoadState('networkidle',{timeout:20000});
        const imagenesRotas=await inspect.locator('img:visible').evaluateAll(imagenes=>
          imagenes.filter(img=>img.complete && img.naturalWidth===0)
            .map(img=>img.currentSrc||img.getAttribute('src')||'sin ruta'));
        for(const imagen of imagenesRotas){
          fallos.push({tipo:'Imagen rota',detalle:imagen,ruta});
        }
      }
      const icono=await context.request.get(base+'/assets/mallqui-logo.png');
      assert.equal(icono.status(),200,'Falta el icono local que usa la pestaña del navegador.');
      const favicon=await inspect.locator('link[rel="icon"]').getAttribute('href');
      assert.equal(favicon,'/assets/mallqui-logo.png','El navegador puede pedir /favicon.ico y mostrar 404.');
      await fs.writeFile('evidencias-dashboard/auditoria-f12.json',
        JSON.stringify({pantallas:9,fallos},null,2));
      assert.deepEqual(fallos,[],
        'Inspeccionar F12 detectó errores de consola, imágenes o Network: '+JSON.stringify(fallos));
      console.log('OK: F12 sin errores detectados en nueve pantallas administrativas.');
    }finally{
      await inspect.close();
    }
  });

  await paso('GymDash respeta su captura, mantiene el logo oficial y las notificaciones',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const titulo=page.locator('.mg-current-sidebar .gd-plain-brand');
    await titulo.waitFor({timeout:15000});
    assert.equal((await titulo.innerText()).trim(),'Mallqui Gym',
      'La portada debe mostrar la marca textual sencilla de la referencia.');
    const logo=page.locator('.mg-current-sidebar .mg-brand-logo');
    await logo.waitFor({state:'attached',timeout:15000});
    assert.equal(await logo.getAttribute('src'),'/assets/mallqui-logo.svg');
    const asset=await context.request.get(base+'/assets/mallqui-logo.svg');
    assert.equal(asset.status(),200,'El logotipo real debe continuar disponible para el sistema.');
    assert.match((await asset.text()).slice(0,180),/<svg /);
    assert.equal(await logo.isVisible(),false,
      'La referencia de Figma utiliza wordmark, no un icono grande en su menú.');
    const campana=page.getByRole('button',{name:'Notificaciones y pendientes'});
    await campana.waitFor({state:'visible',timeout:8000});
    assert.equal(await campana.locator('svg.mg-notification-icon').count(),1);
    await campana.click();
    await page.getByRole('region',{name:'Notificaciones'}).waitFor({timeout:8000});
    assert.equal(await campana.getAttribute('aria-expanded'),'true');
    await campana.click();
    assert.equal(await page.getByRole('region',{name:'Notificaciones'}).count(),0);
  });

  await paso('Panel inicia con indicadores y gráficos sin controles duplicados',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    await page.locator('.mg-efsrt-kpis').waitFor({timeout:25000});
    assert.equal(await page.locator('.mg-efsrt-kpis article').count(),4,
      'El inicio debe conservar cuatro indicadores reales.');
    const gymdash=await page.evaluate(()=>{
      const sel=s=>document.querySelector(s);
      const box=s=>sel(s)?.getBoundingClientRect();
      const metricas=[...document.querySelectorAll('.mg-efsrt-kpis>article')].map(el=>el.getBoundingClientRect());
      return {
        sidebar:box('#mallqui-gymdash-reference>aside.mg-current-sidebar')?.width,
        topbar:box('#mallqui-gymdash-reference>header.mg-current-topbar')?.height,
        metrics:metricas.map(b=>({x:b.x,y:b.y,height:b.height})),
        feed:box('.gd-live-feed')?.y,
        left:box('.gd-activity-card')?.width,
        right:box('.gd-upcoming-card')?.width,
      };
    });
    if((page.viewportSize()?.width||0)>1000){
      assert.ok(Math.abs((gymdash.sidebar||0)-275)<5,
        'El sidebar debe medir 275px como GymDash.');
      assert.ok(Math.abs((gymdash.topbar||0)-74)<6,
        'La cabecera debe ser compacta y de 74px.');
      assert.ok(gymdash.metrics.every(x=>Math.abs(x.height-153)<7),
        'Los 4 KPI deben tener la misma altura que la referencia.');
      assert.ok(gymdash.metrics.every(x=>Math.abs(x.y-gymdash.metrics[0].y)<4),
        'Los 4 indicadores deben compartir la misma fila.');
      assert.ok(gymdash.left > gymdash.right*1.6,
        'Actividad Reciente debe ser claramente más ancha que Próximos Eventos.');
    }

    assert.equal(await page.locator('.mg-efsrt-actions button').count(),0,
      'Los accesos rápidos no deben duplicar el menú lateral.');
    assert.equal(await page.locator('.mg-efsrt-work').count(),0,
      'La sección antigua de seis botones debe desaparecer.');
    const alertas=page.locator('.mg-efsrt-pulse');
    if(await alertas.count() > 0) {
      const prioridades=page.locator('.mg-efsrt-pulse-items .mg-pulse-item');
      assert.ok(await prioridades.count()>0 && await prioridades.count()<=3,
        'Mostrar solo alertas con cantidades reales.');
      assert.equal(await page.locator('.mg-efsrt-pulse-items button').count(),0,
        'Las alertas no deben ser otra barra con botones repetidos.');
    }
    await page.locator('.mg-premium-analytics-grid .mg-premium-card').first()
      .waitFor({timeout:20000});
    assert.equal(await page.locator('.mg-premium-analytics-grid .mg-premium-card').count(),3,
      'Los tres gráficos del gimnasio deben aparecer después de los KPI.');
    // Diseño GymDash de Figma: cabecera compacta, indicadores a primera vista,
    // después actividad y próximos eventos, y accesos al final. La portada
    // editorial antigua ya no existe, deliberadamente.
    const encabezado=await page.locator('.mg-current-topbar').boundingBox();
    const primerKpi=await page.locator('.mg-efsrt-kpis article').first().boundingBox();
    const feed=await page.locator('.gd-live-feed').boundingBox();
    const viewport=page.viewportSize();
    assert.ok(encabezado && viewport && encabezado.height<120,
      'La cabecera GymDash debe ser compacta y no ocupar media pantalla.');
    assert.ok(primerKpi && primerKpi.y<viewport.height,
      'Los cuatro KPI deben comenzar dentro de la primera pantalla.');
    assert.ok(feed && primerKpi && feed.y > primerKpi.y + primerKpi.height,
      'Actividad reciente y próximos eventos deben quedar debajo de los KPI.');
    assert.equal(await page.locator('.gd-live-hero-actions>button').count(),2,
      'Nuevo socio y Ver pagos siguen accesibles después de las estadísticas.');
    assert.equal(await page.locator('.mg-first-steps-grid .mg-admin-step-photo').count(),3,
      'Socios, membresías y reservas deben mostrar sus fotos locales.');
    // GymDash oculta estas fotos con CSS. Verificar los recursos también cuando
    // el navegador aplaza la carga de imágenes lazy que están fuera de pantalla.
    await page.locator('.mg-first-steps-grid .mg-admin-step-photo').evaluateAll(fotos=>{
      for(const foto of fotos) foto.loading='eager';
    });
    await page.waitForFunction(()=>{
      const fotos=Array.from(document.querySelectorAll('.mg-first-steps-grid .mg-admin-step-photo'));
      return fotos.length===3 && fotos.every(img=>img.complete && img.naturalWidth>0);
    },null,{timeout:12000});
    await page.screenshot({
      path:'evidencias-dashboard/20_Panel_operativo_compacto.png',
      fullPage:true,animations:'disabled'
    });
  });

  await paso('API Laravel + MySQL están disponibles',async()=>{
    const res=await context.request.get(base+'/api/estado-sistema');
    assert.equal(res.status(),200);
    const data=await res.json();
    assert.equal(data.api,true);
    assert.equal(data.database,true);
    assert.equal(data.operativo,true,
      'No están todas las tablas necesarias: '+JSON.stringify(data.faltantes));
  });

  await paso('Semanas 08 y 10: portada usa imágenes locales aun bloqueando fotos externas',async()=>{
    const solicitudesExternas=[];
    await page.route('**/*',async ruta=>{
      const url=new URL(ruta.request().url());
      if(!['localhost','127.0.0.1'].includes(url.hostname)
        && /\.(?:png|jpe?g|webp|gif|svg)$/i.test(url.pathname)) {
        solicitudesExternas.push(url.href);
        return ruta.abort();
      }
      return ruta.continue();
    });
    try {
      await page.goto(base+'/',{waitUntil:'domcontentloaded'});
      const fotos=page.locator('.mq-hero-bg');
      await fotos.first().waitFor({timeout:20000});
      assert.equal(await fotos.count(),3,'La portada debe conservar las tres fotografías del gimnasio.');
      const rutas=await fotos.evaluateAll(imagenes=>imagenes.map(img=>img.getAttribute('src')||''));
      assert.ok(rutas.every(src=>src.startsWith('/assets/mallqui/')),
        'Las imágenes principales deben ser recursos locales, no URLs externas.');
      await fotos.first().evaluate(imagen=>new Promise((resolve,reject)=>{
        if(imagen.complete) return imagen.naturalWidth>0
          ? resolve(true):reject(new Error('Foto de portada local dañada o ausente'));
        imagen.addEventListener('load',()=>resolve(true),{once:true});
        imagen.addEventListener('error',()=>reject(new Error('No cargó la portada local')),{once:true});
      }));
      assert.equal(solicitudesExternas.length,0,
        'La portada no debe solicitar imágenes alojadas en Internet.');
    } finally {
      await page.unroute('**/*');
    }
  });

  await paso('EFSRT lista exactamente once semanas y sus pendientes reales',async()=>{
    await page.goto(base+'/verificacion-efsrt',{waitUntil:'domcontentloaded'});
    const semanas=page.locator('.efsrt-week-card');
    await semanas.first().waitFor({timeout:25000});
    const selector=page.getByRole('combobox',{name:'Seleccionar semana EFSRT'});
    assert.equal(await selector.locator('option').count(),11,
      'Las once semanas permanecen disponibles sin once tarjetas repetidas.');
    assert.equal(await semanas.count(),1,
      'El administrador debe ver solamente la semana que está revisando.');
    for(const numero of [5,9,10,11]){
      await selector.selectOption(String(numero));
      const semana=semanas.first();
      assert.match(await semana.locator('.efsrt-week-top').innerText(),
        new RegExp('Semana '+String(numero).padStart(2,'0')));
      await semana.locator('.efsrt-week-activities summary').click();
      assert.equal(await semana.locator('.efsrt-week-activities li').count(),5,
        'Semana '+numero+' debe conservar sus cinco actividades EFSRT.');
      if(numero===5){
        assert.match(await semana.locator('.efsrt-week-activities').innerText(),/Imagen de producto/);
      }
      if(numero===10){
        assert.match(await semana.innerText(),/SUNAT/);
      }
    }
    assert.equal(await page.locator('.efsrt-table button.efsrt-module-link').count(),10,
      'Las diez áreas deben seguir accesibles por su nombre.');
    assert.equal(await page.locator('.efsrt-table button').filter({hasText:'Abrir módulo'}).count(),0,
      'La revisión no debe saturar la pantalla con botones genéricos.');
    assert.match(await page.locator('.efsrt-summary').innerText(),/Semanas con observaciones/,
      'El resumen debe indicar semanas pendientes, no afirmar que no existen problemas.');
    const revision=await page.locator('.efsrt-weekly').innerText();
    assert.match(revision,/Pendiente|Verificar en equipo/);
    const [archivoDescargado]=await Promise.all([
      page.waitForEvent('download',{timeout:25000}),
      page.getByRole('button',{name:'Descargar revisión CSV'}).click()
    ]);
    assert.match(archivoDescargado.suggestedFilename(),/mallqui-gym-revision-11-semanas/);
    const archivoCsv=await fs.readFile(await archivoDescargado.path(),'utf8');
    assert.match(archivoCsv,/Semana";"Actividad";"Estado/);
    assert.match(archivoCsv,/Verificación manual|Pendiente/);
    await page.screenshot({
      path:'evidencias-dashboard/18_Revision_11_Semanas_EFSRT.png',
      fullPage:true,animations:'disabled'
    });
  });

  const modulos=[
    ['/clientes','Socios','01_Socios'],
    ['/productos','Productos del gimnasio','02_Productos'],
    ['/pagos','Pagos','03_Pagos'],
    ['/reservas','Reservas','04_Reservas'],
    ['/membresias','Membresías','05_Membresias'],
    ['/caja','Caja','08_Caja'],
    ['/reportes','Reportes','09_Reportes'],
    ['/usuarios','Usuarios','10_Usuarios'],
    ['/entrenadores','Entrenadores','22_Entrenadores'],
    ['/clases','Clases','23_Clases'],
    ['/categorias','Categorías','24_Categorias'],
    ['/proveedores','Proveedores','25_Proveedores'],
    ['/compras','Compras','26_Compras'],
    ['/ventas','Ventas','27_Ventas'],
    ['/kardex','Kardex','28_Kardex'],
    ['/auditoria','Historial del sistema','29_Auditoria']
  ];
  for(const [ruta,contenido,nombre] of modulos){
    await paso('Ruta '+ruta+' abre módulo propio',()=>pantalla(ruta,contenido,nombre));
  }

  await paso('El dashboard muestra causa exacta de MySQL desconectado',async()=>{
    let solicitudesSimuladas=0;
    await page.route('**/api/estado-sistema**',async ruta=>{
      solicitudesSimuladas++;
      await ruta.fulfill({
        status:200,contentType:'application/json',
        body:JSON.stringify({
          api:true,database:false,operativo:false,
          base_datos:'gym_system',faltantes:[],
          mensaje:'MySQL no disponible para esta prueba de diagnóstico'
        })
      });
    });
    try{
      await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
      await page.locator('.mg-efsrt-dashboard').waitFor({timeout:12000});
      const aviso=page.locator('.mg-operational-diagnostic');
      try {
        await aviso.waitFor({timeout:15000});
      } catch(e) {
        const estado=await page.locator('.mg-efsrt-connection').allTextContents();
        const cuerpo=(await page.locator('body').innerText()).slice(0,1300);
        throw new Error('Diagnóstico no visible. solicitudesSimuladas='+solicitudesSimuladas+
          ', url='+page.url()+', etiqueta='+JSON.stringify(estado)+
          ', pantalla='+cuerpo+'; '+String(e));
      }
      assert.ok(solicitudesSimuladas>0,'La prueba debe interceptar la API del estado real.');
      await assert.doesNotReject(async()=>{
        const texto=await aviso.innerText();
        assert.match(texto,/MySQL sin conexión/);
        assert.match(texto,/Pulsa Actualizar para volver a consultar/);
        // La base no tiene conexión: no enseñar datos internos del servidor
        // y no duplicar el mismo aviso como otra insignia sobre el panel.
        assert.equal(await page.locator('.mg-efsrt-connection').count(),0);
        assert.equal(await page.locator('.mg-operational-diagnostic').count(),1);
        assert.doesNotMatch(texto,/Laravel no responde/);
      });
      await page.screenshot({
        path:'evidencias-dashboard/37_Diagnostico_MySQL_claro.png',
        fullPage:true,animations:'disabled'
      });
    }finally{
      await page.unroute('**/api/estado-sistema**');
    }
  });

  await paso('Inicio no confunde al socio con mantenimiento legacy y Configuración conserva la reparación',async()=>{
    let consultado=0;
    await page.route('**/api/estado-sistema**',async ruta=>{
      consultado++;
      await ruta.fulfill({
        status:200,contentType:'application/json',
        body:JSON.stringify({
          api:true,database:true,operativo:false,
          faltantes:['integridad:cajas','integridad:ventas'],
          base_datos:'gym_system'
        })
      });
    });
    try{
      await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
      await page.locator('.mg-efsrt-kpis article').first().waitFor({timeout:18000});
      // El backend debe haber completado su resumen antes de evaluar el aviso.
      await page.waitForLoadState('networkidle',{timeout:20000});
      // Inicio sigue mostrando KPI reales. No abrir un aviso de mantenimiento
      // cuando MySQL responde y solo quedan alias históricos por normalizar.
      assert.ok(consultado>0,'La prueba debe consultar el estado operativo.');
      assert.equal(await page.locator('.mg-operational-diagnostic').count(),0,
        'Inicio debe quedar libre de avisos no bloqueantes de columnas históricas.');
      assert.equal(await page.locator('.mg-efsrt-connection').count(),0,
        'No duplicar el estado como una segunda insignia.');

      await page.goto(base+'/admin?modulo=configuracion',{waitUntil:'domcontentloaded'});
      const mantenimiento=page.locator('.config-maintenance');
      await mantenimiento.waitFor({timeout:20000});
      await page.getByText(/datos antiguos por revisar/i).first().waitFor({timeout:16000});
      assert.equal(await mantenimiento.locator('.config-maintenance-body').isVisible(),false,
        'Los detalles de respaldo SQL solo deben abrirse a petición del administrador.');
      await mantenimiento.locator('summary').click();
      assert.equal(await mantenimiento.locator('.config-maintenance-body').isVisible(),true);
      await mantenimiento.getByRole('button',{name:'Comprobar tablas'}).waitFor();
      await mantenimiento.getByRole('button',{name:'Respaldar y reparar'}).waitFor();
      await page.screenshot({
        path:'evidencias-dashboard/44_Mantenimiento_MySQL_en_Configuracion.png',
        fullPage:true,animations:'disabled'
      });
    }finally{
      await page.unroute('**/api/estado-sistema**');
    }
  });

  const abrirModuloMallqui=async(nombre)=>{
    const destinos={'Pagos':'pagos','Por vencer':'comunicacion','Vender':'ventas','Historial':'historial-ventas',
      'Caja':'caja','Gastos':'gastos','Stock':'inventario','Compras':'compras','Proveedores':'proveedores'};
    if(destinos[nombre])return elegirModulo(null,destinos[nombre]);
    await page.locator('.gd-figma-nav').getByRole('button',{name:nombre,exact:true}).click();
  };

  await paso('Los ocho botones del panel abren funciones reales sin perder Productos',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-focus-sidebar');
    await menu.waitFor({timeout:20000});
    assert.equal(await menu.locator('.mg-focus-nav-button').count(),8);
    const nombres=(await menu.locator('.mg-focus-nav-button > span:last-child').allTextContents()).map(x=>x.trim());
    assert.deepEqual(nombres,['Dashboard','Usuarios','Productos','Membresías','Rutinas',
      'Estadísticas','Notificaciones','Configuración']);
    await menu.getByRole('button',{name:'Membresías',exact:true}).click();
    await page.locator('.gd-memberships-page').waitFor({timeout:15000});
    await page.waitForURL(url=>url.searchParams.get('modulo')==='membresias',{timeout:12000});
    await menu.getByRole('button',{name:'Rutinas',exact:true}).click();
    await page.locator('.gf-routines').waitFor({timeout:15000});
    await menu.getByRole('button',{name:'Estadísticas',exact:true}).click();
    await page.waitForURL(url=>url.searchParams.get('modulo')==='reportes-admin',{timeout:15000});
    await abrirModuloMallqui('Productos');
    await page.locator('.productos-page').waitFor({timeout:20000});
    assert.equal(await page.locator('.mg-current-topbar h1').innerText(),'Productos');
    await page.waitForURL(url=>url.searchParams.get('modulo')==='productos',{timeout:12000});
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('.productos-page').waitFor({timeout:20000});
    const refresco=page.waitForResponse(r=>r.url().includes('/api/productos') && r.status()===200,{timeout:20000});
    await page.getByRole('button',{name:'Actualizar módulo actual'}).click();
    await refresco;
    await page.screenshot({path:'evidencias-dashboard/13_Menu_areas_directas.png',fullPage:true});
  });

  await paso('El navegador mantiene la ruta de los botones GymDash y de los módulos Mallqui',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    await abrirModuloMallqui('Productos');
    await page.waitForURL(url=>url.searchParams.get('modulo')==='productos',{timeout:15000});
    const menu=page.locator('.mg-focus-sidebar');
    await menu.getByRole('button',{name:'Usuarios',exact:true}).click();
    await page.waitForURL(url=>url.searchParams.get('modulo')==='clientes',{timeout:15000});
    await abrirModuloMallqui('Pagos');
    await page.waitForURL(url=>url.searchParams.get('modulo')==='pagos',{timeout:15000});
    await page.goBack({waitUntil:'domcontentloaded'});
    await page.waitForURL(url=>url.searchParams.get('modulo')==='clientes',{timeout:15000});
    await page.goBack({waitUntil:'domcontentloaded'});
    await page.waitForURL(url=>url.searchParams.get('modulo')==='productos',{timeout:15000});
    await page.locator('.productos-page').waitFor({timeout:20000});
    await page.screenshot({path:'evidencias-dashboard/41_Botones_y_rutas_reales.png',fullPage:true});
  });

  await paso('Reservas es legible y no repite cabeceras ni botones de adorno',async()=>{
    await page.goto(base+'/admin?modulo=reservas',{waitUntil:'domcontentloaded'});
    const pantalla=page.locator('.mg-reservas-ui');
    await pantalla.waitFor({timeout:20000});
    assert.equal(await page.locator('.mg-current-topbar h1').innerText(),'Reservas');
    assert.equal(await page.locator('.mg-module-shell-head').count(),0,
      'La pantalla repite un bloque con Volver a Inicio debajo de sus tareas.');
    assert.equal(await pantalla.locator('.admin-form-card .management-heading>span').count(),0,
      'El icono decorativo parece un botón sin acción.');
    assert.equal(await pantalla.locator('form select').count(),2);
    assert.equal(await pantalla.locator('form input[type="date"]').count(),1);
    assert.equal(await pantalla.getByRole('button',{name:'Registrar reserva'}).count(),1);
    assert.equal(await pantalla.locator('.mg-reserva-label').count(),3,'Deben verse los tres pasos para registrar.');
    await pantalla.locator('.mg-reservas-empty-state, .mg-reservas-lista').first().waitFor({timeout:15000});
    const tipos=await pantalla.evaluate(raiz=>{
      const fuente=(css)=>{const el=raiz.querySelector(css);return el?parseFloat(getComputedStyle(el).fontSize):0;};
      return {
        etiqueta:fuente('.admin-form-card form>label'),
        selector:fuente('.admin-form-card form select'),
        tabla:fuente('.admin-list-card .management-table td'),
        vacio:fuente('.mg-reservas-empty-state p'),
        titulo:fuente('.admin-form-card h2')
      };
    });
    assert.ok(tipos.etiqueta>=14 && tipos.selector>=15 && (tipos.tabla>=13 || tipos.vacio>=14) && tipos.titulo>=18,
      'Reservas contiene texto difícil de leer: '+JSON.stringify(tipos));
    const vacio=await pantalla.getByText('Aún no hay reservas',{exact:true}).count();
    if(vacio){
      assert.equal(await pantalla.locator('.management-table').count(),0,
        'Cuando no existen reservas no debe verse una tabla vacía con desplazamiento horizontal.');
      assert.equal(await pantalla.locator('.mg-reservas-lista').count(),0);
    }
    const menu=page.locator('.mg-focus-sidebar .mg-focus-nav-button').first();
    const tamanoMenu=await menu.evaluate(el=>({
      boton:parseFloat(getComputedStyle(el).fontSize),
      texto:parseFloat(getComputedStyle(el.querySelector('span:last-child')).fontSize),
      icono:parseFloat(getComputedStyle(el.querySelector('.mg-focus-nav-icon')).fontSize)
    }));
    assert.ok(tamanoMenu.boton>=14 && tamanoMenu.texto>=14 && tamanoMenu.icono>=20,
      'El texto REAL o los iconos del menú se ven pequeños: '+JSON.stringify(tamanoMenu));
    assert.equal(await pantalla.locator('details.mg-reserva-acciones').count(),await pantalla.locator('tbody tr:not(:has(.mg-reservas-vacio))').count());
    await page.screenshot({path:'evidencias-dashboard/43_Reservas_UI_UX_claro.png',fullPage:true,animations:'disabled'});
  });

  await paso('Reservas advierte el día equivocado y corrige la fecha antes de enviar a MySQL',async()=>{
    // Crear una clase real exclusivamente en la base temporal de GitHub Actions.
    const token=await page.evaluate(()=>localStorage.getItem('mallqui_token')||
      sessionStorage.getItem('mallqui_token'));
    assert.ok(token,'El test necesita la sesión temporal del administrador.');
    const nombre='Verificacion reservas miercoles CI';
    const nueva=await context.request.post(base+'/api/clases',{
      headers:{Authorization:'Bearer '+token,Accept:'application/json'},
      data:{nombre,dia_semana:'Miércoles',hora_inicio:'18:00',
        hora_fin:'19:00',cupo_maximo:12,estado:'Activo',id_entrenador:null}
    });
    assert.equal(nueva.status(),201,'Debe permitir crear una clase válida en MySQL temporal.');
    const creado=await nueva.json();
    assert.ok(Number(creado?.id_clase)>0,'No se obtuvo el id de clase persistida.');

    await page.goto(base+'/admin?modulo=reservas',{waitUntil:'domcontentloaded'});
    const clase=page.locator('select[name="resClase"]');
    await clase.waitFor({timeout:15000});
    await page.waitForFunction(nombreClase=>
      [...document.querySelectorAll('select[name="resClase"] option')]
        .some(op=>op.textContent?.includes(nombreClase)),
      nombre,{timeout:15000});
    const indice=await clase.locator('option').evaluateAll((options,nom)=>
      options.findIndex(op=>op.textContent?.includes(nom)),nombre);
    assert.ok(indice>0);
    await clase.selectOption({index:indice});
    const proximoMartes=new Date();
    proximoMartes.setUTCHours(12,0,0,0);
    const diasHastaMartes=(2-proximoMartes.getUTCDay()+7)%7||7;
    proximoMartes.setUTCDate(proximoMartes.getUTCDate()+diasHastaMartes);
    const fechaMartes=proximoMartes.toISOString().slice(0,10);
    await page.locator('input[name="resFecha"]').fill(fechaMartes);
    const advertencia=page.locator('.mg-reserva-fecha-invalida');
    await advertencia.waitFor({timeout:10000});
    assert.match(await advertencia.innerText(),/mi[eé]rcoles/i);
    assert.equal(await page.getByRole('button',{name:'Registrar reserva'}).isDisabled(),true);
    await advertencia.getByRole('button',{name:/Usar/}).click();
    await advertencia.waitFor({state:'hidden',timeout:10000});
    const corregida=await page.locator('input[name="resFecha"]').inputValue();
    assert.notEqual(corregida,fechaMartes,'El botón de corregir fecha debe cambiarla.');
    const dia=new Date(corregida+'T12:00:00Z').getUTCDay();
    assert.equal(dia,3,'La sugerencia debe corresponder al miércoles real.');
    await page.screenshot({path:'evidencias-dashboard/44_Reserva_fecha_validada.png',
      fullPage:true,animations:'disabled'});
  });

  await paso('El menú de GymDash es legible y Usuarios mantiene el acceso a Membresías',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-focus-sidebar');
    const tamanos=await menu.locator('.mg-focus-nav-button').evaluateAll(nodes=>
      nodes.map(el=>({
        ancho:el.getBoundingClientRect().width,
        texto:el.querySelector('span:last-child')?.getBoundingClientRect().width||0,
        fuente:parseFloat(getComputedStyle(el.querySelector('span:last-child')).fontSize),
        icono:el.querySelector('svg')?.getBoundingClientRect().width||0
      })));
    assert.ok(tamanos.every(x=>x.ancho>=170&&x.texto>=45&&x.fuente>=14&&x.icono>=20),
      'Botones del menú GymDash mal alineados: '+JSON.stringify(tamanos));
    await menu.getByRole('button',{name:'Usuarios',exact:true}).click();
    assert.equal(await page.locator('.mg-current-topbar h1').innerText(),'Usuarios');
    await abrirModuloMallqui('Por vencer');
    await page.waitForURL(url=>url.searchParams.get('modulo')==='renovaciones',{timeout:15000});
    assert.ok((await page.locator('.mg-current-workspace').innerText()).length>20);
    await page.screenshot({path:'evidencias-dashboard/43_Usuarios_GymDash_y_modulos.png',fullPage:true,animations:'disabled'});
  });

  await paso('Centro de aplicaciones tiene seis tareas y 41 módulos accesibles sin duplicar pestañas',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-clear-navigation');
    await elegirModulo(menu,'aplicaciones');
    const apps=page.locator('app-admin-applications');
    await apps.waitFor({timeout:15000});
    assert.equal(await page.locator('.mg-module-shell-head').count(),0,
      'Aplicaciones no necesita otra cabecera con estado y botón Inicio.');
    assert.equal(await apps.locator('.mg-app-overview').count(),0,
      'No repetir indicadores del dashboard dentro del directorio de módulos.');
    assert.equal(await apps.locator('.mg-app-tabs').count(),0,
      'No debe aparecer una segunda barra de navegación con cinco pestañas.');
    assert.equal(await apps.locator('.mg-app-header-actions').count(),0,
      'El módulo no debe repetir los botones Inicio y Actualizar.');
    assert.equal(await apps.locator('.mg-app-grid .mg-app-tile').count(),6,
      'Solo mostrar seis tareas complementarias al entrar.');
    await page.screenshot({
      path:'evidencias-dashboard/39_Centro_aplicaciones_seis_tareas.png',
      fullPage:true,animations:'disabled'
    });
    const buscar=apps.getByRole('searchbox',{name:'Buscar aplicaciones'});
    await buscar.fill('nutrición');
    assert.equal(await apps.locator('.mg-app-grid .mg-app-tile').count(),1,
      'Buscar una función debe permitir encontrar un módulo que no es frecuente.');
    await buscar.fill('');
    await apps.locator('.mg-app-directory-toggle').click();
    assert.equal(await apps.locator('.mg-app-grid .mg-app-tile').count(),41,
      'El directorio completo conserva los 44 destinos al expandirse.');
    await apps.locator('.mg-app-directory-toggle').click();
    assert.equal(await apps.locator('.mg-app-grid .mg-app-tile').count(),6);
  });

  await paso('Actualizar global recarga las tareas reales del servidor',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-clear-navigation');
    await elegirModulo(menu,'tareas-admin');
    await page.locator('app-admin-applications .mg-app-kanban').waitFor({timeout:15000});
    const respuesta=page.waitForResponse(r=>r.url().includes('/api/admin-gym-registros/tareas')
      && r.request().method()==='GET',{timeout:25000});
    await page.getByRole('button',{name:'Actualizar módulo actual'}).click();
    assert.equal((await respuesta).status(),200);
    assert.equal(await page.locator('app-admin-applications .mg-app-header-actions').count(),0);
  });

  await paso('Búsqueda sencilla lleva a la pantalla correcta sin abrir submenús',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    // La búsqueda global original se conserva en los módulos adicionales,
    // que siguen accesibles desde el perfil.
    await abrirModuloMallqui('Productos');
    const buscador=page.getByRole('textbox',{name:'Buscar módulo del panel'});
    await buscador.waitFor({state:'visible',timeout:10000});
    await buscador.fill('inventario');
    const resultados=page.locator('.mg-mantis-search-results');
    await resultados.waitFor({timeout:10000});
    assert.equal(await resultados.getByRole('option').first().innerText().then(t=>/inventario/i.test(t)),true,
      'Inventario debe aparecer antes que Ventas cuando se escribe inventario.');
    await buscador.press('Enter');
    assert.equal(await page.locator('.mg-current-topbar h1').innerText(),'Stock',
      'Productos abre el catálogo; Stock abre el inventario sin mezclar funciones.');
    assert.equal(await page.locator('.mg-nav-advanced-content').count(),0,
      'La búsqueda no debe abrir menús laterales adicionales.');
    assert.equal(await page.locator('.mg-mantis-breadcrumb').count(),0,
      'No debe repetirse la ruta del módulo en varias cabeceras.');
    assert.match(await page.locator('.mg-task-location').innerText(),/Inicio.*Productos.*Stock/,
      'El administrador necesita saber en qué área y función está.');
    await page.locator('.mg-role-task-guide .mg-task-return').click();
    assert.equal(await page.locator('.mg-current-topbar h1').innerText(),'Dashboard',
      'El botón Volver a Inicio debe funcionar desde Stock.');
  });

  await paso('Configuración GymDash mantiene ajustes y herramientas originales',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-focus-sidebar');
    await menu.getByRole('button',{name:'Configuración',exact:true}).click();
    const configuracion=page.locator('.config-page');
    await configuracion.waitFor({timeout:15000});
    await configuracion.getByRole('tab',{name:'Avanzado'}).click();
    await configuracion.getByRole('button',{name:'Mostrar herramientas adicionales'}).click();
    for(const herramienta of ['Gestionar respaldos','Diagnóstico avanzado']){
      await configuracion.getByRole('button',{name:herramienta}).waitFor({timeout:20000});
    }
    await configuracion.getByRole('button',{name:'Gestionar respaldos'}).click();
    await page.locator('.mg-maintenance-grid').waitFor({timeout:15000});
    assert.match(await page.locator('.mg-current-topbar h1').innerText(),/Respaldo|mantenimiento/i);
    await menu.getByRole('button',{name:'Configuración',exact:true}).click();
    await configuracion.waitFor({timeout:15000});
    await page.screenshot({path:'evidencias-dashboard/21_Configuracion_sin_modulos_duplicados.png',fullPage:true,animations:'disabled'});
  });

  await paso('Las seis áreas originales conservan acceso desde el perfil',async()=>{
    const areas=[
      {nombre:'Socios',tarea:'Membresías',destino:'membresias'},
      {nombre:'Clases y reservas',tarea:'Clases',destino:'clases'},
      {nombre:'Productos',tarea:'Stock',destino:'inventario'},
      {nombre:'Ventas y caja',tarea:'Caja',destino:'caja'},
      {nombre:'Atención al socio',tarea:'Consultas',destino:'soporte'},
      {nombre:'Administración',tarea:'Usuarios',destino:'usuarios'}
    ];
    for(const area of areas){
      await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
      await abrirModuloMallqui(area.tarea);
      await page.waitForURL(url=>url.searchParams.get('modulo')===area.destino,{timeout:15000});
      const contenido=(await page.locator('.mg-current-workspace').innerText()).trim();
      assert.ok(contenido.length>30,area.nombre+': no se abrió '+area.tarea);
    }
  });

  await paso('Las 43 funciones administrativas reconocidas abren contenido real sin errores JavaScript',async()=>{
    const ids=["clientes","membresias","pagos","renovaciones","documentos-socio","progreso-fisico","reservas","clases","seguimiento","entrenador","nutricion","productos","categorias","proveedores","compras","inventario","kardex","equipos","ventas","historial-ventas","caja","gastos","ingresos","facturas","salarios","soporte","comunicacion","opiniones","eventos","galeria","noticias","reportes-admin","reporte-asistencias","usuarios","auditoria","configuracion","mantenimiento-sistema","verificacion-efsrt","calendario-admin","tareas-admin","tablas-admin","aplicaciones","componentes-ui"];
    assert.equal(ids.length,43);
    assert.equal(new Set(ids).size,43);
    const fallos=[];
    const js=e=>fallos.push('JavaScript: '+e.message);
    page.on('pageerror',js);
    try{
      for(const id of ids){
        await elegirModulo(null,id);
        const titulo=(await page.locator('.mg-current-topbar h1').innerText()).trim();
        assert.ok(titulo && titulo!=='Inicio','La función '+id+' no abre su vista.');
        const cuerpo=(await page.locator('.mg-current-workspace').innerText()).trim();
        assert.ok(cuerpo.length>20,'La función '+id+' no muestra contenido útil.');
      }
      assert.equal(fallos.length,0,'Errores de interfaz: '+fallos.join(' | '));
    }finally{page.off('pageerror',js);}
    await page.screenshot({path:'evidencias-dashboard/36_43_Modulos_Navegacion_Revisada.png',
      fullPage:true,animations:'disabled'});
  });

  await paso('Gastos no inventa cierres ni permite egresos sin caja verificada',async()=>{
    await page.goto(base+'/gastos',{waitUntil:'domcontentloaded'});
    await page.locator('.mg-current-topbar h1').waitFor({timeout:20000});
    await page.locator('.mg-current-workspace').waitFor({timeout:20000});
    // La pantalla primero muestra "Consultando"; no confundir ese estado
    // temporal con un error de caja ni capturarlo como resultado final.
    await page.locator('.expense-fetch-note').waitFor({state:'hidden',timeout:25000});
    const error=await page.locator('.expense-fetch-note').count();
    assert.equal(error,0,'La consulta a MySQL para Gastos debe funcionar.');
    const bloque=page.locator('.operation-locked-state');
    if(await bloque.count()){
      const texto=await bloque.innerText();
      assert.match(texto,/caja abierta|estado actual no coinciden/i);
      const titulo=await bloque.locator('.operation-locked-side h3').innerText();
      assert.ok(titulo!=='Caja #','La última caja no puede mostrar un número vacío.');
    }
    await page.screenshot({
      path:'evidencias-dashboard/31_Gastos_estado_caja_real.png',
      fullPage:true,animations:'disabled'
    });
  });

  await paso('Configuración guarda en MySQL y sincroniza el portal real',async()=>{
    await page.goto(base+'/configuracion',{waitUntil:'domcontentloaded'});
    const config=page.locator('.config-page');
    await config.locator('textarea[name=cfg_frase]').waitFor({timeout:25000});
    const mensaje='Mallqui Gym - información verificada en la prueba de integración';
    await config.locator('textarea[name=cfg_frase]').fill(mensaje);
    const [guardado]=await Promise.all([
      page.waitForResponse(r=>r.url().includes('/api/configuracion') && r.request().method()==='PUT',{timeout:25000}),
      config.locator('.config-business .gd-config-save-button').click()
    ]);
    assert.equal(guardado.status(),200,'Laravel debe confirmar que la configuración fue guardada.');
    await page.reload({waitUntil:'domcontentloaded'});
    await config.locator('textarea[name=cfg_frase]').waitFor({timeout:25000});
    assert.equal(await config.locator('textarea[name=cfg_frase]').inputValue(),mensaje,
      'La configuración debe conservarse después de actualizar el navegador.');
    const respuesta=await context.request.get(base+'/api/informacion-gym');
    assert.equal(respuesta.status(),200);
    const info=await respuesta.json();
    assert.equal(info.frase_publicitaria,mensaje,
      'La portada del usuario debe recibir los mismos datos guardados por el administrador.');
    assert.equal(await config.locator('.config-fetch-status.warning').count(),0);
    await page.screenshot({
      path:'evidencias-dashboard/32_Configuracion_persistida_en_MySQL.png',
      fullPage:true,animations:'disabled'
    });
  });

  await paso('Configuración conserva cinco pestañas sin API y no guarda datos ficticios',async()=>{
    let intercepciones=0;
    await page.route('**/api/configuracion**',async route=>{
      if(route.request().method()==='GET'){
        intercepciones++;
        await route.fulfill({status:503,contentType:'application/json',
          body:JSON.stringify({codigo:'CONFIGURACION_TABLA_AUSENTE',
            mensaje:'Falta la tabla configuracion_sistema',configuracion:null})});
      }else await route.continue();
    });
    await page.goto(base+'/configuracion',{waitUntil:'domcontentloaded'});
    const config=page.locator('.config-page');
    await config.locator('.config-fetch-status.warning').waitFor({timeout:25000});
    assert.ok(intercepciones>0,'Debe interceptarse la consulta real de configuración.');
    await config.getByText('Información del Gimnasio',{exact:true}).waitFor({timeout:15000});
    assert.equal(await config.locator('.config-business .gd-config-save-button').isDisabled(),true);
    for(const nombre of ['General','Notificaciones','Seguridad','Facturación','Avanzado']){
      const tab=config.getByRole('tab',{name:nombre,exact:true});
      await tab.click();
      assert.equal(await tab.getAttribute('aria-selected'),'true');
    }
    assert.match(await config.locator('.config-fetch-status.warning').innerText(),/Falta la tabla/);
    await page.screenshot({path:'evidencias-dashboard/34_Configuracion_opciones_sin_conexion.png',
      fullPage:true,animations:'disabled'});
    await page.unroute('**/api/configuracion**');
    // El error 503 fue simulado a propósito; no registrarlo como falla real del servidor.
    for(let i=incidencias.length-1;i>=0;i--){
      if(incidencias[i].tipo==='api' && incidencias[i].detalle==='HTTP 503'
          && incidencias[i].url.includes('/api/configuracion')) incidencias.splice(i,1);
    }
  });

  await paso('Ventas y caja conserva Historial y Gastos sin botones repetidos',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    // Las áreas heredadas se conservan bajo Perfil > Otras funciones.
    await abrirModuloMallqui('Vender');
    await page.waitForURL(url=>url.searchParams.get('modulo')==='ventas',{timeout:15000});
    const tabs=page.locator('.mg-focus-task-tabs');
    assert.equal(await tabs.getByRole('button',{name:'Historial',exact:true}).count(),1);
    assert.equal(await tabs.getByRole('button',{name:'Gastos',exact:true}).count(),1);
    await tabs.getByRole('button',{name:'Gastos',exact:true}).click();
    await page.waitForURL(url=>url.searchParams.get('modulo')==='gastos',{timeout:15000});
    assert.equal(await page.locator('.mg-current-topbar h1').innerText(),'Gastos');
    assert.equal(await tabs.getByRole('button',{name:'Gastos',exact:true}).getAttribute('aria-current'),'page');
    await page.screenshot({path:'evidencias-dashboard/35_Menu_finanzas_sin_duplicados.png',
      fullPage:true,animations:'disabled'});
  });

  await paso('Si falla MySQL no muestra tablas vacías como si fueran datos reales',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-clear-navigation');
    let peticionesFallidas=0;
    await page.route('**/api/admin-gym-registros/equipos*',ruta=>{
      peticionesFallidas++;
      return ruta.fulfill({status:200,contentType:'application/json',body:'respuesta-json-incorrecta'});
    });
    try {
        await elegirModulo(menu,'equipos');
      const zona=page.locator('app-admin-gym-suite');
      await zona.locator('.mg-suite-network-error').waitFor({timeout:15000});
      assert.ok(peticionesFallidas>=1,'La falla simulada debe interceptar la consulta real del módulo.');
      assert.equal(await zona.locator('.cf-suite-complete').count(),0,
        'Una consulta fallida no puede aparecer como lista vacía de equipos.');
      await page.unroute('**/api/admin-gym-registros/equipos*');
      const respuesta=page.waitForResponse(r=>r.url().includes('/api/admin-gym-registros/equipos')
        && r.request().method()==='GET',{timeout:25000});
      await zona.getByRole('button',{name:'Reintentar carga'}).click();
      assert.equal((await respuesta).status(),200);
      await zona.locator('.cf-suite-complete').waitFor({timeout:15000});
      assert.equal(await zona.locator('.mg-suite-network-error').count(),0);
    } finally {
      await page.unroute('**/api/admin-gym-registros/equipos*');
    }
  });

  await paso('Galería guarda una imagen local y la muestra tras recargar la base',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-clear-navigation');
    await elegirModulo(menu,'galeria');
    const zona=page.locator('app-admin-gym-suite');
    await zona.getByRole('button',{name:/Subir Imagen/}).first().waitFor({timeout:15000});
    await zona.getByRole('button',{name:/Subir Imagen/}).first().click();
    const modal=zona.locator('.gym-suite-modal');
    await modal.locator('input[name="titulo"]').fill('Foto local temporal E2E');
    await modal.locator('select[name="categoria"]').selectOption('Eventos');
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC','base64');
    const subida=page.waitForResponse(r=>r.url().includes('/api/admin-gym-registros/galeria/imagen')
      && r.request().method()==='POST',{timeout:25000});
    await modal.locator('input[type="file"]').setInputFiles({
      name:'foto-galeria-e2e.png',mimeType:'image/png',buffer:png
    });
    const subidaR=await subida;
    assert.equal(subidaR.status(),201,'Laravel debe conservar la imagen en uploads locales.');
    const archivo=await subidaR.json();
    assert.match(archivo.imagen_url,/^\/uploads\/admin-gym\//);
    await modal.locator('img').waitFor({timeout:15000});
    const creando=page.waitForResponse(r=>r.url().endsWith('/api/admin-gym-registros/galeria')
      && r.request().method()==='POST',{timeout:20000});
    await modal.getByRole('button',{name:'Crear',exact:true}).click();
    assert.equal((await creando).status(),201);
    await page.reload({waitUntil:'domcontentloaded'});
    // Cambiar de sección no modifica /admin; tras recargar se debe volver a abrir Galería.
    const menuRecargado=page.locator('.mg-clear-navigation');
    await elegirModulo(menuRecargado,'galeria');
    const gallery=page.locator('app-admin-gym-suite');
    const foto=gallery.locator('.cf-suite-gallery article').filter({hasText:'Foto local temporal E2E'});
    await foto.waitFor({timeout:20000});
    const imagen=foto.locator('img');
    assert.equal(await imagen.getAttribute('src'),archivo.imagen_url,
      'La URL guardada debe seguir siendo local después de recargar.');
    assert.equal(await imagen.evaluate(img=>img.complete && img.naturalWidth>0),true,
      'La imagen local debe cargar sin servicio externo.');
    const filtros=gallery.locator('.cf-suite-gallery-filter');
    await filtros.getByRole('button',{name:'Eventos'}).click();
    assert.equal(await gallery.locator('.cf-suite-gallery article').filter({hasText:'Foto local temporal E2E'}).count(),1,
      'La foto guardada en Eventos debe aparecer al activar esa categoría.');
    await filtros.getByRole('button',{name:'Entrenamiento'}).click();
    assert.equal(await gallery.locator('.cf-suite-gallery article').filter({hasText:'Foto local temporal E2E'}).count(),0,
      'Una foto de Eventos no debe confundirse con Entrenamiento.');
    await filtros.getByRole('button',{name:'Todos'}).click();
    await foto.getByRole('button',{name:'Editar imagen'}).click();
    page.once('dialog',dialog=>dialog.accept());
    const eliminando=page.waitForResponse(r=>r.url().includes('/api/admin-gym-registros/galeria/')
      && r.request().method()==='DELETE',{timeout:20000});
    await gallery.getByRole('button',{name:'Eliminar registro'}).click();
    assert.equal((await eliminando).status(),200);
    assert.equal(await gallery.locator('.cf-suite-gallery article')
      .filter({hasText:'Foto local temporal E2E'}).count(),0);
  });

  await paso('Nutrición crea, edita y elimina planes; error de guardado mantiene el formulario',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-clear-navigation');
    await elegirModulo(menu,'nutricion');
    const zona=page.locator('app-admin-gym-suite');
    await zona.getByRole('button',{name:/Nuevo plan/}).waitFor({timeout:15000});
    await zona.getByRole('button',{name:/Nuevo plan/}).click();
    const modal=zona.locator('.gym-suite-modal');
    await modal.locator('input[name="titulo"]').fill('Plan temporal de nutrición');
    await modal.locator('input[name="subtitulo"]').fill('Seguimiento de socio en base temporal');
    await modal.locator('input[name="fecha"]').fill('2026-11-19');
    await page.route('**/api/admin-gym-registros/nutricion',ruta=>{
      if(ruta.request().method()==='POST')return ruta.fulfill({
        status:422,contentType:'application/json',
        body:JSON.stringify({message:'Error de validación simulado',errors:{titulo:['Revisar nombre']}})
      });
      return ruta.continue();
    });
    await modal.getByRole('button',{name:'Crear',exact:true}).click();
    await zona.getByRole('alert').filter({hasText:'Error de validación simulado'})
      .waitFor({timeout:10000});
    assert.equal(await modal.isVisible(),true,
      'El formulario no puede ocultarse después de un error al guardar.');
    assert.equal(await zona.locator('.mg-suite-network-error').count(),0,
      'Un error de formulario no debe confundirse con caída de MySQL.');
    await page.unroute('**/api/admin-gym-registros/nutricion');

    const crear=page.waitForResponse(r=>r.url().endsWith('/api/admin-gym-registros/nutricion')
      && r.request().method()==='POST',{timeout:20000});
    await modal.getByRole('button',{name:'Crear',exact:true}).click();
    assert.equal((await crear).status(),201);
    const fila=zona.locator('.gym-suite-table tbody tr').filter({hasText:'Plan temporal de nutrición'});
    await fila.waitFor({timeout:15000});
    await fila.getByRole('button',{name:'Editar'}).click();
    await modal.locator('input[name="titulo"]').fill('Plan nutricional corregido');
    const editar=page.waitForResponse(r=>r.url().includes('/api/admin-gym-registros/nutricion/')
      && r.request().method()==='PUT',{timeout:20000});
    await modal.getByRole('button',{name:'Guardar Cambios'}).click();
    assert.equal((await editar).status(),200);
    const actualizada=zona.locator('.gym-suite-table tbody tr').filter({hasText:'Plan nutricional corregido'});
    await actualizada.waitFor({timeout:15000});
    await actualizada.getByRole('button',{name:'Editar'}).click();
    page.once('dialog',dialog=>dialog.accept());
    const eliminar=page.waitForResponse(r=>r.url().includes('/api/admin-gym-registros/nutricion/')
      && r.request().method()==='DELETE',{timeout:20000});
    await modal.getByRole('button',{name:'Eliminar registro'}).click();
    assert.equal((await eliminar).status(),200);
    assert.equal(await zona.locator('.gym-suite-table tbody tr')
      .filter({hasText:'Plan nutricional corregido'}).count(),0);
  });

  await paso('Ingresos abre datos confirmados de MySQL y exporta el informe correcto',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-clear-navigation');
    const respuesta=page.waitForResponse(r=>r.url().includes('/api/reportes/ingresos') && r.request().method()==='GET',{timeout:25000});
    await elegirModulo(menu,'ingresos');
    const estado=await respuesta;
    assert.equal(estado.status(),200,'La API de ingresos debe responder desde MySQL.');
    const reporte=await estado.json();
    await page.locator('.cf-suite-income-cards').waitFor({timeout:20000});
    assert.equal(await page.locator('.gym-suite [role="alert"]').count(),0,
      'El informe financiero no debe presentar errores de datos.');
    const boton=page.getByRole('button',{name:'Exportar ingresos reales'});
    assert.equal(await boton.isDisabled(),false);
    const descargando=page.waitForEvent('download',{timeout:12000});
    await boton.click();
    const descarga=await descargando;
    assert.match(descarga.suggestedFilename(),/mallqui-ingresos-confirmados-\d{4}-\d{2}-\d{2}\.csv/,
      'El botón exporta el informe financiero, no los registros manuales.');
    assert.equal(Array.isArray(reporte.por_mes),true);
  });

  await paso('Salarios permite crear, filtrar por fecha real y eliminar confirmando',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const menu=page.locator('.mg-clear-navigation');
    await elegirModulo(menu,'salarios');
    const planilla=page.locator('app-admin-gym-suite');
    await planilla.getByRole('button',{name:/Agregar Salario/}).waitFor({timeout:20000});
    const nombre='Nómina temporal de prueba E2E';
    const fecha=new Date().toISOString().slice(0,10);
    const mes=fecha.slice(0,7);
    await planilla.getByRole('button',{name:/Agregar Salario/}).click();
    const modal=planilla.locator('.gym-suite-modal');
    await modal.locator('input[name="titulo"]').fill(nombre);
    await modal.locator('input[name="subtitulo"]').fill('Prueba en base temporal');
    await modal.locator('input[name="fecha"]').fill(fecha);
    await modal.locator('input[name="monto"]').fill('135.50');
    const creando=page.waitForResponse(r=>r.url().endsWith('/api/admin-gym-registros/salarios')
      && r.request().method()==='POST',{timeout:20000});
    await modal.getByRole('button',{name:'Crear',exact:true}).click();
    assert.equal((await creando).status(),201);
    const periodo=planilla.getByRole('combobox',{name:'Filtrar salarios por mes'});
    await periodo.locator('option[value="'+mes+'"]').waitFor({state:'attached',timeout:20000});
    await periodo.selectOption(mes);
    const fila=planilla.locator('.gym-suite-table tbody tr').filter({hasText:nombre});
    await fila.waitFor({timeout:15000});
    assert.match(await fila.innerText(),/135[.,]50/);
    await fila.getByRole('button',{name:'Editar'}).click();
    page.once('dialog',dialog=>dialog.accept());
    const eliminando=page.waitForResponse(r=>r.url().includes('/api/admin-gym-registros/salarios/')
      && r.request().method()==='DELETE',{timeout:20000});
    await planilla.getByRole('button',{name:'Eliminar registro'}).click();
    assert.equal((await eliminando).status(),200);
    // El DELETE confirma persistencia, pero Angular actualiza el listado
    // en el siguiente ciclo: no comprobar count() antes de renderizar.
    await fila.waitFor({state:'detached',timeout:15000});
    assert.equal(await planilla.locator('.gym-suite-table tbody tr').filter({hasText:nombre}).count(),0);
    await page.screenshot({path:'evidencias-dashboard/38_Salarios_filtro_y_CRUD_real.png',
      fullPage:true,animations:'disabled'});
  });

  await paso('Inicio EFSRT conserva indicadores y tres gráficos sin acciones duplicadas',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const inicio=page.locator('.mg-efsrt-dashboard');
    await inicio.waitFor({timeout:15000});
    // GymDash consulta indicadores sin la antigua banda "Comprobando conexión".
    // Su existencia y el estado de cada dato se comprueban por las tarjetas reales.
    await inicio.locator('.mg-efsrt-kpis article').first().waitFor({state:'visible',timeout:25000});
    assert.equal(await inicio.locator('.mg-efsrt-actions>button').count(),0,
      'El inicio no debe duplicar los accesos del menú lateral.');
    assert.equal(await inicio.locator('.mg-efsrt-kpis article').count(),4,
      'Los cuatro indicadores de MySQL se conservan en el resumen.');
    assert.equal(await inicio.locator('.mg-efsrt-work').count(),0,
      'El bloque antiguo de seis accesos no puede reaparecer.');
    assert.equal(await page.locator('.mg-module-tabs').count(),0,'Las pestañas antiguas repiten el menú.');
    await inicio.locator('.mg-premium-analytics').waitFor({timeout:12000});
    assert.equal(await inicio.locator('.mg-premium-analytics-grid .mg-premium-card').count(),3,
      'Inicio debe mostrar tres gráficos alimentados por MySQL.');
    assert.equal(await page.locator('.mg-focus-sidebar .mg-focus-nav-button').count(),7);
    assert.equal(await page.locator('.mg-focus-sidebar .mg-simple-group').count(),0);
    // En GymDash, Figma coloca Actividad/Próximos Eventos antes de gráficos.
    const kpiCaja=await inicio.locator('.mg-efsrt-kpis').boundingBox();
    const eventosCaja=await inicio.locator('.gd-live-feed').boundingBox();
    const graficosCaja=await inicio.locator('.mg-efsrt-charts-first').boundingBox();
    assert.ok(kpiCaja && eventosCaja && graficosCaja
      && eventosCaja.y > kpiCaja.y
      && graficosCaja.y > eventosCaja.y,
      'GymDash muestra cuatro KPI, luego actividad/eventos y después los gráficos existentes.');
    await page.screenshot({
      path:'evidencias-dashboard/17_Inicio_EFSRT_Simplificado.png',
      fullPage:true,animations:'disabled'
    });
    const analisis=await inicio.locator('.mg-premium-analytics').innerText();
    assert.ok(analisis.includes('Ingresos'),'Los gráficos deben mostrar ingresos reales.');
    await page.screenshot({path:'evidencias-dashboard/33_Graficos_visibles_en_el_inicio.png',
      fullPage:true,animations:'disabled'});
    assert.equal(await inicio.locator('.mg-efsrt-optional-toggle').count(),0,
      'La analítica visible no necesita otro botón para descubrirla.');
    assert.equal(await inicio.locator('.mg-premium-analytics-grid .mg-premium-card').count(),3);
    const atajosInicio=inicio.locator('.mg-home-shortcuts .mg-first-step');
    assert.equal(await atajosInicio.count(),3,
      'Inicio debe tener solo tres accesos útiles: Socios, Membresías y Reservas.');
    assert.deepEqual(await atajosInicio.evaluateAll(botones=>
      botones.map(boton=>boton.getAttribute('aria-label'))),
      ['Abrir Socios para registrar y consultar','Abrir Membresías para consultar vigencia y pagos','Abrir Reservas para consultar clases y horarios'],
      'Los accesos de Inicio deben explicar su destino y la tarea disponible.');
    assert.equal(await inicio.locator('.mg-home-shortcuts button').count(),3,
      'El bloque de accesos rápidos debe conservar sus tres botones.');
    assert.equal(await inicio.getByRole('button',{name:'Pagos y SUNAT',exact:true}).count(),0,
      'El acceso de Facturación no debe duplicarse en la cabecera.');

    // Comprobar hover en navegador: valores visibles y cifras recibidas
    // de Laravel; no hay series falsas ni dependencia de bibliotecas externas.
    const curva=inicio.locator('.mg-revenue-canvas svg');
    await curva.waitFor({timeout:15000});
    assert.equal(await inicio.locator('.mg-revenue-dot').count(),6,
      'El gráfico debe representar seis meses reales.');
    await curva.hover({position:{x:150,y:80}});
    const ingresoHover=inicio.locator('.mg-revenue-tooltip');
    await ingresoHover.waitFor({timeout:6000});
    assert.match(await ingresoHover.innerText(),/S\/\s*[\d,.]+/,
      'Al apuntar los ingresos debe mostrarse su importe exacto.');
    await page.screenshot({
      path:'evidencias-dashboard/33b_Ingresos_tooltip_activado.png',
      fullPage:false,animations:'disabled'
    });
    const primeraBarra=inicio.locator('.mg-real-day').first();
    await primeraBarra.hover();
    await inicio.locator('.mg-bar-tooltip').waitFor({timeout:6000});
    assert.match(await inicio.locator('.mg-bar-tooltip').innerText(),/asistencia/i,
      'Al señalar cada día debe mostrarse su número de asistencias.');
    await inicio.locator('.mg-operation-legend-row').nth(1).hover();
    const countReserva=(await inicio.locator('.mg-operation-legend-row').nth(1).locator('b').innerText()).trim();
    const countCentro=(await inicio.locator('.mg-operations-center strong').innerText()).trim();
    assert.equal(countCentro,countReserva,
      'El anillo no mostró la misma cantidad real de reservas que la leyenda.');
    await page.screenshot({
      path:'evidencias-dashboard/33c_Graficas_interactivas_MySQL.png',
      fullPage:false,animations:'disabled'
    });
    await page.goto(base+'/reportes',{waitUntil:'domcontentloaded'});
    const herramientas=page.locator('.mg-advanced-tools-shell');
    await herramientas.waitFor({timeout:15000});
    await herramientas.getByRole('button',{name:'Abrir detalle'}).click();
    assert.equal(await herramientas.locator('app-admin-dashboard-tools').count(),1,
      'Las funciones de análisis avanzado no se borran, se trasladan a Reportes.');
  });

  await paso('Pagos y SUNAT abre el historial de cobros y el de ventas', async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    await page.locator('.gd-figma-nav').getByRole('button',{name:'Configuración'}).click();
    await page.getByRole('tab',{name:'Facturación'}).click();
    await page.getByRole('button',{name:'Pagos y SUNAT',exact:true}).click();
    await page.getByRole('heading',{name:'Historial de pagos de membresías',exact:true}).waitFor();
    await page.getByRole('button',{name:'Comprobantes de ventas',exact:true}).click();
    await page.locator('.admin-list-card h2').filter({hasText:'Historial de ventas'}).first().waitFor();
  });

  await paso('Formulario de socios en la página, sin oscurecer ni duplicar scroll',async()=>{
    await page.goto(base+'/clientes',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:/Agregar Socio/i}).first().click();
    const area=page.locator('.client-editor-workspace');
    await area.waitFor({timeout:10000});
    assert.equal(await page.locator('.client-editor-backdrop').count(),0,
      'No debe seguir existiendo el modal que tapa la página.');
    assert.equal(await page.locator('.clients-v3-shell').count(),0,
      'La tabla de socios debe ocultarse al editar, para evitar doble interfaz.');
    const geometria=await area.locator('.client-editor-panel').evaluate(el=>{
      const style=getComputedStyle(el);
      const formulario=el.querySelector('.client-editor-form');
      return {
        ancho:el.getBoundingClientRect().width,
        alto:el.getBoundingClientRect().height,
        alturaTexto:parseFloat(getComputedStyle(el.querySelector('input[name=dni]')).fontSize),
        panelOverflow:style.overflowY,
        formularioOverflow:getComputedStyle(formulario).overflowY,
        posicion:style.position
      };
    });
    assert.ok(geometria.ancho>=650,'Formulario pequeño: '+JSON.stringify(geometria));
    assert.ok(geometria.alturaTexto>=14,'Texto aún demasiado pequeño');
    assert.notEqual(geometria.formularioOverflow,'auto','El formulario no debe tener segundo scroll');
    assert.notEqual(geometria.panelOverflow,'auto','El panel no debe tener segundo scroll');
    await page.screenshot({path:'evidencias-dashboard/14_Registrar_Socio_sin_drawer.png',fullPage:true,animations:'disabled'});
    await area.getByRole('button',{name:/Volver a la lista de socios/}).click();
    assert.equal(await area.count(),0,'El botón Volver debe cerrar el formulario.');
    await page.locator('.clients-v3-shell').waitFor({timeout:10000});
  });

  await paso('Registrar socio desde nueva interfaz y verificar MySQL al recargar',async()=>{
    await page.goto(base+'/clientes',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:/Agregar Socio/i}).first().click();
    const form=page.locator('.client-editor-workspace form.client-editor-form');
    await form.waitFor({timeout:10000});
    await form.locator('input[name=dni]').fill('88776655');
    await form.locator('input[name=nombres]').fill('Prueba');
    await form.locator('input[name=apellidos]').fill('Interfaz Mallqui');
    await form.locator('input[name=telefono]').fill('987654321');
    await form.locator('input[name=correo]').fill('interfaz-ci@example.test');
    // El input real está oculto visualmente dentro del switch.
    // Interactuar con la etiqueta visible, como hace el usuario.
    if (await form.locator('input[name=crear_acceso]').isChecked()) {
      await form.locator('label.client-editor-switch').click();
    }
    assert.equal(await form.locator('input[name=crear_acceso]').isChecked(),false,
      'El botón Crear cuenta debe poder desactivarse desde el switch visible.');
    await form.locator('button.save').click();
    await page.waitForFunction(()=>
      Boolean(document.querySelector('.mg-top-greeting h1')?.textContent?.includes('Membresías')),
      null,{timeout:25000}
    );
    await page.goto(base+'/clientes',{waitUntil:'domcontentloaded'});
    const tabla=page.locator('.clients-v3-shell');
    await tabla.waitFor({timeout:15000});
    await page.locator('.clients-v3-shell').getByText('Interfaz Mallqui',{exact:false}).first().waitFor({timeout:25000});
    await page.screenshot({path:'evidencias-dashboard/15_Socio_persistido_MySQL.png',fullPage:true});
  });

  await paso('Editar socio, guardar cambios y comprobar persistencia después de F5',async()=>{
    await page.goto(base+'/clientes',{waitUntil:'domcontentloaded'});
    const registro=page.locator('.gd-member-card').filter({hasText:'88776655'}).first();
    await registro.waitFor({timeout:18000});
    await registro.getByRole('button',{name:/Opciones de/}).click();
    await registro.getByRole('button',{name:'Editar información'}).click();
    const form=page.locator('.client-editor-workspace form.client-editor-form');
    await form.waitFor({timeout:12000});
    await form.locator('input[name=telefono]').fill('912345678');
    const confirmacion=page.waitForResponse(r=>
      /\/api\/clientes\/\d+/.test(new URL(r.url()).pathname)
      && ['PUT','PATCH'].includes(r.request().method()),{timeout:25000});
    await form.getByRole('button',{name:/Guardar cambios/}).click();
    const respuesta=await confirmacion;
    assert.equal(respuesta.status(),200,
      'La edición del socio debe actualizar MySQL sin error 500.');
    const datos=await respuesta.json();
    assert.equal(String(datos?.cliente?.telefono), '912345678',
      'Laravel debe devolver el teléfono ya guardado en la base.');

    await page.reload({waitUntil:'domcontentloaded'});
    const fila=page.locator('.gd-member-card').filter({hasText:'88776655'}).first();
    await fila.waitFor({timeout:20000});
    assert.match(await fila.innerText(),/912345678/,
      'El socio vuelve a mostrar el teléfono anterior después de F5.');
    await fila.getByRole('button',{name:/Opciones de/}).click();
    await fila.getByRole('button',{name:'Editar información'}).click();
    const editado=page.locator('.client-editor-workspace form.client-editor-form');
    await editado.waitFor({timeout:10000});
    assert.equal(await editado.locator('input[name=telefono]').inputValue(),'912345678',
      'Al volver a editar deben aparecer los cambios persistidos.');
    await page.screenshot({
      path:'evidencias-dashboard/42_Guardar_cambios_socio_recuperado_MySQL.png',
      fullPage:true,animations:'disabled'
    });
  });

  await paso('Registrar socio con acceso, autenticar al cliente y abrir su portal real',async()=>{
    const username='portal-cliente-e2e';
    const password='AccesoPortalTemporal2026!';
    await page.goto(base+'/clientes',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:/Agregar Socio/i}).first().click();
    const form=page.locator('.client-editor-workspace form.client-editor-form');
    await form.locator('input[name=dni]').fill('88776654');
    await form.locator('input[name=nombres]').fill('Cuenta');
    await form.locator('input[name=apellidos]').fill('Portal Verificado');
    await form.locator('input[name=telefono]').fill('987654321');
    await form.locator('input[name=correo]').fill('cuenta-portal-ci@example.test');
    if (!(await form.locator('input[name=crear_acceso]').isChecked())) {
      await form.locator('label.client-editor-switch').click();
    }
    assert.equal(await form.locator('input[name=crear_acceso]').isChecked(),true,
      'El interruptor visible debe activar la creación de acceso.');
    await form.locator('input[name=cliente_usuario]').fill(username);
    await form.locator('input[name=cliente_clave]').fill(password);
    assert.equal(await form.locator('button.save').isEnabled(),true);
    const respuesta=page.waitForResponse(r=>r.url().includes('/api/clientes')
      && r.request().method()==='POST',{timeout:25000});
    await form.locator('button.save').click();
    const creado=await respuesta;
    assert.equal(creado.status(),201,'El alta del socio y usuario debe persistir en MySQL.');
    const datos=await creado.json();
    assert.ok(Number(datos?.cliente?.id_cliente)>0,'Falta el id real del cliente.');
    await page.locator('.mg-new-client-access').waitFor({timeout:15000});
    assert.match(await page.locator('.mg-new-client-access').innerText(),/portal-cliente-e2e/);

    const contextoCliente=await browser.newContext({viewport:{width:1280,height:800},locale:'es-PE'});
    try{
      const clientePage=await contextoCliente.newPage();
      await ingresar(clientePage,username,password);
      await clientePage.waitForURL(url=>url.pathname==='/usuario',{timeout:25000});
      const autenticado=await clientePage.evaluate(async()=>{
        const token=localStorage.getItem('mallqui_token')||sessionStorage.getItem('mallqui_token');
        if(!token)return null;
        const respuesta=await fetch('/api/auth/me',{headers:{Authorization:'Bearer '+token}});
        return respuesta.ok ? respuesta.json() : null;
      });
      assert.equal(autenticado?.usuario?.rol,'Cliente','La sesión debe tener rol Cliente.');
      assert.equal(Number(autenticado?.usuario?.id_cliente),Number(datos.cliente.id_cliente),
        'El portal debe usar la ficha creada por administración.');
      // Probar los botones del cliente como persona real, no solo el token.
      await clientePage.locator('.mallqui-apex-home').waitFor({timeout:25000});
      // Requisito no funcional: el socio debe leer su panel sin desplazamiento lateral.
      await clientePage.setViewportSize({width:390,height:844});
      const anchoCliente=await clientePage.evaluate(()=>({
        ancho:innerWidth,documento:document.documentElement.scrollWidth,
        contenido:Boolean(document.querySelector('.member-main'))
      }));
      assert.ok(anchoCliente.documento<=anchoCliente.ancho+3,
        'El portal del socio se sale del ancho del celular: '+JSON.stringify(anchoCliente));
      assert.ok(anchoCliente.contenido,'La pantalla del socio no tiene contenido en celular.');
      await clientePage.screenshot({path:'evidencias-dashboard/52_Socio_celular_390px.png',fullPage:true,animations:'disabled'});
      await clientePage.setViewportSize({width:1280,height:800});
      const secciones=['Mis rutinas','Clases','Membresía','Inicio'];
      const destinos=['rutinas','clases','pagos','inicio'];
      for(let i=0;i<secciones.length;i++){
        await clientePage.locator('.mallqui-apex-menu').getByRole('button',{name:secciones[i],exact:true}).click();
        await clientePage.waitForFunction(modulo=>
          new URLSearchParams(location.search).get('modulo')===modulo,
          destinos[i],{timeout:15000});
        assert.ok(await clientePage.locator('.member-main').isVisible(),
          'La navegación del socio no abrió '+secciones[i]);
        if(destinos[i]!=='inicio'){
          assert.ok(await clientePage.locator('.member-task-return').isVisible(),
            'El socio no encuentra cómo regresar desde '+secciones[i]);
          assert.match(await clientePage.locator('.member-task-breadcrumb').innerText(),/Inicio/,
            'El socio no sabe en qué pantalla está.');
        }
      }

      // "No me hagas pensar": el socio ve su siguiente paso y un único botón.
      const guia=clientePage.locator('.mg-guide-simple');
      await guia.waitFor({timeout:15000});
      const contenido=await guia.innerText();
      assert.match(contenido,/TU SIGUIENTE PASO/);
      assert.match(contenido,/Membresía/);
      assert.match(contenido,/Rutina/);
      assert.match(contenido,/Clases/);
      const accion=guia.locator('button.mg-guide-simple-action');
      assert.equal(await accion.count(),1,'Inicio debe tener una sola acción principal guiada.');
      const legibilidad=await guia.evaluate(el=>{
        const b=el.querySelector('button.mg-guide-simple-action');
        const p=el.querySelector('.mg-guide-simple-main p');
        return {alto:b?.getBoundingClientRect().height||0,
          boton:parseFloat(getComputedStyle(b).fontSize)||0,
          texto:parseFloat(getComputedStyle(p).fontSize)||0};
      });
      assert.ok(legibilidad.alto>=44 && legibilidad.boton>=14 && legibilidad.texto>=14,
        'La guía del cliente sigue pequeña o difícil de pulsar: '+JSON.stringify(legibilidad));
      await accion.click();
      await clientePage.waitForFunction(()=>
        ['perfil','pagos','rutinas','soporte','clases','progreso'].includes(
          new URLSearchParams(location.search).get('modulo')),null,{timeout:15000});
      await clientePage.locator('.mallqui-apex-menu').getByRole('button',{name:'Inicio',exact:true}).click();
      await guia.waitFor({timeout:15000});
      await clientePage.screenshot({
        path:'evidencias-dashboard/16e_Guia_socio_con_siguiente_paso.png',
        fullPage:false,animations:'disabled'
      });

      // El Inicio debe ser simple: tienda y bienestar van en pantallas propias.
      assert.equal(await clientePage.locator('.mallqui-products-home').count(),0);
      assert.equal(await clientePage.locator('.mallqui-wellbeing-grid>article').count(),0);
      const atajos=clientePage.locator('.mg-home-shortcuts-grid>button');
      assert.equal(await atajos.count(),4,'Inicio necesita exactamente cuatro accesos claros.');
      await clientePage.getByRole('button',{name:/Ver consejos de bienestar/}).click();
      await clientePage.waitForFunction(()=>
        new URLSearchParams(location.search).get('modulo')==='bienestar',null,{timeout:15000});
      // Los cinco consejos permanecen disponibles, sin saturar la portada.
      const tarjetas=await clientePage.locator('.mallqui-wellbeing-grid>article')
        .evaluateAll(cards=>cards.map(card=>{
          const p=card.querySelector('p'),boton=card.querySelector('button');
          return {solapamiento:!p||!boton||boton.getBoundingClientRect().top<
            p.getBoundingClientRect().bottom-1,
            botonVisible:!!boton&&boton.getBoundingClientRect().height>=44,
            color:getComputedStyle(card).backgroundColor};
        }));
      assert.equal(tarjetas.length,5,'Deben existir cinco tarjetas de bienestar.');
      assert.ok(tarjetas.every(t=>!t.solapamiento&&t.botonVisible),
        'Bienestar: los textos o botones siguen superpuestos.');
      await clientePage.locator('.mallqui-wellbeing-grid').scrollIntoViewIfNeeded();
      await clientePage.screenshot({
        path:'evidencias-dashboard/16c_Bienestar_usuario_sin_texto_superpuesto.png',
        fullPage:false,animations:'disabled'
      });
      await clientePage.locator('.mallqui-apex-menu').getByRole('button',{name:'Entrenar',exact:true}).click();
      // «Otras acciones de mi visita» es un acordeón cerrado por defecto:
      // abrirlo como usuario antes de comprobar los botones interiores.
      await clientePage.locator('details.train-more-steps > summary').click();
      await clientePage.locator('.gym-session-flow>button').first().waitFor({timeout:20000});
      const pasos=await clientePage.locator('.gym-session-flow>button')
        .evaluateAll(botones=>botones.map(b=>{
          const color=getComputedStyle(b).backgroundColor;
          const t=b.querySelector('b'),p=b.querySelector('p');
          return {color,alto:b.getBoundingClientRect().height,
            texto:!!t&&!!p&&t.getBoundingClientRect().bottom<=p.getBoundingClientRect().top+1};
        }));
      assert.equal(pasos.length,4,'Entrenar debe tener cuatro pasos.');
      assert.ok(pasos.every(p=>p.alto>=44&&p.texto&&p.color!=='rgb(255, 255, 255)'&&
        p.color!=='rgb(240, 240, 240)'),
        'Los pasos de entrenamiento se ven blancos o tienen textos superpuestos.');
      await clientePage.locator('.gym-session-flow').scrollIntoViewIfNeeded();
      await clientePage.screenshot({
        path:'evidencias-dashboard/16d_Pasos_de_entrenamiento_ordenados.png',
        fullPage:false,animations:'disabled'
      });

      // Guardar un dato desde el botón y confirmar que persiste después de F5.
      await clientePage.locator('.mallqui-apex-profile').click();
      const perfil=clientePage.locator('.profile-edit-card form');
      await perfil.locator('input[name=telefono]').waitFor({timeout:15000});
      await perfil.locator('input[name=telefono]').fill('912345678');
      const guardando=clientePage.waitForResponse(r=>
        /\/api\/mi-cuenta\/perfil$/.test(new URL(r.url()).pathname) &&
        r.request().method()==='PUT',{timeout:25000});
      const guardarPerfilCliente=perfil.getByRole('button',{name:/Guardar mis cambios/i});
      assert.equal(await guardarPerfilCliente.isEnabled(),true,
        'El formulario debe habilitar Guardar después de editar el teléfono.');
      await guardarPerfilCliente.click();
      const guardado=await guardando;
      assert.equal(guardado.status(),200,'El perfil del socio no se guardó en MySQL.');
      await clientePage.reload({waitUntil:'domcontentloaded'});
      await clientePage.locator('.profile-edit-card input[name=telefono]').waitFor({timeout:25000});
      assert.equal(await clientePage.locator('.profile-edit-card input[name=telefono]').inputValue(),
        '912345678','El perfil perdió el teléfono después de F5.');

      // La interfaz móvil conserva solo los cinco accesos principales.
      await clientePage.setViewportSize({width:390,height:844});
      const movil=clientePage.locator('.member-mobile-bottom-nav');
      await movil.waitFor({timeout:12000});
      assert.equal(await movil.locator('button').count(),5);
      await movil.getByRole('button',{name:/Clases/}).click();
      await clientePage.locator('.classes-live-page').waitFor({timeout:15000});
      await movil.getByRole('button',{name:/Abrir opciones de mi cuenta/i}).click();
      await clientePage.locator('.member-mobile-menu-grid').first().waitFor({timeout:12000});
      const cuentaSheet=clientePage.locator('.member-mobile-menu-sheet');
      const sheetBox=await cuentaSheet.boundingBox();
      assert.ok(sheetBox && sheetBox.height<760 && sheetBox.height>250,
        'El menú del socio debe ser una hoja compacta, no una pantalla vacía de alto completo.');
      assert.ok(sheetBox.y>50,'La hoja del menú debe aparecer desde abajo.');
      assert.equal(await cuentaSheet.locator('.member-mobile-menu-grid button').count()>=4,true,
        'Las opciones principales del socio deben seguir siendo accesibles.');
      await clientePage.screenshot({path:'evidencias-dashboard/16b_Portal_cliente_movil_navegacion.png',
        fullPage:true,animations:'disabled'});
      await clientePage.locator('.member-mobile-menu-head button').click();
      await clientePage.setViewportSize({width:1280,height:800});
      await clientePage.locator('.mallqui-apex-menu').getByRole('button',{name:'Inicio',exact:true}).click();
      await clientePage.locator('.mallqui-apex-home').waitFor({timeout:15000});
      await clientePage.screenshot({path:'evidencias-dashboard/16_Portal_cliente_nuevo_real.png',
        fullPage:true,animations:'disabled'});
    }finally{
      await contextoCliente.close();
    }

    await page.goto(base+'/clientes',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:/Agregar Socio/i}).first().click();
    const duplicado=page.locator('.client-editor-workspace form.client-editor-form');
    await duplicado.locator('input[name=dni]').fill('88776654');
    await duplicado.locator('input[name=nombres]').fill('Cuenta');
    await duplicado.locator('input[name=apellidos]').fill('Duplicada');
    await duplicado.locator('input[name=correo]').fill('otra-cuenta-ci@example.test');
    // La creación de acceso está encendida por defecto. Para comprobar el
    // rechazo de DNI duplicado sin exigir una segunda contraseña, apagarla
    // desde el mismo interruptor que usa el administrador.
    if (await duplicado.locator('input[name=crear_acceso]').isChecked()) {
      await duplicado.locator('label.client-editor-switch').click();
    }
    assert.equal(await duplicado.locator('button.save').isEnabled(),true,
      'El formulario de duplicados debe estar completo antes de enviarlo.');
    await duplicado.locator('button.save').click();
    const error=page.locator('.client-editor-error');
    await error.waitFor({timeout:15000});
    assert.match(await error.innerText(),/registrad|único|existe|duplicate|taken/i,
      'Debe explicar por qué se rechazó el DNI en vez de fallar en silencio.');
    assert.equal(await duplicado.locator('input[name=dni]').inputValue(),'88776654',
      'El formulario no debe borrar el DNI cuando Laravel rechaza un duplicado.');
  });

  await paso('Entrenador usa sus botones para crear rutina real y el socio la recupera desde MySQL',async()=>{
    const contextoCoach=await browser.newContext({
      viewport:{width:1280,height:800},locale:'es-PE',timezoneId:'America/Lima'
    });
    try{
      const coach=await contextoCoach.newPage();
      coach.on('dialog',dialog=>dialog.accept());
      await ingresar(coach,'entrenador_pruebas_e2e',clave);
      await coach.waitForURL('**/entrenador',{timeout:25000});
      await coach.locator('.trainer-overview').waitFor({timeout:25000});
      // Requisito no funcional: entrenador en un teléfono de 390 px.
      await coach.setViewportSize({width:390,height:844});
      const anchoEntrenador=await coach.evaluate(()=>({
        ancho:innerWidth,documento:document.documentElement.scrollWidth,
        menu:Boolean(document.querySelector('.trainer-menu'))
      }));
      assert.ok(anchoEntrenador.documento<=anchoEntrenador.ancho+3,
        'El panel entrenador se sale del celular: '+JSON.stringify(anchoEntrenador));
      assert.ok(anchoEntrenador.menu,'El menú del entrenador falta en el celular.');
      await coach.screenshot({path:'evidencias-dashboard/53_Entrenador_celular_390px.png',fullPage:true,animations:'disabled'});
      await coach.setViewportSize({width:1280,height:800});

      const menu=coach.locator('.trainer-menu');
      const destinos=['Dashboard','Usuarios','Ejercicios','Rutinas',
        'Estadísticas','Notificaciones','Configuración'];
      assert.deepEqual((await menu.locator('button').allTextContents()).map(s=>s.trim()),
        destinos);
      for(const destino of destinos){
        await menu.getByRole('button',{name:destino,exact:true}).click();
        const titulo=destino==='Ejercicios'?'Biblioteca de Ejercicios':destino;
        await coach.locator('.trainer-content h1').filter({hasText:titulo}).waitFor({timeout:12000});
        const elegido=menu.getByRole('button',{name:destino,exact:true});
        assert.equal(await elegido.getAttribute('aria-current'),'page',
          'El botón '+destino+' debe mostrar la selección correcta.');
      }
      await coach.locator('.gd-coach-config').getByRole('button',{name:'Horarios de clases'}).click();
      await coach.locator('.trainer-content h1').filter({hasText:'Horarios de clases'}).waitFor({timeout:12000});
      await coach.locator('.trainer-one-task-guide .trainer-task-return').click();
      await coach.locator('.trainer-overview').waitFor({timeout:12000});
      await menu.getByRole('button',{name:'Usuarios',exact:true}).click();
      const fila=coach.locator('.gd-trainer-member-card')
        .filter({hasText:'Cuenta Portal Verificado'}).first();
      await fila.waitFor({timeout:15000});
      await fila.getByRole('button',{name:'Preparar rutina'}).click();

      const formRutina=coach.locator('form').filter({has:coach.locator('input[name=rn]')});
      const nombreRutina='Rutina compartida cliente entrenador E2E';
      await formRutina.locator('input[name=rn]').fill(nombreRutina);
      await formRutina.locator('input[name=ro]').fill('Seguimiento compartido');
      const creando=coach.waitForResponse(r=>
        new URL(r.url()).pathname==='/api/rutinas' &&
        r.request().method()==='POST',{timeout:25000});
      await formRutina.getByRole('button',{name:'Guardar borrador de rutina'}).click();
      const creada=await creando;
      assert.equal(creada.status(),201,'Entrenador no pudo guardar borrador en MySQL.');
      const rutina=await creada.json();
      assert.equal(rutina.estado,'Inactivo','La rutina nueva debe ser borrador.');
      assert.ok(Number(rutina.id_rutina)>0,'Falta el ID de la rutina de MySQL.');

      const formEjercicio=coach.locator('form').filter({has:coach.locator('input[name=de]')});
      await coach.waitForFunction(nombre=>
        [...(document.querySelector('select[name=dr]')?.options||[])]
          .some(o=>o.selected && o.textContent.includes(nombre)),
        nombreRutina,{timeout:20000});
      await formEjercicio.locator('input[name=de]').fill('Sentadilla guiada E2E');
      const creandoDetalle=coach.waitForResponse(r=>
        new URL(r.url()).pathname==='/api/detalle-rutinas' &&
        r.request().method()==='POST',{timeout:25000});
      await formEjercicio.getByRole('button',{name:'Guardar ejercicio en la rutina'}).click();
      const detalle=await creandoDetalle;
      assert.equal(detalle.status(),201,'El ejercicio no se guardó en MySQL.');

      const tarjeta=coach.locator('.trainer-routine').filter({hasText:nombreRutina}).first();
      await tarjeta.waitFor({timeout:20000});
      const activando=coach.waitForResponse(r=>
        /\/api\/rutinas\/\d+$/.test(new URL(r.url()).pathname) &&
        r.request().method()==='PUT',{timeout:25000});
      await tarjeta.getByRole('button',{name:'Publicar para el socio'}).click();
      await coach.locator('.trainer-confirm-dialog').getByRole('button',{name:'Sí, activar rutina'}).click();
      const activada=await activando;
      assert.equal(activada.status(),200,'No se pudo activar la rutina con ejercicios.');
      assert.equal((await activada.json()).estado,'Activo');

      // Probar también los botones Editar rutina y Editar ejercicio sobre
      // MySQL real; los cambios tienen que sobrevivir a la recarga.
      await tarjeta.getByRole('button',{name:'Editar datos'}).click();
      await formRutina.locator('input[name=ro]').fill('Objetivo actualizado desde entrenador');
      const guardadoRutina=coach.waitForResponse(r=>
        /\/api\/rutinas\/\d+$/.test(new URL(r.url()).pathname)
        && r.request().method()==='PUT',{timeout:25000});
      await formRutina.getByRole('button',{name:'Guardar cambios de la rutina'}).click();
      assert.equal((await guardadoRutina).status(),200,
        'Editar rutina no guardó los cambios del entrenador en MySQL.');
      await tarjeta.getByText('Objetivo actualizado desde entrenador')
        .waitFor({timeout:20000});

      const ejercicio=tarjeta.locator('.trainer-exercises li').first();
      await ejercicio.getByRole('button',{name:'Editar',exact:true}).click();
      await formEjercicio.locator('input[name=de]').fill('Sentadilla actualizada por entrenador');
      const editandoDetalle=coach.waitForResponse(r=>
        /\/api\/detalle-rutinas\/\d+$/.test(new URL(r.url()).pathname)
        && r.request().method()==='PUT',{timeout:25000});
      await formEjercicio.getByRole('button',{name:'Guardar cambios del ejercicio'}).click();
      assert.equal((await editandoDetalle).status(),200,
        'Editar ejercicio no guardó los cambios del entrenador en MySQL.');

      await coach.reload({waitUntil:'domcontentloaded'});
      await coach.locator('.trainer-overview').waitFor({timeout:25000});
      await coach.locator('.trainer-menu').getByRole('button',{name:'Rutinas',exact:true}).click();
      await coach.locator('.trainer-routine').filter({hasText:nombreRutina})
        .getByText('Sentadilla actualizada por entrenador').waitFor({timeout:15000});
      await coach.locator('.trainer-routine').filter({hasText:nombreRutina})
        .getByText('Objetivo actualizado desde entrenador').waitFor({timeout:15000});
      // Los botones Agregar y Eliminar ejercicio también deben afectar la
      // base real: no basta con cambiar la vista. El ejercicio final se conserva.
      // Al pulsar F5 el formulario vuelve a no tener rutina seleccionada.
      // Seleccionarla explícitamente es el mismo paso que sigue el usuario.
      await coach.locator('.trainer-routine').filter({hasText:nombreRutina})
        .getByRole('button',{name:/Añadir otro ejercicio/}).click();
      const opcionRutina=coach.locator('select[name=dr] option').filter({hasText:nombreRutina});
      // Los <option> nativos están adjuntos al DOM pero Chromium puede
      // considerarlos ocultos hasta abrir el <select>; exigir visible
      // generaba un falso fallo de 15 segundos en el flujo de rutinas.
      await opcionRutina.waitFor({state:'attached',timeout:15000});
      const valorRutina=await opcionRutina.getAttribute('value');
      assert.ok(valorRutina,'La rutina guardada debe aparecer en el selector.');
      await coach.locator('select[name=dr]').selectOption(valorRutina);
      await formEjercicio.locator('input[name=de]').fill('Ejercicio temporal para eliminar E2E');
      const creandoSegundo=coach.waitForResponse(r=>
        new URL(r.url()).pathname==='/api/detalle-rutinas' &&
        r.request().method()==='POST',{timeout:25000});
      await formEjercicio.getByRole('button',{name:'Guardar ejercicio en la rutina'}).click();
      assert.equal((await creandoSegundo).status(),201,
        'No se pudo agregar el segundo ejercicio desde el entrenador.');
      const temporal=coach.locator('.trainer-routine').filter({hasText:nombreRutina})
        .locator('.trainer-exercises li').filter({hasText:'Ejercicio temporal para eliminar E2E'});
      await temporal.waitFor({timeout:15000});
      const eliminando=coach.waitForResponse(r=>
        /\/api\/detalle-rutinas\/\d+$/.test(new URL(r.url()).pathname)
        && r.request().method()==='DELETE',{timeout:25000});
      await temporal.getByRole('button',{name:'Eliminar'}).click();
      await coach.locator('.trainer-confirm-dialog').getByRole('button',{name:/Sí, eliminar|Eliminar ejercicio|Eliminar/i}).click();
      assert.equal((await eliminando).status(),204,
        'Eliminar ejercicio no afectó a MySQL.');
      await coach.reload({waitUntil:'domcontentloaded'});
      await coach.locator('.trainer-overview').waitFor({timeout:25000});
      await coach.locator('.trainer-menu').getByRole('button',{name:'Rutinas',exact:true}).click();
      const listaPersistida=coach.locator('.trainer-routine').filter({hasText:nombreRutina});
      await listaPersistida.getByText('Sentadilla actualizada por entrenador')
        .waitFor({timeout:15000});
      assert.equal(await listaPersistida.getByText('Ejercicio temporal para eliminar E2E').count(),0,
        'El ejercicio eliminado reapareció al recargar la BD.');
      await coach.screenshot({
        path:'evidencias-dashboard/50_Entrenador_rutina_ejercicio_y_activacion_MySQL.png',
        fullPage:true,animations:'disabled'
      });

      // Abrir otro navegador con la cuenta del socio. La rutina recién
      // activada debe aparecer SIN compartir el token del entrenador.
      const contextoSocio=await browser.newContext({viewport:{width:390,height:844},
        locale:'es-PE',timezoneId:'America/Lima'});
      try{
        const socio=await contextoSocio.newPage();
        await ingresar(socio,'portal-cliente-e2e','AccesoPortalTemporal2026!');
        await socio.waitForURL(url=>url.pathname==='/usuario',{timeout:25000});
        await socio.locator('.member-mobile-bottom-nav').getByRole('button',{name:/Entrenar/}).click();
        await socio.locator('.member-main').waitFor({timeout:15000});
        await socio.goto(base+'/usuario?modulo=rutinas',{waitUntil:'domcontentloaded'});
        await socio.getByText(nombreRutina).first().waitFor({timeout:25000});
        await socio.getByText('Sentadilla actualizada por entrenador')
          .first().waitFor({timeout:15000});
        await socio.screenshot({
          path:'evidencias-dashboard/51_Socio_recibe_rutina_guardada_por_entrenador.png',
          fullPage:true,animations:'disabled'
        });

        // Finalizar no debe borrar el historial: el entrenador deja de
        // editar y el cliente conserva el registro de su entrenamiento.
        const finalizando=coach.waitForResponse(r=>
          /\/api\/rutinas\/\d+$/.test(new URL(r.url()).pathname)
          && r.request().method()==='PUT',{timeout:25000});
        const rutinaVisible=coach.locator('.trainer-routine').filter({hasText:nombreRutina});
        await rutinaVisible.getByRole('button',{name:'Finalizar rutina'}).click();
        await coach.locator('.trainer-confirm-dialog').getByRole('button',{name:'Sí, finalizar'}).click();
        const finalizada=await finalizando;
        assert.equal(finalizada.status(),200,'Finalizar rutina no guardó el historial.');
        assert.equal((await finalizada.json()).estado,'Finalizado');
        await coach.reload({waitUntil:'domcontentloaded'});
        await coach.locator('.trainer-overview').waitFor({timeout:20000});
        await coach.locator('.trainer-menu').getByRole('button',{name:'Rutinas',exact:true}).click();
        const historial=coach.locator('.trainer-routine').filter({hasText:nombreRutina});
        await historial.getByText('Finalizado',{exact:true}).waitFor({timeout:15000});
        assert.equal(await historial.getByRole('button',{name:'Editar datos'}).count(),0,
          'Una rutina finalizada no debe tener botón Editar rutina.');
        await socio.reload({waitUntil:'domcontentloaded'});
        // El historial permanece plegado a propósito: el socio no debe
        // confundir una rutina finalizada con su entrenamiento activo.
        await socio.locator('.mg-routine-history>summary').waitFor({timeout:20000});
        await socio.locator('.mg-routine-history>summary').click();
        await socio.getByText(nombreRutina).first().waitFor({timeout:20000});
        await socio.locator('.mg-archive-item').filter({hasText:nombreRutina})
          .getByText('RUTINA FINALIZADA · HISTORIAL').waitFor({timeout:15000});
      }finally{
        await contextoSocio.close();
      }
    }finally{
      await contextoCoach.close();
    }
  });

  await paso('Notificaciones, eventos y noticias persisten sin pantalla duplicada de planes',async()=>{
    await page.goto(base+'/admin?modulo=comunicacion',{waitUntil:'domcontentloaded'});
    await page.locator('.gd-notif-new-button').click();
    await page.locator('input[name="notif_titulo"]').fill('Aviso funcional de prueba');
    await page.locator('textarea[name="notif_mensaje"]').fill('Horario de prueba exclusivo del entorno CI.');
    const respuestaAviso=page.waitForResponse(respuesta=>respuesta.url().includes('/api/notificaciones-clientes')
      && respuesta.request().method()==='POST',{timeout:25000});
    await page.locator('dialog.gd-notif-modal .gd-notif-send').click();
    assert.equal((await respuestaAviso).status(),201,'El botón Enviar notificación debe guardar avisos.');
    await page.getByText('Aviso funcional de prueba',{exact:true}).first().waitFor({timeout:15000});
    await page.reload({waitUntil:'domcontentloaded'});
    await page.getByText('Aviso funcional de prueba',{exact:true}).first().waitFor({timeout:15000});

    for(const modulo of [
      {id:'eventos',button:/Agregar Evento/i,title:'Evento real de prueba'},
      {id:'noticias',button:/Agregar Noticia/i,title:'Noticia real de prueba'}
    ]){
      await page.goto(base+'/admin?modulo='+modulo.id,{waitUntil:'domcontentloaded'});
      await page.getByRole('button',{name:modulo.button}).first().click();
      const formulario=page.locator('.gym-suite-modal');
      await formulario.waitFor({timeout:10000});
      await formulario.locator('input[name="titulo"]').fill(modulo.title);
      const respuesta=page.waitForResponse(r=>r.url().includes('/api/admin-gym-registros/'+modulo.id)
        && r.request().method()==='POST',{timeout:20000});
      await formulario.getByRole('button',{name:'Crear',exact:true}).click();
      assert.equal((await respuesta).status(),201,'No guardó el módulo '+modulo.id);
      await page.getByText(modulo.title,{exact:false}).first().waitFor({timeout:15000});
      await page.reload({waitUntil:'domcontentloaded'});
      await page.getByText(modulo.title,{exact:false}).first().waitFor({timeout:15000});
    }
    await page.screenshot({path:'evidencias-dashboard/38_Planes_Notificaciones_Eventos_Noticias_MySQL.png',
      fullPage:true,animations:'disabled'});
  });

  await paso('Enlaces antiguos respetan los roles sin volver a abrir controles duplicados',async()=>{
    for(const [modulo,destino] of [
      ['planes','membresias'],['asistencias','reservas'],['rutinas','reservas']
    ]){
      await page.goto(base+'/admin?modulo='+modulo,{waitUntil:'domcontentloaded'});
      await page.waitForURL(url=>url.searchParams.get('modulo')===destino,{timeout:20000});
      await page.locator('.mg-current-topbar h1').waitFor({timeout:15000});
    }
  });

  await paso('Móvil muestra cinco accesos y Reservas abre la pantalla correcta',async()=>{
    await page.setViewportSize({width:390,height:844});
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const movil=page.locator('.mg-efsrt-mobile-menu');
    await movil.waitFor({timeout:15000});
    assert.equal(await movil.locator('button').count(),5,'Menú móvil debe tener solo cinco opciones');
    const reserv=movil.getByRole('button',{name:'Reservas'});
    await reserv.click();
    await page.locator('.mg-current-topbar h1').waitFor({timeout:10000});
    const titulo=String(await page.locator('.mg-current-topbar h1').textContent()||'');
    assert.match(titulo,/reservas/i);
    await page.setViewportSize({width:1440,height:900});
  });


  await paso('Ventas accesibles: tres pasos, cobro seguro y campos legibles',async()=>{
    await page.goto(base+'/admin?modulo=ventas',{waitUntil:'domcontentloaded'});
    const venta=page.locator('.sales-pos-form');
    await venta.waitFor({timeout:25000});
    assert.equal(await venta.locator('.sales-step-label').count(),3,
      'Ventas debe ordenar agregar, revisar y cobrar en tres pasos.');
    const ux=await venta.evaluate(el=>{
      const cliente=el.querySelector('select[name=vcliente]');
      const agregar=el.querySelector('.sales-add-button');
      const cobrar=el.querySelector('.sales-charge-button');
      const titulo=el.querySelector('.sales-entry-card .management-heading h2');
      return {
        fuenteCliente:parseFloat(getComputedStyle(cliente).fontSize),
        altoCliente:cliente.getBoundingClientRect().height,
        fuenteAgregar:parseFloat(getComputedStyle(agregar).fontSize),
        fuenteCobrar:parseFloat(getComputedStyle(cobrar).fontSize),
        titulo:parseFloat(getComputedStyle(titulo).fontSize),
        opcionInicial:cliente.options[0]?.textContent?.trim()||'',
        cobroBloqueado:cobrar.disabled
      };
    });
    assert.ok(ux.fuenteCliente>=14 && ux.altoCliente>=44 &&
      ux.fuenteAgregar>=14 && ux.fuenteCobrar>=14 && ux.titulo>=18,
      'Los botones y campos se ven demasiado pequeños: '+JSON.stringify(ux));
    assert.equal(ux.opcionInicial,'Selecciona un socio',
      'No sugerir Público general cuando MySQL exige un cliente.');
    assert.equal(ux.cobroBloqueado,true,
      'No permitir el cobro de un carrito vacío.');
    await venta.locator('select[name=vmetodo]').selectOption('Yape');
    await venta.locator('input[name=voperacion]').waitFor({timeout:5000});
    await venta.locator('select[name=vmetodo]').selectOption('Efectivo');
    assert.equal(await venta.locator('input[name=voperacion]').count(),0,
      'El campo Número de operación debe ocultarse en efectivo.');
  });

  let codigoProductoFoto = '';
  await paso('Crear producto con foto desde el formulario y verificar persistencia',async()=>{
    await page.goto(base+'/productos',{waitUntil:'domcontentloaded'});
    await page.locator('app-productos .tabla-productos').waitFor({timeout:30000});
    assert.equal(await page.locator('app-productos form.producto-form').count(),0,
      'El inventario se muestra primero y no un formulario largo.');
    await page.getByRole('button',{name:'Abrir formulario para agregar producto'}).click();
    const form=page.locator('app-productos form.producto-form').first();
    await form.waitFor({timeout:30000});
    // Comprobar UX en navegador: tipografía legible y ningún CTA repetido.
    assert.equal(await page.locator('app-productos .productos-nuevo-boton').count(),0,
      'Al abrir el formulario no debe quedar un segundo Nuevo producto.');
    const tamanos=await form.evaluate(formulario=>{
      const label=formulario.querySelector('.field-label');
      const input=formulario.querySelector('input[name=nombre_producto]');
      const titulo=formulario.closest('.producto-form-card')?.querySelector('h3');
      return {
        label:parseFloat(getComputedStyle(label).fontSize),
        input:parseFloat(getComputedStyle(input).fontSize),
        titulo:parseFloat(getComputedStyle(titulo).fontSize),
        altoCampo:input.getBoundingClientRect().height
      };
    });
    assert.ok(tamanos.label>=13 && tamanos.input>=14 && tamanos.titulo>=20
      && tamanos.altoCampo>=44,
      'Formulario de producto demasiado pequeño: '+JSON.stringify(tamanos));
    const codigo='E2E-'+Date.now();
    codigoProductoFoto = codigo;
    const cat=form.locator('select[name=id_categoria]');
    // Los elementos <option> se consideran ocultos por Chromium, aunque el select
    // esté listo; comprobar cantidad de opciones en lugar de esperar visibilidad.
    await cat.evaluate(async el=>{
      const inicio=Date.now();
      while(el.options.length<2 && Date.now()-inicio<20000){
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      if(el.options.length<2) throw new Error('No existen categorías activas.');
    });
    await cat.selectOption({index:1});
    await form.locator('input[name=codigo_producto]').fill(codigo);
    await form.locator('input[name=nombre_producto]').fill('Producto de prueba con fotografía');
    await form.locator('input[name=precio_compra]').fill('10');
    await form.locator('input[name=precio_venta]').fill('20');
    await form.locator('input[name=stock]').fill('3');
    await form.locator('input[name=stock_minimo]').fill('1');
    const png=Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWl8AAAAASUVORK5CYII=',
      'base64'
    );
    await form.locator('input[type=file]').setInputFiles({
      name:'producto-prueba.png',mimeType:'image/png',buffer:png
    });
    await form.locator('.imagen-lista-para-guardar').waitFor({timeout:20000});
    await form.getByRole('button',{name:/Registrar producto/}).click();
    await page.locator('app-productos .mensaje-ok').waitFor({timeout:25000});
    await page.reload({waitUntil:'domcontentloaded'});
    const fila=page.locator('app-productos .tabla-productos tr').filter({hasText:codigo}).first();
    await fila.waitFor({timeout:25000});
    assert.equal(await fila.locator('img.producto-foto').count(),1,
      'La fotografía del producto no se recuperó de MySQL.');
    await fila.locator('img.producto-foto').evaluate(img=>{
      if (!img.complete || img.naturalWidth===0) {
        throw new Error('La foto existe en el HTML pero no se puede visualizar.');
      }
    });
    await page.locator('.inventario-verificacion').waitFor({timeout:15000});
    const diagnostico=await page.locator('.inventario-verificacion').innerText();
    assert.match(diagnostico,/fotos? guardadas?|con foto guardada/i);
    assert.match(diagnostico,/Base conectada:/i);
    await page.screenshot({path:'evidencias-dashboard/11_Producto_creado_y_foto.png',fullPage:true});
  });

  await paso('Cobro real de S/ 40 desde Angular hasta MySQL, Kardex y caja',async()=>{
    // Esta prueba reproduce exactamente el botón y monto reportados en la
    // captura. Ejecutar únicamente sobre la base efímera mallqui_gym_e2e.
    await page.goto(base+'/admin?modulo=caja',{waitUntil:'domcontentloaded'});
    const cajaForm=page.locator('form').filter({has:page.locator('input[name=camonto]')});
    const abrir=page.getByRole('button',{name:'Abrir caja',exact:true});
    if (await abrir.count()) {
      await cajaForm.locator('input[name=camonto]').fill('100');
      const promesa=page.waitForResponse(r=>r.url().includes('/api/caja/abrir')
        && r.request().method()==='POST',{timeout:20000});
      await abrir.click();
      const respuesta=await promesa;
      assert.equal(respuesta.status(),201,
        'Abrir caja debe registrar sus datos en MySQL antes de cobrar.');
    } else {
      await page.getByRole('heading',{name:'Caja abierta'}).waitFor({timeout:20000});
    }

    await page.goto(base+'/admin?modulo=ventas',{waitUntil:'domcontentloaded'});
    const formulario=page.locator('.sales-pos-form');
    await formulario.waitFor({timeout:20000});
    const cliente=formulario.locator('select[name=vcliente]');
    await cliente.evaluate(async el=>{
      const limite=Date.now()+20000;
      while(el.options.length<2 && Date.now()<limite) {
        await new Promise(r=>setTimeout(r,100));
      }
      if(el.options.length<2) throw new Error('El cobro no tiene socios de MySQL.');
    });
    const opcionCliente=await cliente.locator('option').allTextContents();
    const idxCliente=opcionCliente.findIndex(t=>t.includes('Interfaz Mallqui'));
    assert.ok(idxCliente>0,'El socio creado anteriormente no aparece en Ventas.');
    await cliente.selectOption({index:idxCliente});

    const producto=formulario.locator('select[name=vproducto]');
    await producto.evaluate(async el=>{
      const limite=Date.now()+20000;
      while(![...el.options].some(o=>o.textContent.includes('Producto de prueba con fotografía'))
        && Date.now()<limite){await new Promise(r=>setTimeout(r,100));}
    });
    const opcionesProducto=await producto.locator('option').allTextContents();
    const idxProducto=opcionesProducto.findIndex(t=>t.includes('Producto de prueba con fotografía'));
    assert.ok(idxProducto>0,'El producto recién registrado no aparece en Ventas.');
    await producto.selectOption({index:idxProducto});
    await formulario.locator('input[name=vcantidad]').fill('2');
    await formulario.locator('.sales-add-button').click();
    await formulario.getByText('S/ 40.00').first().waitFor({timeout:12000});
    const cobrar=formulario.locator('.sales-charge-button');
    // El estado de caja se consulta en paralelo al cargar socios y catálogo.
    // No diagnosticar un error de guardado mientras la solicitud sigue activa.
    await page.waitForFunction(()=>
      !!document.querySelector('.sales-charge-button')
      && !document.querySelector('.sales-charge-button').disabled,
      null,{timeout:9000}
    ).catch(()=>{});
    const diagnostico=await formulario.evaluate(el=>{
      const cliente=el.querySelector('select[name=vcliente]');
      const producto=el.querySelector('select[name=vproducto]');
      const cobrar=el.querySelector('.sales-charge-button');
      return {
        cliente:cliente?.selectedOptions?.[0]?.textContent?.trim(),
        producto:producto?.selectedOptions?.[0]?.textContent?.trim(),
        cantidad:el.querySelector('input[name=vcantidad]')?.value,
        pago:el.querySelector('select[name=vmetodo]')?.value,
        botonDeshabilitado:cobrar?.disabled,
        botonTexto:cobrar?.textContent?.trim(),
        cajaCerrada:el.textContent?.includes('La caja está cerrada.'),
        campos:el.querySelectorAll('.sales-cart-table tbody tr').length
      };
    });
    assert.equal(await cobrar.isEnabled(),true,
      'El botón sigue bloqueado después de comprobar MySQL. Estado: '+
      JSON.stringify(diagnostico));

    const peticion=page.waitForResponse(r=>r.url().includes('/api/ventas')
      && r.request().method()==='POST',{timeout:30000});
    await cobrar.click();
    const respuesta=await peticion;
    const respuestaVenta=await respuesta.json();
    assert.equal(respuesta.status(),201,'El botón Confirmar cobro falló en Laravel/MySQL: '+
      JSON.stringify(respuestaVenta).slice(0,700));
    assert.equal(Number(respuestaVenta?.venta?.total),40,
      'El total guardado en MySQL no coincide con lo mostrado al cobrar.');
    const numero=String(respuestaVenta?.numero_venta||'');
    assert.match(numero,/^VTA-\d{8}$/,'Falta la referencia interna del cobro.');
    assert.equal(respuestaVenta.numero_comprobante,null,'El cobro aún no tiene serie fiscal.');
    assert.equal(respuestaVenta.boleta_electronica_emitida,false);
    await page.screenshot({
      path:'evidencias-dashboard/40_Cobro_real_guardado_MySQL.png',
      fullPage:true,animations:'disabled'
    });

    // Releer desde API mediante el propio Angular, después de recargar.
    await page.goto(base+'/admin?modulo=historial-ventas',{waitUntil:'domcontentloaded'});
    const fila=page.locator('.management-table tbody tr').filter({hasText:numero}).first();
    await fila.waitFor({timeout:25000});
    assert.match(await fila.innerText(),/40[.,]00/,'El historial perdió el cobro de S/ 40.');

    // El entorno aislado solo consulta el estado. Ninguna llamada externa a SUNAT.
    await fila.locator('app-sunat-emision').getByRole('button',{name:/Comprobante SUNAT de venta/}).click();
    const fiscal=page.getByRole('dialog',{name:'Emisión electrónica SUNAT'});
    await fiscal.getByText(/La emisión está desactivada/).waitFor({timeout:12000});
    const resumen=await fiscal.getByRole('region',{name:'Vista previa del cobro'}).innerText();
    assert.match(resumen,/Sin valor tributario/);
    assert.match(resumen,/Venta de productos/);
    assert.match(resumen,/S\/ 40[.,]00/);
    assert.equal(await fiscal.locator('button[type=submit]').count(),0);
    await fiscal.getByRole('button',{name:'Cerrar'}).click();

    await page.goto(base+'/productos',{waitUntil:'domcontentloaded'});
    const filaProducto=page.locator('app-productos .tabla-productos tr')
      .filter({hasText:codigoProductoFoto}).first();
    await filaProducto.waitFor({timeout:25000});
    assert.match(await filaProducto.locator('.stock-cell b').innerText(),/^1$/,
      'Después de vender dos unidades el stock de tres debe quedar en uno.');

    await page.goto(base+'/admin?modulo=caja',{waitUntil:'domcontentloaded'});
    const cajaAbierta=page.getByRole('heading',{name:'Caja abierta'});
    await cajaAbierta.waitFor({timeout:25000});
    assert.match(await cajaAbierta.locator('..').innerText(),/140[.,]00/,
      'Caja debe mostrar monto inicial S/100 más la venta S/40.');
    await page.screenshot({
      path:'evidencias-dashboard/41_Caja_real_con_venta_de_40_soles.png',
      fullPage:true,animations:'disabled'
    });
  });

  await paso('Subir imagen desde la fila sin alterar el precio ni el stock',async()=>{
    await page.goto(base+'/productos',{waitUntil:'domcontentloaded'});
    const tabla=page.locator('app-productos .tabla-productos');
    await tabla.waitFor({timeout:25000});
    let fila=tabla.locator('tr').filter({hasText:codigoProductoFoto}).first();
    await fila.waitFor({timeout:25000});
    const stockAntes=await fila.locator('.stock-cell b').innerText();
    const precioAntes=await fila.locator('.precio-tabla').innerText();

    // Una foto existente se quita desde el formulario; la fila vacía permite
    // volver a cargarla directamente sin abrir el formulario.
    await fila.getByRole('button',{name:/Editar \/ cambiar foto/}).click();
    const form=page.locator('app-productos form.producto-form').first();
    await form.getByRole('button',{name:/Quitar imagen/}).click();
    await form.getByRole('button',{name:/Guardar cambios/}).click();
    await page.locator('app-productos .mensaje-ok').waitFor({timeout:25000});
    await page.reload({waitUntil:'domcontentloaded'});
    fila=page.locator('app-productos .tabla-productos tr').filter({hasText:codigoProductoFoto}).first();
    await fila.waitFor({timeout:25000});
    assert.equal(await fila.locator('img.producto-foto').count(),0);

    await fila.getByRole('button',{name:'Elegir foto'}).click();
    const galeria=page.locator('.foto-catalogo-dialog');
    await galeria.waitFor({timeout:15000});
    assert.equal(await galeria.locator('.foto-catalogo-imagenes button').count(),11,
      'La galería debe usar once fotos reales de los productos aportados.');
    await galeria.getByRole('button',{name:/Usar fotografía de Level Pro Creatine Monohydrate/}).click();
    await page.locator('app-productos .mensaje-ok').waitFor({timeout:25000});
    await page.reload({waitUntil:'domcontentloaded'});
    fila=page.locator('app-productos .tabla-productos tr').filter({hasText:codigoProductoFoto}).first();
    await fila.waitFor({timeout:25000});
    assert.equal(await fila.locator('.stock-cell b').innerText(),stockAntes);
    assert.equal(await fila.locator('.precio-tabla').innerText(),precioAntes);
    const foto=fila.locator('img.producto-foto');
    await foto.waitFor({timeout:15000});
    await foto.evaluate(img=>{
      if(!img.complete || img.naturalWidth===0)
        throw new Error('La fotografía de la fila no se recuperó desde MySQL.');
    });
    await page.screenshot({
      path:'evidencias-dashboard/19_Foto_desde_fila_con_stock_intacto.png',
      fullPage:true,animations:'disabled'
    });
  });

  await paso('Guardar cambios del producto y recuperar descripción de MySQL tras recarga',async()=>{
    await page.goto(base+'/productos',{waitUntil:'domcontentloaded'});
    const fila=page.locator('app-productos .tabla-productos tr')
      .filter({hasText:codigoProductoFoto}).first();
    await fila.waitFor({timeout:25000});
    await fila.getByRole('button',{name:/Editar \/ cambiar foto/}).click();
    const form=page.locator('app-productos form.producto-form').first();
    await form.waitFor({timeout:12000});
    const descripcion='Descripción editada y recuperada de MySQL';
    await form.locator('input[name=descripcion]').fill(descripcion);
    const guardando=page.waitForResponse(r=>
      /\/api\/productos\/\d+/.test(new URL(r.url()).pathname)
      && ['PUT','PATCH'].includes(r.request().method()),{timeout:25000});
    await form.getByRole('button',{name:/Guardar cambios/}).click();
    const respuesta=await guardando;
    assert.equal(respuesta.status(),200,'No se guardó la descripción editada en MySQL.');
    await page.locator('app-productos .mensaje-ok').waitFor({timeout:20000});
    await page.reload({waitUntil:'domcontentloaded'});
    const filaNueva=page.locator('app-productos .tabla-productos tr')
      .filter({hasText:codigoProductoFoto}).first();
    await filaNueva.waitFor({timeout:20000});
    await filaNueva.getByRole('button',{name:/Editar \/ cambiar foto/}).click();
    const edicion=page.locator('app-productos form.producto-form').first();
    await edicion.waitFor({timeout:12000});
    assert.equal(await edicion.locator('input[name=descripcion]').inputValue(),descripcion,
      'La descripción se perdió al recargar el formulario.');
    await page.screenshot({
      path:'evidencias-dashboard/43_Guardar_cambios_producto_recuperado_MySQL.png',
      fullPage:true,animations:'disabled'
    });
  });

  await paso('Dashboard principal muestra fotografía recuperada de productos MySQL',async()=>{
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    const catalogo=page.locator('.mg-catalog-preview');
    await catalogo.waitFor({timeout:25000});
    await catalogo.getByText('Producto de prueba con fotografía').first().waitFor({timeout:20000});
    const foto=catalogo.locator('.mg-catalog-product img').first();
    await foto.waitFor({timeout:15000});
    await foto.evaluate(img=>{
      if(!img.complete || img.naturalWidth===0)
        throw new Error('La fotografía del catálogo principal no cargó desde MySQL.');
    });
    await page.screenshot({
      path:'evidencias-dashboard/16_Foto_Producto_en_Dashboard_Principal.png',
      fullPage:true,animations:'disabled'
    });
  });

  await paso('Usuario pide producto, Laravel guarda solicitud MySQL y administración la recibe',async()=>{
    const socio=await browser.newContext({viewport:{width:1280,height:800},locale:'es-PE'});
    try{
      const cliente=await socio.newPage();
      await ingresar(cliente,'portal-cliente-e2e','AccesoPortalTemporal2026!');
      await cliente.waitForURL(url=>url.pathname==='/usuario',{timeout:25000});
      await cliente.locator('.mallqui-apex-menu').getByRole('button',{name:'Productos',exact:true}).click();
      await cliente.waitForFunction(()=>
        new URLSearchParams(location.search).get('modulo')==='productos',null,{timeout:15000});
      const buscar=cliente.locator('#mg-product-search');
      await buscar.waitFor({timeout:15000});
      await buscar.fill('Producto de prueba con fotografía');
      const tarjeta=cliente.locator('.mallqui-product-purchase-card')
        .filter({hasText:'Producto de prueba con fotografía'}).first();
      await tarjeta.waitFor({timeout:25000});
      const pedir=tarjeta.getByRole('button',{name:/Pedir este producto/});
      assert.equal(await pedir.isEnabled(),true,'Un producto disponible debe permitir pedirlo.');
      await pedir.click();
      const dialogo=cliente.getByRole('dialog',{name:'Confirmar producto'});
      await dialogo.waitFor({timeout:12000});
      // La venta anterior dejó una unidad; respetar el stock real actualizado.
      await dialogo.locator('input[type=number]').fill('1');
      const guardado=cliente.waitForResponse(r=>
        new URL(r.url()).pathname==='/api/mi-cuenta/productos/solicitar'
        && r.request().method()==='POST',{timeout:25000});
      await dialogo.getByRole('button',{name:'Enviar pedido a recepción'}).click();
      const respuesta=await guardado;
      assert.equal(respuesta.status(),201,'El pedido no se registró en MySQL.');
      const pedido=await respuesta.json();
      assert.ok(Number(pedido.id_pedido)>0,'Falta número de pedido real.');
      assert.equal(pedido.estado,'Pendiente');
      await cliente.getByText('Pedido registrado',{exact:true}).waitFor({timeout:12000});
      await cliente.getByRole('button',{name:'Ver mi pedido'}).click();
      await cliente.waitForFunction(()=>new URLSearchParams(location.search).get('modulo')==='soporte',
        null,{timeout:12000});
      const evidencia=await cliente.evaluate(async()=>{
        const token=localStorage.getItem('mallqui_token')||sessionStorage.getItem('mallqui_token');
        const res=await fetch('/api/mi-cuenta/soporte',{headers:{Authorization:'Bearer '+token}});
        return res.ok?res.json():[];
      });
      assert.ok(Array.isArray(evidencia)&&evidencia.some(p=>Number(p.id_soporte)===Number(pedido.id_pedido)),
        'El socio no puede consultar el pedido enviado.');
      const admin=await page.evaluate(async()=>{
        const token=localStorage.getItem('mallqui_token')||sessionStorage.getItem('mallqui_token');
        const res=await fetch('/api/soporte-clientes',{headers:{Authorization:'Bearer '+token}});
        return res.ok?res.json():[];
      });
      assert.ok(Array.isArray(admin)&&admin.some(p=>Number(p.id_soporte)===Number(pedido.id_pedido)),
        'Administración no recibió el pedido del cliente.');
      await cliente.screenshot({path:'evidencias-dashboard/52_Cliente_pedido_producto_en_soporte.png',
        fullPage:true,animations:'disabled'});
    }finally{
      await socio.close();
    }
  });

  await paso('Semana 11: respaldo SQL real conserva el producto y su fotografía',async()=>{
    await page.goto(base+'/mantenimiento-sistema',{waitUntil:'domcontentloaded'});
    const guardar=page.getByRole('button',{name:'Descargar backup'});
    await guardar.waitFor({timeout:20000});
    const [descarga]=await Promise.all([
      page.waitForEvent('download',{timeout:60000}),
      guardar.click()
    ]);
    assert.match(descarga.suggestedFilename(),/backup-mallqui-gym-.*\.sql$/i);
    const ruta=await descarga.path();
    assert.ok(ruta,'El servidor debe entregar un archivo SQL real.');
    const sql=await fs.readFile(ruta,'utf8');
    assert.ok(sql.length>100,'El respaldo no debe estar vacío.');
    assert.match(sql,/INSERT INTO `productos`/i,'Faltan productos en el respaldo.');
    assert.ok(sql.includes(codigoProductoFoto),'El producto recién creado no quedó en el respaldo.');
    assert.match(sql,/data:image\/(?:png|jpeg|webp);base64,/i,
      'El respaldo debe conservar también la fotografía guardada en MySQL.');
    await page.goto(base+'/verificacion-efsrt',{waitUntil:'domcontentloaded'});
    await page.getByRole('combobox',{name:'Seleccionar semana EFSRT'}).selectOption('11');
    assert.doesNotMatch(await page.locator('.efsrt-week-card').innerText(),
      /No existe todavía un respaldo SQL verificado/i,
      'El diagnóstico debe reconocer el respaldo recién generado.');
    await page.screenshot({
      path:'evidencias-dashboard/32_Respaldo_SQL_y_revision_semana11.png',
      fullPage:true,animations:'disabled'
    });
  });

  await paso('MySQL y dashboard siguen operativos después de guardar, cobrar y respaldar',async()=>{
    // A diferencia del estado inicial, esta verificación se ejecuta DESPUÉS
    // de registrar socios, ventas, caja, productos, fotos y respaldo SQL.
    // Detecta inconsistencias que aparecen solo tras varias escrituras.
    const respuesta=await context.request.get(base+'/api/estado-sistema');
    assert.equal(respuesta.status(),200,'La API dejó de responder después de guardar datos.');
    const salud=await respuesta.json();
    assert.equal(salud.sistema,'Mallqui Gym');
    assert.equal(salud.database,true,'Perdió conexión con MySQL después de varias operaciones.');
    assert.equal(salud.operativo,true,
      'Quedaron tablas, columnas o registros inconsistentes: '+JSON.stringify(salud.faltantes||[]));
    assert.deepEqual(salud.faltantes,[],'No deben reaparecer los avisos de esquema MySQL incompleto.');
    assert.equal(salud.base_datos,'mallqui_gym_e2e',
      'Laravel está consultando otra base en vez de la utilizada para los guardados.');
    await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    await page.locator('.mg-current-topbar h1').waitFor({timeout:25000});
    assert.equal(await page.locator('.mg-operational-diagnostic').count(),0,
      'No mostrar advertencias de MySQL después de confirmar esquema operativo.');
  });

  const movil=await browser.newContext({viewport:{width:390,height:844},locale:'es-PE'});
  const mobile=await movil.newPage();
  // Reutilizar solo la sesión admin de prueba.
  await mobile.addInitScript((sesion)=>{
    localStorage.setItem('mallqui_token',sesion.token);
    localStorage.setItem('mallqui_usuario',sesion.usuario);
  },await page.evaluate(()=>{
    const st=localStorage.getItem('mallqui_token')?localStorage:sessionStorage;
    return {token:st.getItem('mallqui_token'),usuario:st.getItem('mallqui_usuario')};
  }));
  await paso('Dashboard adaptable en pantalla móvil',async()=>{
    await mobile.goto(base+'/admin',{waitUntil:'domcontentloaded'});
    await mobile.locator('.mg-current-topbar h1').waitFor({timeout:25000});
    const anchoAdmin=await mobile.evaluate(()=>({
      ancho:innerWidth,documento:document.documentElement.scrollWidth,
      barra:document.querySelector('.mg-current-topbar')?.getBoundingClientRect().width||0
    }));
    assert.ok(anchoAdmin.documento<=anchoAdmin.ancho+3,
      'El dashboard administrador se sale del celular: '+JSON.stringify(anchoAdmin));
    assert.ok(anchoAdmin.barra>0 && anchoAdmin.barra<=anchoAdmin.ancho+3,
      'La barra principal del administrador no se adapta: '+JSON.stringify(anchoAdmin));
    await mobile.screenshot({path:'evidencias-dashboard/12_Movil.png',fullPage:true,animations:'disabled'});
  });

  await fs.writeFile('evidencias-dashboard/reporte.json',JSON.stringify({
    fuente:'repo anyozasad/api-persona, Angular 20 + Laravel 12 + MySQL 8 CI',
    resultados:pasos,incidencias,
    nota:'Capturas de CI; la instalación local del alumno no fue utilizada'
  },null,2));
  if(incidencias.length) throw new Error('Hay '+incidencias.length+' errores JS o HTTP 5xx: '+JSON.stringify(incidencias));
  console.log('DASHBOARD REAL: '+pasos.length+' comprobaciones y capturas correctas.');
} finally {
  await browser.close();
}

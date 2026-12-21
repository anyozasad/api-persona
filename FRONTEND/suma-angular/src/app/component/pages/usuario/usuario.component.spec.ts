import { of, Subject, throwError } from 'rxjs';
import { UsuarioComponent } from './usuario.component';

describe('Portal del cliente - sincronización real con MySQL', () => {
  let component: UsuarioComponent;
  let api: jasmine.SpyObj<any>;

  beforeEach(() => {
    api = jasmine.createSpyObj('GymApiService', ['actualizarPerfilCliente', 'cargarPortalCliente', 'cancelarReserva', 'comprarMembresiaCliente', 'cancelarSolicitudPago', 'iniciarSesionCasaCliente', 'soporteCliente', 'crearSoporteCliente', 'solicitarProductoCliente', 'solicitarCarritoCliente', 'reprogramarReserva', 'reservarClase', 'disponibilidadClase', 'checkoutMembresiaMercadoPago', 'pedidosCliente', 'entrenamientoCasaCliente', 'pagosCliente', 'comprobantePagoCliente', 'comprobanteCompraCliente']);
    component = new UsuarioComponent(api, {} as any, {} as any, {} as any);
    api.soporteCliente.and.returnValue(of([]));
    api.pedidosCliente.and.returnValue(of({compras:[],solicitudes:[]}));
    api.entrenamientoCasaCliente.and.returnValue(of({rutina:null,membresia:null}));
    component.perfil = {
      nombres: 'Socio',
      enfoque_entrenamiento: 'Cardiovascular',
      nivel_entrenamiento: 'Principiante'
    };
    component.enfoqueInicioSeleccionado = 'Cardiovascular';
    component.nivelEntrenamiento = 'Principiante';
  });

  it('filtra productos por categorías reales del catálogo de MySQL sin inventar registros', () => {
    component.productosDisponibles=[
      {id_producto:1,nombre_producto:'Proteína de suero',descripcion:'Para entrenar',
        categoria:{nombre_categoria:'Suplementos'},precio_venta:55,stock:12},
      {id_producto:2,nombre_producto:'Cuerda de saltar',descripcion:'Entrenamiento',
        categoria:{nombre_categoria:'Accesorios'},precio_venta:18,stock:4},
      {id_producto:3,nombre_producto:'Agua mineral',descripcion:'Botella',
        categoria:{nombre_categoria:'Bebidas'},precio_venta:3,stock:0}
    ];
    expect(component.categoriasProductoInicio).toEqual(['ACCESORIOS','BEBIDAS','SUPLEMENTOS']);
    expect(component.productosInicioVisibles.length).toBe(3);

    component.categoriaProductoSeleccionada='SUPLEMENTOS';
    expect(component.productosInicioVisibles.map(p=>p.id_producto)).toEqual([1]);
    component.busquedaProducto='agua';
    expect(component.productosInicioVisibles).toEqual([]);
    component.categoriaProductoSeleccionada='Todas';
    expect(component.productosInicioVisibles.map(p=>p.id_producto)).toEqual([3]);
    expect(component.productosDisponibles.length).toBe(3);
  });

  it('busca clases reales por nombre, día, sala y entrenador sin inventar registros', () => {
    const registros=[
      {id_clase:1,nombre:'Yoga suave',descripcion:'Movilidad',dia_semana:'Lunes',
        sala:'Salón A',entrenador:{nombres:'Ana',apellidos:'Flores'}},
      {id_clase:2,nombre:'Spinning intenso',descripcion:'Cardio',dia_semana:'Miércoles',
        sala:'Sala bicicletas',entrenador:{nombres:'Juan',apellidos:'Pérez'}},
      {id_clase:3,nombre:'Circuito de fuerza',descripcion:'Pesas',dia_semana:'Viernes',
        sala:'Sala fuerza',entrenador:{nombres:'Carlos',apellidos:'López'}}
    ];
    component.clases=registros;
    component.busquedaClasesPortal='YOGA';
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase)).toEqual([1]);
    component.busquedaClasesPortal='miercoles';
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase)).toEqual([2]);
    component.busquedaClasesPortal='flores';
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase)).toEqual([1]);
    component.busquedaClasesPortal='bicicletas';
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase)).toEqual([2]);
    component.busquedaClasesPortal='inexistente';
    expect(component.clasesFiltradasPortal).toEqual([]);
    component.limpiarFiltrosClasesPortal();
    expect(component.clasesFiltradasPortal).toHaveSize(3);
    expect(component.clases).toBe(registros);
  });

  it('solo recomienda clases que coinciden con el objetivo real del cliente', () => {
    component.clases=[
      {id_clase:1,nombre:'Spinning',dia_semana:'Lunes'},
      {id_clase:2,nombre:'Yoga',dia_semana:'Jueves'},
      {id_clase:3,nombre:'Zumba funcional',dia_semana:'Viernes'}
    ];
    component.enfoqueInicioSeleccionado='Cardiovascular';
    expect(component.clasesParaMiPortal).toBe(2);
    component.soloClasesAfinObjetivo=true;
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase).sort()).toEqual([1,3]);
    component.busquedaClasesPortal='yoga';
    expect(component.clasesFiltradasPortal).toEqual([]);
    component.limpiarFiltrosClasesPortal();
    expect(component.soloClasesAfinObjetivo).toBeFalse();
    expect(component.busquedaClasesPortal).toBe('');
    expect(component.clasesFiltradasPortal).toHaveSize(3);
  });

  it('permite al socio encontrar clases por horario y restablecer filtros sin alterar MySQL', () => {
    const originales=[
      {id_clase:10,nombre:'Funcional AM',dia_semana:'Lunes',hora_inicio:'09:00',hora_fin:'10:00'},
      {id_clase:11,nombre:'Yoga PM',dia_semana:'Viernes',hora_inicio:'15:00',hora_fin:'16:00'},
      {id_clase:12,nombre:'Spinning noche',dia_semana:'Miércoles',hora_inicio:'19:30',hora_fin:'20:30'}
    ];
    component.clases=originales;
    component.horarioClasesPortal='manana';
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase)).toEqual([10]);
    component.horarioClasesPortal='tarde';
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase)).toEqual([11]);
    component.horarioClasesPortal='noche';
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase)).toEqual([12]);
    component.busquedaClasesPortal='yoga';
    expect(component.clasesFiltradasPortal).toEqual([]);
    component.limpiarFiltrosClasesPortal();
    expect(component.horarioClasesPortal).toBe('todos');
    expect(component.clasesFiltradasPortal).toHaveSize(3);
    expect(component.clases).toBe(originales);
  });

  it('filtra clases por día real, ordena por nombre y limpia filtros en un único buscador', () => {
    component.clases = [
      {id_clase:8,nombre:'Yoga',dia_semana:'Lunes',hora_inicio:'18:00',hora_fin:'19:00'},
      {id_clase:9,nombre:'Acondicionamiento avanzado',dia_semana:'Viernes',hora_inicio:'19:00',hora_fin:'20:00'},
      {id_clase:10,nombre:'Entrenamiento inicial',dia_semana:'Lunes',hora_inicio:'08:00',hora_fin:'09:00'}
    ];
    expect(component.diasDisponiblesClasesPortal).toEqual(['Lunes','Viernes']);
    component.diaClasesPortal = 'Viernes';
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase)).toEqual([9]);
    component.diaClasesPortal = 'todos';
    component.ordenClasesPortal = 'nombre';
    expect(component.clasesFiltradasPortal.map(c=>c.id_clase)).toEqual([9,10,8]);

    component.limpiarFiltrosClasesPortal();
    expect(component.diaClasesPortal).toBe('todos');
    expect(component.ordenClasesPortal).toBe('fecha');
    expect(component.clasesFiltradasPortal).toHaveSize(3);
  });

  it('ordena el catálogo real por precio y permite mostrar solo productos con stock', () => {
    const originales=[
      {id_producto:11,nombre_producto:'Agua',descripcion:'Bebida',stock:0,precio_venta:3},
      {id_producto:12,nombre_producto:'Guantes',descripcion:'Accesorio',stock:5,precio_venta:25},
      {id_producto:13,nombre_producto:'Proteína',descripcion:'Suplemento',stock:4,precio_venta:70}
    ];
    component.productosDisponibles=originales;
    expect(component.productosInicioVisibles.map(p=>p.id_producto)).toEqual([12,13,11]);
    component.soloProductosConStock=true;
    expect(component.productosInicioVisibles.map(p=>p.id_producto)).toEqual([12,13]);
    component.ordenarProductosCliente='precio-desc';
    expect(component.productosInicioVisibles.map(p=>p.id_producto)).toEqual([13,12]);
    component.ordenarProductosCliente='precio-asc';
    expect(component.productosInicioVisibles.map(p=>p.id_producto)).toEqual([12,13]);
    component.limpiarFiltrosProductosCliente();
    expect(component.ordenarProductosCliente).toBe('disponibilidad');
    expect(component.soloProductosConStock).toBeFalse();
    expect(component.productosInicioVisibles).toHaveSize(3);
    expect(component.productosDisponibles).toBe(originales);
  });

  it('valida stock y guarda un pedido de producto real sin cobrarlo automáticamente', () => {
    component.pedidoProducto={id_producto:8,nombre_producto:'Botella de agua',stock:3,precio_venta:4};
    component.pasoCompraProducto='pago';
    component.pedidoCantidad=4;
    component.enviarPedidoProducto();
    expect(api.solicitarProductoCliente).not.toHaveBeenCalled();
    expect(component.pedidoError).toContain('3 unidades');

    api.solicitarProductoCliente.and.returnValue(of({
      id_pedido:87,cantidad:2,producto:{nombre_producto:'Botella de agua'}
    }));
    spyOn(component,'sincronizarDatosCliente').and.stub();
    component.pedidoCantidad=2;
    component.enviarPedidoProducto();
    expect(api.solicitarProductoCliente).toHaveBeenCalledOnceWith(8,2,'Efectivo',undefined);
    expect(component.moduloActivo).toBe('pagos');
    expect(api.pedidosCliente).toHaveBeenCalledTimes(1);
    expect(component.pedidoProcesando).toBeFalse();
    expect(component.pedidoError).toBe('');
    expect(component.sincronizarDatosCliente).toHaveBeenCalledWith(false);
  });

  it('no muestra categorías ficticias cuando el catálogo todavía está vacío', () => {
    component.productosDisponibles=[];
    expect(component.categoriasProductoInicio).toEqual([]);
    component.categoriaProductoSeleccionada='SUPLEMENTOS';
    expect(component.productosInicioVisibles).toEqual([]);
  });

  it('Mis rutinas no muestra los borradores privados del entrenador al cliente', () => {
    component.rutinas=[
      {id_rutina:1,nombre_rutina:'Preparación',estado:'Inactivo',detalles:[]},
      {id_rutina:2,nombre_rutina:'Plan activo',estado:'Activo',detalles:[{ejercicio:'Prensa'}]},
      {id_rutina:3,nombre_rutina:'Plan anterior',estado:'Finalizado',detalles:[]}
    ];
    expect(component.rutinasVisiblesCliente.map(r=>r.id_rutina)).toEqual([2,3]);
    expect(component.rutinas).toHaveSize(3);
    component.rutinas=[{id_rutina:1,estado:'Inactivo',detalles:[]}];
    expect(component.rutinasVisiblesCliente).toEqual([]);
  });

  it('cuando una rutina está finalizada, la muestra únicamente en el historial y no como entrenamiento activo', () => {
    component.rutinas=[{
      id_rutina:91,estado:'Finalizado',nombre_rutina:'Rutina de Pérdida de peso',
      detalles:[{id_detalle_rutina:30,ejercicio:'Sentadilla',series:3,repeticiones:12}]
    }];
    expect(component.rutinasActivasCliente).toEqual([]);
    expect(component.rutinasFinalizadasCliente.map(r=>r.id_rutina)).toEqual([91]);
    expect(component.ejerciciosHistorialCliente).toBe(1);
    expect(component.ejerciciosDisponiblesCliente).toBe(0);
    expect(component.tieneRutinaAsignadaGym).toBeFalse();
    expect(component.estadoPlanCliente).toBe('historial');
    expect(component.tituloEstadoPlanCliente).toContain('finalizó');
  });

  it('al tener una solicitud pendiente y un historial, indica espera sin duplicar otra solicitud', () => {
    component.rutinas=[{id_rutina:12,estado:'Finalizado',detalles:[{ejercicio:'Prensa'}]}];
    component.solicitudRutinaPendiente={id_soporte:8,estado:'Pendiente'};
    expect(component.estadoPlanCliente).toBe('pendiente');
    expect(component.detalleEstadoPlanCliente).toContain('No necesitas enviarla otra vez');
    expect(component.rutinasActivasCliente.length).toBe(0);
    expect(component.rutinasFinalizadasCliente.length).toBe(1);
  });

  it('el socio solo puede entrenar un plan ACTIVO con ejercicios publicados', () => {
    component.rutinas=[{id_rutina:16,estado:'Activo',nombre_rutina:'Plan del entrenador',
      detalles:[{id_detalle_rutina:17,ejercicio:'Flexiones',series:3,repeticiones:10}]}];
    expect(component.estadoPlanCliente).toBe('listo');
    expect(component.ejerciciosDisponiblesCliente).toBe(1);
    expect(component.rutinasActivasCliente.length).toBe(1);
    expect(component.rutinasFinalizadasCliente).toEqual([]);
    component.rutinas[0].detalles=[];
    expect(component.estadoPlanCliente).toBe('publicado');
    expect(component.ejerciciosDisponiblesCliente).toBe(0);
  });

  it('ignora una rutina finalizada obsoleta del resumen y no inventa estadísticas si MySQL falla', () => {
    component.resumen={rutina_actual:{id_rutina:25,estado:'Finalizado',detalles:[{ejercicio:'Peso muerto'}]}};
    expect(component.rutinaActual).toBeFalsy();
    expect(component.tieneRutinaAsignadaGym).toBeFalse();
    component.modulosConError=['Rutinas'];
    expect(component.estadoPlanCliente).toBe('error');
    expect(component.tituloEstadoPlanCliente).toContain('No se pudo');
  });

  it('solo presenta un entrenamiento disponible cuando existe un plan con ejercicios reales', () => {
    expect(component.tieneRutinaAsignadaGym).toBeFalse();
    expect(component.rutinaActual).toBeFalsy();
    component.rutinas=[{
      id_rutina:21,estado:'Activo',nombre_rutina:'Plan personalizado',
      detalles:[{id_detalle_rutina:91,ejercicio:'Sentadilla',series:3,repeticiones:12}]
    }];
    expect(component.tieneRutinaAsignadaGym).toBeTrue();
    expect(component.rutinaActual.nombre_rutina).toBe('Plan personalizado');
    expect(component.rutinaActual.detalles.length).toBe(1);
  });

  it('muestra el porcentaje de datos del perfil sin confundirlo con el progreso del gimnasio', () => {
    component.perfil={
      nombres:'Marcos',apellidos:'Zumaran',correo:'marcos@example.test',
      telefono:'999888777',direccion:'Pucallpa'
    };
    expect(component.perfilCompleto).toBeTrue();
    expect(component.porcentajePerfil).toBe(100);
    // La actividad general incluye membresía, clases, rutina y asistencias;
    // no es lo mismo que el porcentaje de datos del perfil.
    expect(component.porcentajeInicio).toBe(20);

    component.perfil={nombres:'Marcos',apellidos:'Zumaran',correo:'',
      telefono:'',direccion:''};
    expect(component.porcentajePerfil).toBe(40);
    expect(component.perfilCompleto).toBeFalse();
  });

  it('Entrenar abre la configuración del plan antes de enviar cualquier solicitud', () => {
    const panel=document.createElement('details');
    panel.id='perfil-entrenamiento';
    document.body.appendChild(panel);
    const scroll=spyOn(panel,'scrollIntoView').and.stub();
    try {
      component.mostrarFormularioRutina();
      expect(panel.open).toBeTrue();
      expect(scroll).toHaveBeenCalled();
      expect(api.crearSoporteCliente).not.toHaveBeenCalled();
    } finally {
      panel.remove();
    }
  });

  it('Mis rutinas guía al socio a elegir el objetivo antes de solicitar un plan', () => {
    component.membresiaActual={id_cliente_membresia:8,estado:'Activo'};
    const nav=spyOn(component,'abrirModulo').and.stub();
    const mostrar=spyOn(component,'mostrarFormularioRutina').and.stub();
    jasmine.clock().install();
    try{
      component.prepararNuevaRutinaCliente();
      expect(nav).toHaveBeenCalledWith('casa');
      expect(api.crearSoporteCliente).not.toHaveBeenCalled();
      jasmine.clock().tick(1);
      expect(mostrar).toHaveBeenCalled();
      expect(api.crearSoporteCliente).not.toHaveBeenCalled();
    }finally{
      jasmine.clock().uninstall();
    }
  });

  it('Mis rutinas abre planes si no hay membresía y no crea solicitudes falsas', () => {
    component.membresiaActual=null;
    spyOn(component,'abrirModulo').and.stub();
    component.prepararNuevaRutinaCliente();
    expect(component.abrirModulo).toHaveBeenCalledWith('pagos');
    expect(api.crearSoporteCliente).not.toHaveBeenCalled();
  });

  it('cambiar el objetivo dentro de Entrenar guarda en Laravel sin sacarlo de la pantalla', () => {
    component.moduloActivo='casa';
    api.actualizarPerfilCliente.and.returnValue(of({
      cliente:{...component.perfil,enfoque_entrenamiento:'Masa muscular'}
    }));
    spyOn(component,'abrirModulo').and.stub();
    spyOn(component,'ok').and.stub();

    component.abrirEnfoqueEntrenamiento('Masa muscular');
    expect(api.actualizarPerfilCliente).toHaveBeenCalledWith({enfoque_entrenamiento:'Masa muscular'});
    expect(component.enfoqueInicioSeleccionado).toBe('Masa muscular');
    expect(component.moduloActivo).toBe('casa');
    expect(component.abrirModulo).not.toHaveBeenCalled();
  });

  it('no registra una solicitud duplicada mientras la anterior continúa pendiente', () => {
    component.solicitudRutinaPendiente={id_soporte:30,estado:'Pendiente'};
    component.membresiaActual={id_cliente_membresia:8,estado:'Activo'};
    spyOn(component,'abrirModulo').and.stub();
    spyOn(component,'ok').and.stub();
    component.solicitarRutinaConPerfil();
    expect(api.crearSoporteCliente).not.toHaveBeenCalled();
    expect(component.abrirModulo).toHaveBeenCalledWith('rutinas');
  });

  it('los botones del socio guardan el destino correcto en la URL', () => {
    const router={navigate:jasmine.createSpy('navigate').and.returnValue(Promise.resolve(true))} as any;
    const route={snapshot:{queryParamMap:{get:()=>null}}} as any;
    const c=new UsuarioComponent(api as any,{} as any,router,route);
    spyOn(window,'scrollTo').and.stub();
    spyOn(c,'sincronizarDatosCliente').and.stub();
    spyOn(c,'cargarContadorAvisos').and.stub();
    c.abrirModulo('reservas');
    expect(c.moduloActivo).toBe('reservas');
    expect(router.navigate).toHaveBeenCalledWith([],{
      relativeTo:route,queryParams:{modulo:'reservas'},queryParamsHandling:'merge'
    });
    c.abrirModulo('inicio');
    expect(router.navigate).toHaveBeenCalledWith([],{
      relativeTo:route,queryParams:{modulo:'inicio'},queryParamsHandling:'merge'
    });
  });

  it('al volver de Clases a Mis reservas muestra las próximas y no un filtro antiguo', () => {
    const router={navigate:jasmine.createSpy('navigate').and.returnValue(Promise.resolve(true))} as any;
    const route={snapshot:{queryParamMap:{get:()=>null}}} as any;
    const c=new UsuarioComponent(api as any,{} as any,router,route);
    c.moduloActivo='clases';
    c.filtroReservasPortal='historial';
    spyOn(window,'scrollTo').and.stub();
    spyOn(c,'sincronizarDatosCliente').and.stub();
    c.abrirModulo('reservas');
    expect(c.moduloActivo).toBe('reservas');
    expect(c.filtroReservasPortal).toBe('proximas');
    c.filtroReservasPortal='historial';
    c.abrirModulo('reservas');
    expect(c.filtroReservasPortal).toBe('historial');
  });

  it('al restaurar historial no crea nuevas entradas en el navegador', () => {
    const router={navigate:jasmine.createSpy('navigate')} as any;
    const route={snapshot:{queryParamMap:{get:()=>null}}} as any;
    const c=new UsuarioComponent(api as any,{} as any,router,route);
    spyOn(window,'scrollTo').and.stub();
    spyOn(c,'sincronizarDatosCliente').and.stub();
    c.abrirModulo('reservas',true);
    expect(c.moduloActivo).toBe('reservas');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('no muestra preferencias de otro usuario guardadas en el mismo navegador', () => {
    component.enfoqueInicioSeleccionado='Masa muscular';
    component.nivelEntrenamiento='Avanzado';
    component.perfil={nombres:'Otro socio',enfoque_entrenamiento:null,nivel_entrenamiento:null};
    (component as any).aplicarPreferenciasPerfil();

    expect(component.enfoqueInicioSeleccionado).toBe('Cardiovascular');
    expect(component.nivelEntrenamiento).toBe('Principiante');
  });

  it('no marca como guardado el objetivo si la BD de Laravel falla', () => {
    api.actualizarPerfilCliente.and.returnValue(throwError(() => ({
      status: 503, error: { mensaje: 'MySQL sin conexión' }
    })));
    spyOn(component, 'abrirModulo');
    spyOn(component, 'ok');

    component.abrirEnfoqueEntrenamiento('Masa muscular');

    expect(component.enfoqueInicioSeleccionado).toBe('Cardiovascular');
    expect(component.perfil.enfoque_entrenamiento).toBe('Cardiovascular');
    expect(component.errorCasa).toContain('MySQL sin conexión');
    expect(component.ok).not.toHaveBeenCalled();
    expect(component.abrirModulo).not.toHaveBeenCalled();
    expect(component.guardandoPreferenciaEntrenamiento).toBeFalse();
  });

  it('no muestra otro nivel si MySQL rechazó el cambio', () => {
    api.actualizarPerfilCliente.and.returnValue(throwError(() => ({
      status: 503, error: { mensaje: 'No fue posible guardar el nivel' }
    })));
    component.seleccionarNivelEntrenamiento('Avanzado');
    expect(component.nivelEntrenamiento).toBe('Principiante');
    expect(component.perfil.nivel_entrenamiento).toBe('Principiante');
    expect(component.errorCasa).toContain('No fue posible guardar');
  });

  it('usa los datos devueltos por Laravel después de confirmar la actualización', () => {
    const pendiente = new Subject<any>();
    api.actualizarPerfilCliente.and.returnValue(pendiente.asObservable());
    spyOn(component, 'abrirModulo');
    spyOn(component, 'ok');
    component.seleccionarNivelEntrenamiento('Intermedio');

    expect(component.nivelEntrenamiento).toBe('Principiante');
    expect(component.guardandoPreferenciaEntrenamiento).toBeTrue();

    pendiente.next({cliente: {
      ...component.perfil, nivel_entrenamiento: 'Intermedio'
    }});
    pendiente.complete();

    expect(component.nivelEntrenamiento).toBe('Intermedio');
    expect(component.perfil.nivel_entrenamiento).toBe('Intermedio');
    expect(component.guardandoPreferenciaEntrenamiento).toBeFalse();
    expect(component.ok).toHaveBeenCalled();
  });
  it('muestra todos los planes activos registrados por el administrador', () => {
    component.membresiasDisponibles = [
      { id_membresia: 7, nombre: 'Premium', precio: 129, duracion_meses: 3, estado: 'Activo' },
      { id_membresia: 2, nombre: 'Mensualidad 1 mes', precio: 80, duracion_meses: 1, estado: 'Activo' },
      { id_membresia: 9, nombre: 'Plan inactivo', precio: 90, duracion_meses: 1, estado: 'Inactivo' },
      { id_membresia: 10, nombre: '', precio: 10, duracion_meses: 1, estado: 'Activo' }
    ];
    expect(component.planesRenovacion.map((x: any) => x.nombre)).toEqual([
      'Mensualidad 1 mes', 'Premium'
    ]);
  });

  it('muestra solo los tres planes de 1, 2 y 3 meses confirmados en MySQL', () => {
    component.membresiasDisponibles = [
      {id_membresia:1,nombre:'Mensual',precio:80,duracion_meses:1,estado:'Activo'},
      {id_membresia:2,nombre:'Promoción 2 meses',precio:120,duracion_meses:2,estado:'Activo'},
      {id_membresia:3,nombre:'Promoción 3 meses',precio:150,duracion_meses:3,estado:'Activo'},
      {id_membresia:4,nombre:'Plan anual',precio:900,duracion_meses:12,estado:'Activo'},
      {id_membresia:5,nombre:'Duplicado mensual',precio:70,duracion_meses:1,estado:'Activo'}
    ];
    expect(component.planesRenovacion.map((p:any)=>p.id_membresia)).toEqual([1,2,3]);
  });

  it('oculta planes Dummy, precios cero y registros de prueba sin borrar el historial del socio', () => {
    component.membresiasDisponibles = [
      {id_membresia:1,nombre:'Plan Dummy 5',precio:0,duracion_meses:1,estado:'Activo'},
      {id_membresia:2,nombre:'Mensualidad 1 mes',precio:80,duracion_meses:1,estado:'Activo'},
      {id_membresia:3,nombre:'Plan Dummy 3',precio:109,duracion_meses:2,estado:'Activo'},
      {id_membresia:4,nombre:'Promoción 2 meses',precio:120,duracion_meses:2,estado:'Activo'},
      {id_membresia:5,nombre:'Promoción 3 meses',precio:170,duracion_meses:3,estado:'Activo'},
      {id_membresia:6,nombre:'Plan prueba CI',precio:150,duracion_meses:3,estado:'Activo'}
    ];
    expect(component.planesRenovacion.map((p:any) => p.id_membresia)).toEqual([2,4,5]);
  });

  it('exige elegir un plan nuevo si el que estaba seleccionado ya fue eliminado o desactivado', () => {
    component.membresiasDisponibles=[
      {id_membresia:2,nombre:'Mensualidad 1 mes',precio:80,duracion_meses:1,estado:'Activo'}
    ];
    component.pagoForm={id_membresia:99,fecha_inicio:'2026-11-30',metodo_pago:'Yape',numero_operacion:'123'};
    component.membresiaActual=null;
    component.pagos=[];
    component.preseleccionarPlanActual();
    expect(component.planPagoSeleccionado).toBeNull();
    expect(component.pagoForm.id_membresia).toBe(0);
    expect(component.pagoForm.numero_operacion).toBe('');
    component.seleccionarPlanRenovacion(component.planesRenovacion[0]);
    expect(component.planPagoSeleccionado?.id_membresia).toBe(2);
  });

  it('envía nivel y objetivo al entrenador desde el botón principal de Entrenar', () => {
    component.membresiaActual={id_cliente_membresia:3,estado:'Activo'};
    component.rutinas=[];
    component.resumen={rutina_actual:null};
    api.crearSoporteCliente.and.returnValue(of({solicitud:{id_soporte:11,estado:'Pendiente'}}));
    spyOn(component,'abrirModulo').and.stub();
    component.accionEntrenamientoPrincipal();
    expect(api.crearSoporteCliente).toHaveBeenCalledTimes(1);
    const cuerpo=api.crearSoporteCliente.calls.mostRecent().args[0];
    expect(cuerpo.mensaje).toContain('Nivel: Principiante');
    expect(cuerpo.mensaje).toContain('Objetivo: Cardiovascular');
    expect(component.solicitudRutinaPendiente?.id_soporte).toBe(11);
    component.solicitarRutinaConPerfil();
    expect(api.crearSoporteCliente).toHaveBeenCalledTimes(1);
  });

  it('repite la consulta cuando una operación termina mientras ya se estaba sincronizando', () => {
    const primera = new Subject<any>();
    api.cargarPortalCliente.and.returnValues(
      primera.asObservable(),
      of({erroresModulos:[],perfil:{nombres:'Socio'},reservas:[{id_reserva:7,estado:'Reservada'}]})
    );
    component.sincronizarDatosCliente(false);
    component.sincronizarDatosCliente(false);
    expect(api.cargarPortalCliente).toHaveBeenCalledTimes(1);

    primera.next({erroresModulos:[],perfil:{nombres:'Socio'},reservas:[]});
    primera.complete();

    expect(api.cargarPortalCliente).toHaveBeenCalledTimes(2);
    expect(component.reservas.length).toBe(1);
    expect(component.actualizandoModulo).toBeFalse();
  });

  it('bloquea cancelaciones repetidas mientras Laravel guarda la reserva', () => {
    const pendiente = new Subject<any>();
    api.cancelarReserva.and.returnValue(pendiente.asObservable());
    spyOn(component,'sincronizarDatosCliente').and.stub();
    const reserva={id_reserva:7,estado:'Reservada',clase:{nombre:'Yoga'}};

    component.solicitarCancelarReserva(reserva);
    expect(api.cancelarReserva).not.toHaveBeenCalled();
    component.confirmarCancelacionReserva();
    component.confirmarCancelacionReserva();
    expect(api.cancelarReserva).toHaveBeenCalledOnceWith(7);
    expect(component.reservaCancelandoId).toBe(7);

    pendiente.next({mensaje:'Reserva cancelada'});
    pendiente.complete();
    expect(component.reservaCancelandoId).toBe(0);
    expect(component.reservaCancelacionPendiente).toBeNull();
    expect(component.sincronizarDatosCliente).toHaveBeenCalledWith(false);
  });

  it('mantener la reserva cierra el diálogo sin cancelar nada en MySQL', () => {
    const reserva={id_reserva:29,estado:'Reservada',clase:{nombre:'Spinning'}};
    component.solicitarCancelarReserva(reserva);
    expect(component.reservaCancelacionPendiente).toBe(reserva);
    component.cerrarCancelacionReserva();
    expect(component.reservaCancelacionPendiente).toBeNull();
    expect(api.cancelarReserva).not.toHaveBeenCalled();
  });

  it('no permite enviar dos guardados de perfil en un clic repetido', () => {
    component.perfil = {
      nombres: 'Ana', apellidos: 'Cliente', correo: 'ANA@MAIL.COM',
      telefono: '999-888-777', direccion: 'Pucallpa'
    };
    const pendiente = new Subject<any>();
    api.actualizarPerfilCliente.and.returnValue(pendiente.asObservable());
    spyOn(component, 'ok');

    component.guardarPerfil();
    component.guardarPerfil();

    expect(api.actualizarPerfilCliente).toHaveBeenCalledTimes(1);
    expect(component.guardandoPerfil).toBeTrue();
    pendiente.next({ cliente: { ...component.perfil, correo: 'ana@mail.com' } });
    pendiente.complete();
    expect(component.guardandoPerfil).toBeFalse();
    expect(component.perfil.correo).toBe('ana@mail.com');
    expect(component.ok).toHaveBeenCalled();
  });

  it('muestra errores de MySQL en español sin considerar exitosa la operación', () => {
    expect(component.errorApi({ status: 503, error: { mensaje: 'MySQL sin conexión' } }))
      .toBe('MySQL sin conexión');
    expect(component.errorApi({ status: 422, error: {
      errors: { nombre: ['The name has already been taken.'] }
    } })).toContain('ya existe');
    expect(component.errorApi({ status: 500, error: {
      mensaje: 'SQLSTATE[42S02]: Base table not found'
    } })).not.toContain('SQLSTATE');
  });

  it('exige confirmación antes de cerrar la sesión del cliente', () => {
    component.cerrarSesion();
    expect(component.confirmandoSalida).toBeTrue();
    expect(component.cerrarTodasAlSalir).toBeFalse();

    component.confirmandoSalida = false; // El usuario seleccionó «No».
    expect(component.saliendo).toBeFalse();

    component.cerrarTodasSesiones();
    expect(component.confirmandoSalida).toBeTrue();
    expect(component.cerrarTodasAlSalir).toBeTrue();
  });

  it('conserva los cambios del perfil durante las sincronizaciones y recupera el servidor al dejar de editar', () => {
    component.perfil={nombres:'María',apellidos:'Socio',correo:'maria@example.com'};
    api.cargarPortalCliente.and.returnValue(of({
      erroresModulos:[], perfil:{nombres:'Registro anterior',apellidos:'Socio',correo:'maria@example.com'}
    }));
    component.perfilEnEdicion=true;
    component.sincronizarDatosCliente(false);
    expect(component.perfil.nombres).toBe('María');

    component.perfilEnEdicion=false;
    component.sincronizarDatosCliente(false);
    expect(component.perfil.nombres).toBe('Registro anterior');
  });

  it('envía solo el plan elegido y no confirma cobros con una URL de pago inválida', () => {
    component.membresiasDisponibles=[
      {id_membresia:2,nombre:'Mensualidad',precio:80,duracion_meses:1,estado:'Activo'}
    ];
    component.pagoForm={id_membresia:2,fecha_inicio:'2026-12-01'};
    api.checkoutMembresiaMercadoPago.and.returnValue(of({url_pago:'https://example.test/checkout'}));
    component.comprarMembresia();
    expect(api.checkoutMembresiaMercadoPago).toHaveBeenCalledOnceWith({
      id_membresia:2,fecha_inicio:'2026-12-01'
    });
    expect(component.ultimaBoleta).toBeNull();
    expect(component.error).toContain('No se realizó ningún cobro');
    expect(component.procesandoCompra).toBeFalse();
  });

  it('abre el comprobante solo al confirmar la misma membresía en el servidor', () => {
    const pago={id_pago:8,estado_pago:'Completado',monto:80};
    api.pagosCliente.and.returnValue(of([pago]));
    api.comprobantePagoCliente.and.returnValue(of({comprobante:pago}));
    component.abrirBoletaConfirmada(pago);
    expect(api.comprobantePagoCliente).toHaveBeenCalledOnceWith(8);
    expect(component.ultimaBoleta).toBe(pago);
    expect(component.qrOriginalBoleta(pago)).toBeNull();
    expect(component.pasoCheckoutPago).toBe('aprobado');
  });

  describe('Boleta electrónica de una membresía', () => {
    const pago = {id_pago:27, estado_pago:'Completado', monto:'45.00'};
    const cpe = {
      ...pago, comprobante_electronico:true, tipo_documento:'03', estado_sunat:'ACEPTADA',
      numero_comprobante:'BTST-00000017', empresa:{ruc:'00000000000', nombre:'Prueba'},
      fecha_emision:'2026-01-01', valor_resumen:'PRUEBA', qr_texto:'00000000000|03|BTST|17|0.00|45.00|2026-01-01|0|-|PRUEBA'
    };

    beforeEach(() => api.pagosCliente.and.returnValue(of([pago])));

    it('consulta de nuevo el mismo pago sin cobrar ni imprimir la referencia interna', () => {
      const interna = {...pago, comprobante_electronico:false, numero_comprobante:'PG-27'};
      const ventana = spyOn(window, 'open');
      api.comprobantePagoCliente.and.returnValues(of({comprobante:interna}), of({comprobante:cpe}));
      component.abrirBoletaConfirmada(pago);
      expect(component.esDocumentoMembresia(component.ultimaBoleta)).toBeFalse();
      component.imprimirBoleta(interna);
      expect(ventana).not.toHaveBeenCalled();
      component.verificarEstadoPago();
      expect(api.comprobantePagoCliente.calls.allArgs()).toEqual([[27],[27]]);
      expect(api.checkoutMembresiaMercadoPago).not.toHaveBeenCalled();
      expect(api.comprarMembresiaCliente).not.toHaveBeenCalled();
      expect(component.esDocumentoMembresia(component.ultimaBoleta)).toBeTrue();
      expect(component.qrOriginalBoleta(component.ultimaBoleta)).toContain('data:image/svg+xml');
    });

    it('descarta un comprobante ajeno, con otro monto o con un QR que no corresponde', () => {
      for (const cambios of [{id_pago:29}, {monto:9}, {numero_comprobante:'PG-27'},
          {estado_sunat:'RECHAZADA'}, {fecha_emision:'2026-01-02'}, {valor_resumen:'DISTINTO'},
          {qr_texto:null}, {qr_texto:cpe.qr_texto.replace('|17|','|18|')}]) {
        api.comprobantePagoCliente.and.returnValue(of({comprobante:{...cpe, ...cambios}}));
        component.abrirBoletaConfirmada(pago);
        expect(component.ultimaBoleta).toBeNull();
        expect(component.mensajeResultadoCheckout).toContain('No se pudo confirmar');
      }
    });

    it('no muestra como pendiente de cobro un fallo al consultar la boleta', () => {
      api.comprobantePagoCliente.and.returnValue(throwError(() => new Error('Sin respuesta')));
      component.abrirBoletaConfirmada(pago);
      expect(component.ultimaBoleta).toBeNull();
      expect(component.pasoCheckoutPago).toBe('consulta');
      expect(component.consultandoEstadoCheckout).toBeFalse();
      expect(component.mensajeResultadoCheckout).toContain('No se pudo consultar');
    });

    it('cancela la consulta anterior al cambiar de pago y respeta el estado del nuevo pago', () => {
      const anterior = new Subject<any>();
      const otro = {...pago,id_pago:28};
      api.pagosCliente.and.returnValues(of([pago]), of([{...otro,estado_pago:'Pendiente'}]));
      api.comprobantePagoCliente.and.returnValue(anterior);
      component.abrirBoletaConfirmada(pago);
      component.abrirBoletaConfirmada(otro);
      anterior.next({comprobante:cpe});
      expect(component.pasoCheckoutPago).toBe('pendiente');
      expect(component.ultimaBoleta).toBeNull();
      expect(api.comprobantePagoCliente).toHaveBeenCalledOnceWith(27);
    });
  });

  it('Mis pagos distingue una boleta de compra de un pedido pendiente', () => {
    component.abrirBoletaProductoDesdePagos({id_pedido:1});
    expect(api.comprobanteCompraCliente).not.toHaveBeenCalled();
    api.comprobanteCompraCliente.and.returnValue(of({disponible:false,mensaje:'Sin emitir'}));
    component.abrirBoletaProductoDesdePagos({id_venta:42});
    expect(api.comprobanteCompraCliente).toHaveBeenCalledOnceWith(42);
    expect(component.boletaProductoPagos).toBeNull();
    expect(component.mensajeBoletaProductoPagos).toBe('Sin emitir');
    expect(component.qrBoletaProductoPagos).toBeNull();
  });

  it('no duplica la cancelación de pago pendiente y recarga el estado confirmado', () => {
    const pendiente=new Subject<any>();
    api.cancelarSolicitudPago.and.returnValue(pendiente.asObservable());
    spyOn(window,'confirm').and.returnValue(true);
    spyOn(component,'sincronizarDatosCliente').and.stub();
    spyOn(component,'ok').and.stub();

    const pago={id_pago:44,estado_pago:'Pendiente'};
    component.cancelarSolicitudPago(pago);
    component.cancelarSolicitudPago(pago);
    expect(api.cancelarSolicitudPago).toHaveBeenCalledTimes(1);
    expect(component.cancelandoSolicitudPagoId).toBe(44);

    pendiente.next({mensaje:'Solicitud cancelada'});
    pendiente.complete();
    expect(component.cancelandoSolicitudPagoId).toBe(0);
    expect(component.sincronizarDatosCliente).toHaveBeenCalledOnceWith(false);
  });

  it('bloquea iniciar dos sesiones de entrenamiento mientras el servidor responde', () => {
    component.membresiaActual={id_cliente_membresia:3};
    component.resumen={rutina_actual:{
      id_rutina:20,estado:'Activo',detalles:[{id_detalle_rutina:22,ejercicio:'Sentadillas',series:3,repeticiones:12}]
    }};
    const pendiente=new Subject<any>();
    api.iniciarSesionCasaCliente.and.returnValue(pendiente.asObservable());

    component.iniciarEntrenamientoCasa();
    component.iniciarEntrenamientoCasa();
    expect(api.iniciarSesionCasaCliente).toHaveBeenCalledTimes(1);
    expect(component.iniciandoSesionCasa).toBeTrue();

    pendiente.error({status:503,error:{mensaje:'MySQL no disponible'}});
    expect(component.iniciandoSesionCasa).toBeFalse();
    expect(component.errorCasa).toContain('MySQL no disponible');
  });

  it('impide cambiar la contraseña dos veces y libera el formulario al terminar', () => {
    const pendiente=new Subject<any>();
    const auth=jasmine.createSpyObj('AuthService',['cambiarContrasena']);
    auth.cambiarContrasena.and.returnValue(pendiente.asObservable());
    const cliente=new UsuarioComponent(api,auth,{} as any,{} as any);
    cliente.seguridadForm={actual:'anterior123',nueva:'nuevoSecreto123',confirmacion:'nuevoSecreto123'};
    spyOn(cliente,'ok').and.stub();

    cliente.cambiarContrasenaCliente();
    cliente.cambiarContrasenaCliente();
    expect(auth.cambiarContrasena).toHaveBeenCalledTimes(1);
    expect(cliente.guardandoContrasena).toBeTrue();

    pendiente.next({mensaje:'Contraseña actualizada'});
    pendiente.complete();
    expect(cliente.guardandoContrasena).toBeFalse();
    expect(cliente.seguridadForm.actual).toBe('');
  });

  it('rechaza una fecha que no coincide con el día programado sin enviar datos a MySQL', () => {
    const fecha=new Date();
    fecha.setDate(fecha.getDate()+14);
    const y=fecha.getFullYear(),m=String(fecha.getMonth()+1).padStart(2,'0'),d=String(fecha.getDate()).padStart(2,'0');
    const dias=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const diaErroneo=dias[(fecha.getDay()+1)%7];
    const idClase=15;
    component.fechasReserva[idClase]=`${y}-${m}-${d}`;
    spyOn(component, 'ok').and.stub();

    component.reservar({id_clase:idClase,dia_semana:diaErroneo,hora_inicio:'18:00'});
    expect(component.error).toContain('no coincide');
    expect(component.reservaCreandoId).toBe(0);
  });

  it('Elegir fecha y reservar abre calendario dentro de Clases sin ir a la pantalla principal', () => {
    const router={navigate:jasmine.createSpy('navigate')} as any;
    const socio=new UsuarioComponent(api as any,{} as any,router,{} as any);
    socio.moduloActivo='clases';
    // El flujo solo reserva con membresía vigente; preparar datos válidos.
    socio.membresiaActual={id_cliente_membresia:501,estado:'Activo',
      fecha_inicio:'2020-01-01',fecha_fin:'2099-12-31'};
    const fecha=new Date();
    fecha.setDate(fecha.getDate()+2);
    const iso=[fecha.getFullYear(),String(fecha.getMonth()+1).padStart(2,'0'),
      String(fecha.getDate()).padStart(2,'0')].join('-');
    const clase={id_clase:39,nombre:'Entrenamiento funcional',
      dia_semana:['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][fecha.getDay()],
      hora_inicio:'18:00:00',hora_fin:'19:00:00'};
    api.disponibilidadClase.and.returnValue(of({
      id_clase:39,fechas:[{fecha:iso,disponible:true,cupos_disponibles:3}]
    }));
    api.reservarClase.and.returnValue(of({mensaje:'Reserva registrada'}));
    spyOn(socio,'sincronizarDatosCliente').and.stub();
    spyOn(socio,'abrirModulo').and.stub();
    spyOn(socio,'ok').and.stub();

    socio.abrirCalendarioReserva(clase);
    expect(socio.moduloActivo).toBe('clases');
    expect(router.navigate).not.toHaveBeenCalled();
    expect(socio.claseCalendarioReserva).toBe(clase);
    expect(socio.fechasDisponiblesCalendario.map(x=>x.fecha)).toEqual([iso]);
    expect(api.reservarClase).not.toHaveBeenCalled();

    socio.confirmarCalendarioReserva();
    expect(api.reservarClase).not.toHaveBeenCalled();
    expect(socio.error).toContain('Selecciona primero');

    socio.seleccionarFechaCalendario(iso);
    socio.confirmarCalendarioReserva();
    expect(api.reservarClase).toHaveBeenCalledOnceWith(39,iso);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(socio.claseCalendarioReserva).toBeNull();
    expect(socio.abrirModulo).toHaveBeenCalledWith('reservas');
  });

  it('si Laravel no puede verificar cupos permanece en Clases y permite reintentar', () => {
    const router={navigate:jasmine.createSpy('navigate')} as any;
    const socio=new UsuarioComponent(api as any,{} as any,router,{} as any);
    socio.moduloActivo='clases';
    api.disponibilidadClase.and.returnValue(throwError(()=>({status:503})));
    socio.abrirCalendarioReserva({id_clase:40,nombre:'Yoga'});
    expect(socio.errorDisponibilidadCalendario).toContain('No se pudieron comprobar');
    expect(socio.fechasDisponiblesCalendario.length).toBe(0);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(api.reservarClase).not.toHaveBeenCalled();
    socio.cerrarCalendarioReserva();
    expect(socio.moduloActivo).toBe('clases');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('no envía reservas con identificadores inválidos', () => {
    component.reservar({id_clase:0,dia_semana:'Lunes'});
    expect(component.error).toContain('no es válida');
    expect(component.reservaCreandoId).toBe(0);
  });

  it('el botón completar compra recupera el mismo plan y método del pago pendiente', () => {
    component.membresiasDisponibles=[
      {id_membresia:2,nombre:'Mensualidad 1 mes',duracion_meses:1,precio:80,estado:'Activo'}
    ];
    component.pagoForm={id_membresia:0,fecha_inicio:'2026-11-30',metodo_pago:'Yape',numero_operacion:''};
    component.usarPagoPendiente({
      estado_pago:'Pendiente',metodo_pago:'Plin',numero_operacion:'OP123',
      cliente_membresia:{id_membresia:2}
    });
    expect(component.pagoForm.id_membresia).toBe(2);
    expect(component.pagoForm.metodo_pago).toBe('Plin');
    expect(component.pagoForm.numero_operacion).toBe('OP123');
    expect(component.planPagoSeleccionado?.id_membresia).toBe(2);
  });

  it('completar compra no dice guardado cuando el plan pendiente está inactivo', () => {
    component.membresiasDisponibles=[
      {id_membresia:2,nombre:'Mensualidad 1 mes',duracion_meses:1,precio:80,estado:'Inactivo'}
    ];
    component.pagoForm.id_membresia=0;
    component.usarPagoPendiente({
      estado_pago:'Pendiente',metodo_pago:'Yape',
      cliente_membresia:{id_membresia:2}
    });
    expect(component.pagoForm.id_membresia).toBe(0);
    expect(component.error).toContain('ya no está disponible');
    expect(component.toast).toBe('');
  });

  it('separa las reservas próximas del historial real sin modificar datos del socio', () => {
    const hoy=new Date();
    const mañana=new Date(hoy.getFullYear(),hoy.getMonth(),hoy.getDate()+1);
    const ayer=new Date(hoy.getFullYear(),hoy.getMonth(),hoy.getDate()-1);
    const iso=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    const registros=[
      {id_reserva:1,fecha_clase:iso(mañana),estado:'Reservada'},
      {id_reserva:2,fecha_clase:iso(ayer),estado:'Reservada'},
      {id_reserva:3,fecha_clase:iso(ayer),estado:'Asistio'},
      {id_reserva:4,fecha_clase:iso(mañana),estado:'Cancelada'},
      {id_reserva:5,fecha_clase:iso(mañana),estado:'Confirmada'}
    ];
    component.reservas=registros;
    expect(component.reservasProximasPortal.map(r=>r.id_reserva)).toEqual([1,5]);
    expect(component.reservasHistorialPortal.map(r=>r.id_reserva)).toEqual([4,2,3]);
    expect(component.reservasVisiblesPortal.length).toBe(2);
    component.filtroReservasPortal='historial';
    expect(component.reservasVisiblesPortal.map(r=>r.id_reserva)).toEqual([4,2,3]);
    component.filtroReservasPortal='todas';
    expect(component.reservasVisiblesPortal.length).toBe(5);
    expect(component.reservas).toBe(registros);
    expect(api.cancelarReserva).not.toHaveBeenCalled();
  });

  it('muestra estados vacíos reales al filtrar reservas sin registros', () => {
    component.reservas=[];
    expect(component.reservasProximasPortal).toEqual([]);
    expect(component.reservasHistorialPortal).toEqual([]);
    component.filtroReservasPortal='historial';
    expect(component.reservasVisiblesPortal).toEqual([]);
  });

  it('permite revisar la clase y cancela sin guardar datos en MySQL', () => {
    const dia=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][(new Date().getDay()+2)%7];
    const clase={id_clase:27,nombre:'Yoga',dia_semana:dia,hora_inicio:'19:00:00'};
    component.abrirConfirmacionReserva(clase);
    expect(component.clasePendienteConfirmacion).toBe(clase);
    expect(api.reservarClase).not.toHaveBeenCalled();
    component.cerrarConfirmacionReserva();
    expect(component.clasePendienteConfirmacion).toBeNull();
    expect(api.reservarClase).not.toHaveBeenCalled();
  });

  it('confirma reserva una sola vez y lleva a Mis reservas tras guardarla en MySQL', () => {
    const dia=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][(new Date().getDay()+2)%7];
    const clase={id_clase:28,nombre:'Clase funcional',dia_semana:dia,hora_inicio:'19:00:00'};
    const fecha=component.proximaFechaClaseISO(clase);
    api.reservarClase.and.returnValue(of({mensaje:'Reserva registrada'}));
    spyOn(component,'sincronizarDatosCliente').and.stub();
    spyOn(component,'abrirModulo').and.stub();
    spyOn(component,'ok').and.stub();

    component.abrirConfirmacionReserva(clase);
    expect(api.reservarClase).not.toHaveBeenCalled();
    component.confirmarReservaPendiente();
    expect(api.reservarClase).toHaveBeenCalledOnceWith(28,fecha);
    expect(component.clasePendienteConfirmacion).toBeNull();
    expect(component.abrirModulo).toHaveBeenCalledWith('reservas');
    expect(component.sincronizarDatosCliente).toHaveBeenCalledWith(false);
    expect(component.ok).toHaveBeenCalledWith('Reserva registrada');
  });

  it('ofrece ver una reserva existente y no envía una reserva duplicada', () => {
    const dias=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const dia=dias[(new Date().getDay()+2)%7];
    const clase={id_clase:7,dia_semana:dia,hora_inicio:'18:00:00'};
    const fecha=component.proximaFechaClaseISO(clase);
    component.reservas=[{id_reserva:14,id_clase:7,fecha_clase:fecha,estado:'Reservada'}];
    expect(component.reservaActivaParaClase(clase)?.id_reserva).toBe(14);
    spyOn(component,'abrirModulo').and.stub();
    spyOn(component,'ok').and.stub();
    component.reservarProximaClase(clase);
    expect(component.ok).toHaveBeenCalledWith(jasmine.stringMatching(/ya está reservada/));
    expect(component.abrirModulo).toHaveBeenCalledWith('reservas');
    expect(component.error).toBe('');
  });

  it('al abrir Mis rutinas carga la solicitud pendiente real desde el servidor', () => {
    api.soporteCliente.and.returnValue(of([{
      id_soporte:44,asunto:'Solicitud de rutina - Cardiovascular',estado:'Pendiente'
    }]));
    component.cargarSolicitudRutina();
    expect(component.solicitudRutinaPendiente?.id_soporte).toBe(44);
    api.soporteCliente.and.returnValue(of([{
      id_soporte:44,asunto:'Solicitud de rutina - Cardiovascular',estado:'Respondido'
    }]));
    component.cargarSolicitudRutina();
    expect(component.solicitudRutinaPendiente).toBeNull();
  });

  it('enviar rutina con objetivo guarda solicitud y muestra su estado, no inventa ejercicios', () => {
    component.membresiaActual={id_cliente_membresia:9,estado:'Activo'};
    const solicitud={id_soporte:30,asunto:'Solicitud de rutina - Cardiovascular',estado:'Pendiente'};
    api.crearSoporteCliente.and.returnValue(of({mensaje:'Solicitud registrada',solicitud}));
    spyOn(component,'abrirModulo').and.stub();
    spyOn(component,'ok').and.stub();
    component.solicitarRutinaConPerfil();
    expect(api.crearSoporteCliente).toHaveBeenCalledTimes(1);
    expect(component.solicitudRutinaPendiente?.id_soporte).toBe(30);
    expect(component.rutinas).toEqual([]);
    expect(component.abrirModulo).toHaveBeenCalledWith('rutinas');
  });


  it('reprograma la fecha reservada sin ir al inicio ni crear otra reserva', () => {
    const fecha=new Date();
    fecha.setDate(fecha.getDate()+7);
    const proxima=[fecha.getFullYear(),String(fecha.getMonth()+1).padStart(2,'0'),String(fecha.getDate()).padStart(2,'0')].join('-');
    const anterior=new Date();
    anterior.setDate(anterior.getDate()+1);
    const original=[anterior.getFullYear(),String(anterior.getMonth()+1).padStart(2,'0'),String(anterior.getDate()).padStart(2,'0')].join('-');
    const reserva={
      id_reserva:71,id_clase:3,estado:'Reservada',
      fecha_clase:original,clase:{id_clase:3,nombre:'Yoga'}
    };
    api.disponibilidadClase.and.returnValue(of({
      id_clase:3,fechas:[{fecha:proxima,disponible:true,cupos_disponibles:4}]
    }));
    api.reprogramarReserva.and.returnValue(of({mensaje:'Reserva reprogramada'}));
    spyOn(component,'sincronizarDatosCliente').and.stub();
    spyOn(component,'ok').and.stub();
    component.moduloActivo='reservas';
    // Reprogramar también requiere fecha dentro de la membresía.
    component.membresiaActual={id_cliente_membresia:502,estado:'Activo',
      fecha_inicio:'2020-01-01',fecha_fin:'2099-12-31'};

    component.abrirReprogramacionReserva(reserva);
    expect(component.moduloActivo).toBe('reservas');
    expect(component.fechasReprogramacionReserva[0]?.fecha).toBe(proxima);
    expect(api.reprogramarReserva).not.toHaveBeenCalled();
    component.fechaReprogramacionElegida=proxima;
    component.confirmarReprogramacionReserva();
    expect(api.reprogramarReserva).toHaveBeenCalledOnceWith(71,proxima);
    expect(component.reservaReprogramacionPendiente).toBeNull();
    expect(component.moduloActivo).toBe('reservas');
  });

  it('reúne productos y envía una sola solicitud de carrito sin cobrar automáticamente', () => {
    const primero={id_producto:10,nombre_producto:'Agua',precio_venta:5,stock:8};
    const segundo={id_producto:11,nombre_producto:'Guantes',precio_venta:40,stock:3};
    component.pedidoProducto=primero;
    component.pedidoCantidad=2;
    spyOn(component,'ok').and.stub();
    component.agregarAlCarrito();
    component.pedidoProducto=segundo;
    component.pedidoCantidad=1;
    component.agregarAlCarrito();
    expect(component.carritoProductos).toHaveSize(2);
    expect(component.carritoTotalReferencial).toBe(50);
    expect(api.solicitarProductoCliente).not.toHaveBeenCalled();
    api.solicitarCarritoCliente.and.returnValue(of({
      id_pedido:102,estado:'Pendiente',cantidad:3,total_referencial:50
    }));
    spyOn(component,'sincronizarDatosCliente').and.stub();
    component.abrirCarritoProductos();
    component.enviarCarritoProductos();
    expect(api.solicitarCarritoCliente).toHaveBeenCalledOnceWith([
      {id_producto:10,cantidad:2},{id_producto:11,cantidad:1}
    ],'Efectivo',undefined);
    expect(component.moduloActivo).toBe('pagos');
    expect(api.pedidosCliente).toHaveBeenCalledTimes(1);
    expect(component.carritoProductos).toHaveSize(0);
  });


  it('mantiene navegación usable y carga la pantalla solicitada sin esperar otra sección', () => {
    const consultaAnterior=new Subject<any>();
    const respuesta={perfil:{nombres:'Socio',apellidos:'Prueba'},
      resumen:{},membresia:{actual:null,historial:[]},
      productos:[{id_producto:81,nombre_producto:'Producto registrado',precio_venta:15,stock:3}],
      erroresModulos:[]};
    api.cargarPortalCliente.and.returnValues(consultaAnterior.asObservable(), of(respuesta));
    spyOn(component,'cargarContadorAvisos').and.stub();
    spyOn(window,'scrollTo').and.stub();
    component.moduloActivo='rutinas';
    component.cargar();
    expect(component.cargando).toBeTrue();
    component.abrirModulo('productos');
    expect(api.cargarPortalCliente).toHaveBeenCalledWith('productos');
    expect(component.moduloActivo).toBe('productos');
    expect(component.modulosConsultados.has('productos')).toBeTrue();
    expect(component.cargando).toBeFalse();
    expect(component.productosDisponibles.map(p=>p.id_producto)).toEqual([81]);
  });

  it('si falla la API no da una sección como comprobada ni inventa datos del socio', () => {
    api.cargarPortalCliente.and.returnValue(throwError(()=>({status:503,error:{mensaje:'Servidor no disponible'}})));
    spyOn(component,'cargarEstadoSistema').and.stub();
    component.moduloActivo='rutinas';
    component.cargar();
    expect(component.cargando).toBeFalse();
    expect(component.portalCargado).toBeFalse();
    expect(component.modulosConsultados.has('rutinas')).toBeFalse();
    expect(component.rutinas).toEqual([]);
    expect(component.error.length).toBeGreaterThan(0);
  });

});

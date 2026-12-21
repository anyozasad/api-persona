import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { AdminIntegradoComponent } from './admin-integrado.component';

describe('AdminIntegradoComponent - pruebas funcionales del dashboard', () => {
  let component: AdminIntegradoComponent;
  let api: jasmine.SpyObj<any>;

  const fechaHoy = (): string => {
    const hoy = new Date();
    return [
      hoy.getFullYear(),
      String(hoy.getMonth() + 1).padStart(2, '0'),
      String(hoy.getDate()).padStart(2, '0')
    ].join('-');
  };

  beforeEach(() => {
    api = jasmine.createSpyObj('AdminApiService', [
      'estadoOperativo', 'dashboard', 'dashboardRapido', 'clientes', 'membresiasDisponibles',
      'clienteMembresias', 'pagos', 'ventas', 'productos', 'reservas', 'rutinas',
      'asistencias', 'entrenadores', 'clases', 'cajaActual', 'historialCaja', 'movimientoCaja',
      'configuracion', 'guardarConfiguracion', 'estadoSistema', 'restaurarGym',
      'registrarAccesoCodigo', 'cambiarEstadoReserva', 'confirmarPagoPendiente',
      'crearReservaAdmin', 'actualizarReservaAdmin', 'eliminarReservaAdmin', 'comprobantePago', 'verificacionEfsrt', 'completarFotosIniciales',
      'crearMembresia', 'actualizarMembresia', 'eliminarMembresia',
      'crearCliente', 'actualizarCliente', 'enviarWhatsappGym', 'enviarWhatsappTodosGym', 'guardarWhatsappKeyGym',
      'estadoMembresiaCliente', 'contratarMembresia', 'renovarMembresia',
      'actualizarContratoClienteAdmin', 'cancelarContratoClienteAdmin',
      'registrarEntrada', 'registrarSalida', 'registrarCompra'
    ]);

    api.estadoOperativo.and.returnValue(of({
      api: true, database: true, operativo: true, faltantes: []
    }));
    api.dashboardRapido.and.returnValue(of({
      clientes: { activos: 2 },
      reservas: { hoy: 1 },
      membresias: { por_vencer_7_dias: 0 },
      ingresos: { total_mes: 120 },
      actividad: [],
      eventos: []
    }));
    api.dashboard.and.returnValue(of({
      periodo: { fecha: fechaHoy() },
      clientes: { total: 2, activos: 2 },
      asistencias: { hoy: 1 },
      reservas: { hoy: 1 },
      ingresos: { total_mes: 120 },
      membresias: { por_vencer_7_dias: 0, detalle_por_vencer: [] },
      alertas: { total: 0 }
    }));
    [
      'clientes', 'membresiasDisponibles', 'clienteMembresias', 'pagos', 'ventas',
      'productos', 'reservas', 'rutinas', 'asistencias', 'entrenadores', 'clases'
    ].forEach(metodo => api[metodo].and.returnValue(of([])));
    api.estadoMembresiaCliente.and.returnValue(of({tiene_membresia_vigente:false,membresia_actual:null}));
    api.contratarMembresia.and.returnValue(of({}));
    api.renovarMembresia.and.returnValue(of({}));
    api.registrarEntrada.and.returnValue(of({mensaje:'Entrada registrada'}));
    api.registrarSalida.and.returnValue(of({mensaje:'Salida registrada'}));
    api.registrarCompra.and.returnValue(of({mensaje:'Compra registrada'}));
    api.cajaActual.and.returnValue(of({ caja_abierta: false, caja: null }));
    api.historialCaja.and.returnValue(of([]));
    api.configuracion.and.returnValue(of({
      configuracion:{
        nombre_gimnasio:'Mallqui Gym',hora_apertura:'06:00:00',
        hora_cierre:'21:30:00',dias_atencion:['Lunes','Martes']
      },
      estado:{api:true,mysql:true},ultimo_respaldo:null
    }));
    api.estadoSistema.and.returnValue(of({api:true,mysql:true}));
    api.guardarConfiguracion.and.returnValue(of({
      mensaje:'Guardado',configuracion:{
        nombre_gimnasio:'Mallqui Gym',hora_apertura:'06:00:00',hora_cierre:'21:30:00',
        dias_atencion:['Lunes','Martes'],updated_at:'2026-11-11 16:50:00'
      }
    }));

    const auth = { usuario: { nombre_usuario: 'admin', rol: 'Administrador' } } as any;
    const router = { navigate: jasmine.createSpy('navigate') } as any;
    component = new AdminIntegradoComponent(auth, api, router);
  });




  it('filtra ejercicios por el ID de la rutina, incluso si dos rutinas tienen el mismo nombre', () => {
    const rutinas = [
      {id_rutina:41,nombre_rutina:'Fuerza',estado:'Activo',
        detalles:[{id_detalle_rutina:101,ejercicio:'Sentadilla',series:3,repeticiones:10}]},
      {id_rutina:42,nombre_rutina:'Fuerza',estado:'Inactivo',
        detalles:[{id_detalle_rutina:102,ejercicio:'Plancha',series:3,repeticiones:15}]}
    ];
    api.rutinas.and.returnValue(of(rutinas));
    component.rutinas = rutinas;
    component.gdAbrirEjerciciosRutina(rutinas[1]);
    expect(component.gdEjerciciosRutinaSeleccionadaId).toBe(42);
    expect(component.gdEjerciciosVisibles.map(e=>e.id_detalle_rutina)).toEqual([102]);
    component.gdEjerciciosRutinaSeleccionadaId=0;
    expect(component.gdEjerciciosVisibles.length).toBe(2);
  });

  it('protege los ejercicios de rutinas finalizadas contra modificaciones', () => {
    const rutina = {id_rutina:43,nombre_rutina:'Historial',estado:'Finalizado',
      detalles:[{id_detalle_rutina:103,id_rutina:43,ejercicio:'Plancha'}]};
    component.rutinas=[rutina];
    const ejercicio=component.gdEjercicios[0];
    component.gdEditarEjercicio(ejercicio);
    expect(component.gdEjercicioFormularioAbierto).toBeFalse();
    expect(component.error).toContain('finalizada');
    component.gdEliminarEjercicio(ejercicio);
    expect(component.error).toContain('finalizada');
  });

  it('muestra los cuatro indicadores rápidos aunque el resumen completo siga pendiente', () => {
    const respuestaCompleta = new Subject<any>();
    api.dashboard.and.returnValue(respuestaCompleta.asObservable());
    api.dashboardRapido.and.returnValue(of({
      clientes:{activos:9},
      reservas:{hoy:3},
      membresias:{por_vencer_7_dias:2},
      ingresos:{total_mes:475},
      actividad:[{fecha:'2026-12-11 09:00:00',titulo:'Reserva de clase',descripcion:'Movimiento real',tipo:'reserva',destino:'reservas'}],
      eventos:[]
    }));
    component.actualizarDashboardCompleto();
    expect(component.dashboardCargando).toBeTrue();
    expect(component.indicadoresRapidos?.clientes?.activos).toBe(9);
    expect(component.indicadoresRapidos?.ingresos?.total_mes).toBe(475);
    expect(component.actividadRecienteGymDash().length).toBe(1);
  });

  it('conserva el respaldo del resumen completo si falla el endpoint rápido', () => {
    api.dashboardRapido.and.returnValue(throwError(() => new Error('Endpoint no disponible')));
    component.actualizarDashboardCompleto();
    expect(component.dashboard?.clientes?.activos).toBe(2);
    expect(component.dashboardCargando).toBeFalse();
  });

  it('explica los botones de cada área sin tocar los datos ni agregar accesos duplicados', () => {
    const areas=[
      ['clientes','Agregar Socio'],
      ['membresias','Confirmar membresía y pago'],
      ['reservas','Registrar reserva'],
      ['pagos','Confirmar abono'],
      ['clases','Guardar clase'],
      ['rutinas','Agregar ejercicio'],
      ['ventas','Agregar al carrito'],
      ['compras','Registrar compra'],
      ['caja','Abrir caja'],
      ['auditoria','Ver detalles']
    ];
    for (const [seccion, accion] of areas) {
      component.seccion=seccion;
      expect(component.ayudasBotonesActuales.some(item=>item.nombre===accion)).toBeTrue();
      expect(component.ayudasBotonesActuales.every(item=>item.descripcion.length>12)).toBeTrue();
    }
    component.seccion='dashboard';
    expect(component.ayudasBotonesActuales).toEqual([]);
    expect(api.crearReservaAdmin).not.toHaveBeenCalled();
  });

  it('el dashboard orienta por tareas reales y abre los tres pasos correctos', () => {
    expect(component.guiasTareasAdmin['clientes']).toContain('Agregar Socio');
    expect(component.guiasTareasAdmin['membresias']).toContain('Confirmar membresía y pago');
    expect(component.guiasTareasAdmin['reservas']).toContain('socio');
    expect(component.guiasTareasAdmin['ventas']).toContain('venta');
    for (const [seccion, area] of [
      ['clientes', 'socios'],
      ['membresias', 'socios'],
      ['reservas', 'entrenamiento']
    ]) {
      component.seccion=seccion;
      expect(component.areaActualAdmin?.id).toBe(area);
      expect(component.guiaTareaAdmin).toBe(component.guiasTareasAdmin[seccion]);
    }
    component.seccion='dashboard';
    expect(component.areaActualAdmin).toBeUndefined();
    expect(component.guiaTareaAdmin.length).toBeGreaterThan(0);
  });

  it('busca membresías reales por nombre, DNI, plan y estado sin cambiar los registros', () => {
    const registros=[
      {id_cliente_membresia:7, id_cliente:2,
       cliente:{nombres:'César',apellidos:'Pérez',dni:'12345678'},
       membresia:{nombre:'Promoción 3 meses'},estado:'Activo'},
      {id_cliente_membresia:8,id_cliente:3,
       cliente:{nombres:'Marcos',apellidos:'Zumaran',dni:'87654321'},
       membresia:{nombre:'Mensualidad 1 mes'},estado:'Inactivo'}
    ];
    component.membresiasCliente=registros;
    component.membresiasBusqueda='cesar';
    expect(component.membresiasFiltradas).toEqual([registros[0]]);
    component.membresiasBusqueda='87654321';
    expect(component.membresiasFiltradas).toEqual([registros[1]]);
    component.membresiasBusqueda='promocion';
    expect(component.membresiasFiltradas).toEqual([registros[0]]);
    component.membresiasBusqueda='inactivo';
    expect(component.membresiasFiltradas).toEqual([registros[1]]);
    component.membresiasBusqueda='no-existe';
    expect(component.membresiasFiltradas).toEqual([]);
    component.membresiasBusqueda='';
    expect(component.membresiasFiltradas).toEqual(registros);
    expect(component.membresiasCliente).toBe(registros);
    expect(api.clienteMembresias).not.toHaveBeenCalled();
  });

  it('filtra las reservas por socio, DNI, clase, fecha o estado sin modificar datos', () => {
    const reservas=[
      {id_reserva:1,id_cliente:7,cliente:{nombres:'César',apellidos:'Pérez',dni:'12345678'},
        clase:{nombre:'Entrenamiento inicial',entrenador:{nombres:'Germain',apellidos:'Bravo'}},
        fecha_clase:'2026-12-25T05:00:00.000000Z',estado:'Reservada'},
      {id_reserva:2,id_cliente:8,cliente:{nombres:'Marcos',apellidos:'Zumaran',dni:'87654321'},
        clase:{nombre:'Fuerza y masa muscular',entrenador:{nombres:'Andy',apellidos:'Grifa'}},
        fecha_clase:'2026-12-18',estado:'Cancelada'}
    ];
    component.reservas=reservas;
    const casos: Array<[string, any]> = [
      ['cesar',reservas[0]],['12345678',reservas[0]],
      ['entrenamiento',reservas[0]],['germain',reservas[0]],
      ['25/12/2026',reservas[0]],['2026-12-18',reservas[1]],
      ['cancelada',reservas[1]],['87654321',reservas[1]]
    ];
    for (const [buscar,resultado] of casos) {
      component.reservasBusqueda=buscar;
      expect(component.reservasFiltradas).toEqual([resultado]);
    }
    component.reservasBusqueda='no-encontrado';
    expect(component.reservasFiltradas).toEqual([]);
    component.reservasBusqueda='';
    expect(component.reservasFiltradas).toEqual(reservas);
    expect(component.reservas).toBe(reservas);
    expect(api.crearReservaAdmin).not.toHaveBeenCalled();
  });


  it('los nuevos buscadores filtran filas reales y permiten recuperar la lista sin perder datos', () => {
    const pagos=[{id_pago:8,cliente_membresia:{cliente:{nombres:'César',apellidos:'Pérez'},
      membresia:{nombre:'Mensualidad'}},metodo_pago:'Yape',estado_pago:'Completado',
      numero_operacion:'AB123',fecha_pago:'2026-12-03'}];
    component.pagos=pagos;
    component.busquedasTablas['pagos']='cesar';
    expect(component.pagosBuscados).toEqual(pagos);
    component.busquedasTablas['pagos']='03/12/2026';
    expect(component.pagosBuscados).toEqual(pagos);
    component.busquedasTablas['pagos']='no-existe';
    expect(component.pagosBuscados).toEqual([]);
    component.busquedasTablas['pagos']='';
    expect(component.pagosBuscados).toBe(pagos);

    const clases=[{nombre:'Acondicionamiento',dia_semana:'Miércoles',hora_inicio:'18:00',estado:'Activo'}];
    component.clases=clases;
    component.busquedasTablas['clases']='miercoles';
    expect(component.clasesBuscadas).toEqual(clases);

    const proveedores=[{ruc:'20123456789',razon_social:'Servicios Deportivos',estado:'Activo'}];
    component.proveedores=proveedores;
    component.busquedasTablas['proveedores']='20123456789';
    expect(component.proveedoresBuscados).toEqual(proveedores);

    const movimientos=[{id_producto:0,nombre_producto:'Proteína',tipo:'Entrada',motivo:'Compra'}];
    component.kardex=movimientos;
    component.busquedasTablas['kardex']='proteina';
    expect(component.kardexBuscado).toEqual(movimientos);

    const usuarios=[{nombre_usuario:'empleado1',nombres:'Marcos',rol:'Entrenador'}];
    component.usuarios=usuarios;
    component.busquedasTablas['usuarios']='entrenador';
    expect(component.usuariosBuscados).toEqual(usuarios);
    component.busquedasTablas['usuarios']='';
    expect(component.usuariosBuscados).toBe(usuarios);
    expect(component.usuarios).toBe(usuarios);
  });

  it('los filtros de compras, ventas, asistencias, categorías y rutinas no alteran registros', () => {
    const compra=[{id_compra:33,proveedor:{razon_social:'Distribuidora Sur'},
      numero_comprobante:'F001-10',tipo_comprobante:'Factura',fecha_compra:'2026-12-03'}];
    component.compras=compra;
    component.busquedasTablas['compras']='distribuidora';
    expect(component.comprasBuscadas).toEqual(compra);
    const venta=[{id_venta:2,cliente:{nombres:'Ana',apellidos:'López'},
      numero_comprobante:'B002-20',metodo_pago:'Efectivo',fecha_venta:'2026-11-29'}];
    component.ventas=venta;
    component.busquedasTablas['historialVentas']='b002';
    expect(component.ventasBuscadas).toEqual(venta);
    const asistencia=[{cliente:{nombres:'Luis',apellidos:'Soto',dni:'70000000'},
      fecha_hora_entrada:'2026-12-03T10:00:00Z',estado:'Entrada'}];
    component.asistencias=asistencia;
    component.busquedasTablas['asistencias']='03/12/2026';
    expect(component.asistenciasBuscadas).toEqual(asistencia);
    const categorias=[{id_categoria:1,nombre_categoria:'Accesorios',estado:'Activo'}];
    component.categorias=categorias;
    component.busquedasTablas['categorias']='accesorios';
    expect(component.categoriasBuscadas).toEqual(categorias);
    const rutinas=[{id_rutina:3,nombre_rutina:'Fuerza inicial',objetivo:'Masa muscular',
      cliente:{nombres:'Luis',apellidos:'Soto'},estado:'Activo'}];
    component.rutinas=rutinas;
    component.busquedasTablas['rutinas']='masa muscular';
    expect(component.rutinasBuscadas).toEqual(rutinas);
    component.busquedasTablas['rutinas']='no hay';
    expect(component.rutinasBuscadas).toEqual([]);
    expect(component.rutinas).toBe(rutinas);
  });

  it('Inicio muestra un solo estado de datos legacy, sin inventar tablas faltantes', () => {
    component.estadoOperativoDashboard={
      api:true,database:true,operativo:false,base_datos:'gym_system',
      faltantes:['integridad:cajas','integridad:ventas']
    };
    component.dashboard={clientes:{activos:7},ingresos:{total_mes:311}};
    component.dashboardError='';
    component.erroresSincronizacion=[];
    expect(component.soloDatosLegacyPendientes).toBeTrue();
    // Solo se oculta el aviso que bloqueaba la vista Inicio; no se cambia
    // el diagnóstico ni se dice que MySQL está reparado.
    expect(component.mostrarAvisoOperativoInicio).toBeFalse();
    expect(component.estadoConexionDashboard).toBe('Datos por sincronizar');
    expect(component.mensajeSincronizacion).toContain('identificadores o fechas antiguos');
    expect(component.mensajeSincronizacion).not.toContain('faltan 2 tablas');
    component.dashboardError='El resumen no respondió';
    expect(component.mostrarAvisoOperativoInicio).toBeTrue();
    component.dashboardError='';
    component.estadoOperativoDashboard={api:true,database:true,operativo:false,faltantes:['tabla:reservas']};
    expect(component.mostrarAvisoOperativoInicio).toBeTrue();
    component.estadoOperativoDashboard={api:true,database:true,operativo:true,faltantes:[]};
    expect(component.soloDatosLegacyPendientes).toBeFalse();
  });

  it('Comprobar tablas actualiza Inicio y Configuración con el estado real', () => {
    api.diagnosticoEsquema = jasmine.createSpy('diagnosticoEsquema').and.returnValue(of({
      operativo:true, faltantes:[], base_datos:'gym_system'
    }));
    component.estadoOperativoDashboard={
      api:true,database:true,operativo:false,faltantes:['integridad:cajas']
    };
    component.configEstado={api:true,mysql:true,operativo:false,faltantes:['integridad:cajas']};
    component.configDisponible=true;
    expect(component.estadoConfiguracionTexto).toContain('datos antiguos');
    component.consultarEsquemaMysql();
    expect(component.estadoOperativoDashboard.operativo).toBeTrue();
    expect(component.estadoOperativoDashboard.faltantes).toEqual([]);
    expect(component.configEstado.operativo).toBeTrue();
    expect(component.diagnosticoMysql.base_datos).toBe('gym_system');
  });

  it('Configuración muestra mantenimiento desplegable sin duplicar estado MySQL', () => {
    const template = (AdminIntegradoComponent as any).ɵcmp.template;
    expect(template).toBeTruthy();
    // Estado y acciones deben estar en un único bloque consultable,
    // sin ejecutar reparaciones solo por abrir Configuración.
    expect(component.estadoConfiguracionTexto).toBe('Conexión sin verificar');
    expect(component.soloDatosLegacyConfiguracion).toBeFalse();
    component.configDisponible = true;
    component.configEstado = {api:true,mysql:true,operativo:false,faltantes:['integridad:ventas']};
    expect(component.soloDatosLegacyConfiguracion).toBeTrue();
    expect(component.estadoConfiguracionTexto).toContain('datos antiguos por revisar');
  });

  it('regresa desde Caja a la venta sin perder el carrito', () => {
    spyOn(component,'cambiarSegcion').and.stub();
    component.ventaItems=[{id_producto:4,cantidad:2}];
    component.ventaForm.id_cliente=11;
    component.irACajaParaContinuar('ventas');
    expect(component.moduloPendienteTrasCaja).toBe('ventas');
    expect(component.cambiarSegcion).toHaveBeenCalledWith('caja');
    component.volverAlCobroPendiente();
    expect(component.cambiarSegcion).toHaveBeenCalledWith('ventas');
    expect(component.ventaItems).toEqual([{id_producto:4,cantidad:2}]);
    expect(component.ventaForm.id_cliente).toBe(11);
    expect(component.moduloPendienteTrasCaja).toBeNull();
  });

  it('no duplica una compra con dos clics antes de responder el servidor', () => {
    const pendiente=new Subject<any>();
    api.registrarCompra.and.returnValue(pendiente.asObservable());
    component.compraForm={id_proveedor:3,id_producto:0,cantidad:1,precio_compra:0,
      tipo_comprobante:'Factura',numero_comprobante:'F-110'};
    component.compraItems=[{id_producto:8,cantidad:2,precio_compra:20}];
    component.registrarCompra();
    component.registrarCompra();
    expect(api.registrarCompra).toHaveBeenCalledTimes(1);
    expect(component.compraGuardando).toBeTrue();
    pendiente.error(new Error('Error de prueba'));
    expect(component.compraGuardando).toBeFalse();
    expect(component.compraItems.length).toBe(1);
  });

  it('bloquea dos clics de asistencia hasta terminar el primero', () => {
    const pendiente=new Subject<any>();
    api.registrarEntrada.and.returnValue(pendiente.asObservable());
    component.asistenciaCliente=11;
    component.registrarEntrada();
    component.registrarEntrada();
    component.registrarSalida();
    expect(api.registrarEntrada).toHaveBeenCalledTimes(1);
    expect(api.registrarSalida).not.toHaveBeenCalled();
    expect(component.asistenciaGuardando).toBeTrue();
  });

  it('muestra fechas cortas de membresía sin códigos ISO en la tabla', () => {
    expect(component.fechaCortaLegible('2026-12-05T05:00:00.000000Z')).toBe('05/12/2026');
    expect(component.fechaCortaLegible('2027-02-02')).toBe('02/02/2027');
  });

  it('Membresías muestra solo los tres planes publicados en la pantalla principal', () => {
    component.membresiasDisponibles=[
      {id_membresia:4,nombre:'Plan Dummy 10',duracion_meses:10,precio:231,estado:'Activo'},
      {id_membresia:5,nombre:'Promoción 3 meses',duracion_meses:3,precio:150,estado:'Activo'},
      {id_membresia:2,nombre:'Mensualidad 1 mes',duracion_meses:1,precio:80,estado:'Activo'},
      {id_membresia:3,nombre:'Promoción 2 meses',duracion_meses:2,precio:120,estado:'Activo'},
      {id_membresia:6,nombre:'Plan Dummy 1',duracion_meses:11,precio:194,estado:'Activo'}
    ];
    expect(component.planesOfertaPrincipal.map(p=>p.nombre)).toEqual([
      'Mensualidad 1 mes','Promoción 2 meses','Promoción 3 meses'
    ]);
    // Solo filtra el formulario: los datos y las contrataciones antiguas no se borran.
    expect(component.membresiasDisponibles.length).toBe(5);
  });

  it('Membresías impide contratar un plan Dummy oculto sin modificar MySQL', () => {
    component.membresiasDisponibles=[
      {id_membresia:7,nombre:'Plan Dummy 9',duracion_meses:10,precio:224,estado:'Activo'},
      {id_membresia:2,nombre:'Mensualidad 1 mes',duracion_meses:1,precio:80,estado:'Activo'}
    ];
    component.membresiaForm={id_cliente:10,id_membresia:7,metodo_pago:'Yape',numero_operacion:'123456'};
    component.contratarMembresia();
    expect(component.error).toContain('tres planes publicados');
    expect(component.planesOfertaPrincipal.length).toBe(1);
  });

  it('renueva la membresía vigente del mismo socio sin crear un segundo contrato', () => {
    const plan={id_membresia:3,nombre:'Promoción 2 meses',duracion_meses:2,precio:120,estado:'Activo'};
    component.membresiasDisponibles=[plan];
    component.membresiaForm={id_cliente:12,id_membresia:0,metodo_pago:'Yape',numero_operacion:'OPER-001'};
    api.estadoMembresiaCliente.and.returnValue(of({
      tiene_membresia_vigente:true,
      membresia_actual:{id_cliente_membresia:88,id_cliente:12,id_membresia:3,
        estado:'Activo',fecha_fin:'2027-02-05',membresia:plan}
    }));
    spyOn(component,'cargarMembresias').and.stub();
    spyOn(component,'cargarPagos').and.stub();
    spyOn(component,'cargarDashboard').and.stub();
    spyOn(component,'cargarCaja').and.stub();
    spyOn(component,'ok').and.stub();

    component.consultarEstadoMembresiaSocio();
    expect(component.membresiaVigente.id_cliente_membresia).toBe(88);
    expect(component.membresiaForm.id_membresia).toBe(3);
    component.contratarMembresia();
    expect(api.renovarMembresia).toHaveBeenCalledWith({
      id_cliente_membresia:88,metodo_pago:'Yape',numero_operacion:'OPER-001'
    });
    expect(api.contratarMembresia).not.toHaveBeenCalled();
  });

  it('contrata solo cuando el socio no tiene una membresía vigente', () => {
    const plan={id_membresia:2,nombre:'Mensualidad 1 mes',duracion_meses:1,precio:80,estado:'Activo'};
    component.membresiasDisponibles=[plan];
    component.membresiaForm={id_cliente:13,id_membresia:0,metodo_pago:'Plin',numero_operacion:'OPER-002'};
    spyOn(component,'cargarMembresias').and.stub();
    spyOn(component,'cargarPagos').and.stub();
    spyOn(component,'cargarDashboard').and.stub();
    spyOn(component,'cargarCaja').and.stub();
    spyOn(component,'ok').and.stub();

    component.consultarEstadoMembresiaSocio();
    component.membresiaForm.id_membresia=2;
    component.contratarMembresia();
    expect(api.contratarMembresia).toHaveBeenCalledWith({
      id_cliente:13,id_membresia:2,metodo_pago:'Plin',numero_operacion:'OPER-002'
    });
    expect(api.renovarMembresia).not.toHaveBeenCalled();
  });

  it('no registra cobros si no puede comprobar la vigencia del socio', () => {
    const plan={id_membresia:2,nombre:'Mensualidad 1 mes',duracion_meses:1,precio:80,estado:'Activo'};
    component.membresiasDisponibles=[plan];
    component.membresiaForm={id_cliente:13,id_membresia:2,metodo_pago:'Plin',numero_operacion:'OPER-003'};
    api.estadoMembresiaCliente.and.returnValue(throwError(()=>new Error('No disponible')));
    component.consultarEstadoMembresiaSocio();
    expect(component.membresiaEstadoError).toContain('No se pudo comprobar');
    component.contratarMembresia();
    expect(api.contratarMembresia).not.toHaveBeenCalled();
    expect(api.renovarMembresia).not.toHaveBeenCalled();
  });

  it('Planes no guarda si el nombre dice 2 meses pero la duración dice 1', () => {
    component.planForm={nombre:'Promoción 2 meses',duracion_meses:1,precio:85.50,
      descripcion:'',beneficios_texto:'',permite_reservas:true,estado:'Activo'};
    expect(component.planMesesEnNombre).toBe(2);
    component.guardarPlan();
    expect(api.crearMembresia).not.toHaveBeenCalled();
    expect(component.planError).toContain('2 meses');
    expect(component.guardandoPlan).toBeFalse();
  });

  it('Planes no crea un plan gratuito por accidente', () => {
    component.planForm={nombre:'Acceso de prueba',duracion_meses:1,precio:0,
      descripcion:'',beneficios_texto:'',permite_reservas:true,estado:'Activo'};
    component.guardarPlan();
    expect(api.crearMembresia).not.toHaveBeenCalled();
    expect(component.planError).toContain('gratuita');
    expect(component.planGratisConfirmado).toBeFalse();
  });

  it('Planes confirma guardado solamente tras consultar la tarifa persistida en MySQL', () => {
    const tarifa={id_membresia:23,nombre:'Promoción 2 meses',
      duracion_meses:2,precio:'95.50',estado:'Activo',permite_reservas:true};
    component.planForm={nombre:tarifa.nombre,duracion_meses:2,precio:95.50,
      descripcion:'',beneficios_texto:'Acceso al gimnasio',permite_reservas:true,estado:'Activo'};
    api.crearMembresia.and.returnValue(of(tarifa));
    api.membresiasDisponibles.and.returnValue(of([tarifa]));
    component.guardarPlan();
    expect(api.crearMembresia).toHaveBeenCalled();
    expect(api.membresiasDisponibles).toHaveBeenCalled();
    expect(component.planError).toBe('');
    expect(component.planEditandoId).toBe(0);
    expect(component.planForm.nombre).toBe('');
    expect(component.planesMembresia.some(p=>p.id_membresia===23)).toBeTrue();
    expect(component.toast).toContain('verificada en MySQL');
    expect(component.guardandoPlan).toBeFalse();
  });

  it('Planes mantiene el formulario si Laravel rechaza un nombre duplicado', () => {
    component.planForm={nombre:'Mensualidad 1 mes',duracion_meses:1,precio:80,
      descripcion:'',beneficios_texto:'',permite_reservas:true,estado:'Activo'};
    api.crearMembresia.and.returnValue(throwError(()=>({
      status:422,error:{errors:{nombre:['Ya existe una tarifa con ese nombre.']}}
    })));
    component.guardarPlan();
    expect(component.planError).toContain('Ya existe');
    expect(component.planForm.nombre).toBe('Mensualidad 1 mes');
    expect(component.guardandoPlan).toBeFalse();
  });

  it('Planes no informa éxito cuando el GET posterior no encuentra la tarifa', () => {
    component.planForm={nombre:'Anual',duracion_meses:12,precio:700,
      descripcion:'',beneficios_texto:'',permite_reservas:true,estado:'Activo'};
    api.crearMembresia.and.returnValue(of({id_membresia:32,nombre:'Anual'}));
    api.membresiasDisponibles.and.returnValue(of([]));
    component.guardarPlan();
    expect(component.planError).toContain('no coincide');
    expect(component.planForm.nombre).toBe('Anual');
    expect(component.toast).not.toContain('Tarifa creada');
    expect(component.guardandoPlan).toBeFalse();
  });

  it('consulta las tarifas sin pedir contratos de socios al abrir Planes y Precios', () => {
    api.membresiasDisponibles.and.returnValue(of([{
      id_membresia: 9, nombre: 'Mensualidad', precio: 80, estado: 'Activo'
    }]));
    component.cargarMembresias(false);
    expect(api.membresiasDisponibles).toHaveBeenCalled();
    expect(api.clienteMembresias).not.toHaveBeenCalled();
    expect(component.planesError).toBe('');
    expect(component.planesCargando).toBeFalse();
    expect(component.planesMembresia.length).toBe(1);
  });

  it('distingue un error de MySQL de una lista vacía de tarifas', () => {
    api.membresiasDisponibles.and.returnValue(throwError(() => ({
      status: 503,
      error: { codigo: 'COLUMNAS_PLANES_AUSENTES', mensaje: 'Faltan columnas en membresias.' }
    })));
    component.cargarMembresias(false);
    expect(component.planesCargando).toBeFalse();
    expect(component.planesError.length).toBeGreaterThan(0);
  });

  it('Membresías mantiene diferencia entre MySQL caído y cero contratos reales', () => {
    api.membresiasDisponibles.and.returnValue(of([
      { id_membresia: 3, nombre: 'Mensual', duracion_meses: 1, precio: 80, estado: 'Activo' }
    ]));
    api.clienteMembresias.and.returnValue(throwError(() => ({
      status: 503,
      error: {
        codigo: 'ESQUEMA_MEMBRESIAS_INCOMPLETO',
        mensaje: 'Falta la tabla cliente_membresia.',
        faltantes: ['tabla:cliente_membresia']
      }
    })));
    component.cargarMembresias();
    expect(component.membresiasCargando).toBeFalse();
    expect(component.membresiasError).toContain('cliente_membresia');
    expect(component.membresiasDisponibles.length).toBe(1);
  });

  it('Membresías consulta los contratos reales y no muestra errores con lista válida', () => {
    const contratos=[{
      id_cliente_membresia: 7, id_cliente: 2, id_membresia: 3,
      fecha_inicio: '2026-11-20', fecha_fin: '2026-12-19', estado: 'Activo'
    }];
    api.clienteMembresias.and.returnValue(of(contratos));
    component.cargarMembresias();
    expect(component.membresiasCliente).toEqual(contratos);
    expect(component.membresiasCargando).toBeFalse();
    expect(component.membresiasError).toBe('');
  });

  it('Progreso Físico identifica la tabla de mediciones faltante sin habilitar Guardar', () => {
    component.progresoDatos = {
      socio: {id_cliente: 1},
      medidas: [],
      rutina: null,
      faltantes: ['tabla:progreso_medidas','tabla:rutinas'],
      advertencias: ['Mediciones pendientes de preparar: tabla:progreso_medidas']
    };
    expect(component.medicionesProgresoIncompletas).toBeTrue();
  });

  it('Progreso Físico permite una medición cuando existe su esquema', () => {
    component.progresoDatos = {
      socio: {id_cliente: 1}, medidas: [], rutina: null,
      faltantes: ['tabla:rutinas'], advertencias: []
    };
    expect(component.medicionesProgresoIncompletas).toBeFalse();
  });

  it('habilita la creación de cuenta para un socio nuevo sin ocultar los campos de acceso', () => {
    component.nuevoCliente();
    expect(component.clienteForm.crear_acceso).toBeTrue();
    expect(component.clienteFormularioAbierto).toBeTrue();
    expect(component.validacionesPendientesCliente.join(' ')).toContain('Usuario de acceso');
    expect(component.validacionesPendientesCliente.join(' ')).toContain('Contraseña temporal');
  });

  it('explica por qué está bloqueado Registrar cliente sin enviar datos incompletos a Laravel', () => {
    component.nuevoCliente();
    component.clienteForm={
      dni:'123',nombres:'',apellidos:'',
      telefono:'',correo:'correo-invalido',direccion:'',estado:'Activo',
      crear_acceso:true,nombre_usuario:'',contrasena:'abc'
    };
    const mensajes=component.validacionesPendientesCliente.join(' ');
    expect(mensajes).toContain('DNI');
    expect(mensajes).toContain('Nombres');
    expect(mensajes).toContain('Apellidos');
    expect(mensajes).toContain('Correo');
    expect(mensajes).toContain('Usuario');
    expect(mensajes).toContain('Contraseña');
    component.guardarCliente();
    expect(api.crearCliente).not.toHaveBeenCalled();
    expect(component.clienteRegistroError).toContain('Revisa los datos');
    expect(component.clienteFormularioAbierto).toBeTrue();
    component.clienteForm={
      ...component.clienteForm, dni:'12345678',nombres:'Socio',
      apellidos:'Correcto',correo:'valido@example.test',nombre_usuario:'socio-correcto',
      contrasena:'Password123'
    };
    expect(component.validacionesPendientesCliente).toEqual([]);
  });

  it('muestra el error de validación al registrar cliente y conserva lo escrito', () => {
    api.crearCliente.and.returnValue(throwError(()=>({
      status:422,
      error:{errors:{correo:['Este correo ya tiene una cuenta de acceso.']}}
    })));
    component.nuevoCliente();
    component.clienteForm={
      dni:'80443322',nombres:'Socio',apellidos:'De Prueba',
      telefono:'',correo:'repetido@ejemplo.test',direccion:'',estado:'Activo',
      crear_acceso:true,nombre_usuario:'usuario.socio',contrasena:'ClaveTest123!'
    };

    component.guardarCliente();

    expect(api.crearCliente).toHaveBeenCalled();
    expect(component.guardandoCliente).toBeFalse();
    expect(component.clienteFormularioAbierto).toBeTrue();
    expect(component.clienteRegistroError).toContain('Este correo ya tiene una cuenta');
    expect(component.clienteForm.dni).toBe('80443322');
  });

  it('registra cuenta de acceso del socio y conserva el usuario para comprobar el portal', () => {
    api.crearCliente.and.returnValue(of({cliente:{id_cliente:45},mensaje:'Cliente registrado correctamente.'}));
    spyOn(component,'cambiarSegcion').and.stub();
    spyOn(component,'cargarClientes').and.stub();
    spyOn(component,'cargarDashboard').and.stub();
    component.nuevoCliente();
    component.clienteForm={
      dni:'80443321',nombres:'Socio',apellidos:'Portal',
      telefono:'',correo:' SOCIO@EJEMPLO.TEST ',direccion:'',estado:'Activo',
      crear_acceso:true,nombre_usuario:' portal.socio ',contrasena:'ClaveTest123!'
    };

    component.guardarCliente();

    expect(api.crearCliente).toHaveBeenCalledWith(jasmine.objectContaining({
      dni:'80443321',correo:'socio@ejemplo.test',nombre_usuario:'portal.socio',crear_acceso:true
    }));
    expect(component.ultimoAccesoCliente).toBe('portal.socio');
    expect(component.clienteFormularioAbierto).toBeFalse();
    expect(component.cambiarSegcion).toHaveBeenCalledWith('membresias');
  });

  it('solo permite comprobantes de pagos completados, no pendientes', () => {
    component.verComprobantePago({id_pago: 2,estado_pago:'Pendiente'});
    expect(api.comprobantePago).not.toHaveBeenCalled();
    expect(component.comprobanteDatos).toBeNull();
    expect(component.error).toContain('no existe un pago confirmado');
  });

  it('consulta el comprobante real por id de pago y no por id de suscripcion', () => {
    const registro={id_pago: 7,estado_pago:'Completado'};
    const comprobante={
      numero_comprobante:'B001-00000007',estado_pago:'Completado',
      cliente:'Cliente prueba',monto:50,nota_tributaria:'Constancia interna'
    };
    api.comprobantePago.and.returnValue(of(comprobante));
    component.pagos=[registro];
    component.documentoPagoId=7;

    component.generarComprobanteMembresia();

    expect(api.comprobantePago).toHaveBeenCalledOnceWith(7);
    expect(component.comprobanteDatos).toEqual(comprobante);
  });

  it('rechaza consultar un pago no confirmado aunque este seleccionado', () => {
    component.pagos=[{id_pago:5,estado_pago:'Rechazado'}];
    component.documentoPagoId=5;

    component.generarComprobanteMembresia();

    expect(api.comprobantePago).not.toHaveBeenCalled();
    expect(component.comprobanteDatos).toBeNull();
    expect(component.error).toContain('Selecciona un pago confirmado');
  });

  it('Gastos detecta una caja abierta en historial si la consulta de caja dice cerrada', () => {
    component.caja={caja_abierta:false,caja:null};
    component.historialCaja=[{id:7,estado:'abierta',fecha_apertura:'2026-11-11 08:00:00'}];
    expect(component.cajaInconsistente).toBeTrue();
    expect(component.etiquetaCaja(component.historialCaja[0])).toBe('Caja #7');
    expect(component.etiquetaCaja({})).toBe('Caja sin número registrado');
  });

  it('Gastos no permite registrar un egreso sin saldo verificado', () => {
    component.gastoForm={descripcion:'Limpieza',monto:130};
    component.caja={caja_abierta:true,resumen:{monto_esperado:100},caja:{movimientos:[]}};
    component.registrarGasto();
    expect(component.error).toContain('supera el saldo disponible');
    expect(api.movimientoCaja).not.toHaveBeenCalled();

    component.caja={caja_abierta:false,caja:null};
    component.gastoForm={descripcion:'Limpieza',monto:20};
    component.registrarGasto();
    expect(component.error).toContain('Debes comprobar');
    expect(api.movimientoCaja).not.toHaveBeenCalled();
  });

  it('Gastos consulta estado e historial de caja como una sola revisión', () => {
    const actual={caja_abierta:true,caja:{id_caja:3,movimientos:[]},resumen:{monto_esperado:100}};
    api.cajaActual.and.returnValue(of(actual));
    api.historialCaja.and.returnValue(of([{id_caja:3,estado:'Abierta'}]));

    component.cargarCaja();

    expect(api.cajaActual).toHaveBeenCalled();
    expect(api.historialCaja).toHaveBeenCalled();
    expect(component.caja).toEqual(actual);
    expect(component.historialCaja[0].id_caja).toBe(3);
    expect(component.cajaError).toBe('');
    expect(component.cajaCargando).toBeFalse();
  });

  it('Pagos conserva el historial anterior y muestra error distinto de lista vacía', () => {
    const previos=[{id_pago:20,monto:50,estado_pago:'Completado'}];
    component.pagos=previos;
    api.pagos.and.returnValue(throwError(() => ({
      status:503,error:{codigo:'PAGOS_ESQUEMA_INCOMPLETO',faltantes:['tabla:pagos_membresia']}
    })));
    component.cargarPagos();
    expect(component.pagos).toEqual(previos);
    expect(component.pagosCargando).toBeFalse();
    expect(component.pagosError).toContain('pendientes de reparar');
  });

  it('Pagos no muestra como error propio el fallo independiente de Caja', () => {
    component.seccion='pagos';
    component.error='';
    api.cajaActual.and.returnValue(throwError(() => ({
      status:503,error:{codigo:'ESQUEMA_MODULO_INCOMPLETO'}
    })));
    api.historialCaja.and.returnValue(of([]));
    component.cargarCaja();
    expect(component.cajaError).toContain('caja actual');
    expect(component.error).toBe('');
  });

  it('Caja conserva el estado abierto si únicamente falla el historial de MySQL', () => {
    const real={caja_abierta:true,caja:{id_caja:8,movimientos:[]},resumen:{monto_esperado:80}};
    api.cajaActual.and.returnValue(of(real));
    api.historialCaja.and.returnValue(throwError(() => ({
      status:503,error:{mensaje:'Falta la tabla movimientos_caja'}
    })));
    component.historialCaja=[{id_caja:7,estado:'Cerrada'}];

    component.cargarCaja();

    expect(component.caja).toEqual(real);
    expect(component.historialCaja).toEqual([{id_caja:7,estado:'Cerrada'}]);
    expect(component.cajaError).toContain('historial');
    expect(component.cajaCargando).toBeFalse();
  });

  it('Reservas mantiene las confirmadas previamente si la actualización de MySQL falla', () => {
    const anteriores=[{id_reserva:19,id_cliente:4,estado:'Reservada'}];
    component.reservas=anteriores;
    api.reservas.and.returnValue(throwError(() => ({
      status:503,error:{mensaje:'No se pudo consultar reservas'}
    })));
    component.cargarReservas();
    expect(component.reservas).toEqual(anteriores);
    expect(component.error).toContain('Laravel devolvió un error 503');
  });

  it('al navegar General y Avanzado conserva horarios reales y no habilita datos demo', () => {
    component.configDisponible=true;
    component.configuracionForm={
      ...component.configuracionForm,nombre_gimnasio:'Mallqui Gym',
      hora_apertura:'06:00',hora_cierre:'21:30',
      frase_publicitaria:'Descripción del gimnasio desde MySQL',
      horario_detalle:'Horario personalizado'
    };
    component.gdSeleccionarConfigTab('avanzado');
    expect(component.configuracionForm.hora_cierre).toBe('21:30');
    expect(component.gdConfigTab).toBe('avanzado');
    component.gdMostrarHerramientasAvanzadas=true;
    component.gdSeleccionarConfigTab('general');
    expect(component.configuracionForm.frase_publicitaria).toContain('MySQL');
    expect(component.configuracionForm.horario_detalle).toBe('Horario personalizado');
    expect(component.gdConfigTab).toBe('general');
    expect(api.guardarConfiguracion).not.toHaveBeenCalled();
  });

  it('Configuración carga datos de MySQL y diferencia conexión de esquema', () => {
    api.estadoOperativo.and.returnValue(of({
      api:true,database:true,operativo:false,faltantes:['reservas','clases']
    }));

    component.cargarConfiguracion();

    expect(component.configDisponible).toBeTrue();
    expect(component.configCargando).toBeFalse();
    expect(component.configuracionForm.hora_apertura).toBe('06:00');
    expect(component.estadoConfiguracionTexto).toContain('esquema pendiente');
    expect(component.configEstado.faltantes.length).toBe(2);
  });

  it('Configuración nunca guarda los ejemplos de horas si el fin de semana está vacío', () => {
    component.configuracionForm.horario_detalle='Horario personalizado';
    component.gdFinSemanaInicio='';
    component.gdFinSemanaCierre='';
    expect((component as any).gdDetalleConFinSemana()).toBe('Horario personalizado');
    component.gdFinSemanaInicio='08:00';
    component.gdFinSemanaCierre='20:00';
    expect((component as any).gdDetalleConFinSemana()).toContain('Sábados y domingos: 08:00-20:00');
    component.gdFinSemanaInicio='28:00';
    expect((component as any).gdDetalleConFinSemana()).toBeNull();
    expect(component.error).toContain('válidas');
  });

  it('Configuración rechaza horarios falsos y RUC inválido antes de guardar', () => {
    component.configDisponible=true;
    component.configuracionForm={
      nombre_gimnasio:'Mallqui Gym',ruc:'123',hora_apertura:'06:00',
      hora_cierre:'21:30',dias_atencion:['Lunes'],correo:''
    };
    component.guardarConfiguracion();
    expect(component.error).toContain('11 dígitos');

    component.configuracionForm.ruc='';
    component.configuracionForm.hora_cierre='05:00';
    component.guardarConfiguracion();
    expect(component.error).toContain('posterior a la apertura');
    expect(api.guardarConfiguracion).not.toHaveBeenCalled();
  });

  it('Configuración evita usar datos ficticios cuando Laravel no responde', () => {
    api.configuracion.and.returnValue(throwError(()=>new Error('backend offline')));
    spyOn(component as any,'mostrarError').and.stub();

    component.cargarConfiguracion();

    expect(component.configDisponible).toBeFalse();
    expect(component.configCargando).toBeFalse();
    expect(component.configError).toContain('Laravel');
    expect(component.estadoConfiguracionTexto).toBe('Conexión sin verificar');
  });

  it('muestra requisitos funcionales por áreas sin un botón Todas las funciones', () => {
    expect(component.menuPrincipal.map(grupo => grupo.titulo)).toEqual([
      'Socios y membresías','Clases y entrenamiento','Productos e inventario',
      'Ventas y caja','Atención al socio','Administración','Organización interna'
    ]);
    const todos = component.menuPrincipal.flatMap(grupo => grupo.items.map(item => item.id));
    expect(todos.length).toBe(43);
    expect(new Set(todos).size).toBe(todos.length);

    for (const id of [
      'clientes','membresias','pagos','renovaciones',
      'reservas','clases','seguimiento',
      'productos','categorias','proveedores','compras','inventario','kardex',
      'ventas','historial-ventas','caja','gastos','soporte','comunicacion',
      'reportes-admin','reporte-asistencias','usuarios','auditoria','configuracion',
      'mantenimiento-sistema','verificacion-efsrt'
    ]) {
      expect(todos).toContain(id);
      expect((component as any).normalizarSegcion(id)).toBe(id);
    }
    for(const retirado of ['planes','asistencias','rutinas']){
      expect(todos).not.toContain(retirado);
    }
    expect((component as any).normalizarSegcion('planes')).toBe('membresias');
    expect((component as any).normalizarSegcion('asistencias')).toBe('reservas');
    expect((component as any).normalizarSegcion('rutinas')).toBe('reservas');
    expect((component as any).normalizarSegcion('catalogo')).toBe('dashboard');
    expect(component.menuPrincipal.some(grupo => grupo.id === 'apps')).toBeFalse();
    expect(component.accesosPrincipalesAdmin.map(item=>item.id)).toEqual([
      'clientes','reservas','productos','ventas','pagos'
    ]);
    expect(component.accesosAdministracionAdmin.map(item=>item.id)).toEqual([
      'reportes-admin','configuracion'
    ]);
    expect(component.accesosDirectosAdmin.map(item=>item.id)).toEqual([
      'clientes','reservas','productos','ventas','pagos'
    ]);
    expect(component.mostrarGestionAvanzada).toBeFalse();
  });


  it('muestra pocas opciones por área y conserva las 43 funciones administrativas vigentes', () => {
    const grupos=component.menuPrincipal;
    expect(grupos).toHaveSize(7);
    for(const grupo of grupos){
      const secundarios=grupo.items.filter(item=>!component.accesosDirectosAdmin.some(principal=>principal.id===item.id));
      expect(component.opcionesVisiblesGrupo(grupo).length).toBe(Math.min(2,secundarios.length));
      const extras=component.cantidadOpcionesSecundarias(grupo);
      expect(extras).toBe(secundarios.length-component.opcionesVisiblesGrupo(grupo).length);
      component.alternarOpcionesMenu(grupo.id);
      expect(component.opcionesVisiblesGrupo(grupo).map(x=>x.id).sort())
        .toEqual(secundarios.map(x=>x.id).sort());
      component.alternarOpcionesMenu(grupo.id);
    }
    const todos=grupos.flatMap(grupo=>grupo.items.map(item=>item.id));
    expect(new Set(todos).size).toBe(43);
  });

  it('recupera un módulo al recargar /admin y registra la navegación en la URL',()=>{
    const route={
      snapshot:{
        data:{},
        routeConfig:{path:'admin'},
        queryParamMap:{get:(campo:string)=>campo==='modulo'?'galeria':null}
      }
    } as any;
    const router={navigate:jasmine.createSpy('navigate').and.returnValue(Promise.resolve(true))} as any;
    const c=new AdminIntegradoComponent(
      {usuario:{nombre_usuario:'admin',rol:'Administrador'}} as any,api,router,route
    );
    spyOn(c,'actualizarDashboardCompleto').and.stub();
    spyOn(c as any,'cargarSegcion').and.stub();
    spyOn(window,'scrollTo').and.stub();
    try{
      c.ngOnInit();
      expect(c.seccion).toBe('galeria');
      c.cambiarSegcion('pagos');
      expect(c.seccion).toBe('pagos');
      expect(router.navigate).toHaveBeenCalledWith([],{
        relativeTo:route,
        queryParams:{modulo:'pagos'},
        queryParamsHandling:'merge',
        replaceUrl:false
      });
      c.cambiarSegcion('dashboard');
      expect(router.navigate).toHaveBeenCalledWith([],{
        relativeTo:route,
        queryParams:{modulo:null},
        queryParamsHandling:'merge',
        replaceUrl:false
      });
    }finally{c.ngOnDestroy();}
  });

  it('desde una ruta directa el botón de otro módulo cambia la dirección real', () => {
    const route = {snapshot:{
      data:{seccion:'productos'},
      routeConfig:{path:'productos'},
      queryParamMap:{get:()=>null}
    }} as any;
    const router = {navigate:jasmine.createSpy('navigate').and.returnValue(Promise.resolve(true))} as any;
    const c = new AdminIntegradoComponent({usuario:{rol:'Administrador'}} as any,api,router,route);
    spyOn(c as any,'cargarSegcion').and.stub();
    c.ngOnInit();
    try {
      expect(c.seccion).toBe('productos');
      c.cambiarSegcion('clientes');
      expect(router.navigate).toHaveBeenCalledWith(['/admin'],{
        queryParams:{modulo:'clientes'}
      });
    } finally { c.ngOnDestroy(); }
  });

  it('Atrás y Adelante recuperan el módulo sin volver al inicio por error', () => {
    const parametros = new BehaviorSubject<{get:(k:string)=>string|null}>({get:(k:string)=>k==='modulo'?'productos':null});
    const route = {snapshot:{
      data:{},
      routeConfig:{path:'admin'},
      queryParamMap:{get:(k:string)=>k==='modulo'?'productos':null}
    },queryParamMap:parametros.asObservable()} as any;
    const router = {navigate:jasmine.createSpy('navigate').and.returnValue(Promise.resolve(true))} as any;
    const c = new AdminIntegradoComponent({usuario:{rol:'Administrador'}} as any,api,router,route);
    const cargar = spyOn(c as any,'cargarSegcion').and.stub();
    c.ngOnInit();
    try {
      expect(c.seccion).toBe('productos');
      parametros.next({get:(k:string)=>k==='modulo'?'pagos':null});
      expect(c.seccion).toBe('pagos');
      expect(cargar).toHaveBeenCalledWith('pagos');
      parametros.next({get:(k:string)=>k==='modulo'?'productos':null});
      expect(c.seccion).toBe('productos');
      expect(cargar).toHaveBeenCalledWith('productos');
    } finally {c.ngOnDestroy();}
  });

  it('registrar socio desde /clientes conserva el acceso al pasar a Membresías', () => {
    const route={snapshot:{
      data:{seccion:'clientes'},routeConfig:{path:'clientes'},
      queryParamMap:{get:()=>null}
    }} as any;
    const router={navigate:jasmine.createSpy('navigate').and.returnValue(Promise.resolve(true))} as any;
    const c=new AdminIntegradoComponent({usuario:{rol:'Administrador'}} as any,api,router,route);
    c.clienteForm={
      dni:'88776654',nombres:'Cuenta',apellidos:'Portal Verificado',
      telefono:'987654321',correo:'cuenta-portal-ci@example.test',direccion:'',
      estado:'Activo',crear_acceso:true,nombre_usuario:'portal-cliente-e2e',
      contrasena:'AccesoPortalTemporal2026!'
    };
    spyOn(c,'cargarClientes').and.stub();
    spyOn(c,'cargarDashboard').and.stub();
    api.crearCliente.and.returnValue(of({cliente:{id_cliente:52}}));
    c.guardarCliente();
    expect(router.navigate).toHaveBeenCalledWith(['/admin'],{
      queryParams:{modulo:'membresias'},
      state:{mallquiAltaSocio:{idCliente:52,nombreUsuario:'portal-cliente-e2e'}}
    });
  });

  it('Membresías recupera el socio creado y muestra su usuario de acceso', () => {
    const route={snapshot:{
      data:{},routeConfig:{path:'admin'},
      queryParamMap:{get:(k:string)=>k==='modulo'?'membresias':null}
    }} as any;
    const router={
      navigate:jasmine.createSpy('navigate'),
      getCurrentNavigation:()=>({extras:{
        state:{mallquiAltaSocio:{idCliente:52,nombreUsuario:'portal-cliente-e2e'}}
      }})
    } as any;
    const c=new AdminIntegradoComponent({usuario:{rol:'Administrador'}} as any,api,router,route);
    spyOn(c as any,'cargarSegcion').and.stub();
    c.ngOnInit();
    try{
      expect(c.seccion).toBe('membresias');
      expect(c.membresiaForm.id_cliente).toBe(52);
      expect(c.ultimoAccesoCliente).toBe('portal-cliente-e2e');
    }finally{c.ngOnDestroy();}
  });

  it('abre la función secundaria y cierra el selector para no tapar la pantalla', () => {
    spyOn(window,'scrollTo').and.stub();
    spyOn(component as any,'cargarSegcion').and.stub();
    component.mostrarGestionAvanzada=true;
    component.cambiarSegcion('proveedores');
    expect(component.seccion).toBe('proveedores');
    expect(component.moduloSecundarioSeleccionado).toBe('proveedores');
    expect(component.mostrarGestionAvanzada).toBeFalse();
    expect(Object.values(component.navGroups).some(Boolean)).toBeFalse();
    expect(component.descripcionOpcionMenu('productos')).toContain('fotografías');
    component.cambiarSegcion('clientes');
    expect(component.mostrarGestionAvanzada).toBeFalse();
  });

  it('UX muestra un área por vez y conserva todas las funciones secundarias', () => {
    expect(component.menuPrincipal).toHaveSize(7);
    for(const grupo of component.menuPrincipal){
      component.grupoComplementarioSeleccionado=grupo.id;
      expect(component.opcionesSelectorArea().map(item=>item.id))
        .toEqual(component.opcionesSelectorGrupo(grupo).map(item=>item.id));
      expect(component.opcionesSelectorArea().length).toBeLessThan(8);
    }
    component.seccion='gastos';
    component.mostrarGestionAvanzada=false;
    component.alternarGestionAvanzada();
    expect(component.grupoComplementarioSeleccionado).toBe('finance');
    expect(component.moduloSeleccionadoEnArea).toBe('gastos');
    component.grupoComplementarioSeleccionado='training';
    expect(component.moduloSeleccionadoEnArea).toBe('');
    component.alternarGestionAvanzada();
    expect(component.mostrarGestionAvanzada).toBeFalse();
  });

  it('selector sencillo conserva las funciones sin duplicar los accesos principales', () => {
    const grupo=component.menuPrincipal.find(g=>g.id==='operations')!;
    const visibles=component.opcionesSelectorGrupo(grupo).map(item=>item.id);
    expect(visibles).toContain('inventario');
    expect(visibles).toContain('proveedores');
    expect(visibles).not.toContain('productos');

    spyOn(window,'scrollTo').and.stub();
    const cargar=spyOn(component as any,'cargarSegcion').and.stub();
    const selector=document.createElement('select');
    selector.add(new Option('Control de inventario','inventario'));
    selector.addEventListener('change',evento=>component.seleccionarModuloSecundario(evento));
    selector.value='inventario';
    selector.dispatchEvent(new Event('change'));

    expect(component.seccion).toBe('inventario');
    expect(component.moduloSecundarioSeleccionado).toBe('inventario');
    expect(cargar).toHaveBeenCalledOnceWith('inventario');

    const inexistente=document.createElement('select');
    inexistente.add(new Option('Módulo inexistente','no-existe'));
    inexistente.addEventListener('change',evento=>component.seleccionarModuloSecundario(evento));
    inexistente.dispatchEvent(new Event('change'));
    expect(component.seccion).toBe('inventario');
    expect(cargar).toHaveBeenCalledTimes(1);
  });

  it('buscar inventario abre inventario y no la ficha de productos', () => {
    spyOn(window,'scrollTo').and.stub();
    const cargar=spyOn(component as any,'cargarSegcion').and.stub();
    component.busquedaAdmin='inventario';
    component.buscarEnPanel();
    expect(component.seccion).toBe('inventario');
    expect(cargar).toHaveBeenCalledOnceWith('inventario');
    expect(component.busquedaAdmin).toBe('');
  });

  it('muestra una sola búsqueda coherente con Enter y con los resultados visibles', () => {
    spyOn(window,'scrollTo').and.stub();
    const cargar=spyOn(component as any,'cargarSegcion').and.stub();
    for(const [query,id] of [
      ['inventario','inventario'],['STOCK','inventario'],['matricular','clientes'],
      ['gráficos','reportes-admin'],['registrar socio','clientes'],['ventas','ventas']
    ]){
      component.busquedaAdmin=query;
      expect(component.accesosRapidosDashboard[0]?.id).toBe(id);
      component.buscarEnPanel();
      expect(component.seccion).toBe(id);
      expect(component.busquedaAdmin).toBe('');
      expect(component.mostrarGestionAvanzada).toBeFalse();
    }
    expect(cargar).toHaveBeenCalledTimes(6);
  });

  it('usa enlaces operativos y administrativos directos sin duplicarlos en el selector', () => {
    expect(component.accesosDirectosAdmin).toHaveSize(5);
    for(const directo of component.accesosDirectosAdmin){
      const grupo=component.menuPrincipal.find(g=>g.items.some(i=>i.id===directo.id))!;
      expect(grupo).toBeTruthy();
      expect(component.opcionesSelectorGrupo(grupo).some(i=>i.id===directo.id)).toBeFalse();
      (component as any).activarGrupoDeSeccion(directo.id);
      expect(component.mostrarGestionAvanzada).toBeFalse();
    }
    expect(component.menuPrincipal.flatMap(g=>component.opcionesSelectorGrupo(g))).toHaveSize(38);
    for(const id of ['reportes-admin','configuracion']){
      const grupo=component.menuPrincipal.find(g=>g.items.some(item=>item.id===id))!;
      expect(component.opcionesSelectorGrupo(grupo).some(item=>item.id===id)).toBeTrue();
    }
    for(const id of ['ventas']){
      const grupo=component.menuPrincipal.find(g=>g.items.some(item=>item.id===id))!;
      expect(component.opcionesSelectorGrupo(grupo).some(item=>item.id===id)).toBeFalse();
    }
  });

  it('el botón superior Actualizar también refresca Calendario y Tareas sin duplicar otro botón',()=>{
    const refrescar=jasmine.createSpy('refrescar');
    component.panelAplicaciones={refrescar} as any;
    spyOn(component as any,'cargarSegcion').and.stub();
    spyOn(component as any,'cargarDashboard').and.stub();
    component.seccion='calendario-admin';
    component.actualizarSegcionActual();
    expect(refrescar).toHaveBeenCalledOnceWith(false);
    expect((component as any).cargarSegcion).toHaveBeenCalledWith('calendario-admin');
    component.actualizandoDatos=false;
    refrescar.calls.reset();
    component.seccion='tareas-admin';
    component.actualizarSegcionActual();
    expect(refrescar).toHaveBeenCalledOnceWith(false);
    expect((component as any).cargarSegcion).toHaveBeenCalledWith('tareas-admin');
  });

  it('después de restaurar MySQL vuelve a consultar socios, fotos, inventario y pagos', () => {
    const archivo=new File(['-- MySQL dump 10.13'],'copia_mallqui.sql',{type:'text/plain'});
    spyOn(window,'confirm').and.returnValue(true);
    spyOn(component,'actualizarDashboardCompleto').and.stub();
    spyOn(component as any,'ok').and.stub();
    api.restaurarGym.and.returnValue(of({mensaje:'Backup restaurado'}));
    component.backupRestaurarArchivo=archivo;

    component.restaurarBackupSistema();

    expect(api.restaurarGym).toHaveBeenCalledOnceWith(archivo);
    expect(component.actualizarDashboardCompleto).toHaveBeenCalledOnceWith();
    expect(component.backupRestaurarArchivo).toBeNull();
  });

  it('al actualizar Productos no consulta un resumen ajeno que pueda fallar', () => {
    const cargar=spyOn(component as any,'cargarSegcion').and.stub();
    component.seccion='productos';
    component.actualizandoDatos=false;
    component.actualizarSegcionActual();
    expect(cargar).toHaveBeenCalledOnceWith('productos');
    expect(api.dashboard).not.toHaveBeenCalled();
    expect(component.actualizandoDatos).toBeFalse();
  });

  it('Socios no hace una consulta de todas las tablas al pulsar Actualizar', () => {
    const cargar=spyOn(component as any,'cargarSegcion').and.stub();
    component.seccion='clientes';
    component.actualizandoDatos=false;
    component.actualizarSegcionActual();
    expect(cargar).toHaveBeenCalledOnceWith('clientes');
    expect(component.actualizandoDatos).toBeFalse();
    expect(api.dashboard).not.toHaveBeenCalled();
  });

  it('al actualizar la sección abierta consulta solo los datos de ese módulo', () => {
    spyOn(component,'cargarDashboard').and.stub();
    const cargar=spyOn(component as any,'cargarSegcion').and.stub();
    component.seccion='productos';
    component.actualizandoDatos=false;
    component.actualizarSegcionActual(true);
    expect(cargar).toHaveBeenCalledWith('productos');
    expect(component.cargarDashboard).not.toHaveBeenCalled();
  });

  it('no inventa cero alertas de stock cuando el resumen MySQL aún no está disponible',()=>{
    component.seccion='productos';
    component.dashboard=null;
    expect(component.estadoModuloActual).toBe('Stock sin verificar');
    component.dashboard={inventario:{productos_stock_bajo:0}};
    expect(component.estadoModuloActual).toBe('0 alertas de stock');
    component.dashboard={inventario:{productos_stock_bajo:3}};
    expect(component.estadoModuloActual).toBe('3 alertas de stock');
  });

  it('el inicio no repite botones de módulos: conserva gráficos y fotografías en vista', () => {
    const template=(AdminIntegradoComponent as any).ɵcmp.template;
    expect(template).toBeTruthy();
    // La verificación del diseño exhaustivo se ejecuta también en Chromium.
    expect(component.accesosPrincipalesAdmin).toHaveSize(5);
    expect(component.accesosAdministracionAdmin).toHaveSize(2);
    expect(component.menuPrincipal.flatMap(g=>g.items)).toHaveSize(43);
    expect(component.menuPrincipal.flatMap(g=>g.items).some(i=>['asistencias','rutinas','planes'].includes(i.id))).toBeFalse();
    expect(component.menuPrincipal.flatMap(g=>g.items).some(i=>i.id==='reportes-admin')).toBeTrue();
  });

  it('no deja desplegables abiertos al entrar en funciones frecuentes o secundarias', () => {
    for(const item of component.menuPrincipal.flatMap(grupo=>grupo.items)){
      component.mostrarGestionAvanzada=true;
      (component as any).activarGrupoDeSeccion(item.id);
      expect(component.mostrarGestionAvanzada).toBeFalse();
      expect(Object.values(component.navGroups).some(Boolean)).toBeFalse();
    }
    component.alternarGestionAvanzada();
    expect(component.mostrarGestionAvanzada).toBeTrue();
    component.alternarGestionAvanzada();
    expect(component.mostrarGestionAvanzada).toBeFalse();
  });

  it('cada acceso a un requisito funcional abre su pantalla real, sin menú intermedio', () => {
    spyOn(window,'scrollTo').and.stub();
    const cargar = spyOn(component as any,'cargarSegcion').and.stub();

    for (const grupo of component.menuPrincipal) {
      for (const item of grupo.items) {
        component.navegarMenu(item);
        expect(component.seccion).toBe(item.id);
        expect(component.mostrarGestionAvanzada).toBeFalse();
        expect(Object.values(component.navGroups).some(Boolean)).toBeFalse();
        expect(cargar).toHaveBeenCalledWith(item.id);
      }
    }
  });

  it('abre la comprobación EFSRT sin desviarla al inicio', () => {
    expect((component as any).normalizarSegcion('verificacion-efsrt'))
      .toBe('verificacion-efsrt');
  });

  it('consulta la revisión EFSRT en el servidor y muestra tablas faltantes reales', () => {
    const revision={
      conexion:'disponible',
      total_modulos:10,
      modulos_con_estructura:8,
      faltantes:2,
      alertas:[],
      modulos:[{id:'reservas',estado:'estructura_incompleta',
        faltantes:['clases'],registros:1,destino:'reservas'}]
    };
    api.verificacionEfsrt.and.returnValue(of(revision));

    component.cargarVerificacionEfsrt();

    expect(api.verificacionEfsrt).toHaveBeenCalledTimes(1);
    expect(component.verificacionEfsrtCargando).toBeFalse();
    expect(component.verificacionEfsrt).toEqual(revision);
    expect(component.verificacionEfsrt.modulos[0].estado).toBe('estructura_incompleta');
  });

  it('usa fecha del calendario local y no adelanta un día los formularios nocturnos', () => {
    const casiMedianoche = new Date(2026, 10, 20, 23, 45);
    expect(component.fechaLocalHoy(casiMedianoche)).toBe('2026-11-20');
    const madrugada = new Date(2026, 10, 21, 0, 15);
    expect(component.fechaLocalHoy(madrugada)).toBe('2026-11-21');
  });

  it('no muestra sistema verificado si todavía hay semanas con observaciones', () => {
    component.seccion='verificacion-efsrt';
    component.verificacionEfsrt={semanas_pendientes:3};
    expect(component.estadoModuloActual).toContain('3 semanas con observaciones');
    component.verificacionEfsrt={semanas_pendientes:0};
    expect(component.estadoModuloActual).toContain('Validación de evidencias pendiente');
  });

  it('muestra una sola semana EFSRT a la vez y prioriza las observaciones pendientes', () => {
    api.verificacionEfsrt.and.returnValue(of({
      semanas:[
        {semana:1,estado:'verificacion_manual',actividades:[{numero:1}]},
        {semana:5,estado:'pendiente',actividades:[{numero:1},{numero:2}]},
        {semana:10,estado:'pendiente',actividades:[{numero:1}]}
      ]
    }));
    component.cargarVerificacionEfsrt();
    expect(component.semanaEfsrtSeleccionada).toBe(10);
    expect(component.semanaEfsrtActual.semana).toBe(10);
    component.semanaEfsrtSeleccionada=5;
    expect(component.semanaEfsrtActual.semana).toBe(5);
    expect(component.semanaEfsrtActual.actividades.length).toBe(2);
  });

  it('genera CSV de once semanas reales sin afirmar que todo está aprobado', () => {
    component.verificacionEfsrt = {
      fecha_revision:'2026-11-11 16:30:00',
      base_datos:'gym_system',
      semanas:Array.from({length:11},(_,i)=>({
        semana:i+1,
        titulo:'Semana '+(i+1),
        estado:i===4?'pendiente':'verificacion_manual',
        observaciones:i===4?['Faltan 9 fotografías','Sin validar en equipo']:['Verificar en equipo'],
        destino:i===4?'productos':'dashboard'
      })),
      modulos:[{nombre:'Productos',estado:'estructura_incompleta',registros:10,faltantes:['categorias']}],
      alertas:[{tipo:'stock_negativo',cantidad:1,mensaje:'=SUM(10,20)'}]
    };
    const csv=component.construirInformeEfsrtCsv();
    expect(csv).toContain('"Base de datos";"gym_system"');
    expect(csv).toContain('"Semana";"Actividad";"Estado"');
    expect(csv).toContain('"5";"Semana 5";"Pendiente"');
    expect(csv).toContain('"11";"Semana 11";"Verificación manual"');
    expect(csv).toContain('"Faltan 9 fotografías');
    expect(csv).toContain('categorias');
    expect(csv).toContain('"\'=SUM(10,20)"'); // no ejecutar fórmulas de celdas en Excel
    expect(csv).toContain('no certifican SUNAT');
  });

  it('no exporta informe EFSRT con semanas incompletas o datos no consultados', () => {
    component.verificacionEfsrt={semanas:[]};
    expect(component.construirInformeEfsrtCsv()).toBe('');
    component.descargarInformeEfsrt();
    expect(component.error).toContain('Primero comprueba las 11 semanas');
  });

  it('no da por aprobada la revisión si la base de datos está caída', () => {
    api.verificacionEfsrt.and.returnValue(throwError(() => ({
      status:503,error:{mensaje:'No fue posible consultar la base de datos.'}
    })));
    component.verificacionEfsrt={conexion:'disponible'};

    component.cargarVerificacionEfsrt();

    expect(component.verificacionEfsrt).toBeNull();
    expect(component.verificacionEfsrtCargando).toBeFalse();
    expect(component.verificacionEfsrtError).toContain('No fue posible');
  });

  it('al regresar al Dashboard vuelve a consultar socios, pagos y productos reales', () => {
    spyOn(window, 'scrollTo').and.stub();
    component.seccion = 'clientes';
    component.clientes = [{ id_cliente: 98, nombres: 'Dato anterior' }];
    component.productos = [{ id_producto: 98, nombre_producto: 'Dato anterior' }];
    component.dashboard = { ingresos: { total_mes: 9999 } };

    api.clientes.and.returnValue(of([{ id_cliente: 3, nombres: 'Socio actualizado' }]));
    api.productos.and.returnValue(of([{ id_producto: 4, nombre_producto: 'Producto actualizado' }]));

    component.cambiarSegcion('dashboard');

    expect(component.seccion).toBe('dashboard');
    expect(api.estadoOperativo).toHaveBeenCalled();
    expect(api.clientes).toHaveBeenCalled();
    expect(api.productos).toHaveBeenCalled();
    expect(api.pagos).toHaveBeenCalled();
    expect(api.reservas).toHaveBeenCalled();
    expect(component.clientes[0].id_cliente).toBe(3);
    expect(component.productos[0].id_producto).toBe(4);
    expect(component.dashboard?.ingresos?.total_mes).toBe(120);
    expect(component.actualizandoDatos).toBeFalse();
  });

  it('Inicio consulta productos de prueba sin alterar datos de MySQL automáticamente', () => {
    const anterior={
      id_producto:10, codigo_producto:'PROD-0010',
      nombre_producto:'Producto Prueba 10',
      foto:'data:image/webp;base64,AA==',
      stock:69, precio_venta:29
    };
    api.productos.and.returnValue(of([anterior]));

    component.actualizarDashboardCompleto();

    expect(api.completarFotosIniciales).not.toHaveBeenCalled();
    expect(api.productos).toHaveBeenCalledTimes(1);
    expect(component.productos[0]).toEqual(anterior);
  });

  it('Inicio no intenta cambiar fotos pendientes de productos reales', () => {
    const producto={
      id_producto:7,codigo_producto:'NUT-007',
      nombre_producto:'Suplemento personalizado',foto:null,
      stock:10,precio_venta:45
    };
    api.productos.and.returnValue(of([producto]));

    component.actualizarDashboardCompleto();

    expect(api.completarFotosIniciales).not.toHaveBeenCalled();
    expect(component.productos[0]).toEqual(producto);
  });

  it('muestra gráficos reales sin esperar que termine la consulta de reservas', () => {
    const reservasLentas = new Subject<any[]>();
    api.reservas.and.returnValue(reservasLentas.asObservable());

    component.actualizarDashboardCompleto();

    expect(component.dashboard?.ingresos?.total_mes).toBe(120);
    expect(component.dashboardCargando).toBeFalse();
    expect(component.actualizandoDatos).toBeTrue();

    reservasLentas.next([]);
    reservasLentas.complete();

    expect(component.actualizandoDatos).toBeFalse();
    expect(component.erroresSincronizacion).toEqual([]);
  });

  it('carga fotografías cuando MySQL responde sin bloquearse por otro módulo', () => {
    const clientesLentos = new Subject<any[]>();
    const foto = {id_producto: 8, nombre_producto: 'Agua', foto: '/assets/agua.png'};
    api.clientes.and.returnValue(clientesLentos.asObservable());
    api.productos.and.returnValue(of([foto]));

    component.actualizarDashboardCompleto();

    expect(component.productosCargando).toBeFalse();
    expect(component.productos).toEqual([foto]);
    expect(component.actualizandoDatos).toBeTrue();

    clientesLentos.next([]);
    clientesLentos.complete();

    expect(component.actualizandoDatos).toBeFalse();
    expect(component.productosError).toBe('');
  });

  it('sincroniza los datos del dashboard con las APIs operativas', () => {
    component.actualizarDashboardCompleto();

    expect(api.dashboard).toHaveBeenCalled();
    expect(api.clientes).toHaveBeenCalled();
    expect(api.reservas).toHaveBeenCalled();
    expect(api.productos).toHaveBeenCalled();
    expect(api.cajaActual).toHaveBeenCalled();
    expect(component.actualizandoDatos).toBeFalse();
    expect(component.sistemaSincronizado).toBeTrue();
    expect(component.dashboard?.ingresos?.total_mes).toBe(120);
  });

  it('explica el fallo real sin confundir MySQL con errores de módulos', () => {
    component.estadoOperativoDashboard=null;
    component.dashboard=null;
    component.actualizandoDatos=true;
    expect(component.estadoConexionDashboard).toBe('Comprobando conexión');
    component.actualizandoDatos=false;
    expect(component.estadoConexionDashboard).toBe('Estado del servicio pendiente');
    expect(component.mensajeSincronizacion).toContain('No se recibió el estado del servicio a tiempo');
    expect(component.mensajeSincronizacion).not.toContain('127.0.0.1');

    component.estadoOperativoDashboard={api:true,database:false,operativo:false,faltantes:[]};
    expect(component.estadoConexionDashboard).toBe('MySQL sin conexión');
    expect(component.mensajeSincronizacion).toContain('no pudo acceder a la base de datos');

    component.estadoOperativoDashboard={api:true,database:true,operativo:false,
      base_datos:'gym_system',faltantes:['reservas','productos.foto']};
    expect(component.estadoConexionDashboard).toBe('Esquema MySQL incompleto');
    expect(component.mensajeSincronizacion).toContain('productos.foto');
    expect(component.mensajeSincronizacion).toContain('Respalda');

    component.estadoOperativoDashboard={api:true,database:true,operativo:true,faltantes:[]};
    component.dashboard=null;
    component.dashboardError='Fallo en indicadores';
    expect(component.estadoConexionDashboard).toBe('Indicadores no disponibles');
    expect(component.mensajeSincronizacion).toContain('Fallo en indicadores');

    component.dashboard={ingresos:{total_mes:100}};
    component.dashboardError='';
    component.erroresSincronizacion=['reservas'];
    expect(component.estadoConexionDashboard).toBe('Módulos con errores');
    expect(component.mensajeSincronizacion).toContain('reservas');
    expect(component.mensajeSincronizacion).not.toContain('MySQL no');

    component.erroresSincronizacion=[];
    expect(component.estadoConexionDashboard).toBe('Sistema conectado');
  });

  it('no presenta datos antiguos como actualizados cuando falla el resumen', () => {
    component.dashboard = { ingresos: { total_mes: 99999 } };
    api.dashboard.and.returnValue(
      throwError(() => ({ status: 500, error: { mensaje: 'Error de base de datos' } }))
    );

    component.actualizarDashboardCompleto();

    expect(component.dashboard).toBeNull();
    expect(component.sistemaSincronizado).toBeFalse();
    expect(component.dashboardError).toContain('Error de base de datos');
    expect(component.erroresSincronizacion).toContain('dashboard');
  });

  it('detecta fallos parciales de sincronizacion sin informar estado activo', () => {
    api.reservas.and.returnValue(
      throwError(() => ({ status: 503, error: { mensaje: 'Reservas no disponibles' } }))
    );

    component.actualizarDashboardCompleto();

    expect(component.dashboard).toBeTruthy();
    expect(component.reservas).toEqual([]);
    expect(component.sistemaSincronizado).toBeFalse();
    expect(component.erroresSincronizacion).toContain('reservas');
  });

  it('muestra el total de vencimientos aunque la API limite los detalles a ocho', () => {
    component.dashboard = {
      membresias: {
        por_vencer_7_dias: 10,
        detalle_por_vencer: Array.from({ length: 8 }, (_, id) => ({ id }))
      }
    };
    expect(component.membresiasPorVencerDashboard.length).toBe(8);
    expect(component.totalMembresiasPorVencerDashboard).toBe(10);
  });

  it('muestra solo reservas de hoy no canceladas y en orden de horario', () => {
    const hoy = fechaHoy();
    component.reservas = [
      { fecha_clase: hoy, estado: 'Reservada', clase: { hora_inicio: '18:00' } },
      { fecha_clase: hoy, estado: 'Cancelada', clase: { hora_inicio: '06:00' } },
      { fecha_clase: '2020-01-01', estado: 'Reservada', clase: { hora_inicio: '07:00' } },
      { fecha_clase: hoy, estado: 'Asistio', clase: { hora_inicio: '09:00' } }
    ];

    const agenda = component.reservasHoyDashboard();
    expect(agenda.length).toBe(2);
    expect(agenda.map(r => r.clase.hora_inicio)).toEqual(['09:00', '18:00']);
  });

  it('impide exportar un resumen vacio y permite reintentar la sincronizacion', () => {
    component.dashboard = null;
    component.exportarDashboardCsv();
    expect(component.error).toContain('Primero carga el resumen');
    const refrescar = spyOn(component, 'actualizarDashboardCompleto');
    component.dashboardError = 'Falló la API';
    component.reintentarDashboard();
    expect(refrescar).toHaveBeenCalled();
    expect(component.dashboardError).toBe('');
  });

  it('valida el codigo antes de registrar una asistencia', () => {
    component.asistenciaCodigo = '   ';
    component.registrarAccesoPorCodigo();
    expect(api.registrarAccesoCodigo).not.toHaveBeenCalled();
    expect(component.error).toContain('código');

    api.registrarAccesoCodigo.and.returnValue(of({ mensaje: 'Acceso registrado', accion: 'Entrada' }));
    spyOn(component, 'ok');
    spyOn(component, 'cargarAsistencias');
    spyOn(component, 'cargarDashboard');
    component.asistenciaCodigo = 'MG-000012';
    component.registrarAccesoPorCodigo();

    expect(api.registrarAccesoCodigo).toHaveBeenCalledWith('MG-000012');
    expect(component.asistenciaCodigo).toBe('');
    expect(component.procesandoAccesoCodigo).toBeFalse();
    expect(component.cargarAsistencias).toHaveBeenCalled();
    expect(component.cargarDashboard).toHaveBeenCalled();
  });

  it('impide que reservas canceladas o finalizadas alteren los reportes de asistencia', () => {
    component.reservas = [
      { id_reserva: 7, estado: 'Cancelada' },
      { id_reserva: 8, estado: 'Asistio' },
      { id_reserva: 9, estado: 'NoAsistio' },
      { id_reserva: 10, estado: 'Reservada' }
    ];

    expect(component.reservaAdmiteCambioEstado(component.reservas[0])).toBeFalse();
    expect(component.reservaAdmiteCambioEstado(component.reservas[1])).toBeFalse();
    expect(component.reservaAdmiteCambioEstado(component.reservas[2])).toBeFalse();
    expect(component.reservaAdmiteCambioEstado(component.reservas[3])).toBeTrue();

    component.cambiarEstadoReserva(7, 'Asistio');

    expect(api.cambiarEstadoReserva).not.toHaveBeenCalled();
    expect(component.error).toContain('finalizada o cancelada');
  });

  it('guarda reservas nuevas desde el formulario real del administrador', () => {
    api.crearReservaAdmin.and.returnValue(of({ mensaje:'Reserva registrada' }));
    spyOn(component, 'cargarReservas');
    spyOn(component, 'cargarDashboard');
    spyOn(component, 'ok');
    component.reservaForm = {
      id_cliente: 5, id_clase: 3, fecha_clase: '2099-11-12'
    };

    component.guardarReservaAdmin();

    expect(api.crearReservaAdmin).toHaveBeenCalledWith({
      id_cliente: 5, id_clase: 3, fecha_clase: '2099-11-12'
    });
    expect(component.reservaEditandoId).toBe(0);
    expect(component.reservaGuardando).toBeFalse();
    expect(component.cargarReservas).toHaveBeenCalled();
    expect(component.cargarDashboard).toHaveBeenCalled();
  });

  it('edita datos de reservas pendientes sin modificar estados finalizados', () => {
    api.actualizarReservaAdmin.and.returnValue(of({ mensaje:'Actualizada' }));
    spyOn(component, 'cargarReservas');
    spyOn(component, 'cargarDashboard');
    spyOn(component, 'ok');
    const reserva = {
      id_reserva: 22, id_cliente: 5, id_clase: 3, estado:'Reservada', fecha_clase:'2099-11-12'
    };
    component.editarReservaAdmin(reserva);

    expect(component.reservaEditandoId).toBe(22);
    component.reservaForm.fecha_clase = '2099-11-19';
    component.guardarReservaAdmin();

    expect(api.actualizarReservaAdmin).toHaveBeenCalledWith(22, {
      id_cliente: 5, id_clase: 3, fecha_clase:'2099-11-19'
    });
  });

  it('evita registrar reservas con fechas incompletas o en el pasado', () => {
    component.reservaForm = { id_cliente: 0, id_clase: 0, fecha_clase: '' };
    component.guardarReservaAdmin();
    expect(api.crearReservaAdmin).not.toHaveBeenCalled();
    expect(component.error).toContain('Selecciona socio');

    component.reservaForm = { id_cliente: 1, id_clase: 1, fecha_clase: '2020-01-01' };
    component.guardarReservaAdmin();
    expect(api.crearReservaAdmin).not.toHaveBeenCalled();
    expect(component.error).toContain('no puede ser anterior');
  });

  it('pide confirmación en su ventana propia antes de registrar una asistencia', () => {
    const reserva = { id_reserva:42, estado:'Reservada', cliente:{nombres:'Socio',apellidos:'Demo'} };
    component.reservas=[reserva];
    const guardar=spyOn(component,'cambiarEstadoReserva');

    // Elegir un estado solo muestra el paso de confirmación; todavía no escribe en MySQL.
    component.menuReservaActual=reserva;
    component.menuReservaTipo='asistencia';
    component.prepararAccionReserva('Asistio');
    expect(component.menuReservaDecision).toBe('Asistio');
    expect(guardar).not.toHaveBeenCalled();

    // Volver y elegir otra opción tampoco registra nada hasta confirmar.
    component.menuReservaDecision=null;
    component.prepararAccionReserva('NoAsistio');
    expect(guardar).not.toHaveBeenCalled();

    component.ejecutarAccionReserva(reserva);
    expect(guardar).toHaveBeenCalledOnceWith(42,'NoAsistio');
  });

  it('no ofrece cambiar asistencia cuando la reserva está cancelada o finalizada', () => {
    const reserva={id_reserva:43,estado:'Cancelada',cliente:{nombres:'Socio',apellidos:'Prueba'}};
    const confirmar=spyOn(window,'confirm');
    const guardar=spyOn(component,'cambiarEstadoReserva');
    component.confirmarAsistenciaReserva(reserva,'Asistio');
    expect(confirmar).not.toHaveBeenCalled();
    expect(guardar).not.toHaveBeenCalled();
  });

  it('actualiza el estado de una reserva mediante la API y recarga sus datos', () => {
    api.cambiarEstadoReserva.and.returnValue(of({ mensaje: 'Reserva actualizada' }));
    spyOn(component, 'ok');
    spyOn(component, 'cargarReservas');
    spyOn(component, 'cargarDashboard');

    component.cambiarEstadoReserva(14, 'Asistio');

    expect(api.cambiarEstadoReserva).toHaveBeenCalledWith(14, 'Asistio');
    expect(component.cargarReservas).toHaveBeenCalled();
    expect(component.cargarDashboard).toHaveBeenCalled();
  });

  it('no muestra cero falso cuando falta la tabla de reservas o asistencias en MySQL', () => {
    component.dashboard={
      fuente:{tablas_detectadas:['clientes','productos']},
      clientes:{activos:5},reservas:{hoy:0},asistencias:{hoy:0},
      ingresos:{total_mes:0}
    };
    expect(component.fuenteKpiDisponible('socios')).toBeTrue();
    expect(component.fuenteKpiDisponible('reservas')).toBeFalse();
    expect(component.fuenteKpiDisponible('asistencias')).toBeFalse();
    expect(component.fuenteKpiDisponible('ingresos')).toBeFalse();

    component.dashboard.fuente.tablas_detectadas.push('reservas','asistencias','ventas');
    expect(component.fuenteKpiDisponible('reservas')).toBeTrue();
    expect(component.fuenteKpiDisponible('asistencias')).toBeTrue();
    expect(component.fuenteKpiDisponible('ingresos')).toBeTrue();
  });

  it('acepta tablas legacy sin fingir un error de conexión', () => {
    component.dashboard={fuente:{tablas_detectadas:['socios','app_reservas','app_asistencias','app_pagos_membresia']}};
    expect(component.fuenteKpiDisponible('socios')).toBeTrue();
    expect(component.fuenteKpiDisponible('reservas')).toBeTrue();
    expect(component.fuenteKpiDisponible('asistencias')).toBeTrue();
    expect(component.fuenteKpiDisponible('ingresos')).toBeTrue();
    component.dashboard.fuente.tablas_detectadas=['pagos'];
    expect(component.fuenteKpiDisponible('ingresos')).toBeTrue();
    expect(component.fuenteKpiDisponible('reservas')).toBeFalse();
  });

  it('cuenta las alertas visibles del panel y los pagos sin leer, sin duplicar tareas', () => {
    component.dashboard = {
      alertas: { total: null, rutinas_pendientes: 2, soporte_pendiente: 1 },
      membresias: { por_vencer_7_dias: 3, pagos_pendientes: 1 },
      inventario: { productos_stock_bajo: 2 }
    };
    expect(component.totalAlertasDashboard()).toBe(6);
    component.notificacionesPagosRealizados = [
      {id:'pago-1', cliente:'Socio', concepto:'Plan', monto:70, fecha:'2026-11-02', destino:'pagos'}
    ];
    expect(component.totalAlertasDashboard()).toBe(7);
  });

  it('calcula el grafico financiero con cifras de la API sin puntos simulados', () => {
    component.dashboard = {
      ingresos: { total_mes: 150, membresias_mes: 100, ventas_mes: 50 },
      tendencias: {
        ingresos_6_meses: [
          { mes: 'Oct', total: 80, membresias: 50, ventas: 30 },
          { mes: 'Nov', total: 150, membresias: 100, ventas: 50 }
        ]
      }
    };
    component.tipoIngresoDashboard = 'ventas';

    expect(component.totalIngresoMesSeleccionado()).toBe(50);
    expect(component.ingresosMensualesDashboard().map(m => m.total)).toEqual([30, 50]);
    expect(component.maxIngresoGrafico()).toBe(50);
    expect(component.puntosIngresosDashboard().length).toBe(2);
    expect(component.lineaIngresosDashboard()).toContain(',');
    expect(component.areaIngresosDashboard()).toContain(' Z');
  });

  it('calcula asistencias por dia y porcentajes sin divisiones por cero', () => {
    component.dashboard = {
      asistencias: { hoy: 6 },
      reservas: { hoy: 2 },
      ventas: { hoy_cantidad: 2 },
      tendencias: {
        asistencias_7_dias: [
          { dia: 'Lun', total: 3 }, { dia: 'Mar', total: 6 }
        ]
      }
    };

    expect(component.totalActividadSemanal()).toBe(9);
    expect(component.alturaAsistenciaSemana(3)).toBe(50);
    expect(component.totalActividadOperativa()).toBe(10);
    expect(component.porcentajeActividadOperativa('asistencias')).toBe(60);
    component.dashboard = {};
    expect(component.porcentajeActividadOperativa('ventas')).toBe(0);
  });

  it('no confirma pagos en efectivo si la caja esta cerrada', () => {
    component.caja = { caja_abierta: false, caja: null };

    component.confirmarPagoEfectivo({
      id_pago: 7, estado_pago: 'Pendiente', metodo_pago: 'Efectivo'
    });

    expect(api.confirmarPagoPendiente).not.toHaveBeenCalled();
    expect(component.error).toContain('Abre Caja');
  });

  it('historial de ventas permite encontrar registros antiguos por fecha y conserva datos reales', () => {
    component.ventas=[
      { id:11, fecha:'2026-12-07 18:00:00', tipo_comprobante:'Boleta',
        numero_comprobante:null, metodo_pago:'Efectivo', total:49, estado:'Registrado' },
      { id_venta:12, fecha_venta:'2026-12-08 18:00:00', tipo_comprobante:'Boleta',
        numero_comprobante:'B001-00000012', metodo_pago:'Efectivo', total:58, estado:'Registrado' }
    ];
    component.busquedasTablas['historialVentas']='07/12/2026';
    expect(component.ventasBuscadas).toEqual([component.ventas[0]]);
    component.busquedasTablas['historialVentas']='B001-00000012';
    expect(component.ventasBuscadas).toEqual([component.ventas[1]]);
    expect(component.ventas[0].numero_comprobante).toBeNull();
  });

  it('Ventas impide cobrar dos veces mientras MySQL registra la operación', () => {
    const pendiente = new Subject<any>();
    api.registrarVenta = jasmine.createSpy('registrarVenta').and.returnValue(pendiente.asObservable());
    component.caja = { caja_abierta: true, caja: { id_caja: 1 } };
    component.ventaForm = {
      id_cliente: 1, id_producto: 0, cantidad: 1,
      tipo_comprobante: 'Boleta', numero_comprobante: '',
      metodo_pago: 'Efectivo', numero_operacion: '', igv_porcentaje: 18
    };
    component.ventaItems = [{ id_producto: 5, cantidad: 2 }];

    component.registrarVenta();
    component.registrarVenta();

    expect(api.registrarVenta).toHaveBeenCalledTimes(1);
    expect(component.ventaGuardando).toBeTrue();
    pendiente.error({ status: 503, error: { mensaje: 'Servidor desconectado' } });
    expect(component.ventaGuardando).toBeFalse();
  });

  it('Ventas explica requisitos sin enviar solicitudes cuando Caja está cerrada', () => {
    api.registrarVenta = jasmine.createSpy('registrarVenta').and.returnValue(of({}));
    component.caja = { caja_abierta: false, caja: null };
    component.ventaForm.id_cliente = 1;
    component.ventaItems = [{ id_producto: 1, cantidad: 1 }];

    component.registrarVenta();

    expect(api.registrarVenta).not.toHaveBeenCalled();
    expect(component.error).toContain('Abre Caja');
  });

  it('el dashboard conserva los colores anteriores sin cambiar sus módulos', () => {
    expect(component.navGroups['members']).toBeFalse();
    expect(component.acentoDashboard).toBe('plomo');
    expect(component.modoDashboard).toBe('claro');
    expect(component.areasPanelAdmin).toHaveSize(6);
  });

  it('convierte un grupo del menú colapsado en un submenú accesible', () => {
    component.sidebarCerrado = true;
    component.navGroups['members'] = false;

    component.toggleNavGroup('members');

    expect(component.sidebarCerrado).toBeFalse();
    expect(component.navGroups['members']).toBeTrue();
  });

  it('calcula las minigraficas de KPI solo con series reales', () => {
    component.dashboard = { tendencias: { ingresos_6_meses: [
      { mes: 'Sep', total: 25, membresias: 15, ventas: 10 },
      { mes: 'Oct', total: 50, membresias: 30, ventas: 20 },
      { mes: 'Nov', total: 100, membresias: 70, ventas: 30 }
    ] }};
    component.tipoIngresoDashboard = 'total';

    expect(component.alturaIngresoKpi(25)).toBe(25);
    expect(component.alturaIngresoKpi(100)).toBe(100);
    expect(component.alturaIngresoKpi(-5)).toBe(0);
    component.dashboard = null;
    expect(component.alturaIngresoKpi(100)).toBe(0);
    expect(component.ingresosMensualesDashboard()).toEqual([]);
  });

  it('abre los modulos reales desde la actividad reciente', () => {
    expect(component.destinoActividadDashboard('reserva')).toBe('reservas');
    expect(component.destinoActividadDashboard('pago')).toBe('pagos');
    expect(component.destinoActividadDashboard('venta')).toBe('ventas');
    expect(component.destinoActividadDashboard('rutina')).toBe('rutinas');
    expect(component.destinoActividadDashboard('asistencia')).toBe('asistencias');
    expect(component.destinoActividadDashboard('soporte')).toBe('soporte');
    expect(component.destinoActividadDashboard('membresia')).toBe('membresias');
    expect(component.destinoActividadDashboard('otro')).toBe('reportes-admin');
    expect(component.iconoActividadDashboard('reserva')).toBe('◫');
  });

  it('abre módulo según datos de ruta Angular y no siempre el dashboard', () => {
    const ruta = { snapshot: { data: { seccion: 'productos' } } } as any;
    const instancia = new AdminIntegradoComponent({} as any, api, {} as any, ruta);
    spyOn(instancia, 'actualizarDashboardCompleto').and.stub();
    spyOn(instancia as any, 'cargarSegcion').and.stub();
    instancia.ngOnInit();
    expect(instancia.seccion).toBe('productos');
    expect((instancia as any).cargarSegcion).toHaveBeenCalledWith('productos');
    instancia.ngOnDestroy();
  });

  it('semana 06 prepara una rutina editable desde nivel y objetivo de socio', () => {
    component.clientes=[
      {id_cliente:7,nombres:'Julia',nivel_entrenamiento:'Principiante',
       enfoque_entrenamiento:'Masa muscular'},
    ];
    component.rutinaForm={
      id_cliente:7,id_entrenador:2,nombre_rutina:'',
      objetivo:'',descripcion:'',fecha_inicio:'2026-11-11',fecha_fin:'',estado:'Activo'
    };
    component.rutinaDetallesForm=[{ejercicio:'',series:3,repeticiones:12}];

    component.prepararRutinaSegunPerfil();

    expect(component.rutinaForm.nombre_rutina).toBe('Plan Fuerza - Principiante');
    expect(component.rutinaForm.objetivo).toContain('fuerza');
    expect(component.rutinaDetallesForm.length).toBe(3);
    expect(component.rutinaDetallesForm[0].series).toBe(2);
    expect(component.rutinaDetallesForm[0].peso_recomendado).toBeNull();
    expect(component.rutinaDetallesForm[0].ejercicio).toContain('Sentadilla');
    expect(component.rutinaForm.descripcion).toContain('El entrenador debe revisar');
  });

  it('no sobrescribe ejercicios existentes al preparar la propuesta de la semana 06', () => {
    component.clientes=[{id_cliente:1,nivel_entrenamiento:'Intermedio',enfoque_entrenamiento:'Cardio'}];
    component.rutinaForm={id_cliente:1,id_entrenador:2,nombre_rutina:'Rutina del entrenador',objetivo:''};
    component.rutinaDetallesForm=[{ejercicio:'Plancha',series:3,repeticiones:30}];

    component.prepararRutinaSegunPerfil();

    expect(component.error).toContain('Ya hay una rutina escrita');
    expect(component.rutinaForm.nombre_rutina).toBe('Rutina del entrenador');
    expect(component.rutinaDetallesForm[0].ejercicio).toBe('Plancha');
  });

  it('Fitness abre rutinas y Herramientas abre tablas, no inicio', () => {
    const cambiar = spyOn(component, 'cambiarSegcion').and.stub();
    component.abrirModuloAdmin('fitness');
    expect(cambiar).toHaveBeenCalledWith('rutinas');
    component.abrirModuloAdmin('herramientas');
    expect(cambiar).toHaveBeenCalledWith('tablas-admin');
  });

  it('navegación accesible muestra seis áreas directas y una tarea principal por área', () => {
    expect(component.areasPanelAdmin.map(area => area.nombre)).toEqual([
      'Socios', 'Clases y reservas', 'Productos', 'Ventas y caja',
      'Atención al socio', 'Administración'
    ]);
    expect(new Set(component.areasPanelAdmin.map(area => area.id)).size).toBe(6);
    for(const area of component.areasPanelAdmin){
      expect(area.opciones.length).toBeGreaterThanOrEqual(2);
      expect(area.opciones.length).toBeLessThanOrEqual(5);
      expect(area.opciones.some(opcion => opcion.id === area.principal)).toBeTrue();
      expect(area.ayuda.length).toBeGreaterThan(15);
      expect((component as any).normalizarSegcion(area.principal)).toBe(area.principal);
    }
  });

  it('cada acceso principal navega al módulo real y mantiene la pestaña contextual', () => {
    const navegar=spyOn(component,'cambiarSegcion').and.stub();
    for(const area of component.areasPanelAdmin){
      component.abrirAreaPrincipalAdmin(area.id);
      expect(navegar).toHaveBeenCalledWith(area.principal);
      component.seccion=area.principal;
      expect(component.areaActualAdmin?.id).toBe(area.id);
    }
    const total=navegar.calls.count();
    component.abrirAreaPrincipalAdmin('no-existe');
    expect(navegar.calls.count()).toBe(total);
    component.seccion='dashboard';
    expect(component.areaActualAdmin).toBeUndefined();
  });

  it('las pestañas visibles tienen destinos conocidos y no duplican funciones', () => {
    for(const area of component.areasPanelAdmin){
      const ids=area.opciones.map(opcion=>opcion.id);
      expect(new Set(ids).size).toBe(ids.length);
      for(const id of ids){
        expect((component as any).normalizarSegcion(id)).toBe(id);
      }
    }
    component.seccion='renovaciones';
    expect(component.areaActualAdmin?.id).toBe('socios');
    component.seccion='ventas';
    expect(component.areaActualAdmin?.id).toBe('ventas');
    component.seccion='auditoria';
    expect(component.areaActualAdmin?.id).toBe('administracion');
  });

  it('no ofrece enviar avisos masivos cuando falta teléfono o WhatsApp', () => {
    component.renovacionesLista=[
      {id:1,nombre:'A',telefono:'',whatsapp_api_key:'KEY'},
      {id:2,nombre:'B',telefono:'999999999',whatsapp_api_key:''}
    ];
    expect(component.renovacionesConWhatsapp).toBe(0);
    component.enviarAvisosTodos();
    expect(component.error).toContain('No hay socios');
    expect(api.enviarWhatsappTodosGym).not.toHaveBeenCalled();
    expect(component.enviandoAvisos).toBeFalse();
  });

  it('un envío masivo aprobado se ejecuta una sola vez y muestra resultados reales', () => {
    component.renovacionesLista=[{id:3,nombre:'C',telefono:'999999999',whatsapp_api_key:'KEY'}];
    api.enviarWhatsappTodosGym.and.returnValue(of({enviados:1,omitidos:0}));
    const confirmar=spyOn(window,'confirm').and.returnValue(true);
    component.enviarAvisosTodos();
    expect(confirmar).toHaveBeenCalled();
    expect(api.enviarWhatsappTodosGym).toHaveBeenCalledOnceWith(Number(component.renovacionesDias || 7));
    expect(component.enviandoAvisos).toBeFalse();
    expect(component.renovacionesConWhatsapp).toBe(1);
  });

  it('no envía una reserva si faltan socio, clase o fecha', () => {
    component.reservaForm={id_cliente:0,id_clase:0,fecha_clase:''};
    component.guardarReservaAdmin();
    expect(api.crearReservaAdmin).not.toHaveBeenCalled();
    expect(component.error).toContain('Selecciona socio');
    expect(component.reservaGuardando).toBeFalse();
  });

  it('no permite marcar asistencia sobre una reserva ya cancelada', () => {
    component.reservas=[{id_reserva:91,estado:'Cancelada'}] as any;
    component.cambiarEstadoReserva(91,'Asistio');
    expect(api.cambiarEstadoReserva).not.toHaveBeenCalled();
    expect(component.error).toContain('finalizada o cancelada');
  });

  it('entrar a Clases y reservas abre Reservas y deja visibles las tareas relacionadas', () => {
    const cambiar=spyOn(component,'cambiarSegcion').and.stub();
    component.abrirAreaPrincipalAdmin('entrenamiento');
    expect(cambiar).toHaveBeenCalledOnceWith('reservas');
    component.seccion='reservas';
    expect(component.areaActualAdmin?.nombre).toBe('Clases y reservas');
    expect(component.areaActualAdmin?.opciones.map(x=>x.nombre)).toEqual([
      'Reservas','Clases'
    ]);
  });


  it('Reservas guía el registro y solo habilita guardar con tres datos válidos', () => {
    component.clientes=[{id_cliente:1,estado:'Activo'}];
    component.clases=[{id_clase:2,estado:'Activo'}];
    component.reservaForm={id_cliente:0,id_clase:0,fecha_clase:''};
    expect(component.reservaListaParaGuardar).toBeFalse();
    component.reservaForm={id_cliente:1,id_clase:2,fecha_clase:'2000-01-01'};
    expect(component.reservaListaParaGuardar).toBeFalse();
    component.reservaForm={id_cliente:1,id_clase:2,fecha_clase:fechaHoy()};
    expect(component.reservaListaParaGuardar).toBeTrue();
    component.reservaGuardando=true;
    expect(component.reservaListaParaGuardar).toBeFalse();
  });

  it('Reservas distingue cero datos de un error de conexión con MySQL', () => {
    api.reservas.and.returnValue(of([]));
    component.cargarReservas();
    expect(component.reservas).toEqual([]);
    expect(component.reservasCargando).toBeFalse();
    expect(component.reservasError).toBe('');
    api.reservas.and.returnValue(throwError(()=>({
      status:503,error:{mensaje:'No hay conexión con MySQL'}
    })));
    component.cargarReservas();
    expect(component.reservasCargando).toBeFalse();
    expect(component.reservasError).toContain('No hay conexión');
  });

  it('Reservas permite reintentar la consulta después de un fallo', () => {
    api.reservas.and.returnValue(throwError(()=>new Error('Sin conexión')));
    component.cargarReservas();
    expect(component.reservasError).toContain('Sin conexión');
    api.reservas.and.returnValue(of([{id_reserva:15,estado:'Reservada'}]));
    component.cargarReservas();
    expect(component.reservasError).toBe('');
    expect(component.reservas.length).toBe(1);
    expect(component.reservas[0].id_reserva).toBe(15);
  });


  it('no permite reservar un martes futuro para una clase de miércoles', () => {
    component.clientes=[{id_cliente:1,estado:'Activo'}];
    component.clases=[{id_clase:2,estado:'Activo',nombre:'Fuerza y masa muscular',
      dia_semana:'Miércoles',hora_inicio:'18:00:00'}];
    // No usar una fecha fija de 2026: al pasar ese día la validación correcta
    // rechaza primero la fecha pasada y se rompe esta prueba por el calendario.
    const minima=new Date(component.fechaMinimaReserva+'T12:00:00');
    minima.setDate(minima.getDate()+(2-minima.getDay()+7)%7);
    const martes=[
      minima.getFullYear(),
      String(minima.getMonth()+1).padStart(2,'0'),
      String(minima.getDate()).padStart(2,'0')
    ].join('-');
    component.reservaForm={id_cliente:1,id_clase:2,fecha_clase:martes};
    expect(component.fechaCoincideConClase).toBeFalse();
    expect(component.reservaListaParaGuardar).toBeFalse();
    component.guardarReservaAdmin();
    expect(api.crearReservaAdmin).not.toHaveBeenCalled();
    expect(component.reservaError).toContain('Miércoles');
  });

  it('sugiere el próximo miércoles y entonces habilita el guardado', () => {
    component.clientes=[{id_cliente:1,estado:'Activo'}];
    component.clases=[{id_clase:2,estado:'Activo',nombre:'Fuerza y masa muscular',
      dia_semana:'Miércoles',hora_inicio:'18:00:00'}];
    component.reservaForm={id_cliente:1,id_clase:2,fecha_clase:''};
    const fecha=component.fechaSugeridaReserva;
    expect(fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(fecha>=component.fechaMinimaReserva).toBeTrue();
    component.usarFechaSugeridaReserva();
    expect(component.reservaForm.fecha_clase).toBe(fecha);
    expect(component.fechaCoincideConClase).toBeTrue();
    expect(component.reservaListaParaGuardar).toBeTrue();
    api.crearReservaAdmin.and.returnValue(of({mensaje:'Reserva registrada',
      reserva:{id_reserva:25}}));
    spyOn(component,'cargarReservas');
    component.guardarReservaAdmin();
    expect(api.crearReservaAdmin).toHaveBeenCalledOnceWith({
      id_cliente:1,id_clase:2,fecha_clase:fecha
    });
    expect(component.cargarReservas).toHaveBeenCalled();
  });

  it('muestra junto al formulario el rechazo real de membresía desde Laravel', () => {
    component.clientes=[{id_cliente:1,estado:'Activo'}];
    component.clases=[{id_clase:2,estado:'Activo',
      dia_semana:'Miércoles',hora_inicio:'18:00:00'}];
    component.reservaForm={id_cliente:1,id_clase:2,fecha_clase:''};
    component.reservaForm.fecha_clase=component.fechaSugeridaReserva;
    api.crearReservaAdmin.and.returnValue(throwError(()=>({
      status:422,error:{errors:{id_cliente:[
        'El socio necesita una membresía vigente para la fecha elegida.'
      ]}}
    })));
    component.guardarReservaAdmin();
    expect(api.crearReservaAdmin).toHaveBeenCalled();
    expect(component.reservaError).toContain('membresía vigente');
    expect(component.reservaGuardando).toBeFalse();
    expect(component.reservaForm.id_cliente).toBe(1);
  });

  it('si cambia de clase, corrige una fecha incompatible antes de intentar registrar', () => {
    component.clientes=[{id_cliente:1,estado:'Activo'}];
    component.clases=[{id_clase:2,estado:'Activo',dia_semana:'Miércoles',
      hora_inicio:'18:00:00'}];
    component.reservaForm={id_cliente:1,id_clase:2,fecha_clase:''};
    component.ajustarFechaAlElegirClase();
    expect(component.fechaCoincideConClase).toBeTrue();
    expect(component.reservaForm.fecha_clase).toBe(component.fechaSugeridaReserva);
  });

  it('Inicio muestra el importe exacto de MySQL al pasar sobre cada punto de ingresos', () => {
    component.dashboard={
      tendencias:{ingresos_6_meses:[
        {mes:'Jun.',total:0},{mes:'Jul.',total:85.5},{mes:'Ago.',total:311}
      ]}
    };
    component.tipoIngresoDashboard='total';
    const rect={left:0,width:720};
    component.resaltarIngresoConMouse({
      currentTarget:{getBoundingClientRect:()=>rect},
      clientX:50
    } as any);
    expect(component.ingresoEnfocado).toBe(0);
    expect(component.ingresosMensualesDashboard()[component.ingresoEnfocado!].total).toBe(0);
    component.resaltarIngresoConMouse({
      currentTarget:{getBoundingClientRect:()=>rect},
      clientX:368.5
    } as any);
    expect(component.ingresoEnfocado).toBe(1);
    expect(component.ingresosMensualesDashboard()[component.ingresoEnfocado!].total).toBe(85.5);
    component.resaltarIngresoConMouse({
      currentTarget:{getBoundingClientRect:()=>rect},
      clientX:687
    } as any);
    expect(component.ingresoEnfocado).toBe(2);
    expect(component.ingresosMensualesDashboard()[component.ingresoEnfocado!].total).toBe(311);
    expect(component.posicionTooltipIngresoX()).toBeLessThan(85);
    expect(component.posicionTooltipIngresoY()).toBeGreaterThan(0);
  });

  it('Inicio usa exactamente las asistencias, reservas y ventas de Laravel en el anillo', () => {
    component.dashboard={
      asistencias:{hoy:2},
      reservas:{hoy:3},
      ventas:{hoy_cantidad:1}
    };
    expect(component.totalActividadOperativa()).toBe(6);
    expect(component.cantidadActividadOperativa('asistencias')).toBe(2);
    expect(component.cantidadActividadOperativa('reservas')).toBe(3);
    expect(component.cantidadActividadOperativa('ventas')).toBe(1);
    expect(component.porcentajeActividadOperativa('reservas')).toBe(50);
    component.operacionEnfocada='ventas';
    expect(component.etiquetaActividadOperativa(component.operacionEnfocada)).toBe('ventas');
    component.dashboard={asistencias:{hoy:0},reservas:{hoy:0},ventas:{hoy_cantidad:0}};
    expect(component.totalActividadOperativa()).toBe(0);
    expect(component.cantidadActividadOperativa('ventas')).toBe(0);
  });

  it('Inicio no inventa ingresos cuando el servidor no entrega tendencias', () => {
    component.dashboard={ingresos:{total_mes:0},tendencias:null};
    component.ingresoEnfocado=0;
    expect(component.ingresosMensualesDashboard()).toEqual([]);
    expect(component.posicionTooltipIngresoX()).toBe(50);
    expect(component.posicionTooltipIngresoY()).toBe(35);
    component.dashboard={tendencias:{ingresos_6_meses:[
      {mes:'Nov.',total:0}
    ]}};
    expect(component.ingresosMensualesDashboard()[0].total).toBe(0);
  });


  it('auditoría interpreta consultas, solicitudes y fallos sin inventar modificaciones', () => {
    component.auditorias=[
      {id_auditoria:1,usuario:'admin',metodo:'GET',ruta:'api/configuracion',status:200,fecha:new Date().toISOString()},
      {id_auditoria:2,usuario:'admin',metodo:'POST',ruta:'api/clientes',status:201,fecha:new Date().toISOString()},
      {id_auditoria:3,usuario:'admin',metodo:'GET',ruta:'api/clientes',status:500,fecha:new Date().toISOString()}
    ];
    component.auditoriaBusqueda='';
    component.auditoriaMetodo='';
    component.auditoriaEstado='';
    component.auditoriaSoloImportantes=true;
    expect(component.auditoriasFiltradas.length).toBe(2);
    expect(component.descripcionAuditoria(component.auditorias[0])).toBe('Consultó Ajustes');
    expect(component.explicacionAuditoria(component.auditorias[0])).toContain('NO indica');
    expect(component.descripcionAuditoria(component.auditorias[1])).toContain('Socios');
    expect(component.descripcionAuditoria(component.auditorias[2])).toContain('Falló la consulta');
    component.auditoriaSoloImportantes=false;
    expect(component.auditoriasFiltradas.length).toBe(3);
  });

  it('detalle de auditoría abre el módulo correcto para comprobar registros reales', () => {
    const navegar=spyOn(component,'cambiarSegcion').and.stub();
    component.auditoriaDetalle={id_auditoria:19};
    expect(component.moduloParaAuditoria('api/configuracion')).toBe('configuracion');
    expect(component.moduloParaAuditoria('api/soporte-clientes')).toBe('soporte');
    expect(component.moduloParaAuditoria('api/rutinas')).toBe('rutinas');
    component.irAModuloDesdeAuditoria('api/configuracion');
    expect(component.auditoriaDetalle).toBeNull();
    expect(navegar).toHaveBeenCalledWith('configuracion');
  });

  it('pedido real de soporte prepara venta sin cobrar ni descontar stock por sí solo', () => {
    const navegar=spyOn(component,'cambiarSegcion').and.stub();
    spyOn(component,'ok').and.stub();
    component.ventaItems=[];
    component.ventaForm={id_cliente:0,id_producto:0,cantidad:1};
    component.atenderPedidoProducto({
      id_cliente:7,id_soporte:52,asunto:'Pedido de producto #9 - Correas',
      mensaje:'PEDIDO PARA RECEPCIÓN - Producto: Correas (ID 9). Cantidad: 2. Precio unitario: S/ 54.00.'
    });
    expect(component.ventaForm.id_cliente).toBe(7);
    expect(component.ventaForm.id_producto).toBe(9);
    expect(component.ventaForm.cantidad).toBe(2);
    expect(component.ventaItems.length).toBe(0);
    expect(navegar).toHaveBeenCalledWith('ventas');
  });

  it('tarjetas GymDash abren la membresía del socio correcto sin registrar pagos', () => {
    const navegar=spyOn(component,'cambiarSegcion').and.stub();
    const consultar=spyOn(component,'consultarEstadoMembresiaSocio').and.stub();
    component.clienteMenuAbiertoId=8;
    component.membresiaForm={id_cliente:0,id_membresia:12,metodo_pago:'Efectivo'};
    component.abrirMembresiaDeSocio({id_cliente:8,nombres:'Ana',apellidos:'Pérez'});
    expect(navegar).toHaveBeenCalledWith('membresias');
    expect(component.membresiaForm.id_cliente).toBe(8);
    expect(component.membresiaForm.id_membresia).toBe(0);
    expect(consultar).toHaveBeenCalledTimes(1);
    expect(component.clienteMenuAbiertoId).toBeNull();
  });

  it('tarjetas GymDash filtran las reservas por id exacto sin mezclar socios', () => {
    const navegar=spyOn(component,'cambiarSegcion').and.stub();
    component.clienteMenuAbiertoId=8;
    component.reservas=[
      {id_reserva:8,id_cliente:2,estado:'Reservada'},
      {id_reserva:19,id_cliente:8,estado:'Confirmada'},
      {id_reserva:28,id_cliente:8,estado:'Asistio'}
    ];
    component.abrirReservasDeSocio({id_cliente:8,nombres:'Ana',apellidos:'Pérez'});
    expect(navegar).toHaveBeenCalledWith('reservas');
    expect(component.reservasSocioId).toBe(8);
    expect(component.reservasFiltradas.map((r:any)=>r.id_reserva)).toEqual([19,28]);
    component.reservasSocioId=null;
    expect(component.reservasFiltradas.length).toBe(3);
    expect(component.clienteMenuAbiertoId).toBeNull();
  });


  it('muestra Membresías en el menú anterior de Ejercicios sin cambiar rutas de las rutinas', () => {
    const item=component.gdMenuPrincipal.find(x=>x.destino==='membresias');
    expect(item?.nombre).toBe('Membresías');
    component.seccion='membresias';
    expect(component.tituloActual).toBe('Membresías');
    const rutina={id_rutina:12,nombre_rutina:'Fuerza',estado:'Activo',detalles:[]};
    component.rutinas=[rutina];
    const navegar=spyOn(component,'cambiarSegcion').and.stub();
    component.gdAbrirEjerciciosRutina(rutina);
    expect(navegar).toHaveBeenCalledWith('biblioteca-ejercicios');
  });

  it('calcula miembros activos, vencidos y suspendidos exclusivamente con contratos reales', () => {
    component.clientes=[
      {id_cliente:11,nombres:'Ana',apellidos:'Pérez',estado:'Activo',correo:'ana@example.com'},
      {id_cliente:12,nombres:'Luis',apellidos:'Quispe',estado:'Activo',correo:'luis@example.com'},
      {id_cliente:13,nombres:'Eva',apellidos:'Díaz',estado:'Inactivo'},
      {id_cliente:14,nombres:'Mario',apellidos:'Flores',estado:'Activo'}
    ];
    component.membresiasCliente=[
      {id_cliente:11,estado:'Activa',fecha_inicio:'2099-01-01',fecha_fin:'2099-01-31',membresia:{nombre:'Mensualidad'}},
      {id_cliente:12,estado:'Activa',fecha_inicio:'2000-01-01',fecha_fin:'2000-02-01',membresia:{nombre:'Mensualidad'}},
      {id_cliente:13,estado:'Suspendida',fecha_inicio:'2099-01-01',fecha_fin:'2099-01-31'},
    ];
    expect(component.gdMembresiasActivas).toBe(1);
    expect(component.gdMembresiasVencidas).toBe(1);
    expect(component.gdMembresiasSuspendidas).toBe(1);
    expect(component.gdFilasMembresia.find(r=>r.cliente.id_cliente===14)?.estado).toBe('Sin membresía');
    component.gdMembresiasBusqueda='ana@example.com';
    expect(component.gdMembresiasFiltradas.length).toBe(1);
    expect(component.gdMembresiasFiltradas[0].cliente.id_cliente).toBe(11);
  });


  it('abre el registro de membresía solo desde el botón, sin restaurar la pantalla anterior', () => {
    component.gdMembresiaFormularioAbierto=false;
    component.gdAbrirRegistrarMembresia();
    expect(component.gdMembresiaFormularioAbierto).toBeTrue();
    expect(component.pasoMembresia).toBe(1);
    component.gdCerrarRegistrarMembresia();
    expect(component.gdMembresiaFormularioAbierto).toBeFalse();
  });

  it('consulta el detalle del socio en una ventana sin hacer cobros', () => {
    const registro={cliente:{id_cliente:45,nombres:'Ana',apellidos:'Díaz'},
      membresia:{fecha_inicio:'2026-11-01',fecha_fin:'2026-12-01'},
      estado:'Vencida'};
    component.gdVerDetalleMembresia(registro);
    expect(component.gdDetalleMembresia?.cliente.id_cliente).toBe(45);
    expect(component.gdMembresiaFormularioAbierto).toBeFalse();
    expect(api.contratarMembresia).not.toHaveBeenCalled();
  });


  it('permite buscar y elegir un socio por nombre o DNI antes de registrar membresía', () => {
    component.clientes=[
      {id_cliente:10,nombres:'Ana',apellidos:'Pérez',dni:'12345678'},
      {id_cliente:22,nombres:'Juan',apellidos:'Lopez',dni:'87654321'}
    ];
    component.gdActualizarBusquedaSocioMembresia('12345678');
    expect(component.gdSociosEncontradosMembresia.length).toBe(1);
    expect(component.gdSociosEncontradosMembresia[0].id_cliente).toBe(10);
    const consultar=spyOn(component,'consultarEstadoMembresiaSocio').and.stub();
    component.gdSeleccionarSocioMembresia(component.clientes[0]);
    expect(component.membresiaForm.id_cliente).toBe(10);
    expect(component.gdBuscarSocioMembresia).toBe(component.nombreCliente(component.clientes[0]));
    expect(consultar).toHaveBeenCalledTimes(1);
    component.gdActualizarBusquedaSocioMembresia('otro socio');
    expect(component.membresiaForm.id_cliente).toBe(0);
    expect(component.membresiaForm.id_membresia).toBe(0);
  });

  it('muestra el periodo estimado por el plan sin alterar datos reales de MySQL', () => {
    component.membresiasDisponibles=[{
      id_membresia:11,nombre:'Mensualidad 1 mes',duracion_meses:1,precio:45,estado:'Activo'
    }];
    component.membresiaForm={id_cliente:10,id_membresia:11,metodo_pago:'Efectivo',numero_operacion:''};
    component.membresiaVigente=null;
    expect(component.planEnMembresia?.id_membresia).toBe(11);
    expect(component.gdFechaInicioMembresiaVista).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(component.gdFechaFinMembresiaVista).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(api.contratarMembresia).not.toHaveBeenCalled();
  });


  it('abre el lápiz sobre el contrato correcto y guarda sin cambiar pagos ni tarifas', () => {
    const registro={
      cliente:{id_cliente:51,nombres:'María',apellidos:'Lopez'},
      membresia:{id_cliente_membresia:300,id_cliente:51,fecha_inicio:'2026-12-01',fecha_fin:'2026-12-31',
        estado:'Activo',membresia:{nombre:'Mensualidad 1 mes'}},
      estado:'Activa'
    };
    api.actualizarContratoClienteAdmin.and.returnValue(of({
      membresia_cliente:{...registro.membresia,fecha_fin:'2027-01-15'}
    }));
    component.gdAbrirEdicionMembresia(registro);
    expect(component.gdEdicionMembresia?.cliente.id_cliente).toBe(51);
    expect(component.gdEditarContratoForm.fecha_inicio).toBe('2026-12-01');
    expect(component.gdEditarContratoForm.fecha_fin).toBe('2026-12-31');
    component.gdEditarContratoForm.fecha_fin='2027-01-15';
    component.gdGuardarEdicionMembresia();
    expect(api.actualizarContratoClienteAdmin).toHaveBeenCalledOnceWith(300,{
      fecha_inicio:'2026-12-01',fecha_fin:'2027-01-15',estado:'Activo'
    });
    expect(component.gdEdicionMembresia).toBeNull();
    expect(api.cancelarContratoClienteAdmin).not.toHaveBeenCalled();
  });

  it('no cancela la membresía con el primer clic de papelera; requiere confirmación', () => {
    const registro={
      cliente:{id_cliente:55,nombres:'José',apellidos:'Ramos'},
      membresia:{id_cliente_membresia:301,id_cliente:55,estado:'Activo'},
      estado:'Activa'
    };
    api.cancelarContratoClienteAdmin.and.returnValue(of({
      membresia_cliente:{...registro.membresia,estado:'Cancelado'}
    }));
    component.gdAbrirCancelacionMembresia(registro);
    expect(component.gdCancelacionMembresia?.cliente.id_cliente).toBe(55);
    expect(api.cancelarContratoClienteAdmin).not.toHaveBeenCalled();
    component.gdCerrarAccionesMembresia();
    expect(api.cancelarContratoClienteAdmin).not.toHaveBeenCalled();
    component.gdAbrirCancelacionMembresia(registro);
    component.gdConfirmarCancelacionMembresia();
    expect(api.cancelarContratoClienteAdmin).toHaveBeenCalledOnceWith(301);
    expect(component.gdCancelacionMembresia).toBeNull();
  });

  it('protege contratos inexistentes o ya cancelados contra los iconos de acciones', () => {
    const registro={cliente:{id_cliente:22},membresia:null,estado:'Sin membresía'};
    component.gdAbrirEdicionMembresia(registro);
    component.gdAbrirCancelacionMembresia(registro);
    expect(component.gdEdicionMembresia).toBeNull();
    expect(component.gdCancelacionMembresia).toBeNull();
    const cancelado={...registro,estado:'Cancelada',membresia:{id_cliente_membresia:5}};
    component.gdAbrirEdicionMembresia(cancelado);
    component.gdAbrirCancelacionMembresia(cancelado);
    expect(component.gdEdicionMembresia).toBeNull();
    expect(component.gdCancelacionMembresia).toBeNull();
    expect(api.cancelarContratoClienteAdmin).not.toHaveBeenCalled();
  });

});

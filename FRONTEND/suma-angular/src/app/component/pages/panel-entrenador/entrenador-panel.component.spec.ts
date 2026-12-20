import { of, Subject, throwError } from 'rxjs';
import { EntrenadorPanelComponent } from './entrenador-panel.component';

describe('Portal Entrenador - funcionalidad real y acceso seguro', () => {
  let component: EntrenadorPanelComponent;
  let api: jasmine.SpyObj<any>;
  const respuesta = () => ({
    resumen: {
      entrenador: { id_entrenador: 7, nombres: 'María', apellidos: 'Entrenadora' },
      clientes: 1, rutinas_activas: 1, clases_activas: 1, reservas_hoy: 1
    },
    clientes: [{ id_cliente: 11, nombres: 'Luis', apellidos: 'Socio', dni: '75123456', estado: 'Activo' }],
    rutinas: [{
      id_rutina: 21, id_cliente: 11, id_entrenador: 7,
      nombre_rutina: 'Fuerza inicial', objetivo: 'Fuerza',
      estado: 'Activo', detalles: []
    }],
    clases: [{ id_clase: 3, nombre: 'Funcional', dia_semana: 'Lunes', reservas_activas: 1 }],
    reservas: [{ id_reserva: 30, fecha_clase: '2020-01-01', estado: 'Reservada', clase: { nombre: 'Funcional', hora_inicio: '08:00:00', hora_fin: '09:00:00' } }],
    erroresModulos: []
  });

  beforeEach(() => {
    api = jasmine.createSpyObj('GymApiService', [
      'cargarPortalEntrenador','rutinasEntrenador','crearRutina','actualizarRutina',
      'crearDetalleRutina','actualizarDetalleRutina','eliminarDetalleRutina','cambiarEstadoReserva',
      'confirmarCumplimientoEntrenador'
    ]);
    api.cargarPortalEntrenador.and.returnValue(of(respuesta()));
    api.rutinasEntrenador.and.returnValue(of(respuesta().rutinas));
    const auth = { logout: jasmine.createSpy('logout'), limpiarSesion: jasmine.createSpy('limpiarSesion') } as any;
    const router = { navigate: jasmine.createSpy('navigate') } as any;
    component = new EntrenadorPanelComponent(api as any, auth, router);
    component.cargar();
  });


  it('actualiza el panel con los registros de Laravel al volver sin formularios abiertos', () => {
    const cargar=spyOn(component, 'cargar');
    component.actualizarDesdeServidor();
    expect(cargar).toHaveBeenCalledTimes(1);
  });

  it('no interrumpe una rutina en edición al sincronizar', () => {
    const cargar=spyOn(component, 'cargar');
    component.creandoNuevaRutina=true;
    component.actualizarDesdeServidor();
    expect(cargar).not.toHaveBeenCalled();
    component.creandoNuevaRutina=false;
    component.rutinaEditandoId=21;
    component.actualizarDesdeServidor();
    expect(cargar).not.toHaveBeenCalled();
    component.rutinaEditandoId=0;
    component.actualizarDesdeServidor();
    expect(cargar).toHaveBeenCalledTimes(1);
  });

  it('refleja una rutina y sus ejercicios asignados desde Dashboard sin mezclar entrenadores', () => {
    const asignadas=[
      {id_rutina:41,id_cliente:11,id_entrenador:7,nombre_rutina:'Piernas',
       estado:'Inactivo',detalles:[{id_detalle_rutina:72,ejercicio:'Sentadilla',series:4,repeticiones:12}]},
      {id_rutina:42,id_cliente:25,id_entrenador:99,nombre_rutina:'No asignada',
       estado:'Inactivo',detalles:[]}
    ];
    api.rutinasEntrenador.and.returnValue(of(asignadas));
    component.sincronizarRutinasAsignadas();
    expect(api.rutinasEntrenador).toHaveBeenCalled();
    expect(component.rutinas.map(r=>r.id_rutina)).toEqual([41]);
    expect(component.rutinas[0].detalles[0].ejercicio).toBe('Sentadilla');
    expect(component.rutinasFiltradas.map(r=>r.nombre_rutina)).toEqual(['Piernas']);
  });

  it('actualiza ejercicios asignados aun mientras se redacta una rutina sin borrar el formulario', () => {
    component.creandoNuevaRutina=true;
    component.rutinaForm.nombre_rutina='Sin guardar aún';
    const nueva={...respuesta().rutinas[0],detalles:[
      {id_detalle_rutina:81,ejercicio:'Plancha',series:3,repeticiones:30}
    ]};
    api.rutinasEntrenador.and.returnValue(of([nueva]));
    component.actualizarDesdeServidor();
    expect(component.rutinaForm.nombre_rutina).toBe('Sin guardar aún');
    expect(component.rutinas[0].detalles[0].ejercicio).toBe('Plancha');
    expect(component.creandoNuevaRutina).toBeTrue();
  });

  it('abre una rutina exacta, sin mezclar otras con el mismo nombre', () => {
    component.rutinas.push({...component.rutinas[0],id_rutina:22});
    component.verRutinaDesdeInicio(component.rutinas[0]);
    expect(component.seccion).toBe('rutinas');
    expect(component.rutinasFiltradas.map((r:any)=>r.id_rutina)).toEqual([21]);
    component.gdAbrirSeccionMenu('rutinas');
    expect(component.rutinasFiltradas.length).toBe(2);
  });

  it('no abre una rutina ajena al entrenador', () => {
    component.rutinas.push({...component.rutinas[0],id_rutina:90,id_entrenador:999});
    component.verRutinaDesdeInicio(component.rutinas[1]);
    expect(component.seccion).toBe('resumen');
    expect(component.error).toContain('No encontramos esa rutina');
  });

  it('edita desde la biblioteca el ejercicio guardado, no solo abre su rutina', () => {
    const ejercicio = { id_detalle_rutina: 77, id_rutina: 21,
      ejercicio: 'Sentadilla', series: 4, repeticiones: 10, descanso_segundos: 90 };
    component.rutinas[0].detalles = [ejercicio];
    component.gdEditarEjercicioDesdeBiblioteca(ejercicio);
    expect(component.seccion).toBe('rutinas');
    expect(component.detalleEditandoId).toBe(77);
    expect(component.detalleForm.ejercicio).toBe('Sentadilla');
    expect(component.detalleForm.series).toBe(4);
    expect(api.actualizarDetalleRutina).not.toHaveBeenCalled();
  });

  it('protege formularios pendientes al editar un ejercicio desde la biblioteca', () => {
    const ejercicio = { id_detalle_rutina: 78, id_rutina: 21,
      ejercicio: 'Plancha', series: 3, repeticiones: 12 };
    component.rutinas[0].detalles = [ejercicio];
    component.detalleForm = {...component.detalleForm, ejercicio: 'Cambios sin guardar'};
    component.gdEditarEjercicioDesdeBiblioteca(ejercicio);
    expect(component.confirmacion?.tipo).toBe('editar-ejercicio');
    expect(component.detalleForm.ejercicio).toBe('Cambios sin guardar');
    component.cerrarConfirmacion();
    expect(component.detalleForm.ejercicio).toBe('Cambios sin guardar');
    component.gdEditarEjercicioDesdeBiblioteca(ejercicio);
    component.confirmarOperacion();
    expect(component.detalleEditandoId).toBe(78);
    expect(component.detalleForm.ejercicio).toBe('Plancha');
  });

  it('impide editar un ejercicio de una rutina finalizada desde la biblioteca', () => {
    const ejercicio = { id_detalle_rutina: 79, id_rutina: 21,
      ejercicio: 'Plancha', series: 3, repeticiones: 12 };
    component.rutinas[0].estado = 'Finalizado';
    component.rutinas[0].detalles = [ejercicio];
    component.gdEditarEjercicioDesdeBiblioteca(ejercicio);
    expect(component.detalleEditandoId).toBe(0);
    expect(component.error).toContain('no está disponible');
  });


  it('pide confirmación antes de reemplazar una rutina que estaba escribiendo', () => {
    component.clientes.push({id_cliente:15,nombres:'Ana',apellidos:'Socio',estado:'Activo'});
    component.rutinaForm={...component.rutinaForm,id_cliente:11,nombre_rutina:'Rutina sin guardar'};
    component.prepararRutinaSocio({id_cliente:15});
    expect(component.confirmacion?.tipo).toBe('preparar-socio');
    expect(component.rutinaForm.nombre_rutina).toBe('Rutina sin guardar');
    expect(component.rutinaForm.id_cliente).toBe(11);
    component.cerrarConfirmacion();
    expect(component.rutinaForm.nombre_rutina).toBe('Rutina sin guardar');
    component.prepararRutinaSocio({id_cliente:15});
    component.confirmarOperacion();
    expect(component.confirmacion).toBeNull();
    expect(component.rutinaForm.id_cliente).toBe(15);
    expect(component.rutinaForm.nombre_rutina).toBe('');
    expect(component.seccion).toBe('rutinas');
  });

  it('al abrir un borrador no borra un ejercicio sin confirmar', () => {
    component.rutinas.push({id_rutina:44,id_cliente:11,id_entrenador:7,
      estado:'Inactivo',nombre_rutina:'Borrador',detalles:[]});
    component.detalleForm={...component.detalleForm,id_rutina:21,ejercicio:'Sentadilla por guardar'};
    component.seleccionarRutinaParaEjercicios(component.rutinas[1]);
    expect(component.confirmacion?.tipo).toBe('seleccionar-rutina');
    expect(component.detalleForm.ejercicio).toBe('Sentadilla por guardar');
    component.confirmarOperacion();
    expect(component.confirmacion).toBeNull();
    expect(component.detalleForm.id_rutina).toBe(44);
    expect(component.detalleForm.ejercicio).toBe('');
  });

  it('busca clases del entrenador por nombre, día y horario sin alterar la agenda', () => {
    const clases=[
      {id_clase:1,nombre:'Entrenamiento inicial',dia_semana:'Miércoles',hora_inicio:'18:00',hora_fin:'19:00',estado:'Activo'},
      {id_clase:2,nombre:'Fuerza',dia_semana:'Viernes',hora_inicio:'19:00',hora_fin:'20:00',estado:'Activo'}
    ];
    component.clases=clases;
    for(const buscar of ['entrenamiento','miercoles','18:00']){
      component.busquedaClases=buscar;
      expect(component.clasesFiltradas).toEqual([clases[0]]);
    }
    component.busquedaClases='sin coincidencias';
    expect(component.clasesFiltradas).toEqual([]);
    component.busquedaClases='';
    expect(component.clasesFiltradas).toBe(clases);
    expect(component.clases.length).toBe(2);
  });

  it('busca asistencias por socio, DNI, clase, fecha y estado respetando los filtros', () => {
    const registros=[
      {id_reserva:51,id_clase:1,cliente:{nombres:'César',apellidos:'Pérez',dni:'12345678'},
        clase:{id_clase:1,nombre:'Funcional'},fecha_clase:'2026-12-03T05:00:00Z',estado:'Reservada'},
      {id_reserva:52,id_clase:2,cliente:{nombres:'Marcos',apellidos:'Zumaran',dni:'87654321'},
        clase:{id_clase:2,nombre:'Masa muscular'},fecha_clase:'2026-12-04',estado:'Asistio'}
    ];
    component.reservas=registros;
    for(const buscar of ['cesar','12345678','funcional','03/12/2026','reservada']){
      component.busquedaAsistencias=buscar;
      expect(component.reservasFiltradas).toEqual([registros[0]]);
    }
    component.busquedaAsistencias='04/12/2026';
    expect(component.reservasFiltradas).toEqual([registros[1]]);
    component.filtroClaseId=2;
    component.busquedaAsistencias='cesar';
    expect(component.reservasFiltradas).toEqual([]);
    component.busquedaAsistencias='';
    expect(component.reservasFiltradas).toEqual([registros[1]]);
    component.filtroReservas='Reservada';
    expect(component.reservasFiltradas).toEqual([]);
    component.filtroReservas='Todas';
    component.filtroClaseId=0;
    expect(component.reservasFiltradas).toEqual(registros);
    expect(component.reservas).toBe(registros);
    expect(api.cambiarEstadoReserva).not.toHaveBeenCalled();
  });

  it('muestra solo los datos entregados por el servidor del entrenador', () => {
    expect(component.nombreEntrenador).toBe('María Entrenadora');
    expect(component.resumen.clientes).toBe(1);
    expect(component.clientes.length).toBe(1);
    expect(component.rutinas.length).toBe(1);
    expect(component.clases.length).toBe(1);
    expect(component.reservas.length).toBe(1);
    expect(component.hayErrorCritico).toBeFalse();
  });

  it('la bandeja profesional muestra únicamente solicitudes reales del servidor', () => {
    expect(component.solicitudesRutinaPendientes).toBe(0);
    expect(component.sociosConSolicitud).toEqual([]);
    expect(component.ultimaActualizacion.length).toBeGreaterThan(0);
    expect(component.borradoresDeRutina).toBe(0);

    const datos = respuesta();
    const solicitud = { id_cliente: 42, nombres: 'Ana', apellidos: 'Socio',
      solicitud_rutina: { asunto: 'Rutina para principiantes' } };
    api.cargarPortalEntrenador.and.returnValue(of({
      ...datos,
      clientes: [...datos.clientes, solicitud],
      rutinas: [...datos.rutinas, {
        id_rutina: 99, id_cliente: 42, id_entrenador: 7,
        nombre_rutina: 'Borrador', estado: 'Inactivo', detalles: []
      }]
    }));
    component.cargar();
    expect(component.solicitudesRutinaPendientes).toBe(1);
    expect(component.sociosConSolicitud.length).toBe(1);
    expect(component.sociosConSolicitud[0].id_cliente).toBe(42);
    expect(component.borradoresDeRutina).toBe(1);
  });

  it('muestra el seguimiento solo a partir de las rutinas reales de MySQL', () => {
    const datos = respuesta();
    api.cargarPortalEntrenador.and.returnValue(of({
      ...datos,
      rutinas: [
        {...datos.rutinas[0], estado:'Activo', cliente:datos.clientes[0],
          detalles:[{id_detalle_rutina:3,ejercicio:'Sentadilla'}]},
        {id_rutina:35,id_cliente:11,id_entrenador:7,nombre_rutina:'Piernas',
          estado:'Inactivo',detalles:[],cliente:datos.clientes[0]},
        {id_rutina:38,id_cliente:11,id_entrenador:7,nombre_rutina:'Plan anterior',
          estado:'Finalizado',detalles:[],cliente:datos.clientes[0]}
      ]
    }));
    component.cargar();
    expect(component.rutinasActivas).toBe(1);
    expect(component.borradoresDeRutina).toBe(1);
    expect(component.rutinasFinalizadas).toBe(1);
    expect(component.porcentajeEstadoRutina('Activo')).toBe(33);
    expect(component.porcentajeEstadoRutina('Inactivo')).toBe(33);
    expect(component.porcentajeEstadoRutina('Finalizado')).toBe(33);
    expect(component.rutinasSeguimiento.map(r=>r.id_rutina)).toEqual([38,35,21]);
    expect(component.nombreSocioDeRutina(component.rutinasSeguimiento[0])).toBe('Luis Socio');
  });

  it('el gráfico del entrenador utiliza las cantidades reales y permite abrir el historial filtrado', () => {
    const base = respuesta().rutinas[0];
    component.rutinas = [
      { ...base, id_rutina: 21, estado: 'Activo' },
      { ...base, id_rutina: 22, estado: 'Inactivo' },
      { ...base, id_rutina: 23, estado: 'Finalizado' }
    ];
    expect(component.rutinasActivas).toBe(1);
    expect(component.borradoresDeRutina).toBe(1);
    expect(component.rutinasFinalizadas).toBe(1);
    expect(component.gradienteRutinas).toContain('conic-gradient(');
    expect(component.gradienteRutinas).toContain('#c9cdd5');
    expect(component.gradienteRutinas).toContain('#777f8d');

    component.filtrarRutinasDesdeResumen('Inactivo');
    expect(component.seccion).toBe('rutinas');
    expect(component.filtroEstadoRutinas).toBe('Inactivo');
    expect(component.rutinasFiltradas.length).toBe(1);
    expect(component.rutinasFiltradas[0].id_rutina).toBe(22);
  });

  it('el gráfico nunca inventa porcentajes cuando no hay rutinas ni conexión', () => {
    component.rutinas = [];
    expect(component.gradienteRutinas).toBe('#3a404a');
    component.erroresModulos = ['rutinas'];
    component.filtrarRutinasDesdeResumen('Activo');
    expect(component.seccion).toBe('resumen');
  });

  it('no fabrica gráficas ni tarjetas vacías cuando aún no hay registros', () => {
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(), rutinas:[], clientes:[], clases:[], reservas:[]
    }));
    component.cargar();
    expect(component.rutinasSeguimiento).toEqual([]);
    expect(component.porcentajeEstadoRutina('Activo')).toBe(0);
    expect(component.rutinasFinalizadas).toBe(0);
    expect(component.mostrarEstadoTranquilo).toBeTrue();
  });

  it('el botón principal continúa el borrador más reciente propio en lugar de abrir un formulario vacío', () => {
    const datos=respuesta();
    const borradorAntiguo={id_rutina:31,id_cliente:11,id_entrenador:7,
      nombre_rutina:'Plan anterior',estado:'Inactivo',detalles:[]};
    const borradorNuevo={id_rutina:52,id_cliente:11,id_entrenador:7,
      nombre_rutina:'Plan actual',estado:'Inactivo',detalles:[]};
    api.cargarPortalEntrenador.and.returnValue(of({
      ...datos,rutinas:[...datos.rutinas,borradorAntiguo,borradorNuevo]
    }));
    component.cargar();
    component.abrirTrabajoDeRutinas();
    expect(component.seccion).toBe('rutinas');
    expect(component.rutinaGestionAbiertaId).toBe(52);
    expect(component.rutinasFiltradas.map(r=>r.id_rutina)).toEqual([52]);
    expect(component.formularioEjercicioVisible).toBeFalse();
    expect(api.crearDetalleRutina).not.toHaveBeenCalled();
  });

  it('el seguimiento permite continuar solo un borrador propio sin abrir la página pública', () => {
    const datos=respuesta();
    const rutina={id_rutina:35,id_cliente:11,id_entrenador:7,
      nombre_rutina:'Plan nuevo',estado:'Inactivo',detalles:[]};
    api.cargarPortalEntrenador.and.returnValue(of({
      ...datos, rutinas:[...datos.rutinas,rutina]
    }));
    component.cargar();
    component.verRutinaDesdeInicio(rutina);
    expect(component.seccion).toBe('rutinas');
    expect(component.rutinaGestionAbiertaId).toBe(35);
    expect(component.rutinasFiltradas.map(r=>r.id_rutina)).toEqual([35]);
    expect(component.formularioEjercicioVisible).toBeFalse();
    expect(api.crearDetalleRutina).not.toHaveBeenCalled();
    expect(component.error).toBe('');
  });

  it('la sección de agenda y solicitudes se expande cuando aparece una clase asignada', () => {
    expect(component.mostrarEstadoTranquilo).toBeTrue();
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(),
      clases:[{id_clase:3,nombre:'Funcional',estado:'Activo',
        dia_semana:'Lunes',hora_inicio:'08:00:00',hora_fin:'09:00:00'}]
    }));
    component.cargar();
    expect(component.proximasClases.length).toBe(1);
    expect(component.mostrarEstadoTranquilo).toBeFalse();
  });

  it('una consulta parcial fallida no presenta una sincronización nueva como si todo estuviera actualizado', () => {
    component.ultimaActualizacion = '';
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(), erroresModulos: ['reservas']
    }));
    component.cargar();
    expect(component.ultimaActualizacion).toBe('');
    expect(component.erroresModulos).toContain('reservas');
  });

  it('mantiene las listas válidas si una consulta parcial de MySQL falla', () => {
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(), clientes: null, rutinas: [], erroresModulos: ['clientes']
    }));
    component.cargar();
    expect(component.clientes.length).toBe(1);
    expect(component.rutinas.length).toBe(0);
    expect(component.erroresModulos).toEqual(['clientes']);
    expect(component.error).toContain('clientes');
  });

  it('limpia todos los datos si la sesión del entrenador deja de tener permiso', () => {
    api.cargarPortalEntrenador.and.returnValue(throwError(() => ({ status: 403 })));
    component.cargar();
    expect(component.hayErrorCritico).toBeTrue();
    expect(component.rutinas).toEqual([]);
    expect(component.clientes).toEqual([]);
    expect(component.reservas).toEqual([]);
    expect(component.error).toContain('permiso');
  });

  it('rechaza crear rutina sin socio y sin entrenador verificado', () => {
    component.rutinaForm = { ...component.rutinaForm, id_cliente: 0, nombre_rutina: 'Rutina' };
    component.crearRutina();
    expect(api.crearRutina).not.toHaveBeenCalled();
    expect(component.error).toContain('socio');
  });

  it('no permite fechas de rutina contradictorias', () => {
    component.rutinaForm = {
      ...component.rutinaForm, id_cliente: 11,
      nombre_rutina: 'Fuerza', fecha_inicio: '2026-11-30', fecha_fin: '2026-10-30'
    };
    component.crearRutina();
    expect(api.crearRutina).not.toHaveBeenCalled();
    expect(component.error).toContain('fecha');
  });

  it('evita la doble creación de rutinas mientras Laravel guarda', () => {
    const pendiente = new Subject<any>();
    api.crearRutina.and.returnValue(pendiente.asObservable());
    component.rutinaForm = {
      ...component.rutinaForm, id_cliente: 11,
      nombre_rutina: 'Plan de fuerza', fecha_inicio: '2026-11-30'
    };
    component.crearRutina();
    component.crearRutina();
    expect(api.crearRutina).toHaveBeenCalledTimes(1);
    expect(component.guardandoRutina).toBeTrue();
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(), rutinas:[...respuesta().rutinas, {
        id_rutina:33, id_cliente:11, id_entrenador:7,
        nombre_rutina:'Plan de fuerza', estado:'Inactivo', detalles:[],
        cliente:{nombres:'Luis',apellidos:'Socio'}
      }]
    }));
    pendiente.next({ id_rutina: 33 });
    pendiente.complete();
    expect(component.guardandoRutina).toBeFalse();
    expect(component.detalleForm.id_rutina).toBe(33);
    expect(component.cargando).toBeFalse();
  });

  it('no guarda un ejercicio con series o repeticiones fuera de rango', () => {
    component.detalleForm = {
      ...component.detalleForm, id_rutina: 21, ejercicio: 'Sentadilla', series: 0, repeticiones: 12
    };
    component.agregarEjercicio();
    expect(api.crearDetalleRutina).not.toHaveBeenCalled();
    expect(component.error).toContain('series');
  });

  it('pide el día de entrenamiento antes de guardar un ejercicio', () => {
    component.detalleForm = {
      ...component.detalleForm, id_rutina: 21, ejercicio: 'Sentadilla',
      series: 4, repeticiones: 10, peso_recomendado: 20, descanso_segundos: 60, dia_entrenamiento: ''
    };
    component.agregarEjercicio();
    expect(api.crearDetalleRutina).not.toHaveBeenCalled();
    expect(component.error).toContain('día de entrenamiento');
  });

  it('registra correctamente el ejercicio una sola vez', () => {
    const pendiente = new Subject<any>();
    api.crearDetalleRutina.and.returnValue(pendiente.asObservable());
    component.detalleForm = {
      ...component.detalleForm, id_rutina: 21, ejercicio: 'Sentadilla',
      series: 4, repeticiones: 10, peso_recomendado: 20, descanso_segundos: 60, dia_entrenamiento: 'Lunes'
    };
    component.agregarEjercicio();
    component.agregarEjercicio();
    expect(api.crearDetalleRutina).toHaveBeenCalledOnceWith(jasmine.objectContaining({id_rutina:21,dia_entrenamiento:'Lunes'}));
    expect(api.crearDetalleRutina.calls.mostRecent().args[0].peso_recomendado).toBe(20);
    pendiente.next({ id_detalle_rutina: 81 });
    pendiente.complete();
    expect(component.guardandoEjercicio).toBeFalse();
    expect(component.formularioEjercicioVisible).toBeFalse();
    expect(component.detalleEditandoId).toBe(0);
  });

  it('al guardar ejercicio muestra inmediatamente los datos confirmados por MySQL', () => {
    const borrador={...component.rutinas[0],estado:'Inactivo',detalles:[]};
    component.rutinas=[borrador];
    const pendiente=new Subject<any>();
    api.crearDetalleRutina.and.returnValue(pendiente.asObservable());
    component.detalleForm={
      ...component.detalleForm,id_rutina:21,ejercicio:'Prensa de piernas',
      series:3,repeticiones:12,peso_recomendado:30,descanso_segundos:60,dia_entrenamiento:'Martes'
    };
    component.agregarEjercicio();
    expect(component.rutinas[0].detalles.length).toBe(0);
    const ejercicio={id_detalle_rutina:99,id_rutina:21,ejercicio:'Prensa de piernas',
      series:3,repeticiones:12,peso_recomendado:30,descanso_segundos:60,dia_entrenamiento:'Martes'};
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(),rutinas:[{...borrador,detalles:[ejercicio]}]
    }));
    pendiente.next(ejercicio);
    pendiente.complete();
    expect(component.guardandoEjercicio).toBeFalse();
    expect(component.rutinas[0].detalles.length).toBe(1);
    expect(component.rutinas[0].detalles[0].ejercicio).toBe('Prensa de piernas');
    expect(component.rutinas[0].detalles[0].peso_recomendado).toBe(30);
    expect(component.formularioEjercicioVisible).toBeFalse();
    expect(component.detalleEditandoId).toBe(0);
  });

  it('no permite alterar una reserva que ya está finalizada', () => {
    component.reservas[0].estado = 'Asistio';
    component.estadoReserva(30, 'NoAsistio');
    expect(api.cambiarEstadoReserva).not.toHaveBeenCalled();
    expect(component.error).toContain('atendida');
  });

  it('confirma asistencia dentro de Mallqui Gym sin ventanas del navegador ni doble clic', () => {
    const ventanaNativa=spyOn(window, 'confirm');
    const pendiente = new Subject<any>();
    api.cambiarEstadoReserva.and.returnValue(pendiente.asObservable());
    component.estadoReserva(30, 'Asistio');
    component.estadoReserva(30, 'Asistio');
    expect(component.confirmacion?.tipo).toBe('asistencia');
    expect(api.cambiarEstadoReserva).not.toHaveBeenCalled();

    component.confirmarOperacion();
    component.confirmarOperacion();
    expect(api.cambiarEstadoReserva).toHaveBeenCalledTimes(1);
    expect(api.cambiarEstadoReserva).toHaveBeenCalledWith(30, 'Asistio');
    expect(component.actualizandoReservaId).toBe(30);
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(),reservas:[{...respuesta().reservas[0],estado:'Asistio'}]
    }));
    pendiente.next({ reserva: { id_reserva: 30, estado: 'Asistio' } });
    pendiente.complete();
    expect(component.actualizandoReservaId).toBe(0);
    expect(component.reservas[0].estado).toBe('Asistio');
    expect(ventanaNativa).not.toHaveBeenCalled();
  });

  it('puede buscar socios y rutinas sin mostrar botones innecesarios', () => {
    component.filtroClientes = '75123456';
    expect(component.clientesFiltrados.length).toBe(1);
    component.filtroClientes = 'otro';
    expect(component.clientesFiltrados.length).toBe(0);
    component.filtroRutinas = 'fuerza';
    expect(component.rutinasFiltradas.length).toBe(1);
  });
  it('permite localizar socios y filtrar solicitudes sin cambiar registros del servidor', () => {
    const datos=respuesta();
    api.cargarPortalEntrenador.and.returnValue(of({...datos,
      clientes:[
        {...datos.clientes[0],solicitud_rutina:{asunto:'Rutina para piernas'}},
        {id_cliente:12,nombres:'Ana',apellidos:'López',dni:'87654321',estado:'Activo'}
      ],
      rutinas:[{...datos.rutinas[0],estado:'Activo'}]
    }));
    component.cargar();
    expect(component.solicitudesRutinaPendientes).toBe(1);
    expect(component.sociosConRutinaActiva).toBe(1);
    component.filtroEstadoSocios='Pendientes';
    expect(component.clientesFiltrados.map(c=>c.id_cliente)).toEqual([11]);
    component.filtroClientes='87654321';
    expect(component.clientesFiltrados).toEqual([]);
    component.filtroEstadoSocios='Todos';
    expect(component.clientesFiltrados.map(c=>c.id_cliente)).toEqual([12]);
    expect(component.clientes.length).toBe(2);
  });

  it('filtra borradores, rutinas activas y finalizadas sin modificar sus estados', () => {
    const datos=respuesta();
    api.cargarPortalEntrenador.and.returnValue(of({...datos,
      rutinas:[
        {...datos.rutinas[0],estado:'Activo'},
        {...datos.rutinas[0],id_rutina:31,nombre_rutina:'Piernas',estado:'Inactivo'},
        {...datos.rutinas[0],id_rutina:32,nombre_rutina:'Movilidad',estado:'Finalizado'}
      ]
    }));
    component.cargar();
    component.filtroEstadoRutinas='Inactivo';
    expect(component.rutinasFiltradas.map(r=>r.id_rutina)).toEqual([31]);
    component.filtroEstadoRutinas='Finalizado';
    expect(component.rutinasFiltradas.map(r=>r.id_rutina)).toEqual([32]);
    component.filtroEstadoRutinas='Todas';
    // Los tres planes comparten el objetivo Fuerza; el filtro busca también objetivos.
    component.filtroRutinas='fuerza';
    expect(component.rutinasFiltradas.map(r=>r.id_rutina)).toEqual([21,31,32]);
    component.filtroRutinas='movilidad';
    expect(component.rutinasFiltradas.map(r=>r.id_rutina)).toEqual([32]);
    expect(component.rutinas.map(r=>r.estado)).toEqual(['Activo','Inactivo','Finalizado']);
  });

  it('resume reservas del filtro de clase sin confundirlas con las de otra clase', () => {
    const datos=respuesta();
    api.cargarPortalEntrenador.and.returnValue(of({...datos,
      reservas:[
        {...datos.reservas[0],id_clase:3,estado:'Reservada'},
        {...datos.reservas[0],id_reserva:31,id_clase:3,estado:'Asistio'},
        {...datos.reservas[0],id_reserva:32,id_clase:4,estado:'NoAsistio'},
        {...datos.reservas[0],id_reserva:33,id_clase:4,estado:'Cancelada'}
      ]
    }));
    component.cargar();
    expect(component.reservasPendientes).toBe(1);
    expect(component.reservasAsistidas).toBe(1);
    expect(component.reservasNoAsistidas).toBe(1);
    component.filtroClaseId=3;
    expect(component.reservasPendientes).toBe(1);
    expect(component.reservasAsistidas).toBe(1);
    expect(component.reservasNoAsistidas).toBe(0);
    component.filtroReservas='Asistio';
    expect(component.reservasFiltradas.map(r=>r.id_reserva)).toEqual([31]);
    expect(component.reservas.length).toBe(4);
  });

  it('la ocupación visual usa reservas y cupo reales y nunca sobrepasa 100 por ciento', () => {
    expect(component.porcentajeOcupacionClase({cupo_maximo:20,reservas_activas:5})).toBe(25);
    expect(component.porcentajeOcupacionClase({cupo_maximo:10,reservas_activas:20})).toBe(100);
    expect(component.porcentajeOcupacionClase({cupo_maximo:0,reservas_activas:4})).toBe(0);
    expect(component.porcentajeOcupacionClase({cupo_maximo:null,reservas_activas:8})).toBe(0);
    expect(component.porcentajeOcupacionClase({cupo_maximo:20,reservas_activas:-3})).toBe(0);
  });

  it('guarda rutinas nuevas como borrador para no quitar la rutina activa del socio', () => {
    api.crearRutina.and.returnValue(of({ id_rutina: 44, estado:'Inactivo' }));
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(), rutinas:[...respuesta().rutinas,{
        id_rutina:44,id_cliente:11,id_entrenador:7,
        nombre_rutina:'Nueva etapa',estado:'Inactivo',detalles:[],
        cliente:{nombres:'Luis',apellidos:'Socio'}
      }]
    }));
    component.rutinaForm = {
      ...component.rutinaForm,
      id_cliente:11,
      nombre_rutina:'Nueva etapa',
      fecha_inicio:'2026-11-30',
      estado:'Activo'
    };
    component.crearRutina();

    expect(api.crearRutina).toHaveBeenCalledTimes(1);
    expect(api.crearRutina.calls.mostRecent().args[0].estado).toBe('Inactivo');
    expect(component.detalleForm.id_rutina).toBe(44);
  });

  it('no activa un borrador sin ejercicios', () => {
    const rutina = { ...component.rutinas[0], estado:'Inactivo', detalles:[] };
    component.rutinas=[rutina];
    component.activarRutina(rutina);
    expect(api.actualizarRutina).not.toHaveBeenCalled();
    expect(component.error).toContain('ejercicio');
  });

  it('activa el borrador una sola vez mediante confirmación propia y actualiza MySQL', () => {
    const rutina = { ...component.rutinas[0], estado:'Inactivo', detalles:[
      { id_detalle_rutina:54, id_rutina:21, ejercicio:'Sentadilla', series:3, repeticiones:12 }
    ] };
    component.rutinas=[rutina];
    const pendiente=new Subject<any>();
    api.actualizarRutina.and.returnValue(pendiente.asObservable());
    const ventanaNativa=spyOn(window,'confirm');

    component.activarRutina(rutina);
    component.activarRutina(rutina);
    expect(component.confirmacion?.titulo).toContain('Activar');
    expect(api.actualizarRutina).not.toHaveBeenCalled();
    component.confirmarOperacion();
    component.confirmarOperacion();
    expect(api.actualizarRutina).toHaveBeenCalledTimes(1);
    expect(api.actualizarRutina).toHaveBeenCalledWith(21,{estado:'Activo'});
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(),rutinas:[{...rutina,estado:'Activo'}]
    }));
    pendiente.next({id_rutina:21,estado:'Activo'});
    pendiente.complete();
    expect(component.guardandoRutina).toBeFalse();
    expect(component.rutinas[0].estado).toBe('Activo');
    expect(api.cargarPortalEntrenador).toHaveBeenCalledTimes(2);
    expect(ventanaNativa).not.toHaveBeenCalled();
  });

  it('no permite eliminar el último ejercicio de una rutina activa', () => {
    const detalle={id_detalle_rutina:8,id_rutina:21,ejercicio:'Sentadilla'};
    component.rutinas[0].detalles=[detalle];
    component.eliminarEjercicio(detalle);
    expect(api.eliminarDetalleRutina).not.toHaveBeenCalled();
    expect(component.error).toContain('sin ejercicios');
  });

  it('incluye las reservas confirmadas entre las pendientes', () => {
    component.reservas.push({id_reserva:40,estado:'Confirmada',fecha_clase:'2020-01-01'});
    component.filtroReservas='Reservada';
    expect(component.reservasFiltradas.length).toBe(2);
  });

  it('no deja marcar asistencia antes de que comience la clase', () => {
    component.reservas[0].fecha_clase='2099-01-01';
    expect(component.puedeRegistrarAsistencia(component.reservas[0],'Asistio')).toBeFalse();
    component.estadoReserva(30,'Asistio');
    expect(api.cambiarEstadoReserva).not.toHaveBeenCalled();
    expect(component.error).toContain('comenzado');
  });

  it('pide confirmar antes de cambiar de socio si se editaba otra rutina', () => {
    component.editarRutina(component.rutinas[0]);
    expect(component.rutinaEditandoId).toBe(21);
    const socioAnterior=component.rutinaForm.id_cliente;

    component.prepararRutinaSocio({id_cliente:11});
    // Hasta que se confirma, mantiene intactos los cambios del formulario anterior.
    expect(component.confirmacion?.tipo).toBe('preparar-socio');
    expect(component.rutinaEditandoId).toBe(21);
    expect(component.rutinaForm.id_cliente).toBe(socioAnterior);

    component.confirmarOperacion();
    expect(component.confirmacion).toBeNull();
    expect(component.rutinaEditandoId).toBe(0);
    expect(component.rutinaForm.id_cliente).toBe(11);
    expect(component.rutinaForm.estado).toBe('Inactivo');
    expect(component.seccion).toBe('rutinas');
  });

  it('no permite modificar la rutina finalizada desde el formulario', () => {
    component.editarRutina({...component.rutinas[0],estado:'Finalizado'});
    expect(component.rutinaEditandoId).toBe(0);
    expect(component.error).toContain('finalizó');
  });

  it('solo muestra Reintentar si falla una consulta, no cuando el formulario tiene errores', () => {
    component.error='Selecciona un socio activo de la lista.';
    expect(component.mostrarReintento).toBeFalse();
    component.erroresModulos=['clientes'];
    expect(component.mostrarReintento).toBeTrue();
    component.erroresModulos=[];
    component.error='No hay conexión con Laravel.';
    expect(component.mostrarReintento).toBeTrue();
  });

  it('el logo del entrenador vuelve a Mi panel sin navegar a la página pública ni cerrar sesión', () => {
    const router = (component as any).router;
    const auth = (component as any).auth;
    component.cambiar('rutinas');
    const rutinasPrevias = component.rutinas;
    component.cambiar('resumen');
    expect(component.seccion).toBe('resumen');
    expect(component.rutinas).toBe(rutinasPrevias);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(auth.logout).not.toHaveBeenCalled();
    expect(auth.limpiarSesion).not.toHaveBeenCalled();
  });

  it('cambiar de sección conserva datos y selecciona una sola pantalla', () => {
    component.cambiar('clases');
    expect(component.seccion).toBe('clases');
    expect(component.clases.length).toBe(1);
    component.cambiar('reservas');
    expect(component.seccion).toBe('reservas');
    expect(component.reservas.length).toBe(1);
  });

  it('borra los datos anteriores cuando la cuenta ya no tiene ficha de entrenador', () => {
    api.cargarPortalEntrenador.and.returnValue(throwError(() => ({status:404})));
    component.cargar();
    expect(component.resumen).toBeNull();
    expect(component.clientes).toEqual([]);
    expect(component.rutinas).toEqual([]);
    expect(component.reservas).toEqual([]);
    expect(component.hayErrorCritico).toBeTrue();
    expect(component.error).toContain('vinculada');
  });

  it('ordena agenda por próxima fecha y oculta clases inactivas', () => {
    const dias=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const hoy=new Date();
    component.clases=[
      {id_clase:3,nombre:'Tercera',dia_semana:dias[(hoy.getDay()+3)%7],
       hora_inicio:'10:00:00',estado:'Activo'},
      {id_clase:2,nombre:'Inactiva',dia_semana:dias[(hoy.getDay()+2)%7],
       hora_inicio:'10:00:00',estado:'Inactivo'},
      {id_clase:1,nombre:'Mañana',dia_semana:dias[(hoy.getDay()+1)%7],
       hora_inicio:'10:00:00',estado:'Activo'}
    ];
    expect(component.proximasClases.map(c=>c.id_clase)).toEqual([1,3]);
    expect(component.proximasClases[0].fechaProxima).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('bloquea todos los guardados de rutinas si socios o rutinas no se pudieron consultar', () => {
    component.rutinaForm={
      ...component.rutinaForm,id_cliente:11,nombre_rutina:'Seguridad MySQL'
    };
    component.detalleForm={
      ...component.detalleForm,id_rutina:21,ejercicio:'Sentadilla'
    };
    component.erroresModulos=['rutinas'];
    expect(component.gestionRutinasBloqueada).toBeTrue();
    component.crearRutina();
    component.agregarEjercicio();
    component.activarRutina({...component.rutinas[0],estado:'Inactivo',detalles:[{ejercicio:'Sentadilla'}]});
    expect(api.crearRutina).not.toHaveBeenCalled();
    expect(api.crearDetalleRutina).not.toHaveBeenCalled();
    expect(api.actualizarRutina).not.toHaveBeenCalled();
    expect(component.error).toContain('Actualizar datos');

    component.erroresModulos=['clientes'];
    component.prepararRutinaSocio(component.clientes[0]);
    expect(component.rutinaForm.id_cliente).toBe(11);
    expect(component.seccion).toBe('resumen');
  });

  it('desactiva asistencia mientras falla la consulta de reservas', () => {
    component.erroresModulos=['reservas'];
    expect(component.puedeRegistrarAsistencia(component.reservas[0],'Asistio')).toBeFalse();
    component.estadoReserva(30,'Asistio');
    expect(api.cambiarEstadoReserva).not.toHaveBeenCalled();
    expect(component.error).toContain('verificar las reservas');
  });

  it('no permite activar o finalizar durante el guardado de un ejercicio', () => {
    const rutina={...component.rutinas[0],estado:'Inactivo',detalles:[
      {id_detalle_rutina:7,ejercicio:'Plancha',id_rutina:21}
    ]};
    component.rutinas=[rutina];
    component.guardandoEjercicio=true;
    component.activarRutina(rutina);
    expect(api.actualizarRutina).not.toHaveBeenCalled();
    component.crearRutina();
    expect(api.crearRutina).not.toHaveBeenCalled();
  });

  it('el botón Ver asistencia de esta clase filtra solo sus socios y reservas', () => {
    component.clases=[
      {id_clase:3,nombre:'Funcional',dia_semana:'Lunes'},
      {id_clase:4,nombre:'Pilates',dia_semana:'Jueves'}
    ];
    component.reservas=[
      {...respuesta().reservas[0],id_reserva:30,id_clase:3},
      {...respuesta().reservas[0],id_reserva:31,id_clase:4}
    ];
    component.irAsistenciaClase(component.clases[1]);
    expect(component.seccion).toBe('reservas');
    expect(component.filtroClaseId).toBe(4);
    expect(component.reservasFiltradas.map(r=>r.id_reserva)).toEqual([31]);
    component.cambiar('reservas');
    expect(component.filtroClaseId).toBe(0);
    expect(component.reservasFiltradas.length).toBe(2);
  });

  it('Ver asistencia no acepta una clase que no pertenece al entrenador', () => {
    component.irAsistenciaClase({id_clase:900});
    expect(component.seccion).toBe('resumen');
    expect(component.error).toContain('ya no aparece asignada');
  });

  it('abrir Rutinas desde el menú no descarta campos que el entrenador estaba escribiendo', () => {
    component.rutinaForm={...component.rutinaForm,id_cliente:11,nombre_rutina:'Plan en preparación'};
    component.detalleForm={...component.detalleForm,ejercicio:'Sentadilla'};
    component.cambiar('rutinas');
    expect(component.rutinaForm.nombre_rutina).toBe('Plan en preparación');
    expect(component.detalleForm.ejercicio).toBe('Sentadilla');
    expect(api.crearRutina).not.toHaveBeenCalled();
  });

  it('Nueva rutina pide confirmación antes de limpiar datos sin guardar', () => {
    component.rutinaForm={...component.rutinaForm,id_cliente:11,nombre_rutina:'Rutina sin guardar'};
    component.nuevaRutinaDesdeBoton();
    expect(component.confirmacion?.tipo).toBe('nueva-rutina');
    expect(component.rutinaForm.nombre_rutina).toBe('Rutina sin guardar');
    component.cerrarConfirmacion();
    expect(component.rutinaForm.nombre_rutina).toBe('Rutina sin guardar');
    component.nuevaRutinaDesdeBoton();
    component.confirmarOperacion();
    expect(component.seccion).toBe('rutinas');
    expect(component.rutinaForm.nombre_rutina).toBe('');
    expect(api.crearRutina).not.toHaveBeenCalled();
  });

  it('iniciar una rutina desde cero limpia los campos, no los registros de MySQL', () => {
    const lista=component.rutinas;
    component.rutinaForm={...component.rutinaForm,id_cliente:11,nombre_rutina:'Previo',objetivo:'Fuerza',fecha_inicio:'2026-11-30'};
    component.detalleForm={...component.detalleForm,ejercicio:'Sentadilla',series:4};
    component.abrirRutinasEnBlanco();
    expect(component.seccion).toBe('rutinas');
    expect(component.rutinaForm.id_cliente).toBe(0);
    expect(component.rutinaForm.nombre_rutina).toBe('');
    expect(component.rutinaForm.objetivo).toBe('');
    expect(component.rutinaForm.fecha_inicio).toBe('');
    expect(component.detalleForm.ejercicio).toBe('');
    expect(component.detalleForm.series).toBeNull();
    expect(component.detalleForm.repeticiones).toBeNull();
    expect(component.detalleForm.descanso_segundos).toBeNull();
    expect(component.rutinas).toBe(lista);
    expect(api.crearRutina).not.toHaveBeenCalled();
  });

  it('Atender solicitud elige socio sin rellenar los detalles de una rutina nueva', () => {
    const cliente={
      id_cliente:11,nombres:'Luis',apellidos:'Socio',dni:'75123456',estado:'Activo',
      solicitud_rutina:{
        id_soporte:88,estado:'Pendiente',
        asunto:'Solicitud de rutina - Cardiovascular',
        mensaje:'Nivel: Principiante. Objetivo: Cardiovascular. Tipo de entrenamiento: Aeróbico + anaeróbico. Clase de sesión: Cardio.'
      }
    };
    component.clientes=[cliente];
    component.prepararRutinaSocio(cliente);
    expect(component.rutinaForm.id_cliente).toBe(11);
    expect(component.rutinaForm.objetivo).toBe('');
    expect(component.rutinaForm.nombre_rutina).toBe('');
    expect(component.rutinaForm.descripcion).toBe('');
    expect(component.rutinaForm.fecha_inicio).toBe('');
    expect(component.rutinaForm.estado).toBe('Inactivo');
    expect(component.seccion).toBe('rutinas');
  });

  it('muestra cuántas solicitudes de rutina están pendientes sin inventar socios', () => {
    expect(component.solicitudesRutinaPendientes).toBe(0);
    component.clientes=[...component.clientes,{
      id_cliente:12, nombres:'Ana',apellidos:'García',
      solicitud_rutina:{id_soporte:96,estado:'Pendiente',asunto:'Solicitud de rutina'}
    }];
    expect(component.solicitudesRutinaPendientes).toBe(1);
  });

  it('permite seleccionar desde el historial únicamente una rutina propia editable', () => {
    const rutina={...component.rutinas[0],estado:'Inactivo',
      cliente:{nombres:'Luis',apellidos:'Socio'}};
    component.rutinas=[rutina];
    component.seleccionarRutinaParaEjercicios(rutina);
    expect(component.seccion).toBe('rutinas');
    expect(component.detalleForm.id_rutina).toBe(21);
    expect(component.rutinaParaEjercicio?.nombre_rutina).toBe('Fuerza inicial');
    expect(component.rutinaParaEjercicio?.cliente?.nombres).toBe('Luis');

    component.seleccionarRutinaParaEjercicios({
      id_rutina:77,id_entrenador:99,estado:'Inactivo'
    });
    expect(component.detalleForm.id_rutina).toBe(21);
    expect(component.error).toContain('ya no se puede editar');
    component.seleccionarRutinaParaEjercicios({...rutina,estado:'Finalizado'});
    expect(component.detalleForm.id_rutina).toBe(21);
  });

  it('descarta una selección antigua si MySQL ya no ofrece la rutina editable', () => {
    component.detalleForm={...component.detalleForm,id_rutina:21,ejercicio:'Sentadilla'};
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(),rutinas:[{...respuesta().rutinas[0],estado:'Finalizado'}]
    }));
    component.cargar();
    expect(component.detalleForm.id_rutina).toBe(0);
    expect(component.detalleForm.ejercicio).toBe('');
  });

  it('no inicia la edición de ejercicios que pertenezcan a un entrenador distinto', () => {
    component.rutinas=[{
      id_rutina:21,id_entrenador:99,estado:'Inactivo',detalles:[]
    }];
    component.editarEjercicio({
      id_detalle_rutina:8,id_rutina:21,ejercicio:'Planchas',series:3,repeticiones:12
    });
    expect(component.detalleEditandoId).toBe(0);
    expect(component.error).toContain('ajena');
  });

  it('Cancelar en el diálogo no cambia rutinas, ejercicios ni asistencia en MySQL', () => {
    const rutina={...component.rutinas[0],estado:'Inactivo',
      detalles:[{id_detalle_rutina:8,id_rutina:21,ejercicio:'Peso muerto'}]};
    component.rutinas=[rutina];
    component.activarRutina(rutina);
    expect(component.confirmacion?.tipo).toBe('activar');
    component.cerrarConfirmacion();
    component.confirmarOperacion();
    expect(component.confirmacion).toBeNull();
    expect(api.actualizarRutina).not.toHaveBeenCalled();

    component.eliminarEjercicio(rutina.detalles[0]);
    expect(component.confirmacion?.tipo).toBe('eliminar-ejercicio');
    component.cerrarConfirmacion();
    expect(api.eliminarDetalleRutina).not.toHaveBeenCalled();
  });

  it('Finalizar cambia el estado solo después de la respuesta de Laravel y recarga', () => {
    const rutina={...component.rutinas[0],estado:'Activo',
      detalles:[{id_detalle_rutina:8,id_rutina:21,ejercicio:'Sentadilla'}]};
    component.rutinas=[rutina];
    const pendiente=new Subject<any>();
    api.actualizarRutina.and.returnValue(pendiente.asObservable());

    component.finalizarRutina(rutina);
    expect(component.confirmacion?.tipo).toBe('finalizar');
    expect(api.actualizarRutina).not.toHaveBeenCalled();
    component.confirmarOperacion();
    expect(api.actualizarRutina).toHaveBeenCalledWith(21,{estado:'Finalizado'});
    expect(component.rutinas[0].estado).toBe('Activo');

    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(),rutinas:[{...rutina,estado:'Finalizado'}]
    }));
    pendiente.next({id_rutina:21,estado:'Finalizado'});
    pendiente.complete();
    expect(component.rutinas[0].estado).toBe('Finalizado');
    expect(component.toast).toContain('historial');
  });

  it('Error al activar conserva el borrador sin mostrar éxito ni cambiar datos', () => {
    const rutina={...component.rutinas[0],estado:'Inactivo',
      detalles:[{id_detalle_rutina:8,id_rutina:21,ejercicio:'Sentadilla'}]};
    component.rutinas=[rutina];
    api.actualizarRutina.and.returnValue(throwError(() => ({
      status:500,error:{mensaje:'MySQL rechazó el cambio'}
    })));
    component.activarRutina(rutina);
    component.confirmarOperacion();
    expect(component.rutinas[0].estado).toBe('Inactivo');
    expect(component.guardandoRutina).toBeFalse();
    expect(component.error).toContain('MySQL');
    expect(component.toast).toBe('');
  });

  it('Eliminar ejercicio confirma primero, retira solo ese ejercicio y consulta MySQL', () => {
    const detalles=[
      {id_detalle_rutina:15,id_rutina:21,ejercicio:'Sentadilla'},
      {id_detalle_rutina:16,id_rutina:21,ejercicio:'Prensa'}
    ];
    const rutina={...component.rutinas[0],estado:'Inactivo',detalles};
    component.rutinas=[rutina];
    const pendiente=new Subject<any>();
    api.eliminarDetalleRutina.and.returnValue(pendiente.asObservable());

    component.eliminarEjercicio(detalles[0]);
    expect(api.eliminarDetalleRutina).not.toHaveBeenCalled();
    component.confirmarOperacion();
    expect(api.eliminarDetalleRutina).toHaveBeenCalledOnceWith(15);
    api.cargarPortalEntrenador.and.returnValue(of({
      ...respuesta(),rutinas:[{...rutina,detalles:[detalles[1]]}]
    }));
    pendiente.next({});
    pendiente.complete();
    expect(component.rutinas[0].detalles.map((d:any)=>d.id_detalle_rutina)).toEqual([16]);
    expect(component.toast).toContain('actualizada');
  });

  it('la ventana Registrar ejercicio muestra BRAzo de Antonela con sus datos reales', () => {
    const peso={id_detalle_rutina:51,id_rutina:21,ejercicio:'PESO',series:4,repeticiones:12,descanso_segundos:60};
    const brazo={id_detalle_rutina:52,id_rutina:21,ejercicio:'BRAzo',series:3,repeticiones:13,descanso_segundos:64,observaciones:'ya hizo'};
    const rutina={...component.rutinas[0],id_cliente:11,nombre_rutina:'Brazo',estado:'Activo',
      cliente:{id_cliente:11,nombres:'Antonela',apellidos:'Ramírez'},
      detalles:[peso,brazo],ejercicios_completados_ids:[]};
    component.rutinas=[rutina];
    component.abrirVerificacionRutina(rutina);
    expect(component.verificacionRutinaId).toBe(21);
    expect(component.ejercicioVerificacionActual?.ejercicio).toBe('BRAzo');
    expect(component.ejercicioVerificacionActual?.series).toBe(3);
    expect(component.ejercicioVerificacionActual?.repeticiones).toBe(13);
    expect(component.ejercicioVerificacionActual?.descanso_segundos).toBe(64);
    expect(component.ejercicioVerificacionActual?.observaciones).toBe('ya hizo');
    component.seleccionarEjercicioVerificacion(51);
    expect(component.ejercicioVerificacionActual?.ejercicio).toBe('PESO');
    expect(component.detalleEditandoId).toBe(0);
    expect(api.crearDetalleRutina).not.toHaveBeenCalled();
    component.cerrarVerificacionEjercicio();
    expect(component.ejercicioVerificacionActual).toBeNull();
  });

  it('no abre la ventana con ejercicios de otra rutina o de otro entrenador', () => {
    const rutina={...component.rutinas[0],detalles:[
      {id_detalle_rutina:52,id_rutina:21,ejercicio:'BRAzo'}
    ]};
    component.rutinas=[rutina];
    component.abrirVerificacionEjercicio(rutina,{id_detalle_rutina:99,ejercicio:'Ajeno'});
    expect(component.verificacionEjercicioId).toBe(0);
    expect(component.error).toContain('no pertenece');
  });

  it('si Dashboard aún no asigna ejercicios, no inventa datos en el formulario', () => {
    const rutina={...component.rutinas[0],nombre_rutina:'BRAZO',detalles:[]};
    component.rutinas=[rutina];
    component.abrirVerificacionRutina(rutina);
    expect(component.verificacionEjercicioId).toBe(0);
    expect(component.rutinaGestionAbiertaId).toBe(21);
    expect(component.errorCumplimiento).toContain('todavía no ha asignado');
  });

  it('nunca marca completado un borrador ni un ejercicio de otro entrenador', () => {
    const d={id_detalle_rutina:14,ejercicio:'Sentadilla',series:3,repeticiones:12};
    const propio={...component.rutinas[0],estado:'Inactivo',detalles:[d]};
    component.rutinas=[propio];
    component.marcarEjercicioCompletado(propio,d);
    expect(api.confirmarCumplimientoEntrenador).not.toHaveBeenCalled();
    expect(component.errorCumplimiento).toContain('publicada');
    component.errorCumplimiento='';
    const otro={...propio,id_entrenador:88,estado:'Activo'};
    component.marcarEjercicioCompletado(otro,d);
    expect(api.confirmarCumplimientoEntrenador).not.toHaveBeenCalled();
  });

  it('solo muestra Completado cuando el servidor confirma que se guardó', () => {
    const d={id_detalle_rutina:14,ejercicio:'Sentadilla',series:3,repeticiones:12};
    const r={...component.rutinas[0],estado:'Activo',detalles:[d],ejercicios_completados_ids:[]};
    component.rutinas=[r];
    api.rutinasEntrenador.and.returnValue(of([{...r,ejercicios_completados_ids:[14],ejercicios_completados:1}]));
    const pendiente=new Subject<any>();
    api.confirmarCumplimientoEntrenador.and.returnValue(pendiente.asObservable());
    expect(component.ejercicioCumplido(r,d)).toBeFalse();
    component.marcarEjercicioCompletado(r,d);
    expect(api.confirmarCumplimientoEntrenador).toHaveBeenCalledOnceWith(21,14);
    expect(component.totalEjerciciosCompletados(component.rutinas[0])).toBe(0);
    expect(component.verificandoEjercicioId).toBe(14);
    pendiente.next({ejercicios_completados_ids:[14],ejercicios_completados:1});
    pendiente.complete();
    expect(component.ejercicioCumplido(component.rutinas[0],d)).toBeTrue();
    expect(component.verificandoEjercicioId).toBe(0);
  });

  it('si falla el guardado, mantiene Pendiente sin inventar progreso', () => {
    const d={id_detalle_rutina:14,ejercicio:'Sentadilla',series:3,repeticiones:12};
    const r={...component.rutinas[0],estado:'Activo',detalles:[d],ejercicios_completados_ids:[]};
    component.rutinas=[r];
    api.confirmarCumplimientoEntrenador.and.returnValue(throwError(()=>({status:404})));
    component.marcarEjercicioCompletado(r,d);
    expect(component.ejercicioCumplido(component.rutinas[0],d)).toBeFalse();
    expect(component.errorCumplimiento).toContain('todavía no');
  });

  it('Cerrar sesión muestra confirmación del portal y permite cancelar sin salir', () => {
    const auth=(component as any).auth;
    const router=(component as any).router;
    auth.logout.and.returnValue(of({}));
    const ventanaNativa=spyOn(window,'confirm');

    component.cerrarSesion();
    expect(component.confirmacion?.tipo).toBe('salir');
    expect(auth.logout).not.toHaveBeenCalled();
    component.cerrarConfirmacion();
    expect(router.navigate).not.toHaveBeenCalled();

    component.cerrarSesion();
    component.confirmarOperacion();
    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(auth.limpiarSesion).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(ventanaNativa).not.toHaveBeenCalled();
  });

});

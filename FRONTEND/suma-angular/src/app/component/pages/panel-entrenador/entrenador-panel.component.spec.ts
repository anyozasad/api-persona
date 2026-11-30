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
    reservas: [{ id_reserva: 30, estado: 'Reservada', clase: { nombre: 'Funcional' } }],
    erroresModulos: []
  });

  beforeEach(() => {
    api = jasmine.createSpyObj('GymApiService', [
      'cargarPortalEntrenador','crearRutina','actualizarRutina',
      'crearDetalleRutina','actualizarDetalleRutina','eliminarDetalleRutina','cambiarEstadoReserva'
    ]);
    api.cargarPortalEntrenador.and.returnValue(of(respuesta()));
    const auth = { logout: jasmine.createSpy('logout'), limpiarSesion: jasmine.createSpy('limpiarSesion') } as any;
    const router = { navigate: jasmine.createSpy('navigate') } as any;
    component = new EntrenadorPanelComponent(api as any, auth, router);
    component.cargar();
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

  it('registra correctamente el ejercicio una sola vez', () => {
    const pendiente = new Subject<any>();
    api.crearDetalleRutina.and.returnValue(pendiente.asObservable());
    component.detalleForm = {
      ...component.detalleForm, id_rutina: 21, ejercicio: 'Sentadilla',
      series: 4, repeticiones: 10, peso_recomendado: 20, descanso_segundos: 60
    };
    component.agregarEjercicio();
    component.agregarEjercicio();
    expect(api.crearDetalleRutina).toHaveBeenCalledTimes(1);
    expect(api.crearDetalleRutina.calls.mostRecent().args[0].peso_recomendado).toBe(20);
    pendiente.next({ id_detalle_rutina: 81 });
    pendiente.complete();
    expect(component.guardandoEjercicio).toBeFalse();
    expect(component.detalleForm.id_rutina).toBe(21);
  });

  it('no permite alterar una reserva que ya está finalizada', () => {
    component.reservas[0].estado = 'Asistio';
    component.estadoReserva(30, 'NoAsistio');
    expect(api.cambiarEstadoReserva).not.toHaveBeenCalled();
    expect(component.error).toContain('atendida');
  });

  it('confirma asistencia solo en una reserva pendiente y evita doble clic', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    const pendiente = new Subject<any>();
    api.cambiarEstadoReserva.and.returnValue(pendiente.asObservable());
    component.estadoReserva(30, 'Asistio');
    component.estadoReserva(30, 'Asistio');
    expect(api.cambiarEstadoReserva).toHaveBeenCalledTimes(1);
    expect(api.cambiarEstadoReserva).toHaveBeenCalledWith(30, 'Asistio');
    expect(component.actualizandoReservaId).toBe(30);
    pendiente.next({ reserva: { id_reserva: 30, estado: 'Asistio' } });
    pendiente.complete();
    expect(component.actualizandoReservaId).toBe(0);
  });

  it('puede buscar socios y rutinas sin mostrar botones innecesarios', () => {
    component.filtroClientes = '75123456';
    expect(component.clientesFiltrados.length).toBe(1);
    component.filtroClientes = 'otro';
    expect(component.clientesFiltrados.length).toBe(0);
    component.filtroRutinas = 'fuerza';
    expect(component.rutinasFiltradas.length).toBe(1);
  });
});

import { of, Subject, throwError } from 'rxjs';
import { AdminComunicacionComponent } from './admin-comunicacion.component';
import { AdminApiService } from './admin-api.service';

describe('AdminComunicacionComponent - notificaciones y persistencia', () => {
  let component: AdminComunicacionComponent;
  let api: jasmine.SpyObj<AdminApiService>;

  beforeEach(() => {
    api = jasmine.createSpyObj<AdminApiService>('AdminApiService', [
      'enviarNotificacionCliente', 'notificacionesClientes'
    ]);
    api.notificacionesClientes.and.returnValue(of([]));
    component = new AdminComunicacionComponent(api);
  });

  it('acepta un mensaje breve de dos caracteres y actualiza el historial', () => {
    component.notificacionForm = {
      id_cliente: 1, tipo: 'Membresia', titulo: 'Aviso', mensaje: 'ok'
    };
    api.enviarNotificacionCliente.and.returnValue(of({
      mensaje: 'Notificación enviada correctamente.', enviadas: 1
    }));
    api.notificacionesClientes.and.returnValue(of([{
      id_notificacion: 9, id_cliente: 1, titulo: 'Aviso', mensaje: 'ok'
    }]));

    component.enviarNotificacion();

    expect(api.enviarNotificacionCliente).toHaveBeenCalledOnceWith({
      id_cliente: 1, tipo: 'Membresia', titulo: 'Aviso', mensaje: 'ok'
    });
    expect(component.guardando).toBeFalse();
    expect(component.error).toBe('');
    expect(component.notificaciones.length).toBe(1);
    expect(component.notificacionesConsultadas).toBeTrue();
  });

  it('rechaza campos vacíos antes de pedir guardar en MySQL', () => {
    component.notificacionForm = { id_cliente: null, tipo: 'Informacion', titulo: 'Aviso', mensaje: ' ' };
    component.enviarNotificacion();
    expect(component.error).toContain('2 caracteres');
    expect(api.enviarNotificacionCliente).not.toHaveBeenCalled();
  });

  it('bloquea doble clic mientras Laravel guarda una notificación', () => {
    component.notificacionForm = { id_cliente: 1, tipo: 'Clase', titulo: 'Horario', mensaje: 'Aviso de clase' };
    const pendiente = new Subject<any>();
    api.enviarNotificacionCliente.and.returnValue(pendiente.asObservable());

    component.enviarNotificacion();
    component.enviarNotificacion();

    expect(api.enviarNotificacionCliente).toHaveBeenCalledTimes(1);
    expect(component.guardando).toBeTrue();
    pendiente.next({ mensaje: 'Notificación enviada.', enviadas: 1 });
    pendiente.complete();
    expect(component.guardando).toBeFalse();
  });

  it('conserva el historial cuando MySQL no responde', () => {
    component.notificaciones = [{ id_notificacion: 3, titulo: 'Aviso existente' }];
    component.notificacionesConsultadas = true;
    api.notificacionesClientes.and.returnValue(throwError(() => ({
      status: 503, error: { mensaje: 'MySQL no disponible' }
    })));

    component.cargarNotificaciones();

    expect(component.notificaciones.length).toBe(1);
    expect(component.notificacionesConsultadas).toBeTrue();
    expect(component.error).toContain('No se pudo completar');
  });
});

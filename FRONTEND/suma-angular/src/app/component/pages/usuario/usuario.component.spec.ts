import { of, Subject, throwError } from 'rxjs';
import { UsuarioComponent } from './usuario.component';

describe('Portal del cliente - sincronización real con MySQL', () => {
  let component: UsuarioComponent;
  let api: jasmine.SpyObj<any>;

  beforeEach(() => {
    api = jasmine.createSpyObj('GymApiService', ['actualizarPerfilCliente']);
    component = new UsuarioComponent(api, {} as any, {} as any, {} as any);
    component.perfil = {
      nombres: 'Socio',
      enfoque_entrenamiento: 'Cardiovascular',
      nivel_entrenamiento: 'Principiante'
    };
    component.enfoqueInicioSeleccionado = 'Cardiovascular';
    component.nivelEntrenamiento = 'Principiante';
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

});

import { Subject } from 'rxjs';
import { ClienteExperienciaComponent } from './cliente-experiencia.component';

describe('Portal del usuario - operaciones complementarias', () => {
  let component: ClienteExperienciaComponent;
  let api: jasmine.SpyObj<any>;

  beforeEach(() => {
    api = jasmine.createSpyObj('GymApiService', [
      'guardarOpinionCliente', 'crearSoporteCliente', 'agregarClaseFavorita',
      'quitarClaseFavorita', 'leerNotificacionCliente',
      'leerTodasNotificacionesCliente', 'reservarClase'
    ]);
    component = new ClienteExperienciaComponent(api);
  });

  it('impide registrar dos opiniones con clics repetidos', () => {
    const pendiente = new Subject<any>();
    api.guardarOpinionCliente.and.returnValue(pendiente.asObservable());
    component.opinionForm = {categoria:'Servicio',calificacion:5,comentario:'Excelente gimnasio'};

    component.enviarOpinion();
    component.enviarOpinion();

    expect(api.guardarOpinionCliente).toHaveBeenCalledTimes(1);
    expect(component.guardandoOpinion).toBeTrue();
    pendiente.error({error:{mensaje:'MySQL no disponible'}});
    expect(component.guardandoOpinion).toBeFalse();
    expect(component.error).toContain('MySQL');
  });

  it('elegir un tema solo prepara el formulario, no envía consultas por accidente', () => {
    component.prepararConsulta('pago');
    expect(component.categoriaSoporte).toBe('Pago o boleta');
    expect(component.soporteForm.asunto).toContain('pago');
    expect(component.soporteForm.mensaje.length).toBeGreaterThan(5);
    expect(api.crearSoporteCliente).not.toHaveBeenCalled();

    component.prepararConsulta('otro');
    expect(component.soporteForm.asunto).toBe('');
    expect(component.soporteForm.mensaje).toBe('');
    expect(api.crearSoporteCliente).not.toHaveBeenCalled();
  });

  it('impide registrar dos consultas de soporte iguales', () => {
    const pendiente = new Subject<any>();
    api.crearSoporteCliente.and.returnValue(pendiente.asObservable());
    component.soporteForm = {asunto:'Mi rutina',mensaje:'Necesito ayuda con ejercicios'};

    component.enviarSoporte();
    component.enviarSoporte();

    expect(api.crearSoporteCliente).toHaveBeenCalledTimes(1);
    expect(component.enviandoSoporte).toBeTrue();
    pendiente.error({error:{mensaje:'Error al guardar'}});
    expect(component.enviandoSoporte).toBeFalse();
  });

  it('no altera favoritos antes de confirmar MySQL ni duplica la operación', () => {
    const pendiente = new Subject<any>();
    api.agregarClaseFavorita.and.returnValue(pendiente.asObservable());
    const clase={id_clase:9,favorita:false};

    component.toggleFavorita(clase);
    component.toggleFavorita(clase);

    expect(api.agregarClaseFavorita).toHaveBeenCalledTimes(1);
    expect(clase.favorita).toBeFalse();
    pendiente.next({mensaje:'Guardado'});
    pendiente.complete();
    expect(clase.favorita).toBeTrue();
    expect(component.favoritaPendienteId).toBe(0);
  });

  it('marca un aviso una sola vez y actualiza el contador tras la respuesta', () => {
    const pendiente = new Subject<any>();
    api.leerNotificacionCliente.and.returnValue(pendiente.asObservable());
    const aviso={id_notificacion:13,leida:false,origen:'admin'};
    component.notificaciones={no_leidas:1,items:[aviso]};

    component.leerNotificacion(aviso);
    component.leerNotificacion(aviso);

    expect(api.leerNotificacionCliente).toHaveBeenCalledTimes(1);
    expect(component.notificaciones.no_leidas).toBe(1);
    pendiente.next({});
    pendiente.complete();
    expect(aviso.leida).toBeTrue();
    expect(component.notificaciones.no_leidas).toBe(0);
    expect(component.marcandoAvisoId).toBe(0);
  });

  it('evita dos reservas simultáneas desde el calendario', () => {
    const pendiente = new Subject<any>();
    api.reservarClase.and.returnValue(pendiente.asObservable());

    component.reservarRecomendada({id_clase:5,fecha:'2026-12-10'});
    component.reservarRecomendada({id_clase:8,fecha:'2026-12-11'});
    expect(api.reservarClase).toHaveBeenCalledTimes(1);

    pendiente.error({error:{mensaje:'Sin cupos disponibles'}});
    expect(component.reservandoClaseRecomendada).toBe(0);
    expect(component.error).toContain('Sin cupos');
  });
});

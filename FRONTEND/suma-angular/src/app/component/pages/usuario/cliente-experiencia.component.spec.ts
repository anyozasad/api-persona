import { Subject } from 'rxjs';
import { ClienteExperienciaComponent } from './cliente-experiencia.component';

describe('Portal del usuario - operaciones complementarias', () => {
  let component: ClienteExperienciaComponent;
  let api: jasmine.SpyObj<any>;

  beforeEach(() => {
    api = jasmine.createSpyObj('GymApiService', [
      'guardarOpinionCliente', 'crearSoporteCliente', 'agregarClaseFavorita',
      'quitarClaseFavorita', 'leerNotificacionCliente',
      'leerTodasNotificacionesCliente', 'reservarClase', 'guardarMetaCliente'
    ]);
    component = new ClienteExperienciaComponent(api);
  });

  it('el cliente puede guardar su meta semanal antes de registrar el primer entrenamiento', () => {
    const pendiente=new Subject<any>();
    component.progreso=null;
    component.meta={sesiones_semanales:2,recordatorios:false};
    api.guardarMetaCliente.and.returnValue(pendiente.asObservable());
    spyOn(component,'cargarProgreso').and.stub();
    spyOn(component as any,'mostrarToast').and.stub();

    component.guardarMeta();
    component.guardarMeta();
    expect(api.guardarMetaCliente).toHaveBeenCalledOnceWith({
      sesiones_semanales:2,recordatorios:false
    });
    expect(component.guardandoMeta).toBeTrue();

    pendiente.next({mensaje:'Meta actualizada',meta:{sesiones_semanales:2,recordatorios:false}});
    pendiente.complete();
    expect(component.guardandoMeta).toBeFalse();
    expect(component.meta.sesiones_semanales).toBe(2);
    expect(component.cargarProgreso).toHaveBeenCalled();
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

  it('separa consultas pendientes de respondidas sin modificar registros de MySQL', () => {
    const registros=[
      {id_soporte:1,estado:'Pendiente',asunto:'Rutina',respuesta:null},
      {id_soporte:2,estado:'Respondido',asunto:'Membresía',respuesta:'Resuelta'},
      {id_soporte:3,estado:'Pendiente',asunto:'Reserva',respuesta:null}
    ];
    component.soporte=registros;
    expect(component.soportePendientes).toBe(2);
    expect(component.soporteRespondidos).toBe(1);
    expect(component.consultasVisibles).toBe(registros);
    component.filtroConsultas='pendientes';
    expect(component.consultasVisibles.map(s=>s.id_soporte)).toEqual([1,3]);
    expect(component.soporte).toBe(registros);
    component.filtroConsultas='todas';
    expect(component.consultasVisibles).toHaveSize(3);
    expect(api.crearSoporteCliente).not.toHaveBeenCalled();
  });

  it('la pestaña pendientes muestra un vacío útil sin borrar las consultas resueltas', () => {
    component.soporte=[{id_soporte:7,estado:'Respondido',respuesta:'Todo bien'}];
    component.filtroConsultas='pendientes';
    expect(component.consultasVisibles).toEqual([]);
    expect(component.soporteRespondidos).toBe(1);
    component.filtroConsultas='todas';
    expect(component.consultasVisibles.map(s=>s.id_soporte)).toEqual([7]);
  });

  it('el botón de consulta se habilita únicamente con asunto y mensaje válidos', () => {
    component.soporteForm={asunto:'',mensaje:''};
    expect(component.consultaSoporteLista).toBeFalse();
    component.soporteForm={asunto:'Membresía',mensaje:'Hola'};
    expect(component.consultaSoporteLista).toBeFalse();
    component.soporteForm.mensaje='Necesito confirmar mi membresía';
    expect(component.consultaSoporteLista).toBeTrue();
    component.soporteForm.asunto='   ';
    expect(component.consultaSoporteLista).toBeFalse();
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

  it('reproduce las cuatro mediciones visibles en la referencia cuando la cuenta está vacía, sin escribir registros falsos', () => {
    expect(component.mediciones).toEqual([]);
    expect(component.mostrandoMedicionesEjemplo).toBeTrue();
    expect(component.medicionesVisibles.map(m=>m.peso)).toEqual([67.8,68.5,69.2,70.1]);
    expect(component.medicionesVisibles.map(m=>m.cintura)).toEqual([72,73,74,76]);
    expect(component.medicionesVisibles.map(m=>m.grasa)).toEqual([21.2,22.1,22.8,23.4]);
    expect(component.ultimaMedicion?.brazo).toBe(29.5);
    expect(component.ultimaMedicion?.fecha).toBe('2026-03-18');
    expect(component.variacionFilaMedicion(0)).toBe('-0.7 kg');
    expect(component.variacionFilaMedicion(1)).toBe('-0.7 kg');
    expect(component.variacionFilaMedicion(2)).toBe('-0.9 kg');
    expect(component.variacionFilaMedicion(3)).toBe('—');
    expect(component.mesesPesoGrafico.map(m=>m.etiqueta)).toEqual(['Oct','Nov','Dic','Ene','Feb','Mar']);
    expect(component.variacionPesoTotal).toBe('-4.8 kg');
    expect(component.hayPesosGraficables).toBeTrue();
    expect(component.lineaPesoGrafico).toContain('L ');
    expect(component.mediciones).toEqual([]);
  });

  it('prioriza las mediciones reales del socio y deja de mostrar la referencia en cuanto hay datos', () => {
    component.mediciones=[{
      id: 51, fecha: '2026-12-12', peso: 78.2, cintura: 83,
      grasa: 24.1, brazo: 31
    }];
    expect(component.mostrandoMedicionesEjemplo).toBeFalse();
    expect(component.medicionesVisibles).toBe(component.mediciones);
    expect(component.ultimaMedicion?.peso).toBe(78.2);
    expect(component.variacionFilaMedicion(0)).toBe('—');
    expect(component.mesesPesoGrafico.some(m=>m.etiqueta.toLowerCase()==='dic' && m.peso===78.2)).toBeTrue();
  });

});

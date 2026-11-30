import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GymApiService } from './gym-api.service';

describe('GymApiService - integridad de datos entre administrador y cliente', () => {
  let servicio: GymApiService;
  let http: HttpTestingController;
  const urlPortal = '/api/mi-cuenta/portal';

  const datosPortal = () => ({
    resumen: { cliente: { id_cliente: 5 } },
    perfil: { id_cliente: 5, nombres: 'Socio' },
    membresia: { actual: null, historial: [] },
    pagos: [{ id_pago: 10, monto: 80 }],
    rutinas: [],
    asistencias: [],
    compras: [],
    productos: [],
    reservas: [],
    clases: [],
    membresiasDisponibles: [],
    gymInfo: { nombre_gimnasio: 'Mallqui Gym' },
    erroresModulos: [] as string[],
    erroresDetalle: {} as Record<string, { http: number }>
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [GymApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    servicio = TestBed.inject(GymApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('entrenador mantiene sus módulos si la consulta de rutinas falla parcialmente', () => {
    let respuesta: any;
    servicio.cargarPortalEntrenador().subscribe(r => respuesta = r);
    const origenes: Record<string, any> = {
      '/api/mi-entrenador/resumen': { entrenador: { id_entrenador: 1 } },
      '/api/mi-entrenador/clientes': [{ id_cliente: 1 }],
      '/api/mi-entrenador/clases': [{ id_clase: 2 }],
      '/api/mi-entrenador/reservas': [{ id_reserva: 3 }],
    };
    const peticiones = http.match(req => req.method === 'GET' && req.url.startsWith('/api/mi-entrenador/'));
    expect(peticiones.length).toBe(5);
    peticiones.forEach(req => {
      if (req.request.url.endsWith('/rutinas')) {
        req.flush({ mensaje: 'No fue posible consultar rutinas' }, {
          status: 503, statusText: 'Service Unavailable'
        });
      } else {
        req.flush(origenes[req.request.url]);
      }
    });
    expect(respuesta.erroresModulos).toEqual(['rutinas']);
    expect(respuesta.rutinas).toBeNull();
    expect(respuesta.clientes[0].id_cliente).toBe(1);
    expect(respuesta.clases[0].id_clase).toBe(2);
    expect(respuesta.reservas[0].id_reserva).toBe(3);
  });

  it('entrenador no disfraza un permiso denegado como respuesta vacía', () => {
    let error: any;
    servicio.cargarPortalEntrenador().subscribe({ error: e => error = e });
    const peticiones = http.match(req => req.url.startsWith('/api/mi-entrenador/'));
    expect(peticiones.length).toBe(5);
    // Primero completar las consultas paralelas. El 401 de resumen debe
    // cancelar la combinación: no se puede enviar una respuesta a un request
    // ya cancelado por forkJoin.
    peticiones.filter(req => !req.request.url.endsWith('/resumen'))
      .forEach(req => req.flush([]));
    const resumen = peticiones.find(req => req.request.url.endsWith('/resumen'));
    expect(resumen).toBeDefined();
    resumen!.flush({ mensaje: 'Sesión vencida' }, {
      status: 401, statusText: 'Unauthorized'
    });
    expect(error.status).toBe(401);
  });

  it('carga todos los módulos en una única petición al portal nuevo', () => {
    let respuesta: any;
    servicio.cargarPortalCliente().subscribe(r => respuesta = r);

    const req = http.expectOne(urlPortal);
    expect(req.request.method).toBe('GET');
    req.flush(datosPortal());
    http.expectNone(r => r.method === 'GET' && r.url !== urlPortal);

    expect(respuesta.resumen.cliente.id_cliente).toBe(5);
    expect(respuesta.perfil.nombres).toBe('Socio');
    expect(respuesta.pagos[0].id_pago).toBe(10);
    expect(respuesta.erroresModulos).toEqual([]);
  });

  it('distingue la falla de pagos de una cuenta sin pagos', () => {
    let respuesta: any;
    servicio.cargarPortalCliente().subscribe(r => respuesta = r);

    http.expectOne(urlPortal).flush({
      ...datosPortal(),
      pagos: [],
      erroresModulos: ['Pagos'],
      erroresDetalle: { Pagos: { http: 500 } }
    });

    expect(respuesta.pagos).toEqual([]);
    expect(respuesta.erroresModulos).toEqual(['Pagos']);
    expect(respuesta.erroresDetalle.Pagos.http).toBe(500);
    expect(respuesta.perfil.nombres).toBe('Socio');
    expect(respuesta.resumen.cliente.id_cliente).toBe(5);
  });

  it('no disfraza una sesión vencida como lista vacía', () => {
    let error: any;
    servicio.cargarPortalCliente().subscribe({ error: e => error = e });
    http.expectOne(urlPortal).flush({ mensaje: 'Sesión expirada' }, {
      status: 401, statusText: 'Unauthorized'
    });
    expect(error.status).toBe(401);
  });

  it('usa doce peticiones heredadas solamente cuando la API nueva no existe', () => {
    let respuesta: any;
    servicio.cargarPortalCliente().subscribe(r => respuesta = r);

    http.expectOne(urlPortal).flush({ mensaje: 'No encontrado' }, {
      status: 404, statusText: 'Not Found'
    });

    const fuentes: Record<string, any> = {
      '/api/mi-cuenta/resumen': datosPortal().resumen,
      '/api/mi-cuenta/perfil': datosPortal().perfil,
      '/api/mi-cuenta/membresia': datosPortal().membresia,
      '/api/mi-cuenta/pagos': datosPortal().pagos,
      '/api/mi-cuenta/rutinas': [],
      '/api/mi-cuenta/asistencias': [],
      '/api/mi-cuenta/compras': [],
      '/api/mi-cuenta/productos': [],
      '/api/mi-cuenta/reservas': [],
      '/api/clases': [],
      '/api/membresias': [],
      '/api/informacion-gym': datosPortal().gymInfo
    };
    const peticiones = http.match(req => req.method === 'GET');
    expect(peticiones.length).toBe(12);
    peticiones.forEach(req => {
      if (req.request.url === '/api/mi-cuenta/pagos') {
        req.flush({ mensaje: 'Base de datos no disponible' }, {
          status: 503, statusText: 'Service Unavailable'
        });
      } else {
        expect(Object.prototype.hasOwnProperty.call(fuentes, req.request.url)).toBeTrue();
        req.flush(fuentes[req.request.url]);
      }
    });

    expect(respuesta.perfil.nombres).toBe('Socio');
    expect(respuesta.pagos).toEqual([]);
    expect(respuesta.erroresModulos).toEqual(['Pagos']);
    expect(respuesta.erroresDetalle.Pagos.http).toBe(503);
  });
  it('muestra el error real de ficha del cliente sin doce llamadas que ocultan el problema', () => {
    let error: any;
    servicio.cargarPortalCliente().subscribe({error: e => error=e});
    http.expectOne(urlPortal).flush(
      {message:'No se encontró el cliente asociado a tu cuenta.'},
      {status:404,statusText:'Not Found'}
    );

    expect(error?.status).toBe(404);
    expect(String(error?.error?.message)).toContain('cliente asociado');
    http.expectNone(req => req.method==='GET' && req.url!==urlPortal);
  });

  it('detiene el portal del entrenador cuando no hay ficha vinculada aunque otros modulos respondan', () => {
    let error: any;
    servicio.cargarPortalEntrenador().subscribe({error: e => error=e});
    const peticiones=http.match(req=>req.method==='GET' && req.url.startsWith('/api/mi-entrenador/'));
    expect(peticiones.length).toBe(5);
    peticiones.filter(req=>!req.request.url.endsWith('/resumen')).forEach(req=>req.flush([]));
    peticiones.find(req=>req.request.url.endsWith('/resumen'))!.flush(
      {message:'No existe un entrenador asociado a esta cuenta.'},
      {status:404,statusText:'Not Found'}
    );
    expect(error?.status).toBe(404);
  });

});

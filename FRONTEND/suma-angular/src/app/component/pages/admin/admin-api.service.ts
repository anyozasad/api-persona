import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  constructor(private http: HttpClient) {}

  // =========================================================
  // DASHBOARD
  // =========================================================
  dashboard(): Observable<any> { return this.http.get('/api/dashboard/resumen'); }
  dashboardRapido(): Observable<any> { return this.http.get('/api/dashboard/rapido'); }
  estadoOperativo(): Observable<any> { return this.http.get('/api/estado-sistema'); }
  verificacionEfsrt(): Observable<any> { return this.http.get('/api/admin/verificacion-efsrt'); }

  // =========================================================
  // CLIENTES
  // =========================================================
  clientes(): Observable<any[]> { return this.http.get<any[]>('/api/clientes'); }
  cliente(id: number): Observable<any> { return this.http.get(`/api/clientes/${id}`); }
  fichaCliente(id: number): Observable<any> { return this.http.get(`/api/clientes/${id}/ficha`); }
  crearCliente(datos: any): Observable<any> { return this.http.post('/api/clientes', datos); }
  actualizarCliente(id: number, datos: any): Observable<any> { return this.http.put(`/api/clientes/${id}`, datos); }
  desactivarCliente(id: number): Observable<any> { return this.http.delete(`/api/clientes/${id}`); }

  // =========================================================
  // MEMBRESIAS Y PAGOS
  // =========================================================
  membresiasDisponibles(): Observable<any[]> { return this.http.get<any[]>('/api/membresias'); }
  membresia(id: number): Observable<any> { return this.http.get(`/api/membresias/${id}`); }
  crearMembresia(datos: any): Observable<any> { return this.http.post('/api/membresias', datos); }
  actualizarMembresia(id: number, datos: any): Observable<any> { return this.http.put(`/api/membresias/${id}`, datos); }
  eliminarMembresia(id: number): Observable<any> { return this.http.delete(`/api/membresias/${id}`); }

  clienteMembresias(): Observable<any[]> { return this.http.get<any[]>('/api/cliente-membresias'); }
  clienteMembresia(id: number): Observable<any> { return this.http.get(`/api/cliente-membresias/${id}`); }
  actualizarContratoClienteAdmin(id: number, datos: {fecha_inicio:string;fecha_fin:string;estado:'Activo'|'Suspendido'|'Vencido'}): Observable<any> {
    return this.http.put(`/api/cliente-membresias/${id}`, datos);
  }
  cancelarContratoClienteAdmin(id: number): Observable<any> {
    return this.http.delete(`/api/cliente-membresias/${id}`);
  }
  contratarMembresia(datos: any): Observable<any> { return this.http.post('/api/membresias/contratar', datos); }
  renovarMembresia(datos: any): Observable<any> { return this.http.post('/api/membresias/renovar', datos); }
  estadoMembresiaCliente(idCliente: number): Observable<any> {
    return this.http.get(`/api/clientes/${idCliente}/estado-membresia`);
  }
  historialPagosCliente(idCliente: number): Observable<any[]> {
    return this.http.get<any[]>(`/api/clientes/${idCliente}/historial-pagos`);
  }

  pagos(): Observable<any[]> { return this.http.get<any[]>('/api/pagos-membresia'); }
  pago(id: number): Observable<any> { return this.http.get(`/api/pagos-membresia/${id}`); }
  comprobantePago(id: number): Observable<any> {
    return this.http.get(`/api/pagos-membresia/${id}/comprobante`);
  }
  confirmarPagoPendiente(id: number): Observable<any> {
    return this.http.post(`/api/pagos-membresia/${id}/confirmar`, {});
  }
  rechazarPagoPendiente(id: number, motivo: string): Observable<any> {
    return this.http.post(`/api/pagos-membresia/${id}/rechazar`, { motivo });
  }

  // =========================================================
  // ENTRENADORES
  // =========================================================
  entrenadores(): Observable<any[]> { return this.http.get<any[]>('/api/entrenadores'); }
  entrenador(id: number): Observable<any> { return this.http.get(`/api/entrenadores/${id}`); }
  crearEntrenador(datos: any): Observable<any> { return this.http.post('/api/entrenadores', datos); }
  actualizarEntrenador(id: number, datos: any): Observable<any> { return this.http.put(`/api/entrenadores/${id}`, datos); }
  eliminarEntrenador(id: number): Observable<any> { return this.http.delete(`/api/entrenadores/${id}`); }

  // =========================================================
  // CLASES
  // =========================================================
  clases(): Observable<any[]> { return this.http.get<any[]>('/api/clases'); }
  clase(id: number): Observable<any> { return this.http.get(`/api/clases/${id}`); }
  crearClase(datos: any): Observable<any> { return this.http.post('/api/clases', datos); }
  actualizarClase(id: number, datos: any): Observable<any> { return this.http.put(`/api/clases/${id}`, datos); }
  desactivarClase(id: number): Observable<any> { return this.http.delete(`/api/clases/${id}`); }

  // =========================================================
  // RUTINAS
  // =========================================================
  rutinas(): Observable<any[]> { return this.http.get<any[]>('/api/rutinas'); }
  rutina(id: number): Observable<any> { return this.http.get(`/api/rutinas/${id}`); }
  crearRutina(datos: any): Observable<any> { return this.http.post('/api/rutinas', datos); }
  actualizarRutina(id: number, datos: any): Observable<any> { return this.http.put(`/api/rutinas/${id}`, datos); }
  eliminarRutina(id: number): Observable<any> { return this.http.delete(`/api/rutinas/${id}`); }

  detalleRutinas(): Observable<any[]> { return this.http.get<any[]>('/api/detalle-rutinas'); }
  detalleRutina(id: number): Observable<any> { return this.http.get(`/api/detalle-rutinas/${id}`); }
  crearDetalleRutina(datos: any): Observable<any> { return this.http.post('/api/detalle-rutinas', datos); }
  actualizarDetalleRutina(id: number, datos: any): Observable<any> {
    return this.http.put(`/api/detalle-rutinas/${id}`, datos);
  }
  eliminarDetalleRutina(id: number): Observable<any> { return this.http.delete(`/api/detalle-rutinas/${id}`); }
  subirMediaEjercicio(tipo: 'video'|'imagen', archivo: File): Observable<{tipo:string;url:string;mensaje:string}> {
    const form = new FormData();
    form.append('tipo', tipo);
    form.append('archivo', archivo);
    return this.http.post<{tipo:string;url:string;mensaje:string}>('/api/detalle-rutinas/media', form);
  }

  // =========================================================
  // ASISTENCIAS
  // =========================================================
  asistencias(): Observable<any[]> { return this.http.get<any[]>('/api/asistencias'); }
  asistencia(id: number): Observable<any> { return this.http.get(`/api/asistencias/${id}`); }
  registrarEntrada(id_cliente: number, observacion?: string): Observable<any> {
    return this.http.post('/api/asistencias/entrada', { id_cliente, observacion });
  }
  registrarSalida(id_cliente: number, observacion?: string): Observable<any> {
    return this.http.post('/api/asistencias/salida', { id_cliente, observacion });
  }
  registrarAccesoCodigo(codigo: string): Observable<any> {
    return this.http.post('/api/asistencias/acceso', { codigo });
  }
  historialAsistencias(idCliente: number): Observable<any[]> {
    return this.http.get<any[]>(`/api/clientes/${idCliente}/asistencias`);
  }

  // =========================================================
  // RESERVAS
  // =========================================================
  reservas(): Observable<any[]> { return this.http.get<any[]>('/api/reservas'); }
  crearReservaAdmin(datos: any): Observable<any> { return this.http.post('/api/reservas', datos); }
  actualizarReservaAdmin(id: number, datos: any): Observable<any> { return this.http.put(`/api/reservas/${id}`, datos); }
  eliminarReservaAdmin(id: number): Observable<any> { return this.http.delete(`/api/reservas/${id}`); }
  cambiarEstadoReserva(id: number, estado: string): Observable<any> {
    return this.http.put(`/api/reservas/${id}/estado`, { estado });
  }

  // =========================================================
  // CATEGORIAS Y PRODUCTOS
  // =========================================================
  categorias(): Observable<any[]> { return this.http.get<any[]>('/api/categorias'); }
  categoria(id: number): Observable<any> { return this.http.get(`/api/categorias/${id}`); }
  crearCategoria(datos: any): Observable<any> { return this.http.post('/api/categorias', datos); }
  actualizarCategoria(id: number, datos: any): Observable<any> { return this.http.put(`/api/categorias/${id}`, datos); }
  eliminarCategoria(id: number): Observable<any> { return this.http.delete(`/api/categorias/${id}`); }

  productos(): Observable<any[]> { return this.http.get<any[]>('/api/productos'); }
  completarFotosIniciales(): Observable<{mensaje:string;actualizados:number;omitidos:number;observaciones:string[];base_datos:string}> {
    return this.http.post<{mensaje:string;actualizados:number;omitidos:number;observaciones:string[];base_datos:string}>('/api/productos/completar-fotos-iniciales', {});
  }
  producto(id: number): Observable<any> { return this.http.get(`/api/productos/${id}`); }
  crearProducto(datos: any): Observable<any> { return this.http.post('/api/productos', datos); }
  actualizarProducto(id: number, datos: any): Observable<any> { return this.http.put(`/api/productos/${id}`, datos); }
  eliminarProducto(id: number): Observable<any> { return this.http.delete(`/api/productos/${id}`); }

  // =========================================================
  // PROVEEDORES
  // =========================================================
  proveedores(): Observable<any[]> { return this.http.get<any[]>('/api/proveedores'); }
  proveedor(id: number): Observable<any> { return this.http.get(`/api/proveedores/${id}`); }
  crearProveedor(datos: any): Observable<any> { return this.http.post('/api/proveedores', datos); }
  actualizarProveedor(id: number, datos: any): Observable<any> { return this.http.put(`/api/proveedores/${id}`, datos); }
  desactivarProveedor(id: number): Observable<any> { return this.http.delete(`/api/proveedores/${id}`); }

  // =========================================================
  // COMPRAS
  // =========================================================
  compras(): Observable<any[]> { return this.http.get<any[]>('/api/compras'); }
  compra(id: number): Observable<any> { return this.http.get(`/api/compras/${id}`); }
  registrarCompra(datos: any): Observable<any> { return this.http.post('/api/compras', datos); }
  anularCompra(id: number): Observable<any> { return this.http.post(`/api/compras/${id}/anular`, {}); }

  // =========================================================
  // VENTAS
  // =========================================================
  ventas(): Observable<any[]> { return this.http.get<any[]>('/api/ventas'); }
  venta(id: number): Observable<any> { return this.http.get(`/api/ventas/${id}`); }
  registrarVenta(datos: any): Observable<any> { return this.http.post('/api/ventas', datos); }
  registrarBoletaElectronicaVenta(idVenta: number, datos: any): Observable<any> {
    return this.http.post(`/api/ventas/${idVenta}/boleta-electronica`, datos);
  }
  anularVenta(id: number, motivo: string): Observable<any> { return this.http.post(`/api/ventas/${id}/anular`, { motivo }); }

  // =========================================================
  // KARDEX
  // =========================================================
  kardex(filtros?: { id_producto?: number; desde?: string; hasta?: string }): Observable<any[]> {
    let params = new HttpParams();
    if (filtros?.id_producto) params = params.set('id_producto', String(filtros.id_producto));
    if (filtros?.desde) params = params.set('desde', filtros.desde);
    if (filtros?.hasta) params = params.set('hasta', filtros.hasta);
    return this.http.get<any[]>('/api/kardex', { params });
  }
  ajustarStock(datos: { id_producto: number; tipo: 'Entrada' | 'Salida'; cantidad: number; motivo: string }): Observable<any> {
    return this.http.post('/api/kardex/ajustar', datos);
  }

  // =========================================================
  // CAJA
  // =========================================================
  cajaActual(): Observable<any> { return this.http.get('/api/caja/actual'); }
  abrirCaja(monto_inicial: number, observacion?: string): Observable<any> {
    return this.http.post('/api/caja/abrir', { monto_inicial, observacion });
  }
  movimientoCaja(tipo: 'Ingreso' | 'Egreso', origen: string, descripcion: string, monto: number): Observable<any> {
    return this.http.post('/api/caja/movimientos', { tipo, origen, descripcion, monto });
  }
  cerrarCaja(monto_real: number, observacion?: string): Observable<any> {
    return this.http.post('/api/caja/cerrar', { monto_real, observacion });
  }
  historialCaja(): Observable<any[]> { return this.http.get<any[]>('/api/caja/historial'); }

  // =========================================================
  // USUARIOS
  // =========================================================
  usuarios(): Observable<any[]> { return this.http.get<any[]>('/api/usuarios'); }
  usuario(id: number): Observable<any> { return this.http.get(`/api/usuarios/${id}`); }
  crearUsuario(datos: any): Observable<any> { return this.http.post('/api/usuarios', datos); }
  actualizarUsuario(id: number, datos: any): Observable<any> { return this.http.put(`/api/usuarios/${id}`, datos); }
  eliminarUsuario(id: number): Observable<any> { return this.http.delete(`/api/usuarios/${id}`); }

  // =========================================================
  // AUDITORIA
  // =========================================================
  auditorias(filtros?: { id_usuario?: number; ruta?: string; desde?: string; hasta?: string; solo_importantes?: boolean }): Observable<any[]> {
    let params = new HttpParams();
    if (filtros?.id_usuario) params = params.set('id_usuario', String(filtros.id_usuario));
    if (filtros?.ruta) params = params.set('ruta', filtros.ruta);
    if (filtros?.desde) params = params.set('desde', filtros.desde);
    if (filtros?.hasta) params = params.set('hasta', filtros.hasta);
    if (filtros?.solo_importantes) params = params.set('solo_importantes', '1');
    return this.http.get<any[]>('/api/auditorias', { params });
  }

  // =========================================================
  // REPORTES Y VISTAS
  // =========================================================
  reporteIngresos(desde?: string, hasta?: string): Observable<any> {
    return this.http.get('/api/reportes/ingresos', { params: this.rangoFechas(desde, hasta) });
  }
  reporteVencimientos(): Observable<any> { return this.http.get('/api/reportes/vencimientos'); }
  reporteAsistencias(desde?: string, hasta?: string): Observable<any> {
    return this.http.get('/api/reportes/asistencias', { params: this.rangoFechas(desde, hasta) });
  }
  vistaClientesMembresias(): Observable<any[]> { return this.http.get<any[]>('/api/vistas/clientes-membresias'); }
  vistaStock(): Observable<any[]> { return this.http.get<any[]>('/api/vistas/stock'); }
  vistaVentas(): Observable<any[]> { return this.http.get<any[]>('/api/vistas/ventas'); }

  // =========================================================
  // CONFIGURACIÓN DEL SISTEMA
  // =========================================================
  configuracion(): Observable<any> { return this.http.get('/api/configuracion'); }
  guardarConfiguracion(datos: any): Observable<any> { return this.http.put('/api/configuracion', datos); }
  estadoSistema(): Observable<any> { return this.http.get('/api/configuracion/estado'); }
  diagnosticoEsquema(): Observable<any> { return this.http.get('/api/configuracion/diagnostico-esquema'); }
  repararEsquema(): Observable<any> {
    return this.http.post('/api/configuracion/reparar-esquema', {confirmacion:'RESPALDAR_Y_REPARAR'});
  }
  crearRespaldo(): Observable<any> { return this.http.post('/api/configuracion/respaldo', {}); }
  limpiarCacheSistema(): Observable<any> { return this.http.post('/api/configuracion/limpiar-cache', {}); }

  // =========================================================
  // COMUNICACIÓN CON CLIENTES
  // =========================================================
  notificacionesClientes(): Observable<any[]> {
    return this.http.get<any[]>('/api/notificaciones-clientes');
  }

  enviarNotificacionCliente(datos: {
    id_cliente?: number | null;
    titulo: string;
    mensaje: string;
    tipo?: string;
  }): Observable<any> {
    return this.http.post('/api/notificaciones-clientes', datos);
  }

  eliminarNotificacionCliente(id: number): Observable<any> {
    return this.http.delete(`/api/notificaciones-clientes/${id}`);
  }

  notificacionesProgramadas(): Observable<any[]> {
    return this.http.get<any[]>('/api/notificaciones-programadas');
  }

  crearNotificacionProgramada(datos: {
    id_cliente: number | null; titulo: string; mensaje: string; tipo: string; fecha_programada: string;
  }): Observable<any> {
    return this.http.post('/api/notificaciones-programadas', datos);
  }

  cancelarNotificacionProgramada(id: number): Observable<any> {
    return this.http.delete(`/api/notificaciones-programadas/${id}`);
  }

  solicitudesSoporte(): Observable<any[]> {
    return this.http.get<any[]>('/api/soporte-clientes');
  }

  responderSoporte(id: number, respuesta: string, estado: 'Respondido' | 'Cerrado' = 'Respondido'): Observable<any> {
    return this.http.put(`/api/soporte-clientes/${id}/responder`, { respuesta, estado });
  }

  cerrarSoporte(id: number): Observable<any> {
    return this.http.put(`/api/soporte-clientes/${id}/cerrar`, {});
  }

  opinionesClientes(): Observable<any[]> {
    return this.http.get<any[]>('/api/opiniones-clientes');
  }

  cambiarEstadoOpinion(id: number, estado: 'Enviada' | 'Revisada'): Observable<any> {
    return this.http.put(`/api/opiniones-clientes/${id}/estado`, { estado });
  }

  // =========================================================
  // FUNCIONES COMPLETAS DEL REPOSITORIO DE REFERENCIA (GYM SYSTEM)
  // =========================================================
  gymEstado(): Observable<any> { return this.http.get('/api/gym-admin/estado'); }
  filtrarDashboardGym(plan_ids: string[] = [], busqueda = ''): Observable<any> {
    return this.http.post('/api/gym-admin/dashboard/filtrar', { plan_ids, busqueda });
  }
  validarAsistenciaDni(dni: string): Observable<any> {
    return this.http.post('/api/gym-admin/asistencias/validar', { dni });
  }
  exportarAsistenciasGym(desde?: string, hasta?: string): Observable<Blob> {
    return this.http.get('/api/gym-admin/asistencias/exportar', { params: this.rangoFechas(desde,hasta), responseType:'blob' });
  }
  exportarSuscripcionesGym(): Observable<Blob> {
    return this.http.get('/api/gym-admin/suscripciones/exportar', { responseType:'blob' });
  }
  gastosGym(): Observable<any[]> { return this.http.get<any[]>('/api/gym-admin/gastos'); }
  registrarGastoGym(datos:any): Observable<any> { return this.http.post('/api/gym-admin/gastos', datos); }
  anularGastoGym(id:number,motivo:string): Observable<any> {
    return this.http.put(`/api/gym-admin/gastos/${id}/anular`, { motivo });
  }
  progresoGym(socioId:number): Observable<any> { return this.http.get(`/api/gym-admin/progreso/${socioId}`); }
  guardarMedidaGym(datos:any): Observable<any> { return this.http.post('/api/gym-admin/progreso/medidas', datos); }
  eliminarMedidaGym(id:number): Observable<any> { return this.http.delete(`/api/gym-admin/progreso/medidas/${id}`); }
  guardarRutinaGym(datos:any): Observable<any> { return this.http.post('/api/gym-admin/progreso/rutina', datos); }
  vencimientosWhatsappGym(dias=7): Observable<any[]> {
    return this.http.get<any[]>('/api/gym-admin/notificaciones/vencimientos', { params:new HttpParams().set('dias',String(dias)) });
  }
  guardarWhatsappKeyGym(id:number,whatsapp_api_key:string): Observable<any> {
    return this.http.put(`/api/gym-admin/notificaciones/socios/${id}/api-key`, { whatsapp_api_key });
  }
  enviarWhatsappGym(id:number): Observable<any> {
    return this.http.post(`/api/gym-admin/notificaciones/socios/${id}/enviar`, {});
  }
  enviarWhatsappTodosGym(dias=7): Observable<any> {
    return this.http.post('/api/gym-admin/notificaciones/enviar-todos', { dias });
  }
  backupGym(): Observable<Blob> {
    return this.http.get('/api/gym-admin/mantenimiento/backup', { responseType:'blob' });
  }
  restaurarGym(archivo:File): Observable<any> {
    const fd=new FormData(); fd.append('backup_file',archivo);
    return this.http.post('/api/gym-admin/mantenimiento/restaurar', fd);
  }
  limpiarGym(): Observable<any> { return this.http.post('/api/gym-admin/mantenimiento/limpiar', {}); }
  limpiarCacheGym(): Observable<any> { return this.http.post('/api/gym-admin/mantenimiento/limpiar-cache', {}); }
  carnetGym(socioId:number): Observable<any> { return this.http.get(`/api/gym-admin/documentos/carnet/${socioId}`); }
  comprobanteGym(suscripcionId:number): Observable<any> { return this.http.get(`/api/gym-admin/documentos/comprobante/${suscripcionId}`); }
  ticketGym(ventaId:number): Observable<any> { return this.http.get(`/api/gym-admin/documentos/ticket/${ventaId}`); }


  // =========================================================
  // MÓDULOS ADMINISTRATIVOS COMPLEMENTARIOS
  // Nutrición, equipos, eventos, galería, noticias, salarios,
  // ingresos y facturas.
  // =========================================================
  gymRegistros(modulo: string, buscar = '', estado = ''): Observable<any[]> {
    let params = new HttpParams();
    if (buscar) params = params.set('buscar', buscar);
    if (estado) params = params.set('estado', estado);
    return this.http.get<any[]>(`/api/admin-gym-registros/${modulo}`, { params });
  }

  crearGymRegistro(modulo: string, datos: any): Observable<any> {
    return this.http.post(`/api/admin-gym-registros/${modulo}`, datos);
  }

  subirImagenGymRegistro(modulo: string, archivo: File): Observable<any> {
    const form = new FormData();
    form.append('imagen', archivo);
    return this.http.post(`/api/admin-gym-registros/${modulo}/imagen`, form);
  }

  actualizarGymRegistro(modulo: string, id: number, datos: any): Observable<any> {
    return this.http.put(`/api/admin-gym-registros/${modulo}/${id}`, datos);
  }

  cambiarEstadoGymRegistro(modulo: string, id: number, estado: string): Observable<any> {
    return this.http.patch(`/api/admin-gym-registros/${modulo}/${id}/estado`, { estado });
  }

  eliminarGymRegistro(modulo: string, id: number): Observable<any> {
    return this.http.delete(`/api/admin-gym-registros/${modulo}/${id}`);
  }

  private rangoFechas(desde?: string, hasta?: string): HttpParams {
    let params = new HttpParams();
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);
    return params;
  }
}

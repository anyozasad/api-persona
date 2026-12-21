<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;

use App\Http\Controllers\Api\PersonaController;
use App\Http\Controllers\CursoController;
use App\Http\Controllers\SunatController;
use App\Http\Controllers\MembresiaController;
use App\Http\Controllers\ClaseController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\JwtAuthController;
use App\Http\Controllers\ClienteController;
use App\Http\Controllers\ClienteMembresiaController;
use App\Http\Controllers\PagoMembresiaController;
use App\Http\Controllers\MembresiaProcesoController;
use App\Http\Controllers\SolicitudPagoMembresiaController;
use App\Http\Controllers\AsistenciaController;
use App\Http\Controllers\EntrenadorController;
use App\Http\Controllers\RutinaController;
use App\Http\Controllers\DetalleRutinaController;
use App\Http\Controllers\CategoriaController;
use App\Http\Controllers\ProductoController;
use App\Http\Controllers\ProveedorController;
use App\Http\Controllers\CompraController;
use App\Http\Controllers\VentaController;
use App\Http\Controllers\UsuarioController;
use App\Http\Controllers\ReporteController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DashboardRapidoController;
use App\Http\Controllers\PortalClienteController;
use App\Http\Controllers\ComprobanteElectronicoController;
use App\Http\Controllers\ComprobanteProductoController;
use App\Http\Controllers\MercadoPagoProductoController;
use App\Http\Controllers\MercadoPagoMembresiaController;
use App\Http\Controllers\MercadoPagoInvitadoController;
use App\Http\Controllers\PortalEntrenadorController;
use App\Http\Controllers\ReservaController;
use App\Http\Controllers\CajaController;
use App\Http\Controllers\KardexController;
use App\Http\Controllers\AuditoriaController;
use App\Http\Controllers\ConfiguracionSistemaController;
use App\Http\Controllers\ExperienciaClienteController;
use App\Http\Controllers\ComunicacionAdminController;
use App\Http\Controllers\ClienteFichaController;
use App\Http\Controllers\GymSystemAdminController;
use App\Http\Controllers\AdminGymRecordController;
use App\Http\Controllers\VerificacionEfsrtController;
use App\Http\Controllers\ReparacionEsquemaController;

// ESTADO REAL DEL SISTEMA: una sola conexión y una sola DB_DATABASE.
Route::get('/estado-sistema', function () {
    try {
        $db = DB::connection();
        $db->getPdo();
        $schema = $db->getSchemaBuilder();

        // Un solo contrato de tablas y columnas para el dashboard, portal,
        // diagnóstico y reparador. El subconjunto anterior omitía campos
        // reales y podía mostrar "operativo" cuando un botón fallaba.
        $requeridas = \App\Console\Commands\ReconciliarEsquemaRealMallqui::requisitos();
        $tablasDetectadas = [];
        $faltantes = [];
        foreach ($requeridas as $tabla => $columnas) {
            if (!$schema->hasTable($tabla)) {
                $faltantes[] = 'tabla:'.$tabla;
                continue;
            }

            $tablasDetectadas[] = $tabla;
            // Una consulta por tabla en vez de una consulta por columna:
            // el estado se solicita a menudo desde Angular.
            $campos = array_fill_keys($schema->getColumnListing($tabla), true);
            foreach ($columnas as $columna) {
                if (!isset($campos[$columna])) {
                    $faltantes[] = $tabla.'.'.$columna;
                }
            }
        }

        $faltantes = array_merge(
            $faltantes,
            \App\Console\Commands\ReconciliarEsquemaRealMallqui::integridadCatalogoPendiente()
        );

        // Las vistas también forman parte de los reportes del administrador.
        foreach (['vista_clientes_membresias', 'vista_stock', 'vista_ventas'] as $vista) {
            try {
                DB::table($vista)->limit(1)->get();
            } catch (\Throwable $e) {
                $faltantes[] = 'vista:'.$vista;
            }
        }

        return response()->json([
            'sistema' => 'Mallqui Gym',
            'revision_mysql' => 'mallqui-esquema-respaldo-20261123',
            'revision_ventas' => hash_file('sha256', app_path('Http/Controllers/VentaController.php')),
            'revision_respaldo' => hash_file('sha256', app_path('Console/Commands/BackupDatabase.php')),
            'revision_reparador' => hash_file('sha256', app_path('Console/Commands/RepararMallquiLocal.php')),
            'revision_portal' => hash_file('sha256', app_path('Http/Controllers/PortalClienteController.php')),
            'revision_rutas' => hash_file('sha256', base_path('routes/api.php')),
            'api' => true,
            'database' => true,
            'operativo' => count($faltantes) === 0,
            'motor' => $db->getDriverName(),
            'base_datos' => $db->getDatabaseName(),
            'tablas_detectadas' => $tablasDetectadas,
            'faltantes' => $faltantes,
            'mensaje' => count($faltantes) === 0
                ? 'API, base principal y esquema funcional disponibles.'
                : 'La API y MySQL responden, pero hay tablas, columnas o vistas pendientes. Haz un respaldo y ejecuta db:reconciliar-esquema; después db:verificar.',
        ]);
    } catch (\Throwable $e) {
        return response()->json([
            'sistema' => 'Mallqui Gym',
            'revision_mysql' => 'mallqui-esquema-respaldo-20261123',
            'revision_ventas' => hash_file('sha256', app_path('Http/Controllers/VentaController.php')),
            'revision_respaldo' => hash_file('sha256', app_path('Console/Commands/BackupDatabase.php')),
            'revision_reparador' => hash_file('sha256', app_path('Console/Commands/RepararMallquiLocal.php')),
            'revision_portal' => hash_file('sha256', app_path('Http/Controllers/PortalClienteController.php')),
            'revision_rutas' => hash_file('sha256', base_path('routes/api.php')),
            'api' => true,
            'database' => false,
            'operativo' => false,
            'motor' => config('database.default'),
            'base_datos' => config('database.connections.'.config('database.default').'.database'),
            'faltantes' => [],
            'mensaje' => 'La API responde, pero la base de datos no está disponible.',
        ], 503);
    }
});

Route::get('/informacion-gym', [ConfiguracionSistemaController::class, 'publico']);
Route::get('/disponibilidad-clase/{id}', [ReservaController::class, 'disponibilidadPublica'])->middleware('throttle:60,1');

// AUTENTICACIÓN PRINCIPAL DEL SISTEMA: SANCTUM
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:3,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:3,5');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,5');
    Route::post('/recovery-dni', [AuthController::class, 'recoveryByDni'])->middleware('throttle:3,5');
    Route::post('/recovery-dni/reset', [AuthController::class, 'resetPasswordByDni'])->middleware('throttle:5,5');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/logout-todos', [AuthController::class, 'logoutTodos']);
        Route::put('/cambiar-contrasena', [AuthController::class, 'cambiarContrasena']);
    });
});

// MÓDULO JWT ACADÉMICO
// Se mantiene separado de Sanctum para mostrar al profesor:
// - sub = identificador del usuario
// - claims adicionales: id_usuario, nombre_usuario, correo y rol
Route::prefix('jwt')->group(function () {
    Route::post('/login', [JwtAuthController::class, 'login'])->middleware('throttle:5,1');

    Route::middleware('jwt')->group(function () {
        Route::get('/me', [JwtAuthController::class, 'me']);
        Route::get('/claims', [JwtAuthController::class, 'claims']);
        Route::get('/solo-administrador', [JwtAuthController::class, 'soloAdministrador'])
            ->middleware('rol:Administrador');
    });
});

// INFORMACIÓN GENERAL PARA CUALQUIER USUARIO AUTENTICADO
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::apiResource('/membresias', MembresiaController::class)->only(['index', 'show']);
    Route::apiResource('/clases', ClaseController::class)->only(['index', 'show']);
});

// Sólo se concilia una notificación firmada y verificada contra la API oficial.
Route::post('/pagos/mercadopago/webhook', [MercadoPagoProductoController::class, 'webhook'])->middleware('throttle:60,1');
// Checkout de planes sin sesión. Sólo crea una preferencia oficial, nunca activa una membresía.
Route::post('/pagos/mercadopago/planes/invitado', [MercadoPagoInvitadoController::class, 'iniciar'])->middleware('throttle:6,1');

// PORTAL DEL CLIENTE: SOLO SUS PROPIOS DATOS
Route::middleware(['auth:sanctum', 'rol:Cliente', 'auditoria'])->prefix('mi-cuenta')->group(function () {
    Route::get('/portal', [PortalClienteController::class, 'portal']);
    Route::get('/resumen', [PortalClienteController::class, 'resumen']);
    Route::get('/perfil', [PortalClienteController::class, 'perfil']);
    Route::get('/perfil/foto', [PortalClienteController::class, 'fotoPerfil']);
    Route::post('/perfil/foto', [PortalClienteController::class, 'actualizarFotoPerfil']);
    Route::delete('/perfil/foto', [PortalClienteController::class, 'eliminarFotoPerfil']);
    Route::put('/perfil', [PortalClienteController::class, 'actualizarPerfil']);
    Route::get('/membresia', [PortalClienteController::class, 'membresia']);
    Route::get('/pagos', [PortalClienteController::class, 'pagos']);
    Route::get('/pagos/{idPago}/comprobante', [PortalClienteController::class, 'comprobante']);
    Route::get('/rutinas', [PortalClienteController::class, 'rutinas']);
    Route::get('/asistencias', [PortalClienteController::class, 'asistencias']);
    Route::get('/compras', [PortalClienteController::class, 'compras']);
    Route::get('/pedidos', [PortalClienteController::class, 'pedidos']);
    Route::get('/ventas/{idVenta}/boleta-electronica', [ComprobanteProductoController::class, 'verMia']);
    Route::get('/ventas/{idVenta}/factura-electronica', [ComprobanteProductoController::class, 'verMia']);
    Route::get('/productos', [PortalClienteController::class, 'productos']);
    Route::post('/productos/solicitar', [PortalClienteController::class, 'solicitarProducto']);
    Route::post('/productos/solicitar-carrito', [PortalClienteController::class, 'solicitarCarrito']);
    Route::get('/productos/pago-online/disponibilidad', [MercadoPagoProductoController::class, 'disponibilidad'])->middleware('throttle:30,1');
    Route::post('/productos/pedidos/{idPedido}/checkout-mercadopago', [MercadoPagoProductoController::class, 'iniciar'])->middleware('throttle:10,1');

    // Flujo actual: entrenamiento guiado dentro del gimnasio.
    Route::get('/entrenamiento-gym', [PortalClienteController::class, 'entrenamientoCasa']);
    Route::put('/entrenamiento-gym/plan', [PortalClienteController::class, 'guardarPlanEntrenamiento']);
    Route::post('/entrenamiento-gym/sesiones/iniciar', [PortalClienteController::class, 'iniciarSesionEntrenamientoCasa']);
    Route::patch('/entrenamiento-gym/sesiones/{idSesion}', [PortalClienteController::class, 'actualizarSesionEntrenamientoCasa']);
    Route::post('/entrenamiento-gym/sesiones/{idSesion}/cancelar', [PortalClienteController::class, 'cancelarSesionEntrenamientoCasa']);
    Route::post('/entrenamiento-gym/sesiones', [PortalClienteController::class, 'registrarSesionEntrenamientoCasa']);

    Route::post('/pagos/comprar', [SolicitudPagoMembresiaController::class, 'comprar']);
    Route::post('/membresias/checkout-mercadopago', [MercadoPagoMembresiaController::class, 'iniciar'])->middleware('throttle:10,1');
    Route::post('/membresias/checkout-invitado/reclamar', [MercadoPagoInvitadoController::class, 'reclamar'])->middleware('throttle:10,1');
    // Alias temporal para clientes antiguos del frontend.
    Route::post('/pagos/solicitar', [SolicitudPagoMembresiaController::class, 'comprar']);
    Route::post('/pagos/{idPago}/cancelar', [SolicitudPagoMembresiaController::class, 'cancelarPropia']);

    Route::get('/reservas', [ReservaController::class, 'misReservas']);
    Route::post('/reservas', [ReservaController::class, 'reservar']);
    Route::post('/reservas/{id}/cancelar', [ReservaController::class, 'cancelarMia']);
    Route::patch('/reservas/{id}/reprogramar', [ReservaController::class, 'reprogramarMia']);

    Route::get('/progreso', [ExperienciaClienteController::class, 'progreso']);
    Route::get('/mediciones', [ExperienciaClienteController::class, 'mediciones']);
    Route::post('/mediciones', [ExperienciaClienteController::class, 'registrarMedicion']);
    Route::get('/meta', [ExperienciaClienteController::class, 'meta']);
    Route::put('/meta', [ExperienciaClienteController::class, 'guardarMeta']);
    Route::get('/calendario', [ExperienciaClienteController::class, 'calendario']);
    Route::get('/notificaciones', [ExperienciaClienteController::class, 'notificaciones']);
    Route::post('/notificaciones/{id}/leer', [ExperienciaClienteController::class, 'leerNotificacion']);
    Route::post('/notificaciones/leer-todas', [ExperienciaClienteController::class, 'leerTodas']);
    Route::get('/entrenador', [ExperienciaClienteController::class, 'entrenador']);
    Route::get('/historial', [ExperienciaClienteController::class, 'historial']);
    Route::get('/credencial', [ExperienciaClienteController::class, 'credencial']);
    Route::get('/favoritos/clases', [ExperienciaClienteController::class, 'clasesFavoritas']);
    Route::post('/favoritos/clases', [ExperienciaClienteController::class, 'agregarClaseFavorita']);
    Route::delete('/favoritos/clases/{idClase}', [ExperienciaClienteController::class, 'quitarClaseFavorita']);
    Route::get('/opiniones', [ExperienciaClienteController::class, 'opiniones']);
    Route::post('/opiniones', [ExperienciaClienteController::class, 'guardarOpinion']);

    Route::get('/soporte', [ExperienciaClienteController::class, 'soporte']);
    Route::post('/soporte', [ExperienciaClienteController::class, 'crearSoporte']);
});

// PORTAL DEL ENTRENADOR: INFORMACION LIMITADA A SU PROPIA OPERACION
Route::middleware(['auth:sanctum', 'rol:Entrenador', 'auditoria'])->prefix('mi-entrenador')->group(function () {
    Route::get('/resumen', [PortalEntrenadorController::class, 'resumen']);
    Route::get('/clientes', [PortalEntrenadorController::class, 'clientes']);
    Route::get('/rutinas', [PortalEntrenadorController::class, 'rutinas']);
    Route::patch('/rutinas/{idRutina}/ejercicios/{idDetalle}/cumplimiento', [PortalEntrenadorController::class, 'confirmarEjercicio']);
    Route::get('/clases', [PortalEntrenadorController::class, 'clases']);
    Route::post('/clases', [PortalEntrenadorController::class, 'crearClase']);
    Route::get('/reservas', [PortalEntrenadorController::class, 'reservas']);
});

// OPERACIÓN DEL GIMNASIO: ADMINISTRADOR O ENTRENADOR
// El entrenador NO recibe el CRUD general de clientes; usa /mi-entrenador/clientes,
// que entrega solamente los datos mínimos necesarios para asignar rutinas.
Route::middleware(['auth:sanctum', 'rol:Administrador,Entrenador', 'auditoria'])->group(function () {
    Route::apiResource('/rutinas', RutinaController::class);
    Route::post('/detalle-rutinas/media', [DetalleRutinaController::class, 'subirMedia']);
    Route::apiResource('/detalle-rutinas', DetalleRutinaController::class);

    Route::get('/reservas', [ReservaController::class, 'index']);
    Route::put('/reservas/{id}/estado', [ReservaController::class, 'cambiarEstado']);
});

// ADMINISTRACIÓN Y CAJA
Route::middleware(['auth:sanctum', 'rol:Administrador', 'auditoria'])->group(function () {
    Route::apiResource('/personas', PersonaController::class);
    Route::apiResource('/cursos', CursoController::class);

    Route::apiResource('/membresias', MembresiaController::class)->except(['index', 'show']);
    Route::apiResource('/clases', ClaseController::class)->except(['index', 'show']);
    Route::apiResource('/clientes', ClienteController::class);
    Route::get('/clientes/{id}/ficha', [ClienteFichaController::class, 'show']);

    // CRUD de reservas para recepción; cambio de estados existe en la ruta compartida
    // con entrenador. Eliminar es cancelar, preservando el historial del socio.
    Route::post('/reservas', [ReservaController::class, 'registrarDesdeAdmin']);
    Route::put('/reservas/{id}', [ReservaController::class, 'actualizarDesdeAdmin']);
    Route::delete('/reservas/{id}', [ReservaController::class, 'eliminarDesdeAdmin']);

    Route::apiResource('/asistencias', AsistenciaController::class)->only(['index', 'show']);
    Route::post('/asistencias/entrada', [AsistenciaController::class, 'entrada']);
    Route::post('/asistencias/salida', [AsistenciaController::class, 'salida']);
    Route::post('/asistencias/acceso', [AsistenciaController::class, 'accesoPorCodigo']);
    Route::get('/clientes/{idCliente}/asistencias', [AsistenciaController::class, 'historial']);

    Route::apiResource('/cliente-membresias', ClienteMembresiaController::class)->only(['index', 'show', 'update', 'destroy']);
    Route::apiResource('/pagos-membresia', PagoMembresiaController::class)->only(['index', 'show']);
    Route::post('/pagos-membresia/{idPago}/confirmar', [SolicitudPagoMembresiaController::class, 'confirmar']);
    Route::post('/pagos-membresia/{idPago}/rechazar', [SolicitudPagoMembresiaController::class, 'rechazar']);
    Route::prefix('sunat/{origen}/{id}')->where(['origen' => 'pago|venta', 'id' => '[1-9][0-9]*'])
        ->middleware('throttle:30,1')->group(function () {
            Route::get('/', [SunatController::class, 'estado']);
            Route::post('/', [SunatController::class, 'emitir']);
            Route::post('/consulta', [SunatController::class, 'consulta']);
            Route::get('/{archivo}', [SunatController::class, 'descargar'])->whereIn('archivo', ['xml', 'cdr']);
        });
    // Registro de un CPE ya emitido por SUNAT/PSE; no genera boletas ficticias.
    Route::post('/pagos-membresia/{idPago}/boleta-electronica', [ComprobanteElectronicoController::class, 'registrar']);
    Route::post('/membresias/contratar', [MembresiaProcesoController::class, 'contratar']);
    Route::post('/membresias/renovar', [MembresiaProcesoController::class, 'renovar']);
    Route::get('/clientes/{idCliente}/estado-membresia', [MembresiaProcesoController::class, 'estadoCliente']);
    Route::get('/clientes/{idCliente}/historial-pagos', [MembresiaProcesoController::class, 'historialPagos']);
    Route::get('/pagos-membresia/{idPago}/comprobante', [MembresiaProcesoController::class, 'comprobante']);

    Route::apiResource('/entrenadores', EntrenadorController::class);

    Route::apiResource('/categorias', CategoriaController::class);
    Route::get('/productos/diagnostico-fotos', [ProductoController::class, 'diagnosticoFotos']);
    Route::post('/productos/completar-fotos-iniciales', [ProductoController::class, 'completarFotosIniciales']);
    Route::patch('/productos/{id}/foto', [ProductoController::class, 'actualizarFoto']);
    Route::apiResource('/productos', ProductoController::class);
    Route::get('/kardex', [KardexController::class, 'index']);
    Route::post('/kardex/ajustar', [KardexController::class, 'ajustar']);

    Route::apiResource('/proveedores', ProveedorController::class);
    Route::apiResource('/compras', CompraController::class)->only(['index', 'store', 'show']);
    Route::post('/compras/{id}/anular', [CompraController::class, 'anular']);

    Route::apiResource('/ventas', VentaController::class)->only(['index', 'store', 'show']);
    Route::post('/ventas/{id}/anular', [VentaController::class, 'anular']);
    // Asociación de factura o boleta ya emitida por el emisor autorizado.
    Route::post('/ventas/{idVenta}/boleta-electronica', [ComprobanteProductoController::class, 'registrar']);

    // CAJA EMPRESARIAL
    Route::get('/caja/actual', [CajaController::class, 'actual']);
    Route::post('/caja/abrir', [CajaController::class, 'abrir']);
    Route::post('/caja/movimientos', [CajaController::class, 'movimiento']);
    Route::post('/caja/cerrar', [CajaController::class, 'cerrar']);
    Route::get('/caja/historial', [CajaController::class, 'historial']);

    Route::apiResource('/usuarios', UsuarioController::class);
    Route::get('/dashboard/resumen', [DashboardController::class, 'resumen']);
    Route::get('/dashboard/rapido', [DashboardRapidoController::class, 'resumen']);
    Route::get('/admin/verificacion-efsrt', [VerificacionEfsrtController::class, 'index']);
    Route::get('/auditorias', [AuditoriaController::class, 'index']);

    Route::get('/configuracion', [ConfiguracionSistemaController::class, 'show']);
    Route::put('/configuracion', [ConfiguracionSistemaController::class, 'update']);
    Route::get('/configuracion/estado', [ConfiguracionSistemaController::class, 'estado']);
    Route::post('/configuracion/respaldo', [ConfiguracionSistemaController::class, 'respaldo']);
    // Solo Administrador autenticado, respaldo SQL obligatorio y confirmación.
    Route::get('/configuracion/diagnostico-esquema', [ReparacionEsquemaController::class, 'estado']);
    Route::post('/configuracion/reparar-esquema', [ReparacionEsquemaController::class, 'reparar'])
        ->middleware('throttle:2,10');
    Route::post('/configuracion/limpiar-cache', [ConfiguracionSistemaController::class, 'limpiarCache']);

    Route::get('/notificaciones-programadas', [ComunicacionAdminController::class, 'programadas']);
    Route::post('/notificaciones-programadas', [ComunicacionAdminController::class, 'crearProgramada']);
    Route::delete('/notificaciones-programadas/{id}', [ComunicacionAdminController::class, 'cancelarProgramada']);
    Route::get('/notificaciones-clientes', [ComunicacionAdminController::class, 'notificaciones']);
    Route::post('/notificaciones-clientes', [ComunicacionAdminController::class, 'enviarNotificacion']);
    Route::delete('/notificaciones-clientes/{id}', [ComunicacionAdminController::class, 'eliminarNotificacion']);
    Route::get('/soporte-clientes', [ComunicacionAdminController::class, 'soporte']);
    Route::put('/soporte-clientes/{id}/responder', [ComunicacionAdminController::class, 'responderSoporte']);
    Route::put('/soporte-clientes/{id}/cerrar', [ComunicacionAdminController::class, 'cerrarSoporte']);

    Route::get('/opiniones-clientes', [ComunicacionAdminController::class, 'opiniones']);
    Route::put('/opiniones-clientes/{id}/estado', [ComunicacionAdminController::class, 'cambiarEstadoOpinion']);

    Route::get('/reportes/estadisticas-figma', [ReporteController::class, 'estadisticasFigma']);
    Route::get('/reportes/ingresos', [ReporteController::class, 'ingresos']);
    Route::get('/reportes/vencimientos', [ReporteController::class, 'vencimientos']);
    Route::get('/reportes/asistencias', [ReporteController::class, 'asistencias']);

    Route::get('/vistas/clientes-membresias', [ReporteController::class, 'clientesMembresias']);
    Route::get('/vistas/stock', [ReporteController::class, 'stock']);
    Route::get('/vistas/ventas', [ReporteController::class, 'ventas']);

    // MÓDULOS COMPLEMENTARIOS DEL DASHBOARD FITNESS
    Route::get('/admin-gym-registros/{modulo}', [AdminGymRecordController::class, 'index']);
    Route::post('/admin-gym-registros/{modulo}', [AdminGymRecordController::class, 'store']);
    Route::post('/admin-gym-registros/{modulo}/imagen', [AdminGymRecordController::class, 'subirImagen']);
    Route::put('/admin-gym-registros/{modulo}/{id}', [AdminGymRecordController::class, 'update']);
    Route::patch('/admin-gym-registros/{modulo}/{id}/estado', [AdminGymRecordController::class, 'cambiarEstado']);
    Route::delete('/admin-gym-registros/{modulo}/{id}', [AdminGymRecordController::class, 'destroy']);

    // FUNCIONES LEGACY DEL DASHBOARD: usan la misma DB_DATABASE que el resto del sistema.
    // Se mantienen en un prefijo separado solo por compatibilidad de rutas.
    Route::prefix('gym-admin')->group(function () {
        Route::get('/estado', [GymSystemAdminController::class, 'estado']);
        Route::post('/dashboard/filtrar', [GymSystemAdminController::class, 'filtrarDashboard']);

        Route::get('/socios', [GymSystemAdminController::class, 'socios']);
        Route::get('/socios/{id}/ficha', [GymSystemAdminController::class, 'fichaSocio']);
        Route::get('/socios/{id}', [GymSystemAdminController::class, 'socio']);
        Route::post('/socios', [GymSystemAdminController::class, 'guardarSocio']);
        Route::put('/socios/{id}', [GymSystemAdminController::class, 'actualizarSocio']);
        Route::put('/socios/{id}/estado', [GymSystemAdminController::class, 'cambiarEstadoSocio']);

        Route::get('/planes', [GymSystemAdminController::class, 'planes']);
        Route::get('/planes/{id}', [GymSystemAdminController::class, 'plan']);
        Route::post('/planes', [GymSystemAdminController::class, 'guardarPlan']);
        Route::put('/planes/{id}', [GymSystemAdminController::class, 'actualizarPlan']);
        Route::put('/planes/{id}/estado', [GymSystemAdminController::class, 'cambiarEstadoPlan']);

        Route::get('/suscripciones', [GymSystemAdminController::class, 'suscripciones']);
        Route::post('/suscripciones', [GymSystemAdminController::class, 'guardarSuscripcion']);
        Route::put('/suscripciones/{id}/cancelar', [GymSystemAdminController::class, 'cancelarSuscripcion']);
        Route::get('/suscripciones/exportar', [GymSystemAdminController::class, 'exportarSuscripciones']);

        Route::get('/asistencias', [GymSystemAdminController::class, 'asistencias']);
        Route::post('/asistencias/validar', [GymSystemAdminController::class, 'validarAsistencia']);
        Route::post('/asistencias/entrada', [GymSystemAdminController::class, 'registrarAsistencia']);
        Route::post('/asistencias/salida', [GymSystemAdminController::class, 'registrarSalida']);
        Route::get('/asistencias/reporte', [GymSystemAdminController::class, 'reporteAsistencias']);
        Route::get('/asistencias/exportar', [GymSystemAdminController::class, 'exportarAsistencias']);

        Route::get('/caja/actual', [GymSystemAdminController::class, 'cajaActual']);
        Route::post('/caja/abrir', [GymSystemAdminController::class, 'abrirCaja']);
        Route::post('/caja/movimientos', [GymSystemAdminController::class, 'movimientoCaja']);
        Route::post('/caja/cerrar', [GymSystemAdminController::class, 'cerrarCaja']);
        Route::get('/caja/historial', [GymSystemAdminController::class, 'historialCaja']);

        Route::get('/gastos', [GymSystemAdminController::class, 'gastos']);
        Route::post('/gastos', [GymSystemAdminController::class, 'guardarGasto']);
        Route::put('/gastos/{id}/anular', [GymSystemAdminController::class, 'anularGasto']);

        Route::get('/categorias', [GymSystemAdminController::class, 'categorias']);
        Route::post('/categorias', [GymSystemAdminController::class, 'guardarCategoria']);
        Route::put('/categorias/{id}', [GymSystemAdminController::class, 'actualizarCategoria']);
        Route::put('/categorias/{id}/estado', [GymSystemAdminController::class, 'cambiarEstadoCategoria']);

        Route::get('/productos', [GymSystemAdminController::class, 'productos']);
        Route::get('/productos/{id}', [GymSystemAdminController::class, 'producto']);
        Route::post('/productos', [GymSystemAdminController::class, 'guardarProducto']);
        Route::put('/productos/{id}', [GymSystemAdminController::class, 'actualizarProducto']);
        Route::put('/productos/{id}/estado', [GymSystemAdminController::class, 'cambiarEstadoProducto']);
        Route::post('/productos/ajustar-stock', [GymSystemAdminController::class, 'ajustarStock']);
        Route::get('/kardex', [GymSystemAdminController::class, 'kardex']);

        Route::get('/ventas', [GymSystemAdminController::class, 'ventas']);
        Route::get('/ventas/{id}', [GymSystemAdminController::class, 'venta']);
        Route::post('/ventas', [GymSystemAdminController::class, 'registrarVenta']);
        Route::put('/ventas/{id}/anular', [GymSystemAdminController::class, 'anularVenta']);

        Route::get('/usuarios', [GymSystemAdminController::class, 'usuarios']);
        Route::post('/usuarios', [GymSystemAdminController::class, 'guardarUsuario']);
        Route::put('/usuarios/{id}', [GymSystemAdminController::class, 'actualizarUsuario']);
        Route::put('/usuarios/{id}/estado', [GymSystemAdminController::class, 'cambiarEstadoUsuario']);

        Route::get('/progreso/{socioId}', [GymSystemAdminController::class, 'progreso']);
        Route::post('/progreso/medidas', [GymSystemAdminController::class, 'guardarMedida']);
        Route::delete('/progreso/medidas/{id}', [GymSystemAdminController::class, 'eliminarMedida']);
        Route::post('/progreso/rutina', [GymSystemAdminController::class, 'guardarRutinaReferencia']);

        Route::get('/notificaciones/vencimientos', [GymSystemAdminController::class, 'vencimientosNotificacion']);
        Route::put('/notificaciones/socios/{id}/api-key', [GymSystemAdminController::class, 'guardarWhatsappKey']);
        Route::post('/notificaciones/socios/{id}/enviar', [GymSystemAdminController::class, 'enviarWhatsapp']);
        Route::post('/notificaciones/enviar-todos', [GymSystemAdminController::class, 'enviarWhatsappTodos']);

        Route::get('/reportes/ingresos', [GymSystemAdminController::class, 'reporteIngresos']);
        Route::get('/reportes/vencimientos', [GymSystemAdminController::class, 'reporteVencimientos']);

        Route::get('/configuracion', [GymSystemAdminController::class, 'configuracion']);
        Route::put('/configuracion', [GymSystemAdminController::class, 'guardarConfiguracion']);

        Route::get('/mantenimiento/backup', [GymSystemAdminController::class, 'backup']);
        Route::post('/mantenimiento/restaurar', [GymSystemAdminController::class, 'restaurar']);
        Route::post('/mantenimiento/limpiar', [GymSystemAdminController::class, 'limpiar']);
        Route::post('/mantenimiento/limpiar-cache', [GymSystemAdminController::class, 'limpiarCache']);

        Route::get('/documentos/carnet/{socioId}', [GymSystemAdminController::class, 'carnet']);
        Route::get('/documentos/comprobante/{suscripcionId}', [GymSystemAdminController::class, 'comprobante']);
        Route::get('/documentos/ticket/{ventaId}', [GymSystemAdminController::class, 'ticket']);
    });
});

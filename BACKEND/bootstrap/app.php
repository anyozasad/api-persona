<?php

use App\Http\Middleware\AuditLogMiddleware;
use App\Http\Middleware\JwtMiddleware;
use App\Http\Middleware\RolMiddleware;
use App\Http\Middleware\SyncGymSystemMirror;
use App\Console\Commands\VerificarSprintsMallqui;
use App\Console\Commands\ProvisionarAdminEntorno;
use App\Console\Commands\ImportarFotosProductos;
use App\Console\Commands\ReconciliarEsquemaRealMallqui;
use App\Console\Commands\RepararMallquiLocal;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Database\QueryException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withCommands([
        VerificarSprintsMallqui::class,
        ImportarFotosProductos::class,
        ReconciliarEsquemaRealMallqui::class,
        RepararMallquiLocal::class,
        ProvisionarAdminEntorno::class,
    ])
    ->withMiddleware(function (Middleware $middleware) {
        // Laravel suele buscar route('login') para visitantes sin token.
        // Esta API no tiene esa ruta web: usar 401 JSON en /api/* sin redirigir.
        $middleware->redirectGuestsTo(static function (Request $request) {
            return $request->is('api/*') ? null : '/login';
        });
        $middleware->appendToGroup('api', SyncGymSystemMirror::class);
        $middleware->alias([
            'rol' => RolMiddleware::class,
            'auditoria' => AuditLogMiddleware::class,
            'jwt' => JwtMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Las rutas /api/* no deben buscar una página web llamada "login".
        // Incluso sin cabecera Accept: application/json, una sesión ausente
        // se indica como HTTP 401 y nunca como fallo 500 del servidor.
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if (!$request->is('api/*')) {
                return null;
            }
            return response()->json([
                'codigo' => 'SESION_NO_AUTENTICADA',
                'mensaje' => 'Inicia sesión para consultar los datos del gimnasio.',
            ], 401)->header('Cache-Control', 'private, no-store');
        });

        // Respuestas consistentes para errores SQL que afectan a un módulo.
        // No exponer consultas, rutas locales ni contraseñas en la interfaz.
        $exceptions->render(function (QueryException $e, Request $request) {
            if (!$request->is('api/*')) {
                return null;
            }

            $sqlState = (string) ($e->errorInfo[0] ?? $e->getCode());
            $driverCode = (int) ($e->errorInfo[1] ?? 0);
            $esEsquema = in_array($sqlState, ['42S02', '42S22'], true)
                || in_array($driverCode, [1146, 1054], true);
            $esConexion = in_array($driverCode, [1044, 1045, 1049, 2002, 2003], true);

            // El frontend no debe mostrar "MySQL no pudo completar" para
            // cualquier causa. Informar un motivo seguro sin exponer SQL,
            // rutas locales, datos personales ni credenciales de XAMPP.
            $esRutina = $request->is('api/rutinas', 'api/rutinas/*',
                'api/detalle-rutinas', 'api/detalle-rutinas/*');
            $campoIncompatible = null;
            if ($esRutina && in_array($driverCode, [1364, 1048], true)
                && preg_match("/(?:Field|Column) ['`]?([a-zA-Z0-9_]+)['`]?/i", $e->getMessage(), $m)) {
                $campoIncompatible = $m[1];
            }

            $mensaje = match (true) {
                $esRutina && $esEsquema =>
                    'Faltan columnas en las tablas de rutinas. Solicita al administrador verificar y reparar MySQL desde Configuración.',
                $esRutina && in_array($driverCode, [1364, 1048], true) =>
                    'No se pudo guardar la rutina: la base antigua exige un campo incompatible'.
                    ($campoIncompatible ? ' ('.$campoIncompatible.')' : '').
                    '. El administrador debe crear un respaldo y reparar las columnas de rutinas desde Configuración.',
                $esRutina && $driverCode === 1452 =>
                    'No se pudo guardar: el socio, el entrenador o la rutina relacionada no existe en MySQL.',
                $esRutina && $driverCode === 1062 =>
                    'Ya existe un registro con ese identificador. Actualiza la lista de rutinas antes de volver a guardar.',
                $esRutina && in_array($driverCode, [1205, 1213], true) =>
                    'MySQL está ocupado. Actualiza el historial de rutinas antes de volver a guardar.',
                $esRutina =>
                    'MySQL rechazó el guardado del entrenamiento. Pide al administrador revisar la base y el registro de Laravel.',
                $esEsquema => 'Faltan tablas o columnas en MySQL. Crea un respaldo y repara el esquema desde Configuración del administrador.',
                in_array($driverCode, [1364, 1048], true) =>
                    'MySQL rechazó un campo obligatorio. Comprueba y repara la estructura del módulo antes de volver a intentarlo.',
                $driverCode === 1452 =>
                    'No se guardó la operación: uno de los registros relacionados no existe en MySQL.',
                $driverCode === 1062 =>
                    'Ya existe un registro con ese identificador. Comprueba el historial antes de repetir la operación.',
                in_array($driverCode, [1205, 1213], true) =>
                    'MySQL estaba ocupado. Comprueba los registros antes de volver a intentar.',
                in_array($driverCode, [1044, 1045, 1049, 2002, 2003], true) =>
                    'No se puede acceder a los datos en este momento. Contacta al administrador del gimnasio.',
                default => 'MySQL rechazó esta operación. Revisa la configuración del módulo y el registro de Laravel.',
            };

            report($e);

            return response()->json([
                'codigo' => $esConexion
                    ? 'DB_NO_DISPONIBLE'
                    : ($esRutina && ($esEsquema || in_array($driverCode, [1364, 1048], true))
                        ? 'RUTINAS_ESQUEMA_LEGADO'
                        : ($esEsquema ? 'ESQUEMA_MODULO_INCOMPLETO' : 'DB_OPERACION_FALLIDA')),
                'mensaje' => $mensaje,
                'mysql_codigo' => $driverCode > 0 ? $driverCode : null,
                'campo' => $campoIncompatible,
            ], ($esConexion || $esEsquema || ($esRutina && in_array($driverCode, [1364, 1048], true))) ? 503 : 500);
        });
    })->create();

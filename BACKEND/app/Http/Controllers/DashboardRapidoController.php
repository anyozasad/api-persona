<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Vista inicial de Administración.
 *
 * La consulta completa /dashboard/resumen se mantiene intacta para informes,
 * gráficos y otros módulos. Este resumen pequeño usa las mismas tablas y
 * criterios de estados que DashboardController, pero consulta solamente
 * indicadores y los cinco movimientos más cercanos.
 *
 * La ruta se registra DENTRO de auth:sanctum + rol:Administrador.
 */
class DashboardRapidoController extends Controller
{
    public function resumen(): JsonResponse
    {
        $hoy = today();
        $inicio = $hoy->copy()->startOfMonth();
        $fin = $hoy->copy()->endOfMonth();
        $finAgenda = $hoy->copy()->addDays(7);

        try {
            // Una sola ida a MySQL para los cuatro indicadores, sin repetir
            // consultas SHOW COLUMNS / information_schema ni recorrer meses.
            $fila = DB::selectOne(
                <<<'SQL'
                SELECT
                    (SELECT COUNT(*) FROM clientes c
                       WHERE c.estado IS NULL
                          OR LOWER(c.estado) IN ('activo','activa','active','si','sí','1')
                    ) AS socios_activos,
                    (SELECT COUNT(*) FROM reservas r
                       WHERE r.fecha_clase = ?
                         AND (r.estado IS NULL OR LOWER(r.estado) <> 'cancelada')
                    ) AS reservas_hoy,
                    (SELECT COUNT(*) FROM cliente_membresia cm
                       WHERE cm.fecha_fin BETWEEN ? AND ?
                         AND (cm.estado IS NULL
                              OR LOWER(cm.estado) IN ('activo','activa','active','si','sí','1'))
                    ) AS vencimientos,
                    (SELECT COALESCE(SUM(pm.monto),0) FROM pagos_membresia pm
                       WHERE pm.fecha_pago BETWEEN ? AND ?
                         AND LOWER(pm.estado_pago) IN ('completado','pagado','1')
                    ) AS ingresos_membresias,
                    (SELECT COALESCE(SUM(v.total),0) FROM ventas v
                       WHERE v.fecha_venta BETWEEN ? AND ?
                         AND (v.estado IS NULL
                              OR LOWER(v.estado) NOT IN ('anulado','cancelado'))
                    ) AS ingresos_ventas
                SQL,
                [
                    $hoy->toDateString(),
                    $hoy->toDateString(),
                    $finAgenda->toDateString(),
                    $inicio->toDateTimeString(),
                    $fin->toDateTimeString(),
                    $inicio->toDateTimeString(),
                    $fin->toDateTimeString(),
                ]
            );

            if (!$fila) {
                return response()->json(['mensaje' => 'No hay respuesta de MySQL.'], 503)
                    ->header('Cache-Control', 'private, no-store');
            }

            $actividad = $this->actividadReciente();
            $eventos = $this->eventosProximos($hoy, $finAgenda);

            return response()->json([
                'clientes' => ['activos' => (int) $fila->socios_activos],
                'reservas' => ['hoy' => (int) $fila->reservas_hoy],
                'membresias' => ['por_vencer_7_dias' => (int) $fila->vencimientos],
                'ingresos' => [
                    'total_mes' => round(
                        (float) $fila->ingresos_membresias + (float) $fila->ingresos_ventas,
                        2
                    ),
                ],
                'actividad' => $actividad,
                'eventos' => $eventos,
                'fecha_consulta' => now()->toIso8601String(),
            ])->header('Cache-Control', 'private, no-store');
        } catch (Throwable $e) {
            Log::error('El resumen rápido de Administración no pudo consultar MySQL.', [
                'error' => $e->getMessage(),
            ]);
            return response()->json([
                'mensaje' => 'No se pudieron obtener los indicadores. Consulta el estado del servidor.',
            ], 503)->header('Cache-Control', 'private, no-store');
        }
    }

    /** Solo información real; no se agregan clientes ficticios ni importes inventados. */
    private function actividadReciente(): array
    {
        $actividad = [];

        try {
            $reservas = DB::table('reservas')
                ->whereNotNull('fecha_reserva')
                ->orderByDesc('fecha_reserva')
                ->limit(5)
                ->get(['fecha_reserva', 'estado']);

            foreach ($reservas as $reserva) {
                $actividad[] = [
                    'fecha' => (string) $reserva->fecha_reserva,
                    'titulo' => strcasecmp((string) $reserva->estado, 'Cancelada') === 0
                        ? 'Reserva cancelada' : 'Reserva de clase',
                    'descripcion' => 'Movimiento registrado en reservas',
                    'tipo' => 'reserva',
                    'destino' => 'reservas',
                ];
            }
        } catch (Throwable $e) {
            Log::warning('No se pudo completar actividad de reservas en GymDash.', [
                'error' => $e->getMessage(),
            ]);
        }

        try {
            $pagos = DB::table('pagos_membresia')
                ->whereNotNull('fecha_pago')
                ->orderByDesc('fecha_pago')
                ->limit(5)
                ->get(['fecha_pago', 'estado_pago']);

            foreach ($pagos as $pago) {
                $confirmado = in_array(mb_strtolower((string) $pago->estado_pago), [
                    'pagado', 'completado', '1',
                ], true);
                $actividad[] = [
                    'fecha' => (string) $pago->fecha_pago,
                    'titulo' => $confirmado ? 'Pago confirmado' : 'Solicitud de pago',
                    'descripcion' => 'Movimiento registrado en membresías',
                    'tipo' => 'pago',
                    'destino' => 'pagos',
                ];
            }
        } catch (Throwable $e) {
            Log::warning('No se pudo completar actividad de pagos en GymDash.', [
                'error' => $e->getMessage(),
            ]);
        }

        usort($actividad, static fn (array $a, array $b): int =>
            strcmp((string) $b['fecha'], (string) $a['fecha'])
        );

        return array_slice($actividad, 0, 5);
    }

    /** Reservas próximas; si no existen, muestra horarios reales de clases. */
    private function eventosProximos(Carbon $hoy, Carbon $finAgenda): array
    {
        $eventos = [];
        try {
            $reservas = DB::table('reservas as r')
                ->join('clases as c', 'c.id_clase', '=', 'r.id_clase')
                ->whereBetween('r.fecha_clase', [
                    $hoy->toDateString(),
                    $finAgenda->toDateString(),
                ])
                ->where(function ($q) {
                    $q->whereNull('r.estado')
                        ->orWhereRaw("LOWER(r.estado) <> 'cancelada'");
                })
                ->orderBy('r.fecha_clase')
                ->limit(5)
                ->get(['r.fecha_clase', 'c.nombre', 'c.hora_inicio']);

            foreach ($reservas as $reserva) {
                $hora = substr((string) ($reserva->hora_inicio ?? ''), 0, 5);
                if (!preg_match('/^\d{2}:\d{2}$/', $hora)) {
                    continue;
                }
                $eventos[] = [
                    'fecha' => substr((string) $reserva->fecha_clase, 0, 10).'T'.$hora.':00',
                    'titulo' => (string) ($reserva->nombre ?: 'Clase reservada'),
                    'descripcion' => 'Reserva registrada',
                    'destino' => 'reservas',
                ];
            }
        } catch (Throwable $e) {
            Log::warning('No se pudieron consultar las próximas reservas.', [
                'error' => $e->getMessage(),
            ]);
        }

        if ($eventos !== []) {
            return $eventos;
        }

        try {
            $clases = DB::table('clases')
                ->whereRaw("LOWER(estado) = 'activo'")
                ->get(['nombre', 'dia_semana', 'hora_inicio']);
            $dias = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

            for ($i = 0; $i < 7; $i++) {
                $dia = $hoy->copy()->addDays($i);
                foreach ($clases as $clase) {
                    $diaClase = mb_strtolower((string) $clase->dia_semana);
                    $diaClase = strtr($diaClase, ['é' => 'e', 'á' => 'a', 'í' => 'i', 'ó' => 'o', 'ú' => 'u']);
                    if (!str_contains($diaClase, $dias[$dia->dayOfWeek])) {
                        continue;
                    }
                    $hora = substr((string) $clase->hora_inicio, 0, 5);
                    if (!preg_match('/^\d{2}:\d{2}$/', $hora)) {
                        continue;
                    }
                    $eventos[] = [
                        'fecha' => $dia->toDateString().'T'.$hora.':00',
                        'titulo' => (string) ($clase->nombre ?: 'Clase programada'),
                        'descripcion' => 'Horario registrado · '.$hora,
                        'destino' => 'clases',
                    ];
                }
            }
        } catch (Throwable $e) {
            Log::warning('No se pudo consultar el horario semanal GymDash.', [
                'error' => $e->getMessage(),
            ]);
        }

        usort($eventos, static fn (array $a, array $b): int =>
            strcmp((string) $a['fecha'], (string) $b['fecha'])
        );

        return array_slice($eventos, 0, 5);
    }
}

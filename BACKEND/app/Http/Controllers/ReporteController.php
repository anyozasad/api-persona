<?php

namespace App\Http\Controllers;

use App\Models\Asistencia;
use App\Models\ClienteMembresia;
use App\Models\PagoMembresia;
use App\Models\Venta;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReporteController extends Controller
{
    /**
     * Gráficos de Estadísticas: consultas reales sobre el gimnasio.
     * No se insertan cifras demostrativas ni se fabrican porcentajes.
     */
    public function estadisticasFigma()
    {
        $schema = DB::getSchemaBuilder();
        $hoy = now();
        $inicio = $hoy->copy()->startOfMonth();
        $fin = $hoy->copy()->endOfMonth();

        $crecimiento = collect(range(5, 0))->map(function ($retroceso) use ($schema, $hoy) {
            $mes = $hoy->copy()->subMonthsNoOverflow($retroceso);
            $total = $schema->hasTable('clientes') && $schema->hasColumn('clientes', 'fecha_registro')
                ? (int) DB::table('clientes')->whereBetween('fecha_registro', [
                    $mes->copy()->startOfMonth(), $mes->copy()->endOfMonth()
                ])->count()
                : 0;
            return [
                'mes' => ucfirst($mes->locale('es')->translatedFormat('MMM')),
                'total' => $total,
                'anio' => $mes->year,
            ];
        })->values()->all();

        $usuarios = $schema->hasTable('clientes')
            ? (int) DB::table('clientes')->count() : null;

        $sesiones = $schema->hasTable('sesiones_entrenamiento_casa')
            && $schema->hasColumn('sesiones_entrenamiento_casa', 'fecha')
            ? (int) DB::table('sesiones_entrenamiento_casa')
                ->whereBetween('fecha', [$inicio, $fin])
                ->where('estado', 'Completada')
                ->count()
            : null;

        $distribucion = [];
        $retencion = null;
        if ($schema->hasTable('cliente_membresia')
            && $schema->hasColumn('cliente_membresia', 'id_cliente')) {
            if ($schema->hasTable('membresias')
                && $schema->hasColumn('cliente_membresia', 'id_membresia')) {
                $distribucion = DB::table('cliente_membresia as cm')
                    ->join('membresias as m', 'm.id_membresia', '=', 'cm.id_membresia')
                    ->where('cm.estado', 'Activo')
                    ->whereDate('cm.fecha_fin', '>=', $hoy->toDateString())
                    ->selectRaw('m.nombre as nombre, COUNT(*) as total')
                    ->groupBy('m.id_membresia', 'm.nombre')
                    ->orderByDesc('total')
                    ->get()->map(fn ($r) => [
                        'nombre' => $r->nombre, 'total' => (int) $r->total
                    ])->values()->all();
            }

            if ($schema->hasColumn('cliente_membresia', 'fecha_fin')
                && $schema->hasColumn('cliente_membresia', 'fecha_inicio')) {
                $terminadas = DB::table('cliente_membresia')
                    ->whereBetween('fecha_fin', [
                        $hoy->copy()->subDays(30)->toDateString(), $hoy->toDateString()
                    ])->whereNotNull('id_cliente')
                    ->select('id_cliente', 'fecha_fin')->get()
                    ->groupBy('id_cliente');
                if ($terminadas->count() > 0) {
                    $renovaron = 0;
                    foreach ($terminadas as $idCliente => $membresiasVencidas) {
                        $primera = $membresiasVencidas->sortBy('fecha_fin')->first();
                        $renovo = DB::table('cliente_membresia')
                            ->where('id_cliente', $idCliente)
                            ->whereDate('fecha_inicio', '>', $primera->fecha_fin)
                            ->exists();
                        if ($renovo) $renovaron++;
                    }
                    $retencion = round(100 * $renovaron / $terminadas->count(), 1);
                }
            }
        }

        $horasContadas = collect();
        if ($schema->hasTable('asistencias')
            && $schema->hasColumn('asistencias', 'fecha_hora_entrada')) {
            $horasContadas = DB::table('asistencias')
                ->selectRaw('HOUR(fecha_hora_entrada) as hora, COUNT(*) as total')
                ->whereBetween('fecha_hora_entrada', [$inicio, $fin])
                ->groupByRaw('HOUR(fecha_hora_entrada)')
                ->pluck('total', 'hora');
        }

        $horarios = collect(range(6, 22, 2))->map(fn ($h) => [
            'hora' => sprintf('%02d:00', $h),
            'total' => (int) ($horasContadas[$h] ?? 0)
                + (int) ($horasContadas[$h + 1] ?? 0),
        ])->values()->all();

        $ejercicios = [];
        if ($schema->hasTable('detalle_rutina')
            && $schema->hasColumn('detalle_rutina', 'ejercicio')) {
            $ejercicios = DB::table('detalle_rutina')
                ->whereNotNull('ejercicio')->where('ejercicio', '<>', '')
                ->selectRaw('ejercicio as nombre, COUNT(*) as total')
                ->groupBy('ejercicio')
                ->orderByDesc('total')->limit(6)->get()
                ->map(fn ($r) => ['nombre' => $r->nombre, 'total' => (int) $r->total])
                ->values()->all();
        }

        return response()->json([
            'usuarios_total' => $usuarios,
            'entrenamientos_mes' => $sesiones,
            'retencion_pct' => $retencion,
            'crecimiento_mensual' => $crecimiento,
            'distribucion_membresias' => $distribucion,
            'actividad_horas' => $horarios,
            'ejercicios_populares' => $ejercicios,
            'periodo' => $hoy->locale('es')->translatedFormat('F Y'),
            'criterios' => [
                'entrenamientos' => 'Sesiones completadas y registradas en el portal',
                'retencion' => 'Renovaciones tras vencimientos en los últimos 30 días',
                'ejercicios' => 'Frecuencia de aparición en las rutinas asignadas',
                'actividad' => 'Entradas registradas durante el mes',
            ],
        ]);
    }

    public function clientesMembresias()
    {
        return response()->json(DB::table('vista_clientes_membresias')->get());
    }

    public function stock()
    {
        return response()->json(DB::table('vista_stock')->get());
    }

    public function ventas()
    {
        return response()->json(DB::table('vista_ventas')->get());
    }

    public function ingresos(Request $request)
    {
        $datos = $request->validate([
            'desde' => 'nullable|date',
            'hasta' => 'nullable|date|after_or_equal:desde',
        ]);

        $desde = isset($datos['desde']) ? Carbon::parse($datos['desde'])->startOfDay() : now()->startOfMonth();
        $hasta = isset($datos['hasta']) ? Carbon::parse($datos['hasta'])->endOfDay() : now()->endOfMonth();

        $pagosMembresia = PagoMembresia::query()
            ->where('estado_pago', 'Completado')
            ->whereBetween('fecha_pago', [$desde, $hasta])
            ->sum('monto');

        $ventas = Venta::query()
            ->whereBetween('fecha_venta', [$desde, $hasta])
            ->where(fn ($q) => $q->whereNull('estado')->orWhere('estado', '!=', 'Anulado'))
            ->sum('total');

        $anio = (int) $hasta->year;
        $membresiasPorMes = PagoMembresia::query()
            ->selectRaw('MONTH(fecha_pago) as mes, SUM(monto) as total')
            ->where('estado_pago', 'Completado')
            ->whereYear('fecha_pago', $anio)
            ->groupByRaw('MONTH(fecha_pago)')
            ->pluck('total', 'mes');

        $ventasPorMes = Venta::query()
            ->selectRaw('MONTH(fecha_venta) as mes, SUM(total) as total')
            ->whereYear('fecha_venta', $anio)
            ->where(fn ($q) => $q->whereNull('estado')->orWhere('estado', '!=', 'Anulado'))
            ->groupByRaw('MONTH(fecha_venta)')
            ->pluck('total', 'mes');

        $porMes = collect(range(1, 12))->map(function ($mes) use ($membresiasPorMes, $ventasPorMes) {
            $membresias = (float) ($membresiasPorMes[$mes] ?? 0);
            $ventas = (float) ($ventasPorMes[$mes] ?? 0);

            return [
                'mes' => $mes,
                'membresias' => round($membresias, 2),
                'ventas_productos' => round($ventas, 2),
                'total' => round($membresias + $ventas, 2),
            ];
        })->values();

        $totalAnual = (float) $porMes->sum('total');
        $membresiasAnual = (float) $porMes->sum('membresias');
        $ventasAnual = (float) $porMes->sum('ventas_productos');

        return response()->json([
            'desde' => $desde->toDateString(),
            'hasta' => $hasta->toDateString(),
            'anio' => $anio,
            'membresias' => round((float) $pagosMembresia, 2),
            'ventas_productos' => round((float) $ventas, 2),
            'total_ingresos' => round((float) $pagosMembresia + (float) $ventas, 2),
            'membresias_anual' => round($membresiasAnual, 2),
            'ventas_productos_anual' => round($ventasAnual, 2),
            'total_anual' => round($totalAnual, 2),
            'por_mes' => $porMes,
        ]);
    }

    public function vencimientos(Request $request)
    {
        $datos = $request->validate(['dias' => 'nullable|integer|min:1|max:90']);
        $dias = (int) ($datos['dias'] ?? 7);

        return response()->json(
            ClienteMembresia::with(['cliente', 'membresia'])
                ->where('estado', 'Activo')
                ->whereBetween('fecha_fin', [today()->toDateString(), today()->copy()->addDays($dias)->toDateString()])
                ->orderBy('fecha_fin')
                ->get()
        );
    }

    public function asistencias(Request $request)
    {
        $datos = $request->validate([
            'desde' => 'nullable|date',
            'hasta' => 'nullable|date|after_or_equal:desde',
        ]);

        $desde = $datos['desde'] ?? now()->startOfMonth()->toDateString();
        $hasta = $datos['hasta'] ?? now()->endOfMonth()->toDateString();

        $porDia = Asistencia::query()
            ->selectRaw('DATE(fecha_hora_entrada) as fecha, COUNT(*) as total')
            ->whereRaw('DATE(fecha_hora_entrada) BETWEEN ? AND ?', [$desde, $hasta])
            ->groupByRaw('DATE(fecha_hora_entrada)')
            ->orderBy('fecha')
            ->get();

        return response()->json([
            'desde' => $desde,
            'hasta' => $hasta,
            'total' => $porDia->sum('total'),
            'por_dia' => $porDia,
        ]);
    }
}

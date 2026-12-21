<?php

namespace App\Http\Controllers;

use App\Models\Asistencia;
use App\Models\Cliente;
use App\Models\OpinionCliente;
use App\Models\Clase;
use App\Models\ClaseFavorita;
use App\Models\ClienteMembresia;
use App\Models\ConfiguracionSistema;
use App\Models\NotificacionCliente;
use App\Models\MetaCliente;
use App\Models\MedicionCliente;
use App\Models\PagoMembresia;
use App\Models\PlanEntrenamientoCasa;
use App\Models\Reserva;
use App\Models\Rutina;
use App\Models\SesionEntrenamientoCasa;
use App\Models\SolicitudSoporte;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class ExperienciaClienteController extends Controller
{
    /** Solamente el historial del socio autenticado: las cuentas nuevas empiezan sin medidas. */
    public function mediciones(Request $request)
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('mediciones_cliente')) {
            return $this->medicionesAnterior($request);
        }
        $cliente = $this->clienteDelUsuario($request);
        $medidas = MedicionCliente::where('id_cliente', $cliente->id_cliente)
            ->orderByDesc('fecha')->orderByDesc('id_medicion')->get()
            ->map(fn ($m) => [
                'id' => $m->id_medicion,
                'fecha' => $m->fecha,
                'peso' => $m->peso,
                'grasa' => $m->grasa,
                'cintura' => $m->cintura,
                'brazo' => $m->brazo,
            ])->values();
        return response()->json(['medidas' => $medidas]);
    }

    public function registrarMedicion(Request $request)
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('mediciones_cliente')) {
            return $this->registrarMedicionAnterior($request);
        }
        $cliente = $this->clienteDelUsuario($request);
        $datos = $request->validate([
            'fecha' => 'required|date|before_or_equal:today',
            'peso' => 'nullable|numeric|between:0.01,999.99',
            'grasa' => 'nullable|numeric|between:0,100',
            'cintura' => 'nullable|numeric|between:0.01,999.99',
            'brazo' => 'nullable|numeric|between:0.01,999.99',
        ]);
        $valores = [];
        $tieneMedida = false;
        foreach (['peso', 'grasa', 'cintura', 'brazo'] as $campo) {
            $valor = $datos[$campo] ?? null;
            $valores[$campo] = $valor === '' ? null : $valor;
            if ($valores[$campo] !== null) $tieneMedida = true;
        }
        if (!$tieneMedida) {
            throw ValidationException::withMessages([
                'peso' => ['Registra al menos una medida real antes de guardar.'],
            ]);
        }
        $medicion = MedicionCliente::create([
            'id_cliente' => $cliente->id_cliente,
            'fecha' => $datos['fecha'],
            ...$valores,
        ]);
        return response()->json([
            'mensaje' => 'Medición guardada correctamente en tu cuenta.',
            'medida' => $medicion,
        ], 201);
    }

    public function progreso(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $inicioSemana = now()->startOfWeek(Carbon::MONDAY);
        $finSemana = now()->endOfWeek(Carbon::SUNDAY);

        $rutinaActiva = Rutina::where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->where(function ($q) {
                $q->whereNull('fecha_fin')->orWhereDate('fecha_fin', '>=', today());
            })
            ->orderByDesc('fecha_inicio')
            ->first();

        $meta = MetaCliente::firstOrCreate(
            ['id_cliente' => $cliente->id_cliente],
            ['sesiones_semanales' => 3, 'recordatorios' => true]
        );

        $metaSemanal = max(1, min(4, (int) $meta->sesiones_semanales));

        $sesionesSemana = SesionEntrenamientoCasa::with('rutina')
            ->where('id_cliente', $cliente->id_cliente)
            ->whereBetween('fecha', [$inicioSemana, $finSemana])
            ->where('estado', 'Completada')
            ->orderBy('fecha')
            ->get();

        $asistenciasSemana = Asistencia::where('id_cliente', $cliente->id_cliente)
            ->whereBetween('fecha_hora_entrada', [$inicioSemana, $finSemana])
            ->orderBy('fecha_hora_entrada')
            ->get();

        $sesionesMes = SesionEntrenamientoCasa::where('id_cliente', $cliente->id_cliente)
            ->whereMonth('fecha', now()->month)
            ->whereYear('fecha', now()->year)
            ->where('estado', 'Completada')
            ->count();

        $segundosMes = (int) SesionEntrenamientoCasa::where('id_cliente', $cliente->id_cliente)
            ->whereMonth('fecha', now()->month)
            ->whereYear('fecha', now()->year)
            ->where('estado', 'Completada')
            ->sum('duracion_segundos');

        $asistenciasMes = Asistencia::where('id_cliente', $cliente->id_cliente)
            ->whereMonth('fecha_hora_entrada', now()->month)
            ->whereYear('fecha_hora_entrada', now()->year)
            ->count();

        $dias = collect(range(0, 6))->map(function ($i) use ($inicioSemana, $sesionesSemana, $asistenciasSemana) {
            $dia = $inicioSemana->copy()->addDays($i);
            $casa = $sesionesSemana->contains(fn ($s) => optional($s->fecha)->toDateString() === $dia->toDateString());
            $gym = $asistenciasSemana->contains(fn ($a) => optional($a->fecha_hora_entrada)->toDateString() === $dia->toDateString());

            return [
                'fecha' => $dia->toDateString(),
                'dia' => ucfirst($dia->locale('es')->translatedFormat('D')),
                'casa' => $casa,
                'gimnasio' => $gym,
                'activo' => $casa || $gym,
            ];
        })->values();

        $actividades = collect();

        foreach ($sesionesSemana as $sesion) {
            $actividades->push([
                'tipo' => 'Entrenamiento en el gimnasio',
                'titulo' => $sesion->rutina?->nombre_rutina ?? 'Rutina de gimnasio',
                'fecha' => optional($sesion->fecha)->toDateTimeString(),
                'detalle' => round(((int) $sesion->duracion_segundos) / 60).' min · '.$sesion->ejercicios_completados.' ejercicios',
            ]);
        }

        foreach ($asistenciasSemana as $asistencia) {
            $actividades->push([
                'tipo' => 'Asistencia',
                'titulo' => 'Visita al gimnasio',
                'fecha' => optional($asistencia->fecha_hora_entrada)->toDateTimeString(),
                'detalle' => $asistencia->fecha_hora_salida ? 'Entrada y salida registradas' : 'Entrada registrada',
            ]);
        }

        $completadasSemana = $sesionesSemana->count();
        $cumplimiento = min(100, (int) round(($completadasSemana / $metaSemanal) * 100));

        return response()->json([
            'semana' => [
                'meta_sesiones' => $metaSemanal,
                'sesiones_casa' => $completadasSemana,
                'sesiones_gym' => $completadasSemana,
                'rutina_activa' => $rutinaActiva?->nombre_rutina,
                'asistencias_gimnasio' => $asistenciasSemana->count(),
                'cumplimiento' => $cumplimiento,
                'dias' => $dias,
            ],
            'mes' => [
                'sesiones_casa' => $sesionesMes,
                'sesiones_gym' => $sesionesMes,
                'minutos_entrenados' => (int) round($segundosMes / 60),
                'asistencias_gimnasio' => $asistenciasMes,
            ],
            'ultimas_actividades' => $actividades
                ->sortByDesc('fecha')
                ->take(8)
                ->values(),
        ]);
    }


    /**
     * Mediciones físicas del cliente autenticado. Nunca se acepta un id_cliente
     * del navegador: todas las consultas están limitadas a su propia cuenta.
     */
    private function medicionesAnterior(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        if (!$this->tablaMedicionesDisponible()) {
            return response()->json(['mensaje' => 'El registro de mediciones aún no está disponible.'], 503);
        }

        $medidas = \Illuminate\Support\Facades\DB::table('progreso_medidas')
            ->where('id_cliente', $cliente->id_cliente)
            ->orderByDesc('fecha')->orderByDesc('id')
            ->limit(120)
            ->get(['id', 'peso', 'grasa', 'cintura', 'brazo', 'fecha']);

        return response()->json(['medidas' => $medidas]);
    }

    private function registrarMedicionAnterior(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $datos = $request->validate([
            'peso' => 'nullable|numeric|min:0.01|max:999.99',
            'grasa' => 'nullable|numeric|min:0|max:100',
            'cintura' => 'nullable|numeric|min:0.01|max:999.99',
            'brazo' => 'nullable|numeric|min:0.01|max:999.99',
            'fecha' => 'nullable|date|before_or_equal:today',
        ]);

        if (count(array_filter(
            ['peso', 'grasa', 'cintura', 'brazo'],
            static fn (string $campo): bool => array_key_exists($campo, $datos) && $datos[$campo] !== null
        )) === 0) {
            return response()->json([
                'mensaje' => 'Registra por lo menos una medida.',
                'errors' => ['peso' => ['Registra por lo menos una medida.']],
            ], 422);
        }

        if (!$this->tablaMedicionesDisponible()) {
            return response()->json(['mensaje' => 'El registro de mediciones aún no está disponible.'], 503);
        }

        $registro = [
            'id_cliente' => $cliente->id_cliente,
            'peso' => $datos['peso'] ?? null,
            'grasa' => $datos['grasa'] ?? null,
            'cintura' => $datos['cintura'] ?? null,
            'brazo' => $datos['brazo'] ?? null,
            'fecha' => $datos['fecha'] ?? today()->toDateString(),
        ];
        if (\Illuminate\Support\Facades\Schema::hasColumn('progreso_medidas', 'created_at')) {
            $registro['created_at'] = now();
        }

        $id = \Illuminate\Support\Facades\DB::table('progreso_medidas')->insertGetId($registro);
        return response()->json(['mensaje' => 'Medición registrada.', 'id_medida' => $id], 201);
    }

    private function tablaMedicionesDisponible(): bool
    {
        $schema = \Illuminate\Support\Facades\Schema::getFacadeRoot();
        if (!$schema->hasTable('progreso_medidas')) return false;
        foreach (['id', 'id_cliente', 'peso', 'grasa', 'cintura', 'brazo', 'fecha'] as $campo) {
            if (!$schema->hasColumn('progreso_medidas', $campo)) return false;
        }
        return true;
    }

    public function meta(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $meta = MetaCliente::firstOrCreate(
            ['id_cliente' => $cliente->id_cliente],
            ['sesiones_semanales' => 3, 'recordatorios' => true]
        );

        return response()->json($meta);
    }

    public function guardarMeta(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $datos = $request->validate([
            'sesiones_semanales' => 'required|integer|min:1|max:4',
            'recordatorios' => 'required|boolean',
        ]);

        $meta = MetaCliente::updateOrCreate(
            ['id_cliente' => $cliente->id_cliente],
            $datos
        );

        return response()->json([
            'mensaje' => 'Meta semanal actualizada.',
            'meta' => $meta,
        ]);
    }

    public function calendario(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $desde = today();
        $hasta = today()->copy()->addDays(30);

        $eventos = collect();

        $reservas = Reserva::with(['clase.entrenador'])
            ->where('id_cliente', $cliente->id_cliente)
            ->whereBetween('fecha_clase', [$desde, $hasta])
            ->whereIn('estado', ['Reservada', 'Asistio'])
            ->orderBy('fecha_clase')
            ->get();

        foreach ($reservas as $reserva) {
            $eventos->push([
                'tipo' => 'clase',
                'fecha' => optional($reserva->fecha_clase)->toDateString(),
                'titulo' => $reserva->clase?->nombre ?? 'Clase reservada',
                'detalle' => trim(($reserva->clase?->hora_inicio ?? '').' · '.($reserva->estado ?? 'Reservada'), ' ·'),
            ]);
        }

        $membresia = ClienteMembresia::with('membresia')
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_fin', '>=', today())
            ->orderByDesc('fecha_fin')
            ->first();

        if ($membresia && $membresia->fecha_fin <= $hasta) {
            $eventos->push([
                'tipo' => 'membresia',
                'fecha' => optional($membresia->fecha_fin)->toDateString(),
                'titulo' => 'Vencimiento de membresía',
                'detalle' => $membresia->membresia?->nombre ?? 'Plan activo',
            ]);
        }

        // Meta semanal usada tanto para la agenda automática de rutina
        // como para las recomendaciones de clases.
        $meta = MetaCliente::firstOrCreate(
            ['id_cliente' => $cliente->id_cliente],
            ['sesiones_semanales' => 3, 'recordatorios' => true]
        );
        $metaSemanal = max(1, min(4, (int) $meta->sesiones_semanales));

        // El sistema detecta la rutina activa y genera automáticamente las fechas
        // de entrenamiento de los próximos 30 días. No requiere que el administrador
        // programe cada fecha manualmente.
        $rutina = Rutina::with(['entrenador', 'detalles'])
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->orderByDesc('fecha_inicio')
            ->first();

        if ($rutina) {
            $inicioRutina = $rutina->fecha_inicio
                ? Carbon::parse($rutina->fecha_inicio)->startOfDay()
                : today();
            $finRutina = $rutina->fecha_fin
                ? Carbon::parse($rutina->fecha_fin)->startOfDay()
                : $hasta->copy();

            $inicioAgendaRutina = $inicioRutina->gt($desde) ? $inicioRutina->copy() : $desde->copy();
            $finAgendaRutina = $finRutina->lt($hasta) ? $finRutina->copy() : $hasta->copy();

            $entrenador = trim(
                ($rutina->entrenador?->nombres ?? '').' '.($rutina->entrenador?->apellidos ?? '')
            );

            $planGuardado = PlanEntrenamientoCasa::query()
                ->where('id_cliente', $cliente->id_cliente)
                ->where('activo', true)
                ->first();

            $diasIso = [
                'Lunes' => 1, 'Martes' => 2, 'Miércoles' => 3, 'Jueves' => 4,
                'Viernes' => 5, 'Sábado' => 6, 'Domingo' => 7,
            ];

            $diasPlan = collect((array) ($planGuardado?->dias ?? []))
                ->filter(fn ($dia) => isset($diasIso[$dia]))
                ->values();

            if ($diasPlan->isEmpty()) {
                $diasAutomaticos = match ($metaSemanal) {
                    1 => ['Miércoles'],
                    2 => ['Martes', 'Viernes'],
                    4 => ['Lunes', 'Martes', 'Jueves', 'Sábado'],
                    default => ['Lunes', 'Miércoles', 'Viernes'],
                };
                $diasPlan = collect($diasAutomaticos);
            }

            $diasIsoSeleccionados = $diasPlan
                ->map(fn ($dia) => $diasIso[$dia] ?? null)
                ->filter()
                ->values()
                ->all();

            $sesionesCompletadas = SesionEntrenamientoCasa::query()
                ->where('id_cliente', $cliente->id_cliente)
                ->where('id_rutina', $rutina->id_rutina)
                ->whereBetween('fecha', [$inicioAgendaRutina, $finAgendaRutina])
                ->where('estado', 'Completada')
                ->pluck('fecha')
                ->map(fn ($fecha) => Carbon::parse($fecha)->toDateString())
                ->all();

            $numeroSesion = 0;
            if ($inicioAgendaRutina->lte($finAgendaRutina)) {
                for ($fecha = $inicioAgendaRutina->copy(); $fecha->lte($finAgendaRutina); $fecha->addDay()) {
                    if (!in_array($fecha->dayOfWeekIso, $diasIsoSeleccionados, true)) continue;
                    if (in_array($fecha->toDateString(), $sesionesCompletadas, true)) continue;

                    $numeroSesion++;
                    $cantidadEjercicios = $rutina->detalles?->count() ?? 0;
                    $partes = [];
                    if ($cantidadEjercicios > 0) {
                        $partes[] = $cantidadEjercicios.' ejercicio'.($cantidadEjercicios === 1 ? '' : 's');
                    }
                    if ($rutina->objetivo) $partes[] = $rutina->objetivo;
                    if ($entrenador) $partes[] = $entrenador;

                    $eventos->push([
                        'tipo' => 'casa',
                        'fecha' => $fecha->toDateString(),
                        'titulo' => $rutina->nombre_rutina ?? 'Rutina asignada',
                        'detalle' => implode(' · ', $partes) ?: 'Entrenamiento programado automáticamente.',
                        'automatico' => true,
                        'id_rutina' => (int) $rutina->id_rutina,
                        'sesion' => $numeroSesion,
                        'motivo' => $planGuardado
                            ? 'Fecha tomada de tu plan semanal guardado.'
                            : 'Fecha calculada automáticamente según tu rutina activa y meta semanal.',
                    ]);
                }
            }

            if ($finRutina->between($desde, $hasta) && !$finRutina->isSameDay($inicioAgendaRutina)) {
                $eventos->push([
                    'tipo' => 'membresia',
                    'fecha' => $finRutina->toDateString(),
                    'titulo' => 'Fin de rutina: '.($rutina->nombre_rutina ?? 'Rutina asignada'),
                    'detalle' => 'Revisa tu progreso y consulta la siguiente asignación.',
                ]);
            }
        }

        // Sugerencias de clases: no reservan nada automáticamente.
        // Se calculan con la meta semanal del cliente, sus clases favoritas,
        // cupos disponibles y las reservas que ya tiene.

        $favoritas = ClaseFavorita::query()
            ->where('id_cliente', $cliente->id_cliente)
            ->pluck('id_clase')
            ->map(fn ($id) => (int) $id)
            ->all();

        $clasesActivas = Clase::with('entrenador')
            ->where('estado', 'Activo')
            ->orderBy('hora_inicio')
            ->get();

        $diasIso = [
            'Lunes' => 1, 'Martes' => 2, 'Miércoles' => 3, 'Jueves' => 4,
            'Viernes' => 5, 'Sábado' => 6, 'Domingo' => 7,
        ];

        $reservasProgramadas = Reserva::query()
            ->where('id_cliente', $cliente->id_cliente)
            ->whereBetween('fecha_clase', [$desde, $hasta])
            ->whereIn('estado', ['Reservada', 'Asistio'])
            ->get(['id_clase', 'fecha_clase']);

        $candidatas = collect();

        foreach ($clasesActivas as $clase) {
            $diaIso = $diasIso[$clase->dia_semana] ?? null;
            if (!$diaIso) continue;

            for ($i = 0; $i <= 20; $i++) {
                $fecha = today()->copy()->addDays($i);
                if ($fecha->dayOfWeekIso !== $diaIso || $fecha->gt($hasta)) continue;

                $inicio = Carbon::parse($fecha->toDateString().' '.$clase->hora_inicio);
                if ($inicio->isPast()) continue;

                $yaReservada = $reservasProgramadas->contains(function ($r) use ($clase, $fecha) {
                    return (int) $r->id_clase === (int) $clase->id_clase
                        && optional($r->fecha_clase)->toDateString() === $fecha->toDateString();
                });
                if ($yaReservada) continue;

                $ocupados = Reserva::query()
                    ->where('id_clase', $clase->id_clase)
                    ->whereDate('fecha_clase', $fecha)
                    ->whereIn('estado', ['Reservada', 'Asistio'])
                    ->count();

                if ($ocupados >= (int) $clase->cupo_maximo) continue;

                $esFavorita = in_array((int) $clase->id_clase, $favoritas, true);
                $entrenadorNombre = trim(
                    ($clase->entrenador?->nombres ?? '').' '.($clase->entrenador?->apellidos ?? '')
                );

                $candidatas->push([
                    'tipo' => 'recomendada',
                    'fecha' => $fecha->toDateString(),
                    'titulo' => $clase->nombre,
                    'detalle' => substr((string) $clase->hora_inicio, 0, 5)
                        .' - '.substr((string) $clase->hora_fin, 0, 5)
                        .($entrenadorNombre ? ' · '.$entrenadorNombre : ''),
                    'id_clase' => (int) $clase->id_clase,
                    'hora_inicio' => substr((string) $clase->hora_inicio, 0, 5),
                    'hora_fin' => substr((string) $clase->hora_fin, 0, 5),
                    'entrenador' => $entrenadorNombre,
                    'favorita' => $esFavorita,
                    'cupos_disponibles' => max(0, (int) $clase->cupo_maximo - $ocupados),
                    'motivo' => $esFavorita
                        ? 'Está entre tus clases favoritas y tiene cupo disponible.'
                        : 'Horario disponible para distribuir tus sesiones de la semana.',
                ]);
            }
        }

        // Sugiere únicamente lo necesario para acercarse a la meta semanal,
        // con máximo una recomendación por día y sin exceder 4 sesiones por semana.
        $recomendaciones = collect();
        $inicioSemana = today()->copy()->startOfWeek(Carbon::MONDAY);

        for ($semana = 0; $semana < 3; $semana++) {
            $semanaInicio = $inicioSemana->copy()->addWeeks($semana);
            $semanaFin = $semanaInicio->copy()->endOfWeek(Carbon::SUNDAY);

            $reservasSemana = $reservasProgramadas->filter(function ($r) use ($semanaInicio, $semanaFin) {
                $f = optional($r->fecha_clase);
                return $f && $f->between($semanaInicio, $semanaFin);
            })->count();

            $faltan = max(0, $metaSemanal - $reservasSemana);
            if ($faltan === 0) continue;

            $semanaCandidatas = $candidatas
                ->filter(function ($e) use ($semanaInicio, $semanaFin) {
                    $f = Carbon::parse($e['fecha']);
                    return $f->between($semanaInicio, $semanaFin);
                })
                ->sortBy(function ($e) {
                    // Favoritas primero y luego fecha/hora.
                    return ($e['favorita'] ? '0' : '1').'|'.$e['fecha'].'|'.$e['hora_inicio'];
                });

            $diasUsados = [];
            foreach ($semanaCandidatas as $e) {
                if ($faltan <= 0) break;
                if (in_array($e['fecha'], $diasUsados, true)) continue;

                $recomendaciones->push($e);
                $diasUsados[] = $e['fecha'];
                $faltan--;
            }
        }

        foreach ($recomendaciones->take(8) as $recomendada) {
            $eventos->push($recomendada);
        }

        return response()->json(
            $eventos
                ->sortBy(fn ($e) => ($e['fecha'] ?? '').'|'.($e['hora_inicio'] ?? '00:00'))
                ->values()
        );
    }

    public function notificaciones(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $persistentes = NotificacionCliente::where('id_cliente', $cliente->id_cliente)
            ->orderByDesc('fecha')
            ->limit(30)
            ->get()
            ->map(fn ($n) => [
                'id_notificacion' => $n->id_notificacion,
                'titulo' => $n->titulo,
                'mensaje' => $n->mensaje,
                'tipo' => $n->tipo,
                'leida' => (bool) $n->leida,
                'fecha' => optional($n->fecha)->toDateTimeString(),
                'origen' => 'admin',
            ]);

        $automaticas = collect();

        $membresia = ClienteMembresia::with('membresia')
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_fin', '>=', today())
            ->orderByDesc('fecha_fin')
            ->first();

        if ($membresia && $membresia->fecha_fin) {
            $dias = today()->diffInDays($membresia->fecha_fin, false);
            if ($dias >= 0 && $dias <= 7) {
                $automaticas->push([
                    'id_notificacion' => null,
                    'titulo' => 'Membresía próxima a vencer',
                    'mensaje' => $dias === 0
                        ? 'Tu membresía vence hoy.'
                        : 'Tu membresía vence en '.$dias.' día'.($dias === 1 ? '' : 's').'.',
                    'tipo' => 'Membresia',
                    'leida' => false,
                    'fecha' => now()->toDateTimeString(),
                    'origen' => 'sistema',
                ]);
            }
        }

        $reservaProxima = Reserva::with('clase')
            ->where('id_cliente', $cliente->id_cliente)
            ->whereIn('estado', ['Reservada', 'Confirmada'])
            ->whereBetween('fecha_clase', [today(), today()->copy()->addDays(2)])
            ->orderBy('fecha_clase')
            ->first();

        if ($reservaProxima) {
            $automaticas->push([
                'id_notificacion' => null,
                'titulo' => 'Tienes una clase próxima',
                'mensaje' => ($reservaProxima->clase?->nombre ?? 'Tu clase').' está programada para '.$reservaProxima->fecha_clase->format('d/m/Y').'.',
                'tipo' => 'Clase',
                'leida' => false,
                'fecha' => now()->toDateTimeString(),
                'origen' => 'sistema',
            ]);
        }

        $rutinaActiva = Rutina::where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->where(function ($q) {
                $q->whereNull('fecha_fin')->orWhereDate('fecha_fin', '>=', today());
            })
            ->orderByDesc('fecha_inicio')
            ->first();

        $entrenoHoy = SesionEntrenamientoCasa::where('id_cliente', $cliente->id_cliente)
            ->whereDate('fecha', today())
            ->where('estado', 'Completada')
            ->exists();

        if ($rutinaActiva && !$entrenoHoy) {
            $automaticas->push([
                'id_notificacion' => null,
                'titulo' => 'Tu rutina está lista',
                'mensaje' => 'Tienes activa la rutina "'.$rutinaActiva->nombre_rutina.'". Ábrela desde Entrenar cuando realices tu sesión en Mallqui Gym.',
                'tipo' => 'Entrenamiento',
                'leida' => false,
                'fecha' => now()->toDateTimeString(),
                'origen' => 'sistema',
            ]);
        }

        return response()->json([
            'no_leidas' => $persistentes->where('leida', false)->count() + $automaticas->count(),
            'items' => $automaticas->concat($persistentes)->values(),
        ]);
    }

    public function leerNotificacion(Request $request, string $id)
    {
        $cliente = $this->clienteDelUsuario($request);
        $notificacion = NotificacionCliente::where('id_cliente', $cliente->id_cliente)
            ->findOrFail($id);

        $notificacion->update(['leida' => true]);

        return response()->json([
            'mensaje' => 'Notificación marcada como leída.',
            'notificacion' => $notificacion->fresh(),
        ]);
    }

    public function leerTodas(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        NotificacionCliente::where('id_cliente', $cliente->id_cliente)
            ->where('leida', false)
            ->update(['leida' => true]);

        return response()->json(['mensaje' => 'Notificaciones actualizadas.']);
    }

    public function entrenador(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $rutina = Rutina::with(['entrenador', 'detalles'])
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->orderByDesc('fecha_inicio')
            ->first();

        return response()->json([
            'entrenador' => $rutina?->entrenador,
            'rutina' => $rutina,
        ]);
    }

    public function historial(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $pagos = PagoMembresia::with('clienteMembresia.membresia')
            ->whereHas('clienteMembresia', fn ($q) => $q->where('id_cliente', $cliente->id_cliente))
            ->orderByDesc('fecha_pago')
            ->limit(20)
            ->get();

        $entrenamientos = SesionEntrenamientoCasa::with(['rutina', 'detalles.detalleRutina'])
            ->where('id_cliente', $cliente->id_cliente)
            ->orderByDesc('fecha')
            ->limit(20)
            ->get();

        return response()->json([
            'entrenamientos_gym' => $entrenamientos,
            'entrenamientos_casa' => $entrenamientos,
            'asistencias' => Asistencia::where('id_cliente', $cliente->id_cliente)
                ->orderByDesc('fecha_hora_entrada')->limit(20)->get(),
            'reservas' => Reserva::with('clase')->where('id_cliente', $cliente->id_cliente)
                ->orderByDesc('fecha_clase')->limit(20)->get(),
            'pagos' => $pagos,
        ]);
    }

    public function credencial(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $membresia = ClienteMembresia::with('membresia')
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->whereDate('fecha_fin', '>=', today())
            ->orderByDesc('fecha_fin')
            ->first();

        $codigoSocio = 'MG-'.str_pad((string) $cliente->id_cliente, 6, '0', STR_PAD_LEFT);
        $asistenciaActual = Asistencia::where('id_cliente', $cliente->id_cliente)
            ->whereNull('fecha_hora_salida')
            ->orderByDesc('fecha_hora_entrada')
            ->first();
        $config = ConfiguracionSistema::first();

        return response()->json([
            'codigo_socio' => $codigoSocio,
            'codigo_barras' => $codigoSocio,
            'acceso_habilitado' => (bool) $membresia,
            'estado_acceso' => $asistenciaActual ? 'Dentro del gimnasio' : ($membresia ? 'Listo para ingresar' : 'Membresía no vigente'),
            'asistencia_actual' => $asistenciaActual,
            'gimnasio' => [
                'nombre' => $config?->nombre_gimnasio ?: 'Mallqui Gym',
                'ruc' => $config?->ruc,
                'direccion' => $config?->direccion,
            ],
            'cliente' => [
                'nombres' => $cliente->nombres,
                'apellidos' => $cliente->apellidos,
                'dni' => $cliente->dni,
                'fecha_registro' => $cliente->fecha_registro,
                'estado' => $cliente->estado,
            ],
            'membresia' => $membresia,
            'dias_restantes' => $membresia?->fecha_fin ? max(0, today()->diffInDays($membresia->fecha_fin, false)) : 0,
        ]);
    }

    public function clasesFavoritas(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $ids = ClaseFavorita::where('id_cliente', $cliente->id_cliente)->pluck('id_clase')->all();

        return response()->json(
            Clase::with('entrenador')
                ->where('estado', 'Activo')
                ->orderBy('dia_semana')
                ->orderBy('hora_inicio')
                ->get()
                ->map(function ($clase) use ($ids) {
                    $data = $clase->toArray();
                    $data['favorita'] = in_array($clase->id_clase, $ids, true);
                    return $data;
                })
                ->values()
        );
    }

    public function agregarClaseFavorita(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $datos = $request->validate([
            'id_clase' => 'required|integer|exists:clases,id_clase',
        ]);

        $favorito = ClaseFavorita::firstOrCreate([
            'id_cliente' => $cliente->id_cliente,
            'id_clase' => $datos['id_clase'],
        ]);

        return response()->json([
            'mensaje' => 'Clase agregada a favoritos.',
            'favorito' => $favorito,
        ], 201);
    }

    public function quitarClaseFavorita(Request $request, string $idClase)
    {
        $cliente = $this->clienteDelUsuario($request);

        ClaseFavorita::where('id_cliente', $cliente->id_cliente)
            ->where('id_clase', $idClase)
            ->delete();

        return response()->json(['mensaje' => 'Clase quitada de favoritos.']);
    }

    public function opiniones(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        return response()->json(
            OpinionCliente::where('id_cliente', $cliente->id_cliente)
                ->orderByDesc('fecha')
                ->limit(20)
                ->get()
        );
    }

    public function guardarOpinion(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $datos = $request->validate([
            'categoria' => 'required|string|in:Servicio,Instalaciones,Clases,Aplicacion',
            'calificacion' => 'required|integer|min:1|max:5',
            'comentario' => 'required|string|min:5|max:1000',
        ]);

        $opinion = OpinionCliente::create([
            'id_cliente' => $cliente->id_cliente,
            'categoria' => $datos['categoria'],
            'calificacion' => $datos['calificacion'],
            'comentario' => $datos['comentario'],
            'estado' => 'Enviada',
            'fecha' => now(),
        ]);

        return response()->json([
            'mensaje' => 'Gracias. Tu opinión fue registrada.',
            'opinion' => $opinion,
        ], 201);
    }

    public function soporte(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        return response()->json(
            SolicitudSoporte::where('id_cliente', $cliente->id_cliente)
                ->orderByDesc('fecha')
                ->get()
        );
    }

    public function crearSoporte(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $datos = $request->validate([
            'asunto' => 'required|string|max:150',
            'mensaje' => 'required|string|min:5|max:2000',
        ]);

        $esRutina = str_contains(mb_strtolower((string) $datos['asunto']), 'rutina');

        if ($esRutina) {
            $pendiente = SolicitudSoporte::where('id_cliente', $cliente->id_cliente)
                ->where('estado', 'Pendiente')
                ->whereRaw('LOWER(asunto) LIKE ?', ['%rutina%'])
                ->orderByDesc('fecha')
                ->first();

            if ($pendiente) {
                return response()->json([
                    'mensaje' => 'Ya tienes una solicitud de rutina pendiente. Puedes revisar su estado en Seguimiento.',
                    'solicitud' => $pendiente,
                    'duplicada' => true,
                ]);
            }
        }

        $solicitud = SolicitudSoporte::create([
            'id_cliente' => $cliente->id_cliente,
            'asunto' => $datos['asunto'],
            'mensaje' => $datos['mensaje'],
            'estado' => 'Pendiente',
            'fecha' => now(),
        ]);

        return response()->json([
            'mensaje' => 'Tu consulta fue enviada al gimnasio.',
            'solicitud' => $solicitud,
            'duplicada' => false,
        ], 201);
    }

    private function clienteDelUsuario(Request $request): Cliente
    {
        $usuario = $request->user();

        $cliente = $usuario?->id_cliente
            ? Cliente::find($usuario->id_cliente)
            : null;

        if (!$cliente && $usuario?->dni) {
            $cliente = Cliente::where('dni', trim((string) $usuario->dni))->first();
        }

        if (!$cliente) {
            throw new NotFoundHttpException('No se encontró el cliente asociado a tu cuenta.');
        }

        if (mb_strtolower((string) $cliente->estado) !== 'activo') {
            abort(403, 'El cliente se encuentra inactivo.');
        }

        return $cliente;
    }
}

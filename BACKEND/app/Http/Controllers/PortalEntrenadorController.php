<?php

namespace App\Http\Controllers;

use App\Models\Clase;
use App\Models\DetalleSesionEntrenamiento;
use App\Models\SesionEntrenamientoCasa;
use App\Support\AvanceRutinas;
use Illuminate\Support\Facades\DB;
use App\Models\Cliente;
use App\Models\Entrenador;
use App\Models\Reserva;
use App\Models\Rutina;
use App\Models\SolicitudSoporte;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class PortalEntrenadorController extends Controller
{
    public function resumen(Request $request)
    {
        $entrenador = $this->entrenadorDelUsuario($request);

        $clientes = Cliente::query()
            ->whereHas('rutinas', fn ($q) => $q->where('id_entrenador', $entrenador->id_entrenador))
            ->distinct('clientes.id_cliente')
            ->count('clientes.id_cliente');

        return response()->json([
            'entrenador' => $entrenador,
            'clientes' => $clientes,
            'rutinas_activas' => Rutina::where('id_entrenador', $entrenador->id_entrenador)->where('estado', 'Activo')->count(),
            'clases_activas' => Clase::where('id_entrenador', $entrenador->id_entrenador)->where('estado', 'Activo')->count(),
            'reservas_hoy' => Reserva::whereDate('fecha_clase', today())
                ->whereHas('clase', fn ($q) => $q->where('id_entrenador', $entrenador->id_entrenador))
                ->whereIn('estado', ['Reservada', 'Confirmada', 'Asistio'])
                ->count(),
        ]);
    }

    public function clientes(Request $request)
    {
        $entrenador = $this->entrenadorDelUsuario($request);

        // Lista mínima de clientes activos para poder asignar la PRIMERA rutina.
        // No se exponen correo, teléfono, dirección, pagos ni otra información sensible.
        $clientes = Cliente::query()
            ->select(['id_cliente', 'dni', 'nombres', 'apellidos', 'estado'])
            ->where('estado', 'Activo')
            ->with(['rutinas' => function ($q) use ($entrenador) {
                $q->select([
                    'id_rutina', 'id_cliente', 'id_entrenador',
                    'nombre_rutina', 'objetivo', 'fecha_inicio', 'fecha_fin', 'estado',
                ])->where('id_entrenador', $entrenador->id_entrenador)
                  ->orderByDesc('fecha_inicio');
            }])
            ->orderBy('nombres')
            ->orderBy('apellidos')
            ->get();

        // El socio envía la solicitud desde Entrenar. Mostrarla directamente
        // al entrenador para que 'Preparar rutina' tenga un destinatario real,
        // sin exponer datos de pagos, dirección u otros tickets de soporte.
        // La BD local puede estar todavía en un esquema anterior a la
        // migración de solicitudes. No tumbar la lista de socios por una
        // tabla opcional: el estado del esquema se comprueba por separado.
        $solicitudes = Schema::hasTable('solicitudes_soporte')
            ? SolicitudSoporte::query()
                ->select(['id_soporte', 'id_cliente', 'asunto', 'mensaje', 'estado', 'fecha'])
                ->whereIn('id_cliente', $clientes->pluck('id_cliente'))
                ->where('estado', 'Pendiente')
                ->whereRaw('LOWER(asunto) LIKE ?', ['%rutina%'])
                ->orderByDesc('fecha')
                ->get()
                ->groupBy('id_cliente')
            : collect();

        foreach ($clientes as $cliente) {
            $cliente->setAttribute(
                'solicitud_rutina',
                $solicitudes->get($cliente->id_cliente)?->first()
            );
        }

        return response()->json($clientes);
    }

    public function rutinas(Request $request)
    {
        $entrenador = $this->entrenadorDelUsuario($request);

        $rutinas = Rutina::with(['cliente:id_cliente,dni,nombres,apellidos,estado', 'detalles'])
            ->where('id_entrenador', $entrenador->id_entrenador)
            ->orderByDesc('fecha_inicio')
            ->get();
        return response()->json(AvanceRutinas::adjuntar($rutinas));
    }

    /**
     * El entrenador confirma la realización de UN ejercicio ya asignado.
     * No crea ni modifica ejercicios del plan, no altera otras rutinas,
     * y no marca nada como completado hasta guardar en MySQL.
     */
    public function confirmarEjercicio(Request $request, string $idRutina, string $idDetalle)
    {
        $entrenador = $this->entrenadorDelUsuario($request);
        $request->validate(['completado' => 'required|accepted']);

        $rutina = Rutina::with('detalles')
            ->where('id_rutina', $idRutina)
            ->where('id_entrenador', $entrenador->id_entrenador)
            ->firstOrFail();

        abort_unless($rutina->estado === 'Activo', 422,
            'El entrenador solo puede confirmar ejercicios de una rutina publicada.');

        $ejercicio = $rutina->detalles->firstWhere('id_detalle_rutina', (int) $idDetalle);
        abort_unless($ejercicio, 404, 'Este ejercicio no pertenece a tu rutina.');

        DB::transaction(function () use ($rutina, $ejercicio) {
            $sesion = SesionEntrenamientoCasa::query()
                ->where('id_cliente', $rutina->id_cliente)
                ->where('id_rutina', $rutina->id_rutina)
                ->whereIn('estado', ['EnCurso', 'Pausada'])
                ->orderByDesc('fecha')
                ->lockForUpdate()
                ->first();

            if (!$sesion) {
                $sesion = SesionEntrenamientoCasa::create([
                    'id_cliente' => $rutina->id_cliente,
                    'id_rutina' => $rutina->id_rutina,
                    'zona' => 'rutina',
                    'fecha' => now(),
                    'duracion_segundos' => 0,
                    'ejercicios_total' => $rutina->detalles->count(),
                    'ejercicios_completados' => 0,
                    'estado' => 'EnCurso',
                ]);
            }

            // Registrar los ejercicios nuevos si el entrenador los recibe tras iniciar sesión.
            foreach ($rutina->detalles as $item) {
                DetalleSesionEntrenamiento::firstOrCreate(
                    [
                        'id_sesion_casa' => $sesion->id_sesion_casa,
                        'id_detalle_rutina' => $item->id_detalle_rutina,
                    ],
                    [
                        'series_realizadas' => 0,
                        'repeticiones_realizadas' => 0,
                        'peso_utilizado' => null,
                        'completado' => false,
                    ]
                );
            }

            $registro = DetalleSesionEntrenamiento::where('id_sesion_casa', $sesion->id_sesion_casa)
                ->where('id_detalle_rutina', $ejercicio->id_detalle_rutina)
                ->firstOrFail();
            $registro->completado = true;
            $registro->series_realizadas = max((int) $registro->series_realizadas, (int) $ejercicio->series);
            $registro->repeticiones_realizadas = max((int) $registro->repeticiones_realizadas, (int) $ejercicio->repeticiones);
            $registro->save();

            $hechos = DB::table('detalle_sesion_entrenamiento as detalle')
                ->join('sesiones_entrenamiento_casa as sesion', 'sesion.id_sesion_casa', '=', 'detalle.id_sesion_casa')
                ->where('sesion.id_rutina', $rutina->id_rutina)
                ->where('sesion.id_cliente', $rutina->id_cliente)
                ->where('sesion.estado', '<>', 'Cancelada')
                ->where('detalle.completado', true)
                ->distinct()
                ->pluck('detalle.id_detalle_rutina')
                ->map(fn ($id) => (int) $id)
                ->all();

            $idsRutina = $rutina->detalles->pluck('id_detalle_rutina')->map(fn ($id) => (int) $id)->all();
            $total = count($idsRutina);
            $completados = count(array_intersect($idsRutina, $hechos));

            $sesion->update([
                'ejercicios_total' => $total,
                'ejercicios_completados' => $completados,
                // Completar la sesión NO finaliza ni despublica la rutina.
                'estado' => $total > 0 && $completados === $total ? 'Completada' : 'EnCurso',
            ]);
        });

        $actualizada = AvanceRutinas::adjuntar(
            Rutina::with('detalles')->where('id_rutina', $rutina->id_rutina)->get()
        )->first();

        return response()->json([
            'mensaje' => 'Ejercicio confirmado por el entrenador y guardado para el socio.',
            'id_rutina' => (int) $rutina->id_rutina,
            'ejercicios_completados_ids' => $actualizada->ejercicios_completados_ids,
            'ejercicios_completados' => $actualizada->ejercicios_completados,
        ]);
    }

    public function clases(Request $request)
    {
        $entrenador = $this->entrenadorDelUsuario($request);

        return response()->json(
            Clase::withCount(['reservas as reservas_activas' => function ($q) {
                $q->whereIn('estado', ['Reservada', 'Confirmada'])->whereDate('fecha_clase', '>=', today());
            }])
                ->where('id_entrenador', $entrenador->id_entrenador)
                ->orderBy('dia_semana')
                ->orderBy('hora_inicio')
                ->get()
        );
    }

    /**
     * Registrar un horario semanal exclusivamente para el entrenador autenticado.
     * No permite elegir el id_entrenador de otro usuario.
     */
    public function crearClase(Request $request)
    {
        $entrenador = $this->entrenadorDelUsuario($request);

        $datos = $request->validate([
            'nombre' => 'required|string|max:100',
            'descripcion' => 'nullable|string|max:500',
            'dia_semana' => ['required', \Illuminate\Validation\Rule::in([
                'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes',
                'Sábado', 'Domingo',
            ])],
            'hora_inicio' => 'required|date_format:H:i',
            'hora_fin' => 'required|date_format:H:i|after:hora_inicio',
            'cupo_maximo' => 'required|integer|min:1|max:200',
        ]);

        $cruza = Clase::query()
            ->where('id_entrenador', $entrenador->id_entrenador)
            ->where('dia_semana', $datos['dia_semana'])
            ->where('estado', 'Activo')
            ->where('hora_inicio', '<', $datos['hora_fin'])
            ->where('hora_fin', '>', $datos['hora_inicio'])
            ->exists();

        if ($cruza) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'hora_inicio' => ['Ya tienes un horario activo que coincide con esas horas.'],
            ]);
        }

        $datos['id_entrenador'] = $entrenador->id_entrenador;
        $datos['estado'] = 'Activo';

        $clase = Clase::create($datos);
        return response()->json($clase->fresh(), 201);
    }

    public function reservas(Request $request)
    {
        $entrenador = $this->entrenadorDelUsuario($request);

        return response()->json(
            Reserva::with([
                'cliente:id_cliente,dni,nombres,apellidos,estado',
                'clase',
            ])
                ->whereHas('clase', fn ($q) => $q->where('id_entrenador', $entrenador->id_entrenador))
                ->orderByDesc('fecha_clase')
                ->orderByDesc('fecha_reserva')
                ->get()
        );
    }

    private function entrenadorDelUsuario(Request $request): Entrenador
    {
        $usuario = $request->user();

        $entrenador = $usuario?->id_entrenador
            ? Entrenador::find($usuario->id_entrenador)
            : null;

        // Compatibilidad con cuentas antiguas creadas antes de la relación directa.
        if (!$entrenador && $usuario?->dni) {
            $entrenador = Entrenador::where('dni', trim((string) $usuario->dni))->first();
        }

        if (!$entrenador) {
            throw new NotFoundHttpException('No existe un entrenador asociado a esta cuenta.');
        }

        if (mb_strtolower((string) $entrenador->estado) !== 'activo') {
            throw new NotFoundHttpException('El entrenador se encuentra inactivo.');
        }

        return $entrenador;
    }
}

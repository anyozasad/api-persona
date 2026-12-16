<?php

namespace App\Http\Controllers;

use App\Models\Entrenador;
use App\Support\AvanceRutinas;
use App\Models\Rutina;
use App\Models\SolicitudSoporte;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class RutinaController extends Controller
{
    public function index(Request $request)
    {
        $query = Rutina::with(['cliente', 'entrenador', 'detalles'])->orderByDesc('fecha_inicio');
        if ($idEntrenador = $this->idEntrenadorActual($request)) $query->where('id_entrenador', $idEntrenador);
        if ($request->filled('id_cliente')) $query->where('id_cliente', $request->integer('id_cliente'));
        if ($request->filled('id_entrenador') && !$idEntrenador) $query->where('id_entrenador', $request->integer('id_entrenador'));
        if ($request->filled('estado')) $query->where('estado', $request->input('estado'));
        return response()->json(AvanceRutinas::adjuntar($query->get()));
    }

    public function store(Request $request)
    {
        $datos = $request->validate([
            'id_cliente' => 'required|integer|exists:clientes,id_cliente',
            'id_entrenador' => 'nullable|integer|exists:entrenadores,id_entrenador',
            'nombre_rutina' => 'required|string|max:150',
            'objetivo' => 'nullable|string|max:150',
            'descripcion' => 'nullable|string|max:1000',
            'duracion_min' => 'nullable|integer|min:1|max:600',
            'ejercicios_previstos' => 'nullable|integer|min:1|max:30',
            'categoria' => ['nullable', Rule::in(['Cardio', 'Fuerza', 'Flexibilidad', 'Funcional', 'Mixto'])],
            'dificultad' => ['nullable', Rule::in(['Principiante', 'Intermedio', 'Avanzado'])],
            'video_url' => 'nullable|url:http,https|max:2048',
            'fecha_inicio' => 'required|date',
            'fecha_fin' => 'nullable|date|after_or_equal:fecha_inicio',
            'estado' => ['nullable', Rule::in(['Activo', 'Finalizado', 'Inactivo'])],
            'detalles' => 'sometimes|array|min:1|max:30',
            'detalles.*.ejercicio' => 'required_with:detalles|string|max:150',
            'detalles.*.series' => 'required_with:detalles|integer|min:1|max:20',
            'detalles.*.repeticiones' => 'required_with:detalles|integer|min:1|max:200',
            'detalles.*.peso_recomendado' => 'nullable|numeric|min:0',
            'detalles.*.descanso_segundos' => 'nullable|integer|min:0|max:3600',
            'detalles.*.observaciones' => 'nullable|string|max:500',
        ]);

        $idEntrenador = $this->idEntrenadorActual($request);
        if ($idEntrenador) $datos['id_entrenador'] = $idEntrenador;
        if (empty($datos['id_entrenador'])) {
            throw ValidationException::withMessages(['id_entrenador' => ['Selecciona un entrenador.']]);
        }
        $datos['estado'] = $datos['estado'] ?? 'Activo';
        if ($idEntrenador && $datos['estado'] === 'Activo' && empty($datos['detalles'])) {
            throw ValidationException::withMessages([
                'detalles' => ['Agrega al menos un ejercicio antes de activar la rutina del socio.'],
            ]);
        }
        if ($datos['estado'] === 'Activo') {
            $this->validarEntrenadorActivo((int) $datos['id_entrenador']);
        }

        $rutina = DB::transaction(function () use ($datos) {
            $detalles = $datos['detalles'] ?? [];
            unset($datos['detalles']);

            if ($datos['estado'] === 'Activo') {
                Rutina::where('id_cliente', $datos['id_cliente'])
                    ->where('estado', 'Activo')
                    ->update(['estado' => 'Finalizado']);
            }

            $rutina = Rutina::create($datos);

            foreach ($detalles as $detalle) {
                $rutina->detalles()->create($detalle);
            }

            if ($datos['estado'] === 'Activo') {
                $this->responderSolicitudesRutina((int) $rutina->id_cliente);
            }

            return $rutina;
        });

        return response()->json($rutina->load(['cliente', 'entrenador', 'detalles']), 201);
    }

    public function show(Request $request, string $id)
    {
        return response()->json($this->rutinaAutorizada($request, $id)->load(['cliente', 'entrenador', 'detalles']));
    }

    public function update(Request $request, string $id)
    {
        $rutina = $this->rutinaAutorizada($request, $id);
        $idEntrenadorActual = $this->idEntrenadorActual($request);
        if ($idEntrenadorActual && $rutina->estado === 'Finalizado') {
            throw ValidationException::withMessages([
                'estado' => ['La rutina finalizada pertenece al historial y no se puede modificar.'],
            ]);
        }
        $datos = $request->validate([
            'id_cliente' => 'sometimes|integer|exists:clientes,id_cliente',
            'id_entrenador' => 'sometimes|integer|exists:entrenadores,id_entrenador',
            'nombre_rutina' => 'sometimes|string|max:150',
            'objetivo' => 'sometimes|nullable|string|max:150',
            'descripcion' => 'sometimes|nullable|string|max:1000',
            'duracion_min' => 'sometimes|nullable|integer|min:1|max:600',
            'ejercicios_previstos' => 'sometimes|nullable|integer|min:1|max:30',
            'categoria' => ['sometimes', 'nullable', Rule::in(['Cardio', 'Fuerza', 'Flexibilidad', 'Funcional', 'Mixto'])],
            'dificultad' => ['sometimes', 'nullable', Rule::in(['Principiante', 'Intermedio', 'Avanzado'])],
            'video_url' => 'sometimes|nullable|url:http,https|max:2048',
            'fecha_inicio' => 'sometimes|date',
            'fecha_fin' => 'sometimes|nullable|date',
            'estado' => ['sometimes', Rule::in(['Activo', 'Finalizado', 'Inactivo'])],
            'detalles' => 'sometimes|array|min:1|max:30',
            'detalles.*.ejercicio' => 'required_with:detalles|string|max:150',
            'detalles.*.series' => 'required_with:detalles|integer|min:1|max:20',
            'detalles.*.repeticiones' => 'required_with:detalles|integer|min:1|max:200',
            'detalles.*.peso_recomendado' => 'nullable|numeric|min:0',
            'detalles.*.descanso_segundos' => 'nullable|integer|min:0|max:3600',
            'detalles.*.observaciones' => 'nullable|string|max:500',
        ]);

        if ($idEntrenadorActual && isset($datos['id_cliente'])
            && (int) $datos['id_cliente'] !== (int) $rutina->id_cliente) {
            throw ValidationException::withMessages([
                'id_cliente' => ['No puedes cambiar el socio de una rutina existente. Prepara una nueva rutina para el otro socio.'],
            ]);
        }
        if ($idEntrenador = $this->idEntrenadorActual($request)) $datos['id_entrenador'] = $idEntrenador;
        $entrenadorFinal = (int) ($datos['id_entrenador'] ?? $rutina->id_entrenador);
        $estadoFinal = (string) ($datos['estado'] ?? $rutina->estado);
        if ($estadoFinal === 'Activo') {
            $this->validarEntrenadorActivo($entrenadorFinal);
            if ($idEntrenadorActual && $rutina->estado !== 'Activo'
                && !isset($datos['detalles']) && !$rutina->detalles()->exists()) {
                throw ValidationException::withMessages([
                    'detalles' => ['La rutina necesita al menos un ejercicio para activarse.'],
                ]);
            }
        }

        $fechaInicio = $datos['fecha_inicio'] ?? optional($rutina->fecha_inicio)->toDateString();
        $fechaFin = array_key_exists('fecha_fin', $datos) ? $datos['fecha_fin'] : optional($rutina->fecha_fin)->toDateString();
        if ($fechaFin && $fechaInicio && $fechaFin < $fechaInicio) {
            return response()->json(['mensaje' => 'La fecha de fin no puede ser anterior a la fecha de inicio.'], 422);
        }

        DB::transaction(function () use ($rutina, $datos) {
            $detalles = array_key_exists('detalles', $datos) ? $datos['detalles'] : null;
            unset($datos['detalles']);

            $clienteFinal = (int) ($datos['id_cliente'] ?? $rutina->id_cliente);
            $estadoFinal = (string) ($datos['estado'] ?? $rutina->estado);

            if ($estadoFinal === 'Activo') {
                Rutina::where('id_cliente', $clienteFinal)
                    ->where('id_rutina', '!=', $rutina->id_rutina)
                    ->where('estado', 'Activo')
                    ->update(['estado' => 'Finalizado']);
            }

            $eraBorrador = $rutina->estado === 'Inactivo';
            $rutina->update($datos);

            if ($estadoFinal === 'Activo' && $eraBorrador) {
                $this->responderSolicitudesRutina((int) $clienteFinal);
            }

            if (is_array($detalles)) {
                $rutina->detalles()->delete();
                foreach ($detalles as $detalle) {
                    $rutina->detalles()->create($detalle);
                }
            }
        });

        return response()->json($rutina->fresh(['cliente', 'entrenador', 'detalles']));
    }

    public function destroy(Request $request, string $id)
    {
        $rutina = $this->rutinaAutorizada($request, $id);
        $rutina->update(['estado' => 'Inactivo']);
        return response()->json(['mensaje' => 'Rutina desactivada; se conserva su historial.', 'rutina' => $rutina->fresh()]);
    }

    private function rutinaAutorizada(Request $request, string $id): Rutina
    {
        $query = Rutina::where('id_rutina', $id);
        if ($idEntrenador = $this->idEntrenadorActual($request)) $query->where('id_entrenador', $idEntrenador);
        return $query->firstOrFail();
    }

    private function responderSolicitudesRutina(int $idCliente): void
    {
        // Compatibilidad con instalaciones XAMPP aún sin esta migración.
        // Activar una rutina nunca debe fallar por una tabla secundaria.
        if (!Schema::hasTable('solicitudes_soporte')) return;

        // La solicitud la creó el socio desde su pantalla Entrenar.
        // Responderla solo al publicarse una rutina, nunca al guardar un borrador.
        SolicitudSoporte::query()
            ->where('id_cliente', $idCliente)
            ->where('estado', 'Pendiente')
            ->whereRaw('LOWER(asunto) LIKE ?', ['%rutina%'])
            ->update([
                'estado' => 'Respondido',
                'respuesta' => 'Tu entrenador publicó una rutina para ti. Puedes revisar los ejercicios en Mis rutinas.',
                'fecha_respuesta' => now(),
            ]);
    }

    private function validarEntrenadorActivo(int $idEntrenador): void
    {
        $activo = Entrenador::query()
            ->where('id_entrenador', $idEntrenador)
            ->whereRaw('LOWER(estado) = ?', ['activo'])
            ->exists();

        if (!$activo) {
            throw ValidationException::withMessages([
                'id_entrenador' => ['Selecciona un entrenador activo.'],
            ]);
        }
    }

    private function idEntrenadorActual(Request $request): ?int
    {
        if (mb_strtolower((string) $request->user()?->rol) !== 'entrenador') return null;
        $usuario = $request->user();
        $entrenador = $usuario?->id_entrenador ? Entrenador::find($usuario->id_entrenador) : null;
        if (!$entrenador && $usuario?->dni) {
            $entrenador = Entrenador::where('dni', $usuario->dni)->first();
        }
        abort_unless($entrenador && mb_strtolower((string) $entrenador->estado) === 'activo', 403, 'La cuenta no está vinculada a un entrenador activo.');
        return (int) $entrenador->id_entrenador;
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\DetalleRutina;
use App\Models\Entrenador;
use App\Models\Reserva;
use App\Models\Rutina;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Avances verificados por el entrenador y mensajes privados socio/entrenador.
 * No reutiliza Atención al socio: ese módulo sigue siendo de administración.
 * Cada consulta y escritura valida la relación actual y el rol autenticado.
 */
class VinculoEntrenamientoController extends Controller
{
    private function tablasDisponibles(): void
    {
        if (!Schema::hasTable('avances_entrenamiento') || !Schema::hasTable('mensajes_entrenamiento')) {
            abort(503, 'La función de seguimiento y mensajes aún no está habilitada en la base de datos.');
        }
    }

    private function clienteActual(Request $request): Cliente
    {
        $usuario = $request->user();
        $cliente = $usuario?->id_cliente ? Cliente::find($usuario->id_cliente) : null;
        if (!$cliente && $usuario?->dni) {
            $cliente = Cliente::where('dni', trim((string) $usuario->dni))->first();
        }
        if (!$cliente) throw new NotFoundHttpException('No hay un socio asociado a esta cuenta.');
        if (mb_strtolower((string) $cliente->estado) !== 'activo') abort(403, 'Socio inactivo.');
        return $cliente;
    }

    private function entrenadorActual(Request $request): Entrenador
    {
        $usuario = $request->user();
        $entrenador = $usuario?->id_entrenador ? Entrenador::find($usuario->id_entrenador) : null;
        if (!$entrenador && $usuario?->dni) {
            $entrenador = Entrenador::where('dni', trim((string) $usuario->dni))->first();
        }
        if (!$entrenador) throw new NotFoundHttpException('No hay un entrenador asociado a esta cuenta.');
        if (mb_strtolower((string) $entrenador->estado) !== 'activo') abort(403, 'Entrenador inactivo.');
        return $entrenador;
    }

    private function vinculados(int $clienteId, int $entrenadorId): bool
    {
        // Los borradores permiten preparar la comunicación; finalizados
        // no habilitan nuevas conversaciones con ex-entrenadores.
        if (Rutina::where('id_cliente', $clienteId)
            ->where('id_entrenador', $entrenadorId)
            ->whereIn('estado', ['Activo', 'Inactivo'])->exists()) {
            return true;
        }

        // También puede existir relación por una clase reservada.
        return Reserva::where('id_cliente', $clienteId)
            ->whereDate('fecha_clase', '>=', today()->subDays(30))
            ->whereIn('estado', ['Reservada', 'Confirmada', 'Asistio'])
            ->whereHas('clase', fn ($q) => $q->where('id_entrenador', $entrenadorId))
            ->exists();
    }

    private function autorizarVinculo(int $clienteId, int $entrenadorId): void
    {
        if (!Entrenador::where('id_entrenador', $entrenadorId)->where('estado', 'Activo')->exists()) {
            abort(403, 'El entrenador seleccionado no está activo.');
        }
        if (!$this->vinculados($clienteId, $entrenadorId)) {
            abort(403, 'No hay una rutina o reserva que vincule a este socio con el entrenador.');
        }
    }

    private function avances(int $clienteId, ?int $entrenadorId = null): array
    {
        $query = DB::table('avances_entrenamiento as a')
            ->leftJoin('detalle_rutina as d', 'd.id_detalle_rutina', '=', 'a.id_detalle_rutina')
            ->select('a.*', 'd.ejercicio')
            ->where('a.id_cliente', $clienteId);
        if ($entrenadorId !== null) $query->where('a.id_entrenador', $entrenadorId);
        return $query->orderByDesc('a.fecha')->orderByDesc('a.id_avance')->limit(100)->get()->all();
    }

    private function mensajes(int $clienteId, int $entrenadorId): array
    {
        return DB::table('mensajes_entrenamiento')
            ->where('id_cliente', $clienteId)
            ->where('id_entrenador', $entrenadorId)
            ->orderByDesc('id_mensaje')
            ->limit(100)
            ->get()
            ->reverse()
            ->values()
            ->all();
    }

    private function nuevoMensaje(int $clienteId, int $entrenadorId, string $remitente, string $mensaje)
    {
        $texto = trim($mensaje);
        if ($texto === '') {
            throw ValidationException::withMessages(['mensaje' => 'Escribe un mensaje antes de enviarlo.']);
        }

        $id = DB::table('mensajes_entrenamiento')->insertGetId([
            'id_cliente' => $clienteId,
            'id_entrenador' => $entrenadorId,
            'remitente_rol' => $remitente,
            'mensaje' => $texto,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(DB::table('mensajes_entrenamiento')->where('id_mensaje', $id)->first(), 201);
    }

    /** Contactos válidos para el socio: solo entrenadores con rutina o reserva. */
    public function contactosSocio(Request $request)
    {
        $this->tablasDisponibles();
        $cliente = $this->clienteActual($request);
        $idCliente = (int) $cliente->id_cliente;
        $rutinas = Rutina::where('id_cliente', $idCliente)->whereIn('estado', ['Activo', 'Inactivo'])
            ->pluck('id_entrenador');
        $reservas = Reserva::with('clase')->where('id_cliente', $idCliente)
            ->whereDate('fecha_clase', '>=', today()->subDays(30))
            ->whereIn('estado', ['Reservada', 'Confirmada', 'Asistio'])->get()
            ->map(fn ($reserva) => $reserva->clase?->id_entrenador);
        $ids = $rutinas->concat($reservas)->filter()->unique()->values()->all();

        return response()->json([
            'contactos' => Entrenador::query()
                ->select(['id_entrenador', 'nombres', 'apellidos', 'especialidad'])
                ->whereIn('id_entrenador', $ids)->where('estado', 'Activo')
                ->orderBy('nombres')->get(),
            'avances' => $this->avances($idCliente),
        ]);
    }

    public function avancesSocio(Request $request)
    {
        $this->tablasDisponibles();
        return response()->json($this->avances((int) $this->clienteActual($request)->id_cliente));
    }

    public function avancesEntrenador(Request $request, string $idCliente)
    {
        $this->tablasDisponibles();
        $entrenador = $this->entrenadorActual($request);
        $this->autorizarVinculo((int) $idCliente, (int) $entrenador->id_entrenador);
        return response()->json($this->avances((int) $idCliente, (int) $entrenador->id_entrenador));
    }

    /** Guarda una observación del entrenador sobre un ejercicio de una rutina activa. */
    public function guardarAvance(Request $request)
    {
        $this->tablasDisponibles();
        $entrenador = $this->entrenadorActual($request);
        $datos = $request->validate([
            'id_cliente' => 'required|integer|exists:clientes,id_cliente',
            'id_rutina' => 'required|integer|exists:rutinas,id_rutina',
            'id_detalle_rutina' => 'required|integer|exists:detalle_rutina,id_detalle_rutina',
            'fecha' => 'required|date_format:Y-m-d',
            'estado' => 'required|in:En progreso,Completado',
            'series_realizadas' => 'required|integer|min:0|max:20',
            'repeticiones_realizadas' => 'required|integer|min:0|max:200',
            'peso_real' => 'nullable|numeric|min:0|max:1000',
            'observaciones' => 'nullable|string|max:500',
        ]);
        if ($datos['estado'] === 'Completado'
            && ((int) $datos['series_realizadas'] < 1 || (int) $datos['repeticiones_realizadas'] < 1)) {
            throw ValidationException::withMessages([
                'series_realizadas' => 'Para marcar un ejercicio completado, indica al menos una serie y una repetición.',
            ]);
        }
        $idEntrenador = (int) $entrenador->id_entrenador;

        $rutina = Rutina::where('id_rutina', $datos['id_rutina'])
            ->where('id_cliente', $datos['id_cliente'])
            ->where('id_entrenador', $idEntrenador)
            ->where('estado', 'Activo')
            ->first();
        if (!$rutina) abort(403, 'Solo puedes registrar avances de tus rutinas activas.');

        $detalle = DetalleRutina::where('id_detalle_rutina', $datos['id_detalle_rutina'])
            ->where('id_rutina', $rutina->id_rutina)->first();
        if (!$detalle) abort(403, 'El ejercicio no corresponde a la rutina seleccionada.');

        $clave = ['id_detalle_rutina' => (int) $detalle->id_detalle_rutina, 'fecha' => $datos['fecha']];
        $valores = [
            'id_cliente' => (int) $rutina->id_cliente,
            'id_entrenador' => $idEntrenador,
            'id_rutina' => (int) $rutina->id_rutina,
            'estado' => $datos['estado'],
            'series_realizadas' => (int) $datos['series_realizadas'],
            'repeticiones_realizadas' => (int) $datos['repeticiones_realizadas'],
            'peso_real' => $datos['peso_real'] ?? null,
            'observaciones' => trim((string) ($datos['observaciones'] ?? '')),
            'updated_at' => now(),
        ];
        $anterior = DB::table('avances_entrenamiento')->where($clave)->first();
        if ($anterior) {
            DB::table('avances_entrenamiento')->where($clave)->update($valores);
            $id = $anterior->id_avance;
        } else {
            $id = DB::table('avances_entrenamiento')->insertGetId(
                array_merge($clave, $valores, ['created_at' => now()])
            );
        }
        return response()->json(
            DB::table('avances_entrenamiento')->where('id_avance', $id)->first(),
            $anterior ? 200 : 201
        );
    }

    public function mensajesSocio(Request $request)
    {
        $this->tablasDisponibles();
        $cliente = $this->clienteActual($request);
        $idEntrenador = (int) $request->validate([
            'id_entrenador' => 'required|integer|exists:entrenadores,id_entrenador',
        ])['id_entrenador'];
        $this->autorizarVinculo((int) $cliente->id_cliente, $idEntrenador);
        return response()->json($this->mensajes((int) $cliente->id_cliente, $idEntrenador));
    }

    public function enviarMensajeSocio(Request $request)
    {
        $this->tablasDisponibles();
        $cliente = $this->clienteActual($request);
        $datos = $request->validate([
            'id_entrenador' => 'required|integer|exists:entrenadores,id_entrenador',
            'mensaje' => 'required|string|max:1000',
        ]);
        $this->autorizarVinculo((int) $cliente->id_cliente, (int) $datos['id_entrenador']);
        return $this->nuevoMensaje((int) $cliente->id_cliente, (int) $datos['id_entrenador'],
            'Cliente', $datos['mensaje']);
    }

    public function mensajesEntrenador(Request $request, string $idCliente)
    {
        $this->tablasDisponibles();
        $entrenador = $this->entrenadorActual($request);
        $this->autorizarVinculo((int) $idCliente, (int) $entrenador->id_entrenador);
        return response()->json($this->mensajes((int) $idCliente, (int) $entrenador->id_entrenador));
    }

    public function enviarMensajeEntrenador(Request $request)
    {
        $this->tablasDisponibles();
        $entrenador = $this->entrenadorActual($request);
        $datos = $request->validate([
            'id_cliente' => 'required|integer|exists:clientes,id_cliente',
            'mensaje' => 'required|string|max:1000',
        ]);
        $this->autorizarVinculo((int) $datos['id_cliente'], (int) $entrenador->id_entrenador);
        return $this->nuevoMensaje((int) $datos['id_cliente'], (int) $entrenador->id_entrenador,
            'Entrenador', $datos['mensaje']);
    }
}

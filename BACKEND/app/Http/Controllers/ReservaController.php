<?php

namespace App\Http\Controllers;

use App\Models\Clase;
use App\Models\Cliente;
use App\Models\ClienteMembresia;
use App\Models\Entrenador;
use App\Models\Reserva;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class ReservaController extends Controller
{
    public function index(Request $request)
    {
        if (!Schema::hasTable('reservas')) {
            // No fingir "0 reservas" cuando la instalación MySQL
            // no contiene la tabla requerida por el dashboard.
            return response()->json([
                'codigo' => 'TABLA_MODULO_AUSENTE',
                'mensaje' => 'No se pueden consultar las reservas porque falta la tabla reservas en MySQL. Revisa las migraciones sin borrar los datos.',
                'faltantes' => ['tabla:reservas'],
            ], 503);
        }

        $query = Reserva::with(['cliente', 'clase.entrenador']);

        if (Schema::hasColumn('reservas', 'fecha_clase')) {
            $query->orderByDesc('fecha_clase');
        }
        if (Schema::hasColumn('reservas', 'fecha_reserva')) {
            $query->orderByDesc('fecha_reserva');
        } elseif (Schema::hasColumn('reservas', 'id_reserva')) {
            $query->orderByDesc('id_reserva');
        }

        if (mb_strtolower((string) $request->user()?->rol) === 'entrenador') {
            $entrenador = $this->entrenadorDelUsuario($request);
            $query->whereHas('clase', fn ($q) => $q->where('id_entrenador', $entrenador->id_entrenador));
        }

        if ($request->filled('fecha') && Schema::hasColumn('reservas', 'fecha_clase')) {
            $query->whereDate('fecha_clase', $request->input('fecha'));
        }

        if ($request->filled('id_clase') && Schema::hasColumn('reservas', 'id_clase')) {
            $query->where('id_clase', $request->integer('id_clase'));
        }

        return response()->json($query->get());
    }

    /**
     * Disponibilidad pública, calculada desde las reservas y los cupos reales.
     * No expone información de socios, pagos ni datos personales.
     */
    public function disponibilidadPublica(string $id)
    {
        $clase = Clase::query()->where('estado', 'Activo')->findOrFail($id);
        $inicio = Carbon::today();
        $fin = $inicio->copy()->addDays(59);

        $ocupaciones = Reserva::query()
            ->where('id_clase', $clase->id_clase)
            ->whereBetween('fecha_clase', [$inicio->toDateString(), $fin->toDateString()])
            ->whereIn('estado', ['Reservada', 'Confirmada', 'Asistio'])
            ->get(['fecha_clase'])
            ->countBy(fn ($reserva) => Carbon::parse($reserva->fecha_clase)->toDateString());

        $dias = [1 => 'Lunes', 2 => 'Martes', 3 => 'Miércoles', 4 => 'Jueves',
                 5 => 'Viernes', 6 => 'Sábado', 7 => 'Domingo'];
        $fechas = [];
        for ($i = 0; $i < 60; $i++) {
            $dia = $inicio->copy()->addDays($i);
            if (filled($clase->dia_semana)
                && ($dias[$dia->dayOfWeekIso] ?? '') !== $clase->dia_semana) {
                continue;
            }
            $comienza = Carbon::parse($dia->toDateString().' '.$clase->hora_inicio);
            if ($comienza->isPast()) continue;

            $reservadas = (int) ($ocupaciones[$dia->toDateString()] ?? 0);
            $libres = max(0, (int) $clase->cupo_maximo - $reservadas);
            $fechas[] = [
                'fecha' => $dia->toDateString(),
                'cupos_disponibles' => $libres,
                'disponible' => $libres > 0,
            ];
        }

        return response()->json([
            'id_clase' => $clase->id_clase,
            'nombre' => $clase->nombre,
            'hora_inicio' => $clase->hora_inicio,
            'hora_fin' => $clase->hora_fin,
            'fechas' => $fechas,
            'aviso' => 'Disponibilidad informativa; el cupo se vuelve a validar al confirmar.',
        ]);
    }

    public function reservar(Request $request)
    {
        $datos = $request->validate([
            'id_clase' => 'required|integer|exists:clases,id_clase',
            'fecha_clase' => 'required|date|after_or_equal:today',
        ]);

        $cliente = $this->clienteDelUsuario($request);

        $reserva = DB::transaction(function () use ($datos, $cliente) {
            $clase = Clase::where('id_clase', $datos['id_clase'])->lockForUpdate()->firstOrFail();

            if (mb_strtolower((string) $clase->estado) !== 'activo') {
                throw ValidationException::withMessages(['id_clase' => ['La clase seleccionada no está disponible.']]);
            }

            $fechaClase = Carbon::parse($datos['fecha_clase'])->startOfDay();
            $this->validarDiaClase($clase, $fechaClase);

            $inicioClase = Carbon::parse($fechaClase->toDateString().' '.$clase->hora_inicio);
            if ($inicioClase->isPast()) {
                throw ValidationException::withMessages(['fecha_clase' => ['No puedes reservar una clase que ya comenzó.']]);
            }

            $membresiaCliente = ClienteMembresia::with('membresia')
                ->where('id_cliente', $cliente->id_cliente)
                ->where('estado', 'Activo')
                ->whereDate('fecha_inicio', '<=', $fechaClase)
                ->whereDate('fecha_fin', '>=', $fechaClase)
                ->orderByDesc('fecha_fin')
                ->first();

            if (!$membresiaCliente) {
                throw ValidationException::withMessages(['fecha_clase' => ['Necesitas una membresía vigente para la fecha de la clase.']]);
            }

            if ($membresiaCliente->membresia && $membresiaCliente->membresia->permite_reservas === false) {
                throw ValidationException::withMessages([
                    'id_clase' => ['Tu plan actual no incluye reservas de clases. Revisa los beneficios de tu membresía.'],
                ]);
            }

            $duplicada = Reserva::query()
                ->where('id_cliente', $cliente->id_cliente)
                ->where('id_clase', $clase->id_clase)
                ->whereDate('fecha_clase', $fechaClase)
                ->where('estado', '!=', 'Cancelada')
                ->exists();

            if ($duplicada) {
                throw ValidationException::withMessages(['id_clase' => ['Ya tienes una reserva para esta clase y fecha.']]);
            }

            $ocupados = Reserva::query()
                ->where('id_clase', $clase->id_clase)
                ->whereDate('fecha_clase', $fechaClase)
                ->whereIn('estado', ['Reservada', 'Confirmada', 'Asistio'])
                ->count();

            if ($ocupados >= (int) $clase->cupo_maximo) {
                throw ValidationException::withMessages(['id_clase' => ['La clase ya alcanzó su cupo máximo.']]);
            }

            return Reserva::create([
                'id_cliente' => $cliente->id_cliente,
                'id_clase' => $clase->id_clase,
                'fecha_clase' => $fechaClase->toDateString(),
                'fecha_reserva' => now(),
                'estado' => 'Reservada',
            ]);
        });

        return response()->json([
            'mensaje' => 'Clase reservada correctamente.',
            'reserva' => $reserva->load(['clase.entrenador']),
        ], 201);
    }

    /**
     * Registro desde recepción. Aplica las mismas reglas de fecha, membresía,
     * duplicados y cupo que utiliza el portal del socio.
     */
    public function registrarDesdeAdmin(Request $request)
    {
        $datos = $request->validate([
            'id_cliente' => 'required|integer|exists:clientes,id_cliente',
            'id_clase' => 'required|integer|exists:clases,id_clase',
            'fecha_clase' => 'required|date|after_or_equal:today',
        ]);

        $reserva = DB::transaction(function () use ($datos) {
            $clase = Clase::where('id_clase', $datos['id_clase'])->lockForUpdate()->firstOrFail();
            $cliente = Cliente::findOrFail($datos['id_cliente']);
            $fecha = Carbon::parse($datos['fecha_clase'])->startOfDay();

            $this->validarReservaAdministrativa($cliente, $clase, $fecha);

            return Reserva::create([
                'id_cliente' => $cliente->id_cliente,
                'id_clase' => $clase->id_clase,
                'fecha_clase' => $fecha->toDateString(),
                'fecha_reserva' => now(),
                'estado' => 'Reservada',
            ]);
        });

        return response()->json([
            'mensaje' => 'Reserva registrada desde el dashboard.',
            'reserva' => $reserva->load(['cliente', 'clase.entrenador']),
        ], 201);
    }

    /**
     * Edita únicamente reservas pendientes. Conserva estado e historial;
     * la cancelación equivale a baja lógica, nunca borrado físico.
     */
    public function actualizarDesdeAdmin(Request $request, string $id)
    {
        $datos = $request->validate([
            'id_cliente' => 'required|integer|exists:clientes,id_cliente',
            'id_clase' => 'required|integer|exists:clases,id_clase',
            'fecha_clase' => 'required|date|after_or_equal:today',
        ]);

        $reserva = DB::transaction(function () use ($datos, $id) {
            // Orden de bloqueo coherente con el alta: primero la clase.
            $clase = Clase::where('id_clase', $datos['id_clase'])->lockForUpdate()->firstOrFail();
            $reserva = Reserva::where('id_reserva', $id)->lockForUpdate()->firstOrFail();

            if (!in_array((string) $reserva->estado, ['Reservada', 'Confirmada'], true)) {
                throw ValidationException::withMessages([
                    'estado' => ['Solo se pueden editar reservas pendientes.'],
                ]);
            }

            $cliente = Cliente::findOrFail($datos['id_cliente']);
            $fecha = Carbon::parse($datos['fecha_clase'])->startOfDay();
            $this->validarReservaAdministrativa($cliente, $clase, $fecha, (int) $reserva->id_reserva);

            $reserva->update([
                'id_cliente' => $cliente->id_cliente,
                'id_clase' => $clase->id_clase,
                'fecha_clase' => $fecha->toDateString(),
            ]);

            return $reserva;
        });

        return response()->json([
            'mensaje' => 'Reserva actualizada correctamente.',
            'reserva' => $reserva->fresh(['cliente', 'clase.entrenador']),
        ]);
    }

    public function eliminarDesdeAdmin(Request $request, string $id)
    {
        // DELETE es una baja lógica; no se destruyen registros de asistencia ni auditoría.
        $request->merge(['estado' => 'Cancelada']);
        return $this->cambiarEstado($request, $id);
    }

    private function validarReservaAdministrativa(
        Cliente $cliente,
        Clase $clase,
        Carbon $fecha,
        ?int $excluirReserva = null
    ): void {
        if (mb_strtolower((string) $cliente->estado) !== 'activo') {
            throw ValidationException::withMessages(['id_cliente' => ['El socio no está activo.']]);
        }

        if (mb_strtolower((string) $clase->estado) !== 'activo') {
            throw ValidationException::withMessages(['id_clase' => ['La clase está inactiva.']]);
        }

        $this->validarDiaClase($clase, $fecha);

        $inicio = Carbon::parse($fecha->toDateString().' '.$clase->hora_inicio);
        if ($inicio->isPast()) {
            throw ValidationException::withMessages(['fecha_clase' => ['La clase ya comenzó.']]);
        }

        $membresia = ClienteMembresia::with('membresia')
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', $fecha)
            ->whereDate('fecha_fin', '>=', $fecha)
            ->orderByDesc('fecha_fin')
            ->first();

        if (!$membresia) {
            throw ValidationException::withMessages([
                'id_cliente' => ['El socio necesita una membresía vigente para la fecha elegida.'],
            ]);
        }

        if ($membresia->membresia && $membresia->membresia->permite_reservas === false) {
            throw ValidationException::withMessages(['id_clase' => ['El plan no permite reservar clases.']]);
        }

        $repetida = Reserva::query()
            ->where('id_cliente', $cliente->id_cliente)
            ->where('id_clase', $clase->id_clase)
            ->whereDate('fecha_clase', $fecha)
            ->where('estado', '!=', 'Cancelada');
        if ($excluirReserva !== null) $repetida->where('id_reserva', '!=', $excluirReserva);
        if ($repetida->exists()) {
            throw ValidationException::withMessages(['id_clase' => ['Ya existe una reserva para el mismo socio, clase y fecha.']]);
        }

        $ocupados = Reserva::query()
            ->where('id_clase', $clase->id_clase)
            ->whereDate('fecha_clase', $fecha)
            ->whereIn('estado', ['Reservada', 'Confirmada', 'Asistio']);
        if ($excluirReserva !== null) $ocupados->where('id_reserva', '!=', $excluirReserva);
        if ($ocupados->count() >= (int) $clase->cupo_maximo) {
            throw ValidationException::withMessages(['id_clase' => ['La clase ya alcanzó su cupo máximo.']]);
        }
    }

    public function misReservas(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        return response()->json(
            Reserva::with(['clase.entrenador'])
                ->where('id_cliente', $cliente->id_cliente)
                ->orderByDesc('fecha_clase')
                ->get()
        );
    }

    /**
     * Cambio de fecha solicitado por el socio. No registra una segunda reserva:
     * modifica la fecha existente, conservando la identidad y su historial.
     * El cupo se vuelve a validar dentro de una transacción con bloqueo.
     */
    public function reprogramarMia(Request $request, string $id)
    {
        $datos = $request->validate([
            'fecha_clase' => 'required|date|after_or_equal:today',
        ]);
        $cliente = $this->clienteDelUsuario($request);

        $reserva = DB::transaction(function () use ($id, $datos, $cliente) {
            // Igual orden de bloqueo que el dashboard: clase -> reserva.
            $original = Reserva::query()
                ->where('id_reserva', $id)
                ->where('id_cliente', $cliente->id_cliente)
                ->firstOrFail();
            $clase = Clase::query()->where('id_clase', $original->id_clase)
                ->lockForUpdate()->firstOrFail();
            $reserva = Reserva::query()
                ->where('id_reserva', $id)
                ->where('id_cliente', $cliente->id_cliente)
                ->lockForUpdate()->firstOrFail();

            if (!in_array((string) $reserva->estado, ['Reservada', 'Confirmada'], true)) {
                throw ValidationException::withMessages([
                    'reserva' => ['Esta reserva ya no está activa y no se puede reprogramar.'],
                ]);
            }

            $inicioOriginal = Carbon::parse($reserva->fecha_clase->toDateString().' '.$clase->hora_inicio);
            if (now()->greaterThan($inicioOriginal->copy()->subHours(2))) {
                throw ValidationException::withMessages([
                    'reserva' => ['Solo puedes reprogramar hasta 2 horas antes de la clase original.'],
                ]);
            }

            $fechaNueva = Carbon::parse($datos['fecha_clase'])->startOfDay();
            if ($fechaNueva->toDateString() === $reserva->fecha_clase->toDateString()) {
                throw ValidationException::withMessages([
                    'fecha_clase' => ['Selecciona una fecha distinta de la reserva actual.'],
                ]);
            }
            if ($fechaNueva->gt(Carbon::today()->addDays(59))) {
                throw ValidationException::withMessages([
                    'fecha_clase' => ['Puedes elegir una fecha dentro de los próximos 60 días.'],
                ]);
            }

            $this->validarReservaAdministrativa(
                $cliente, $clase, $fechaNueva, (int) $reserva->id_reserva
            );
            $reserva->update(['fecha_clase' => $fechaNueva->toDateString()]);

            return $reserva;
        });

        return response()->json([
            'mensaje' => 'Reserva reprogramada correctamente. Tu cupo anterior quedó libre.',
            'reserva' => $reserva->fresh(['clase.entrenador']),
        ]);
    }

    public function cancelarMia(Request $request, string $id)
    {
        $cliente = $this->clienteDelUsuario($request);

        $reserva = Reserva::with('clase')
            ->where('id_reserva', $id)
            ->where('id_cliente', $cliente->id_cliente)
            ->firstOrFail();

        if (!in_array((string) $reserva->estado, ['Reservada', 'Confirmada'], true)) {
            throw ValidationException::withMessages(['reserva' => ['Solo se pueden cancelar reservas activas.']]);
        }

        $inicio = Carbon::parse($reserva->fecha_clase->toDateString().' '.$reserva->clase->hora_inicio);
        if (now()->greaterThan($inicio->copy()->subHours(2))) {
            throw ValidationException::withMessages([
                'reserva' => ['La reserva solo puede cancelarse hasta 2 horas antes de la clase.'],
            ]);
        }

        $reserva->update(['estado' => 'Cancelada']);

        return response()->json([
            'mensaje' => 'Reserva cancelada correctamente.',
            'reserva' => $reserva->fresh('clase'),
        ]);
    }

    public function cambiarEstado(Request $request, string $id)
    {
        $datos = $request->validate([
            'estado' => ['required', Rule::in(['Reservada', 'Asistio', 'NoAsistio', 'Cancelada'])],
        ]);

        // Serializar cambios de estado para que dos administradores no puedan
        // transformar a la vez una reserva ya cancelada o finalizada.
        $reserva = DB::transaction(function () use ($request, $id, $datos) {
            $reserva = Reserva::with('clase')->lockForUpdate()->findOrFail($id);

            if (mb_strtolower((string) $request->user()?->rol) === 'entrenador') {
                $entrenador = $this->entrenadorDelUsuario($request);
                abort_unless(
                    (int) $reserva->clase?->id_entrenador === (int) $entrenador->id_entrenador,
                    403,
                    'No puedes modificar una reserva de otra clase.'
                );
            }

            $actual = (string) $reserva->estado;
            $nuevo = (string) $datos['estado'];

            // Repetir una misma petición no debe alterar ni duplicar el registro.
            if ($actual === $nuevo) {
                return $reserva;
            }

            // Las reservas finalizadas son históricas. Impedir pasar de Cancelada
            // a Asistio, o de NoAsistio a Reservada, evita informes incoherentes.
            if (!in_array($actual, ['Reservada', 'Confirmada'], true)) {
                throw ValidationException::withMessages([
                    'estado' => ['La reserva ya está finalizada o cancelada. No se puede cambiar su estado.'],
                ]);
            }

            if ($nuevo === 'Reservada') {
                throw ValidationException::withMessages([
                    'estado' => ['La reserva ya fue registrada. Selecciona Asistió, No asistió o Cancelada.'],
                ]);
            }

            // El entrenador no puede marcar asistencia antes de que comience la clase,
            // ni declarar ausencia antes de que finalice. Evita falsos registros.
            if (mb_strtolower((string) $request->user()?->rol) === 'entrenador'
                && in_array($nuevo, ['Asistio', 'NoAsistio'], true)) {
                $fechaClase = $reserva->fecha_clase->toDateString();
                $inicio = Carbon::parse($fechaClase.' '.$reserva->clase->hora_inicio);
                $fin = Carbon::parse($fechaClase.' '.$reserva->clase->hora_fin);
                if ($nuevo === 'Asistio' && now()->lt($inicio)) {
                    throw ValidationException::withMessages([
                        'estado' => ['No puedes registrar asistencia antes del inicio de la clase.'],
                    ]);
                }
                if ($nuevo === 'NoAsistio' && now()->lt($fin)) {
                    throw ValidationException::withMessages([
                        'estado' => ['La ausencia solo puede confirmarse cuando termine la clase.'],
                    ]);
                }
            }

            $reserva->update(['estado' => $nuevo]);
            return $reserva;
        });

        return response()->json([
            'mensaje' => 'Estado de la reserva actualizado.',
            'reserva' => $reserva->fresh(['cliente', 'clase']),
        ]);
    }

    private function clienteDelUsuario(Request $request): Cliente
    {
        $usuario = $request->user();
        $cliente = $usuario?->id_cliente ? Cliente::find($usuario->id_cliente) : null;

        if (!$cliente && $usuario?->dni) {
            $cliente = Cliente::where('dni', trim((string) $usuario->dni))->first();
        }

        if (!$cliente) {
            throw new NotFoundHttpException('No existe un cliente asociado a tu cuenta.');
        }
        if (mb_strtolower((string) $cliente->estado) !== 'activo') {
            abort(403, 'El cliente se encuentra inactivo.');
        }

        return $cliente;
    }

    private function entrenadorDelUsuario(Request $request): Entrenador
    {
        $usuario = $request->user();
        $entrenador = $usuario?->id_entrenador ? Entrenador::find($usuario->id_entrenador) : null;

        if (!$entrenador && $usuario?->dni) {
            $entrenador = Entrenador::where('dni', trim((string) $usuario->dni))->first();
        }

        abort_unless($entrenador && mb_strtolower((string) $entrenador->estado) === 'activo', 403, 'La cuenta no está vinculada a un entrenador activo.');
        return $entrenador;
    }

    private function validarDiaClase(Clase $clase, Carbon $fechaClase): void
    {
        if (blank($clase->dia_semana)) return;

        $dias = [
            1 => 'Lunes', 2 => 'Martes', 3 => 'Miércoles', 4 => 'Jueves',
            5 => 'Viernes', 6 => 'Sábado', 7 => 'Domingo',
        ];

        $diaFecha = $dias[$fechaClase->dayOfWeekIso] ?? null;

        if ($diaFecha !== $clase->dia_semana) {
            throw ValidationException::withMessages([
                'fecha_clase' => ["Esta clase se dicta los {$clase->dia_semana}."],
            ]);
        }
    }
}

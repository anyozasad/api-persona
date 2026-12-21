<?php

namespace App\Http\Controllers;

use App\Models\DetalleRutina;
use App\Models\Entrenador;
use App\Models\Rutina;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class DetalleRutinaController extends Controller
{
    public function index(Request $request)
    {
        $query = DetalleRutina::with('rutina.cliente')->orderBy('id_detalle_rutina');
        if ($idEntrenador = $this->idEntrenadorActual($request)) {
            $query->whereHas('rutina', fn ($q) => $q->where('id_entrenador', $idEntrenador));
        }
        if ($request->filled('id_rutina')) $query->where('id_rutina', $request->integer('id_rutina'));
        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $datos = $request->validate([
            'id_rutina' => 'required|integer|exists:rutinas,id_rutina',
            'ejercicio' => 'required|string|max:150',
            'series' => 'required|integer|min:1|max:20',
            'repeticiones' => 'required|integer|min:1|max:200',
            'peso_recomendado' => 'nullable|numeric|min:0',
            'descanso_segundos' => 'nullable|integer|min:0|max:3600',
            'observaciones' => 'nullable|string|max:500',
            'dia_entrenamiento' => ['nullable', Rule::in(['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'])],
            'zona' => 'nullable|string|max:30',
            'equipo' => 'nullable|string|max:120',
            'descripcion' => 'nullable|string|max:1000',
            'categoria' => ['nullable',Rule::in(['Cardio','Fuerza','Flexibilidad','Funcional','Mixto'])],
            'dificultad' => ['nullable',Rule::in(['Principiante','Intermedio','Avanzado'])],
            'grupos_musculares' => 'nullable|string|max:200',
            'duracion_min' => 'nullable|integer|min:1|max:240',
            'video_url' => 'nullable|string|max:600',
            'imagen_url' => 'nullable|string|max:600',
        ]);
        $this->autorizarRutina($request, (int) $datos['id_rutina']);
        $this->validarRutinaEditable($request, (int) $datos['id_rutina']);
        return response()->json(DetalleRutina::create($datos)->load('rutina'), 201);
    }

    /**
     * Carga archivos opcionales para el catálogo real de ejercicios.
     * Se requiere sesión con rol Administrador o Entrenador.
     */
    public function subirMedia(Request $request)
    {
        $datos = $request->validate([
            'tipo' => ['required', Rule::in(['video', 'imagen'])],
        ]);
        $tipo = $datos['tipo'];
        $regla = $tipo === 'video'
            ? ['required', 'file', 'mimes:mp4,mov,avi,webm', 'max:51200']
            : ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'];
        $request->validate(['archivo' => $regla]);
        $archivo = $request->file('archivo');
        $ruta = $archivo->store('ejercicios/'.$tipo, 'public');

        return response()->json([
            'tipo' => $tipo,
            'url' => '/storage/'.$ruta,
            'mensaje' => 'Archivo del ejercicio guardado correctamente.'
        ], 201);
    }

    public function show(Request $request, string $id)
    {
        return response()->json($this->detalleAutorizado($request, $id)->load('rutina'));
    }

    public function update(Request $request, string $id)
    {
        $detalle = $this->detalleAutorizado($request, $id);
        $datos = $request->validate([
            'id_rutina' => 'sometimes|integer|exists:rutinas,id_rutina',
            'ejercicio' => 'sometimes|string|max:150',
            'series' => 'sometimes|integer|min:1|max:20',
            'repeticiones' => 'sometimes|integer|min:1|max:200',
            'peso_recomendado' => 'sometimes|nullable|numeric|min:0',
            'descanso_segundos' => 'sometimes|nullable|integer|min:0|max:3600',
            'observaciones' => 'sometimes|nullable|string|max:500',
            'dia_entrenamiento' => ['sometimes','nullable',Rule::in(['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'])],
            'zona' => 'sometimes|nullable|string|max:30',
            'equipo' => 'sometimes|nullable|string|max:120',
            'descripcion' => 'sometimes|nullable|string|max:1000',
            'categoria' => ['sometimes','nullable',Rule::in(['Cardio','Fuerza','Flexibilidad','Funcional','Mixto'])],
            'dificultad' => ['sometimes','nullable',Rule::in(['Principiante','Intermedio','Avanzado'])],
            'grupos_musculares' => 'sometimes|nullable|string|max:200',
            'duracion_min' => 'sometimes|nullable|integer|min:1|max:240',
            'video_url' => 'sometimes|nullable|string|max:600',
            'imagen_url' => 'sometimes|nullable|string|max:600',
        ]);
        if (isset($datos['id_rutina'])) $this->autorizarRutina($request, (int) $datos['id_rutina']);
        $this->validarRutinaEditable($request, (int) $detalle->id_rutina);
        if (isset($datos['id_rutina'])) $this->validarRutinaEditable($request, (int) $datos['id_rutina']);

        // Evitar que la edición (o una petición manual) cambie de rutina al
        // ejercicio y deje el plan publicado del socio sin ningún ejercicio.
        if (isset($datos['id_rutina']) && (int) $datos['id_rutina'] !== (int) $detalle->id_rutina) {
            if ($this->idEntrenadorActual($request)) {
                throw ValidationException::withMessages([
                    'id_rutina' => ['No puedes mover un ejercicio a otra rutina. Crea un ejercicio nuevo en el plan correcto.'],
                ]);
            }
            $origen = Rutina::findOrFail((int) $detalle->id_rutina);
            if ($origen->estado === 'Activo' && $origen->detalles()->count() <= 1) {
                throw ValidationException::withMessages([
                    'id_rutina' => ['No puedes dejar sin ejercicios una rutina activa.'],
                ]);
            }
        }
        $detalle->update($datos);
        return response()->json($detalle->fresh('rutina'));
    }

    public function destroy(Request $request, string $id)
    {
        $detalle = $this->detalleAutorizado($request, $id);
        $this->validarRutinaEditable($request, (int) $detalle->id_rutina);
        if ($this->idEntrenadorActual($request)) {
            $rutina = Rutina::findOrFail($detalle->id_rutina);
            if ($rutina->estado === 'Activo' && $rutina->detalles()->count() <= 1) {
                throw ValidationException::withMessages([
                    'ejercicio' => ['No puedes dejar una rutina activa sin ejercicios. Añade otro o finaliza la rutina primero.'],
                ]);
            }
        }
        $detalle->delete();
        return response()->json(null, 204);
    }

    private function validarRutinaEditable(Request $request, int $idRutina): void
    {
        if (!$this->idEntrenadorActual($request)) return;
        $rutina = Rutina::findOrFail($idRutina);
        if ($rutina->estado === 'Finalizado') {
            throw ValidationException::withMessages([
                'ejercicio' => ['No se pueden cambiar los ejercicios de una rutina finalizada.'],
            ]);
        }
    }

    private function detalleAutorizado(Request $request, string $id): DetalleRutina
    {
        $detalle = DetalleRutina::findOrFail($id);
        $this->autorizarRutina($request, (int) $detalle->id_rutina);
        return $detalle;
    }

    private function autorizarRutina(Request $request, int $idRutina): void
    {
        if ($idEntrenador = $this->idEntrenadorActual($request)) {
            abort_unless(Rutina::where('id_rutina', $idRutina)->where('id_entrenador', $idEntrenador)->exists(), 403, 'No puedes modificar una rutina de otro entrenador.');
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

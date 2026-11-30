<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\NotificacionCliente;
use App\Models\OpinionCliente;
use App\Models\SolicitudSoporte;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

class ComunicacionAdminController extends Controller
{
    public function notificaciones()
    {
        if ($error = $this->diagnosticarTabla('notificaciones_cliente')) return $error;
        return response()->json(
            NotificacionCliente::with('cliente')
                ->orderByDesc('fecha')
                ->limit(100)
                ->get()
        );
    }

    public function enviarNotificacion(Request $request)
    {
        if ($error = $this->diagnosticarTabla('notificaciones_cliente')) return $error;
        $datos = $request->validate([
            'id_cliente' => 'nullable|integer|exists:clientes,id_cliente',
            'titulo' => 'required|string|max:150',
            'mensaje' => 'required|string|min:2|max:2000',
            'tipo' => 'nullable|string|max:30',
        ]);

        $tipo = $datos['tipo'] ?? 'Informacion';

        $clientes = isset($datos['id_cliente'])
            ? Cliente::where('id_cliente', $datos['id_cliente'])->where('estado', 'Activo')->get()
            : Cliente::where('estado', 'Activo')->get();

        if ($clientes->isEmpty()) {
            return response()->json([
                'mensaje' => 'No hay clientes activos para recibir la notificación.',
            ], 422);
        }

        // Una difusión a varios socios se guarda completa o se revierte;
        // nunca se informa "enviado" si alguno de los registros falló.
        $creadas = DB::transaction(function () use ($clientes, $datos, $tipo): int {
            $enviadas = 0;
            foreach ($clientes as $cliente) {
                NotificacionCliente::create([
                    'id_cliente' => $cliente->id_cliente,
                    'titulo' => $datos['titulo'],
                    'mensaje' => $datos['mensaje'],
                    'tipo' => $tipo,
                    'leida' => false,
                    'fecha' => now(),
                ]);
                $enviadas++;
            }
            return $enviadas;
        });

        return response()->json([
            'mensaje' => $creadas === 1
                ? 'Notificación enviada correctamente.'
                : 'Notificación enviada a '.$creadas.' clientes.',
            'enviadas' => $creadas,
        ], 201);
    }

    public function eliminarNotificacion(string $id)
    {
        if ($error = $this->diagnosticarTabla('notificaciones_cliente')) return $error;
        $notificacion = NotificacionCliente::findOrFail($id);
        $notificacion->delete();

        return response()->json(['mensaje' => 'Notificación eliminada.']);
    }

    public function opiniones()
    {
        return response()->json(
            OpinionCliente::with('cliente')
                ->orderByRaw("CASE WHEN estado = 'Enviada' THEN 0 ELSE 1 END")
                ->orderByDesc('fecha')
                ->get()
        );
    }

    public function cambiarEstadoOpinion(Request $request, string $id)
    {
        if ($error = $this->diagnosticarTabla('notificaciones_cliente')) return $error;
        $datos = $request->validate([
            'estado' => 'required|string|in:Enviada,Revisada',
        ]);

        $opinion = OpinionCliente::findOrFail($id);
        $opinion->update(['estado' => $datos['estado']]);

        if ($datos['estado'] === 'Revisada') {
            NotificacionCliente::create([
                'id_cliente' => $opinion->id_cliente,
                'titulo' => 'Gracias por tu opinión',
                'mensaje' => 'Mallqui Gym revisó el comentario que enviaste. Gracias por ayudarnos a mejorar.',
                'tipo' => 'Informacion',
                'leida' => false,
                'fecha' => now(),
            ]);
        }

        return response()->json([
            'mensaje' => $datos['estado'] === 'Revisada'
                ? 'Opinión marcada como revisada y cliente notificado.'
                : 'Opinión marcada como pendiente.',
            'opinion' => $opinion->fresh('cliente'),
        ]);
    }

    public function soporte()
    {
        return response()->json(
            SolicitudSoporte::with('cliente')
                ->orderByRaw("CASE WHEN estado = 'Pendiente' THEN 0 WHEN estado = 'Respondido' THEN 1 ELSE 2 END")
                ->orderByDesc('fecha')
                ->get()
        );
    }

    public function responderSoporte(Request $request, string $id)
    {
        if ($error = $this->diagnosticarTabla('notificaciones_cliente')) return $error;
        $datos = $request->validate([
            'respuesta' => 'required|string|min:3|max:3000',
            'estado' => 'nullable|string|in:Respondido,Cerrado',
        ]);

        $solicitud = SolicitudSoporte::findOrFail($id);
        $solicitud->update([
            'respuesta' => $datos['respuesta'],
            'estado' => $datos['estado'] ?? 'Respondido',
            'fecha_respuesta' => now(),
        ]);

        NotificacionCliente::create([
            'id_cliente' => $solicitud->id_cliente,
            'titulo' => 'Respuesta de soporte',
            'mensaje' => 'El gimnasio respondió tu consulta: '.$solicitud->asunto,
            'tipo' => 'Soporte',
            'leida' => false,
            'fecha' => now(),
        ]);

        return response()->json([
            'mensaje' => 'Respuesta guardada y cliente notificado.',
            'solicitud' => $solicitud->fresh('cliente'),
        ]);
    }

    public function cerrarSoporte(string $id)
    {
        $solicitud = SolicitudSoporte::findOrFail($id);
        $solicitud->update([
            'estado' => 'Cerrado',
            'fecha_respuesta' => $solicitud->fecha_respuesta ?? now(),
        ]);

        return response()->json([
            'mensaje' => 'Solicitud de soporte cerrada.',
            'solicitud' => $solicitud->fresh('cliente'),
        ]);
    }
    private function diagnosticarTabla(string $tabla): ?\Illuminate\Http\JsonResponse
    {
        if (Schema::hasTable($tabla)) {
            return null;
        }
        return response()->json([
            'codigo' => 'TABLA_MODULO_AUSENTE',
            'mensaje' => 'Falta la tabla '.$tabla.' en MySQL. Realiza un respaldo y ejecuta la preparación segura de la base de datos para activar este módulo.',
            'tabla' => $tabla,
        ], 503);
    }


}

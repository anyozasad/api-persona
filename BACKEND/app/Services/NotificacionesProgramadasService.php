<?php

namespace App\Services;

use App\Models\Cliente;
use App\Models\NotificacionCliente;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class NotificacionesProgramadasService
{
    /** Envía solo avisos vencidos. La transición atómica evita el doble envío entre instancias. */
    public function despacharPendientes(int $limite = 20): int
    {
        if (! Schema::hasTable('notificaciones_programadas') || ! Schema::hasTable('notificaciones_cliente')) return 0;

        $ids = DB::table('notificaciones_programadas')
            ->where('estado', 'Pendiente')
            ->where('fecha_programada', '<=', \Carbon\Carbon::now('UTC')->format('Y-m-d H:i:s'))
            ->orderBy('fecha_programada')
            ->limit($limite)
            ->pluck('id_programacion');

        $procesados = 0;
        foreach ($ids as $id) {
            $tomado = DB::table('notificaciones_programadas')
                ->where('id_programacion', $id)->where('estado', 'Pendiente')
                ->update(['estado' => 'Procesando', 'updated_at' => now()]);
            if ($tomado !== 1) continue;

            try {
                DB::transaction(function () use ($id) {
                    $aviso = DB::table('notificaciones_programadas')->where('id_programacion', $id)->first();
                    if (! $aviso) return;
                    $clientes = Cliente::where('estado', 'Activo');
                    if ($aviso->id_cliente !== null) $clientes->where('id_cliente', $aviso->id_cliente);
                    $cantidad = 0;
                    foreach ($clientes->cursor() as $cliente) {
                        NotificacionCliente::create([
                            'id_cliente' => $cliente->id_cliente,
                            'titulo' => $aviso->titulo,
                            'mensaje' => $aviso->mensaje,
                            'tipo' => $aviso->tipo,
                            'leida' => false,
                            'fecha' => now(),
                        ]);
                        $cantidad++;
                    }
                    if ($cantidad === 0) throw new \RuntimeException('No hay socios activos para este aviso.');
                    DB::table('notificaciones_programadas')->where('id_programacion', $id)->update([
                        'estado' => 'Enviada', 'destinatarios' => $cantidad,
                        'fecha_envio' => now(), 'ultimo_error' => null, 'updated_at' => now(),
                    ]);
                });
                $procesados++;
            } catch (\Throwable $e) {
                DB::table('notificaciones_programadas')->where('id_programacion', $id)->update([
                    'estado' => 'Error', 'ultimo_error' => mb_substr($e->getMessage(), 0, 500),
                    'updated_at' => now(),
                ]);
                Log::error('Fallo envío notificación programada', ['id' => $id, 'error' => $e->getMessage()]);
            }
        }
        return $procesados;
    }
}

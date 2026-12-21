<?php

namespace App\Support;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Progreso real de ejercicios guardado en sesiones de entrenamiento MySQL.
 * No confundir el estado del plan (Borrador/Activo) con el cumplimiento del socio.
 */
class AvanceRutinas
{
    public static function adjuntar(Collection $rutinas): Collection
    {
        if ($rutinas->isEmpty()) {
            return $rutinas;
        }

        $ids = $rutinas->pluck('id_rutina')->map(fn ($id) => (int) $id)->all();

        $registros = DB::table('detalle_sesion_entrenamiento as detalle')
            ->join('sesiones_entrenamiento_casa as sesion', 'sesion.id_sesion_casa', '=', 'detalle.id_sesion_casa')
            ->whereIn('sesion.id_rutina', $ids)
            ->where('sesion.estado', '<>', 'Cancelada')
            ->where('detalle.completado', true)
            ->select(['sesion.id_rutina', 'detalle.id_detalle_rutina'])
            ->distinct()
            ->get()
            ->groupBy('id_rutina');

        foreach ($rutinas as $rutina) {
            $pertenecen = $rutina->detalles->pluck('id_detalle_rutina')->map(fn ($id) => (int) $id)->all();
            $completados = $registros->get($rutina->id_rutina, collect())
                ->pluck('id_detalle_rutina')->map(fn ($id) => (int) $id)
                ->intersect($pertenecen)->unique()->values()->all();
            $rutina->setAttribute('ejercicios_completados_ids', $completados);
            $rutina->setAttribute('ejercicios_completados', count($completados));
        }

        return $rutinas;
    }
}

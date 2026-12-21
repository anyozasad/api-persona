<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Support\CompatibilidadRutinasLegacy;

class DetalleRutina extends Model
{
    protected $table = 'detalle_rutina';
    protected $primaryKey = 'id_detalle_rutina';
    public $timestamps = false;

    protected $fillable = [
        'id_rutina', 'ejercicio', 'series', 'repeticiones', 'peso_recomendado',
        'descanso_segundos', 'observaciones', 'dia_entrenamiento', 'zona', 'equipo',
        'descripcion', 'categoria', 'dificultad', 'grupos_musculares',
        'duracion_min', 'video_url', 'imagen_url'
    ];

    protected $casts = [
        'series' => 'integer',
        'repeticiones' => 'integer',
        'peso_recomendado' => 'decimal:2',
        'descanso_segundos' => 'integer',
        'duracion_min' => 'integer',
    ];

    protected static function booted(): void
    {
        static::saving(function (self $detalle): void {
            foreach (CompatibilidadRutinasLegacy::datosCompatibles('detalle_rutina', $detalle->getAttributes()) as $columna => $valor) {
                $detalle->setAttribute($columna, $valor);
            }
        });
        static::created(function (self $detalle): void {
            CompatibilidadRutinasLegacy::sincronizarIdLegado('detalle_rutina', 'id_detalle_rutina', (int) $detalle->getKey());
        });
    }

    public function rutina()
    {
        return $this->belongsTo(Rutina::class, 'id_rutina', 'id_rutina');
    }
}

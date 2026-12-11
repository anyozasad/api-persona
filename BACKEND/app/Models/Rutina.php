<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Support\CompatibilidadRutinasLegacy;

class Rutina extends Model
{
    protected $table = 'rutinas';
    protected $primaryKey = 'id_rutina';
    public $timestamps = false;

    protected $fillable = [
        'id_cliente', 'id_entrenador', 'nombre_rutina', 'objetivo', 'descripcion',
        'fecha_inicio', 'fecha_fin', 'estado', 'duracion_min', 'ejercicios_previstos',
        'categoria', 'dificultad', 'video_url'
    ];

    protected $casts = [
        'fecha_inicio' => 'date',
        'fecha_fin' => 'date',
        'duracion_min' => 'integer',
        'ejercicios_previstos' => 'integer',
    ];

    protected static function booted(): void
    {
        static::saving(function (self $rutina): void {
            foreach (CompatibilidadRutinasLegacy::datosCompatibles('rutinas', $rutina->getAttributes()) as $columna => $valor) {
                $rutina->setAttribute($columna, $valor);
            }
        });
        static::created(function (self $rutina): void {
            CompatibilidadRutinasLegacy::sincronizarIdLegado('rutinas', 'id_rutina', (int) $rutina->getKey());
        });
    }

    public function cliente()
    {
        return $this->belongsTo(Cliente::class, 'id_cliente', 'id_cliente');
    }

    public function entrenador()
    {
        return $this->belongsTo(Entrenador::class, 'id_entrenador', 'id_entrenador');
    }

    public function detalles()
    {
        return $this->hasMany(DetalleRutina::class, 'id_rutina', 'id_rutina');
    }
}

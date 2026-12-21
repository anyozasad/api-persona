<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MedicionCliente extends Model
{
    protected $table = 'mediciones_cliente';
    protected $primaryKey = 'id_medicion';
    protected $fillable = [
        'id_cliente', 'fecha', 'peso', 'grasa', 'cintura', 'brazo',
    ];
    protected $casts = [
        'fecha' => 'date:Y-m-d',
        'peso' => 'decimal:2',
        'grasa' => 'decimal:2',
        'cintura' => 'decimal:2',
        'brazo' => 'decimal:2',
    ];
}

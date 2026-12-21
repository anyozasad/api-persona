<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasTable('rutinas')) return;
        $campos = [
            'duracion_min' => !Schema::hasColumn('rutinas', 'duracion_min'),
            'ejercicios_previstos' => !Schema::hasColumn('rutinas', 'ejercicios_previstos'),
            'categoria' => !Schema::hasColumn('rutinas', 'categoria'),
            'dificultad' => !Schema::hasColumn('rutinas', 'dificultad'),
            'video_url' => !Schema::hasColumn('rutinas', 'video_url'),
        ];
        Schema::table('rutinas', function (Blueprint $table) use ($campos) {
            if ($campos['duracion_min']) $table->unsignedSmallInteger('duracion_min')->nullable();
            if ($campos['ejercicios_previstos']) $table->unsignedTinyInteger('ejercicios_previstos')->nullable();
            if ($campos['categoria']) $table->string('categoria', 40)->nullable();
            if ($campos['dificultad']) $table->string('dificultad', 40)->nullable();
            if ($campos['video_url']) $table->text('video_url')->nullable();
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('rutinas')) return;
        foreach (['duracion_min', 'ejercicios_previstos', 'categoria', 'dificultad', 'video_url'] as $columna) {
            if (Schema::hasColumn('rutinas', $columna)) {
                Schema::table('rutinas', fn (Blueprint $table) => $table->dropColumn($columna));
            }
        }
    }
};

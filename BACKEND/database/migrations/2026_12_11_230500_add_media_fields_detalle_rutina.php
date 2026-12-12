<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasTable('detalle_rutina')) return;
        $fields = [
            'descripcion' => fn(Blueprint $t) => $t->text('descripcion')->nullable(),
            'categoria' => fn(Blueprint $t) => $t->string('categoria', 30)->nullable(),
            'dificultad' => fn(Blueprint $t) => $t->string('dificultad', 30)->nullable(),
            'grupos_musculares' => fn(Blueprint $t) => $t->string('grupos_musculares', 200)->nullable(),
            'duracion_min' => fn(Blueprint $t) => $t->unsignedSmallInteger('duracion_min')->nullable(),
            'video_url' => fn(Blueprint $t) => $t->string('video_url', 600)->nullable(),
            'imagen_url' => fn(Blueprint $t) => $t->string('imagen_url', 600)->nullable(),
        ];
        foreach ($fields as $name => $apply) {
            if (Schema::hasColumn('detalle_rutina', $name)) continue;
            Schema::table('detalle_rutina', function (Blueprint $table) use ($apply): void {
                $apply($table);
            });
        }
    }

    public function down(): void
    {
        if (!Schema::hasTable('detalle_rutina')) return;
        foreach (['descripcion','categoria','dificultad','grupos_musculares',
                    'duracion_min','video_url','imagen_url'] as $name) {
            if (Schema::hasColumn('detalle_rutina', $name)) {
                Schema::table('detalle_rutina', fn(Blueprint $table) => $table->dropColumn($name));
            }
        }
    }
};

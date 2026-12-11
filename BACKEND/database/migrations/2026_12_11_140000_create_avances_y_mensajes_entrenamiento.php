<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // No elimina ni altera rutinas, reservas, usuarios ni registros actuales.
        if (!Schema::hasTable('avances_entrenamiento')) {
            Schema::create('avances_entrenamiento', function (Blueprint $table): void {
                $table->bigIncrements('id_avance');
                $table->unsignedBigInteger('id_cliente');
                $table->unsignedBigInteger('id_entrenador');
                $table->unsignedBigInteger('id_rutina');
                $table->unsignedBigInteger('id_detalle_rutina');
                $table->date('fecha');
                $table->string('estado', 24)->default('En progreso');
                $table->unsignedSmallInteger('series_realizadas')->default(0);
                $table->unsignedSmallInteger('repeticiones_realizadas')->default(0);
                $table->decimal('peso_real', 8, 2)->nullable();
                $table->string('observaciones', 500)->nullable();
                $table->timestamps();
                $table->unique(['id_detalle_rutina', 'fecha'], 'avance_ejercicio_fecha_unico');
                $table->index(['id_cliente', 'fecha'], 'avance_cliente_fecha_idx');
                $table->index(['id_entrenador', 'fecha'], 'avance_entrenador_fecha_idx');
            });
        }

        if (!Schema::hasTable('mensajes_entrenamiento')) {
            Schema::create('mensajes_entrenamiento', function (Blueprint $table): void {
                $table->bigIncrements('id_mensaje');
                $table->unsignedBigInteger('id_cliente');
                $table->unsignedBigInteger('id_entrenador');
                $table->string('remitente_rol', 20);
                $table->text('mensaje');
                $table->timestamp('leido_at')->nullable();
                $table->timestamps();
                $table->index(['id_cliente', 'id_entrenador', 'id_mensaje'], 'mensajes_vinculo_idx');
                $table->index(['id_entrenador', 'id_cliente', 'id_mensaje'], 'mensajes_entrenador_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('mensajes_entrenamiento');
        Schema::dropIfExists('avances_entrenamiento');
    }
};

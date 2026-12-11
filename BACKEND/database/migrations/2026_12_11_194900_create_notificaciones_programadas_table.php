<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        if (Schema::hasTable('notificaciones_programadas')) return;
        Schema::create('notificaciones_programadas', function (Blueprint $table) {
            $table->bigIncrements('id_programacion');
            $table->unsignedBigInteger('id_cliente')->nullable()->index();
            $table->string('titulo', 150);
            $table->text('mensaje');
            $table->string('tipo', 30)->default('Informacion');
            $table->dateTime('fecha_programada')->index();
            $table->string('estado', 20)->default('Pendiente')->index();
            $table->unsignedInteger('destinatarios')->default(0);
            $table->dateTime('fecha_envio')->nullable();
            $table->string('ultimo_error', 500)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('notificaciones_programadas');
    }
};

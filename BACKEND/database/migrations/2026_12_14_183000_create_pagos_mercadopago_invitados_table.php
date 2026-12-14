<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('pagos_mercadopago_invitados')) return;
        Schema::create('pagos_mercadopago_invitados', function (Blueprint $table) {
            $table->id();
            $table->uuid('codigo')->unique();
            $table->char('clave_hash', 64);
            $table->unsignedBigInteger('id_membresia')->index();
            $table->string('nombre_plan', 150);
            $table->unsignedInteger('duracion_meses');
            $table->decimal('importe', 12, 2);
            $table->string('referencia', 80)->unique();
            $table->string('preferencia_id', 180)->nullable();
            $table->text('url_pago')->nullable();
            $table->string('id_pago_mp', 80)->nullable()->unique();
            $table->string('estado', 30)->default('Pendiente')->index();
            $table->unsignedBigInteger('id_cliente')->nullable()->index();
            $table->unsignedBigInteger('id_pago')->nullable()->unique();
            $table->dateTime('confirmado_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pagos_mercadopago_invitados');
    }
};

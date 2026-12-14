<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        if (Schema::hasTable('pagos_mercadopago_productos')) return;
        Schema::create('pagos_mercadopago_productos', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('id_soporte')->unique();
            $table->unsignedBigInteger('id_cliente')->index();
            $table->string('external_reference', 80)->unique();
            $table->string('preferencia_id', 180)->nullable();
            $table->text('init_point')->nullable();
            $table->string('pago_id', 80)->nullable()->unique();
            $table->string('estado', 30)->default('PENDIENTE');
            $table->decimal('importe', 12, 2);
            $table->string('moneda', 3)->default('PEN');
            $table->dateTime('confirmado_at')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void {
        Schema::dropIfExists('pagos_mercadopago_productos');
    }
};

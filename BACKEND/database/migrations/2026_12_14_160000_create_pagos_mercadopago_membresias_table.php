<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        if (Schema::hasTable('pagos_mercadopago_membresias')) return;
        Schema::create('pagos_mercadopago_membresias', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('id_pago')->unique();
            $table->unsignedBigInteger('id_cliente')->index();
            $table->string('referencia', 80)->unique();
            $table->string('preferencia_id', 180)->nullable();
            $table->text('url_pago')->nullable();
            $table->string('id_pago_mp', 80)->nullable()->unique();
            $table->decimal('importe', 12, 2);
            $table->string('estado', 30)->default('Pendiente');
            $table->dateTime('confirmado_at')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void {
        Schema::dropIfExists('pagos_mercadopago_membresias');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('mediciones_cliente')) return;
        Schema::create('mediciones_cliente', function (Blueprint $table) {
            $table->bigIncrements('id_medicion');
            $table->unsignedBigInteger('id_cliente');
            $table->date('fecha');
            $table->decimal('peso', 6, 2)->nullable();
            $table->decimal('grasa', 5, 2)->nullable();
            $table->decimal('cintura', 6, 2)->nullable();
            $table->decimal('brazo', 6, 2)->nullable();
            $table->timestamps();
            $table->index(['id_cliente', 'fecha'], 'mediciones_socio_fecha_idx');
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('mediciones_cliente');
    }
};

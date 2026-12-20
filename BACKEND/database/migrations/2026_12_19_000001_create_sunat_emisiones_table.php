<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sunat_emisiones', function (Blueprint $table) {
            $table->id();
            $table->string('modo', 12);
            $table->string('origen', 8);
            $table->unsignedBigInteger('origen_id');
            $table->unsignedBigInteger('usuario_id');
            $table->string('ruc', 11);
            $table->string('tipo', 2);
            $table->string('serie', 4);
            $table->unsignedInteger('correlativo');
            $table->string('estado', 16);
            $table->string('codigo', 20)->nullable();
            $table->text('mensaje')->nullable();
            $table->json('datos');
            $table->longText('xml');
            $table->longText('cdr_base64')->nullable();
            $table->timestamps();
            $table->unique(['modo', 'origen', 'origen_id'], 'sunat_operacion');
            $table->unique(['modo', 'ruc', 'serie', 'correlativo'], 'sunat_numero');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sunat_emisiones');
    }
};

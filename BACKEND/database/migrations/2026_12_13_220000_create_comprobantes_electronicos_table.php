<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('comprobantes_electronicos')) {
            return;
        }
        Schema::create('comprobantes_electronicos', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('id_pago')->unique();
            $table->string('tipo_documento', 2)->default('03');
            $table->string('serie', 4);
            $table->unsignedBigInteger('correlativo');
            $table->dateTime('fecha_emision');
            $table->string('ruc_emisor', 11);
            $table->string('razon_social_emisor', 200);
            $table->string('direccion_emisor', 255)->nullable();
            $table->string('documento_adquirente_tipo', 2)->nullable();
            $table->string('documento_adquirente_numero', 20)->nullable();
            $table->string('nombre_adquirente', 200)->nullable();
            $table->decimal('total', 12, 2);
            $table->decimal('operaciones_gravadas', 12, 2)->nullable();
            $table->decimal('igv', 12, 2)->nullable();
            $table->decimal('operaciones_exoneradas', 12, 2)->nullable();
            $table->decimal('operaciones_inafectas', 12, 2)->nullable();
            $table->string('moneda', 3)->default('PEN');
            $table->string('estado_sunat', 24);
            $table->string('cdr_codigo', 20)->nullable();
            $table->text('cdr_descripcion')->nullable();
            $table->string('valor_resumen', 180)->nullable();
            $table->text('qr_texto')->nullable();
            $table->string('proveedor_emision', 120)->nullable();
            $table->string('referencia_proveedor', 150)->nullable();
            $table->timestamp('verificado_sunat_at')->nullable();
            $table->timestamps();
            $table->unique(['ruc_emisor', 'serie', 'correlativo'], 'cpe_emisor_serie_numero_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comprobantes_electronicos');
    }
};

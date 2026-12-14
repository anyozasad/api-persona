<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        if (Schema::hasTable('comprobantes_electronicos_ventas')) return;
        Schema::create('comprobantes_electronicos_ventas', function (Blueprint $table) {
            $table->id();
            // Nunca se crea un CPE por enviar un pedido; solo ventas ya cobradas.
            $table->unsignedBigInteger('id_venta')->unique();
            $table->string('tipo_documento', 2)->default('03');
            $table->string('serie', 4);
            $table->unsignedBigInteger('correlativo');
            $table->dateTime('fecha_emision');
            $table->string('ruc_emisor', 11);
            $table->string('razon_social_emisor', 200);
            $table->string('direccion_emisor', 255)->nullable();
            $table->string('tipo_documento_cliente', 2)->nullable();
            $table->string('numero_documento_cliente', 20)->nullable();
            $table->string('nombre_cliente', 200)->nullable();
            $table->decimal('total', 12, 2);
            $table->decimal('operaciones_gravadas', 12, 2)->nullable();
            $table->decimal('igv', 12, 2)->nullable();
            $table->decimal('operaciones_inafectas', 12, 2)->nullable();
            $table->decimal('operaciones_exoneradas', 12, 2)->nullable();
            $table->string('moneda', 3)->default('PEN');
            $table->string('estado_sunat', 25);
            $table->string('cdr_codigo', 20)->nullable();
            $table->text('cdr_descripcion')->nullable();
            $table->string('valor_resumen', 180)->nullable();
            $table->text('qr_texto')->nullable();
            $table->string('proveedor_emision', 120)->nullable();
            $table->string('referencia_proveedor', 180)->nullable();
            $table->timestamp('verificado_sunat_at')->nullable();
            $table->timestamps();
            $table->unique(['ruc_emisor','serie','correlativo'], 'venta_cpe_numero_unico');
        });
    }

    public function down(): void {
        Schema::dropIfExists('comprobantes_electronicos_ventas');
    }
};

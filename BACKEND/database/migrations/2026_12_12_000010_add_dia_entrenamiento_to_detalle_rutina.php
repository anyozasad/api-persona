<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('detalle_rutina')) return;
        if (Schema::hasColumn('detalle_rutina', 'dia_entrenamiento')) return;

        Schema::table('detalle_rutina', function (Blueprint $table): void {
            $table->string('dia_entrenamiento', 12)->nullable();
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('detalle_rutina')) return;
        if (!Schema::hasColumn('detalle_rutina', 'dia_entrenamiento')) return;

        Schema::table('detalle_rutina', function (Blueprint $table): void {
            $table->dropColumn('dia_entrenamiento');
        });
    }
};

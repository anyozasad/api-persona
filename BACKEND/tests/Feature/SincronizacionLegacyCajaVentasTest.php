<?php

namespace Tests\Feature;

use App\Console\Commands\ReconciliarEsquemaRealMallqui;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/**
 * Reproduce el aviso del usuario "Datos por sincronizar" sin tocar su XAMPP.
 * La reparación de producción exige primero un respaldo SQL verificado.
 */
class SincronizacionLegacyCajaVentasTest extends TestCase
{
    public function test_una_sincronizacion_preserva_ventas_y_elimina_el_aviso_legacy(): void
    {
        if (!in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            $this->markTestSkipped('Esta prueba requiere MySQL/MariaDB.');
        }

        $anterior = DB::getDefaultConnection();
        $admin = DB::connection($anterior);
        $nombre = 'mallqui_alias_historicos_ci';
        $conexion = 'mallqui_alias_historicos_test';
        $admin->statement('CREATE DATABASE IF NOT EXISTS `'.$nombre.'` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');

        $config = (array) config('database.connections.'.$anterior);
        $config['database'] = $nombre;
        $config['prefix'] = '';
        $config['url'] = null;
        config(['database.connections.'.$conexion => $config]);

        try {
            DB::setDefaultConnection($conexion);
            DB::purge($conexion);

            Schema::create('cajas', function (Blueprint $t) {
                $t->bigIncrements('id');
                $t->unsignedBigInteger('usuario_id')->nullable();
                $t->dateTime('fecha_apertura');
                $t->unsignedBigInteger('id_caja')->nullable();
                $t->unsignedBigInteger('id_usuario_apertura')->nullable();
            });
            Schema::create('ventas', function (Blueprint $t) {
                $t->bigIncrements('id');
                $t->unsignedBigInteger('caja_id');
                $t->dateTime('fecha')->nullable();
                $t->unsignedBigInteger('id_venta')->nullable();
                $t->dateTime('fecha_venta')->nullable();
                $t->decimal('total', 12, 2)->default(0);
            });
            Schema::create('movimientos_caja', function (Blueprint $t) {
                $t->bigIncrements('id');
                $t->unsignedBigInteger('caja_id');
                $t->dateTime('fecha_movimiento');
                $t->unsignedBigInteger('id_caja')->nullable();
                $t->unsignedBigInteger('id_movimiento')->nullable();
            });

            // Registros creados por el dashboard antiguo: las columnas nuevas
            // se agregaron después y quedaron NULL.
            $caja = DB::table('cajas')->insertGetId([
                'usuario_id' => 7,
                'fecha_apertura' => '2026-11-29 08:00:00',
            ]);
            $venta = DB::table('ventas')->insertGetId([
                'caja_id' => $caja,
                'fecha' => '2026-11-30 10:15:00',
                'total' => 311.00,
            ]);
            $movimiento = DB::table('movimientos_caja')->insertGetId([
                'caja_id' => $caja,
                'fecha_movimiento' => '2026-11-30 10:16:00',
            ]);

            $faltantes = ReconciliarEsquemaRealMallqui::integridadCatalogoPendiente();
            $this->assertEqualsCanonicalizing([
                'integridad:cajas', 'integridad:ventas', 'integridad:movimientos_caja'
            ], $faltantes);

            DB::transaction(static function (): void {
                ReconciliarEsquemaRealMallqui::sincronizarAliasesLegados();
            });

            $this->assertSame([], ReconciliarEsquemaRealMallqui::integridadCatalogoPendiente());
            $this->assertSame($caja, (int) DB::table('cajas')->value('id_caja'));
            $this->assertSame(7, (int) DB::table('cajas')->value('id_usuario_apertura'));
            $this->assertSame($venta, (int) DB::table('ventas')->value('id_venta'));
            $this->assertSame('2026-11-30 10:15:00', DB::table('ventas')->value('fecha_venta'));
            $this->assertSame($movimiento, (int) DB::table('movimientos_caja')->value('id_movimiento'));
            $this->assertSame($caja, (int) DB::table('movimientos_caja')->value('id_caja'));
            $this->assertSame(311.0, (float) DB::table('ventas')->value('total'));

            // Dos clics o dos verificaciones no duplican ni alteran ventas.
            ReconciliarEsquemaRealMallqui::sincronizarAliasesLegados();
            $this->assertSame([], ReconciliarEsquemaRealMallqui::integridadCatalogoPendiente());
            $this->assertSame(1, DB::table('cajas')->count());
            $this->assertSame(1, DB::table('ventas')->count());
            $this->assertSame(1, DB::table('movimientos_caja')->count());

            // Los NULL originales no requieren copiar un dato inexistente.
            DB::table('ventas')->where('id', $venta)->update([
                'fecha' => null, 'fecha_venta' => null,
            ]);
            $this->assertSame([], ReconciliarEsquemaRealMallqui::integridadCatalogoPendiente());
        } finally {
            DB::setDefaultConnection($anterior);
            DB::disconnect($conexion);
            $admin->statement('DROP DATABASE IF EXISTS `'.$nombre.'`');
        }
    }
}

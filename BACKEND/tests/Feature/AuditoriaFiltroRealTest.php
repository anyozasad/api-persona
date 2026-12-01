<?php

namespace Tests\Feature;

use App\Http\Controllers\AuditoriaController;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class AuditoriaFiltroRealTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Schema::dropIfExists('auditorias');
        Schema::create('auditorias', function (Blueprint $table) {
            $table->id('id_auditoria');
            $table->unsignedBigInteger('id_usuario')->nullable();
            $table->string('usuario')->nullable();
            $table->string('rol')->nullable();
            $table->string('metodo', 10);
            $table->string('ruta');
            $table->string('ip')->nullable();
            $table->unsignedSmallInteger('status')->nullable();
            $table->dateTime('fecha');
        });
    }

    protected function tearDown(): void
    {
        Schema::dropIfExists('auditorias');
        parent::tearDown();
    }

    public function test_cambios_y_errores_no_quedan_ocultos_tras_mil_consultas_get(): void
    {
        $ahora = now();
        DB::table('auditorias')->insert([
            ['usuario' => 'admin', 'metodo' => 'POST', 'ruta' => 'api/clientes',
             'status' => 201, 'fecha' => $ahora->copy()->subHour()],
            ['usuario' => 'admin', 'metodo' => 'GET', 'ruta' => 'api/configuracion',
             'status' => 503, 'fecha' => $ahora->copy()->subMinutes(30)],
        ]);

        $consultas = [];
        for ($i=0; $i<1003; $i++) {
            $consultas[] = [
                'usuario' => 'admin',
                'metodo' => 'GET',
                'ruta' => 'api/configuracion',
                'status' => 200,
                'fecha' => $ahora,
            ];
        }
        foreach (array_chunk($consultas, 200) as $bloque) {
            DB::table('auditorias')->insert($bloque);
        }

        $controller = new AuditoriaController();
        $todos = $controller->index(Request::create('/api/auditorias', 'GET'))->getData(true);
        $this->assertCount(1000, $todos);
        $this->assertEquals('GET', $todos[0]['metodo']);

        $importantes = $controller->index(
            Request::create('/api/auditorias?solo_importantes=1', 'GET')
        )->getData(true);

        $this->assertCount(2, $importantes);
        $this->assertSame(['GET','POST'], array_column($importantes, 'metodo'));
        $this->assertSame([503,201], array_column($importantes, 'status'));
    }
}

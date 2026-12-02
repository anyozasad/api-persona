<?php

namespace Tests\Feature;

use App\Http\Controllers\ReservaController;
use App\Models\Usuario;
use Carbon\Carbon;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class ReservaClienteFlowTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        foreach (['reservas','clases','cliente_membresia','membresias','usuarios','clientes'] as $tabla) {
            Schema::dropIfExists($tabla);
        }

        Schema::create('clientes', function (Blueprint $table) {
            $table->id('id_cliente');
            $table->string('dni')->unique();
            $table->string('nombres');
            $table->string('apellidos');
            $table->string('estado')->default('Activo');
        });

        Schema::create('usuarios', function (Blueprint $table) {
            $table->id('id_usuario');
            $table->string('nombre_usuario')->unique();
            $table->string('contrasena');
            $table->string('nombres');
            $table->string('apellidos');
            $table->string('dni')->unique();
            $table->string('correo')->nullable();
            $table->string('rol');
            $table->string('estado')->default('Activo');
            $table->unsignedBigInteger('id_cliente')->nullable();
            $table->unsignedBigInteger('id_entrenador')->nullable();
            $table->dateTime('fecha_registro')->nullable();
        });

        Schema::create('membresias', function (Blueprint $table) {
            $table->id('id_membresia');
            $table->string('nombre');
            $table->unsignedInteger('duracion_meses');
            $table->decimal('precio', 10, 2);
            $table->json('beneficios')->nullable();
            $table->boolean('permite_reservas')->default(true);
            $table->string('estado')->default('Activo');
        });

        Schema::create('cliente_membresia', function (Blueprint $table) {
            $table->id('id_cliente_membresia');
            $table->unsignedBigInteger('id_cliente');
            $table->unsignedBigInteger('id_membresia');
            $table->date('fecha_inicio');
            $table->date('fecha_fin');
            $table->string('estado');
        });

        Schema::create('clases', function (Blueprint $table) {
            $table->id('id_clase');
            $table->unsignedBigInteger('id_entrenador')->nullable();
            $table->string('nombre');
            $table->text('descripcion')->nullable();
            $table->string('dia_semana')->nullable();
            $table->time('hora_inicio');
            $table->time('hora_fin');
            $table->unsignedInteger('cupo_maximo');
            $table->string('estado');
        });

        Schema::create('reservas', function (Blueprint $table) {
            $table->id('id_reserva');
            $table->unsignedBigInteger('id_cliente');
            $table->unsignedBigInteger('id_clase');
            $table->date('fecha_clase');
            $table->dateTime('fecha_reserva');
            $table->string('estado');
        });

        DB::table('clientes')->insert([
            'id_cliente' => 1,
            'dni' => '70000002',
            'nombres' => 'Cliente',
            'apellidos' => 'Reserva',
            'estado' => 'Activo',
        ]);

        DB::table('usuarios')->insert([
            'id_usuario' => 1,
            'nombre_usuario' => 'cliente.reserva',
            'contrasena' => bcrypt('Password123'),
            'nombres' => 'Cliente',
            'apellidos' => 'Reserva',
            'dni' => '70000002',
            'correo' => 'reserva@test.local',
            'rol' => 'Cliente',
            'estado' => 'Activo',
            'id_cliente' => 1,
            'fecha_registro' => now(),
        ]);

        DB::table('clases')->insert([
            'id_clase' => 1,
            'id_entrenador' => null,
            'nombre' => 'Funcional',
            'dia_semana' => 'Lunes',
            'hora_inicio' => '18:00:00',
            'hora_fin' => '19:00:00',
            'cupo_maximo' => 10,
            'estado' => 'Activo',
        ]);
    }

    public function test_clases_contabilizan_las_reservas_confirmadas_y_no_las_canceladas(): void
    {
        // Es el mismo listado que utiliza el usuario; el entrenador también
        // debe mostrar el mismo cupo real cuando una reserva fue confirmada.
        DB::table('reservas')->insert([
            [
                'id_reserva' => 21, 'id_cliente' => 1, 'id_clase' => 1,
                'fecha_clase' => today()->addDays(1)->toDateString(),
                'fecha_reserva' => now(), 'estado' => 'Reservada',
            ],
            [
                'id_reserva' => 22, 'id_cliente' => 1, 'id_clase' => 1,
                'fecha_clase' => today()->addDays(1)->toDateString(),
                'fecha_reserva' => now(), 'estado' => 'Confirmada',
            ],
            [
                'id_reserva' => 23, 'id_cliente' => 1, 'id_clase' => 1,
                'fecha_clase' => today()->addDays(1)->toDateString(),
                'fecha_reserva' => now(), 'estado' => 'Cancelada',
            ],
        ]);

        $this->actingAs(Usuario::findOrFail(1), 'sanctum');
        $this->getJson('/api/clases')
            ->assertOk()
            ->assertJsonPath('0.id_clase', 1)
            ->assertJsonPath('0.reservas_activas', 2);
    }

    public function test_cliente_sin_membresia_no_puede_reservar(): void
    {
        $this->expectException(ValidationException::class);
        $this->reservar();
    }

    public function test_plan_sin_beneficio_de_reserva_bloquea_la_clase(): void
    {
        $this->crearMembresia(false);

        $this->expectException(ValidationException::class);
        $this->reservar();
    }

    public function test_cliente_con_plan_valido_puede_reservar_y_no_duplica(): void
    {
        $this->crearMembresia(true);

        $primera = $this->reservar();

        $this->assertSame(201, $primera->getStatusCode());
        $this->assertDatabaseCount('reservas', 1);

        try {
            $this->reservar();
            $this->fail('La segunda reserva duplicada debió ser rechazada.');
        } catch (ValidationException $e) {
            $this->assertDatabaseCount('reservas', 1);
        }
    }

    public function test_reserva_cancelada_no_se_puede_marcar_como_asistida(): void
    {
        $this->crearMembresia(true);
        $this->reservar();

        $respuesta = $this->cambiarEstadoReserva(1, 'Cancelada');
        $this->assertSame(200, $respuesta->getStatusCode());
        $this->assertDatabaseHas('reservas', ['id_reserva' => 1, 'estado' => 'Cancelada']);

        // Los reintentos con el mismo estado son idempotentes.
        $repetida = $this->cambiarEstadoReserva(1, 'Cancelada');
        $this->assertSame(200, $repetida->getStatusCode());
        $this->assertDatabaseCount('reservas', 1);

        try {
            $this->cambiarEstadoReserva(1, 'Asistio');
            $this->fail('Una reserva cancelada no debe quedar como asistida.');
        } catch (ValidationException $e) {
            $this->assertDatabaseHas('reservas', ['id_reserva' => 1, 'estado' => 'Cancelada']);
        }
    }

    public function test_reserva_marcada_como_asistida_no_puede_volver_a_reservada(): void
    {
        $this->crearMembresia(true);
        $this->reservar();

        $respuesta = $this->cambiarEstadoReserva(1, 'Asistio');
        $this->assertSame(200, $respuesta->getStatusCode());

        try {
            $this->cambiarEstadoReserva(1, 'Reservada');
            $this->fail('Una asistencia finalizada no debe reabrirse como reservada.');
        } catch (ValidationException $e) {
            $this->assertDatabaseHas('reservas', ['id_reserva' => 1, 'estado' => 'Asistio']);
        }
    }

    public function test_dashboard_puede_registrar_editar_y_cancelar_reserva_sin_borrar_historial(): void
    {
        $this->crearMembresia(true);
        $primeraFecha = Carbon::now()->next(Carbon::MONDAY)->toDateString();
        $otraFecha = Carbon::now()->next(Carbon::MONDAY)->addWeek()->toDateString();
        $controller = app(ReservaController::class);
        $usuario = Usuario::findOrFail(1);

        $crear = Request::create('/api/reservas', 'POST', [
            'id_cliente' => 1, 'id_clase' => 1, 'fecha_clase' => $primeraFecha,
        ]);
        $crear->setUserResolver(fn () => $usuario);

        $respuesta = $controller->registrarDesdeAdmin($crear);
        $this->assertSame(201, $respuesta->getStatusCode());
        $this->assertDatabaseCount('reservas', 1);

        try {
            $controller->registrarDesdeAdmin($crear);
            $this->fail('La misma reserva no debe duplicarse al registrar dos veces.');
        } catch (ValidationException $e) {
            $this->assertDatabaseCount('reservas', 1);
        }

        $editar = Request::create('/api/reservas/1', 'PUT', [
            'id_cliente' => 1, 'id_clase' => 1, 'fecha_clase' => $otraFecha,
        ]);
        $editar->setUserResolver(fn () => $usuario);
        $respuestaEdicion = $controller->actualizarDesdeAdmin($editar, '1');

        $this->assertSame(200, $respuestaEdicion->getStatusCode());
        $this->assertDatabaseHas('reservas', [
            'id_reserva' => 1, 'fecha_clase' => $otraFecha, 'estado' => 'Reservada',
        ]);

        $borrar = Request::create('/api/reservas/1', 'DELETE');
        $borrar->setUserResolver(fn () => $usuario);
        $respuestaCancelacion = $controller->eliminarDesdeAdmin($borrar, '1');

        $this->assertSame(200, $respuestaCancelacion->getStatusCode());
        $this->assertDatabaseHas('reservas', ['id_reserva' => 1, 'estado' => 'Cancelada']);
        $this->assertDatabaseCount('reservas', 1);
    }

    public function test_dashboard_rechaza_martes_para_clase_de_miercoles_sin_escribir_en_mysql(): void
    {
        $this->crearMembresia(true);
        DB::table('clases')->where('id_clase', 1)->update(['dia_semana' => 'Miércoles']);
        $fechaMartes = Carbon::now()->next(Carbon::TUESDAY)->toDateString();

        $request = Request::create('/api/reservas', 'POST', [
            'id_cliente' => 1, 'id_clase' => 1, 'fecha_clase' => $fechaMartes,
        ]);
        $request->setUserResolver(fn () => Usuario::findOrFail(1));

        try {
            app(ReservaController::class)->registrarDesdeAdmin($request);
            $this->fail('Una reserva de martes no debe guardarse para una clase de miércoles.');
        } catch (ValidationException $e) {
            $this->assertStringContainsString('Miércoles', $e->errors()['fecha_clase'][0]);
            $this->assertDatabaseCount('reservas', 0);
        }
    }

    public function test_dashboard_guarda_y_vuelve_a_leer_la_reserva_de_mysql(): void
    {
        $this->crearMembresia(true);
        $fecha = Carbon::now()->next(Carbon::MONDAY)->toDateString();
        $usuario = Usuario::findOrFail(1);

        $request = Request::create('/api/reservas', 'POST', [
            'id_cliente' => 1, 'id_clase' => 1, 'fecha_clase' => $fecha,
        ]);
        $request->setUserResolver(fn () => $usuario);

        $creada = app(ReservaController::class)->registrarDesdeAdmin($request);
        $this->assertSame(201, $creada->getStatusCode());
        $this->assertDatabaseHas('reservas', [
            'id_cliente' => 1, 'id_clase' => 1,
            'fecha_clase' => $fecha, 'estado' => 'Reservada',
        ]);

        $consulta = Request::create('/api/reservas', 'GET');
        $consulta->setUserResolver(fn () => $usuario);
        $lista = app(ReservaController::class)->index($consulta);
        $this->assertSame(200, $lista->getStatusCode());
        $filas = json_decode($lista->getContent(), true);
        $this->assertCount(1, $filas);
        $this->assertSame('Reservada', $filas[0]['estado']);
        $this->assertSame($fecha, substr($filas[0]['fecha_clase'], 0, 10));
    }

    public function test_no_inventa_cero_reservas_si_falta_la_tabla_mysql(): void
    {
        Schema::dropIfExists('reservas');
        $consulta = Request::create('/api/reservas', 'GET');
        $consulta->setUserResolver(fn () => Usuario::findOrFail(1));

        $respuesta = app(ReservaController::class)->index($consulta);
        $this->assertSame(503, $respuesta->getStatusCode());
        $this->assertSame('TABLA_MODULO_AUSENTE',
            json_decode($respuesta->getContent(), true)['codigo']);
    }

    public function test_dashboard_no_registra_reservas_sin_membresia(): void
    {
        $request = Request::create('/api/reservas', 'POST', [
            'id_cliente' => 1,
            'id_clase' => 1,
            'fecha_clase' => Carbon::now()->next(Carbon::MONDAY)->toDateString(),
        ]);
        $request->setUserResolver(fn () => Usuario::findOrFail(1));

        $this->expectException(ValidationException::class);
        app(ReservaController::class)->registrarDesdeAdmin($request);
    }

    public function test_socio_reprograma_misma_reserva_sin_duplicarla_y_libera_su_cupo_anterior(): void
    {
        $this->crearMembresia(true);
        $reservada = $this->reservar();
        $id = (int) $reservada->getData(true)['reserva']['id_reserva'];
        $origen = Carbon::now()->next(Carbon::MONDAY)->toDateString();
        $destino = Carbon::parse($origen)->addWeek()->toDateString();

        $this->actingAs(Usuario::findOrFail(1), 'sanctum');
        $this->patchJson('/api/mi-cuenta/reservas/'.$id.'/reprogramar', [
            'fecha_clase' => $destino,
        ])->assertOk()
          ->assertJsonPath('reserva.id_reserva', $id)
          ->assertJsonPath('reserva.estado', 'Reservada');

        $this->assertDatabaseCount('reservas', 1);
        $this->assertDatabaseHas('reservas', [
            'id_reserva' => $id, 'fecha_clase' => $destino, 'estado' => 'Reservada',
        ]);
        $this->assertDatabaseMissing('reservas', [
            'id_reserva' => $id, 'fecha_clase' => $origen,
        ]);
    }

    public function test_reprogramacion_rechaza_fecha_invalida_y_no_modifica_reserva(): void
    {
        $this->crearMembresia(true);
        $reservada = $this->reservar();
        $id = (int) $reservada->getData(true)['reserva']['id_reserva'];
        $origen = Carbon::now()->next(Carbon::MONDAY)->toDateString();

        $this->actingAs(Usuario::findOrFail(1), 'sanctum');
        $this->patchJson('/api/mi-cuenta/reservas/'.$id.'/reprogramar', [
            'fecha_clase' => Carbon::parse($origen)->addDay()->toDateString(),
        ])->assertUnprocessable();

        $this->assertDatabaseHas('reservas', [
            'id_reserva' => $id, 'fecha_clase' => $origen,
        ]);
        $this->assertDatabaseCount('reservas', 1);
    }

    public function test_socio_no_puede_reprogramar_reserva_ajena(): void
    {
        $this->crearMembresia(true);
        $reservada = $this->reservar();
        $id = (int) $reservada->getData(true)['reserva']['id_reserva'];
        DB::table('reservas')->where('id_reserva', $id)->update(['id_cliente' => 99]);

        $this->actingAs(Usuario::findOrFail(1), 'sanctum');
        $this->patchJson('/api/mi-cuenta/reservas/'.$id.'/reprogramar', [
            'fecha_clase' => Carbon::now()->next(Carbon::MONDAY)->addWeek()->toDateString(),
        ])->assertNotFound();
    }

    private function cambiarEstadoReserva(int $id, string $estado)
    {
        $request = Request::create('/api/reservas/'.$id.'/estado', 'PUT', [
            'estado' => $estado,
        ]);
        // Se prueba la lógica del controlador; los permisos se comprueban
        // separadamente con middleware en las pruebas de seguridad.
        $request->setUserResolver(fn () => Usuario::findOrFail(1));

        return app(ReservaController::class)->cambiarEstado($request, (string) $id);
    }

    private function reservar()
    {
        $fecha = Carbon::now()->next(Carbon::MONDAY)->toDateString();

        $request = Request::create('/api/mi-cuenta/reservas', 'POST', [
            'id_clase' => 1,
            'fecha_clase' => $fecha,
        ]);

        $usuario = Usuario::findOrFail(1);
        $request->setUserResolver(fn () => $usuario);

        return app(ReservaController::class)->reservar($request);
    }

    private function crearMembresia(bool $permiteReservas): void
    {
        DB::table('membresias')->insert([
            'id_membresia' => 1,
            'nombre' => 'Plan prueba',
            'duracion_meses' => 1,
            'precio' => 100,
            'beneficios' => json_encode(['Acceso al gimnasio']),
            'permite_reservas' => $permiteReservas,
            'estado' => 'Activo',
        ]);

        DB::table('cliente_membresia')->insert([
            'id_cliente_membresia' => 1,
            'id_cliente' => 1,
            'id_membresia' => 1,
            'fecha_inicio' => today()->toDateString(),
            'fecha_fin' => today()->addMonths(2)->toDateString(),
            'estado' => 'Activo',
        ]);
    }
}

<?php

namespace Tests\Feature;

use App\Http\Middleware\AuditLogMiddleware;
use App\Support\CompatibilidadRutinasLegacy;
use App\Console\Commands\ReconciliarEsquemaRealMallqui;
use App\Models\Usuario;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PortalEntrenadorFlowTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware(AuditLogMiddleware::class);

        foreach (['solicitudes_soporte','detalle_rutina','reservas','clases','rutinas','clientes','entrenadores','usuarios'] as $tabla) {
            Schema::dropIfExists($tabla);
        }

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

        Schema::create('entrenadores', function (Blueprint $table) {
            $table->id('id_entrenador');
            $table->string('dni')->unique();
            $table->string('nombres');
            $table->string('apellidos');
            $table->string('telefono')->nullable();
            $table->string('correo')->nullable();
            $table->string('especialidad')->nullable();
            $table->date('fecha_contratacion')->nullable();
            $table->decimal('salario', 10, 2)->nullable();
            $table->string('estado')->default('Activo');
        });

        Schema::create('clientes', function (Blueprint $table) {
            $table->id('id_cliente');
            $table->string('dni')->unique();
            $table->string('nombres');
            $table->string('apellidos');
            $table->string('estado')->default('Activo');
        });

        Schema::create('solicitudes_soporte', function (Blueprint $table) {
            $table->id('id_soporte');
            $table->unsignedBigInteger('id_cliente');
            $table->string('asunto');
            $table->text('mensaje');
            $table->text('respuesta')->nullable();
            $table->string('estado')->default('Pendiente');
            $table->dateTime('fecha');
            $table->dateTime('fecha_respuesta')->nullable();
            $table->timestamps();
        });

        Schema::create('rutinas', function (Blueprint $table) {
            $table->id('id_rutina');
            $table->unsignedBigInteger('id_cliente');
            $table->unsignedBigInteger('id_entrenador');
            $table->string('nombre_rutina');
            $table->string('objetivo')->nullable();
            $table->text('descripcion')->nullable();
            $table->date('fecha_inicio');
            $table->date('fecha_fin')->nullable();
            $table->string('estado')->default('Activo');
        });

        Schema::create('detalle_rutina', function (Blueprint $table) {
            $table->id('id_detalle_rutina');
            $table->unsignedBigInteger('id_rutina');
            $table->string('ejercicio');
            $table->unsignedInteger('series')->nullable();
            $table->unsignedInteger('repeticiones')->nullable();
            $table->decimal('peso', 8, 2)->nullable();
            $table->decimal('peso_recomendado', 8, 2)->nullable();
            $table->unsignedInteger('descanso_segundos')->nullable();
            $table->text('indicaciones')->nullable();
            $table->text('observaciones')->nullable();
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

        DB::table('entrenadores')->insert([
            'id_entrenador' => 1,
            'dni' => '75555551',
            'nombres' => 'Entrenador',
            'apellidos' => 'Principal',
            'especialidad' => 'Entrenamiento funcional',
            'estado' => 'Activo',
        ]);

        DB::table('clientes')->insert([
            'id_cliente' => 1,
            'dni' => '70000041',
            'nombres' => 'Socio',
            'apellidos' => 'Rutina',
            'estado' => 'Activo',
        ]);

        DB::table('usuarios')->insert([
            'id_usuario' => 1,
            'nombre_usuario' => 'entrenador.principal',
            'contrasena' => bcrypt('Password123'),
            'nombres' => 'Entrenador',
            'apellidos' => 'Principal',
            'dni' => '75555551',
            'correo' => 'entrenador@mallqui.test',
            'rol' => 'Entrenador',
            'estado' => 'Activo',
            'id_entrenador' => 1,
            'fecha_registro' => now(),
        ]);

        DB::table('rutinas')->insert([
            'id_rutina' => 1,
            'id_cliente' => 1,
            'id_entrenador' => 1,
            'nombre_rutina' => 'Rutina fuerza',
            'objetivo' => 'Fuerza',
            'fecha_inicio' => today()->toDateString(),
            'fecha_fin' => today()->addMonth()->toDateString(),
            'estado' => 'Activo',
        ]);

        DB::table('detalle_rutina')->insert([
            'id_detalle_rutina' => 1,
            'id_rutina' => 1,
            'ejercicio' => 'Sentadilla',
            'series' => 4,
            'repeticiones' => 10,
            'peso' => 20,
            'descanso_segundos' => 60,
            'indicaciones' => 'Técnica controlada',
        ]);

        DB::table('clases')->insert([
            'id_clase' => 1,
            'id_entrenador' => 1,
            'nombre' => 'Funcional',
            'dia_semana' => 'Lunes',
            'hora_inicio' => '18:00:00',
            'hora_fin' => '19:00:00',
            'cupo_maximo' => 12,
            'estado' => 'Activo',
        ]);

        DB::table('reservas')->insert([
            'id_reserva' => 1,
            'id_cliente' => 1,
            'id_clase' => 1,
            'fecha_clase' => today()->toDateString(),
            'fecha_reserva' => now(),
            'estado' => 'Reservada',
        ]);

        $this->actingAs(Usuario::findOrFail(1), 'sanctum');
    }

    public function test_resumen_del_entrenador_refleja_clientes_rutinas_clases_y_reservas(): void
    {
        $this->getJson('/api/mi-entrenador/resumen')
            ->assertOk()
            ->assertJsonPath('entrenador.id_entrenador', 1)
            ->assertJsonPath('clientes', 1)
            ->assertJsonPath('rutinas_activas', 1)
            ->assertJsonPath('clases_activas', 1)
            ->assertJsonPath('reservas_hoy', 1);
    }

    public function test_entrenador_ve_clientes_sin_datos_privados_innecesarios(): void
    {
        $cliente = $this->getJson('/api/mi-entrenador/clientes')
            ->assertOk()
            ->assertJsonCount(1)
            ->json('0');

        $this->assertSame('70000041', $cliente['dni']);
        $this->assertArrayNotHasKey('correo', $cliente);
        $this->assertArrayNotHasKey('telefono', $cliente);
        $this->assertCount(1, $cliente['rutinas']);
    }

    public function test_entrenador_sigue_usando_socios_y_publica_rutinas_si_falta_tabla_de_solicitudes(): void
    {
        // Compatibilidad XAMPP: el dashboard no debe caer con error 503 por
        // una migración secundaria, aunque se necesite aplicar la migración.
        Schema::dropIfExists('solicitudes_soporte');

        $this->getJson('/api/mi-entrenador/clientes')
            ->assertOk()->assertJsonCount(1)
            ->assertJsonPath('0.id_cliente', 1)
            ->assertJsonPath('0.solicitud_rutina', null);

        $this->postJson('/api/rutinas', [
            'id_cliente' => 1,
            'nombre_rutina' => 'Rutina sin dependencia del soporte',
            'fecha_inicio' => today()->toDateString(),
            'estado' => 'Activo',
            'detalles' => [[
                'ejercicio' => 'Sentadilla guiada',
                'series' => 3,
                'repeticiones' => 12,
            ]],
        ])->assertCreated()->assertJsonPath('estado', 'Activo');
    }

    public function test_solicitud_rutina_del_socio_llega_al_entrenador_y_se_responde_al_publicar(): void
    {
        DB::table('solicitudes_soporte')->insert([
            'id_soporte'=>1,'id_cliente'=>1,
            'asunto'=>'Solicitud de rutina - Cardiovascular',
            'mensaje'=>'Nivel: Principiante. Objetivo: Cardiovascular. Tipo: Aeróbico.',
            'estado'=>'Pendiente','fecha'=>now(),
            'created_at'=>now(),'updated_at'=>now(),
        ]);

        $this->getJson('/api/mi-entrenador/clientes')
            ->assertOk()
            ->assertJsonPath('0.solicitud_rutina.asunto', 'Solicitud de rutina - Cardiovascular')
            ->assertJsonPath('0.solicitud_rutina.estado', 'Pendiente');

        $borrador=$this->postJson('/api/rutinas', [
            'id_cliente'=>1,'nombre_rutina'=>'Cardio inicial',
            'fecha_inicio'=>today()->toDateString(),'estado'=>'Inactivo',
        ])->assertCreated()->json();
        $id=(int)$borrador['id_rutina'];
        $this->assertDatabaseHas('solicitudes_soporte', [
            'id_soporte'=>1,'estado'=>'Pendiente',
        ]);
        $this->postJson('/api/detalle-rutinas', [
            'id_rutina'=>$id,'ejercicio'=>'Caminata',
            'series'=>3,'repeticiones'=>15,
        ])->assertCreated();
        $this->putJson('/api/rutinas/'.$id, ['estado'=>'Activo'])
            ->assertOk()->assertJsonPath('estado','Activo');

        $this->assertDatabaseHas('solicitudes_soporte', [
            'id_soporte'=>1,'estado'=>'Respondido',
        ]);
        $this->getJson('/api/mi-entrenador/clientes')
            ->assertOk()->assertJsonPath('0.solicitud_rutina', null);
    }

    public function test_entrenador_ve_sus_rutinas_clases_y_reservas(): void
    {
        $this->getJson('/api/mi-entrenador/rutinas')
            ->assertOk()
            ->assertJsonPath('0.nombre_rutina', 'Rutina fuerza')
            ->assertJsonPath('0.detalles.0.ejercicio', 'Sentadilla');

        $this->getJson('/api/mi-entrenador/clases')
            ->assertOk()
            ->assertJsonPath('0.nombre', 'Funcional');

        $this->getJson('/api/mi-entrenador/reservas')
            ->assertOk()
            ->assertJsonPath('0.cliente.dni', '70000041')
            ->assertJsonPath('0.clase.nombre', 'Funcional');
    }
    public function test_entrenador_crea_rutina_y_conserva_historial_anterior(): void
    {
        $respuesta = $this->postJson('/api/rutinas', [
            'id_cliente' => 1,
            'id_entrenador' => 1,
            'nombre_rutina' => 'Plan resistencia',
            'objetivo' => 'Resistencia',
            'fecha_inicio' => today()->toDateString(),
            'fecha_fin' => today()->addWeeks(4)->toDateString(),
            'estado' => 'Activo',
            'detalles' => [[
                'ejercicio' => 'Plancha',
                'series' => 3,
                'repeticiones' => 10,
                'descanso_segundos' => 60,
            ]],
        ])->assertCreated()->assertJsonPath('id_entrenador', 1);

        $nuevo = (int) $respuesta->json('id_rutina');
        $this->assertGreaterThan(1, $nuevo);
        $this->assertDatabaseHas('rutinas', [
            'id_rutina' => $nuevo,
            'id_cliente' => 1,
            'nombre_rutina' => 'Plan resistencia',
            'estado' => 'Activo',
        ]);
        $this->assertDatabaseHas('rutinas', [
            'id_rutina' => 1,
            'estado' => 'Finalizado',
        ]);
        $this->getJson('/api/mi-entrenador/rutinas')
            ->assertOk()->assertJsonCount(2);
    }

    public function test_entrenador_agrega_edita_y_elimina_un_ejercicio_persistente(): void
    {
        $respuesta = $this->postJson('/api/detalle-rutinas', [
            'id_rutina' => 1,
            'ejercicio' => 'Press de banca',
            'series' => 4,
            'repeticiones' => 8,
            'peso_recomendado' => 25,
            'descanso_segundos' => 90,
            'observaciones' => 'Cuidar la técnica',
        ])->assertCreated()->assertJsonPath('ejercicio', 'Press de banca');

        $id = (int) $respuesta->json('id_detalle_rutina');
        $this->assertDatabaseHas('detalle_rutina', [
            'id_detalle_rutina' => $id,
            'ejercicio' => 'Press de banca',
            'series' => 4,
        ]);

        $this->putJson('/api/detalle-rutinas/'.$id, [
            'series' => 5, 'observaciones' => 'Pausar al bajar',
        ])->assertOk()->assertJsonPath('series', 5);

        $this->assertDatabaseHas('detalle_rutina', [
            'id_detalle_rutina' => $id,
            'series' => 5,
            'observaciones' => 'Pausar al bajar',
        ]);
        $this->deleteJson('/api/detalle-rutinas/'.$id)->assertNoContent();
        $this->assertDatabaseMissing('detalle_rutina', ['id_detalle_rutina' => $id]);
        $this->assertDatabaseHas('rutinas', ['id_rutina' => 1]);
    }

    public function test_entrenador_registra_asistencia_sin_poder_reescribir_historial(): void
    {
        DB::table('reservas')->where('id_reserva', 1)->update([
            'fecha_clase' => today()->subDay()->toDateString(),
        ]);
        $this->putJson('/api/reservas/1/estado', ['estado' => 'Asistio'])
            ->assertOk()->assertJsonPath('reserva.estado', 'Asistio');
        $this->assertDatabaseHas('reservas', [
            'id_reserva' => 1, 'estado' => 'Asistio'
        ]);

        $this->putJson('/api/reservas/1/estado', ['estado' => 'NoAsistio'])
            ->assertUnprocessable()->assertJsonValidationErrors(['estado']);
        $this->assertDatabaseHas('reservas', [
            'id_reserva' => 1, 'estado' => 'Asistio'
        ]);
    }

    public function test_asistencia_guardada_por_el_entrenador_aparece_en_mis_reservas_del_socio(): void
    {
        DB::table('usuarios')->insert([
            'id_usuario' => 2, 'nombre_usuario' => 'cliente.asistencia',
            'contrasena' => bcrypt('Password123'),
            'nombres' => 'Socio', 'apellidos' => 'Rutina',
            'dni' => '70000041', 'correo' => 'socio-asistencia@example.test',
            'rol' => 'Cliente', 'estado' => 'Activo', 'id_cliente' => 1,
            'fecha_registro' => now(),
        ]);
        DB::table('reservas')->where('id_reserva', 1)->update([
            'fecha_clase' => today()->subDay()->toDateString(),
        ]);

        $this->putJson('/api/reservas/1/estado', ['estado' => 'Asistio'])
            ->assertOk()->assertJsonPath('reserva.estado', 'Asistio');
        $this->actingAs(Usuario::findOrFail(2), 'sanctum');
        $this->getJson('/api/mi-cuenta/reservas')
            ->assertOk()
            ->assertJsonPath('0.id_reserva', 1)
            ->assertJsonPath('0.estado', 'Asistio')
            ->assertJsonPath('0.clase.nombre', 'Funcional');
        $this->assertDatabaseHas('reservas', [
            'id_reserva' => 1, 'id_cliente' => 1, 'estado' => 'Asistio',
        ]);
    }

    public function test_no_se_puede_activar_una_rutina_vacia_desde_el_entrenador(): void
    {
        $this->postJson('/api/rutinas', [
            'id_cliente' => 1,
            'nombre_rutina' => 'Rutina sin ejercicios',
            'fecha_inicio' => today()->toDateString(),
            'estado' => 'Activo',
        ])->assertUnprocessable()->assertJsonValidationErrors(['detalles']);

        $this->assertDatabaseHas('rutinas', [
            'id_rutina' => 1,
            'estado' => 'Activo',
        ]);
    }

    public function test_borrador_no_reemplaza_rutina_actual_hasta_activarse_con_ejercicios(): void
    {
        $borrador = $this->postJson('/api/rutinas', [
            'id_cliente' => 1,
            'nombre_rutina' => 'Siguiente etapa',
            'fecha_inicio' => today()->toDateString(),
            'estado' => 'Inactivo',
        ])->assertCreated()->json();

        $id = (int) $borrador['id_rutina'];
        $this->assertDatabaseHas('rutinas', ['id_rutina' => 1, 'estado' => 'Activo']);
        $this->putJson('/api/rutinas/'.$id, ['estado' => 'Activo'])
            ->assertUnprocessable()->assertJsonValidationErrors(['detalles']);

        $this->postJson('/api/detalle-rutinas', [
            'id_rutina' => $id,
            'ejercicio' => 'Remo',
            'series' => 3,
            'repeticiones' => 12,
        ])->assertCreated();
        $this->putJson('/api/rutinas/'.$id, ['estado' => 'Activo'])
            ->assertOk()->assertJsonPath('estado', 'Activo');
        $this->assertDatabaseHas('rutinas', ['id_rutina' => 1, 'estado' => 'Finalizado']);
    }


    public function test_socio_solo_recibe_rutina_publicada_y_no_borradores_del_entrenador(): void
    {
        DB::table('usuarios')->insert([
            'id_usuario'=>2,
            'nombre_usuario'=>'socio.rutina.ci',
            'contrasena'=>bcrypt('Password123'),
            'nombres'=>'Socio','apellidos'=>'Rutina',
            'dni'=>'70000041','rol'=>'Cliente','estado'=>'Activo',
            'id_cliente'=>1,'fecha_registro'=>now(),
        ]);

        $borrador=$this->postJson('/api/rutinas', [
            'id_cliente'=>1,'nombre_rutina'=>'Borrador no publicado',
            'fecha_inicio'=>today()->toDateString(),'estado'=>'Inactivo',
        ])->assertCreated()->json();
        $id=(int)$borrador['id_rutina'];

        $this->actingAs(Usuario::findOrFail(2), 'sanctum');
        $this->getJson('/api/mi-cuenta/rutinas')
            ->assertOk()->assertJsonCount(1)
            ->assertJsonMissing(['nombre_rutina'=>'Borrador no publicado']);

        $this->actingAs(Usuario::findOrFail(1), 'sanctum');
        $this->postJson('/api/detalle-rutinas', [
            'id_rutina'=>$id,'ejercicio'=>'Prensa de piernas',
            'series'=>3,'repeticiones'=>12,
        ])->assertCreated();
        $this->putJson('/api/rutinas/'.$id, ['estado'=>'Activo'])
            ->assertOk()->assertJsonPath('estado','Activo');

        $this->actingAs(Usuario::findOrFail(2), 'sanctum');
        $this->getJson('/api/mi-cuenta/rutinas')
            ->assertOk()->assertJsonCount(2)
            ->assertJsonFragment(['nombre_rutina'=>'Borrador no publicado'])
            ->assertJsonFragment(['ejercicio'=>'Prensa de piernas']);
    }

    public function test_entrenador_no_marca_asistencia_antes_de_comenzar_la_clase(): void
    {
        DB::table('reservas')->where('id_reserva', 1)->update([
            'fecha_clase' => today()->addWeeks(2)->toDateString(),
        ]);
        $this->putJson('/api/reservas/1/estado', ['estado' => 'Asistio'])
            ->assertUnprocessable()->assertJsonValidationErrors(['estado']);
        $this->putJson('/api/reservas/1/estado', ['estado' => 'NoAsistio'])
            ->assertUnprocessable()->assertJsonValidationErrors(['estado']);
        $this->assertDatabaseHas('reservas', ['id_reserva' => 1, 'estado' => 'Reservada']);
    }

    public function test_un_entrenador_no_mueve_el_ultimo_ejercicio_de_un_plan_publicado(): void
    {
        // Una petición manual no puede vaciar la rutina activa de un socio.
        DB::table('rutinas')->insert([
            'id_rutina' => 2,
            'id_cliente' => 1,
            'id_entrenador' => 1,
            'nombre_rutina' => 'Borrador de piernas',
            'fecha_inicio' => today()->toDateString(),
            'estado' => 'Inactivo',
        ]);

        $this->putJson('/api/detalle-rutinas/1', [
            'id_rutina' => 2,
            'ejercicio' => 'Sentadilla movida',
        ])->assertUnprocessable()->assertJsonValidationErrors(['id_rutina']);

        $this->assertDatabaseHas('detalle_rutina', [
            'id_detalle_rutina' => 1,
            'id_rutina' => 1,
            'ejercicio' => 'Sentadilla',
        ]);
        $this->assertDatabaseHas('rutinas', [
            'id_rutina' => 1,
            'estado' => 'Activo',
        ]);
    }

    public function test_no_se_puede_eliminar_el_unico_ejercicio_de_rutina_activa(): void
    {
        $this->deleteJson('/api/detalle-rutinas/1')
            ->assertUnprocessable()->assertJsonValidationErrors(['ejercicio']);
        $this->assertDatabaseHas('detalle_rutina', ['id_detalle_rutina' => 1]);
    }

    public function test_no_puede_reasignar_una_rutina_a_otro_socio_por_error(): void
    {
        DB::table('clientes')->insert([
            'id_cliente' => 2,
            'dni' => '70000042',
            'nombres' => 'Nuevo',
            'apellidos' => 'Socio',
            'estado' => 'Activo',
        ]);
        $this->putJson('/api/rutinas/1', ['id_cliente' => 2])
            ->assertUnprocessable()->assertJsonValidationErrors(['id_cliente']);
        $this->assertDatabaseHas('rutinas', ['id_rutina' => 1, 'id_cliente' => 1]);
    }

    public function test_mysql_legado_repara_campos_obligatorios_de_rutinas_sin_perder_registros(): void
    {
        if (!in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            $this->markTestSkipped('Reproduce el error MySQL 1364 (requiere MySQL/MariaDB).');
        }

        // Imitar la base XAMPP antigua: columnas no utilizadas por la app
        // moderna que siguen siendo NOT NULL sin DEFAULT.
        Schema::table('rutinas', function (Blueprint $t) {
            $t->string('campo_legacy')->nullable();
        });
        DB::table('rutinas')->update(['campo_legacy' => 'Valor anterior']);
        DB::statement('ALTER TABLE `rutinas` MODIFY COLUMN `campo_legacy` VARCHAR(255) NOT NULL');

        Schema::table('detalle_rutina', function (Blueprint $t) {
            $t->string('grupo_legacy')->nullable();
        });
        DB::table('detalle_rutina')->update(['grupo_legacy' => 'Dato anterior']);
        DB::statement('ALTER TABLE `detalle_rutina` MODIFY COLUMN `grupo_legacy` VARCHAR(255) NOT NULL');

        $pendientes = ReconciliarEsquemaRealMallqui::integridadCatalogoPendiente();
        $this->assertContains('integridad:rutinas.campo_legacy', $pendientes);
        $this->assertContains('integridad:detalle_rutina.grupo_legacy', $pendientes);

        $fallo = $this->postJson('/api/rutinas', [
            'id_cliente' => 1, 'nombre_rutina' => 'Rutina bloqueada',
            'fecha_inicio' => today()->toDateString(), 'estado' => 'Inactivo',
        ]);
        $fallo->assertStatus(503)->assertJsonPath('codigo', 'RUTINAS_ESQUEMA_LEGADO');
        $this->assertStringContainsString('rutina', mb_strtolower((string) $fallo->json('mensaje')));
        $this->assertStringNotContainsString('cobro', mb_strtolower((string) $fallo->json('mensaje')));
        $this->assertDatabaseMissing('rutinas', ['nombre_rutina' => 'Rutina bloqueada']);

        // La función se invoca solo después del respaldo administrativo
        // confirmado; aquí es BD aislada de pruebas.
        $this->assertSame(2, CompatibilidadRutinasLegacy::reparar());
        $this->assertSame(0, CompatibilidadRutinasLegacy::reparar());
        $this->assertSame([], CompatibilidadRutinasLegacy::pendientes());
        $this->assertDatabaseHas('rutinas', ['id_rutina' => 1, 'campo_legacy' => 'Valor anterior']);
        $this->assertDatabaseHas('detalle_rutina', ['id_detalle_rutina' => 1, 'grupo_legacy' => 'Dato anterior']);

        $rutina = $this->postJson('/api/rutinas', [
            'id_cliente' => 1, 'nombre_rutina' => 'Piernas de prueba',
            'fecha_inicio' => today()->toDateString(), 'estado' => 'Inactivo',
        ])->assertCreated()->json();
        $id = (int) $rutina['id_rutina'];

        $this->postJson('/api/detalle-rutinas', [
            'id_rutina' => $id, 'ejercicio' => 'Sentadilla',
            'series' => 3, 'repeticiones' => 12, 'descanso_segundos' => 60,
        ])->assertCreated();
        $this->putJson('/api/rutinas/'.$id, ['estado' => 'Activo'])
            ->assertOk()->assertJsonPath('estado', 'Activo');

        $this->assertDatabaseHas('rutinas', [
            'id_rutina' => $id, 'nombre_rutina' => 'Piernas de prueba', 'estado' => 'Activo',
        ]);
        $this->assertDatabaseHas('rutinas', ['id_rutina' => 1, 'estado' => 'Finalizado']);
        $this->assertDatabaseHas('detalle_rutina', ['id_rutina' => $id, 'ejercicio' => 'Sentadilla']);
    }

    public function test_rutinas_compatibles_con_alias_obligatorios_antiguos(): void
    {
        if (!in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            $this->markTestSkipped('Requiere MySQL/MariaDB.');
        }
        Schema::table('rutinas', function (Blueprint $t) {
            $t->unsignedBigInteger('cliente_id')->nullable();
            $t->string('nombre')->nullable();
        });
        DB::table('rutinas')->update(['cliente_id' => 1, 'nombre' => 'Nombre histórico']);
        DB::statement('ALTER TABLE `rutinas` MODIFY COLUMN `cliente_id` BIGINT UNSIGNED NOT NULL');
        DB::statement('ALTER TABLE `rutinas` MODIFY COLUMN `nombre` VARCHAR(255) NOT NULL');

        $rutina = $this->postJson('/api/rutinas', [
            'id_cliente' => 1, 'nombre_rutina' => 'Nueva rutina real',
            'fecha_inicio' => today()->toDateString(), 'estado' => 'Inactivo',
        ])->assertCreated()->json();

        $this->assertDatabaseHas('rutinas', [
            'id_rutina' => $rutina['id_rutina'],
            'cliente_id' => 1,
            'nombre' => 'Nueva rutina real',
        ]);

        Schema::table('detalle_rutina', function (Blueprint $t) {
            $t->unsignedBigInteger('rutina_id')->nullable();
            $t->string('nombre')->nullable();
        });
        DB::table('detalle_rutina')->update(['rutina_id' => 1, 'nombre' => 'Ejercicio antiguo']);
        DB::statement('ALTER TABLE `detalle_rutina` MODIFY COLUMN `rutina_id` BIGINT UNSIGNED NOT NULL');
        DB::statement('ALTER TABLE `detalle_rutina` MODIFY COLUMN `nombre` VARCHAR(255) NOT NULL');

        $this->postJson('/api/detalle-rutinas', [
            'id_rutina' => (int) $rutina['id_rutina'],
            'ejercicio' => 'Zancadas', 'series' => 3, 'repeticiones' => 12,
        ])->assertCreated();
        $this->assertDatabaseHas('detalle_rutina', [
            'id_rutina' => (int) $rutina['id_rutina'],
            'rutina_id' => (int) $rutina['id_rutina'],
            'nombre' => 'Zancadas',
        ]);
    }

    public function test_rutina_se_guarda_con_socio_id_obligatorio_sin_reparar_la_bd(): void
    {
        if (!in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            $this->markTestSkipped('Requiere MySQL/MariaDB y reproduce el error 1364 del entrenador.');
        }

        // Reproduce literalmente la captura: socio_id heredado NOT NULL,
        // mientras el formulario nuevo envía id_cliente.
        Schema::table('rutinas', function (Blueprint $t) {
            $t->unsignedBigInteger('socio_id')->nullable();
        });
        DB::table('rutinas')->update(['socio_id' => 1]);
        DB::statement('ALTER TABLE `rutinas` MODIFY COLUMN `socio_id` BIGINT UNSIGNED NOT NULL');

        $this->assertNotContains('integridad:rutinas.socio_id', CompatibilidadRutinasLegacy::pendientes());

        $rutina = $this->postJson('/api/rutinas', [
            'id_cliente' => 1,
            'id_entrenador' => 1,
            'nombre_rutina' => 'Piernas',
            'objetivo' => 'Pérdida de peso',
            'fecha_inicio' => today()->toDateString(),
            'estado' => 'Inactivo',
        ])->assertCreated()->json();

        $this->assertDatabaseHas('rutinas', [
            'id_rutina' => (int) $rutina['id_rutina'],
            'id_cliente' => 1,
            'socio_id' => 1,
            'nombre_rutina' => 'Piernas',
        ]);

        $this->postJson('/api/detalle-rutinas', [
            'id_rutina' => (int) $rutina['id_rutina'],
            'ejercicio' => 'Sentadilla',
            'series' => 3,
            'repeticiones' => 12,
        ])->assertCreated();
        $this->putJson('/api/rutinas/'.$rutina['id_rutina'], [
            'estado' => 'Activo',
        ])->assertOk();
        $this->assertDatabaseHas('rutinas', [
            'id_rutina' => (int) $rutina['id_rutina'],
            'socio_id' => 1,
            'estado' => 'Activo',
        ]);
    }

    public function test_socio_id_con_clave_foranea_usa_dni_y_no_el_id_de_otra_persona(): void
    {
        if (!in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            $this->markTestSkipped('Requiere MySQL/MariaDB.');
        }

        // Cliente 1 y socio histórico 17 son la MISMA persona por DNI;
        // socio histórico 1 es otra persona. Nunca relacionarlos por ID.
        Schema::dropIfExists('socios');
        Schema::create('socios', function (Blueprint $t) {
            $t->unsignedBigInteger('id')->primary();
            $t->string('dni', 20)->unique();
        });
        DB::table('socios')->insert([
            ['id' => 1, 'dni' => '70000999'],
            ['id' => 17, 'dni' => '70000041'],
        ]);

        Schema::table('rutinas', function (Blueprint $t) {
            $t->unsignedBigInteger('socio_id')->nullable();
        });
        DB::table('rutinas')->update(['socio_id' => 17]);
        DB::statement('ALTER TABLE `rutinas` MODIFY COLUMN `socio_id` BIGINT UNSIGNED NOT NULL');
        DB::statement('ALTER TABLE `rutinas` ADD CONSTRAINT `rutinas_socio_fk_prueba` '
            .'FOREIGN KEY (`socio_id`) REFERENCES `socios`(`id`)');

        $rutina = $this->postJson('/api/rutinas', [
            'id_cliente' => 1, 'id_entrenador' => 1,
            'nombre_rutina' => 'Rutina vinculada por DNI',
            'fecha_inicio' => today()->toDateString(),
            'estado' => 'Inactivo',
        ])->assertCreated()->json();

        $this->assertDatabaseHas('rutinas', [
            'id_rutina' => (int) $rutina['id_rutina'],
            'id_cliente' => 1,
            'socio_id' => 17,
        ]);
        $this->assertDatabaseHas('rutinas', ['id_rutina' => 1, 'socio_id' => 17]);
    }


}

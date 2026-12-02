<?php

namespace Tests\Feature;

use App\Http\Middleware\AuditLogMiddleware;
use App\Models\Usuario;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ComunicacionClienteAdminFlowTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware(AuditLogMiddleware::class);

        foreach (['notificaciones_cliente','opiniones_cliente','solicitudes_soporte','clientes','usuarios'] as $tabla) {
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
            $table->string('asunto', 150);
            $table->text('mensaje');
            $table->text('respuesta')->nullable();
            $table->string('estado')->default('Pendiente');
            $table->dateTime('fecha');
            $table->dateTime('fecha_respuesta')->nullable();
            $table->timestamps();
        });

        Schema::create('opiniones_cliente', function (Blueprint $table) {
            $table->id('id_opinion');
            $table->unsignedBigInteger('id_cliente');
            $table->string('categoria');
            $table->unsignedTinyInteger('calificacion');
            $table->text('comentario');
            $table->string('estado')->default('Enviada');
            $table->dateTime('fecha');
            $table->timestamps();
        });

        Schema::create('notificaciones_cliente', function (Blueprint $table) {
            $table->id('id_notificacion');
            $table->unsignedBigInteger('id_cliente');
            $table->string('titulo', 150);
            $table->text('mensaje');
            $table->string('tipo')->default('Informacion');
            $table->boolean('leida')->default(false);
            $table->dateTime('fecha');
            $table->timestamps();
        });

        DB::table('clientes')->insert([
            'id_cliente' => 1,
            'dni' => '70000051',
            'nombres' => 'Cliente',
            'apellidos' => 'Soporte',
            'estado' => 'Activo',
        ]);

        DB::table('usuarios')->insert([
            [
                'id_usuario' => 1,
                'nombre_usuario' => 'admin.soporte',
                'contrasena' => bcrypt('Password123'),
                'nombres' => 'Admin',
                'apellidos' => 'Soporte',
                'dni' => '79999951',
                'correo' => 'admin.soporte@mallqui.test',
                'rol' => 'Administrador',
                'estado' => 'Activo',
                'id_cliente' => null,
                'id_entrenador' => null,
                'fecha_registro' => now(),
            ],
            [
                'id_usuario' => 2,
                'nombre_usuario' => 'cliente.soporte',
                'contrasena' => bcrypt('Password123'),
                'nombres' => 'Cliente',
                'apellidos' => 'Soporte',
                'dni' => '70000051',
                'correo' => 'cliente.soporte@mallqui.test',
                'rol' => 'Cliente',
                'estado' => 'Activo',
                'id_cliente' => 1,
                'id_entrenador' => null,
                'fecha_registro' => now(),
            ],
        ]);
    }

    public function test_cliente_crea_soporte_admin_responde_y_cliente_recibe_notificacion(): void
    {
        $this->actingAs(Usuario::findOrFail(2), 'sanctum');

        $id = (int) $this->postJson('/api/mi-cuenta/soporte', [
            'asunto' => 'Consulta de horario',
            'mensaje' => 'Necesito saber el horario de atención.',
        ])->assertCreated()
          ->assertJsonPath('solicitud.estado', 'Pendiente')
          ->json('solicitud.id_soporte');

        $this->actingAs(Usuario::findOrFail(1), 'sanctum');

        $this->putJson("/api/soporte-clientes/{$id}/responder", [
            'respuesta' => 'Atendemos en el horario configurado del gimnasio.',
        ])->assertOk()
          ->assertJsonPath('solicitud.estado', 'Respondido');

        $this->assertDatabaseHas('notificaciones_cliente', [
            'id_cliente' => 1,
            'titulo' => 'Respuesta de soporte',
            'tipo' => 'Soporte',
            'leida' => 0,
        ]);
    }

    public function test_opinion_revisada_genera_agradecimiento_para_cliente(): void
    {
        $this->actingAs(Usuario::findOrFail(2), 'sanctum');

        $id = (int) $this->postJson('/api/mi-cuenta/opiniones', [
            'categoria' => 'Servicio',
            'calificacion' => 5,
            'comentario' => 'La atención fue muy buena.',
        ])->assertCreated()->json('opinion.id_opinion');

        $this->actingAs(Usuario::findOrFail(1), 'sanctum');

        $this->putJson("/api/opiniones-clientes/{$id}/estado", [
            'estado' => 'Revisada',
        ])->assertOk()
          ->assertJsonPath('opinion.estado', 'Revisada');

        $this->assertDatabaseHas('notificaciones_cliente', [
            'id_cliente' => 1,
            'titulo' => 'Gracias por tu opinión',
            'leida' => 0,
        ]);
    }

    public function test_admin_envia_aviso_y_cliente_puede_marcarlo_como_leido(): void
    {
        $this->actingAs(Usuario::findOrFail(1), 'sanctum');

        $this->postJson('/api/notificaciones-clientes', [
            'id_cliente' => 1,
            'titulo' => 'Aviso de prueba',
            'mensaje' => 'El gimnasio comunica una novedad importante.',
            'tipo' => 'Informacion',
        ])->assertCreated()
          ->assertJsonPath('enviadas', 1);

        $id = (int) DB::table('notificaciones_cliente')->value('id_notificacion');

        $this->actingAs(Usuario::findOrFail(2), 'sanctum');

        $this->postJson("/api/mi-cuenta/notificaciones/{$id}/leer")
            ->assertOk()
            ->assertJsonPath('notificacion.leida', true);

        $this->assertDatabaseHas('notificaciones_cliente', [
            'id_notificacion' => $id,
            'leida' => 1,
        ]);
    }
    public function test_administrador_puede_enviar_mensaje_breve_y_verlo_en_historial(): void
    {
        $this->actingAs(Usuario::findOrFail(1), 'sanctum');

        $this->postJson('/api/notificaciones-clientes', [
            'id_cliente' => 1,
            'titulo' => 'Aviso de membresía',
            'mensaje' => 'ok',
            'tipo' => 'Membresia',
        ])->assertCreated()->assertJsonPath('enviadas', 1);

        $this->assertDatabaseHas('notificaciones_cliente', [
            'id_cliente' => 1,
            'mensaje' => 'ok',
            'titulo' => 'Aviso de membresía',
            'leida' => 0,
        ]);

        $this->getJson('/api/notificaciones-clientes')
            ->assertOk()->assertJsonCount(1);
    }

    public function test_no_registra_avisos_vacios_en_mysql(): void
    {
        $this->actingAs(Usuario::findOrFail(1), 'sanctum');

        $this->postJson('/api/notificaciones-clientes', [
            'id_cliente' => 1,
            'titulo' => 'Aviso',
            'mensaje' => '',
            'tipo' => 'Informacion',
        ])->assertUnprocessable()->assertJsonValidationErrors(['mensaje']);

        $this->assertDatabaseCount('notificaciones_cliente', 0);
    }

    public function test_difusion_envia_un_aviso_por_cliente_activo_sin_duplicar(): void
    {
        DB::table('clientes')->insert([
            ['id_cliente' => 2, 'dni' => '70000052', 'nombres' => 'Cliente', 'apellidos' => 'Dos', 'estado' => 'Activo'],
            ['id_cliente' => 3, 'dni' => '70000053', 'nombres' => 'Cliente', 'apellidos' => 'Inactivo', 'estado' => 'Inactivo'],
        ]);
        $this->actingAs(Usuario::findOrFail(1), 'sanctum');

        $this->postJson('/api/notificaciones-clientes', [
            'id_cliente' => null,
            'titulo' => 'Cambio de horario',
            'mensaje' => 'Atenderemos de lunes a sábado.',
            'tipo' => 'Informacion',
        ])->assertCreated()->assertJsonPath('enviadas', 2);

        $this->assertDatabaseCount('notificaciones_cliente', 2);
        $this->assertDatabaseHas('notificaciones_cliente', ['id_cliente' => 1]);
        $this->assertDatabaseHas('notificaciones_cliente', ['id_cliente' => 2]);
        $this->assertDatabaseMissing('notificaciones_cliente', ['id_cliente' => 3]);
    }

    public function test_pedido_de_producto_valida_stock_y_registra_solicitud_para_recepcion(): void
    {
        // Datos aislados de compra: precio y stock deben venir del servidor.
        Schema::dropIfExists('productos');
        Schema::create('productos', function (Blueprint $table) {
            $table->id('id_producto');
            $table->unsignedBigInteger('id_categoria')->nullable();
            $table->string('codigo_producto')->nullable();
            $table->string('nombre_producto');
            $table->text('descripcion')->nullable();
            $table->string('foto')->nullable();
            $table->decimal('precio_venta', 10, 2);
            $table->integer('stock');
            $table->string('unidad_medida')->default('Unidad');
            $table->string('estado')->default('Activo');
        });
        DB::table('productos')->insert([
            'id_producto' => 9001,
            'codigo_producto' => 'PED-9001',
            'nombre_producto' => 'Bebida de prueba',
            'precio_venta' => 27.50,
            'stock' => 3,
            'estado' => 'Activo',
        ]);
        $this->actingAs(Usuario::findOrFail(2), 'sanctum');

        $this->postJson('/api/mi-cuenta/productos/solicitar', [
            'id_producto' => 9001, 'cantidad' => 4,
        ])->assertStatus(422);

        $this->postJson('/api/mi-cuenta/productos/solicitar', [
            'id_producto' => 99999, 'cantidad' => 1,
        ])->assertStatus(422);

        $id = $this->postJson('/api/mi-cuenta/productos/solicitar', [
            'id_producto' => 9001, 'cantidad' => 2, 'precio_venta' => 0.01,
        ])->assertCreated()
            ->assertJsonPath('total_referencial', 55)
            ->assertJsonPath('estado', 'Pendiente')
            ->json('id_pedido');

        $this->assertDatabaseHas('solicitudes_soporte', [
            'id_soporte' => $id, 'id_cliente' => 1,
            'estado' => 'Pendiente',
        ]);
        // No simular un pago ni un descuento de stock.
        $this->assertSame(3, (int) DB::table('productos')->where('id_producto', 9001)->value('stock'));

        $this->actingAs(Usuario::findOrFail(1), 'sanctum');
        $this->getJson('/api/soporte-clientes')
            ->assertOk()
            ->assertJsonFragment(['id_soporte' => $id]);
    }

    public function test_carrito_guarda_varios_productos_en_una_solicitud_con_total_del_servidor(): void
    {
        Schema::dropIfExists('productos');
        Schema::create('productos', function (Blueprint $table) {
            $table->id('id_producto');
            $table->unsignedBigInteger('id_categoria')->nullable();
            $table->string('codigo_producto')->nullable();
            $table->string('nombre_producto');
            $table->text('descripcion')->nullable();
            $table->string('foto')->nullable();
            $table->decimal('precio_venta', 10, 2);
            $table->integer('stock');
            $table->string('unidad_medida')->default('Unidad');
            $table->string('estado')->default('Activo');
        });
        DB::table('productos')->insert([
            [
                'id_producto' => 9801,'nombre_producto' => 'Bebida natural',
                'precio_venta' => 10,'stock' => 8,'estado' => 'Activo',
            ],
            [
                'id_producto' => 9802,'nombre_producto' => 'Guantes de entrenamiento',
                'precio_venta' => 35,'stock' => 4,'estado' => 'Activo',
            ],
        ]);
        $this->actingAs(Usuario::findOrFail(2), 'sanctum');
        $productos = [
            ['id_producto' => 9801,'cantidad' => 2],
            ['id_producto' => 9802,'cantidad' => 1],
        ];

        // Primero un carrito inválido: no debe registrar pedidos parciales.
        $this->postJson('/api/mi-cuenta/productos/solicitar-carrito', [
            'items' => [
                ['id_producto' => 9801,'cantidad' => 2],
                ['id_producto' => 9802,'cantidad' => 7],
            ],
        ])->assertUnprocessable();
        $this->assertDatabaseCount('solicitudes_soporte', 0);

        $respuesta = $this->postJson('/api/mi-cuenta/productos/solicitar-carrito', [
            'items' => $productos, 'total_referencial' => 0.01,
        ])->assertCreated()
          ->assertJsonPath('cantidad', 3)
          ->assertJsonPath('total_referencial', 55)
          ->assertJsonPath('estado', 'Pendiente');
        $id = $respuesta->json('id_pedido');
        $this->assertDatabaseCount('solicitudes_soporte', 1);
        $this->assertDatabaseHas('solicitudes_soporte', [
            'id_soporte' => $id, 'id_cliente' => 1,'estado' => 'Pendiente',
        ]);
        $this->assertSame(8, (int) DB::table('productos')->where('id_producto', 9801)->value('stock'));
        $this->assertSame(4, (int) DB::table('productos')->where('id_producto', 9802)->value('stock'));

        // Un carrito enviado aparece en el historial propio del socio.
        // El entorno aislado no tiene compras; incluir la tabla mínima para
        // comprobar la lectura de pedidos sin inventar ventas registradas.
        if (!Schema::hasTable('ventas')) {
            Schema::create('ventas', function (Blueprint $table) {
                $table->id('id_venta');
                $table->unsignedBigInteger('id_cliente');
                $table->dateTime('fecha_venta')->nullable();
            });
        }
        $this->getJson('/api/mi-cuenta/pedidos')->assertOk()
            ->assertJsonPath('solicitudes.0.id_pedido', $id)
            ->assertJsonPath('solicitudes.0.total_referencial', 55);
    }


}

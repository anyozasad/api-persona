<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Str;
use Tests\TestCase;

/**
 * Casos HTTP reales de la cuenta del socio para la aceptación del módulo Usuario.
 *
 * TestCase exige una BD de pruebas, nunca gym_system. DatabaseTransactions
 * revierte usuarios, socios y tokens creados durante cada prueba.
 */
class UsuarioCuentaAceptacionTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        // Varias suites de compatibilidad legacy recrean tablas incompletas.
        // No interpretar ese estado como fallo del registro moderno: el workflow
        // de aceptación ejecuta cada prueba con esquema efímero recién migrado.
        foreach ([
            'clientes' => ['id_cliente', 'dni', 'nombres', 'apellidos', 'correo', 'fecha_registro'],
            'usuarios' => ['id_usuario', 'nombre_usuario', 'contrasena', 'nombres', 'apellidos', 'dni', 'correo', 'rol', 'estado', 'id_cliente', 'fecha_registro'],
            'personal_access_tokens' => ['id', 'tokenable_type', 'tokenable_id', 'name', 'token'],
        ] as $tabla => $columnas) {
            if (!Schema::hasTable($tabla)) {
                $this->markTestSkipped('El esquema legacy de '.$tabla.' se valida por separado.');
            }
            foreach ($columnas as $columna) {
                if (!Schema::hasColumn($tabla, $columna)) {
                    $this->markTestSkipped('Esquema legacy incompleto: '.$tabla.'.'.$columna);
                }
            }
        }
        // Estas pruebas comprueban la lógica de cuenta, no los límites por IP.
        // El middleware de rate limiting se valida en pruebas de seguridad aparte.
        $this->withoutMiddleware(ThrottleRequests::class);
        Mail::fake();
    }

    private function datosSocio(): array
    {
        $codigo = Str::lower(Str::random(10));

        return [
            'nombre_usuario' => 'cliente.qa.'.$codigo,
            'nombres' => 'Socio',
            'apellidos' => 'Prueba',
            'dni' => (string) random_int(90000000, 99999999),
            'telefono' => '900000000',
            'correo' => 'socio.'.$codigo.'@example.test',
            'contrasena' => 'ClaveInicial2026!',
        ];
    }

    public function test_registro_login_consulta_cuenta_y_cierre_de_sesion(): void
    {
        $datos = $this->datosSocio();

        $registro = $this->postJson('/api/auth/register', $datos);
        $registro->assertCreated()->assertJsonPath('usuario.rol', 'Cliente');
        $this->assertNotEmpty($registro->json('access_token'));

        $this->assertDatabaseHas('usuarios', [
            'dni' => $datos['dni'],
            'correo' => $datos['correo'],
            'rol' => 'Cliente',
        ]);
        $this->assertDatabaseHas('clientes', ['dni' => $datos['dni']]);

        $login = $this->postJson('/api/auth/login', [
            'login' => $datos['correo'],
            'contrasena' => $datos['contrasena'],
        ]);
        $login->assertOk()->assertJsonPath('usuario.rol', 'Cliente');
        $token = (string) $login->json('access_token');
        $this->assertNotSame('', $token);

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()->assertJsonPath('usuario.correo', $datos['correo']);

        $this->postJson('/api/auth/logout')->assertOk();
        // PHPUnit reutiliza la aplicación entre peticiones. Reiniciar el guard
        // equivale a una nueva petición HTTP sin identidad cacheada.
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_cambio_de_contrasena_rechaza_la_clave_anterior_y_guarda_la_nueva(): void
    {
        $datos = $this->datosSocio();
        $registro = $this->postJson('/api/auth/register', $datos);
        $registro->assertCreated();

        $this->withToken((string) $registro->json('access_token'));
        $this->putJson('/api/auth/cambiar-contrasena', [
            'contrasena_actual' => 'Incorrecta2026!',
            'contrasena_nueva' => 'NuevaClave2026!',
        ])->assertUnprocessable();

        $this->putJson('/api/auth/cambiar-contrasena', [
            'contrasena_actual' => $datos['contrasena'],
            'contrasena_nueva' => 'NuevaClave2026!',
        ])->assertOk();

        $hash = DB::table('usuarios')->where('dni', $datos['dni'])->value('contrasena');
        $this->assertTrue(Hash::check('NuevaClave2026!', (string) $hash));
        $this->assertFalse(Hash::check($datos['contrasena'], (string) $hash));

        $this->postJson('/api/auth/login', [
            'login' => $datos['correo'],
            'contrasena' => $datos['contrasena'],
        ])->assertUnprocessable();
        $this->postJson('/api/auth/login', [
            'login' => $datos['correo'],
            'contrasena' => 'NuevaClave2026!',
        ])->assertOk();
    }

    public function test_edicion_de_perfil_se_puede_volver_a_leer_de_mysql(): void
    {
        $datos = $this->datosSocio();
        $registro = $this->postJson('/api/auth/register', $datos);
        $registro->assertCreated();
        $this->withToken((string) $registro->json('access_token'));

        $this->putJson('/api/mi-cuenta/perfil', [
            'nombres' => 'Socio Actualizado',
            'telefono' => '911222333',
        ])->assertOk()->assertJsonPath('cliente.nombres', 'Socio Actualizado');

        $this->getJson('/api/mi-cuenta/perfil')
            ->assertOk()->assertJsonPath('nombres', 'Socio Actualizado')
            ->assertJsonPath('telefono', '911222333');

        $this->assertDatabaseHas('clientes', [
            'dni' => $datos['dni'],
            'nombres' => 'Socio Actualizado',
            'telefono' => '911222333',
        ]);
    }

    public function test_recuperacion_por_correo_no_filtra_si_existe_la_cuenta_y_restablece_con_token_valido(): void
    {
        $datos = $this->datosSocio();
        $this->postJson('/api/auth/register', $datos)->assertCreated();

        $correo = $datos['correo'];
        $this->postJson('/api/auth/forgot-password', [
            'correo' => $correo,
        ])->assertOk();
        $this->postJson('/api/auth/forgot-password', [
            'correo' => 'no-existe-'.Str::lower(Str::random(8)).'@example.test',
        ])->assertOk();

        $claveCache = 'password_reset:'.hash('sha256', $correo);
        $this->assertNotEmpty(Cache::get($claveCache));

        $this->postJson('/api/auth/reset-password', [
            'correo' => $correo,
            'token' => Str::random(64),
            'contrasena' => 'NuevaRecuperada2026!',
            'contrasena_confirmation' => 'NuevaRecuperada2026!',
        ])->assertUnprocessable();

        // El envío se simula; comprobamos el uso y revocación del token en la API.
        $tokenPrueba = Str::random(64);
        Cache::put($claveCache, [
            'token_hash' => hash('sha256', $tokenPrueba),
            'usuario_id' => DB::table('usuarios')->where('correo', $correo)->value('id_usuario'),
        ], now()->addMinutes(30));

        $this->postJson('/api/auth/reset-password', [
            'correo' => $correo,
            'token' => $tokenPrueba,
            'contrasena' => 'NuevaRecuperada2026!',
            'contrasena_confirmation' => 'NuevaRecuperada2026!',
        ])->assertOk();

        $this->assertNull(Cache::get($claveCache));
        $this->postJson('/api/auth/login', [
            'login' => $correo,
            'contrasena' => 'NuevaRecuperada2026!',
        ])->assertOk();
    }

    public function test_recuperacion_por_dni_valida_el_codigo_y_no_permite_reutilizarlo(): void
    {
        $datos = $this->datosSocio();
        $datos['dni'] = '0'.random_int(1000000, 9999999);
        $this->postJson('/api/auth/register', $datos)->assertCreated();

        foreach (['1234567', '123456789', '123456789012345', '12A45678', '12-34567'] as $invalido) {
            $this->postJson('/api/auth/recovery-dni', ['dni' => $invalido])
                ->assertUnprocessable()->assertJsonValidationErrors('dni');
        }

        $peticion = $this->postJson('/api/auth/recovery-dni', [
            'dni' => $datos['dni'],
        ]);
        $peticion->assertOk();
        $challenge = (string) $peticion->json('challenge');
        $this->assertGreaterThanOrEqual(32, strlen($challenge));
        $claveCache = 'password_recovery_dni:'.hash('sha256', $challenge);
        $this->assertNotEmpty(Cache::get($claveCache));

        $this->postJson('/api/auth/recovery-dni/reset', [
            'challenge' => $challenge,
            'codigo' => '000000',
            'contrasena' => 'ClaveRecuperada2026!',
            'contrasena_confirmation' => 'ClaveRecuperada2026!',
        ])->assertUnprocessable();

        // Código conocido únicamente dentro de la base aislada de la prueba.
        $codigo = '345678';
        $registro = Cache::get($claveCache);
        $registro['codigo_hash'] = hash('sha256', $codigo);
        $registro['intentos'] = 0;
        Cache::put($claveCache, $registro, now()->addMinutes(10));

        $datosReset = [
            'challenge' => $challenge,
            'codigo' => $codigo,
            'contrasena' => 'ClaveRecuperada2026!',
            'contrasena_confirmation' => 'ClaveRecuperada2026!',
        ];
        $this->postJson('/api/auth/recovery-dni/reset', $datosReset)->assertOk();
        $this->postJson('/api/auth/recovery-dni/reset', $datosReset)->assertUnprocessable();
        $this->postJson('/api/auth/login', [
            'login' => $datos['correo'],
            'contrasena' => 'ClaveRecuperada2026!',
        ])->assertOk();
    }
}

<?php

namespace Tests\Feature;

use App\Http\Middleware\SyncGymSystemMirror;
use App\Models\PagoMembresia;
use App\Models\Usuario;
use App\Services\ComprobanteMembresiaService;
use App\Services\Sunat\ConexionSunat;
use Greenter\Model\Response\CdrResponse;
use Greenter\Model\Response\StatusCdrResult;
use Greenter\XMLSecLibs\Sunat\SignedXml;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmisionSunatTest extends TestCase
{
    private string $pem;

    private const PEDIDO = ['modo' => 'produccion', 'tipo' => '03', 'total' => 118, 'confirmado' => true];

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(SyncGymSystemMirror::class);
        $this->admin();
        $this->pem = tempnam(sys_get_temp_dir(), 'firma-prueba');
        $key = openssl_pkey_new(['private_key_bits' => 2048]);
        $csr = openssl_csr_new(['commonName' => 'Emisor de prueba'], $key);
        openssl_x509_export(openssl_csr_sign($csr, null, $key, 1), $cert);
        openssl_pkey_export($key, $private);
        file_put_contents($this->pem, $private.$cert);
        config(['app.debug' => false, 'sunat' => [
            'modo' => 'produccion', 'certificado' => $this->pem, 'ruc' => '20123456789',
            'usuario' => 'TEST', 'clave' => 'test', 'ubigeo' => '250101', 'local' => '0000',
            'razon_social' => 'Emisor & Prueba', 'direccion' => 'Dirección de prueba',
            'distrito' => 'Callería', 'provincia' => 'Coronel Portillo', 'departamento' => 'Ucayali',
            'serie' => ['03' => 'B001', '01' => 'F002'], 'inicio' => ['03' => '7', '01' => '1'],
            'afectacion' => ['pago' => '10', 'venta' => '10'],
        ]]);
        foreach (['comprobantes_electronicos', 'comprobantes_electronicos_ventas', 'sunat_emisiones'] as $tabla) {
            Schema::dropIfExists($tabla);
            (require glob(database_path('migrations/*_create_'.$tabla.'_table.php'))[0])->up();
        }
        $tablas = [
            'configuracion_sistema' => ['ruc' => '20123456789'],
            'clientes' => ['id_cliente' => 1, 'nombres' => 'Cliente', 'apellidos' => 'Socio', 'dni' => '70000012'],
            'membresias' => ['id_membresia' => 2, 'nombre' => 'Mensual'],
            'cliente_membresia' => ['id_cliente_membresia' => 3, 'id_cliente' => 1, 'id_membresia' => 2],
            'pagos_membresia' => ['id_pago' => 4, 'id_cliente_membresia' => 3, 'estado_pago' => 'Completado', 'monto' => 118],
            'ventas' => ['id_venta' => 5, 'estado' => 'Registrado', 'id_cliente' => 1, 'total' => 118, 'subtotal' => 100, 'igv' => 18],
            'productos' => ['id_producto' => 6, 'nombre_producto' => 'Accesorio'],
            'detalle_venta' => ['id_detalle_venta' => 7, 'id_venta' => 5, 'id_producto' => 6, 'precio_unitario' => 59, 'cantidad' => 2, 'subtotal' => 118],
        ];
        Schema::withoutForeignKeyConstraints(function () use ($tablas) {
            foreach ($tablas as $tabla => $fila) {
                Schema::dropIfExists($tabla);
                Schema::create($tabla, function ($t) use ($fila) {
                    foreach ($fila as $columna => $valor) {
                        is_int($valor) ? $t->integer($columna) : $t->string($columna);
                    }
                });
                DB::table($tabla)->insert($fila);
            }
        });
    }

    protected function tearDown(): void
    {
        if (isset($this->pem)) {
            unlink($this->pem);
        }
        parent::tearDown();
    }

    private function admin(string $rol = 'Administrador'): void
    {
        Sanctum::actingAs((new Usuario)->forceFill(['id_usuario' => 99, 'rol' => $rol]));
    }

    private function cdr(string $id, string $codigo = '0'): StatusCdrResult
    {
        $cdr = (new CdrResponse)->setId($id)->setCode($codigo)->setDescription('Respuesta de prueba');

        return (new StatusCdrResult)->setSuccess(true)->setCdrResponse($cdr)->setCdrZip('archivo simulado');
    }

    public function test_una_sola_emision_y_serie_compartida_con_ventas(): void
    {
        $this->partialMock(ConexionSunat::class)->shouldReceive('enviar')->twice()
            ->andReturn($this->cdr('B001-7'), $this->cdr('B001-00000008'));
        foreach ([1, 2] as $_) {
            $this->postJson('/api/sunat/pago/4', self::PEDIDO)->assertOk()->assertJson(['estado' => 'ACEPTADA', 'numero' => 'B001-7']);
        }
        $this->postJson('/api/sunat/venta/5', self::PEDIDO)->assertOk()->assertJson(['numero' => 'B001-8']);
        $this->assertDatabaseCount('comprobantes_electronicos', 1);
        $this->assertDatabaseHas('comprobantes_electronicos_ventas', ['igv' => 18, 'correlativo' => 8]);
        $xml = $this->get('/api/sunat/venta/5/xml')->assertOk()->getContent();
        $this->assertStringContainsString('Accesorio', $xml);
        $this->assertStringContainsString('rsa-sha256', $xml);
        $this->assertTrue((new SignedXml)->verifyXml($xml));
        $this->get('/api/sunat/pago/4/cdr')->assertOk();
    }

    public function test_no_envia_con_ambiente_cambiado_ruc_distinto_o_certificado_ausente(): void
    {
        $this->partialMock(ConexionSunat::class)->shouldNotReceive('enviar');
        $this->postJson('/api/sunat/pago/4', ['modo' => 'beta'] + self::PEDIDO)->assertStatus(409);
        config(['sunat.ruc' => '20999999999']);
        $this->postJson('/api/sunat/pago/4', self::PEDIDO)->assertStatus(503);
        config(['sunat.ruc' => '20123456789', 'sunat.certificado' => null]);
        $this->postJson('/api/sunat/pago/4', self::PEDIDO)->assertStatus(503);
        config(['sunat.modo' => 'desactivado']);
        $this->postJson('/api/sunat/pago/4', self::PEDIDO)->assertStatus(503);
        $this->assertDatabaseCount('sunat_emisiones', 0);
    }

    public function test_beta_anonimiza_y_no_publica_un_comprobante_real(): void
    {
        config(['sunat.modo' => 'beta', 'sunat.afectacion.pago' => '20', 'sunat.certificado' => null]);
        $this->partialMock(ConexionSunat::class)->shouldReceive('enviar')->once()->andReturn($this->cdr('B001-7'));
        $this->postJson('/api/sunat/pago/4', ['modo' => 'beta'] + self::PEDIDO)->assertOk()->assertJsonPath('modo', 'beta');
        $this->assertDatabaseCount('comprobantes_electronicos', 0);
        $xml = DB::table('sunat_emisiones')->value('xml');
        $this->assertStringNotContainsString('70000012', $xml);
        $this->assertStringNotContainsString('Cliente Socio', $xml);
        $this->assertStringContainsString('9997', $xml);
    }

    public function test_factura_requiere_ruc_y_aparece_en_el_comprobante_del_socio(): void
    {
        $this->partialMock(ConexionSunat::class)->shouldReceive('enviar')->once()->andReturn($this->cdr('F002-1'));
        $pedido = ['tipo' => '01'] + self::PEDIDO;
        $this->postJson('/api/sunat/pago/4', $pedido)->assertUnprocessable();
        $this->postJson('/api/sunat/pago/4', $pedido + ['razon_social' => 'Cliente SAC', 'ruc' => '20987654321'])
            ->assertOk()->assertJsonPath('estado', 'ACEPTADA');
        $vista = app(ComprobanteMembresiaService::class)->formatear(PagoMembresia::findOrFail(4));
        $this->assertSame('FACTURA ELECTRÓNICA', $vista['tipo_comprobante']);
        $this->assertStringContainsString('|01|F002|1|18.00|118.00|', $vista['qr_texto']);
        $this->assertSame('20987654321', $vista['dni']);
    }

    public function test_corte_de_conexion_solo_permite_recuperar_cdr_sin_reemitir(): void
    {
        $mock = $this->partialMock(ConexionSunat::class);
        $mock->shouldReceive('enviar')->once()->andThrow(new \RuntimeException('Timeout'));
        $mock->shouldReceive('consultar')->twice()->andReturn($this->cdr('B001-98'), $this->cdr('B001-7'));
        $this->postJson('/api/sunat/pago/4', self::PEDIDO)->assertJsonPath('estado', 'REVISAR');
        $this->postJson('/api/sunat/pago/4', self::PEDIDO)->assertJsonPath('estado', 'REVISAR');
        $this->postJson('/api/sunat/pago/4/consulta')->assertJsonPath('estado', 'REVISAR');
        $this->assertDatabaseCount('comprobantes_electronicos', 0);
        $this->postJson('/api/sunat/pago/4/consulta')->assertJsonPath('estado', 'ACEPTADA');
        $this->assertDatabaseCount('comprobantes_electronicos', 1);
    }

    public function test_rechazo_no_publica_ni_llega_al_socio(): void
    {
        $this->partialMock(ConexionSunat::class)->shouldReceive('enviar')->once()->andReturn($this->cdr('B001-7', '2335'));
        $this->postJson('/api/sunat/pago/4', self::PEDIDO)->assertOk()->assertJsonPath('estado', 'RECHAZADA');
        $this->assertDatabaseCount('comprobantes_electronicos', 0);
    }

    public function test_bloquea_montos_alterados_pendientes_anulados_y_acceso_no_autorizado(): void
    {
        $this->partialMock(ConexionSunat::class)->shouldNotReceive('enviar');
        $this->postJson('/api/sunat/pago/4', ['total' => 1] + self::PEDIDO)->assertStatus(409);
        DB::table('pagos_membresia')->update(['estado_pago' => 'Pendiente']);
        $this->postJson('/api/sunat/pago/4', self::PEDIDO)->assertStatus(409);
        DB::table('ventas')->update(['estado' => 'Anulado']);
        $this->postJson('/api/sunat/venta/5', self::PEDIDO)->assertStatus(409);
        $this->admin('Cliente');
        $this->getJson('/api/sunat/pago/4/xml')->assertForbidden();
        $this->postJson('/api/sunat/pago/4', self::PEDIDO)->assertForbidden();
        $this->assertDatabaseCount('sunat_emisiones', 0);
    }
}

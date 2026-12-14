<?php

namespace Tests\Unit;

use App\Support\BoletaElectronicaValidator;
use PHPUnit\Framework\TestCase;

class BoletaElectronicaValidatorTest extends TestCase
{
    private function datos(): array
    {
        return [
            'tipo_documento' => '03',
            'serie' => 'B001',
            'correlativo' => 25,
            'ruc_emisor' => '20123456789',
            'total' => 118.00,
            'igv' => 18.00,
            'fecha_emision' => '2026-12-14',
            'tipo_documento_cliente' => '1',
            'numero_documento_cliente' => '70000012',
            'estado_sunat' => 'INFORMADA',
            'cdr_codigo' => '0',
            'valor_resumen' => 'ABCD012345==',
            'qr_texto' => '20123456789|03|B001|25|18.00|118.00|2026-12-14|1|70000012|ABCD012345==',
        ];
    }

    public function test_cpe_con_estructura_coherente(): void
    {
        self::assertTrue(BoletaElectronicaValidator::esCoherente($this->datos()));
    }

    public function test_qr_no_corresponde_al_total(): void
    {
        $datos = $this->datos();
        $datos['total'] = 119.00;
        self::assertFalse(BoletaElectronicaValidator::esCoherente($datos));
    }

    public function test_qr_no_corresponde_al_ruc(): void
    {
        $datos = $this->datos();
        $datos['ruc_emisor'] = '20123456780';
        self::assertFalse(BoletaElectronicaValidator::esCoherente($datos));
    }

    public function test_numero_interno_no_es_boleta(): void
    {
        $datos = $this->datos();
        $datos['serie'] = 'VTA';
        self::assertFalse(BoletaElectronicaValidator::esCoherente($datos));
    }

    public function test_see_sol_no_necesita_cdr_independiente(): void
    {
        $datos = $this->datos();
        $datos['cdr_codigo'] = null;
        $datos['proveedor_emision'] = 'SUNAT SEE-SOL';
        $datos['referencia_proveedor'] = 'B001-00000025';
        self::assertTrue(BoletaElectronicaValidator::esCoherente($datos));
    }

    public function test_otro_emisor_no_omite_cdr(): void
    {
        $datos = $this->datos();
        $datos['cdr_codigo'] = null;
        $datos['proveedor_emision'] = 'PSE';
        self::assertFalse(BoletaElectronicaValidator::esCoherente($datos));
    }

    public function test_factura_no_es_boleta(): void
    {
        $datos = $this->datos();
        $datos['tipo_documento'] = '01';
        self::assertFalse(BoletaElectronicaValidator::esCoherente($datos));
    }
}

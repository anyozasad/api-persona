<?php

namespace App\Services;

use App\Models\ConfiguracionSistema;
use App\Models\PagoMembresia;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Throwable;

class ComprobanteMembresiaService
{
    public function formatear(PagoMembresia $pago): array
    {
        if ((string) $pago->estado_pago !== 'Completado') {
            throw ValidationException::withMessages([
                'pago' => ['El pago no se encuentra confirmado. No existe comprobante disponible.'],
            ]);
        }

        $pago->loadMissing(['clienteMembresia.cliente', 'clienteMembresia.membresia']);
        $relacion = $pago->clienteMembresia;
        $cliente = $relacion?->cliente;
        $membresia = $relacion?->membresia;
        $config = ConfiguracionSistema::first();

        $fechaPago = $pago->fecha_pago ? Carbon::parse($pago->fecha_pago) : null;
        $monto = round((float) $pago->monto, 2);

        // El ID de un pago NO es un número de boleta SUNAT. Solo una boleta
        // realmente registrada por el proveedor emisor puede asignar serie Bxxx
        // y número correlativo, con estado y constancia de SUNAT.
        $cpe = null;
        try {
            if (Schema::hasTable('comprobantes_electronicos')) {
                $cpe = DB::table('comprobantes_electronicos')
                    ->where('id_pago', $pago->id_pago)->first();
            }
        } catch (Throwable $e) {
            report($e);
        }

        $ruc = trim((string) ($cpe?->ruc_emisor ?? ''));
        $serie = strtoupper(trim((string) ($cpe?->serie ?? '')));
        $correlativo = (int) ($cpe?->correlativo ?? 0);
        $estado = strtoupper(trim((string) ($cpe?->estado_sunat ?? '')));
        $cdrCodigo = trim((string) ($cpe?->cdr_codigo ?? ''));
        $esBoletaElectronica = $cpe !== null
            && (string) ($cpe->tipo_documento ?? '') === '03'
            && preg_match('/^\d{11}$/', $ruc) === 1
            && preg_match('/^B[A-Z0-9]{3}$/', $serie) === 1
            && $correlativo >= 1 && $correlativo <= 99999999
            && abs(round((float) $cpe->total, 2) - $monto) < 0.01
            && in_array($estado, ['ACEPTADA', 'INFORMADA'], true)
            && $cdrCodigo !== '';

        $numero = $esBoletaElectronica
            ? $serie.'-'.str_pad((string) $correlativo, 8, '0', STR_PAD_LEFT)
            : 'PG-'.(string) $pago->id_pago;

        return [
            'id_pago' => $pago->id_pago,
            'comprobante_electronico' => $esBoletaElectronica,
            'tipo_comprobante' => $esBoletaElectronica
                ? 'BOLETA DE VENTA ELECTRÓNICA'
                : 'CONSTANCIA INTERNA DE PAGO',
            'serie' => $esBoletaElectronica ? $serie : null,
            'correlativo' => $esBoletaElectronica
                ? str_pad((string) $correlativo, 8, '0', STR_PAD_LEFT) : null,
            'numero_comprobante' => $numero,
            'fecha' => $fechaPago?->toDateTimeString(),
            'fecha_pago' => $fechaPago?->toDateTimeString(),
            'fecha_emision' => $esBoletaElectronica ? (string) $cpe->fecha_emision : null,
            'empresa' => [
                'nombre' => $esBoletaElectronica
                    ? $cpe->razon_social_emisor
                    : ($config?->nombre_gimnasio ?: 'Mallqui Gym'),
                'ruc' => $esBoletaElectronica ? $ruc : $config?->ruc,
                'direccion' => $esBoletaElectronica
                    ? $cpe->direccion_emisor
                    : $config?->direccion,
                'telefono' => $config?->telefono,
                'correo' => $config?->correo,
            ],
            'cliente' => $esBoletaElectronica && $cpe->nombre_adquirente
                ? $cpe->nombre_adquirente
                : ($cliente ? trim($cliente->nombres.' '.$cliente->apellidos) : null),
            'dni' => $esBoletaElectronica && $cpe->documento_adquirente_numero
                ? $cpe->documento_adquirente_numero
                : $cliente?->dni,
            'tipo_documento_cliente' => $esBoletaElectronica ? $cpe->documento_adquirente_tipo : null,
            'membresia' => $membresia?->nombre,
            'periodo' => [
                'inicio' => optional($relacion?->fecha_inicio)->toDateString(),
                'fin' => optional($relacion?->fecha_fin)->toDateString(),
                'fecha_inicio' => optional($relacion?->fecha_inicio)->toDateString(),
                'fecha_fin' => optional($relacion?->fecha_fin)->toDateString(),
            ],
            'monto' => $monto,
            'moneda' => 'PEN',
            'metodo_pago' => $pago->metodo_pago,
            'numero_operacion' => $pago->numero_operacion,
            'estado' => $pago->estado_pago,
            'estado_pago' => $pago->estado_pago,
            'operaciones_gravadas' => $esBoletaElectronica ? $cpe->operaciones_gravadas : null,
            'igv' => $esBoletaElectronica ? $cpe->igv : null,
            'operaciones_exoneradas' => $esBoletaElectronica ? $cpe->operaciones_exoneradas : null,
            'operaciones_inafectas' => $esBoletaElectronica ? $cpe->operaciones_inafectas : null,
            'estado_sunat' => $esBoletaElectronica ? $estado : null,
            'cdr_codigo' => $esBoletaElectronica ? $cdrCodigo : null,
            'cdr_descripcion' => $esBoletaElectronica ? $cpe->cdr_descripcion : null,
            'valor_resumen' => $esBoletaElectronica ? $cpe->valor_resumen : null,
            'qr_texto' => $esBoletaElectronica ? $cpe->qr_texto : null,
            'verificado_sunat' => $esBoletaElectronica && $cpe->verificado_sunat_at !== null,
            // Un código de barras interno no es el QR fiscal de SUNAT.
            'codigo_barras' => null,
            'nota_tributaria' => $esBoletaElectronica
                ? 'Boleta registrada por el emisor electrónico. Consulta su validez en el portal SUNAT usando RUC, serie, correlativo, fecha e importe.'
                : 'Constancia de pago del gimnasio. No constituye una boleta de venta electrónica. La emisión tributaria requiere RUC habilitado, un emisor autorizado y el registro del CPE ante SUNAT.',
        ];
    }
}

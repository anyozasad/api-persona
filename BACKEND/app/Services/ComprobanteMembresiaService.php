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
        $tipoCpe = (string) ($cpe?->tipo_documento ?? '');
        $esFactura = $tipoCpe === '01';
        $esComprobanteElectronico = $cpe !== null
            && in_array($tipoCpe, ['01', '03'], true)
            && preg_match('/^\\d{11}$/', $ruc) === 1
            && preg_match($esFactura ? '/^F[A-Z0-9]{3}$/' : '/^B[A-Z0-9]{3}$/', $serie) === 1
            && (!$esFactura || (
                (string) ($cpe->documento_adquirente_tipo ?? '') === '6'
                && preg_match('/^\\d{11}$/', (string) ($cpe->documento_adquirente_numero ?? '')) === 1
            ))
            && $correlativo >= 1 && $correlativo <= 99999999
            && abs(round((float) $cpe->total, 2) - $monto) < 0.01
            && in_array($estado, ['ACEPTADA', 'INFORMADA'], true)
            && $cdrCodigo !== ''
            && trim((string) ($cpe->qr_texto ?? '')) !== '';

        $numero = $esComprobanteElectronico
            ? $serie.'-'.str_pad((string) $correlativo, 8, '0', STR_PAD_LEFT)
            : 'PG-'.(string) $pago->id_pago;

        return [
            'id_pago' => $pago->id_pago,
            'comprobante_electronico' => $esComprobanteElectronico,
            'tipo_comprobante' => $esComprobanteElectronico
                ? ($esFactura ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA')
                : 'CONSTANCIA INTERNA DE PAGO',
            'tipo_documento' => $esComprobanteElectronico ? $tipoCpe : null,
            'serie' => $esComprobanteElectronico ? $serie : null,
            'correlativo' => $esComprobanteElectronico
                ? str_pad((string) $correlativo, 8, '0', STR_PAD_LEFT) : null,
            'numero_comprobante' => $numero,
            'fecha' => $fechaPago?->toDateTimeString(),
            'fecha_pago' => $fechaPago?->toDateTimeString(),
            'fecha_emision' => $esComprobanteElectronico ? (string) $cpe->fecha_emision : null,
            'empresa' => [
                'nombre' => $esComprobanteElectronico
                    ? $cpe->razon_social_emisor
                    : ($config?->nombre_gimnasio ?: 'Mallqui Gym'),
                'ruc' => $esComprobanteElectronico ? $ruc : $config?->ruc,
                'direccion' => $esComprobanteElectronico
                    ? $cpe->direccion_emisor
                    : $config?->direccion,
                'telefono' => $config?->telefono,
                'correo' => $config?->correo,
            ],
            'cliente' => $esComprobanteElectronico && $cpe->nombre_adquirente
                ? $cpe->nombre_adquirente
                : ($cliente ? trim($cliente->nombres.' '.$cliente->apellidos) : null),
            'dni' => $esComprobanteElectronico && $cpe->documento_adquirente_numero
                ? $cpe->documento_adquirente_numero
                : $cliente?->dni,
            'tipo_documento_cliente' => $esComprobanteElectronico ? $cpe->documento_adquirente_tipo : null,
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
            'operaciones_gravadas' => $esComprobanteElectronico ? $cpe->operaciones_gravadas : null,
            'igv' => $esComprobanteElectronico ? $cpe->igv : null,
            'operaciones_exoneradas' => $esComprobanteElectronico ? $cpe->operaciones_exoneradas : null,
            'operaciones_inafectas' => $esComprobanteElectronico ? $cpe->operaciones_inafectas : null,
            'estado_sunat' => $esComprobanteElectronico ? $estado : null,
            'cdr_codigo' => $esComprobanteElectronico ? $cdrCodigo : null,
            'cdr_descripcion' => $esComprobanteElectronico ? $cpe->cdr_descripcion : null,
            'valor_resumen' => $esComprobanteElectronico ? $cpe->valor_resumen : null,
            'qr_texto' => $esComprobanteElectronico ? $cpe->qr_texto : null,
            'verificado_sunat' => $esComprobanteElectronico && $cpe->verificado_sunat_at !== null,
            // Un código de barras interno no es el QR fiscal de SUNAT.
            'codigo_barras' => null,
            'nota_tributaria' => $esComprobanteElectronico
                ? ($esFactura
                    ? 'Factura electrónica vinculada al emisor. Verifica su validez en SUNAT mediante RUC, serie, número, fecha e importe.'
                    : 'Boleta electrónica vinculada al emisor. Verifica su validez en SUNAT mediante RUC, serie, número, fecha e importe.')
                : 'Constancia de pago del gimnasio. No constituye una boleta de venta electrónica. La emisión tributaria requiere RUC habilitado, un emisor autorizado y el registro del CPE ante SUNAT.',
        ];
    }
}

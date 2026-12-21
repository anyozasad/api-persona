<?php

namespace App\Support;

use Carbon\Carbon;
use Throwable;

/**
 * Validación de coherencia de datos de boleta (03) o factura (01) con el QR tributario.
 * Un QR coherente NO acredita emisión SUNAT: requiere CPE emitido y consulta/acuse real.
 * Estructura SUNAT: RUC|TIPO|SERIE|NUMERO|IGV|TOTAL|FECHA|TIPO_DOC|DOC|RESUMEN
 */
final class BoletaElectronicaValidator
{
    public static function esCoherente(array $datos, string $tipoCliente = 'tipo_documento_cliente', string $numeroCliente = 'numero_documento_cliente'): bool
    {
        $ruc = trim((string) ($datos['ruc_emisor'] ?? ''));
        $serie = strtoupper(trim((string) ($datos['serie'] ?? '')));
        $correlativo = (string) ($datos['correlativo'] ?? '');
        $tipo = trim((string) ($datos['tipo_documento'] ?? ''));
        $qr = trim((string) ($datos['qr_texto'] ?? ''));
        $resumen = trim((string) ($datos['valor_resumen'] ?? ''));
        $estado = strtoupper(trim((string) ($datos['estado_sunat'] ?? '')));
        $cdr = trim((string) ($datos['cdr_codigo'] ?? ''));
        $proveedor = strtoupper(trim((string) ($datos['proveedor_emision'] ?? '')));
        $esSeeSol = in_array($proveedor, ['SUNAT SEE-SOL', 'SUNAT SOL', 'SEE-SOL'], true)
            && $estado === 'INFORMADA'
            && trim((string) ($datos['referencia_proveedor'] ?? '')) !== '';
        // Una boleta emitida en el portal SUNAT SEE-SOL puede no tener CDR independiente.
        // Si el emisor es PSE/OSE/SEE del contribuyente, exigir acuse auténtico.

        if (!in_array($tipo, ['01', '03'], true) || preg_match('/^\d{11}$/', $ruc) !== 1 ||
            preg_match($tipo === '01' ? '/^F[A-Z0-9]{3}$/' : '/^B[A-Z0-9]{3}$/', $serie) !== 1 ||
            !ctype_digit($correlativo) || (int) $correlativo < 1 ||
            !is_numeric($datos['total'] ?? null) ||
            !in_array($estado, ['ACEPTADA', 'INFORMADA'], true) ||
            ($cdr === '' && !$esSeeSol) || $qr === '' || $resumen === '') {
            return false;
        }

        $campos = explode('|', $qr);
        if (count($campos) < 10) return false;
        $campos = array_map('trim', array_slice($campos, 0, 10));
        [$qrRuc, $qrTipo, $qrSerie, $qrNumero, $qrIgv, $qrTotal,
            $qrFecha, $qrTipoCliente, $qrNumeroCliente, $qrResumen] = $campos;

        if (!ctype_digit($qrNumero) ||
            $qrRuc !== $ruc || $qrTipo !== $tipo || $qrSerie !== $serie ||
            (int) $qrNumero !== (int) $correlativo ||
            !is_numeric($qrIgv) || !is_numeric($qrTotal) ||
            abs((float) $qrTotal - (float) $datos['total']) > .009 ||
            abs((float) $qrIgv - (float) ($datos['igv'] ?? 0)) > .009 ||
            !hash_equals($resumen, $qrResumen)) {
            return false;
        }

        try {
            $fechaEmision = Carbon::parse((string) ($datos['fecha_emision'] ?? ''))->format('Y-m-d');
        } catch (Throwable) {
            return false;
        }
        if ($qrFecha !== $fechaEmision) return false;

        // Identidad del adquirente: si fue consignada en el comprobante, debe ser idéntica.
        $tipoAdquirente = trim((string) ($datos[$tipoCliente] ?? ''));
        $docAdquirente = trim((string) ($datos[$numeroCliente] ?? ''));
        if ($tipo === '01' && ($tipoAdquirente !== '6' || !preg_match('/^\d{11}$/', $docAdquirente))) {
            return false;
        }
        if ($tipoAdquirente !== $qrTipoCliente || $docAdquirente !== $qrNumeroCliente) {
            return false;
        }

        return true;
    }
}

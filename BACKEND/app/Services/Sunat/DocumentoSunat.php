<?php

namespace App\Services\Sunat;

use App\Models\PagoMembresia;
use App\Models\Venta;
use Greenter\Model\Client\Client;
use Greenter\Model\Company\Address;
use Greenter\Model\Company\Company;
use Greenter\Model\Sale\FormaPagos\FormaPagoContado;
use Greenter\Model\Sale\Invoice;
use Greenter\Model\Sale\Legend;
use Greenter\Model\Sale\SaleDetail;
use NumberFormatter;

class DocumentoSunat
{
    /** El navegador solo confirma el importe. Los conceptos y montos salen del cobro bloqueado. */
    public function construir(string $origen, int $id, array $pedido, string $serie, int $numero): Invoice
    {
        $esPago = $origen === 'pago';
        $beta = config('sunat.modo') === 'beta';
        if ($esPago) {
            $pago = PagoMembresia::with('clienteMembresia.cliente', 'clienteMembresia.membresia')
                ->lockForUpdate()->findOrFail($id);
            abort_unless($pago->estado_pago === 'Completado', 409, 'El pago aún no está confirmado.');
            $cliente = $pago->clienteMembresia?->cliente;
            $plan = $pago->clienteMembresia?->membresia?->nombre;
            abort_unless(filled($plan), 422, 'Falta identificar el plan cobrado.');
            $total = self::centimos($pago->monto);
            $items = [['M'.$pago->id_cliente_membresia, 'Membresía '.$plan, 1, $total]];
        } else {
            $venta = Venta::with('cliente', 'detalles.producto')->lockForUpdate()->findOrFail($id);
            abort_unless($venta->estado === 'Registrado', 409, 'Solo se emiten ventas registradas y cobradas.');
            $cliente = $venta->cliente;
            $total = self::centimos($venta->total);
            $items = [];
            foreach ($venta->detalles as $linea) {
                $importe = self::centimos($linea->subtotal);
                abort_unless($importe === $linea->cantidad * self::centimos($linea->precio_unitario),
                    422, 'El precio de un producto no coincide con su subtotal.');
                $items[] = ['P'.$linea->id_producto, $linea->producto?->nombre_producto, $linea->cantidad, $importe];
            }
        }
        abort_unless($cliente && $total > 0 && array_sum(array_column($items, 3)) === $total,
            422, 'Revisa el cliente y el detalle del cobro.');
        abort_unless(self::centimos($pedido['total']) === $total, 409, 'El monto cambió. Actualiza el cobro.');

        $factura = $pedido['tipo'] === '01';
        $doc = $factura ? ($pedido['ruc'] ?? '') : trim((string) $cliente->dni);
        $nombre = $factura ? ($pedido['razon_social'] ?? '') : trim($cliente->nombres.' '.$cliente->apellidos);
        if ($beta) {
            $doc = $factura ? '20123456789' : '00000000';
            $nombre = 'CLIENTE DE PRUEBA';
        }
        abort_unless(preg_match($factura ? '/^\d{11}$/' : '/^\d{8}$/', $doc) && filled($nombre),
            422, 'Revisa la identificación del cliente.');
        $adquirente = (new Client)->setTipoDoc($factura ? '6' : '1')
            ->setNumDoc($doc)->setRznSocial(self::texto($nombre, 200));

        $afectacion = config('sunat.afectacion.'.$origen);
        abort_unless(in_array($afectacion, ['10', '20'], true), 503, 'Falta definir la afectación del IGV para este cobro.');
        $gravada = $afectacion === '10';
        $base = 0;
        $detalles = [];
        foreach ($items as [$codigo, $descripcion, $cantidad, $importe]) {
            abort_unless($cantidad > 0 && $importe > 0, 422, 'Revisa los importes y cantidades.');
            $valor = $gravada ? (int) round($importe / 1.18) : $importe;
            $igv = ($importe - $valor) / 100;
            $base += $valor;
            $detalles[] = (new SaleDetail)->setCodProducto($beta ? 'TEST' : $codigo)
                ->setDescripcion($beta ? 'OPERACION DE PRUEBA' : self::texto($descripcion, 250))
                ->setUnidad($esPago ? 'ZZ' : 'NIU')->setCantidad($cantidad)
                ->setMtoValorUnitario($importe / $cantidad / ($gravada ? 118 : 100))
                ->setMtoPrecioUnitario($importe / $cantidad / 100)->setMtoValorVenta($valor / 100)
                ->setMtoBaseIgv($valor / 100)->setPorcentajeIgv($gravada ? 18 : 0)
                ->setTipAfeIgv($afectacion)->setIgv($igv)->setTotalImpuestos($igv);
        }
        if (! $esPago) {
            abort_unless(self::centimos($venta->igv) === $total - $base && self::centimos($venta->subtotal) === $base,
                422, 'El IGV o la base de la venta no coincide con el detalle. Revisa el cobro antes de emitir.');
        }

        $letras = (new NumberFormatter('es_PE', NumberFormatter::SPELLOUT))->format(intdiv($total, 100));
        $leyenda = sprintf('%s CON %02d/100 SOLES', mb_strtoupper($letras), $total % 100);
        $igv = ($total - $base) / 100;
        $cpe = (new Invoice)->setUblVersion('2.1')->setTipoOperacion('0101')->setTipoDoc($pedido['tipo'])
            ->setSerie($serie)->setCorrelativo((string) $numero)->setFechaEmision(now('America/Lima'))
            ->setCompany($this->emisor())->setClient($adquirente)->setTipoMoneda('PEN')
            ->setFormaPago(new FormaPagoContado)->setMtoIGV($igv)->setTotalImpuestos($igv)
            ->setValorVenta($base / 100)->setSubTotal($total / 100)->setMtoImpVenta($total / 100)
            ->setDetails($detalles)->setLegends([(new Legend)->setCode('1000')->setValue($leyenda)]);
        if ($gravada) {
            $cpe->setMtoOperGravadas($base / 100);
        } else {
            $cpe->setMtoOperExoneradas($base / 100);
        }

        return $cpe;
    }

    private function emisor(): Company
    {
        $direccion = (new Address)->setCodigoPais('PE')->setCodLocal(config('sunat.local'))
            ->setUbigueo(config('sunat.ubigeo'))->setDepartamento(self::texto(config('sunat.departamento')))
            ->setProvincia(self::texto(config('sunat.provincia')))->setDistrito(self::texto(config('sunat.distrito')))
            ->setDireccion(self::texto(config('sunat.direccion')));

        return (new Company)->setRuc(config('sunat.ruc'))
            ->setRazonSocial(self::texto(config('sunat.razon_social'), 200))->setAddress($direccion);
    }

    private static function texto(?string $texto, int $max = 255): string
    {
        abort_if(blank($texto) || mb_strlen($texto) > $max || str_contains($texto, ']]>') ||
            preg_match('/[\x00-\x1f]/', $texto), 422, 'Revisa los textos del emisor, cliente y conceptos.');

        return trim($texto);
    }

    private static function centimos(mixed $monto): int
    {
        return (int) round((float) $monto * 100);
    }
}

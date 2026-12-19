<?php

namespace App\Services\Sunat;

use App\Models\ConfiguracionSistema;
use DOMDocument;
use Greenter\Model\Sale\Invoice;
use Illuminate\Support\Facades\DB;
use Throwable;

class EmisionSunat
{
    private const TABLAS = [
        'pago' => ['comprobantes_electronicos', 'id_pago'],
        'venta' => ['comprobantes_electronicos_ventas', 'id_venta'],
    ];

    public function __construct(private DocumentoSunat $documento, private ConexionSunat $conexion) {}

    public function buscar(string $origen, int $id, string $modo): ?object
    {
        return DB::table('sunat_emisiones')->where([
            'modo' => $modo, 'origen' => $origen, 'origen_id' => $id,
        ])->first();
    }

    public function vinculado(string $origen, int $id): bool
    {
        [$tabla, $clave] = self::TABLAS[$origen];

        return DB::table($tabla)->where($clave, $id)->exists();
    }

    public static function vincular(string $origen, int $id, array $datos): void
    {
        DB::transaction(function () use ($origen, $id, $datos) {
            $ruc = ConfiguracionSistema::query()->lockForUpdate()->firstOrFail()->ruc;
            abort_unless($ruc === $datos['ruc_emisor'], 409, 'El emisor cambió.');
            [$tabla, $clave] = self::TABLAS[$origen];
            $numero = ['serie' => $datos['serie'], 'correlativo' => $datos['correlativo']];
            $ocupado = DB::table('sunat_emisiones')->where('modo', 'produccion')
                ->where(function ($q) use ($origen, $id, $numero, $ruc) {
                    $q->where(['origen' => $origen, 'origen_id' => $id])->orWhere($numero + ['ruc' => $ruc]);
                })->exists();
            abort_if($ocupado || DB::table($tabla)->where($clave, $id)->exists(), 409, 'El cobro o número ya está reservado.');
            foreach (self::TABLAS as [$destino]) {
                abort_if(DB::table($destino)->where($numero + ['ruc_emisor' => $ruc])->exists(), 409, 'Número ya vinculado.');
            }
            DB::table($tabla)->insert($datos + [
                $clave => $id, 'verificado_sunat_at' => null, 'created_at' => now(), 'updated_at' => now(),
            ]);
        });
    }

    public function emitir(string $origen, int $id, array $pedido, int $usuario): object
    {
        $modo = config('sunat.modo');
        abort_unless(in_array($modo, ['beta', 'produccion'], true), 503, 'La emisión directa está desactivada.');
        abort_unless($pedido['modo'] === $modo, 409, 'El ambiente cambió. Vuelve a abrir la operación.');
        [$fila, $nueva] = DB::transaction(function () use ($origen, $id, $pedido, $usuario, $modo) {
            // Todos los canales bloquean la misma fila antes de asignar o vincular una serie.
            $empresa = ConfiguracionSistema::query()->lockForUpdate()->firstOrFail();
            if ($existente = $this->buscar($origen, $id, $modo)) {
                abort_unless($existente->tipo === $pedido['tipo'], 409, 'El cobro ya tiene otro tipo de comprobante.');

                return [$existente, false];
            }
            abort_if($this->vinculado($origen, $id), 409, 'El cobro ya tiene un comprobante.');
            $tipo = $pedido['tipo'];
            $ruc = config('sunat.ruc');
            $serie = config('sunat.serie.'.$tipo);
            $inicio = config('sunat.inicio.'.$tipo);
            abort_unless(preg_match('/^\d{11}$/', (string) $ruc)
                && preg_match('/^\d{6}$/', (string) config('sunat.ubigeo'))
                && preg_match('/^\d{4}$/', (string) config('sunat.local'))
                && preg_match($tipo === '03' ? '/^B[A-Z0-9]{3}$/' : '/^F[A-Z0-9]{3}$/', (string) $serie)
                && preg_match('/^[1-9]\d{0,7}$/', (string) $inicio),
                503, 'Revisa el RUC, el local, el ubigeo, la serie y el primer correlativo en el servidor.');
            if ($modo === 'produccion') {
                abort_unless($ruc === $empresa->ruc && filled(config('sunat.usuario'))
                    && strtoupper(config('sunat.usuario')) !== 'MODDATOS' && filled(config('sunat.clave'))
                    && ! config('app.debug'), 503, 'Revisa el RUC del gimnasio, el usuario SOL y la configuración de producción.');
            }
            $ultimo = DB::table('sunat_emisiones')->where(compact('modo', 'ruc', 'serie'))->max('correlativo');
            if ($modo === 'produccion') {
                foreach (self::TABLAS as [$destino]) {
                    $ultimo = max($ultimo, DB::table($destino)->where('ruc_emisor', $ruc)
                        ->where('serie', $serie)->max('correlativo'));
                }
            }
            $numero = max((int) $inicio, 1 + (int) $ultimo);
            abort_if($numero > 99999999, 409, 'La serie se agotó.');
            $cpe = $this->documento->construir($origen, $id, $pedido, $serie, $numero);
            $xml = $this->conexion->firmar($cpe);
            $datos = $this->datos($cpe, $origen, $xml);
            $pk = DB::table('sunat_emisiones')->insertGetId([
                'modo' => $modo, 'origen' => $origen, 'origen_id' => $id, 'usuario_id' => $usuario,
                'ruc' => $ruc, 'tipo' => $tipo, 'serie' => $serie, 'correlativo' => $numero,
                'estado' => 'ENVIANDO', 'xml' => $xml, 'datos' => json_encode($datos, JSON_THROW_ON_ERROR),
                'created_at' => now(), 'updated_at' => now(),
            ]);

            return [DB::table('sunat_emisiones')->find($pk), true];
        });

        // Una solicitud repetida nunca vuelve a llamar a sendBill.
        return $nueva ? $this->procesar($fila, false) : $fila;
    }

    public function recuperar(object $fila): object
    {
        return $this->procesar($fila, true);
    }

    private function procesar(object $fila, bool $consulta): object
    {
        if ($consulta) {
            abort_unless($fila->modo === 'produccion', 409, 'La consulta de CDR requiere producción.');
        }
        if (! in_array($fila->estado, ['ENVIANDO', 'REVISAR'], true)) {
            return $fila;
        }
        $estado = 'REVISAR';
        $mensaje = 'Sin constancia verificable. Comprueba el estado antes de cualquier otra emisión.';
        $codigo = $zip = null;
        try {
            $resultado = $consulta ? $this->conexion->consultar($fila) : $this->conexion->enviar($fila);
            $cdr = $resultado->getCdrResponse();
            $ref = $cdr?->getId();
            $coincide = preg_match('/^([BF][A-Z0-9]{3})-(\d{1,8})$/', (string) $ref, $partes)
                && $partes[1] === $fila->serie && (int) $partes[2] === (int) $fila->correlativo;
            if ($coincide && $resultado->getCdrZip() && preg_match('/^\d{1,5}$/', (string) $cdr->getCode())) {
                $codigo = $cdr->getCode();
                $zip = base64_encode($resultado->getCdrZip());
                $mensaje = mb_substr(implode(' ', [$cdr->getDescription(), ...($cdr->getNotes() ?? [])]), 0, 2000);
                if ($resultado->isSuccess() && $codigo === '0') {
                    $estado = 'ACEPTADA';
                } elseif ((int) $codigo >= 2000 && (int) $codigo < 4000) {
                    $estado = 'RECHAZADA';
                }
            } elseif ($resultado->getError()) {
                $error = $resultado->getError()->getCode();
                $codigo = preg_match('/^\d{1,5}$/', (string) $error) ? $error : null;
            }
        } catch (Throwable $error) {
            // Un timeout no implica rechazo. No registrar sobres SOAP con credenciales.
            logger()->warning('SUNAT sin respuesta verificable', ['emision' => $fila->id, 'clase' => $error::class]);
        }

        return DB::transaction(function () use ($fila, $estado, $codigo, $mensaje, $zip) {
            $registro = DB::table('sunat_emisiones')->lockForUpdate()->find($fila->id);
            if (! in_array($registro->estado, ['ENVIANDO', 'REVISAR'], true)) {
                return $registro;
            }
            if ($estado === 'ACEPTADA' && $registro->modo === 'produccion') {
                [$tabla, $clave] = self::TABLAS[$registro->origen];
                DB::table($tabla)->insert(json_decode($registro->datos, true, flags: JSON_THROW_ON_ERROR) + [
                    $clave => $registro->origen_id, 'estado_sunat' => $estado, 'cdr_codigo' => $codigo,
                    'cdr_descripcion' => $mensaje, 'verificado_sunat_at' => now(),
                    'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            DB::table('sunat_emisiones')->where('id', $registro->id)->update([
                'estado' => $estado, 'codigo' => $codigo, 'mensaje' => $mensaje,
                'cdr_base64' => $zip, 'updated_at' => now(),
            ]);

            return DB::table('sunat_emisiones')->find($registro->id);
        });
    }

    private function datos(Invoice $cpe, string $origen, string $xml): array
    {
        $dom = new DOMDocument;
        $dom->loadXML($xml, LIBXML_NONET);
        $resumen = $dom->getElementsByTagNameNS('http://www.w3.org/2000/09/xmldsig#', 'DigestValue')->item(0)?->textContent;
        $fecha = $cpe->getFechaEmision();
        abort_unless($resumen && $dom->getElementsByTagName('IssueDate')->item(0)?->textContent === $fecha->format('Y-m-d'),
            503, 'El documento firmado no contiene el resumen o la fecha esperados.');
        $empresa = $cpe->getCompany();
        $cliente = $cpe->getClient();
        $pago = $origen === 'pago';
        $qr = implode('|', [$empresa->getRuc(), $cpe->getTipoDoc(), $cpe->getSerie(), $cpe->getCorrelativo(),
            number_format($cpe->getMtoIGV(), 2, '.', ''), number_format($cpe->getMtoImpVenta(), 2, '.', ''),
            $fecha->format('Y-m-d'), $cliente->getTipoDoc(), $cliente->getNumDoc(), $resumen]);

        return [
            'tipo_documento' => $cpe->getTipoDoc(), 'serie' => $cpe->getSerie(), 'correlativo' => $cpe->getCorrelativo(),
            'fecha_emision' => $fecha->format('Y-m-d H:i:s'), 'ruc_emisor' => $empresa->getRuc(),
            'razon_social_emisor' => $empresa->getRazonSocial(), 'direccion_emisor' => $empresa->getAddress()->getDireccion(),
            ($pago ? 'documento_adquirente_tipo' : 'tipo_documento_cliente') => $cliente->getTipoDoc(),
            ($pago ? 'documento_adquirente_numero' : 'numero_documento_cliente') => $cliente->getNumDoc(),
            ($pago ? 'nombre_adquirente' : 'nombre_cliente') => $cliente->getRznSocial(),
            'operaciones_gravadas' => $cpe->getMtoOperGravadas() ?? 0, 'operaciones_exoneradas' => $cpe->getMtoOperExoneradas() ?? 0,
            'total' => $cpe->getMtoImpVenta(), 'igv' => $cpe->getMtoIGV(), 'moneda' => 'PEN',
            'valor_resumen' => $resumen, 'qr_texto' => $qr, 'proveedor_emision' => 'SUNAT SEE del contribuyente',
            'referencia_proveedor' => $cpe->getName(),
        ];
    }
}

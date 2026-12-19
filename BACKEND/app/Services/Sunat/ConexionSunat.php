<?php

namespace App\Services\Sunat;

use Greenter\Model\Response\BillResult;
use Greenter\Model\Response\StatusCdrResult;
use Greenter\Model\Sale\Invoice;
use Greenter\See;
use Greenter\Ws\Services\ConsultCdrService;
use Greenter\Ws\Services\SoapClient;
use Greenter\Ws\Services\SunatEndpoints;
use Greenter\Ws\Services\WsdlProvider;
use Greenter\XMLSecLibs\Sunat\SignedXml;
use Greenter\XMLSecLibs\XMLSecurityDSig;
use Greenter\XMLSecLibs\XMLSecurityKey;

class ConexionSunat
{
    private function cliente(string $modo, string $ruc, bool $consulta = false): SoapClient
    {
        abort_unless(in_array($modo, ['beta', 'produccion'], true)
            && $modo === config('sunat.modo') && $ruc === config('sunat.ruc'), 409, 'Cambió el emisor o el ambiente.');

        $cliente = new ClienteSoapSunat($consulta ? WsdlProvider::getConsultPath() : '');
        if ($modo === 'beta') {
            $cliente->setService(SunatEndpoints::FE_BETA);
            $cliente->setCredentials($ruc.'MODDATOS', 'moddatos');
        } else {
            $cliente->setService($consulta ? SunatEndpoints::FE_CONSULTA_CDR : SunatEndpoints::FE_PRODUCCION);
            $cliente->setCredentials($ruc.config('sunat.usuario'), config('sunat.clave'));
        }

        return $cliente;
    }

    private function certificadoPrueba(): string
    {
        $clave = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        $solicitud = openssl_csr_new(['commonName' => 'EMISOR DE PRUEBA', 'countryName' => 'PE'], $clave);
        $certificado = openssl_csr_sign($solicitud, null, $clave, 1);
        openssl_x509_export($certificado, $publica);
        openssl_pkey_export($clave, $privada);

        return $privada.$publica;
    }

    private function certificadoEmisor(): string
    {
        $ruta = config('sunat.certificado');
        abort_unless($ruta && is_file($ruta) && is_readable($ruta), 503, 'Falta configurar el certificado de emisión.');
        $pem = file_get_contents($ruta);
        $cert = openssl_x509_parse($pem);
        abort_unless($cert && $cert['validFrom_time_t'] <= time() && $cert['validTo_time_t'] > time()
            && openssl_x509_check_private_key($pem, $pem), 503, 'Revisa la vigencia y la clave privada del certificado.');

        return $pem;
    }

    public function firmar(Invoice $documento): string
    {
        $pem = config('sunat.modo') === 'beta' ? $this->certificadoPrueba() : $this->certificadoEmisor();
        $firma = new SignedXml;
        $firma->setSignatureAlgorithm(XMLSecurityKey::RSA_SHA256);
        $firma->setDigestAlgorithm(XMLSecurityDSig::SHA256);
        $see = new See(SoapClient::createSecure(), $firma);
        $see->setCertificate($pem);

        return $see->getXmlSigned($documento);
    }

    public function enviar(object $fila): BillResult
    {
        $see = new See($this->cliente($fila->modo, $fila->ruc));

        return $see->sendXml(Invoice::class, self::nombre($fila), $fila->xml);
    }

    public function consultar(object $fila): StatusCdrResult
    {
        abort_unless($fila->modo === 'produccion', 409);
        $servicio = new ConsultCdrService;
        $servicio->setClient($this->cliente($fila->modo, $fila->ruc, true));

        return $servicio->getStatusCdr($fila->ruc, $fila->tipo, $fila->serie, $fila->correlativo);
    }

    public static function nombre(object $fila): string
    {
        return implode('-', [$fila->ruc, $fila->tipo, $fila->serie, $fila->correlativo]);
    }
}

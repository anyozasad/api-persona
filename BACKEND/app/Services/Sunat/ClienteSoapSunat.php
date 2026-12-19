<?php

namespace App\Services\Sunat;

use Greenter\Ws\Services\SoapClient;
use Greenter\Ws\Services\SunatEndpoints;
use Illuminate\Support\Facades\Http;
use SoapFault;

/** Conserva el contrato SOAP de Greenter y usa el transporte HTTPS de Laravel con límites de tiempo. */
final class ClienteSoapSunat extends SoapClient
{
    public function __construct(string $wsdl = '')
    {
        parent::__construct($wsdl, self::secureParameters());
    }

    public function __doRequest(string $request, string $location, string $action, int $version, bool $oneWay = false): ?string
    {
        if (! in_array($location, [SunatEndpoints::FE_BETA, SunatEndpoints::FE_PRODUCCION, SunatEndpoints::FE_CONSULTA_CDR], true)) {
            throw new SoapFault('Client', 'Destino SUNAT no permitido.');
        }
        $respuesta = Http::connectTimeout(8)->timeout(25)->withoutRedirecting()
            ->withHeaders(['SOAPAction' => '"'.$action.'"'])
            ->withBody($request, 'text/xml; charset=utf-8')->post($location);

        // Un fallo SOAP válido también puede llegar con HTTP 500.
        if (! $respuesta->successful() && $respuesta->status() !== 500) {
            throw new SoapFault('HTTP', 'SUNAT no disponible.');
        }

        return $respuesta->body();
    }
}

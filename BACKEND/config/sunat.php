<?php

// El ambiente de pruebas no lee la identidad, el certificado ni las claves de producción.
if (env('SUNAT_MODO') === 'beta') {
    return [
        'modo' => 'beta',
        'ruc' => '20123456789',
        'razon_social' => 'EMISOR DE PRUEBA',
        'direccion' => 'CALLE DE PRUEBA 123',
        'ubigeo' => '150101',
        'departamento' => 'LIMA',
        'provincia' => 'LIMA',
        'distrito' => 'LIMA',
        'local' => '0000',
        'serie' => ['03' => 'B001', '01' => 'F001'],
        'inicio' => ['03' => 1, '01' => 1],
        'afectacion' => [
            'pago' => env('SUNAT_IGV_MEMBRESIAS', '10') ?: '10',
            'venta' => env('SUNAT_IGV_PRODUCTOS', '10') ?: '10',
        ],
    ];
}

return [
    // Nunca cambiar el destino SOAP desde una solicitud HTTP.
    'modo' => env('SUNAT_MODO', 'desactivado'),
    'ruc' => env('SUNAT_RUC'),
    'razon_social' => env('SUNAT_RAZON_SOCIAL'),
    'direccion' => env('SUNAT_DIRECCION'),
    'ubigeo' => env('SUNAT_UBIGEO'),
    'departamento' => env('SUNAT_DEPARTAMENTO'),
    'provincia' => env('SUNAT_PROVINCIA'),
    'distrito' => env('SUNAT_DISTRITO'),
    'local' => env('SUNAT_LOCAL', '0000'),
    'certificado' => env('SUNAT_CERTIFICADO_PEM'),
    'usuario' => env('SUNAT_USUARIO_SOL'),
    'clave' => env('SUNAT_CLAVE_SOL'),
    'serie' => ['03' => env('SUNAT_SERIE_BOLETA'), '01' => env('SUNAT_SERIE_FACTURA')],
    'inicio' => ['03' => env('SUNAT_INICIO_BOLETA'), '01' => env('SUNAT_INICIO_FACTURA')],
    'afectacion' => ['pago' => env('SUNAT_IGV_MEMBRESIAS'), 'venta' => env('SUNAT_IGV_PRODUCTOS')],
];

# Comprobantes electrónicos de Mallqui Gym

Desde **Pagos y SUNAT**, abre el botón **SUNAT** de una membresía pagada. Para productos, elige **Comprobantes de ventas** y busca la venta cobrada. Selecciona boleta o factura, revisa los datos y confirma el envío. La acción es exclusiva del administrador. Un pedido, una reserva o un pago pendiente no habilitan la emisión.

El administrador puede seguir vinculando una boleta emitida por otro canal. Para un mismo cobro debe elegir un solo canal. Las referencias internas PG y VTA sirven para identificar la operación.

## Probar sin datos de producción

1. En un entorno de pruebas con PHP 8.3, habilita SOAP, OpenSSL, DOM, cURL, mbstring e intl. Ejecuta `composer install` en `BACKEND` y aplica las migraciones con `php artisan migrate`. Render prepara también la nueva tabla mediante `deploy/start-render.sh`.
2. En el entorno de Laravel define `SUNAT_MODO=beta`, ejecuta `php artisan config:clear` y reinicia el servicio. Usa una base de pruebas con configuración del gimnasio y operaciones ficticias. En `FRONTEND/suma-angular` ejecuta `npm ci` y `npm run build` para publicar el panel con la API actualizada.
3. Envía una operación de prueba desde el panel. El servidor genera una clave temporal, firma el XML UBL 2.1 y llama a `sendBill` en SUNAT beta. Usa un emisor, adquirente y descripciones de prueba. El importe y las cantidades provienen del cobro seleccionado.
4. Comprueba el número, la respuesta y las descargas de XML y CDR. La etiqueta **PRUEBA** identifica los archivos sin valor fiscal. Las pruebas quedan separadas en `sunat_emisiones` y no llegan al socio.

Con `SUNAT_MODO=desactivado` se conserva el flujo de vinculación manual. Es el valor predeterminado.

## Preparar la emisión real

Confirma con el responsable tributario la modalidad de emisión aplicable al RUC, los tipos de comprobante permitidos, el tratamiento de cada operación, las series y la numeración disponible. Este conector implementa envío individual directo a SUNAT para operaciones nacionales al contado en soles. Si el emisor debe operar con OSE o requiere otras reglas, usa el canal autorizado para ese caso.

Configura los siguientes valores únicamente en el servidor de Laravel. Hay una lista sin credenciales en `.env.example`.

| Variables | Valor esperado |
| --- | --- |
| `SUNAT_RUC`, `SUNAT_RAZON_SOCIAL` | Identidad fiscal del emisor. El RUC debe coincidir con la configuración del gimnasio. |
| `SUNAT_DIRECCION`, `SUNAT_UBIGEO`, `SUNAT_DEPARTAMENTO`, `SUNAT_PROVINCIA`, `SUNAT_DISTRITO`, `SUNAT_LOCAL` | Domicilio, ubigeo de seis dígitos y código de establecimiento de cuatro dígitos. |
| `SUNAT_USUARIO_SOL`, `SUNAT_CLAVE_SOL` | Usuario secundario habilitado para el servicio y su clave privada. Escribe el usuario sin anteponer el RUC. |
| `SUNAT_CERTIFICADO_PEM` | Ruta absoluta de un archivo secreto con certificado vigente y clave privada PEM legible por el proceso. Por ejemplo, `/etc/secrets/emisor.pem`. Móntalo fuera del repositorio y del directorio público. |
| `SUNAT_SERIE_BOLETA`, `SUNAT_INICIO_BOLETA` | Serie B de cuatro caracteres y primer correlativo disponible. |
| `SUNAT_SERIE_FACTURA`, `SUNAT_INICIO_FACTURA` | Serie F de cuatro caracteres y primer correlativo disponible. Deja en blanco la serie de cualquier tipo que el emisor no utilice. |
| `SUNAT_IGV_MEMBRESIAS`, `SUNAT_IGV_PRODUCTOS` | Código 10 para gravado al 18 % incluido en el precio o 20 para exonerado. Confirma por separado ambos valores. La venta debe cuadrar con el IGV guardado. |

Usa series exclusivas para esta integración. La aplicación comprueba los números que ya conoce. No consulta series usadas fuera del sistema. Revisa las dependencias y el respaldo de la base, configura `APP_DEBUG=false` y activa `SUNAT_MODO=produccion` solo tras la autorización del emisor. Reinicia el servicio con la configuración actualizada. Desde entonces el botón de emisión genera una operación real.

## Seguimiento

- **ACEPTADA** en producción indica que llegó un CDR con código 0 y la serie y el correlativo esperados. Se vincula el comprobante al cobro y se muestra el QR fiscal al socio.
- **ENVIANDO** o **REVISAR** conserva la reserva. En producción usa **Consultar CDR** para recuperar una respuesta sin volver a emitir. Si persiste, concilia la operación con SUNAT antes de actuar.
- **RECHAZADA** conserva el archivo y el motivo para que el responsable revise la corrección. El panel evita emitir otro comprobante para ese cobro.
- Conserva los XML y CDR con copias de seguridad privadas. Los archivos están en la base de datos. Las credenciales y las claves privadas quedan fuera de las tablas de emisión.

El alcance actual cubre boletas y facturas de venta simple. No automatiza notas de crédito o débito, bajas, corrección de rechazos, detracciones, ventas mixtas, redondeos especiales ni leyendas específicas de regímenes especiales. Si una operación requiere alguno de esos supuestos, resuélvela con el responsable fiscal antes de emitir.

## Referencias

- [SUNAT · Sistema de emisión del contribuyente](https://cpe.sunat.gob.pe/sistema_emision/see_contribuyente)
- [SUNAT · Servicios web disponibles](https://orientacion.sunat.gob.pe/guias-manuales-y-servicios-web)
- [Consulta pública de validez del comprobante](https://ww3.sunat.gob.pe/ol-ti-itconsvalicpe/ConsValiCpe.htm)

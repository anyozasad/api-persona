# Boleta electrónica SUNAT - Mallqui Gym

## Qué está implementado

1. Las ventas cobradas se identifican con una referencia INTERNA VTA-XXXXXXXX.
   **VTA no es una serie fiscal**. Está prohibido inventar B001 al registrar una venta.
2. El administrador puede vincular mediante /api/ventas/{idVenta}/boleta-electronica
   **únicamente una boleta (tipo 03) previamente emitida** por SUNAT SEE-SOL,
   un PSE o un OSE, después del pago. No se emite automáticamente desde Laravel.
3. Antes de vincular, se comprueban serie, RUC emisor, importe, IGV, fecha,
   número, resumen y datos del comprador contra el texto QR original del emisor.
   La vinculación NO certifica autenticidad ante SUNAT.
4. El cliente autenticado puede consultar la representación impresa, un QR
   escaneable construido exclusivamente del texto fiscal del emisor, y acceder a
   la consulta pública de SUNAT. La base no marca "verificado" automáticamente.
5. La boleta NO aparece como original cuando todavía no hay un CPE vinculado.

## Requisitos para que sea una boleta auténtica y válida

- Mallqui Gym debe contar con RUC activo, condición de emisor electrónico
  habilitada según su modalidad y requisitos tributarios.
- La boleta tiene que ser emitida con serie Bxxx y correlativo por **un sistema
  de emisión autorizado** (SEE-SOL o proveedor PSE/OSE), con XML y firma si
  corresponde según la modalidad.
- El CPE debe enviarse/informarse conforme al esquema de emisión y los plazos
  vigentes, y contar con la respuesta oficial que corresponda.
- Guardar XML firmado, respuesta CDR/resumen diario, constancias y el documento
  entregado por el emisor para auditoría.
- Comprobar con datos reales en:
  https://ww3.sunat.gob.pe/ol-ti-itconsvalicpe/ConsValiCpe.htm

## Para emisión automática

Hace falta elegir **un proveedor emisor autorizado** y configurar sus credenciales
en el backend seguro (variables de entorno / bóveda del hosting, NUNCA en GitHub).
Si se utiliza SEE del contribuyente, se requiere el certificado digital y el
mecanismo de firma, envío y/o resumen diario correspondiente. Una vez elegida
la modalidad, implementar el adaptador concreto para su API, transacciones
idempotentes, reintentos y validación de respuesta.

El sistema no inventa datos fiscales ni declara aceptación de SUNAT por su cuenta.

Fuente: https://cpe.sunat.gob.pe/tipos_de_comprobantes/boleta

Nota: en SEE-SOL SUNAT emite y conserva directamente. No se requiere una CDR independiente como en ciertos flujos del contribuyente/PSE; se conserva la referencia del portal. La vinculación manual requiere comprobar su validez en SUNAT.

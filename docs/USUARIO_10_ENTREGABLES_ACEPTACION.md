# Mallqui Gym — 10 entregables del módulo Usuario

**Objetivo:** que las operaciones principales de un socio funcionen de extremo a extremo, con Laravel, MySQL y el panel del entrenador/administración. No se añaden botones duplicados. Las rutas privadas exigen autenticación.

## Criterio de cierre de cada sprint

La implementación de una pantalla no basta. Para dar una actividad por aceptada se exige: navegación correcta, acción autorizada, validación de errores, respuesta del servidor, persistencia y lectura posterior de la **misma** fila de MySQL, y evidencia de navegador. Ninguna prueba de CI puede declarar que la base real de un gimnasio esté validada.

| Sprint | Entregable seleccionado | Verificación automatizada en base de pruebas | Aceptación en el gimnasio |
|---|---|---|---|
| U01 | Registro de socio e inicio de sesión | `UsuarioCuentaAceptacionTest`: crea socio + cuenta, login, GET /auth/me y cierre | Registrar socio autorizado y confirmar su ficha sin duplicados |
| U02 | Recuperación y cambio de contraseña | `UsuarioCuentaAceptacionTest`: cambio, correo, código por DNI, token inválido y consumo único | Verificar recepción real de email/código con cuenta autorizada |
| U03 | Entrenador asigna rutina y Usuario la consulta | `PortalEntrenadorFlowTest`: solicitud, publicación y ocultación de borradores | Entrar con entrenador y socio; comparar rutina y ejercicios |
| U04 | Reservar, reprogramar y cancelar una clase | `ReservaClienteFlowTest`: cupos, duplicados, reprogramación y cancelación | Confirmar las tres acciones desde la interfaz y comprobar agenda |
| U05 | Membresía y vigencia después de confirmación | `MembresiaProcesoFlowTest` + `PortalPagoEfectivoFlowTest` | Recepción confirma pago y socio visualiza estado actualizado |
| U06 | Enviar pedido y consultarlo en administración | `ComunicacionClienteAdminFlowTest`: stock, carrito y solicitud | Recepción ve el mismo pedido sin venta ni cobro automático |
| U07 | Crear soporte y recibir la respuesta del personal | `ComunicacionClienteAdminFlowTest`: consulta, respuesta y notificación | El socio lee la respuesta desde Ayuda |
| U08 | Avisos, perfil y cierre de sesión | `ComunicacionClienteAdminFlowTest` + `UsuarioCuentaAceptacionTest` | Modificar perfil, ver aviso y cerrar sesión en navegador |
| U09 | Navegación y velocidad en celular | `e2e-usuario-10-flujos.mjs`: Chromium 390px, rutas, desbordes y errores JavaScript | Comprobar en un Android real y una red móvil normal |
| U10 | Persistencia MySQL tras recarga | `ReservaClienteFlowTest` + `UsuarioCuentaAceptacionTest`; Chromium hace F5 y recupera cuenta | Recargar cada pantalla y comparar los registros con MySQL real |

## Ejecución automática

Workflow: `.github/workflows/mallqui-usuario-10-flujos.yml`.

- Usa exclusivamente `CI=true`, `APP_ENV=testing` y `DB_DATABASE=mallqui_gym_e2e`.
- Los grupos U01–U08 y U10 ejecutan pruebas HTTP y de persistencia desde `scripts/validar_usuario_10_flujos.sh`; su reporte se guarda en `usuario-10-flujos-resultados.md`.
- U09 ejecuta navegador real con un socio ficticio creado únicamente en la base de pruebas, capturas móviles de 390px y prueba de sesión tras actualizar. Evidencia en `FRONTEND/suma-angular/evidencias-usuario/`.
- Cualquier fallo del workflow bloquea la declaración de aceptación automatizada. Las capturas son del entorno de prueba, no evidencia de que un socio real realizó la acción.

## Estado honesto

Las diez actividades son **entregables a cerrar**, no «10/10 aprobados» por haber marcado casillas. Las pruebas automatizadas no sustituyen la aceptación manual en las tres interfaces (Usuario, Entrenador y Dashboard), ni certifican un proveedor de correo o el equipo Android real. No se debe ejecutar `migrate:fresh`, semillas de prueba ni el script de aceptación sobre `gym_system` de producción.

**Diseño:** conservar menú sencillo: Inicio, Mis rutinas, Clases, Membresía, Productos y Ayuda. Mis reservas se consulta desde Clases, Mis pedidos desde Productos, perfil y avisos desde la cabecera. No añadir funciones administrativas dentro de Usuario.

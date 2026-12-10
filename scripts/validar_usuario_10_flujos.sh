#!/usr/bin/env bash
# Verificación funcional de los 10 entregables del socio.
# Solo se permite en la base efímera de CI. Nunca usar sobre gym_system.
set -uo pipefail
if [[ "${CI:-}" != "true" || "${APP_ENV:-}" != "testing" || "${DB_DATABASE:-}" != "mallqui_gym_e2e" ]]; then
  echo "SEGURIDAD: usar solo CI + APP_ENV=testing + DB_DATABASE=mallqui_gym_e2e." >&2
  exit 2
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/BACKEND" || exit 2
REPORT="$ROOT/usuario-10-flujos-resultados.md"
printf '# Mallqui Gym: aceptación del módulo Usuario (base temporal)\n\n' > "$REPORT"
printf 'El reporte corresponde a pruebas automatizadas en MySQL temporal, nunca a los datos del gimnasio.\n\n' >> "$REPORT"
printf '| Entregable | Resultado |\n|---|---|\n' >> "$REPORT"
fallos=0

probar () {
  local numero="$1"; shift
  local nombre="$1"; shift
  echo
  echo "============================================================"
  echo "ENTREGABLE $numero: $nombre"
  echo "============================================================"
  local ok=1
  local filtro
  # Cada caso recibe esquema temporal limpio: las pruebas legacy pueden
  # recrear tablas y afectar otros filtros ejecutados después.
  for filtro in "$@"; do
    if ! php artisan migrate:fresh --force; then
      echo "ERROR: no se pudo recrear MySQL temporal para $filtro" >&2
      ok=0
      continue
    fi
    if ! php artisan test --filter="$filtro"; then
      ok=0
    fi
  done
  if [[ "$ok" == "1" ]]; then
    printf '| %s. %s | Aprobado en CI |\n' "$numero" "$nombre" >> "$REPORT"
  else
    printf '| %s. %s | Falló en CI |\n' "$numero" "$nombre" >> "$REPORT"
    fallos=$((fallos+1))
  fi
}

probar 1 "Registro e inicio de sesión" \
  'UsuarioCuentaAceptacionTest::test_registro_login_consulta_cuenta_y_cierre_de_sesion'

probar 2 "Recuperación y cambio de contraseña" \
  'UsuarioCuentaAceptacionTest::test_cambio_de_contrasena_rechaza_la_clave_anterior_y_guarda_la_nueva' \
  'UsuarioCuentaAceptacionTest::test_recuperacion_por_correo_no_filtra_si_existe_la_cuenta_y_restablece_con_token_valido' \
  'UsuarioCuentaAceptacionTest::test_recuperacion_por_dni_valida_el_codigo_y_no_permite_reutilizarlo'

probar 3 "Rutinas sincronizadas con Entrenador" \
  'PortalEntrenadorFlowTest::test_solicitud_rutina_del_socio_llega_al_entrenador_y_se_responde_al_publicar' \
  'PortalEntrenadorFlowTest::test_socio_solo_recibe_rutina_publicada_y_no_borradores_del_entrenador'

probar 4 "Reservar, reprogramar y cancelar clases" \
  'ReservaClienteFlowTest::test_cliente_con_plan_valido_puede_reservar_y_no_duplica' \
  'ReservaClienteFlowTest::test_socio_reprograma_misma_reserva_sin_duplicarla_y_libera_su_cupo_anterior' \
  'ReservaClienteFlowTest::test_dashboard_puede_registrar_editar_y_cancelar_reserva_sin_borrar_historial'

probar 5 "Confirmación de membresía y vigencia" \
  'MembresiaProcesoFlowTest::test_renovacion_extiende_periodo_y_registra_nuevo_pago' \
  'PortalPagoEfectivoFlowTest::test_yape_pendiente_no_activa_membresia_hasta_confirmacion_de_recepcion'

probar 6 "Pedido visible en Administración" \
  'ComunicacionClienteAdminFlowTest::test_pedido_de_producto_valida_stock_y_registra_solicitud_para_recepcion' \
  'ComunicacionClienteAdminFlowTest::test_carrito_guarda_varios_productos_en_una_solicitud_con_total_del_servidor'

probar 7 "Soporte enviado, respondido y notificado" \
  'ComunicacionClienteAdminFlowTest::test_cliente_crea_soporte_admin_responde_y_cliente_recibe_notificacion'

probar 8 "Avisos, perfil y cierre de sesión" \
  'ComunicacionClienteAdminFlowTest::test_admin_envia_aviso_y_cliente_puede_marcarlo_como_leido' \
  'UsuarioCuentaAceptacionTest::test_registro_login_consulta_cuenta_y_cierre_de_sesion' \
  'UsuarioCuentaAceptacionTest::test_edicion_de_perfil_se_puede_volver_a_leer_de_mysql'

# El entregable 9 se comprueba con Playwright y viewport real de 390px.
printf '| 9. Velocidad y navegación en celular | Verificar en prueba de Chromium separada |\n' >> "$REPORT"

probar 10 "Persistencia real después de volver a consultar MySQL" \
  'ReservaClienteFlowTest::test_dashboard_guarda_y_vuelve_a_leer_la_reserva_de_mysql' \
  'UsuarioCuentaAceptacionTest::test_cambio_de_contrasena_rechaza_la_clave_anterior_y_guarda_la_nueva'

printf '\nFallas de integración PHP: %s. El punto 9 se ejecuta en navegador por separado.\n' "$fallos" >> "$REPORT"
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then cat "$REPORT" >> "$GITHUB_STEP_SUMMARY"; fi
if ((fallos > 0)); then exit 1; fi

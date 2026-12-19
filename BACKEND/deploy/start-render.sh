#!/bin/sh
set -eu

# Provision the schema only when the database credentials are complete.
# Laravel tracks applied migrations in its migrations table; repeated boots
# do not recreate migrated tables or delete records.
if [ "${GYM_AUTO_MIGRATE:-false}" = "true" ]; then
    if [ -z "${DB_HOST:-}" ] || [ -z "${DB_USERNAME:-}" ] || [ -z "${DB_PASSWORD:-}" ]; then
        echo "[Mallqui Gym] Pending database credentials. Skipping migrations." >&2
    else
        echo "[Mallqui Gym] Starting non-destructive pending Laravel migrations."
        if php artisan migrate --force --no-interaction; then
            echo "[Mallqui Gym] Pending Laravel migrations completed."
            php artisan admin:bootstrap-env --no-interaction || echo "[Mallqui Gym] Administrator bootstrap incomplete; check private settings." >&2
            # On a brand-new empty gym database, install the initial
            # memberships and categories once. Do not seed an existing system.
            if php artisan tinker --execute='exit((app("db")->table("membresias")->count() === 0 && app("db")->table("categorias")->count() === 0) ? 0 : 1);' >/dev/null 2>&1; then
                echo "[Mallqui Gym] Empty catalog detected. Seeding initial data."
                php artisan db:seed --force --no-interaction || echo "[Mallqui Gym] Database seeding failed; inspect logs." >&2
            fi
        else
            echo "[Mallqui Gym] Database migrations failed. See the Render log. The web service will still start for diagnostics." >&2
        fi
    fi
fi

# Activar solamente la nueva tabla del modulo de programación, sin ejecutar
# migraciones antiguas pendientes ni alterar datos previos del gimnasio.
if [ -n "${DB_HOST:-}" ] && [ -n "${DB_USERNAME:-}" ] && [ -n "${DB_PASSWORD:-}" ]; then
    echo "[Mallqui Gym] Verificando tabla de avisos programados."
    php artisan migrate --path=database/migrations/2026_12_11_194900_create_notificaciones_programadas_table.php --force --no-interaction \
        || echo "[Mallqui Gym] No se pudo verificar la tabla de avisos programados; revisar permisos y base." >&2
    # Añadir columnas opcionales sin reemplazar ni borrar rutinas antiguas.
    php artisan migrate --path=database/migrations/2026_12_11_213900_add_presentacion_rutinas_gymdash.php --force --no-interaction \
        || echo "[Mallqui Gym] Los nuevos metadatos de rutinas no se pudieron migrar." >&2
    # Completar metadatos opcionales de ejercicios sin tocar rutinas previas.
    php artisan migrate --path=database/migrations/2026_12_11_230500_add_media_fields_detalle_rutina.php --force --no-interaction \
        || echo "[Mallqui Gym] No se pudieron actualizar los campos de ejercicios." >&2
    # Día asignado a los ejercicios del entrenador (columna opcional, sin borrar registros).
    php artisan migrate --path=database/migrations/2026_12_12_000010_add_dia_entrenamiento_to_detalle_rutina.php --force --no-interaction \
        || echo "[Mallqui Gym] No se pudo actualizar el día de entrenamiento." >&2
    # Revertir solamente las fichas artificiales del 13/12.
    # El original no se toca. Seguro para reintentos y despliegues futuros.
    echo "[Mallqui Gym] Retirando catalogo ficticio MG-N30."
    php artisan db:seed --class=Database\\Seeders\\RetirarCatalogoFicticioSeeder --force --no-interaction \
        || echo "[Mallqui Gym] Revisar retiro de fichas ficticias del catalogo." >&2

    # 30 productos que sí existen: fotografías reales de catálogos de marcas.
    # Son referencias sin precio ni stock hasta confirmación del gimnasio.
    echo "[Mallqui Gym] Verificando 30 referencias de marcas auténticas."
    php artisan db:seed --class=Database\\Seeders\\CatalogoMarcasVerificadasSeeder --force --no-interaction \
        || echo "[Mallqui Gym] No se pudo completar el catalogo de marcas verificadas." >&2

    # Registro fiscal opcional: solo guarda CPE emitidos realmente por SUNAT/PSE.
    # No inventa series ni emite boletas desde la base de datos.
    php artisan migrate --path=database/migrations/2026_12_13_220000_create_comprobantes_electronicos_table.php --force --no-interaction \
        || echo "[Mallqui Gym] No se pudo habilitar el registro de CPE; las constancias internas siguen funcionando." >&2

    # Boletas reales de compras de productos: solo referencias CPE emitidas.
    php artisan migrate --path=database/migrations/2026_12_14_070000_create_comprobantes_electronicos_ventas_table.php --force --no-interaction \
        || echo "[Mallqui Gym] La tabla opcional de CPE por ventas no pudo migrarse." >&2

    # Checkout real de productos: crear la tabla de conciliacion de Mercado Pago
    # sin modificar pagos, pedidos ni ventas existentes.
    php artisan migrate --path=database/migrations/2026_12_14_150000_create_pagos_mercadopago_productos_table.php --force --no-interaction \
        || echo "[Mallqui Gym] No se pudo preparar la tabla de pagos Mercado Pago; el checkout permanecera deshabilitado." >&2

    # Checkout de membresías (cobro individual) y conciliación independiente.
    php artisan migrate --path=database/migrations/2026_12_14_160000_create_pagos_mercadopago_membresias_table.php --force --no-interaction \
        || echo "[Mallqui Gym] No se pudo preparar la tabla de cobros de membresías." >&2

    # Checkout Pro público de membresías: crear su tabla de conciliación.
    # Es idempotente y no modifica pagos ni membresías anteriores.
    echo "[Mallqui Gym] Verificando conciliacion de checkout Mercado Pago para visitantes."
    php artisan migrate --path=database/migrations/2026_12_14_183000_create_pagos_mercadopago_invitados_table.php --force --no-interaction \
        || echo "[Mallqui Gym] Error preparando tabla para checkout de planes de visitantes." >&2

    # Activar mediciones privadas de socios sin crear datos de demostración.
    php artisan migrate --path=database/migrations/2026_12_16_100000_create_mediciones_cliente_table.php --force --no-interaction \
        || echo "[Mallqui Gym] No se pudo habilitar la tabla de mediciones." >&2

    # Reserva de correlativos y archivos privados de SUNAT.
    php artisan migrate --path=database/migrations/2026_12_19_000001_create_sunat_emisiones_table.php --force --no-interaction \
        || echo "[Mallqui Gym] No se pudo preparar la emisión SUNAT." >&2

    # Procesador de avisos programados mientras la instancia esté activa.
    php artisan schedule:work > storage/logs/notificaciones-scheduler.log 2>&1 &
fi

exec apache2-foreground

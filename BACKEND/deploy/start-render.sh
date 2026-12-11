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


# FitMove: crear ÚNICAMENTE las dos tablas nuevas de avances y mensajes.
# Migración incremental repetible; no modifica ni borra las tablas existentes.
# Funciona aunque GYM_AUTO_MIGRATE global esté desactivado.
if [ -n "${DB_HOST:-}" ] && [ -n "${DB_USERNAME:-}" ]; then
    echo "[Mallqui Gym] Verificando migración aislada de seguimiento y mensajes."
    if php artisan migrate --path=database/migrations/2026_12_11_140000_create_avances_y_mensajes_entrenamiento.php --force --no-interaction; then
        echo "[Mallqui Gym] Tablas de seguimiento y mensajes verificadas."
    else
        echo "[Mallqui Gym] Seguimiento pendiente: revisa la migración en los logs de Render." >&2
    fi
fi

exec apache2-foreground

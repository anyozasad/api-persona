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
    # Agregar solo las 30 nuevas fichas de catalogo, una sola vez.
    # Stock y precio quedan a 0 hasta confirmacion del personal.
    # Seeder idempotente: no cambia productos ya existentes ni sobrescribe sus fotos.
    echo "[Mallqui Gym] Verificando 30 nuevas fichas de catalogo."
    php artisan db:seed --class=Database\\Seeders\\CatalogoMallqui30Seeder --force --no-interaction \
        || echo "[Mallqui Gym] No se pudo completar el catalogo nuevo; revisar MySQL." >&2

    # Procesador de avisos programados mientras la instancia esté activa.
    php artisan schedule:work > storage/logs/notificaciones-scheduler.log 2>&1 &
fi

exec apache2-foreground

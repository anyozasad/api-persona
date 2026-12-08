# Mallqui Gym — publicación de Angular y Laravel

Esta guía utiliza el repositorio `anyozasad/api-persona`. **No subas .env, datos personales ni la base de datos a GitHub**.

## 1. Base de datos: requisito antes de iniciar sesión

La base actual `gym_system` en XAMPP no es accesible desde la nube. Necesitas una instancia **MySQL pública o con conexión privada compatible con Render**; puede estar en un proveedor de MySQL externo.

- Crea un usuario de MySQL con permisos limitados sobre la base del gimnasio.
- Exporta únicamente la estructura y los datos autorizados desde el entorno local e impórtalos en la instancia alojada. No publiques el archivo SQL.
- Confirma que la base incluye las tablas y vistas que realmente usa el proyecto. No asumas que `php artisan migrate` recrea las particularidades de `gym_system`.
- Anota `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` y `DB_PASSWORD` para configurarlos **solo en Render**.

## 2. Backend en Render

1. En https://dashboard.render.com/blueprints, crea un Blueprint y selecciona este repositorio, rama `main`.
2. Render leerá `render.yaml` y configurará un servicio web gratuito llamado `mallqui-gym-api`, Docker/Laravel.
3. Completa las variables solicitadas:
   - `APP_KEY`: ejecuta `php artisan key:generate --show` dentro del directorio `BACKEND` y pega el resultado, que comienza con `base64:`.
   - `DB_HOST`, `DB_USERNAME` y `DB_PASSWORD`: los del MySQL **alojado**; nunca uses `127.0.0.1` como host de la base local.
   - `FRONTEND_URL`: dirección HTTPS definitiva del frontend de Vercel (puedes configurarla luego).
4. Si la URL generada por Render no es `https://mallqui-gym-api.onrender.com`, actualiza `APP_URL` en Render y los destinos en `FRONTEND/suma-angular/vercel.json`.
5. Verifica `https://<tu-backend>.onrender.com/up`. El estado de la base se comprueba por separado en `/api/estado-sistema`.
6. **No uses usuarios de demostración ni contraseñas de prueba para producción**. Antes de habilitar recuperación de contraseñas configura SMTP real en Render; el modo `MAIL_MAILER=log` no envía correos.
7. Los ficheros subidos al disco local del contenedor pueden desaparecer al reiniciar el servicio gratuito. Configura almacenamiento persistente externo para fotografías o comprobantes si vas a permitir subidas reales.

## 3. Frontend en Vercel

1. En https://vercel.com/new importa `anyozasad/api-persona`.
2. En **Root Directory** selecciona `FRONTEND/suma-angular`.
3. Configura **Framework Preset: Angular**, **Install Command: `npm ci`**, **Build Command: `npm run build`** y **Output Directory: `dist/mallqui-gym-frontend/browser`**.
4. El `vercel.json` en esa carpeta envía `/api/*` y `/uploads/*` a Render, y permite navegar por rutas Angular como `/login`, `/registro`, `/admin` sin errores 404.
5. Publica el frontend y copia su URL real en la variable `FRONTEND_URL` de Render.
6. Revisa que `/api/estado-sistema` desde el dominio Vercel responda JSON desde Render; **si responde HTML de Angular**, revisa las reglas de proxy.
7. Prueba login, creación de cuenta, reservas y guardar registros con datos de prueba autorizados antes de presentar la aplicación como completa.

## Importante

`localhost:4200`, `127.0.0.1:8000` y el MySQL de XAMPP solo funcionan en la laptop local. Vercel y Render exigen una base MySQL accesible desde internet. El despliegue del frontend por sí solo **no garantiza** que funcione el registro o el dashboard.

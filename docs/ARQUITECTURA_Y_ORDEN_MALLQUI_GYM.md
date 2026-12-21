# Organización técnica y refactor por etapas — Mallqui Gym

**Referencia de comparación:** TEC-SGI-2026, organizado como una sola aplicación Laravel con Livewire. Mallqui Gym mantiene dos aplicaciones independientes: API Laravel + interfaz Angular.

## Interfaz publicada

La rama `main` contiene la interfaz vigente de Mallqui Gym. Para corregirla, parte de su último commit y revisa las rutas de `FRONTEND/suma-angular/src/app/app.routes.ts`. Las ramas antiguas pueden contener versiones diferentes de las pantallas.

La portada, los planes y la recuperación de cuenta corresponden a `LandingComponent`, `PlanesPublicComponent` y `ResetPasswordComponent`. Los tres paneles vigentes son `AdminIntegradoComponent`, `EntrenadorPanelComponent` y `UsuarioComponent`. Comprueba el recorrido de Contacto a Planes y el DNI en registro y recuperación con las pruebas de navegación de Usuario.

## Decisiones aplicadas

1. Conservar dos raíces claras `BACKEND/` y `FRONTEND/suma-angular/`: unificarlas como si fueran una sola aplicación Laravel rompería herramientas y despliegue.
2. Agrupar los 11 estilos específicos del administrador bajo `FRONTEND/suma-angular/src/app/component/pages/admin/styles/`. Cambiar solamente las referencias `styleUrls` y preservar su orden original.
3. Mantener `BACKEND/database/`, `BACKEND/routes/`, `BACKEND/app/`, `FRONTEND/suma-angular/src/app/core/` y `models/` como separaciones funcionales.
4. Mantener las fotografías finales en `FRONTEND/suma-angular/public/assets/`; los fragmentos temporales de imágenes y flujos que hacían `git push` automático ya no pertenecen a la versión activa del repositorio.
5. Guardar las herramientas opcionales de diagnóstico en `scripts/` y utilizar `php artisan serve` y `npm start` como comandos de ejecución.

## Problemas pendientes que requieren refactor funcional, no solo carpetas

- `admin-integrado.component.ts` combina gran cantidad de HTML, estados y acciones; necesita descomposición por dominios (socios/pagos, productos/stock, reportes, configuración) con tests.
- `usuario.component.ts` sigue reuniendo las funciones del portal del socio.
- Varias hojas CSS son capas de correcciones acumuladas; agruparlas es seguro, pero fusionarlas/reordenarlas puede cambiar el diseño, así que se hará después de pruebas visuales.
- `BACKEND/app/Http/Controllers/` tiene múltiples controladores de negocio juntos; su agrupación por dominios requiere actualizar imports, rutas y tests en una fase separada.
- `Persona` y `Curso` pertenecen posiblemente a prácticas anteriores; revisar referencias antes de retirar esos módulos.

## Comprobación en cada etapa

- `npm ci`, `npm run build` y pruebas Angular;
- suite Laravel con MySQL de pruebas aislada;
- navegación real a rutas admin/cliente, CRUD y autenticación;
- sin alterar datos locales `gym_system` ni fotografías reales.

**No declarar terminado el refactor completo hasta superar la comprobación de la instancia local y los casos de uso del docente.**

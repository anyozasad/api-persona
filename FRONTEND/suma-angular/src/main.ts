import 'zone.js';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { authInterceptor } from './app/core/interceptors/auth.interceptor';
import { stabilityInterceptor } from './app/core/interceptors/stability.interceptor';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor, stabilityInterceptor]))
  ]
}).catch(err => console.error(err));


// Permite abrir la interfaz y sus imagenes ya visitadas sin internet.
// No almacena API, credenciales ni datos privados.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  const registrarOffline = () => {
    navigator.serviceWorker.register('/mallqui-offline-sw.js', { scope: '/' })
      .then(reg => navigator.serviceWorker.ready.then(() => {
        const urls = performance.getEntriesByType('resource')
          .map(resource => resource.name)
          .filter(name => {
            try {
              const url = new URL(name);
              return url.origin === location.origin &&
                !/^\/(?:api|uploads)(?:\/|$)/.test(url.pathname);
            } catch { return false; }
          });
        (reg.active || navigator.serviceWorker.controller)?.postMessage({
          type: 'MALLQUI_CACHE_URLS', urls
        });
      }))
      .catch(() => { /* La web sigue funcionando si el navegador no admite SW. */ });
  };
  if (document.readyState === 'complete') registrarOffline();
  else window.addEventListener('load', registrarOffline, { once: true });
}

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


// Mantener recursos públicos visitados disponibles cuando el navegador pierde
// la red, sin descargar otra vez todos los archivos después del primer render.
// El service worker hace caché bajo demanda, no una precarga masiva.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && !['localhost','127.0.0.1'].includes(location.hostname)) {
  const registrarOffline = () => {
    navigator.serviceWorker.register('/mallqui-offline-sw.js', { scope: '/' })
      .catch(() => { /* La aplicación continúa si no hay soporte PWA. */ });
  };
  if (document.readyState === 'complete') registrarOffline();
  else window.addEventListener('load', registrarOffline, { once: true });
}

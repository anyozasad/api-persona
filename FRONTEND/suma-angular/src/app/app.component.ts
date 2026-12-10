import { CommonModule } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  template: `
    <section *ngIf="cargandoRuta" class="mallqui-route-loading" role="status" aria-live="polite">
      <div>
        <strong>MALLQUI <span>GYM</span></strong>
        <p>Abriendo tu pantalla...</p>
        <div class="mallqui-route-progress" aria-hidden="true"></div>
      </div>
    </section>
    <section *ngIf="errorRuta" class="mallqui-route-error" role="alert">
      <div>
        <strong>No se pudo abrir esta pantalla</strong>
        <p>Hubo un problema al cargar la página. Tus datos no se han modificado.</p>
        <button type="button" (click)="reintentar()">Volver a intentar</button>
      </div>
    </section>
    <router-outlet></router-outlet>
  `,
  styles: [`
    .mallqui-route-loading, .mallqui-route-error {
      position: fixed; inset: 0; z-index: 20000;
      display: grid; place-items: center; padding: 24px;
      box-sizing: border-box; background: #14171c; color: #f5f5f5;
      font: 500 15px/1.5 Inter, 'Segoe UI', Arial, sans-serif; text-align: center;
    }
    .mallqui-route-loading strong { font-size: 25px; letter-spacing: .05em; }
    .mallqui-route-loading strong span { color: #ed4058; }
    .mallqui-route-loading p, .mallqui-route-error p { color: #c6c8cc; margin: 12px 0; }
    .mallqui-route-progress {
      margin: 18px auto 0; width: 140px; height: 3px; background: #333941;
      position: relative; overflow: hidden;
    }
    .mallqui-route-progress::after {
      content: ''; position: absolute; top: 0; bottom: 0;
      left: -40%; width: 40%; background: #ed4058;
      animation: mallqui-route-scan 1.15s ease-in-out infinite;
    }
    .mallqui-route-error > div { max-width: 420px; }
    .mallqui-route-error strong { font-size: 21px; }
    .mallqui-route-error button {
      min-height: 44px; padding: 10px 22px; margin-top: 12px;
      border: 0; border-radius: 0; background: #ed4058; color: #fff;
      font: inherit; font-weight: 700; cursor: pointer;
    }
    @keyframes mallqui-route-scan { to { left: 100%; } }
    @media (prefers-reduced-motion: reduce) {
      .mallqui-route-progress::after { animation: none; left: 35%; }
    }
  `]
})
export class AppComponent implements OnDestroy {
  cargandoRuta = true;
  errorRuta = false;
  private readonly navegacion: Subscription;
  private temporizadorCarga: ReturnType<typeof setTimeout> | null = null;

  constructor(private router: Router) {
    this.navegacion = router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        this.cargandoRuta = true;
        this.errorRuta = false;
        this.iniciarVigilancia();
      }
      if (event instanceof NavigationEnd || event instanceof NavigationCancel) {
        this.cargandoRuta = false;
        this.detenerVigilancia();
      }
      if (event instanceof NavigationError) {
        this.cargandoRuta = false;
        this.errorRuta = true;
        this.detenerVigilancia();
      }
    });
    this.iniciarVigilancia();
  }

  // Nunca mantener una superposición infinita si falla la descarga de un módulo.
  private iniciarVigilancia(): void {
    this.detenerVigilancia();
    this.temporizadorCarga = setTimeout(() => {
      if (this.cargandoRuta) {
        this.cargandoRuta = false;
        this.errorRuta = true;
      }
    }, 15000);
  }

  private detenerVigilancia(): void {
    if (this.temporizadorCarga !== null) {
      clearTimeout(this.temporizadorCarga);
      this.temporizadorCarga = null;
    }
  }

  reintentar(): void {
    window.location.reload();
  }

  ngOnDestroy(): void {
    this.detenerVigilancia();
    this.navegacion.unsubscribe();
  }
}

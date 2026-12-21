import { Component, OnDestroy, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['../mallqui-login.css', './login-reference.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="mq-login-screen">
      <header class="mq-login-topbar">
        <div class="mq-login-nav-shell">
          <nav class="mq-login-menu" aria-label="Navegación principal">
            <a routerLink="/" fragment="inicio">INICIO</a>
            <a routerLink="/" fragment="entrenamiento">ENTRENAMIENTO</a>
            <a routerLink="/" fragment="entrenador">SOBRE MÍ</a>
            <a routerLink="/" fragment="gimnasio">GIMNASIO</a>
            <a routerLink="/clases-gym">RESERVAR SESIÓN</a>
            <a routerLink="/planes">PLANES Y PRECIOS</a>
            <a routerLink="/" fragment="contacto">CONTACTO</a>
          </nav>

          <div class="mq-login-current">
            <span class="mq-login-user-icon" aria-hidden="true">
              <span class="mq-login-user-head"></span>
              <span class="mq-login-user-body"></span>
            </span>
            <span>Login</span>
          </div>
        </div>
      </header>

      <main class="mq-login-hero">
        <div class="mq-login-hero-overlay"></div>

        <a routerLink="/" class="mq-login-home-button" aria-label="Volver al menú principal">
          <span class="mq-login-home-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m12 19-7-7 7-7"/>
              <path d="M5 12h14"/>
            </svg>
          </span>
          <b>Volver al menú principal</b>
        </a>

        <aside class="mq-login-hero-copy" aria-label="Bienvenida a Mallqui Gym">
          <div class="mq-login-story-eyebrow">
            <span class="mq-login-story-line" aria-hidden="true"></span>
            <span>MALLQUI GYM</span>
            <span class="mq-login-story-eyebrow-dot" aria-hidden="true"></span>
            <span>ENTRENA CON PROPÓSITO</span>
          </div>
          <h1>SUPERA TUS<br>LÍMITES.<br><strong>EMPIEZA AQUÍ.</strong></h1>
          <p class="mq-login-story-lead">Un solo lugar para organizar tus sesiones, consultar tus rutinas y continuar avanzando en cada entrenamiento.</p>
          <span class="mq-login-story-caption">TU ENTRENAMIENTO. TU ESPACIO.</span>
        </aside>

        <section id="mq-login-reference" class="mq-login-box" aria-label="Inicio de sesión">
          <div class="mq-login-content">
          <div class="mq-login-box-head">
            <span class="mq-login-logo">
              <img src="/assets/mallqui-logo.svg" alt="Mallqui Gym">
            </span>
            <div class="mq-login-head-text">
              <p>ACCESO A TU CUENTA</p>
              <h2>Bienvenido<span class="mq-login-head-accent">.</span></h2>
              <span>Accede como socio, entrenador o administrador.</span>
            </div>
          </div>

          <form (ngSubmit)="ingresar()" #loginForm="ngForm" autocomplete="off" novalidate>
            <label>
              Correo o usuario
              <div class="mq-login-input">
                <svg class="mq-login-field-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>
                <input
                  type="text"
                  name="identificadorAcceso"
                  [(ngModel)]="email"
                  [readOnly]="!campoCorreoActivo"
                  (focus)="campoCorreoActivo = true"
                  (input)="error = ''"
                  placeholder="Ingresa tu correo o usuario"
                  autocomplete="off"
                  required>
              </div>
            </label>

            <label>
              Contraseña
              <div class="mq-login-input">
                <svg class="mq-login-field-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg>
                <input
                  [type]="mostrarPassword ? 'text' : 'password'"
                  name="claveAcceso"
                  [(ngModel)]="password"
                  [readOnly]="!campoClaveActivo"
                  (focus)="campoClaveActivo = true"
                  (input)="error = ''"
                  placeholder="Ingresa tu contraseña"
                  autocomplete="new-password"
                  required>
                <button type="button" class="mq-show-password" (click)="mostrarPassword = !mostrarPassword"
                  [attr.aria-label]="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  [attr.aria-pressed]="mostrarPassword">
                  {{ mostrarPassword ? 'Ocultar' : 'Ver' }}
                </button>
              </div>
            </label>

            <div class="mq-login-options">
              <label class="mq-remember">
                <input type="checkbox" name="recordar" [(ngModel)]="recordar">
                <span>Mantener sesión iniciada</span>
              </label>

              <button type="button" class="mq-forgot" (click)="recuperarPassword()">
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            <p *ngIf="error" class="mq-login-error" role="alert">{{ error }}</p>
            <p *ngIf="mensaje" class="mq-login-success" role="status">{{ mensaje }}</p>

            <button class="mq-login-submit" type="submit" [disabled]="cargando || segundosBloqueo > 0"
              [attr.aria-busy]="cargando">
              <span>{{ cargando ? 'Verificando tus datos...' : segundosBloqueo > 0 ? 'Reintentar en ' + segundosBloqueo + ' s' : 'Entrar a mi cuenta' }}</span>
              <span class="mq-login-submit-arrow" aria-hidden="true">↗</span>
            </button>
          </form>

          <div class="mq-login-register">
            <div>
              <strong>¿Primera vez en Mallqui Gym?</strong>
              <span>Regístrate para gestionar tus entrenamientos.</span>
            </div>
            <a routerLink="/registro" [queryParams]="registroQueryParams">Crear cuenta <span aria-hidden="true">↗</span></a>
          </div>
          <p class="mq-login-card-bottom">MALLQUI GYM <span aria-hidden="true">·</span> TU ESPACIO DE ENTRENAMIENTO</p>
          </div>
        </section>

        
      </main>
    </div>
  `
})
export class LoginComponent implements OnDestroy {
  // El acceso inicia en blanco: no mostrar credenciales recordadas por el navegador.
  email = '';
  password = '';
  campoCorreoActivo = false;
  campoClaveActivo = false;
  recordar = false;
  mostrarPassword = false;
  cargando = false;
  segundosBloqueo = 0;
  private temporizadorBloqueo: ReturnType<typeof setInterval> | null = null;
  error = '';
  mensaje = '';
  planSeleccionado = '';
  destinoSeleccionado = '';
  claseSeleccionada = '';
  fechaSeleccionada = '';
  servicioSeleccionado = '';
  compraSeleccionada = '';
  pagoSeleccionado = '';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private auth: AuthService
  ) {
    this.planSeleccionado = this.route.snapshot.queryParamMap.get('plan') ?? '';
    this.destinoSeleccionado = this.route.snapshot.queryParamMap.get('destino') ?? '';
    this.claseSeleccionada = this.route.snapshot.queryParamMap.get('clase') ?? '';
    this.fechaSeleccionada = this.route.snapshot.queryParamMap.get('fecha') ?? '';
    this.servicioSeleccionado = this.route.snapshot.queryParamMap.get('servicio') ?? '';
    this.compraSeleccionada = this.route.snapshot.queryParamMap.get('compra') ?? '';
    this.pagoSeleccionado = this.route.snapshot.queryParamMap.get('payment_id') ?? '';
  }

  get registroQueryParams(): Record<string,string> {
    // Mantener el plan o la clase al crear una cuenta desde el acceso.
    const campos: Record<string,string> = {
      plan: this.planSeleccionado,
      destino: this.destinoSeleccionado,
      clase: this.claseSeleccionada,
      fecha: this.fechaSeleccionada,
      servicio: this.servicioSeleccionado,
      compra: this.compraSeleccionada,
      payment_id: this.pagoSeleccionado
    };
    return Object.fromEntries(Object.entries(campos).filter(([,valor])=>Boolean(valor)));
  }

  ingresar(): void {
    if (this.segundosBloqueo > 0 || this.cargando) return;
    this.error = '';
    this.mensaje = '';

    if (!this.email.trim() || !this.password.trim()) {
      this.error = 'Ingresa tu correo o usuario y contraseña.';
      return;
    }

    const login = this.email.trim().toLowerCase();

    this.cargando = true;
    this.auth.login(login, this.password, this.recordar).subscribe({
      next: res => {
        this.cargando = false;
        if (res.usuario.rol === 'Administrador') {
          void this.router.navigate(['/admin']);
          return;
        }
        if (res.usuario.rol === 'Cliente') {
          if(this.destinoSeleccionado==='checkout-invitado' && /^[0-9a-f-]{36}$/i.test(this.compraSeleccionada)){
            void this.router.navigate(['/planes'],{
              queryParams:{compra:this.compraSeleccionada,payment_id:this.pagoSeleccionado}
            });
            return;
          }
          if (this.destinoSeleccionado === 'reservar' && (this.claseSeleccionada || this.servicioSeleccionado)) {
            const queryParams: Record<string, string> = {};
            if (this.claseSeleccionada) queryParams['clase'] = this.claseSeleccionada;
            if (this.servicioSeleccionado) queryParams['servicio'] = this.servicioSeleccionado;
            if (this.fechaSeleccionada) queryParams['fecha'] = this.fechaSeleccionada;
            void this.router.navigate(['/reservar'], { queryParams });
            return;
          }

          // Cuando llega desde Planes, volver al plan elegido e iniciar Mercado Pago
          // sin pasar por el portal pesado ni pedir que elija dos veces.
          if(this.destinoSeleccionado==='checkout-plan' && /^\d+$/.test(this.planSeleccionado)){
            void this.router.navigate(['/planes'],{
              queryParams:{plan:this.planSeleccionado,checkout:'1'}
            });
            return;
          }

          // Tras un inicio de sesión normal, ir a la pantalla principal.
          // Respetar los accesos específicos a módulos y planes solicitados.
          const queryParams: Record<string, string> = {
            modulo: this.destinoSeleccionado || (this.planSeleccionado ? 'pagos' : 'inicio')
          };
          if (this.planSeleccionado) queryParams['plan'] = this.planSeleccionado;

          void this.router.navigate(['/usuario'], { queryParams });
          return;
        }
        if (res.usuario.rol === 'Entrenador') {
          void this.router.navigate(['/entrenador']);
          return;
        }

        this.auth.limpiarSesion();
        this.error = `El rol ${res.usuario.rol} todavía no tiene un panel web asignado.`;
      },
      error: err => {
        this.cargando = false;
        if (err?.status === 429) this.activarBloqueoTemporal(err);
        this.error = this.extraerError(err, 'No se pudo iniciar sesión. Verifica tus credenciales.');
      }
    });
  }

  private activarBloqueoTemporal(err: any): void {
    // Laravel aplica throttle:5,1. Respetar Retry-After si es visible;
    // si el navegador no puede leerlo, usar un máximo preventivo de 60 s.
    const encabezado = Number(err?.headers?.get?.('Retry-After'));
    this.segundosBloqueo = Number.isFinite(encabezado) && encabezado > 0
      ? Math.min(Math.ceil(encabezado), 180)
      : 60;

    if (this.temporizadorBloqueo) clearInterval(this.temporizadorBloqueo);
    this.temporizadorBloqueo = setInterval(() => {
      this.segundosBloqueo = Math.max(0, this.segundosBloqueo - 1);
      if (this.segundosBloqueo === 0 && this.temporizadorBloqueo) {
        clearInterval(this.temporizadorBloqueo);
        this.temporizadorBloqueo = null;
        this.error = '';
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.temporizadorBloqueo) clearInterval(this.temporizadorBloqueo);
  }

  recuperarPassword(): void {
    this.error = '';
    this.mensaje = '';
    void this.router.navigate(['/restablecer']);
  }

  private extraerError(err: any, fallback: string): string {
    if (err?.status === 429) {
      return 'Demasiados intentos de acceso. Vuelve a intentarlo cuando termine la cuenta regresiva.';
    }
    // No mostrar consultas SQL ni rutas del servidor al usuario final.
    if (typeof err?.status === 'number' && err.status >= 500) {
      return 'El servidor no pudo completar el inicio de sesión. Revisa la configuración de la base de datos.';
    }
    const errors = err?.error?.errors;
    if (errors && typeof errors === 'object') {
      const first = Object.values(errors)[0];
      if (Array.isArray(first) && first.length) return String(first[0]);
    }
    return err?.error?.mensaje ?? err?.error?.message ?? fallback;
  }
}

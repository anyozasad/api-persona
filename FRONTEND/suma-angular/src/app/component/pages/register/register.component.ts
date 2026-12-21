import { Component, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['../mallqui-register.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="register-page">
      <a routerLink="/login" [queryParams]="parametrosRegreso" class="register-back" aria-label="Volver a iniciar sesión">
        <span class="register-back-arrow" aria-hidden="true">←</span>
        <span>Volver a iniciar sesión</span>
      </a>

      <section class="register-visual">
        <div class="register-overlay"></div>
        <div class="register-message">
          <span class="register-kicker">MALLQUI GYM <span aria-hidden="true">·</span> ENTRENA CON PROPÓSITO</span>
          <h1>SUPERA TUS<br>LÍMITES.<br><strong>EMPIEZA AQUÍ.</strong></h1>
          <p>Crea tu cuenta para organizar tus sesiones, consultar tus rutinas y avanzar en cada entrenamiento.</p>
          <span class="register-message-signature">TU ENTRENAMIENTO. TU ESPACIO.</span>
        </div>
      </section>

      <section class="register-panel">
        <div id="register-reference" class="register-card">
          <div class="register-heading">
            <span class="register-icon">
              <img src="/assets/mallqui-logo.svg" alt="Mallqui Gym">
            </span>
            <div>
              <p class="register-welcome">REGISTRO DE SOCIO</p>
              <h2>Crea tu cuenta<span class="register-heading-dot">.</span></h2>
              <span class="register-subtitle">Completa tus datos para empezar a entrenar.</span>
            </div>
          </div>

          <form (ngSubmit)="registrar()" #registerForm="ngForm" autocomplete="off" novalidate>
            <div class="register-row">
              <label>
                Nombres
                <div class="register-input-wrap"><span aria-hidden="true">●</span><input name="nuevoNombreGym" [(ngModel)]="nombre" (input)="error=''" placeholder="Escribe tus nombres" autocomplete="off" required></div>
              </label>
              <label>
                Apellidos
                <div class="register-input-wrap"><span aria-hidden="true">●</span><input name="nuevoApellidoGym" [(ngModel)]="apellido" (input)="error=''" placeholder="Escribe tus apellidos" autocomplete="off" required></div>
              </label>
            </div>

            <div class="register-row">
              <label>
                DNI
                <div class="register-input-wrap"><span aria-hidden="true">▣</span><input name="nuevoDniGym" [(ngModel)]="dni" (ngModelChange)="dni = limpiarDni($event); error=''" placeholder="8 dígitos" inputmode="numeric" autocomplete="off" minlength="8" maxlength="8" pattern="[0-9]{8}" required></div>
              </label>
              <label>
                Correo electrónico
                <div class="register-input-wrap"><span aria-hidden="true">✉</span><input type="email" name="nuevoCorreoGym" [(ngModel)]="email" (input)="error=''" [readOnly]="!campoCorreoActivo" (focus)="campoCorreoActivo=true" placeholder="tucorreo@ejemplo.com" autocomplete="off" required></div>
              </label>
            </div>

            <div class="register-row">
              <label>
                Contraseña
                <div class="register-input-wrap"><span aria-hidden="true">⌑</span><input [type]="mostrarPassword ? 'text' : 'password'" name="nuevaClaveGym" [(ngModel)]="password" (input)="error=''" [readOnly]="!campoPasswordActivo" (focus)="campoPasswordActivo=true" autocomplete="new-password" placeholder="Mínimo 8 caracteres" required minlength="8"></div>
              </label>
              <label>
                Confirmar contraseña
                <div class="register-input-wrap"><span aria-hidden="true">⌑</span><input [type]="mostrarPassword ? 'text' : 'password'" name="confirmarNuevaClaveGym" [(ngModel)]="confirmarPassword" (input)="error=''" autocomplete="new-password" placeholder="Repite tu contraseña" required minlength="8"></div>
              </label>
            </div>

            <div class="register-options">
              <label class="terms"><input type="checkbox" name="terminos" [(ngModel)]="terminos" required> Acepto los términos y la política de privacidad.</label>
              <button type="button" class="show-register-password" (click)="mostrarPassword = !mostrarPassword">{{ mostrarPassword ? 'Ocultar contraseñas' : 'Mostrar contraseñas' }}</button>
            </div>

            <div *ngIf="error" class="register-error register-error-help" role="alert">
              <b>No pudimos crear la cuenta</b>
              <span>{{ error }}</span>
              <a *ngIf="error.toLowerCase().includes('registrado')" routerLink="/login" [queryParams]="parametrosRegreso">Ir a iniciar sesión →</a>
            </div>
            <p *ngIf="mensaje" class="register-success" role="status">{{ mensaje }}</p>

            <button class="register-submit" type="submit" [disabled]="cargando" [attr.aria-busy]="cargando">{{ cargando ? 'Creando cuenta...' : 'Crear mi cuenta' }} <span aria-hidden="true">↗</span></button>
          </form>

          <p class="register-login-link">¿Ya tienes cuenta? <a routerLink="/login" [queryParams]="parametrosRegreso">Inicia sesión</a></p>
        </div>
      </section>
    </div>
  `
})
export class RegisterComponent {
  nombre = '';
  apellido = '';
  dni = '';
  email = '';
  campoCorreoActivo = false;
  campoPasswordActivo = false;
  password = '';
  confirmarPassword = '';
  terminos = false;
  mostrarPassword = false;
  cargando = false;
  error = '';
  mensaje = '';

  parametrosRegreso:Record<string,string>={};

  constructor(private router: Router, private auth: AuthService, private route: ActivatedRoute) {
    // La inscripción no debe perder el plan o la clase seleccionada antes del registro.
    for(const clave of ['plan','destino','clase','fecha','servicio','compra','payment_id']){
      const valor=String(this.route.snapshot.queryParamMap.get(clave)||'').trim();
      if(valor)this.parametrosRegreso[clave]=valor;
    }
  }

  limpiarDni(valor: string): string {
    return String(valor || '').replace(/[^0-9]/g, '').slice(0, 8);
  }

  registrar(): void {
    if (this.cargando) return;
    this.error = '';
    this.mensaje = '';

    if (!this.nombre.trim() || !this.apellido.trim() || !this.dni.trim()) {
      this.error = 'Completa tus nombres, apellidos y DNI.';
      return;
    }
    if (!/^[0-9]{8}$/.test(this.dni)) {
      this.error = 'El DNI debe tener exactamente 8 números.';
      return;
    }
    if (!this.terminos) {
      this.error = 'Debes aceptar los términos y la política de privacidad.';
      return;
    }
    if (this.password.length < 8) {
      this.error = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }

    if (this.password !== this.confirmarPassword) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    const correo = this.email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      this.error = 'Ingresa un correo electrónico válido.';
      return;
    }

    const baseUsuario = correo.split('@')[0].replace(/[^a-z0-9._-]/g, '') || 'cliente';
    const nombreUsuario = `${baseUsuario}-${this.dni.trim()}`.slice(0, 80);

    this.cargando = true;
    this.auth.register({
      nombre_usuario: nombreUsuario,
      nombres: this.nombre.trim(),
      apellidos: this.apellido.trim(),
      dni: this.dni.trim(),
      correo,
      contrasena: this.password,
    }).subscribe({
      next: () => {
        this.cargando = false;
        this.mensaje = 'Cuenta creada correctamente. Ingresando a tu panel...';
        setTimeout(() => {
          const destino=this.parametrosRegreso['destino']||'';
          if(destino==='reservar' && (this.parametrosRegreso['clase'] || this.parametrosRegreso['servicio'])){
            const queryParams:Record<string,string>={};
            for(const clave of ['clase','fecha','servicio']){
              if(this.parametrosRegreso[clave])queryParams[clave]=this.parametrosRegreso[clave];
            }
            void this.router.navigate(['/reservar'],{queryParams});
            return;
          }
          if(destino==='checkout-invitado' && /^[0-9a-f-]{36}$/i.test(this.parametrosRegreso['compra']||'')){
            void this.router.navigate(['/planes'],{
              queryParams:{
                compra:this.parametrosRegreso['compra'],
                payment_id:this.parametrosRegreso['payment_id']||''
              }
            });
            return;
          }
          if(destino==='checkout-plan' && /^\d+$/.test(this.parametrosRegreso['plan']||'')){
            void this.router.navigate(['/planes'],{
              queryParams:{plan:this.parametrosRegreso['plan'],checkout:'1'}
            });
            return;
          }
          const queryParams:Record<string,string>={};
          if(destino && destino!=='reservar')queryParams['modulo']=destino;
          if(this.parametrosRegreso['plan'])queryParams['plan']=this.parametrosRegreso['plan'];
          void this.router.navigate(['/usuario'],
            Object.keys(queryParams).length ? {queryParams} : undefined);
        }, 650);
      },
      error: err => {
        this.cargando = false;
        this.error = this.extraerError(err, 'No se pudo crear la cuenta. Revisa los datos ingresados.');
      }
    });
  }

  private extraerError(err: any, fallback: string): string {
    if (err?.status === 0) return 'No hay conexión con Laravel. Comprueba el servidor y vuelve a intentar.';
    const mensaje = String(err?.error?.mensaje || '');
    if (err?.status >= 500) {
      return mensaje && !/SQLSTATE|QueryException|stack trace|SQL syntax/i.test(mensaje)
        ? mensaje : 'Laravel no pudo registrar la cuenta. Revisa la conexión y el esquema de MySQL.';
    }
    const errors = err?.error?.errors;
    if (errors && typeof errors === 'object') {
      const first = Object.values(errors)[0];
      if (Array.isArray(first) && first.length) return String(first[0]);
    }
    return err?.error?.mensaje ?? err?.error?.message ?? fallback;
  }
}

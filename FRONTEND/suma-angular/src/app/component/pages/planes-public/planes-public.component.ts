import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../auth.service';
import { GymApiService } from '../../../core/services/gym-api.service';

@Component({
  selector: 'app-planes-public',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  styleUrl: './planes-public.component.css',
  template: `
    <div class="planes-page">
      <header class="planes-nav">
        <div class="planes-shell nav-inner">
          <nav>
            <a routerLink="/">INICIO</a>
            <a routerLink="/" fragment="entrenamiento">ENTRENAMIENTO</a>
            <a routerLink="/" fragment="entrenador">SOBRE MÍ</a>
            <a routerLink="/" fragment="victorias">VICTORIAS</a>
            <a routerLink="/" fragment="gimnasio">GIMNASIO</a>
            <a routerLink="/clases-gym">RESERVAR SESIÓN</a>
            <a routerLink="/planes">PLANES Y PRECIOS</a>
            <a href="#contacto-planes" (click)="irAContacto($event)">CONTACTO</a>
          </nav>

          <a routerLink="/login" class="login">
            <span class="user-icon"><i></i><b></b></span>
            <span>Login</span>
          </a>
        </div>
      </header>

      <main>
        <section class="pricing">
          <div class="planes-shell">
            <div class="title">
              <p>ENTRENA A TU RITMO</p>
              <h1>PLANES Y PRECIOS</h1>
            </div>

            <div *ngIf="cargandoPlanes" class="planes-feedback" role="status">Consultando membresías y precios reales...</div>
            <div *ngIf="!cargandoPlanes && errorPlanes" class="planes-feedback planes-error" role="alert">
              <p>{{errorPlanes}}</p>
              <button type="button" (click)="cargarPlanes()">Reintentar</button>
            </div>
            <div class="plan-grid" *ngIf="!cargandoPlanes && !errorPlanes && planes.length">
              <article *ngFor="let p of planes" [class.featured]="p.destacado">
                <span class="badge" *ngIf="p.destacado">RECOMENDADO</span>
                <h2>{{p.nombre}}</h2>

                <div class="price">
                  <small>S/</small>
                  <strong>{{p.precio}}</strong>
                </div>

                <span class="duration">{{p.duracion_meses}} mes{{p.duracion_meses===1?'':'es'}}</span>

                <ul>
                  <li *ngFor="let item of p.items">✓ {{item}}</li>
                </ul>

                <button type="button" class="plan-select-action"
                        [disabled]="procesandoPlanId!==null"
                        (click)="elegirPlan(p)"
                        [attr.aria-label]="'Elegir '+p.nombre+' para pagar con Mercado Pago'">
                  {{procesandoPlanId===p.id_membresia ? 'Abriendo Mercado Pago...' : 'Elegir plan'}}
                </button>
                <p *ngIf="errorPago && errorPagoPlanId===p.id_membresia"
                   class="plan-payment-error" role="alert">{{errorPago}}</p>
                <a *ngIf="enlacePagoSeguro && enlacePagoPlanId===p.id_membresia"
                   class="plan-payment-fallback"
                   [href]="enlacePagoSeguro" rel="noopener noreferrer">
                  Continuar al pago oficial de Mercado Pago →
                </a>
              </article>
            </div>
            <div *ngIf="!cargandoPlanes && !errorPlanes && !planes.length" class="planes-feedback" role="status">
              <h2>Por ahora no hay planes disponibles</h2>
              <p>Los planes aparecerán cuando se publiquen desde Administración. No se muestran precios de ejemplo.</p>
              <button type="button" (click)="cargarPlanes()">Consultar otra vez</button>
            </div>
          </div>
        </section>

        <section class="planes-contact" id="contacto-planes">
          <div class="planes-contact-inner">
            <div class="planes-contact-copy">
              <div class="planes-contact-kicker">CONTACTO</div>
              <h2>ESCRIBE O LLÁMAME SI<br>TIENES ALGUNA PREGUNTA.</h2>
              <a *ngIf="gymInfo?.correo" [href]="'mailto:' + gymInfo.correo">{{gymInfo.correo}}</a>
              <a *ngIf="gymInfo?.telefono" [href]="'tel:' + gymInfo.telefono">{{gymInfo.telefono}}</a>
              <p *ngIf="gymInfo?.direccion">{{gymInfo.direccion}}</p>
            </div>

            <form class="planes-contact-form" (submit)="enviarContacto($event)">
              <div class="planes-form-row">
                <label>Nombre *
                  <input name="nombrePlanes" required>
                </label>
                <label>Apellido *
                  <input name="apellidoPlanes" required>
                </label>
              </div>

              <label>Email *
                <input name="emailPlanes" type="email" required>
              </label>

              <label>Asunto
                <input name="asuntoPlanes">
              </label>

              <label>Mensaje
                <textarea name="mensajePlanes" rows="4" required></textarea>
              </label>

              <button type="submit">Preparar correo de consulta</button>
            </form>
          </div>
        </section>
      </main>

      <section class="planes-chat-panel" *ngIf="chatAbierto" aria-label="Chat Mallqui Gym">
        <header class="planes-chat-header">
          <div>
            <strong>Mallqui Gym</strong>
            <span><i></i> Contacta mediante tu aplicación de correo.</span>
          </div>
          <button type="button" aria-label="Cerrar chat" (click)="chatAbierto=false">×</button>
        </header>

        <div class="planes-chat-messages">
          <div class="planes-chat-welcome">
            <strong>¡Hola! 👋</strong>
            <p>Bienvenido a Mallqui Gym. Escríbenos tu consulta y te ayudaremos.</p>
          </div>

          <div
            *ngFor="let m of mensajesChat"
            class="planes-chat-message"
            [class.usuario]="m.tipo==='usuario'"
            [class.gym]="m.tipo==='gym'">
            {{m.texto}}
          </div>
        </div>

        <form class="planes-chat-input" (submit)="enviarChat($event)">
          <input
            name="mensajeChatPlanes"
            [(ngModel)]="mensajeChat"
            placeholder="Escribe tu mensaje..."
            autocomplete="off">
          <button type="submit" aria-label="Preparar mensaje por correo">➤</button>
        </form>
      </section>

      <button
        type="button"
        class="planes-chat-float"
        aria-label="Abrir chat"
        title="Chat"
        [class.open]="chatAbierto"
        (click)="chatAbierto=!chatAbierto">
        <span aria-hidden="true"></span>
      </button>

      <div class="planes-toast" *ngIf="toast">{{toast}}</div>
    </div>
  `
})
export class PlanesPublicComponent implements OnInit {
  gymInfo:any = {};
  chatAbierto = false;
  mensajeChat = '';
  mensajesChat: Array<{tipo:'usuario'|'gym'; texto:string}> = [];
  toast = '';
  private toastTimer?: ReturnType<typeof setTimeout>;

  planes:any[] = [];
  cargandoPlanes = true;
  errorPlanes = '';
  procesandoPlanId:number|null=null;
  errorPago = '';
  errorPagoPlanId = 0;
  enlacePagoSeguro = '';
  enlacePagoPlanId = 0;

  constructor(private api:GymApiService, private auth:AuthService, private router:Router){}

  /** Un mismo checkout real para los planes de 1, 2 y 3 meses. */
  elegirPlan(plan:any):void {
    if(this.procesandoPlanId!==null)return;
    const id=Number(plan?.id_membresia||0);
    if(!Number.isInteger(id)||id<=0)return;
    this.errorPago='';
    this.errorPagoPlanId=id;

    // Mercado Pago necesita asociar cada compra a un socio real.
    // Después del login se conserva el ID del plan y se abre el checkout.
    if(!this.auth.estaAutenticado()){
      void this.router.navigate(['/login'],{queryParams:{plan:id,destino:'pagos'}});
      return;
    }
    if(this.auth.rol!=='Cliente'){
      this.errorPago='Para comprar una membresía debes ingresar con una cuenta de socio.';
      return;
    }
    if(this.enlacePagoSeguro && this.enlacePagoPlanId===id){
      try{window.location.assign(this.enlacePagoSeguro);}
      catch{this.errorPago='Puedes abrir el pago seguro desde el enlace que aparece aquí.';}
      return;
    }
    this.procesandoPlanId=id;
    this.enlacePagoSeguro='';
    this.enlacePagoPlanId=0;
    this.api.checkoutMembresiaMercadoPago({id_membresia:id}).subscribe({
      next:r=>{
        const raw=String(r?.url_pago||'');
        let destino:URL|null=null;
        try{destino=new URL(raw);}catch{}
        const host=destino?.hostname.toLowerCase()||'';
        const esOficial=destino?.protocol==='https:' &&
          (host==='mercadopago.com.pe'||host==='mercadopago.com'||
           host.endsWith('.mercadopago.com.pe')||host.endsWith('.mercadopago.com'));
        this.procesandoPlanId=null;
        if(!esOficial || !destino){
          this.errorPago='No se obtuvo un enlace oficial de Mercado Pago. No se realizó ningún cobro.';
          return;
        }
        this.enlacePagoSeguro=destino.href;
        this.enlacePagoPlanId=id;
        // Misma pestaña: evita el bloqueo de ventanas emergentes del navegador.
        try{window.location.assign(destino.href);}
        catch{this.errorPago='Abre el enlace oficial que aparece debajo para completar el pago.';}
      },
      error:e=>{
        this.procesandoPlanId=null;
        this.errorPago=String(e?.error?.mensaje||e?.error?.message||
          'No se pudo abrir Mercado Pago. No se realizó ningún cobro.');
      }
    });
  }

  irAContacto(event: Event): void {
    event.preventDefault();
    document.getElementById('contacto-planes')?.scrollIntoView({behavior:'smooth',block:'start'});
  }

  enviarChat(event: Event): void {
    event.preventDefault();
    const texto=this.mensajeChat.trim();
    if(!texto)return;
    if(!this.gymInfo?.correo){
      this.toast='No hay un correo de contacto configurado. Consulta el teléfono del gimnasio.';
      return;
    }
    this.abrirCorreo('Consulta desde el chat de Mallqui Gym',texto);
    this.mensajesChat.push({tipo:'gym',texto:'Revisa tu aplicación de correo y pulsa Enviar para comunicarte con el gimnasio.'});
    this.mensajeChat='';
  }

  enviarContacto(event: Event): void {
    event.preventDefault();
    const form=event.target as HTMLFormElement;
    if(!form.reportValidity())return;
    if(!this.gymInfo?.correo){
      this.toast='El gimnasio no tiene un correo de contacto configurado.';
      return;
    }
    const campo=(nombre:string)=>String((form.elements.namedItem(nombre) as HTMLInputElement | HTMLTextAreaElement | null)?.value||'').trim();
    const persona=[campo('nombrePlanes'),campo('apellidoPlanes')].filter(Boolean).join(' ');
    const body='Nombre: '+persona+'\nCorreo: '+campo('emailPlanes')+'\n\n'+campo('mensajePlanes');
    this.abrirCorreo(campo('asuntoPlanes')||'Consulta sobre membresías',body);
    this.toast='Abre tu correo y pulsa Enviar. Este formulario no guarda mensajes sin tu confirmación.';
  }

  private abrirCorreo(asunto:string,mensaje:string):void {
    const correo=String(this.gymInfo?.correo||'').trim();
    if(!correo)return;
    window.location.href='mailto:'+correo+'?subject='+encodeURIComponent(asunto)+'&body='+encodeURIComponent(mensaje);
  }

  ngOnInit():void {
    window.scrollTo({top:0,left:0,behavior:'auto'});
    this.cargarPlanes();
  }

  cargarPlanes():void {
    if (this.cargandoPlanes && this.planes.length) return;
    this.cargandoPlanes=true;
    this.errorPlanes='';
    this.api.informacionGym().subscribe({
      next:(respuesta:any)=>{
        this.gymInfo=respuesta || {};
        const registrados=Array.isArray(respuesta?.membresias) ? respuesta.membresias : [];
        this.planes=registrados
          .filter((m:any)=>Number(m?.id_membresia)>0 && Number(m?.precio)>0 && [1,2,3].includes(Number(m?.duracion_meses)))
          .sort((a:any,b:any)=>Number(a.duracion_meses)-Number(b.duracion_meses))
          .map((m:any)=>({
            id_membresia:Number(m.id_membresia),
            nombre:String(m.nombre||'Membresía'),
            precio:Number(m.precio),
            duracion_meses:Number(m.duracion_meses),
            destacado:Number(m.duracion_meses)===2,
            items:Array.isArray(m.beneficios) && m.beneficios.length
              ? m.beneficios
              : [
                'Acceso al gimnasio durante el periodo contratado',
                'Información y seguimiento de tu membresía desde tu cuenta'
              ]
          }));
        this.cargandoPlanes=false;
      },
      error:()=>{
        this.planes=[];
        this.cargandoPlanes=false;
        this.errorPlanes='No se pudo consultar el precio actual de las membresías. Verifica la conexión con el gimnasio.';
      }
    });
  }
}

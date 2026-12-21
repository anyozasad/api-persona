import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
            <a routerLink="/planes" (click)="irAPlanes($event)">PLANES Y PRECIOS</a>
            <a href="#contacto-planes" (click)="irAContacto($event)">CONTACTO</a>
          </nav>

          <a [routerLink]="auth.estaAutenticado() && auth.rol==='Cliente' ? '/usuario' : '/login'" class="login">
            <span class="user-icon"><i></i><b></b></span>
            <span>{{auth.estaAutenticado() && auth.rol==='Cliente' ? 'Mi cuenta' : 'Login'}}</span>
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

            <div *ngIf="codigoCompraInvitado" class="planes-feedback plan-guest-result" role="status">
              <strong>Tu compra de membresía</strong>
              <p>{{avisoCompraInvitado}}</p>
              <a *ngIf="!auth.estaAutenticado()" routerLink="/login"
                 [queryParams]="{destino:'checkout-invitado',compra:codigoCompraInvitado,payment_id:idPagoCompraInvitado}">
                Iniciar sesión para vincular el pago →
              </a>
              <button *ngIf="auth.estaAutenticado() && !procesandoVinculacion"
                      type="button" (click)="revisarEstadoPago()">Verificar pago con Mercado Pago</button>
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
  errorPago='';
  errorPagoPlanId=0;
  codigoCompraInvitado='';
  idPagoCompraInvitado='';
  avisoCompraInvitado='';
  procesandoVinculacion=false;

  constructor(
    private api:GymApiService,
    public auth:AuthService,
    private router:Router,
    private route:ActivatedRoute
  ){}

  /** Elegir plan abre directamente Checkout Pro de Mercado Pago, sin modales. */
  elegirPlan(plan:any):void{
    if(this.procesandoPlanId!==null)return;
    const id=Number(plan?.id_membresia||0);
    if(!Number.isInteger(id)||id<=0)return;
    this.errorPagoPlanId=id;
    this.errorPago='';

    if(this.auth.estaAutenticado() && this.auth.rol!=='Cliente'){
      this.errorPago='Para adquirir una membresía debes entrar con una cuenta de socio.';
      return;
    }
    this.procesandoPlanId=id;
    const sesionSocio=this.auth.estaAutenticado() && this.auth.rol==='Cliente';
    const solicitud:Observable<any>=sesionSocio
      ? this.api.checkoutMembresiaMercadoPago({id_membresia:id})
      : this.api.checkoutPlanInvitado(id);
    solicitud.subscribe({
      next:(r:any)=>{
        this.procesandoPlanId=null;
        const raw=String(r?.url_pago||'');
        let destino:URL|null=null;
        try{destino=new URL(raw);}catch{}
        const host=destino?.hostname.toLowerCase()||'';
        const oficial=destino?.protocol==='https:' &&
          (host==='mercadopago.com.pe'||host==='mercadopago.com'||
           host.endsWith('.mercadopago.com.pe')||host.endsWith('.mercadopago.com'));
        if(!destino||!oficial){
          this.errorPago='El proveedor no entregó un enlace oficial de Mercado Pago. No se realizó ningún cobro.';
          return;
        }
        if(!sesionSocio){
          const codigo=String(r?.codigo||'');
          const clave=String(r?.clave||'');
          if(!/^[0-9a-f-]{36}$/i.test(codigo)||!/^[a-f0-9]{64}$/i.test(clave)){
            this.errorPago='No se pudo guardar la referencia segura de tu pago. No se realizó ningún cobro.';
            return;
          }
          try{
            sessionStorage.setItem('mallqui_mp_invitado_'+codigo,clave);
          }catch{
            this.errorPago='El navegador bloquea el almacenamiento necesario para vincular tu membresía. No se realizó ningún cobro.';
            return;
          }
        }
        // No abrir una ventana propia. Ir a la página real del proveedor.
        window.location.assign(destino.href);
      },
      error:(e:any)=>{
        this.procesandoPlanId=null;
        this.errorPago=e?.name==='TimeoutError'
          ? 'La conexión tardó demasiado. Intenta de nuevo.'
          : String(e?.error?.mensaje||e?.error?.message||
            'No se pudo abrir Mercado Pago. No se realizó ningún cobro.');
      }
    });
  }

  /** Retorno de Mercado Pago: NO representa un pago aprobado por sí solo. */
  private procesarRetornoDeMercadoPago():void{
    const codigo=String(this.route.snapshot.queryParamMap.get('compra')||'');
    if(!/^[0-9a-f-]{36}$/i.test(codigo))return;
    const estado=String(this.route.snapshot.queryParamMap.get('estado')||'').toLowerCase();
    const estadoMp=String(this.route.snapshot.queryParamMap.get('status')||'').toLowerCase();
    if(estado==='fallido' || estadoMp==='failure' || estadoMp==='rejected' || estadoMp==='cancelled'){
      // No mostrar acciones de pago ni avisos de compra al regresar de una cancelación.
      // Un nuevo clic en «Elegir plan» iniciará un checkout nuevo.
      this.codigoCompraInvitado='';
      this.idPagoCompraInvitado='';
      this.avisoCompraInvitado='';
      void this.router.navigate(['/planes'], {replaceUrl:true});
      return;
    }
    this.codigoCompraInvitado=codigo;
    const id=String(this.route.snapshot.queryParamMap.get('payment_id')||
      this.route.snapshot.queryParamMap.get('collection_id')||'');
    this.idPagoCompraInvitado=/^\d{1,30}$/.test(id)?id:'';
    this.avisoCompraInvitado='Estamos verificando tu pago. Inicia sesión con tu cuenta de socio para asociar la membresía después de la confirmación oficial.';
    if(this.auth.estaAutenticado() && this.auth.rol==='Cliente'){
      this.revisarEstadoPago();
    }
  }

  revisarEstadoPago():void{
    if(this.procesandoVinculacion||!this.codigoCompraInvitado)return;
    if(!this.auth.estaAutenticado()){
      void this.router.navigate(['/login'],{
        queryParams:{
          destino:'checkout-invitado',
          compra:this.codigoCompraInvitado,
          payment_id:this.idPagoCompraInvitado
        }
      });
      return;
    }
    if(this.auth.rol!=='Cliente'){
      this.avisoCompraInvitado='Inicia sesión como socio para vincular una compra de membresía.';
      return;
    }
    let clave='';
    try{clave=String(sessionStorage.getItem('mallqui_mp_invitado_'+this.codigoCompraInvitado)||'');}
    catch{}
    if(!/^[a-f0-9]{64}$/i.test(clave)){
      this.avisoCompraInvitado='No se encontró la clave privada de esta compra en este navegador. Conserva el comprobante de Mercado Pago y solicita al gimnasio que identifique la operación.';
      return;
    }
    this.procesandoVinculacion=true;
    this.avisoCompraInvitado='Verificando el cobro directamente con Mercado Pago...';
    this.api.reclamarPlanInvitado({
      codigo:this.codigoCompraInvitado,clave,
      ...(this.idPagoCompraInvitado?{payment_id:this.idPagoCompraInvitado}:{})
    }).subscribe({
      next:()=>{
        this.procesandoVinculacion=false;
        try{sessionStorage.removeItem('mallqui_mp_invitado_'+this.codigoCompraInvitado);}catch{}
        void this.router.navigate(['/usuario'],{queryParams:{modulo:'pagos'}});
      },
      error:(e:any)=>{
        this.procesandoVinculacion=false;
        this.avisoCompraInvitado=e?.error?.codigo==='PAGO_PENDIENTE'
          ? 'Mercado Pago todavía no confirmó el cobro. No se activó tu plan. Puedes verificar nuevamente cuando el pago sea aprobado.'
          : String(e?.error?.mensaje||'No pudimos verificar este pago. Conserva tu comprobante oficial.');
      }
    });
  }

  irAPlanes(event?: MouseEvent): void {
    if (event && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0)) return;
    // El enrutador reutiliza la página cuando se pulsa el enlace desde Contacto.
    const volverArriba = () => window.scrollTo({top: 0, left: 0, behavior: 'instant'});
    volverArriba();
    // Al interrumpir el desplazamiento suave hacia Contacto, el navegador
    // puede aplicar un último movimiento que ya estaba en curso.
    if (event) requestAnimationFrame(() => {
      if (window.scrollY > 0) volverArriba();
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
    this.irAPlanes();
    this.cargarPlanes();
    this.procesarRetornoDeMercadoPago();
  }

  /** Recuperar el plan exacto que escogió antes de iniciar sesión. */
  private continuarPlanTrasLogin():void{
    if(this.route.snapshot.queryParamMap.get('checkout')!=='1')return;
    const id=Number(this.route.snapshot.queryParamMap.get('plan')||0);
    const seleccionado=this.planes.find(p=>Number(p.id_membresia)===id);
    // Evitar volver a lanzar una solicitud si se refresca la página de retorno.
    void this.router.navigate([],{
      relativeTo:this.route,
      queryParams:{checkout:null},
      queryParamsHandling:'merge',
      replaceUrl:true
    });
    if(seleccionado)this.elegirPlan(seleccionado);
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
        this.continuarPlanTrasLogin();
      },
      error:()=>{
        this.planes=[];
        this.cargandoPlanes=false;
        this.errorPlanes='No se pudo consultar el precio actual de las membresías. Verifica la conexión con el gimnasio.';
      }
    });
  }
}

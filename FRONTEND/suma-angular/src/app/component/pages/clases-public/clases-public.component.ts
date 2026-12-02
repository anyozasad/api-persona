import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GymApiService } from '../../../core/services/gym-api.service';

@Component({
  selector: 'app-clases-public',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  styleUrl: './clases-public.component.css',
  template: `
    <div class="classes-page">
      <header class="classes-nav">
        <div class="classes-shell nav-inner">
          <nav>
            <a routerLink="/">INICIO</a>
            <a routerLink="/" fragment="entrenamiento">ENTRENAMIENTO</a>
            <a routerLink="/" fragment="entrenador">SOBRE MÍ</a>
            <a routerLink="/" fragment="victorias">VICTORIAS</a>
            <a routerLink="/" fragment="gimnasio">GIMNASIO</a>
            <a routerLink="/clases-gym">RESERVAR SESIÓN</a>
            <a routerLink="/planes">PLANES Y PRECIOS</a>
            <a routerLink="/" fragment="contacto">CONTACTO</a>
          </nav>

          <a routerLink="/login" class="login">
            <span class="user-icon"><i></i><b></b></span>
            <span>Login</span>
          </a>
        </div>
      </header>

      <main class="classes-main">
        <div class="classes-shell classes-content">
          <div class="title"><h1>MIS CLASES</h1></div>
          <div *ngIf="cargando" class="classes-feedback" role="status">Consultando las clases del gimnasio...</div>
          <div *ngIf="error" class="classes-feedback classes-error" role="alert">{{error}} <button type="button" (click)="cargarClases()">Volver a intentar</button></div>
          <div class="class-grid" *ngIf="!cargando && !error && clases.length">
            <article *ngFor="let c of clases">
              <div class="class-image-wrap">
                <img [src]="c.img" [alt]="c.nombre">
              </div>

              <div class="class-body">
                <h2>{{c.nombre}}</h2>
                <div class="class-price">{{c.dia_semana}} · {{c.horario}} <span>· Cupo máximo: {{c.cupo_maximo}}</span></div>
                <p class="class-membership-note">Reserva sujeta a disponibilidad y a una membresía vigente.</p>

                <a
                  routerLink="/reservar"
                  [queryParams]="{ clase:c.id_clase }">
                  Reservar ahora
                </a>
              </div>
            </article>
          </div>
          <div class="classes-feedback" *ngIf="!cargando && !error && !clases.length" role="status">
            <h2>No hay clases publicadas por ahora</h2>
            <p>Las clases aparecerán aquí cuando el administrador registre horarios activos.</p>
            <button type="button" (click)="cargarClases()">Actualizar clases</button>
          </div>
        </div>

        <section class="classes-contact" id="contacto-clases">
          <div class="classes-contact-inner">
            <div class="classes-contact-copy">
              <div class="classes-contact-kicker">CONTACTO</div>
              <h2>ESCRIBE O LLÁMAME</h2>
              <p>¿Tienes alguna consulta sobre horarios, clases o reservas? Escríbenos y te ayudamos.</p>
            </div>

            <form class="classes-contact-form" (submit)="$event.preventDefault()">
              <div class="form-row">
                <label>Nombre *
                  <input type="text">
                </label>
                <label>Apellido *
                  <input type="text">
                </label>
              </div>
              <label>Email *
                <input type="email">
              </label>
              <label>Mensaje
                <textarea rows="4"></textarea>
              </label>
              <button type="submit">Enviar</button>
            </form>
          </div>
        </section>
      </main>

      <section class="classes-chat-panel" *ngIf="chatAbierto" aria-label="Chat Mallqui Gym">
        <header class="classes-chat-header">
          <div>
            <strong>Mallqui Gym</strong>
            <span><i></i> Te responderemos tan pronto como podamos.</span>
          </div>
          <button type="button" aria-label="Cerrar chat" (click)="chatAbierto=false">×</button>
        </header>

        <div class="classes-chat-messages">
          <div class="classes-chat-welcome">
            <strong>¡Hola! 👋</strong>
            <p>Bienvenido a Mallqui Gym. Escríbenos tu consulta y te ayudaremos.</p>
          </div>

          <div
            *ngFor="let m of mensajesChat"
            class="classes-chat-message"
            [class.usuario]="m.tipo==='usuario'"
            [class.gym]="m.tipo==='gym'">
            {{m.texto}}
          </div>
        </div>

        <form class="classes-chat-input" (submit)="enviarChat($event)">
          <input
            name="mensajeChatClases"
            [(ngModel)]="mensajeChat"
            placeholder="Escribe tu mensaje..."
            autocomplete="off">
          <button type="submit" aria-label="Enviar mensaje">➤</button>
        </form>
      </section>

      <button
        type="button"
        class="chat-link"
        aria-label="Abrir chat"
        title="Chat"
        [class.open]="chatAbierto"
        (click)="chatAbierto=!chatAbierto">
        <span aria-hidden="true"></span>
      </button>
    </div>
  `
})
export class ClasesPublicComponent implements OnInit {
  chatAbierto = false;
  mensajeChat = '';
  mensajesChat: Array<{tipo:'usuario'|'gym'; texto:string}> = [];

  clases:any[] = [];
  cargando=true;
  error='';

  constructor(private api:GymApiService){}

  enviarChat(event: Event): void {
    event.preventDefault();
    const texto = this.mensajeChat.trim();
    if (!texto) return;

    this.mensajesChat.push({ tipo: 'usuario', texto });
    this.mensajeChat = '';

    setTimeout(() => {
      this.mensajesChat.push({
        tipo: 'gym',
        texto: 'Gracias por escribirnos. Hemos recibido tu mensaje y te responderemos lo antes posible.'
      });
    }, 450);
  }

  ngOnInit():void {
    window.scrollTo({top:0,left:0,behavior:'auto'});
    this.cargarClases();
  }

  cargarClases():void {
    this.cargando=true;
    this.error='';
    this.api.informacionGym().subscribe({
      next:(r:any)=>{
        const datos=Array.isArray(r?.clases)?r.clases:[];
        const fotos=[
          'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=1000&q=88',
          'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1000&q=88',
          'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=1000&q=88'
        ];
        this.clases=datos
          .filter((c:any)=>Number(c?.id_clase)>0 && String(c?.estado||'Activo').toLowerCase()==='activo')
          .map((c:any,index:number)=>({
            id_clase:Number(c.id_clase),
            nombre:String(c.nombre||'Clase del gimnasio'),
            descripcion:String(c.descripcion||'Clase programada por Mallqui Gym.'),
            dia_semana:String(c.dia_semana||'Horario por confirmar'),
            cupo_maximo:Number(c.cupo_maximo||0),
            horario:[String(c.hora_inicio||'').slice(0,5),String(c.hora_fin||'').slice(0,5)].filter(Boolean).join(' – '),
            img:fotos[index%fotos.length]
          }));
        this.cargando=false;
      },
      error:()=>{
        this.clases=[];
        this.cargando=false;
        this.error='No se pudieron cargar las clases reales de Mallqui Gym.';
      }
    });
  }
}

import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminApiService } from './admin-api.service';

@Component({
  selector: 'app-admin-comunicacion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="admin-comm-shell">
      <div *ngIf="error" class="admin-comm-alert error" role="alert">⚠ {{error}}</div>
      <div *ngIf="toast" class="admin-comm-alert ok">{{toast}}</div>

      <ng-container *ngIf="modo==='comunicacion'">
        <div class="admin-comm-hero">
          <div>
            <span>COMUNICACIÓN CON CLIENTES</span>
            <h2>Notificaciones</h2>
            <p>Envía avisos a un cliente específico o a todos los clientes activos desde el panel.</p>
          </div>
          <button type="button" (click)="cargarNotificaciones()">↻ Actualizar</button>
        </div>

        <div class="admin-comm-grid">
          <article class="admin-comm-card">
            <div class="admin-comm-card-head">
              <div><span>NUEVO AVISO</span><h3>Enviar notificación</h3></div>
              <i>●</i>
            </div>

            <form class="admin-comm-form" (ngSubmit)="enviarNotificacion()">
              <label>Destinatario
                <select [(ngModel)]="notificacionForm.id_cliente" name="notif_cliente">
                  <option [ngValue]="null">Todos los clientes activos</option>
                  <option *ngFor="let c of clientes" [ngValue]="c.id_cliente">{{nombreCliente(c)}} · {{c.dni}}</option>
                </select>
              </label>
              <label>Tipo
                <select [(ngModel)]="notificacionForm.tipo" name="notif_tipo">
                  <option>Informacion</option>
                  <option>Membresia</option>
                  <option>Clase</option>
                  <option>Pago</option>
                  <option>Entrenamiento</option>
                </select>
              </label>
              <label>Título
                <input [(ngModel)]="notificacionForm.titulo" name="notif_titulo" maxlength="150" required placeholder="Ejemplo: horario especial">
              </label>
              <label>Mensaje
                <textarea [(ngModel)]="notificacionForm.mensaje" name="notif_mensaje" minlength="2" maxlength="2000" required placeholder="Escribe el mensaje para el cliente..."></textarea>
                <small class="admin-comm-field-help">Escribe por lo menos 2 caracteres. El aviso se guardará y aparecerá en la cuenta del socio.</small>
              </label>
              <button type="submit" [disabled]="guardando || !notificacionForm.titulo.trim() || notificacionForm.mensaje.trim().length < 2">{{guardando ? 'Enviando...' : 'Enviar notificación'}}</button>
            </form>
          </article>

          <article class="admin-comm-card wide">
            <div class="admin-comm-card-head">
              <div><span>HISTORIAL</span><h3>Notificaciones enviadas</h3><p>{{notificaciones.length}} registros recientes</p></div>
            </div>

            <div class="admin-comm-table-wrap">
              <table class="admin-comm-table">
                <thead><tr><th>Fecha</th><th>Cliente</th><th>Tipo</th><th>Mensaje</th><th>Estado</th><th></th></tr></thead>
                <tbody>
                  <tr *ngFor="let n of notificaciones">
                    <td>{{fecha(n.fecha)}}</td>
                    <td><b>{{nombreCliente(n.cliente)}}</b><small>{{n.cliente?.correo || ''}}</small></td>
                    <td><span class="admin-comm-type">{{n.tipo}}</span></td>
                    <td><b>{{n.titulo}}</b><small>{{n.mensaje}}</small></td>
                    <td><span [class.read]="n.leida" class="admin-comm-state">{{n.leida ? 'Leída' : 'Pendiente'}}</span></td>
                    <td><button type="button" class="admin-comm-delete" (click)="eliminarNotificacion(n)">Eliminar</button></td>
                  </tr>
                  <tr *ngIf="!notificaciones.length"><td colspan="6"><div class="admin-comm-empty">{{notificacionesConsultadas ? 'Aún no hay notificaciones enviadas.' : 'No se pudo verificar el historial. Pulsa Actualizar para intentarlo de nuevo.'}}</div></td></tr>
                </tbody>
              </table>
            </div>
          </article>
        </div>
      </ng-container>

      <ng-container *ngIf="modo==='soporte'">
        <div class="admin-comm-hero support">
          <div>
            <span>CENTRO DE SOPORTE</span>
            <h2>Consultas de clientes</h2>
            <p>Revisa solicitudes, responde desde el panel y deja cada caso con un estado claro.</p>
          </div>
          <button type="button" (click)="cargarSoporte()">↻ Actualizar</button>
        </div>

        <section class="admin-support-kpis">
          <article><span>!</span><div><small>PENDIENTES</small><strong>{{soportePendiente}}</strong></div></article>
          <article><span>✓</span><div><small>RESPONDIDAS</small><strong>{{soporteRespondido}}</strong></div></article>
          <article><span>□</span><div><small>CERRADAS</small><strong>{{soporteCerrado}}</strong></div></article>
          <article><span>▦</span><div><small>TOTAL</small><strong>{{soporte.length}}</strong></div></article>
        </section>

        <div class="admin-support-layout">
          <article class="admin-comm-card support-list-card">
            <div class="admin-comm-card-head">
              <div><span>SOLICITUDES</span><h3>Bandeja de soporte</h3></div>
            </div>
            <div class="admin-support-list">
              <button type="button" *ngFor="let s of soporte" [class.active]="soporteSeleccionado?.id_soporte===s.id_soporte" (click)="seleccionarSoporte(s)">
                <div>
                  <span [class.done]="s.estado!=='Pendiente'">{{s.estado}}</span>
                  <small>{{fecha(s.fecha)}}</small>
                </div>
                <b>{{s.asunto}}</b>
                <p>{{nombreCliente(s.cliente)}} · {{s.mensaje}}</p>
              </button>
              <div class="admin-comm-empty" *ngIf="!soporte.length">No hay consultas de soporte.</div>
            </div>
          </article>

          <article class="admin-comm-card support-detail-card">
            <ng-container *ngIf="soporteSeleccionado; else noTicket">
              <div class="admin-comm-card-head">
                <div><span>DETALLE</span><h3>{{soporteSeleccionado.asunto}}</h3><p>{{nombreCliente(soporteSeleccionado.cliente)}} · {{fecha(soporteSeleccionado.fecha)}}</p></div>
                <span class="admin-ticket-state">{{soporteSeleccionado.estado}}</span>
              </div>

              <div class="admin-ticket-message">
                <small>MENSAJE DEL CLIENTE</small>
                <p>{{soporteSeleccionado.mensaje}}</p>
              </div>

              <div *ngIf="esPedidoProducto(soporteSeleccionado)" class="admin-routine-request admin-product-request">
                <div>
                  <small>PEDIDO DEL SOCIO · #{{soporteSeleccionado.id_soporte}}</small>
                  <b>El cliente todavía no ha pagado ni retirado el producto.</b>
                  <p>{{soporteSeleccionado.estado==='Cerrado' ? 'Caso cerrado. Consulta la venta en el historial si necesitas verificarla.' : 'Abre Ventas y caja con el socio, producto y cantidad seleccionados. Revisa el stock y el cobro antes de registrar una venta real.'}}</p>
                </div>
                <button *ngIf="soporteSeleccionado.estado!=='Cerrado'" type="button" (click)="atenderPedido.emit(soporteSeleccionado)">Preparar venta en caja →</button>
              </div>

              <div *ngIf="esSolicitudRutina(soporteSeleccionado) && soporteSeleccionado.estado!=='Cerrado'" class="admin-routine-request">
                <div>
                  <small>SOLICITUD DE RUTINA</small>
                  <b>Esta solicitud requiere una acción en el módulo Rutinas.</b>
                  <p>Abre la ficha de rutina con este cliente seleccionado. Al guardar la rutina, el sistema podrá cerrar la solicitud y notificar al cliente.</p>
                </div>
                <button type="button" (click)="atenderRutina.emit(soporteSeleccionado)">Crear rutina para este cliente →</button>
              </div>

              <div class="admin-ticket-answer" *ngIf="soporteSeleccionado.respuesta">
                <small>RESPUESTA ACTUAL</small>
                <p>{{soporteSeleccionado.respuesta}}</p>
                <span>{{fecha(soporteSeleccionado.fecha_respuesta)}}</span>
              </div>

              <form class="admin-comm-form" (ngSubmit)="responderSoporte()">
                <label>Respuesta
                  <textarea [(ngModel)]="respuestaSoporte" name="respuesta_soporte" minlength="3" maxlength="3000" required placeholder="Escribe una respuesta clara para el cliente..."></textarea>
                </label>
                <div class="admin-support-actions">
                  <button type="submit" [disabled]="guardando">{{guardando ? 'Guardando...' : 'Responder y notificar'}}</button>
                  <button type="button" class="secondary" (click)="cerrarSoporte()" [disabled]="soporteSeleccionado.estado==='Cerrado'">Cerrar caso</button>
                </div>
              </form>
            </ng-container>
            <ng-template #noTicket>
              <div class="admin-support-placeholder">
                <span>?</span><b>Selecciona una consulta</b><p>El detalle y la respuesta aparecerán aquí.</p>
              </div>
            </ng-template>
          </article>
        </div>
      </ng-container>
    </section>
  `,
  styles: [`
    /* NEW_COMM_UI_FINAL_PRIORITY_2026_11_07 */
    :host{display:block!important;color:#1d211c!important}
    .admin-comm-shell{display:grid!important;gap:12px!important;background:transparent!important}
    .admin-comm-hero,.admin-comm-card,.admin-support-kpis article{
      border:1px solid #e5e9df!important;border-radius:10px!important;background:#fff!important;
      box-shadow:0 4px 16px rgba(24,29,20,.035)!important;
    }
    .admin-comm-hero{padding:16px 18px!important}
    .admin-comm-hero span,.admin-comm-card-head span{color:#647a2d!important}
    .admin-comm-hero h2,.admin-comm-card h3,.admin-support-kpis strong{color:#1d211c!important}
    .admin-comm-hero p,.admin-comm-card p,.admin-comm-card small{color:#898f86!important}
    .admin-comm-hero>button,.admin-comm-form button:not(.secondary),.admin-routine-request button{
      border:1px solid #111311!important;border-radius:7px!important;background:#111311!important;color:#c9f45a!important;
      box-shadow:none!important;font-weight:800!important;
    }
    .admin-comm-form input,.admin-comm-form select,.admin-comm-form textarea{
      border:1px solid #dfe4da!important;border-radius:7px!important;background:#fbfcfa!important;color:#272b26!important;
      box-shadow:none!important;
    }
    .admin-comm-form input:focus,.admin-comm-form select:focus,.admin-comm-form textarea:focus{
      border-color:#a7c94b!important;box-shadow:0 0 0 3px rgba(201,244,90,.16)!important;outline:0!important;
    }
    .admin-comm-form button.secondary{
      border:1px solid #dde2d8!important;border-radius:7px!important;background:#fff!important;color:#41473f!important;
    }
    .admin-comm-table-wrap{
      overflow:auto!important;border:1px solid #e8ece4!important;border-radius:8px!important;background:#fff!important;
    }
    .admin-comm-table th{background:#f7f8f5!important;color:#7b8178!important;border-color:#e4e8df!important}
    .admin-comm-table td{background:#fff!important;color:#444a42!important;border-color:#eef0eb!important}
    .admin-comm-type,.admin-comm-state.read{
      background:#effbd0!important;color:#587221!important;border-color:#dfe8c2!important;
    }
    .admin-support-list button.active{
      border-color:#c9f45a!important;background:#f8fce9!important;
    }
    .admin-ticket-state{background:#effbd0!important;color:#587221!important}
    .admin-routine-request{
      display:grid;gap:12px;margin:14px 0;padding:14px;border:1px solid #dfe7c8!important;border-left:4px solid #c9f45a!important;
      border-radius:9px!important;background:#fbfdf6!important
    }
    .admin-routine-request div{display:grid;gap:5px}
    .admin-routine-request small{font-size:9px;font-weight:900;letter-spacing:.8px;color:#647a2d!important}
    .admin-routine-request b{color:#20241f!important}
    .admin-routine-request p{margin:0;color:#7f867c!important;line-height:1.5}
    .admin-comm-alert.ok{background:#111311!important;color:#c9f45a!important;border-color:#111311!important}
    .admin-comm-alert.error{background:#fff8f7!important;color:#a84a3b!important;border-color:#efd8d3!important}
    .admin-comm-field-help{display:block;margin-top:6px;font-size:12px;color:#64736a;line-height:1.45}
    .admin-comm-form button:disabled{cursor:not-allowed!important;opacity:.6}
    /* Legibilidad del historial: la tabla global tenía min-width 780px y
       obligaba a desplazar una tarjeta de solo ~700px en laptops. */
    .admin-comm-grid{grid-template-columns:minmax(320px,.8fr) minmax(0,1.2fr)!important}
    .admin-comm-card{min-width:0!important;padding:19px!important}
    .admin-comm-table-wrap{max-width:100%;overflow-x:auto!important}
    .admin-comm-table{min-width:0!important;width:100%!important;table-layout:fixed!important}
    .admin-comm-table :is(th,td){white-space:normal!important;overflow-wrap:anywhere!important}
    .admin-comm-table th{padding:11px 8px!important;font-size:12px!important}
    .admin-comm-table td{padding:12px 8px!important;font-size:12px!important;line-height:1.5}
    .admin-comm-table td b{font-size:13px!important}
    .admin-comm-table td small{font-size:12px!important;line-height:1.5}
    .admin-comm-table th:nth-child(1){width:16%}
    .admin-comm-table th:nth-child(2){width:19%}
    .admin-comm-table th:nth-child(3){width:13%}
    .admin-comm-table th:nth-child(4){width:27%}
    .admin-comm-table th:nth-child(5){width:13%}
    .admin-comm-table th:nth-child(6){width:12%}
    .admin-comm-type,.admin-comm-state,.admin-comm-delete{font-size:12px!important}
    .admin-comm-delete{min-height:40px!important;padding:8px!important}
    .admin-comm-card-head>div>span{font-size:12px!important}
    .admin-comm-card-head p{font-size:13px!important}
    .admin-comm-form label{font-size:13px!important;line-height:1.55}
    .admin-comm-form :is(input,select,textarea){font-size:14px!important;min-height:44px!important}
    .admin-comm-form textarea{min-height:120px!important}
    .admin-comm-form>button{font-size:14px!important;min-height:46px!important}
    .admin-comm-hero>button{font-size:14px!important;min-height:44px!important}
    @media(max-width:1179px){.admin-comm-grid{grid-template-columns:1fr!important}}
    @media(max-width:720px){
      .admin-comm-table{table-layout:auto!important}
      .admin-comm-table thead{display:none}
      .admin-comm-table tbody tr:not(:has(td[colspan])){display:grid;border:1px solid #e3eadf;border-radius:11px;padding:10px;margin:10px 0}
      .admin-comm-table tbody tr:not(:has(td[colspan])) td{display:grid;grid-template-columns:90px minmax(0,1fr);gap:10px;padding:9px!important;border:0!important}
      .admin-comm-table tbody tr:not(:has(td[colspan])) td::before{font-weight:800;color:#647a2d;font-size:12px}
      .admin-comm-table tbody tr td:nth-child(1)::before{content:'Fecha'}
      .admin-comm-table tbody tr td:nth-child(2)::before{content:'Cliente'}
      .admin-comm-table tbody tr td:nth-child(3)::before{content:'Tipo'}
      .admin-comm-table tbody tr td:nth-child(4)::before{content:'Mensaje'}
      .admin-comm-table tbody tr td:nth-child(5)::before{content:'Estado'}
      .admin-comm-table tbody tr td:nth-child(6)::before{content:'Acción'}
    }
  `]
})
export class AdminComunicacionComponent implements OnInit, OnChanges, OnDestroy {
  @Input() modo: 'comunicacion' | 'soporte' = 'comunicacion';
  @Output() atenderRutina = new EventEmitter<any>();
  @Output() atenderPedido = new EventEmitter<any>();

  clientes: any[] = [];
  notificaciones: any[] = [];
  notificacionesConsultadas = false;
  soporte: any[] = [];
  soporteSeleccionado: any = null;
  respuestaSoporte = '';
  guardando = false;
  error = '';
  toast = '';
  private autoRefreshId: any = null;

  notificacionForm: any = {
    id_cliente: null,
    tipo: 'Informacion',
    titulo: '',
    mensaje: ''
  };

  constructor(private api: AdminApiService) {}

  ngOnInit(): void {
    this.cargarBase();
    this.autoRefreshId = setInterval(() => {
      if (this.guardando) return;
      if (this.modo === 'soporte') this.cargarSoporte();
      if (this.modo === 'comunicacion') this.cargarNotificaciones();
    }, 15000);
  }

  ngOnDestroy(): void {
    if (this.autoRefreshId) clearInterval(this.autoRefreshId);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['modo'] && !changes['modo'].firstChange) this.cargarBase();
  }

  cargarBase(): void {
    this.api.clientes().subscribe({
      next: r => this.clientes = (r || []).filter((c: any) => c.estado === 'Activo'),
      error: e => this.error = this.mensajeError(e)
    });

    if (this.modo === 'comunicacion') this.cargarNotificaciones();
    if (this.modo === 'soporte') this.cargarSoporte();
  }

  cargarNotificaciones(): void {
    this.api.notificacionesClientes().subscribe({
      next: r => {
        this.notificaciones = Array.isArray(r) ? r : [];
        this.notificacionesConsultadas = true;
      },
      error: e => {
        // Conservar el historial anterior: un error HTTP no significa cero avisos.
        this.error = this.mensajeError(e);
      }
    });
  }

  enviarNotificacion(): void {
    if (this.guardando) return;
    const titulo = String(this.notificacionForm.titulo || '').trim();
    const mensaje = String(this.notificacionForm.mensaje || '').trim();
    if (!titulo) {
      this.error = 'Escribe el título de la notificación.';
      return;
    }
    if (mensaje.length < 2) {
      this.error = 'El mensaje debe tener por lo menos 2 caracteres.';
      return;
    }

    this.guardando = true;
    this.error = '';
    this.api.enviarNotificacionCliente({
      id_cliente: this.notificacionForm.id_cliente,
      tipo: this.notificacionForm.tipo,
      titulo,
      mensaje
    }).subscribe({
      next: r => {
        this.guardando = false;
        this.notificacionForm = { id_cliente: null, tipo: 'Informacion', titulo: '', mensaje: '' };
        this.mostrarToast(r?.mensaje || 'Notificación enviada.');
        this.cargarNotificaciones();
      },
      error: e => {
        this.guardando = false;
        this.error = this.mensajeError(e);
      }
    });
  }

  eliminarNotificacion(n: any): void {
    if (!n?.id_notificacion || !confirm('¿Eliminar esta notificación del historial?')) return;
    this.api.eliminarNotificacionCliente(Number(n.id_notificacion)).subscribe({
      next: r => {
        this.mostrarToast(r?.mensaje || 'Notificación eliminada.');
        this.cargarNotificaciones();
      },
      error: e => this.error = this.mensajeError(e)
    });
  }

  cargarSoporte(): void {
    this.api.solicitudesSoporte().subscribe({
      next: r => {
        this.soporte = r || [];
        if (this.soporteSeleccionado) {
          this.soporteSeleccionado = this.soporte.find(x => x.id_soporte === this.soporteSeleccionado.id_soporte) || null;
        }
      },
      error: e => this.error = this.mensajeError(e)
    });
  }

  seleccionarSoporte(s: any): void {
    this.soporteSeleccionado = s;
    this.respuestaSoporte = s.respuesta || '';
    this.error = '';
  }

  esPedidoProducto(s:any):boolean{
    return /^pedido de producto #\\d+\\s*-/i.test(String(s?.asunto||''));
  }

  esSolicitudRutina(s: any): boolean {
    return String(s?.asunto || '').toLowerCase().includes('rutina');
  }

  responderSoporte(): void {
    if (!this.soporteSeleccionado?.id_soporte || this.respuestaSoporte.trim().length < 3) {
      this.error = 'Escribe una respuesta antes de guardar.';
      return;
    }

    this.guardando = true;
    this.api.responderSoporte(
      Number(this.soporteSeleccionado.id_soporte),
      this.respuestaSoporte.trim(),
      'Respondido'
    ).subscribe({
      next: r => {
        this.guardando = false;
        this.mostrarToast(r?.mensaje || 'Respuesta guardada.');
        this.soporteSeleccionado = r?.solicitud || this.soporteSeleccionado;
        this.cargarSoporte();
      },
      error: e => {
        this.guardando = false;
        this.error = this.mensajeError(e);
      }
    });
  }

  cerrarSoporte(): void {
    if (!this.soporteSeleccionado?.id_soporte) return;
    this.api.cerrarSoporte(Number(this.soporteSeleccionado.id_soporte)).subscribe({
      next: r => {
        this.mostrarToast(r?.mensaje || 'Caso cerrado.');
        this.soporteSeleccionado = r?.solicitud || this.soporteSeleccionado;
        this.cargarSoporte();
      },
      error: e => this.error = this.mensajeError(e)
    });
  }

  get soportePendiente(): number {
    return this.soporte.filter(x => x.estado === 'Pendiente').length;
  }

  get soporteRespondido(): number {
    return this.soporte.filter(x => x.estado === 'Respondido').length;
  }

  get soporteCerrado(): number {
    return this.soporte.filter(x => x.estado === 'Cerrado').length;
  }

  nombreCliente(c: any): string {
    return c ? `${c.nombres || ''} ${c.apellidos || ''}`.trim() || 'Cliente' : 'Cliente';
  }

  fecha(v: any): string {
    if (!v) return '-';
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString('es-PE');
  }

  private mostrarToast(mensaje: string): void {
    this.error = '';
    this.toast = '✓ ' + mensaje;
    setTimeout(() => this.toast = '', 2600);
  }

  private mensajeError(e: any): string {
    const errores = e?.error?.errors;
    if (errores) {
      const primero = Object.values(errores)[0] as any;
      if (Array.isArray(primero) && primero[0]) {
        const mensaje = String(primero[0]);
        if (/mensaje.*at least 2 characters/i.test(mensaje)) return 'El mensaje debe tener por lo menos 2 caracteres.';
        return mensaje;
      }
    }
    if(Number(e?.status)>=500) {
      return e?.error?.codigo==='TABLA_MODULO_AUSENTE'
        ? String(e?.error?.mensaje)
        : 'No se pudo completar la operación. Revisa la conexión y las tablas de MySQL; el error detallado está en laravel.log.';
    }
    return e?.error?.mensaje || 'No se pudo completar la operación.';
  }
}

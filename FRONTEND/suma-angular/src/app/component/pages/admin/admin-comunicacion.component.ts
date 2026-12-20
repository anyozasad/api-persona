import { CommonModule } from '@angular/common';
import { Component, EventEmitter, ElementRef, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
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
        <section id="gymdash-notificaciones-figma" class="gd-notifications" aria-label="Gestión de notificaciones">
          <div class="gd-notif-top-actions">
            <button type="button" class="gd-notif-filter-button" style="border-radius:11px!important" [attr.aria-expanded]="filtrosAbiertos" (click)="filtrosAbiertos=!filtrosAbiertos">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 5h16l-6.5 7.5V19l-3 1v-7.5z"/></svg>
              Filtros
            </button>
            <button type="button" class="gd-notif-new-button" style="border-radius:11px!important" (click)="abrirNuevaNotificacion()">
              <span aria-hidden="true">＋</span> Nueva Notificación
            </button>
          </div>

          <section class="mg-expiry-notices" aria-label="Avisos de membresías próximas a vencer">
            <div class="mg-expiry-head">
              <div>
                <h3>Membresías por vencer <span *ngIf="vencimientosConsultados && !vencimientosError">({{vencimientosMembresias.length}})</span></h3>
                <p>Alertas reales de los próximos 7 días, calculadas con las fechas registradas en el gimnasio.</p>
              </div>
              <button type="button" class="mg-expiry-refresh" (click)="cargarVencimientos()" [disabled]="vencimientosCargando">Actualizar</button>
            </div>
            <p class="mg-expiry-info" *ngIf="vencimientosCargando && !vencimientosConsultados" role="status">Consultando fechas de vencimiento...</p>
            <p class="mg-expiry-error" *ngIf="vencimientosError" role="alert">{{vencimientosError}}</p>
            <div class="mg-expiry-list" *ngIf="!vencimientosError && vencimientosMembresias.length">
              <article class="mg-expiry-item" *ngFor="let v of vencimientosMembresias">
                <div class="mg-expiry-icon" aria-hidden="true">!</div>
                <div class="mg-expiry-copy">
                  <strong>{{v.dias_restantes===0 ? 'La membresía vence hoy' : (v.dias_restantes===1 ? 'La membresía vence mañana' : 'La membresía vence en '+v.dias_restantes+' días')}}</strong>
                  <p><b>{{v.nombre}}</b> · {{v.plan}}</p>
                  <small>Fecha de vencimiento: {{fechaVencimientoLegible(v.fecha_fin)}}</small>
                </div>
                <button type="button" class="mg-expiry-send" (click)="prepararAvisoVencimiento(v)">Preparar aviso</button>
              </article>
            </div>
            <p class="mg-expiry-info" *ngIf="vencimientosConsultados && !vencimientosCargando && !vencimientosError && !vencimientosMembresias.length">No hay membresías activas que venzan en los próximos 7 días.</p>
            <p class="mg-expiry-hint">Estos avisos aparecen automáticamente en el panel. Para notificar al socio, pulsa «Preparar aviso», revisa el mensaje y confirma el envío.</p>
          </section>

          <div class="gd-notif-filters" *ngIf="filtrosAbiertos">
            <label>Buscar aviso
              <input type="search" [(ngModel)]="busquedaNotificacion" placeholder="Título, mensaje o cliente" aria-label="Buscar notificaciones">
            </label>
            <label>Tipo
              <select [(ngModel)]="tipoFiltro" aria-label="Filtrar por tipo de notificación">
                <option value="">Todos los tipos</option>
                <option value="Informacion">Información</option>
                <option value="Membresia">Membresía</option>
                <option value="Clase">Clase</option>
                <option value="Pago">Pago</option>
                <option value="Entrenamiento">Entrenamiento</option>
                <option value="Soporte">Soporte</option>
              </select>
            </label>
            <button type="button" class="gd-notif-reset-button" (click)="busquedaNotificacion='';tipoFiltro=''">Limpiar filtros</button>
          </div>

          <div class="gd-notif-stat-grid">
            <article class="gd-notif-stat" style="border-radius:18px!important;overflow:hidden!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
              <div class="gd-notif-stat-icon blue" style="border-radius:13px!important">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7.2 20-3.6-8.8L2 9.6Z"/><path d="M22 2 11.2 13.2"/></svg>
              </div>
              <strong>{{enviadasEsteMes}}</strong>
              <span>Enviadas este mes</span>
            </article>
            <article class="gd-notif-stat" style="border-radius:18px!important;overflow:hidden!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
              <div class="gd-notif-stat-icon mint" style="border-radius:13px!important">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="7.5" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 5v1"/></svg>
              </div>
              <strong>{{tasaDeLectura}}</strong>
              <span>Tasa de Apertura</span>
            </article>
            <article class="gd-notif-stat" style="border-radius:18px!important;overflow:hidden!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
              <div class="gd-notif-stat-icon yellow" style="border-radius:13px!important">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9M10 21h4"/></svg>
              </div>
              <strong>{{programadasPendientes}}</strong>
              <span>Programadas</span>
            </article>
            <article class="gd-notif-stat" style="border-radius:18px!important;overflow:hidden!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
              <div class="gd-notif-stat-icon purple" style="border-radius:13px!important">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M20 17H8l-5 4V5a2 2 0 0 1 2-2h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2Z"/></svg>
              </div>
              <strong>{{borradores.length}}</strong>
              <span>Borradores</span>
            </article>
          </div>

          <div class="gd-notif-tabs" style="border-radius:22px!important;overflow:hidden!important" role="tablist" aria-label="Estados de notificación">
            <button type="button" role="tab" style="border-radius:19px!important" [attr.aria-selected]="filtroEstado==='todas'" [class.active]="filtroEstado==='todas'" (click)="cambiarPestanaNotificaciones('todas')">Todas</button>
            <button type="button" role="tab" style="border-radius:19px!important" [attr.aria-selected]="filtroEstado==='enviadas'" [class.active]="filtroEstado==='enviadas'" (click)="cambiarPestanaNotificaciones('enviadas')">Enviadas</button>
            <button type="button" role="tab" style="border-radius:19px!important" [attr.aria-selected]="filtroEstado==='programadas'" [class.active]="filtroEstado==='programadas'" (click)="cambiarPestanaNotificaciones('programadas')">Programadas</button>
            <button type="button" role="tab" style="border-radius:19px!important" [attr.aria-selected]="filtroEstado==='borradores'" [class.active]="filtroEstado==='borradores'" (click)="cambiarPestanaNotificaciones('borradores')">Borradores</button>
          </div>

          <!-- Borradores: fuente local directa, independiente del filtro del historial/API. -->
          <section class="gd-notif-drafts-direct" *ngIf="filtroEstado==='borradores'" aria-label="Borradores guardados">
            <article class="gd-notif-entry gd-notif-draft-card" *ngFor="let b of borradores">
              <div class="gd-notif-entry-head">
                <div class="gd-notif-entry-titles"><h3>{{b.titulo || 'Borrador sin título'}}</h3></div>
                <button type="button" class="gd-notif-draft-send" (click)="editarBorrador(b)" aria-label="Revisar y enviar este borrador">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4Z"/></svg>
                  Enviar
                </button>
              </div>
              <p>{{b.mensaje || 'Escribe el contenido de este aviso.'}}</p>
              <div class="gd-notif-entry-meta"><span>Borrador</span></div>
            </article>
            <div class="gd-notif-no-data" *ngIf="borradores.length===0">
              <strong>Todavía no tienes borradores</strong>
              <p>Guarda un aviso desde Nueva Notificación y aparecerá aquí.</p>
              <button type="button" (click)="abrirNuevaNotificacion()">＋ Nueva Notificación</button>
            </div>
          </section>

          <!-- Todas: lista directa de datos reales, sin depender del filtro combinado de otras pestañas. -->
          <div class="gd-notif-list gd-notif-all-feed" *ngIf="filtroEstado==='todas'">
            <ng-container *ngIf="!notificaciones.length">
              <p class="gd-notif-example-heading">Vista previa del diseño · Los siguientes ejemplos no son notificaciones enviadas</p>
              <article class="gd-notif-entry gd-notif-preview gd-notif-figma-card" style="border-radius:18px!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
                <div class="gd-notif-entry-head">
                  <div class="gd-notif-entry-titles">
                    <h3>Recordatorio de Clase</h3>
                    <span class="gd-notif-chip reminder">reminder</span>
                    <span class="gd-notif-status draft">ejemplo</span>
                  </div>
                </div>
                <p>Tu clase de yoga comienza en 30 minutos. ¡No olvides tu esterilla!</p>
                <div class="gd-notif-entry-meta">
                  <span class="gd-notif-meta-icon"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9"/><path d="M10 21h4"/></svg> Portal del socio</span>
                  <span>Sin destinatarios · Ejemplo</span>
                </div>
              </article>
              <article class="gd-notif-entry gd-notif-preview gd-notif-figma-card" style="border-radius:18px!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
                <div class="gd-notif-entry-head">
                  <div class="gd-notif-entry-titles">
                    <h3>Promoción Especial</h3>
                    <span class="gd-notif-chip promo">promotion</span>
                    <span class="gd-notif-status draft">ejemplo</span>
                  </div>
                </div>
                <p>¡50% de descuento en membresías Premium este mes! No dejes pasar esta oportunidad.</p>
                <div class="gd-notif-entry-meta"><span>✉ Sin enviar</span><span>Sin destinatarios · Ejemplo</span></div>
              </article>
            </ng-container>

            <article class="gd-notif-entry" *ngFor="let n of notificacionesAgrupadas; trackBy: trackNotificacion">
              <div class="gd-notif-entry-head">
                <div class="gd-notif-entry-titles">
                  <h3>{{n.titulo || 'Sin título'}}</h3>
                  <span class="gd-notif-chip" [class.reminder]="n.tipo==='Clase' || n.tipo==='Entrenamiento'" [class.alert]="n.tipo==='Pago'" [class.promo]="n.tipo==='Membresia'">{{etiquetaTipo(n.tipo)}}</span>
                  <span class="gd-notif-status">sent</span>
                </div>
                <div class="gd-notif-menu-wrap">
                  <button class="gd-notif-more" type="button" [attr.aria-expanded]="menuNotificacionId===idNotificacion(n)" (click)="alternarMenuNotificacion(n)" aria-label="Acciones del aviso enviado">···</button>
                  <div *ngIf="menuNotificacionId===idNotificacion(n)" class="gd-notif-popover">
                    <button type="button" (click)="duplicarNotificacion(n)">Duplicar aviso</button>
                    <button type="button" class="danger" (click)="eliminarNotificacion(n)">Eliminar aviso</button>
                  </div>
                </div>
              </div>
              <p>{{n.mensaje}}</p>
              <div class="gd-notif-entry-meta">
                <span>✉ Portal del socio</span>
                <span>{{n.destinatarios}} destinatario{{n.destinatarios===1?'':'s'}}</span>
                <span>{{fechaRelativaNotificacion(n.fecha)}}</span>
              </div>
            </article>

            <ng-container *ngFor="let n of programadas">
              <article class="gd-notif-entry" *ngIf="n && n.estado==='Pendiente'">
                <div class="gd-notif-entry-head">
                  <div class="gd-notif-entry-titles">
                    <h3>{{n.titulo}}</h3><span class="gd-notif-chip alert">{{etiquetaTipo(n.tipo)}}</span><span class="gd-notif-status scheduled">scheduled</span>
                  </div>
                  <button type="button" class="gd-notif-more" (click)="cancelarProgramada(n)" aria-label="Cancelar notificación programada">···</button>
                </div>
                <p>{{n.mensaje}}</p>
                <div class="gd-notif-entry-meta"><span>✉ Portal del socio</span><span>{{n.destinatarios}} destinatarios</span><span>Programada para {{fechaProgramacion(n.fecha_programada)}}</span></div>
              </article>
            </ng-container>

            <article class="gd-notif-entry" *ngFor="let n of borradores">
              <div class="gd-notif-entry-head">
                <div class="gd-notif-entry-titles">
                  <h3>{{n.titulo || 'Borrador sin título'}}</h3>
                  <span class="gd-notif-chip">{{etiquetaTipo(n.tipo)}}</span>
                  <span class="gd-notif-status draft">draft</span>
                </div>
                <div class="gd-notif-menu-wrap">
                  <button class="gd-notif-more" type="button" [attr.aria-expanded]="menuNotificacionId===idNotificacionBorrador(n)" (click)="alternarMenuBorrador(n)" aria-label="Acciones del borrador">···</button>
                  <div *ngIf="menuNotificacionId===idNotificacionBorrador(n)" class="gd-notif-popover">
                    <button type="button" (click)="editarBorrador(n)">Editar borrador</button>
                    <button type="button" class="danger" (click)="eliminarBorrador(n)">Eliminar borrador</button>
                  </div>
                </div>
              </div>
              <p>{{n.mensaje || 'Sin mensaje'}}</p>
              <div class="gd-notif-entry-meta"><span>✉ Sin enviar</span><span>{{n.id_cliente ? '1 destinatario' : 'Sin destinatarios asignados'}}</span><span>Borrador</span></div>
            </article>
          </div>

          <div class="gd-notif-list" [class.gd-notif-sent-list]="filtroEstado==='enviadas'"
               *ngIf="(filtroEstado==='enviadas' || filtroEstado==='programadas') && notificacionesFiltradas.length">
            <article class="gd-notif-entry gd-notif-simple" *ngFor="let n of notificacionesFiltradas; trackBy: trackNotificacion">
              <div class="gd-notif-entry-head">
                <div class="gd-notif-entry-titles"><h3>{{n.titulo || 'Sin título'}}</h3></div>
                <button *ngIf="filtroEstado==='programadas' && n.esProgramada"
                        type="button" class="gd-notif-cancel" (click)="cancelarProgramada(n)">Cancelar</button>
              </div>
              <p>{{n.mensaje || 'Sin mensaje'}}</p>
              <div class="gd-notif-entry-meta">
                <ng-container *ngIf="filtroEstado==='enviadas'">
                  <span>{{n.destinatarios}} destinatario{{n.destinatarios===1?'':'s'}}</span>
                  <span>{{fechaRelativaNotificacion(n.fecha)}}</span>
                </ng-container>
                <ng-container *ngIf="filtroEstado==='programadas'">
                  <span>{{n.destinatarios}} destinatario{{n.destinatarios===1?'':'s'}}</span>
                  <span>Programado para {{fechaProgramacion(n.fecha_programada)}}</span>
                </ng-container>
              </div>
            </article>
          </div>

          <!-- La referencia Figma contiene datos ficticios. Estas vistas previas son solo visuales;
               no generan notificaciones, no cambian contadores ni simulan registros reales. -->
          <div class="gd-notif-list" *ngIf="filtroEstado==='programadas' && !notificacionesFiltradas.length && programadasConsultadas && !busquedaNotificacion && !tipoFiltro">
            <p class="gd-notif-preview-note">Vista previa del diseño · No hay avisos programados reales</p>
            <article class="gd-notif-entry gd-notif-simple gd-notif-preview" style="border-radius:18px!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
              <div class="gd-notif-entry-head"><div class="gd-notif-entry-titles"><h3>Mantenimiento Programado</h3></div></div>
              <p>El gimnasio estará cerrado de 6:00 AM a 8:00 AM por mantenimiento.</p>
              <div class="gd-notif-entry-meta"><span>Sin destinatarios</span><span>Sin programación activa</span></div>
            </article>
          </div>

          <div class="gd-notif-list gd-notif-sent-list" *ngIf="filtroEstado==='enviadas' && !notificacionesFiltradas.length && notificacionesConsultadas && !busquedaNotificacion && !tipoFiltro">
            <p class="gd-notif-preview-note">Vista previa del diseño · Estos ejemplos no han sido enviados</p>
            <article class="gd-notif-entry gd-notif-simple gd-notif-preview" style="border-radius:18px!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
              <div class="gd-notif-entry-head"><h3>Recordatorio de Clase</h3></div>
              <p>Tu clase comienza en 30 minutos. ¡No olvides tu material de entrenamiento!</p>
              <div class="gd-notif-entry-meta"><span>Sin destinatarios</span><span>Ejemplo sin enviar</span></div>
            </article>
            <article class="gd-notif-entry gd-notif-simple gd-notif-preview" style="border-radius:18px!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
              <div class="gd-notif-entry-head"><h3>Promoción Especial</h3></div>
              <p>Conoce las novedades y promociones disponibles para socios de Mallqui Gym.</p>
              <div class="gd-notif-entry-meta"><span>Sin destinatarios</span><span>Ejemplo sin enviar</span></div>
            </article>
            <article class="gd-notif-entry gd-notif-simple gd-notif-preview" style="border-radius:18px!important;box-shadow:0 3px 9px rgba(22,32,51,.08)!important">
              <div class="gd-notif-entry-head"><h3>Pago de Membresía</h3></div>
              <p>Recuerda verificar la fecha de vencimiento de tu membresía.</p>
              <div class="gd-notif-entry-meta"><span>Sin destinatarios</span><span>Ejemplo sin enviar</span></div>
            </article>
          </div>

          <div class="gd-notif-no-data"
               *ngIf="(filtroEstado==='enviadas' || filtroEstado==='programadas') && !notificacionesFiltradas.length && ((!notificacionesConsultadas && filtroEstado==='enviadas') || (!programadasConsultadas && filtroEstado==='programadas') || !!busquedaNotificacion || !!tipoFiltro)">
            <strong>{{filtroEstado==='programadas' ? 'No hay avisos programados' : 'No hay notificaciones para mostrar'}}</strong>
            <p>Los avisos reales aparecerán aquí cuando existan registros. Puedes crear uno nuevo.</p>
            <button type="button" (click)="filtroEstado==='programadas' ? abrirProgramacion() : abrirNuevaNotificacion()">＋ Nueva Notificación</button>
          </div>
        </section>

        <dialog #notifDialog class="gd-notif-modal" aria-modal="true" aria-labelledby="gd-notif-modal-title" (cancel)="alCancelarNotificacion($event)">
            <header class="gd-notif-modal-header">
              <div><h2 id="gd-notif-modal-title">{{idBorradorEditando!==null ? 'Editar borrador' : 'Crear Notificación'}}</h2><p>Envía un nuevo aviso a los socios del gimnasio</p></div>
              <button type="button" aria-label="Cerrar ventana de notificación" (click)="cerrarModalNotificacion()">×</button>
            </header>
            <form class="gd-notif-modal-form" (ngSubmit)="enviarNotificacion()">
              <label>Título
                <input name="notif_titulo" [(ngModel)]="notificacionForm.titulo" maxlength="150" required autofocus placeholder="Título de la notificación" autocomplete="off">
              </label>
              <label>Mensaje
                <textarea name="notif_mensaje" [(ngModel)]="notificacionForm.mensaje" required minlength="2" maxlength="2000" placeholder="Escribe tu mensaje aquí..."></textarea>
              </label>
              <div class="gd-notif-modal-columns">
                <label>Tipo
                  <select name="notif_tipo" [(ngModel)]="notificacionForm.tipo">
                    <option value="Informacion">General</option>
                    <option value="Clase">Recordatorio de clase</option>
                    <option value="Membresia">Membresía</option>
                    <option value="Pago">Pago / Alerta</option>
                    <option value="Entrenamiento">Entrenamiento</option>
                  </select>
                </label>
                <label>Canal
                  <select name="notif_canal" [ngModel]="'portal'" disabled aria-label="Canal: portal del socio"><option value="portal">Portal del socio</option></select>
                </label>
              </div>
              <label>Audiencia
                <select name="notif_cliente" [(ngModel)]="notificacionForm.id_cliente">
                  <option [ngValue]="null">Todos los usuarios activos</option>
                  <option *ngFor="let c of clientes" [ngValue]="c.id_cliente">{{nombreCliente(c)}} · {{c.dni}}</option>
                </select>
              </label>
              <p class="gd-notif-audience-info">Se enviará a: <strong>{{notificacionForm.id_cliente ? '1 socio' : clientes.length + ' socios activos'}}</strong></p>
              <label class="gd-notif-schedule-toggle"><input type="checkbox" name="notif_programada" [(ngModel)]="programarEnvio"> Programar envío para más adelante</label>
              <label *ngIf="programarEnvio">Fecha y hora del aviso
                <input type="datetime-local" name="notif_fecha" [(ngModel)]="fechaEnvioLocal" [min]="fechaMinima" required>
              </label>
              <p *ngIf="programarEnvio" class="gd-notif-schedule-help">La fecha se guarda en el sistema. El aviso se enviará cuando el servicio esté activo y llegue la hora indicada.</p>
              <div class="gd-notif-modal-actions">
                <button type="submit" class="gd-notif-send" [disabled]="guardando || !notificacionForm.titulo.trim() || notificacionForm.mensaje.trim().length < 2">{{guardando ? 'Guardando...' : programarEnvio ? '◷  Programar aviso' : '➤  Enviar Ahora'}}</button>
                <button type="button" class="gd-notif-draft" [disabled]="guardando || (!notificacionForm.titulo.trim() && !notificacionForm.mensaje.trim())" (click)="guardarBorrador()">Guardar Borrador</button>
              </div>
            </form>
        </dialog>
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

    /* Alertas de vencimiento vinculadas a contratos reales, sin envíos automáticos. */
    .mg-expiry-notices{background:#fff;border:1px solid #e2e5ea;padding:18px 20px;display:flex;flex-direction:column;gap:12px;color:#18202b}
    .mg-expiry-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
    .mg-expiry-head h3{font-size:17px;font-weight:750;margin:0 0 5px}
    .mg-expiry-head p,.mg-expiry-hint{font-size:13px;color:#68707b;margin:0}
    .mg-expiry-refresh,.mg-expiry-send{border:1px solid #cdd2d9!important;background:#f6f7f9!important;color:#19212b!important;border-radius:4px!important;padding:9px 12px!important;min-height:36px!important;cursor:pointer}
    .mg-expiry-send{background:#161b28!important;border-color:#161b28!important;color:white!important;white-space:nowrap}
    .mg-expiry-refresh:disabled{opacity:.5;cursor:default}
    .mg-expiry-list{display:flex;flex-direction:column;gap:9px}
    .mg-expiry-item{display:flex;align-items:center;gap:12px;border:1px solid #e3e6eb;background:#fcfcfd;padding:14px;flex-wrap:wrap}
    .mg-expiry-icon{width:30px;height:30px;flex:none;display:flex;align-items:center;justify-content:center;background:#fff1d7;color:#725119;font-weight:800;border-radius:4px}
    .mg-expiry-copy{flex:1;min-width:190px;display:flex;flex-direction:column;gap:4px}
    .mg-expiry-copy strong{font-size:14px;font-weight:760}.mg-expiry-copy p{margin:0;font-size:13px}.mg-expiry-copy small{font-size:12px;color:#6b7280}
    .mg-expiry-info{font-size:13px;margin:0;color:#596474}.mg-expiry-error{font-size:13px;color:#a4362d;margin:0}
    @media(max-width:540px){.mg-expiry-notices{padding:14px 12px}.mg-expiry-send{width:100%}}
    /* Notificaciones GymDash - fidelidad con diseño Figma, sin datos simulados */
    .gd-notifications {display:flex!important;flex-direction:column!important;gap:24px!important;font-family:Inter,"Segoe UI",Arial,sans-serif!important;color:#151923!important;min-width:0!important}
    .gd-notif-top-actions {display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;flex-wrap:wrap!important}
    .gd-notif-top-actions button {display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:10px!important;padding:10px 16px!important;min-height:39px!important;border-radius:8px!important;font-weight:650!important;font-size:14px!important;cursor:pointer!important;box-shadow:none!important}
    .gd-notif-top-actions svg {width:18px!important;height:18px!important}
    .gd-notif-filter-button {background:#fff!important;border:1px solid #e2e5ea!important;color:#191d27!important}
    .gd-notif-new-button {background:#0c0d20!important;border:1px solid #0c0d20!important;color:#fff!important}
    .gd-notif-new-button span {font-size:22px!important;line-height:1!important;font-weight:400!important}
    .gd-notif-filters {display:grid!important;grid-template-columns:minmax(200px,1fr) minmax(160px,250px) auto!important;align-items:end!important;gap:14px!important;padding:18px!important;background:#fff!important;border:1px solid #e8ebf0!important;border-radius:9px!important}
    .gd-notif-filters label,.gd-notif-modal-form label {display:flex!important;flex-direction:column!important;gap:7px!important;color:#191919!important;font-size:14px!important;font-weight:550!important}
    .gd-notif-filters input,.gd-notif-filters select {width:100%!important;height:40px!important;background:#f6f6f8!important;border:1px solid #e2e4e9!important;border-radius:6px!important;padding:0 12px!important;color:#151923!important;font:inherit!important}
    .gd-notif-reset-button {height:40px!important;padding:0 13px!important;border:1px solid #dddfe5!important;border-radius:6px!important;background:#fff!important;color:#252832!important;cursor:pointer!important}
    .gd-notif-stat-grid {display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:24px!important}
    .gd-notif-stat {display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:8px!important;min-height:170px!important;padding:20px 12px!important;background:#fff!important;border:1px solid #f0f1f4!important;border-radius:13px!important;box-shadow:0 3px 9px rgba(30,39,57,.08)!important;text-align:center!important}
    .gd-notif-stat-icon {display:grid!important;place-items:center!important;width:51px!important;height:51px!important;border-radius:12px!important;margin:0 0 8px!important}
    .gd-notif-stat-icon svg {height:25px!important;width:25px!important}
    .gd-notif-stat-icon.blue {background:#e4efff!important;color:#126dd8!important}
    .gd-notif-stat-icon.mint {background:#dcfaeb!important;color:#19a766!important}
    .gd-notif-stat-icon.yellow {background:#fff9ce!important;color:#c39400!important}
    .gd-notif-stat-icon.purple {background:#f0e5ff!important;color:#933ed6!important}
    .gd-notif-stat strong {font-size:25px!important;line-height:1.15!important;font-weight:700!important;color:#161821!important;font-family:Inter,"Segoe UI",Arial,sans-serif!important}
    .gd-notif-stat>span {font-size:14px!important;line-height:1.35!important;font-weight:400!important;color:#5f646b!important}
    .gd-notif-tabs {display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:0!important;align-items:center!important;min-height:40px!important;padding:3px!important;background:#ececf0!important;border-radius:12px!important}
    .gd-notif-tabs button {display:block!important;width:100%!important;min-width:0!important;min-height:35px!important;border:0!important;border-radius:18px!important;background:transparent!important;box-shadow:none!important;color:#191c24!important;font:600 14px Inter,"Segoe UI",Arial,sans-serif!important;cursor:pointer!important}
    .gd-notif-tabs button.active {background:#fff!important;color:#12141b!important;box-shadow:0 1px 4px rgba(16,20,32,.07)!important}
    .gd-notif-list {display:flex!important;flex-direction:column!important;gap:16px!important}
    .gd-notif-entry {position:relative!important;min-width:0!important;display:flex!important;flex-direction:column!important;gap:14px!important;padding:26px 25px!important;background:#fff!important;border:1px solid #f0f1f4!important;border-radius:15px!important;box-shadow:0 3px 8px rgba(30,39,57,.08)!important}
    .gd-notif-entry-head {display:flex!important;align-items:flex-start!important;justify-content:space-between!important;gap:14px!important}
    .gd-notif-entry-titles {display:flex!important;align-items:center!important;flex-wrap:wrap!important;gap:9px!important;min-width:0!important}
    .gd-notif-entry h3 {margin:0 2px 0 0!important;font:600 16px/1.3 Inter,"Segoe UI",Arial,sans-serif!important;color:#151923!important}
    .gd-notif-chip,.gd-notif-status {display:inline-flex!important;align-items:center!important;min-height:24px!important;padding:3px 10px!important;border:0!important;border-radius:6px!important;background:#e8eeff!important;color:#254e9c!important;font-size:12px!important;font-weight:550!important;line-height:1.3!important}
    .gd-notif-chip.reminder {background:#fff7cd!important;color:#8a7112!important}
    .gd-notif-chip.alert {background:#fce6e8!important;color:#9a263c!important}
    .gd-notif-chip.promo {background:#ddf9ec!important;color:#196a49!important}
    .gd-notif-status {background:#e3faed!important;color:#27724c!important}
    .gd-notif-status.draft {background:#f0f1f3!important;color:#555b66!important}
    .gd-notif-status.scheduled {background:#e7efff!important;color:#1a498f!important}
    .gd-notif-entry>p {margin:0!important;font-size:14px!important;line-height:1.65!important;color:#656970!important;overflow-wrap:anywhere!important}
    .gd-notif-entry-meta {display:flex!important;align-items:center!important;gap:18px!important;flex-wrap:wrap!important;color:#81858b!important;font-size:12px!important;font-weight:450!important}
    .gd-notif-menu-wrap {position:relative!important;flex:none!important}
    .gd-notif-more {width:32px!important;height:30px!important;padding:0!important;background:transparent!important;border:0!important;border-radius:6px!important;box-shadow:none!important;font-size:23px!important;line-height:1!important;color:#11131b!important;cursor:pointer!important}
    .gd-notif-popover {position:absolute!important;right:0!important;top:31px!important;z-index:20!important;display:grid!important;min-width:175px!important;gap:4px!important;padding:7px!important;background:#fff!important;border:1px solid #e5e6eb!important;border-radius:8px!important;box-shadow:0 8px 23px rgba(0,0,0,.13)!important}
    .gd-notif-popover button {text-align:left!important;min-height:34px!important;padding:6px 10px!important;border:0!important;border-radius:4px!important;background:transparent!important;font:500 13px Inter,"Segoe UI",sans-serif!important;color:#272b33!important;cursor:pointer!important}
    .gd-notif-popover button:hover {background:#f2f2f5!important}
    .gd-notif-popover button.danger {color:#a42d39!important}
    .gd-notif-no-data {display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:12px!important;min-height:180px!important;padding:28px!important;background:#fff!important;border:1px solid #e8ebf0!important;border-radius:12px!important;text-align:center!important}
    .gd-notif-no-data strong {font-size:17px!important;color:#202330!important}
    .gd-notif-no-data p {margin:0!important;max-width:470px!important;color:#797d85!important;line-height:1.5!important;font-size:13px!important}
    .gd-notif-no-data button {padding:10px 15px!important;border:0!important;border-radius:6px!important;background:#0c0d20!important;color:#fff!important;font-weight:600!important;cursor:pointer!important}
    .gd-notif-template-btn {align-self:flex-start!important;padding:10px 14px!important;background:#0c0d20!important;border:1px solid #0c0d20!important;border-radius:7px!important;color:#fff!important;font:600 13px Inter,"Segoe UI",sans-serif!important;cursor:pointer!important}
    .gd-notif-example>p strong {font-weight:650!important;color:#5b6068!important}
    .gd-notif-data-note {margin:-12px 0 0!important;color:#9599a2!important;font:400 11px/1.4 Inter,"Segoe UI",Arial,sans-serif!important}

    /* Vista de tarjetas compactas: Figma / Enviadas, Programadas y Borradores */
    .gd-notifications{margin-right:-14px!important}
    .gd-notif-stat{min-height:166px!important}
    .gd-notif-stat-grid{gap:24px!important}
    .gd-notif-tabs button.active{border-radius:999px!important}
    .gd-notif-entry.gd-notif-simple{min-height:140px!important;gap:14px!important;padding:27px 25px 24px!important}
    .gd-notif-entry.gd-notif-simple .gd-notif-entry-titles{gap:0!important}
    .gd-notif-entry.gd-notif-simple .gd-notif-entry-meta{gap:18px!important}
    .gd-notif-entry.gd-notif-simple .gd-notif-entry-head{align-items:center!important}
    .gd-notif-entry.gd-notif-simple>p{font-size:14px!important;line-height:1.5!important}
    .gd-notif-sent-list{gap:0!important}
    .gd-notif-sent-list .gd-notif-entry{border-radius:13px!important}
    .gd-notif-sent-list .gd-notif-entry+.gd-notif-entry{margin-top:0!important}
    .gd-notif-sent-list .gd-notif-preview-note{margin-bottom:13px!important}
    .gd-notif-preview-note{margin:0 0 -5px!important;color:#727783!important;font:450 12px Inter,"Segoe UI",Arial,sans-serif!important}
    .gd-notif-draft-send{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:8px!important;flex:none!important;min-width:92px!important;height:35px!important;padding:6px 11px!important;background:#0c0d20!important;border:0!important;border-radius:8px!important;color:#fff!important;font:600 13px Inter,"Segoe UI",Arial,sans-serif!important;cursor:pointer!important}
    .gd-notif-draft-send svg{width:18px!important;height:18px!important;flex:none!important}
    .gd-notif-cancel{padding:7px 12px!important;min-height:32px!important;border:1px solid #ebebf0!important;border-radius:7px!important;background:#fff!important;color:#444b57!important;font:500 12px Inter,"Segoe UI",sans-serif!important;cursor:pointer!important}
    .gd-notif-meta-icon{display:inline-flex!important;gap:6px!important;align-items:center!important}
    .gd-notif-meta-icon svg{width:15px!important;height:15px!important}
    @media(max-width:700px){.gd-notifications{margin-right:0!important}.gd-notif-entry.gd-notif-simple{padding:20px 16px!important;min-height:130px!important}.gd-notif-draft-send{height:36px!important}}

    .gd-notif-all-feed {display:flex!important;flex-direction:column!important;gap:16px!important;min-height:160px!important}
    .gd-notif-all-feed>.gd-notif-entry {display:flex!important;visibility:visible!important;opacity:1!important;min-height:139px!important;border-radius:17px!important}
    .gd-notif-all-feed .gd-notif-entry-head {display:flex!important;align-items:center!important}
    .gd-notif-example-heading {margin:0!important;font:450 12px/1.45 Inter,"Segoe UI",Arial,sans-serif!important;color:#7a7e8a!important}
    .gd-notif-all-feed>.gd-notif-figma-card {padding:25px!important}
    .gd-notifications .gd-notif-tabs button.active {border-radius:20px!important}
    .gd-notif-drafts-direct{width:100%!important;min-width:0!important;display:flex!important;flex-direction:column!important;gap:16px!important;align-self:stretch!important;min-height:145px!important}
    .gd-notif-drafts-direct .gd-notif-draft-card{display:flex!important;visibility:visible!important;opacity:1!important;position:relative!important;min-width:0!important;width:100%!important;min-height:143px!important;padding:25px 25px 23px!important;border:1px solid #f0f0f4!important;border-radius:17px!important;background:#fff!important;box-shadow:0 3px 8px rgba(20,28,42,.075)!important}
    .gd-notif-drafts-direct .gd-notif-draft-card .gd-notif-entry-head{align-items:center!important}
    .gd-notif-drafts-direct .gd-notif-draft-card h3{font-size:16px!important;font-weight:600!important}
    .gd-notif-drafts-direct .gd-notif-draft-card p{font-size:14px!important;line-height:1.55!important;color:#606671!important}
    .gd-notif-drafts-direct .gd-notif-draft-card .gd-notif-entry-meta{color:#80858d!important;font-size:12px!important}
    .gd-notif-drafts-direct .gd-notif-draft-send{min-width:94px!important;height:37px!important;background:#0d0c1e!important;color:#fff!important;border-radius:9px!important}
    @media(max-width:700px){.gd-notif-drafts-direct .gd-notif-draft-card{padding:18px 15px!important}}
    /* Bordes Figma forzados sólo para el componente real de Notificaciones. */
    #gymdash-notificaciones-figma .gd-notif-top-actions button,
    #gymdash-notificaciones-figma .gd-notif-draft-send,
    #gymdash-notificaciones-figma .gd-notif-cancel {border-radius:11px!important}
    #gymdash-notificaciones-figma .gd-notif-stat-grid > .gd-notif-stat {border-radius:18px!important}
    #gymdash-notificaciones-figma .gd-notif-tabs {border-radius:22px!important}
    #gymdash-notificaciones-figma .gd-notif-tabs > button,
    #gymdash-notificaciones-figma .gd-notif-tabs > button.active {border-radius:19px!important}
    #gymdash-notificaciones-figma .gd-notif-all-feed .gd-notif-entry,
    #gymdash-notificaciones-figma .gd-notif-drafts-direct .gd-notif-draft-card,
    #gymdash-notificaciones-figma .gd-notif-list .gd-notif-entry {border-radius:18px!important}
    #gymdash-notificaciones-figma .gd-notif-stat-icon {border-radius:13px!important}
    /* 11-DIC-2026: Figma GymDash - esquinas SUAVES, no tarjetas cuadradas.
       Limitado al módulo Notificaciones; sin modificar Dashboard general ni Entrenador. */
    .gd-notifications .gd-notif-stat-grid .gd-notif-stat {
      border-radius:17px!important;
      overflow:hidden!important;
      border:1px solid #f2f3f6!important;
      box-shadow:0 3px 7px rgba(17,24,39,.08),0 1px 2px rgba(17,24,39,.035)!important;
      background:#fff!important;
    }
    .gd-notifications .gd-notif-stat-icon {
      border-radius:13px!important;
    }
    .gd-notifications .gd-notif-list > .gd-notif-entry,
    .gd-notifications .gd-notif-list > .gd-notif-entry.gd-notif-simple,
    .gd-notifications .gd-notif-list > .gd-notif-entry.gd-notif-preview,
    .gd-notifications .gd-notif-sent-list .gd-notif-entry {
      border-radius:18px!important;
      border:1px solid #f4f4f6!important;
      box-shadow:0 3px 7px rgba(14,20,30,.075),0 1px 2px rgba(14,20,30,.035)!important;
      overflow:visible!important;
      background:#fff!important;
    }
    .gd-notifications .gd-notif-top-actions .gd-notif-new-button {
      border-radius:9px!important;
      padding:10px 17px!important;
    }
    .gd-notifications .gd-notif-top-actions .gd-notif-filter-button {
      border-radius:9px!important;
      border:1px solid #eef0f4!important;
      box-shadow:0 1px 3px rgba(14,20,30,.03)!important;
    }
    .gd-notifications .gd-notif-tabs {
      border-radius:24px!important;
      padding:3px!important;
      background:#ededf1!important;
      overflow:hidden!important;
    }
    .gd-notifications .gd-notif-tabs button {
      border-radius:999px!important;
      min-height:33px!important;
    }
    .gd-notifications .gd-notif-tabs button.active {
      border-radius:999px!important;
      background:#fff!important;
      box-shadow:0 1px 4px rgba(10,15,28,.06)!important;
    }
    .gd-notifications .gd-notif-no-data {
      border-radius:18px!important;
      box-shadow:0 3px 7px rgba(14,20,30,.055)!important;
    }
    .gd-notifications .gd-notif-draft-send,
    .gd-notifications .gd-notif-cancel,
    .gd-notifications .gd-notif-no-data button {
      border-radius:9px!important;
    }
    .gd-notifications .gd-notif-chip,
    .gd-notifications .gd-notif-status {
      border-radius:7px!important;
    }
    .gd-notifications .gd-notif-filters {
      border-radius:13px!important;
    }
    dialog.gd-notif-modal[open] {
      border-radius:13px!important;
    }
    dialog.gd-notif-modal[open] .gd-notif-modal-form :is(input,textarea,select) {
      border-radius:9px!important;
    }
    dialog.gd-notif-modal[open] .gd-notif-modal-actions button {
      border-radius:9px!important;
    }
    /* El dialogo nativo entra en el top layer del navegador: no queda recortado por el scroll, transform ni el sidebar del dashboard. */
    dialog.gd-notif-modal:not([open]) {display:none!important}
    dialog.gd-notif-modal[open] {display:block!important;position:fixed!important;inset:0!important;margin:auto!important;width:min(550px,calc(100vw - 32px))!important;max-width:calc(100vw - 32px)!important;max-height:calc(100dvh - 40px)!important;overflow-y:auto!important;padding:24px 27px 26px!important;border:0!important;border-radius:11px!important;background:#fff!important;color:#10121c!important;box-shadow:0 15px 65px rgba(0,0,0,.18)!important;font-family:Inter,"Segoe UI",Arial,sans-serif!important;box-sizing:border-box!important;z-index:999999!important}
    dialog.gd-notif-modal::backdrop {background:rgba(0,0,0,.52)!important}
    .gd-notif-modal-header {display:flex!important;justify-content:space-between!important;align-items:flex-start!important;gap:18px!important;margin-bottom:23px!important}
    .gd-notif-modal-header h2 {margin:0 0 8px!important;color:#11131b!important;font:650 20px/1.25 Inter,"Segoe UI",Arial,sans-serif!important}
    .gd-notif-modal-header p {margin:0!important;color:#898c93!important;font-size:14px!important;line-height:1.4!important}
    .gd-notif-modal-header button {display:grid!important;place-items:center!important;flex:none!important;width:27px!important;height:27px!important;padding:0!important;border:0!important;background:transparent!important;color:#484b52!important;font-size:25px!important;font-weight:350!important;cursor:pointer!important}
    .gd-notif-modal-form {display:flex!important;flex-direction:column!important;gap:16px!important}
    .gd-notif-modal-form input,.gd-notif-modal-form textarea,.gd-notif-modal-form select {width:100%!important;min-height:42px!important;margin:0!important;padding:10px 13px!important;background:#f4f4f6!important;border:1px solid transparent!important;border-radius:7px!important;color:#191b24!important;font:400 14px/1.4 Inter,"Segoe UI",Arial,sans-serif!important;box-shadow:none!important;outline-offset:1px!important}
    .gd-notif-modal-form input:focus,.gd-notif-modal-form textarea:focus,.gd-notif-modal-form select:focus {outline:2px solid #9ca1ae!important;border-color:#9ca1ae!important}
    .gd-notif-modal-form textarea {min-height:72px!important;resize:vertical!important}
    .gd-notif-modal-form select {cursor:pointer!important}
    .gd-notif-modal-form select:disabled {opacity:.75!important;cursor:not-allowed!important}
    .gd-notif-modal-columns {display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:16px!important}
    .gd-notif-audience-info {margin:0!important;color:#696d76!important;font-size:13px!important;line-height:1.5!important}
    .gd-notif-audience-info strong {font-weight:700!important;color:#343841!important}
    .gd-notif-modal-actions {display:grid!important;grid-template-columns:1fr 1fr!important;gap:10px!important;margin-top:17px!important}
    .gd-notif-modal-actions button {display:flex!important;align-items:center!important;justify-content:center!important;min-height:42px!important;padding:9px 12px!important;border-radius:7px!important;box-shadow:none!important;font:600 14px Inter,"Segoe UI",Arial,sans-serif!important;cursor:pointer!important}
    .gd-notif-send {background:#0c0d20!important;border:1px solid #0c0d20!important;color:#fff!important}
    .gd-notif-draft {background:#fff!important;border:1px solid #e5e5e9!important;color:#20222b!important}
    .gd-notif-modal-actions button:disabled {opacity:.5!important;cursor:not-allowed!important}
    .gd-notif-schedule-toggle {display:flex!important;flex-direction:row!important;align-items:center!important;gap:10px!important;font-size:13px!important;font-weight:550!important;color:#292d39!important;cursor:pointer!important}
    .gd-notif-schedule-toggle input[type=checkbox] {width:16px!important;height:16px!important;min-height:16px!important;accent-color:#101126!important;flex:none!important}
    .gd-notif-schedule-help {margin:-10px 0 0!important;font-size:12px!important;line-height:1.35!important;color:#7a7e88!important}
    dialog.gd-notif-modal[open] .gd-notif-modal-form :is(input,textarea,select) {background:#f4f4f6!important;border:1px solid transparent!important;color:#191b24!important;box-shadow:none!important}
    dialog.gd-notif-modal[open] .gd-notif-modal-form :is(input,textarea,select):focus {border-color:#9ca1ae!important;outline:2px solid #a7abb3!important}
    dialog.gd-notif-modal[open] button.gd-notif-send:disabled {background:#0c0d20!important;color:#fff!important;opacity:1!important;border-color:#0c0d20!important}
    /* MODAL_NOTIFICACIONES_CENTRADO_2026
       Cabecera estable, formulario desplazable y acciones accesibles. */
    dialog.gd-notif-modal[open] {
      display:flex!important;
      flex-direction:column!important;
      width:min(550px,calc(100vw - 32px))!important;
      max-height:calc(100dvh - 36px)!important;
      margin:auto!important;
      padding:0!important;
      overflow:hidden!important;
      box-sizing:border-box!important;
      border-radius:11px!important;
    }
    dialog.gd-notif-modal[open] .gd-notif-modal-header {
      flex:0 0 auto!important;
      margin:0!important;
      padding:21px 26px 16px!important;
      border-bottom:1px solid #e9ebef!important;
      background:#fff!important;
    }
    dialog.gd-notif-modal[open] .gd-notif-modal-form {
      flex:1 1 auto!important;
      min-height:0!important;
      overflow-y:auto!important;
      overscroll-behavior:contain!important;
      padding:19px 26px 20px!important;
      background:#fff!important;
    }
    dialog.gd-notif-modal[open] .gd-notif-modal-actions {
      position:sticky!important;
      bottom:-20px!important;
      z-index:1!important;
      padding:14px 0 4px!important;
      background:#fff!important;
      border-top:1px solid #e9ebef!important;
    }
    @media(max-width:700px) {
      dialog.gd-notif-modal[open] {max-height:calc(100dvh - 20px)!important;}
      dialog.gd-notif-modal[open] .gd-notif-modal-header {padding:17px 17px 13px!important;}
      dialog.gd-notif-modal[open] .gd-notif-modal-form {padding:16px 17px 17px!important;}
    }
    @media(max-width:1050px){.gd-notif-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:14px!important}}
    @media(max-width:700px){.gd-notifications{gap:16px!important}.gd-notif-stat{min-height:140px!important;padding:16px 8px!important}.gd-notif-top-actions button{font-size:12px!important;padding:9px 11px!important}.gd-notif-filters{grid-template-columns:1fr!important}.gd-notif-entry{padding:18px 16px!important}.gd-notif-entry-meta{gap:8px 14px!important}.gd-notif-tabs button{font-size:12px!important}.gd-notif-modal{padding:20px 17px!important}.gd-notif-stat-grid{gap:11px!important}.gd-notif-stat strong{font-size:23px!important}}
    @media(max-width:420px){.gd-notif-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}.gd-notif-modal-columns{grid-template-columns:1fr!important}.gd-notif-modal-actions{grid-template-columns:1fr!important}dialog.gd-notif-modal[open]{max-height:calc(100dvh - 20px)!important}.gd-notif-entry-titles{gap:5px!important}}

  `]
})
export class AdminComunicacionComponent implements OnInit, OnChanges, OnDestroy {
  @ViewChild('notifDialog') private notifDialog?: ElementRef<HTMLDialogElement>;
  @Input() modo: 'comunicacion' | 'soporte' = 'comunicacion';
  @Output() atenderRutina = new EventEmitter<any>();
  @Output() atenderPedido = new EventEmitter<any>();

  clientes: any[] = [];
  notificaciones: any[] = [];
  notificacionesConsultadas = false;
  vencimientosMembresias: Array<{id_cliente:number;nombre:string;plan:string;fecha_fin:string;dias_restantes:number}> = [];
  vencimientosConsultados = false;
  vencimientosCargando = false;
  vencimientosError = '';
  filtrosAbiertos = false;
  busquedaNotificacion = '';
  tipoFiltro = '';
  filtroEstado: 'todas' | 'enviadas' | 'programadas' | 'borradores' = 'todas';
  modalNotificacionAbierto = false;
  menuNotificacionId: string | null = null;
  borradores: any[] = [];
  programadas: any[] = [];
  programadasConsultadas = false;
  programarEnvio = false;
  fechaEnvioLocal = '';
  fechaMinima = '';
  idBorradorEditando: number | null = null;
  private readonly borradoresStorageKey = 'mallqui-gym-admin-notif-drafts-v1';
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
    this.cargarBorradores();
    this.cargarBase();
    this.autoRefreshId = setInterval(() => {
      if (this.guardando) return;
      if (this.modo === 'soporte') this.cargarSoporte();
      if (this.modo === 'comunicacion') { this.cargarNotificaciones(); this.cargarProgramadas(); this.cargarVencimientos(); }
    }, 15000);
  }

  ngOnDestroy(): void {
    if (this.autoRefreshId) clearInterval(this.autoRefreshId);
    if (this.notifDialog?.nativeElement.open) this.notifDialog.nativeElement.close();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['modo'] && !changes['modo'].firstChange) this.cargarBase();
  }

  cargarBase(): void {
    this.api.clientes().subscribe({
      next: r => this.clientes = (r || []).filter((c: any) => c.estado === 'Activo'),
      error: e => this.error = this.mensajeError(e)
    });

    if (this.modo === 'comunicacion') { this.cargarNotificaciones(); this.cargarProgramadas(); this.cargarVencimientos(); }
    if (this.modo === 'soporte') this.cargarSoporte();
  }

  /** Consulta contratos activos y muestra avisos únicamente cuando la fecha de fin se acerca. */
  cargarVencimientos(): void {
    if (this.vencimientosCargando) return;
    this.vencimientosCargando = true;
    this.vencimientosError = '';
    this.api.clienteMembresias().subscribe({
      next: (contratos: any[]) => {
        this.vencimientosCargando = false;
        this.vencimientosConsultados = true;
        if (!Array.isArray(contratos)) {
          this.vencimientosMembresias = [];
          this.vencimientosError = 'No se recibió una lista válida de membresías.';
          return;
        }
        const hoy = new Date();
        const fechaHoyUtc = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
        const porSocio = new Map<number, {id_cliente:number;nombre:string;plan:string;fecha_fin:string;dias_restantes:number}>();
        for (const contrato of contratos) {
          if (!['activo', 'activa', 'vigente'].includes(String(contrato?.estado || '').trim().toLowerCase())) continue;
          const fecha = String(contrato?.fecha_fin || '').slice(0,10);
          const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
          if (!partes) continue;
          const yyyy = Number(partes[1]), mm = Number(partes[2]), dd = Number(partes[3]);
          const milisegundos = Date.UTC(yyyy,mm-1,dd);
          const comprobacion = new Date(milisegundos);
          if (comprobacion.getUTCFullYear()!==yyyy || comprobacion.getUTCMonth()!==mm-1 || comprobacion.getUTCDate()!==dd) continue;
          const dias = Math.round((milisegundos - fechaHoyUtc)/86400000);
          if (dias<0) continue;
          const id = Number(contrato.id_cliente ?? contrato.cliente?.id_cliente ?? 0);
          if (!Number.isInteger(id) || id<=0) continue;
          const socio = contrato.cliente || this.clientes.find(c => Number(c.id_cliente)===id);
          const nombre = socio ? this.nombreCliente(socio) : 'Socio #'+id;
          const nuevo = {
            id_cliente:id,
            nombre,
            plan:String(contrato.membresia?.nombre || contrato.plan?.nombre || 'Membresía'),
            fecha_fin:fecha,
            dias_restantes:dias
          };
          const existente = porSocio.get(id);
          // Con varios contratos vigentes, elegir el que vence más tarde; no generar avisos duplicados.
          if (!existente || nuevo.fecha_fin>existente.fecha_fin) porSocio.set(id,nuevo);
        }
        this.vencimientosMembresias = Array.from(porSocio.values())
          .filter(v => v.dias_restantes <= 7)
          .sort((a,b)=>a.dias_restantes-b.dias_restantes || a.nombre.localeCompare(b.nombre,'es'));
      },
      error: () => {
        this.vencimientosCargando = false;
        this.vencimientosConsultados = true;
        this.vencimientosMembresias = [];
        this.vencimientosError = 'No se pudieron consultar las fechas de vencimiento en MySQL. Intenta actualizar.';
      }
    });
  }

  fechaVencimientoLegible(fecha:string): string {
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
    if (!partes) return fecha;
    return new Date(Number(partes[1]),Number(partes[2])-1,Number(partes[3]))
      .toLocaleDateString('es-PE',{day:'2-digit',month:'long',year:'numeric'});
  }

  prepararAvisoVencimiento(v:{id_cliente:number;nombre:string;fecha_fin:string;dias_restantes:number}): void {
    this.abrirNuevaNotificacion();
    this.notificacionForm = {
      id_cliente:v.id_cliente,
      tipo:'Membresia',
      titulo:v.dias_restantes===0 ? 'Tu membresía vence hoy' : 'Tu membresía está por vencer',
      mensaje:'Hola '+v.nombre+'. Te recordamos que tu membresía en Mallqui Gym '
        +(v.dias_restantes===0 ? 'vence hoy' : 'vence el '+this.fechaVencimientoLegible(v.fecha_fin))
        +'. Puedes acercarte al gimnasio para consultar tu renovación.'
    };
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
    if (this.programarEnvio) { this.crearProgramada(); return; }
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
        this.borrarBorradorEnviado();
        this.cerrarModalNotificacion();
        this.filtroEstado = 'todas';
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
    const ids = Array.isArray(n?.idsNotificaciones) && n.idsNotificaciones.length
      ? n.idsNotificaciones.map((id: any) => Number(id)).filter((id: number) => id > 0)
      : [Number(n?.id_notificacion)].filter(id => id > 0);
    if (!ids.length) return;
    const aviso = ids.length > 1
      ? '¿Eliminar los ' + ids.length + ' avisos enviados a los socios de este grupo? Dejarán de aparecer en sus cuentas.'
      : '¿Eliminar esta notificación del historial? También dejará de mostrarse al socio.';
    if (!confirm(aviso)) return;
    forkJoin(ids.map((id: number) => this.api.eliminarNotificacionCliente(id))).subscribe({
      next: () => {
        this.menuNotificacionId = null;
        this.mostrarToast(ids.length === 1 ? 'Notificación eliminada.' : 'Notificaciones del grupo eliminadas.');
        this.cargarNotificaciones();
      },
      error: e => {
        this.menuNotificacionId = null;
        this.error = 'No se pudieron completar todas las eliminaciones. ' + this.mensajeError(e);
        this.cargarNotificaciones();
      }
    });
  }

  get programadasPendientes(): number {
    return this.programadas.filter(p => p && p.estado === 'Pendiente').length;
  }

  cargarProgramadas(): void {
    this.api.notificacionesProgramadas().subscribe({
      next: data => {
        this.programadas = Array.isArray(data) ? data : [];
        this.programadasConsultadas = true;
      },
      error: e => this.error = this.mensajeError(e)
    });
  }

  abrirProgramacion(): void {
    this.abrirNuevaNotificacion();
    this.programarEnvio = true;
  }

  usarPlantillaMantenimiento(): void {
    this.abrirProgramacion();
    this.notificacionForm.titulo = 'Mantenimiento Programado';
    this.notificacionForm.mensaje = 'El gimnasio estará cerrado por mantenimiento en el horario que se indique.';
    this.notificacionForm.tipo = 'Informacion';
  }

  crearProgramada(): void {
    if (this.guardando) return;
    const titulo = String(this.notificacionForm.titulo || '').trim();
    const mensaje = String(this.notificacionForm.mensaje || '').trim();
    if (!titulo || mensaje.length < 2) {
      this.error = 'Completa el título y el mensaje antes de programarlo.';
      return;
    }
    const fecha = new Date(this.fechaEnvioLocal);
    if (!this.fechaEnvioLocal || Number.isNaN(fecha.getTime()) || fecha.getTime() <= Date.now()) {
      this.error = 'Elige una fecha y hora futuras para programar el envío.';
      return;
    }
    this.guardando = true;
    this.error = '';
    this.api.crearNotificacionProgramada({
      id_cliente: this.notificacionForm.id_cliente,
      titulo, mensaje, tipo: this.notificacionForm.tipo,
      fecha_programada: fecha.toISOString()
    }).subscribe({
      next: r => {
        this.guardando = false;
        this.borrarBorradorEnviado();
        this.cerrarModalNotificacion();
        this.filtroEstado = 'programadas';
        this.cargarProgramadas();
        this.mostrarToast(r?.mensaje || 'Notificación programada.');
      },
      error: e => {
        this.guardando = false;
        this.error = this.mensajeError(e);
      }
    });
  }

  cancelarProgramada(n: any): void {
    if (!n?.id_programacion || !confirm('¿Cancelar el envío programado de este aviso?')) return;
    this.api.cancelarNotificacionProgramada(Number(n.id_programacion)).subscribe({
      next: r => {
        this.mostrarToast(r?.mensaje || 'Programación cancelada.');
        this.menuNotificacionId = null;
        this.cargarProgramadas();
      },
      error: e => this.error = this.mensajeError(e)
    });
  }

  get enviadasEsteMes(): number {
    const ahora = new Date();
    return this.notificaciones.filter(n => {
      const fecha = new Date(n.fecha);
      return !Number.isNaN(fecha.getTime()) && fecha.getMonth() === ahora.getMonth() &&
        fecha.getFullYear() === ahora.getFullYear();
    }).length;
  }

  get tasaDeLectura(): string {
    if (!this.notificacionesConsultadas || !this.notificaciones.length) return '—';
    const leidas = this.notificaciones.filter(n => Boolean(n.leida)).length;
    return (100 * leidas / this.notificaciones.length).toFixed(1) + '%';
  }

  /** Agrupa cada difusión por título, mensaje, tipo y minuto de envío:
   * el backend crea un registro por socio y la interfaz muestra un aviso por envío. */
  get notificacionesAgrupadas(): any[] {
    const mapa = new Map<string, any>();
    for (const n of this.notificaciones) {
      if (!n || typeof n !== 'object') continue;
      const fechaMinuto = String(n.fecha || n.created_at || '').slice(0, 16);
      const clave = [n.titulo, n.mensaje, n.tipo, fechaMinuto].map(v => String(v || '')).join('::');
      const actual = mapa.get(clave);
      if (actual) {
        actual.destinatarios++;
        actual.idsNotificaciones.push(n.id_notificacion);
        actual.esGrupo = true;
      } else {
        const copia = {...n, destinatarios: 1, idsNotificaciones: [n.id_notificacion], esGrupo: false};
        mapa.set(clave, copia);
      }
    }
    return Array.from(mapa.values());
  }

  cambiarPestanaNotificaciones(estado: 'todas' | 'enviadas' | 'programadas' | 'borradores'): void {
    this.filtroEstado = estado;
    this.menuNotificacionId = null;
    // No conservar filtros invisibles que oculten un borrador aunque el indicador muestre 1.
    this.busquedaNotificacion = '';
    this.tipoFiltro = '';
    this.filtrosAbiertos = false;
    if (estado === 'borradores') this.cargarBorradores();
  }

  get notificacionesFiltradas(): any[] {
    let datos: any[] = this.filtroEstado === 'programadas'
      ? this.programadas.filter(p => p && p.estado === 'Pendiente').map(p => ({...p, esProgramada: true}))
      : this.filtroEstado === 'borradores'
        ? this.borradores.map(b => ({ ...b, esBorrador: true }))
        : this.filtroEstado === 'todas'
          ? [...this.programadas.filter(p => p && p.estado === 'Pendiente').map(p => ({ ...p, esProgramada: true })), ...this.borradores.map(b => ({ ...b, esBorrador: true })), ...this.notificacionesAgrupadas]
          : this.notificacionesAgrupadas;
    if (this.tipoFiltro) datos = datos.filter(n => n.tipo === this.tipoFiltro);
    const texto = this.busquedaNotificacion.trim().toLocaleLowerCase('es-PE');
    if (texto) datos = datos.filter(n => [n.titulo, n.mensaje, n.tipo, this.nombreCliente(n.cliente)]
      .some(v => String(v || '').toLocaleLowerCase('es-PE').includes(texto)));
    return datos;
  }

  etiquetaTipo(tipo: string): string {
    const etiquetas: Record<string,string> = {
      Informacion: 'general', Membresia: 'membresía', Clase: 'recordatorio',
      Pago: 'alerta', Entrenamiento: 'entrenamiento', Soporte: 'soporte'
    };
    return etiquetas[tipo] || (tipo || 'general').toLowerCase();
  }

  idNotificacion(n: any): string {
    return (n.esProgramada ? 'scheduled-' : n.esBorrador ? 'draft-' : 'sent-') + String(n.esProgramada ? n.id_programacion : n.esBorrador ? n.id_borrador : n.id_notificacion);
  }

  trackNotificacion(_index: number, n: any): string {
    return this.idNotificacion(n);
  }

  idNotificacionBorrador(n: any): string {
    return 'draft-' + String(n?.id_borrador || '');
  }

  alternarMenuBorrador(n: any): void {
    const id = this.idNotificacionBorrador(n);
    this.menuNotificacionId = this.menuNotificacionId === id ? null : id;
  }

  alternarMenuNotificacion(n: any): void {
    const id = this.idNotificacion(n);
    this.menuNotificacionId = this.menuNotificacionId === id ? null : id;
  }

  abrirNuevaNotificacion(): void {
    this.menuNotificacionId = null;
    this.idBorradorEditando = null;
    this.notificacionForm = { id_cliente: null, tipo: 'Informacion', titulo: '', mensaje: '' };
    this.programarEnvio = false;
    this.fechaEnvioLocal = '';
    this.error = '';
    this.modalNotificacionAbierto = true;
    const ahora = new Date(Date.now() + 60000);
    this.fechaMinima = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000).toISOString().slice(0,16);
    const dialogo = this.notifDialog?.nativeElement;
    if (dialogo && !dialogo.open) dialogo.showModal();
  }

  cerrarModalNotificacion(): void {
    if (this.guardando) return;
    this.modalNotificacionAbierto = false;
    this.idBorradorEditando = null;
    if (this.notifDialog?.nativeElement.open) this.notifDialog.nativeElement.close();
  }

  alCancelarNotificacion(evento: Event): void {
    if (this.guardando) { evento.preventDefault(); return; }
    this.modalNotificacionAbierto = false;
    this.idBorradorEditando = null;
  }

  duplicarNotificacion(n: any): void {
    this.abrirNuevaNotificacion();
    this.notificacionForm = {
      id_cliente: n.id_cliente ?? null, tipo: n.tipo || 'Informacion',
      titulo: n.titulo || '', mensaje: n.mensaje || ''
    };
  }

  editarBorrador(n: any): void {
    this.abrirNuevaNotificacion();
    this.idBorradorEditando = Number(n.id_borrador);
    this.notificacionForm = {
      id_cliente: n.id_cliente ?? null, tipo: n.tipo || 'Informacion',
      titulo: n.titulo || '', mensaje: n.mensaje || ''
    };
  }

  private cargarBorradores(): void {
    try {
      const dato = JSON.parse(localStorage.getItem(this.borradoresStorageKey) || '[]');
      this.borradores = Array.isArray(dato) ? dato : [];
    } catch {
      this.borradores = [];
    }
  }

  private persistirBorradores(): boolean {
    try {
      localStorage.setItem(this.borradoresStorageKey, JSON.stringify(this.borradores));
      return true;
    } catch {
      this.error = 'No se pudo guardar el borrador en este navegador.';
      return false;
    }
  }

  guardarBorrador(): void {
    const titulo = String(this.notificacionForm.titulo || '').trim();
    const mensaje = String(this.notificacionForm.mensaje || '').trim();
    if (!titulo && !mensaje) {
      this.error = 'Escribe un título o un mensaje para guardar el borrador.';
      return;
    }
    const anterior = [...this.borradores];
    const borrador = {
      id_borrador: this.idBorradorEditando ?? Date.now(),
      id_cliente: this.notificacionForm.id_cliente ?? null,
      tipo: this.notificacionForm.tipo || 'Informacion',
      titulo, mensaje, guardadoEn: new Date().toISOString()
    };
    this.borradores = this.borradores.filter(b => Number(b.id_borrador) !== Number(borrador.id_borrador));
    this.borradores.unshift(borrador);
    if (!this.persistirBorradores()) { this.borradores = anterior; return; }
    this.cerrarModalNotificacion();
    this.filtroEstado = 'borradores';
    this.mostrarToast('Borrador guardado en este navegador.');
  }

  eliminarBorrador(n: any): void {
    if (!confirm('¿Eliminar este borrador?')) return;
    const anterior = [...this.borradores];
    this.borradores = this.borradores.filter(b => Number(b.id_borrador) !== Number(n.id_borrador));
    if (!this.persistirBorradores()) this.borradores = anterior;
    else this.mostrarToast('Borrador eliminado.');
    this.menuNotificacionId = null;
  }

  private borrarBorradorEnviado(): void {
    if (this.idBorradorEditando === null) return;
    this.borradores = this.borradores.filter(b => Number(b.id_borrador) !== this.idBorradorEditando);
    this.persistirBorradores();
    this.idBorradorEditando = null;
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
    return /^pedido de producto #\d+\s*-/i.test(String(s?.asunto||''));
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

  fechaRelativaNotificacion(valor: any): string {
    const fecha = new Date(valor);
    if (!valor || Number.isNaN(fecha.getTime())) return this.fecha(valor);
    const minutos = Math.max(0, Math.floor((Date.now() - fecha.getTime()) / 60000));
    if (minutos < 1) return 'Hace un momento';
    if (minutos < 60) return 'Hace ' + minutos + (minutos === 1 ? ' minuto' : ' minutos');
    const horas = Math.floor(minutos / 60);
    if (horas < 24) return 'Hace ' + horas + (horas === 1 ? ' hora' : ' horas');
    const dias = Math.floor(horas / 24);
    if (dias < 30) return 'Hace ' + dias + (dias === 1 ? ' día' : ' días');
    return this.fecha(valor);
  }

  fechaProgramacion(fechaUtc: any): string {
    if (!fechaUtc) return '-';
    let iso = String(fechaUtc).trim().replace(' ', 'T');
    if (!/(Z|[+-][0-9]{2}:[0-9]{2})$/i.test(iso)) iso += 'Z';
    return this.fecha(iso);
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

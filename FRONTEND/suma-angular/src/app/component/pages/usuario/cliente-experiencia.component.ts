import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GymApiService } from '../../../core/services/gym-api.service';
import { code128DataUri, code128Svg } from '../../../shared/code128';

@Component({
  selector: 'app-cliente-experiencia',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./cliente-mediciones.css'],
  template: `
    <section class="client-extra-shell" [class.progress-experience-v34]="modulo==='progreso'" [class.mg-progress-no-activity]="modulo==='progreso' && !tieneActividadProgreso" *ngIf="!cargando; else loadingTpl">
      <div *ngIf="error" class="client-extra-alert error">{{error}}</div>
      <div *ngIf="toast" class="client-extra-alert ok">{{toast}}</div>

      <ng-container *ngIf="modulo==='progreso'">
        <section class="progress-portal-head">
          <header class="client-extra-hero progress-hero hero-photo hero-photo-progreso">
            <div>
              <span>MI PROGRESO</span>
              <h1>Tu actividad</h1>
              <p>Revisa tu constancia, sesiones y asistencias dentro del mismo espacio Mallqui Gym.</p>
              <button type="button" class="progress-refresh-btn" (click)="actualizarProgresoCompleto()">↻ Actualizar datos</button>
            </div>
          </header>

          <aside class="progress-portal-side">
            <div class="progress-side-head">
              <span>RESUMEN PERSONAL</span>
              <h2>Esta semana</h2>
              <p>Tu avance separa las sesiones de entrenamiento de las asistencias registradas al ingresar al gimnasio.</p>
            </div>
            <div class="progress-side-score">
              <strong>{{progreso?.semana?.cumplimiento || 0}}%</strong>
              <span>meta semanal</span>
              <div><i [style.width.%]="progreso?.semana?.cumplimiento || 0"></i></div>
            </div>
            <div class="progress-side-mini">
              <article><b>{{progreso?.mes?.sesiones_casa || 0}}</b><small>sesiones de entrenamiento</small></article>
              <article><b>{{progreso?.mes?.minutos_entrenados || 0}}</b><small>minutos guiados</small></article>
            </div>
          </aside>
        </section>

        <div class="module-window-title progress-window-title">
          <div><span>RESUMEN DE ACTIVIDAD</span><h2>Tu avance, fácil de entender</h2><p>Entrenamientos, minutos y asistencias guardados en el sistema.</p></div>
        </div>

        <!-- Datos físicos añadidos sin cambiar la cabecera, el menú ni el diseño Wix -->
        <section class="mg-physical-data" aria-label="Evolución de medidas físicas">
          <div class="mg-physical-heading">
            <div>
              <span>MI EVOLUCIÓN</span>
              <h2>Mis mediciones</h2>
            </div>
            <button class="mg-physical-button" type="button" (click)="abrirFormularioMedicion()">
              {{mostrarFormularioMedicion ? 'Cerrar registro' : '+ Registrar medición'}}
            </button>
          </div>
          <p class="mg-physical-privacy">Tus medidas son privadas: solo tú y el personal autorizado del gimnasio pueden consultarlas.</p>
          <p class="mg-physical-reference-hint" *ngIf="mostrandoMedicionesEjemplo" role="status">Datos de ejemplo de la referencia. No son mediciones guardadas en tu cuenta; al registrar tus medidas aparecerán tus datos reales.</p>
          <p class="mg-physical-error" *ngIf="errorMediciones" role="alert">{{errorMediciones}}</p>

          <form class="mg-physical-card mg-physical-form" *ngIf="mostrarFormularioMedicion" (ngSubmit)="registrarMedicion()">
            <div class="mg-physical-card-head">
              <div><h3>Nueva medición</h3><small>Registra al menos un dato. No se completarán valores que no hayas medido.</small></div>
            </div>
            <div class="mg-physical-form-fields">
              <label>Fecha
                <input type="date" name="medicion_fecha" [(ngModel)]="medicionForm.fecha" [max]="fechaMaximaMedicion" required>
              </label>
              <label>Peso (kg)
                <input type="number" name="medicion_peso" [(ngModel)]="medicionForm.peso" min="0.01" max="999.99" step="0.1" placeholder="Ej. 67.8">
              </label>
              <label>Cintura (cm)
                <input type="number" name="medicion_cintura" [(ngModel)]="medicionForm.cintura" min="0.01" max="999.99" step="0.1" placeholder="Ej. 72">
              </label>
              <label>Grasa corporal (%)
                <input type="number" name="medicion_grasa" [(ngModel)]="medicionForm.grasa" min="0" max="100" step="0.1" placeholder="Ej. 21.2">
              </label>
              <label>Brazo (cm)
                <input type="number" name="medicion_brazo" [(ngModel)]="medicionForm.brazo" min="0.01" max="999.99" step="0.1" placeholder="Ej. 29.5">
              </label>
            </div>
            <div class="mg-physical-form-actions">
              <button type="button" class="mg-physical-button secondary" (click)="mostrarFormularioMedicion=false">Cancelar</button>
              <button type="submit" class="mg-physical-button" [disabled]="guardandoMedicion">{{guardandoMedicion ? 'Guardando...' : 'Guardar medición'}}</button>
            </div>
          </form>

          <div class="mg-physical-grid">
            <article class="mg-physical-card">
              <div class="mg-physical-card-head">
                <div><h3>Evolución de peso</h3><small>{{mostrandoMedicionesEjemplo ? 'Octubre de 2025 a marzo de 2026 · referencia visual' : 'Últimos 6 meses desde la última medición · kilogramos'}}</small></div>
                <strong class="mg-physical-delta" *ngIf="variacionPesoTotal !== '—'">{{variacionPesoTotal}}</strong>
              </div>
              <div *ngIf="hayPesosGraficables; else sinEvolucionPeso" class="mg-physical-chart">
                <svg viewBox="0 0 620 220" role="img" aria-label="Gráfico de la evolución mensual del peso">
                  <line x1="32" x2="595" y1="188" y2="188" stroke="#3b444a" stroke-width="1"/>
                  <path *ngIf="areaPesoGrafico" [attr.d]="areaPesoGrafico" fill="rgba(240,68,94,.12)"/>
                  <path *ngIf="lineaPesoGrafico" [attr.d]="lineaPesoGrafico" fill="none" stroke="#f0445e" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
                  <ng-container *ngFor="let mes of mesesPesoGrafico">
                    <circle *ngIf="mes.peso !== null" [attr.cx]="mes.x" [attr.cy]="mes.y" r="5.2" fill="#11171b" stroke="#f0445e" stroke-width="3">
                      <title>{{mostrandoMedicionesEjemplo ? 'Valor ilustrativo de referencia' : (mes.peso + ' kg')}}</title>
                    </circle>
                    <text [attr.x]="mes.x" y="208" text-anchor="middle">{{mes.etiqueta}}</text>
                  </ng-container>
                </svg>
              </div>
              <ng-template #sinEvolucionPeso>
                <div class="mg-physical-empty">El gráfico aparecerá cuando registres tu primera medición de peso.</div>
              </ng-template>
            </article>

            <article class="mg-physical-card">
              <div class="mg-physical-card-head">
                <div><h3>Última medición</h3><small>{{ultimaMedicion ? formatearFechaLargaMedicion(ultimaMedicion.fecha) : 'Aún sin mediciones'}}</small></div>
              </div>
              <div class="mg-physical-values" *ngIf="ultimaMedicion; else sinUltimaMedicion">
                <div><strong>{{ultimaMedicion.peso != null ? (ultimaMedicion.peso | number:'1.1-1') : '—'}} <small>kg</small></strong><span>Peso</span></div>
                <div><strong>{{ultimaMedicion.cintura != null ? (ultimaMedicion.cintura | number:'1.0-1') : '—'}} <small>cm</small></strong><span>Cintura</span></div>
                <div><strong>{{ultimaMedicion.grasa != null ? (ultimaMedicion.grasa | number:'1.1-1') : '—'}} <small>%</small></strong><span>Grasa corporal</span></div>
                <div><strong>{{ultimaMedicion.brazo != null ? (ultimaMedicion.brazo | number:'1.1-1') : '—'}} <small>cm</small></strong><span>Brazo</span></div>
              </div>
              <ng-template #sinUltimaMedicion>
                <div class="mg-physical-empty">Todavía no tienes medidas registradas.</div>
              </ng-template>
            </article>
          </div>

          <article class="mg-physical-card">
            <div class="mg-physical-card-head">
              <div><h3>Historial de mediciones</h3><small>{{mostrandoMedicionesEjemplo ? 'Registros de ejemplo de la captura de referencia' : 'Registros reales de tu cuenta, ordenados por fecha'}}</small></div>
            </div>
            <div class="mg-physical-table-wrap" *ngIf="medicionesVisibles.length; else sinHistorialMediciones">
              <table class="mg-physical-table">
                <thead><tr><th>Fecha</th><th>Peso</th><th>Cintura</th><th>Grasa corporal</th><th>Cambio</th></tr></thead>
                <tbody>
                  <tr *ngFor="let m of medicionesVisibles; let i=index">
                    <td>{{formatearFechaMedicion(m.fecha)}}</td>
                    <td>{{m.peso != null ? (m.peso | number:'1.1-1') : '—'}} {{m.peso != null ? 'kg' : ''}}</td>
                    <td>{{m.cintura != null ? (m.cintura | number:'1.0-1') : '—'}} {{m.cintura != null ? 'cm' : ''}}</td>
                    <td>{{m.grasa != null ? (m.grasa | number:'1.1-1') : '—'}} {{m.grasa != null ? '%' : ''}}</td>
                    <td>{{variacionFilaMedicion(i)}}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #sinHistorialMediciones>
              <div class="mg-physical-empty">Aún no hay historial. Usa «Registrar medición» para empezar.</div>
            </ng-template>
          </article>
        </section>

        <div class="progress-empty-guidance" *ngIf="!tieneActividadProgreso" role="status">
           <strong>Tu progreso comienza con el primer entrenamiento.</strong>
           Cuando completes una sesión o registres una asistencia, verás tus resultados aquí.
           <div class="mg-progress-next-buttons">
             <button type="button" class="mg-go-train" (click)="navegar.emit('casa')">Ir a Entrenar →</button>
             <button type="button" class="mg-progress-alternative" (click)="navegar.emit('clases')">Ver clases</button>
           </div>
         </div>
         <details class="mg-progress-goal-disclosure">
           <summary class="mg-progress-goal-summary">
             <span class="mg-progress-goal-icon" aria-hidden="true">◎</span>
             <span class="mg-progress-goal-summary-text">
               <small>TU META PERSONAL</small>
               <strong>{{meta.sesiones_semanales || 3}} {{(meta.sesiones_semanales || 3)===1 ? 'entrenamiento' : 'entrenamientos'}} por semana</strong>
               <em>Organiza tu objetivo incluso antes de la primera sesión</em>
             </span>
             <span class="mg-progress-goal-expand">Ajustar meta <b aria-hidden="true">⌄</b></span>
           </summary>
        <section class="client-goal-card">
          <div class="client-goal-copy">
            <span>META SEMANAL PERSONAL</span>
            <h2>Elige una meta realista</h2>
            <p>Elige entre 1 y 4 sesiones por semana. La meta sirve para organizar tu constancia, no para entrenar en exceso.</p>
          </div>

          <form class="client-goal-form" (ngSubmit)="guardarMeta()">
            <div class="goal-session-control">
              <span>SESIONES POR SEMANA</span>
              <div class="goal-session-options" role="group" aria-label="Sesiones por semana">
                <button type="button"
                        *ngFor="let n of [1,2,3,4]"
                        [class.active]="meta.sesiones_semanales===n"
                        (click)="seleccionarMetaSesiones(n)">
                  <b>{{n}}</b>
                  <small>{{n===1 ? 'sesión' : 'sesiones'}}</small>
                </button>
              </div>
            </div>

            <div class="goal-form-actions">
              <label class="client-reminder-toggle">
                <input type="checkbox" [(ngModel)]="meta.recordatorios" name="meta_recordatorios">
                <span class="reminder-switch" aria-hidden="true"><i></i></span>
                <span class="reminder-copy">
                  <b>Recordatorios</b>
                  <small>{{meta.recordatorios ? 'Activados' : 'Desactivados'}}</small>
                </span>
              </label>

              <button type="submit" class="goal-save-button" [disabled]="guardandoMeta">
                <span>{{guardandoMeta ? 'Guardando...' : 'Guardar meta'}}</span>
                <b *ngIf="!guardandoMeta">→</b>
              </button>
            </div>
          </form>
        </section>
         </details>

         <ng-container *ngIf="tieneActividadProgreso">
         <section class="client-progress-kpis">
          <article>
            <span>⚡</span>
            <small>ENTRENAMIENTOS</small>
            <strong>{{progreso?.mes?.sesiones_casa || 0}}</strong>
            <p>este mes</p>
          </article>
          <article>
            <span>◷</span>
            <small>MINUTOS GUIADOS</small>
            <strong>{{progreso?.mes?.minutos_entrenados || 0}}</strong>
            <p>este mes</p>
          </article>
          <article>
            <span>✓</span>
            <small>ASISTENCIAS</small>
            <strong>{{progreso?.mes?.asistencias_gimnasio || 0}}</strong>
            <p>este mes</p>
          </article>
          <article>
            <span>◎</span>
            <small>META SEMANAL</small>
            <strong>{{progreso?.semana?.cumplimiento || 0}}%</strong>
            <p>{{progreso?.semana?.sesiones_casa || 0}} / {{progreso?.semana?.meta_sesiones || 0}} sesiones</p>
          </article>
        </section>



        <section class="client-extra-grid two">
          <article class="client-extra-card">
            <div class="client-card-head">
              <div><span>SEMANA ACTUAL</span><h2>Actividad registrada</h2></div>
              <b>{{progreso?.semana?.cumplimiento || 0}}%</b>
            </div>
            <div class="client-week-progress">
              <i [style.width.%]="progreso?.semana?.cumplimiento || 0"></i>
            </div>
            <div class="client-week-days">
              <div *ngFor="let d of progreso?.semana?.dias" [class.active]="d.activo">
                <b>{{d.dia}}</b>
                <span>{{d.activo ? '✓' : '·'}}</span>
                <small>{{d.casa ? 'Entreno' : (d.gimnasio ? 'Asistencia' : 'Sin registro')}}</small>
              </div>
            </div>
          </article>

          <article class="client-extra-card client-coach-summary">
            <div class="client-card-head">
              <div><span>MI ENTRENADOR</span><h2>{{nombreEntrenador}}</h2></div>
              <b>{{entrenadorInfo?.entrenador ? 'ACTIVO' : 'PENDIENTE'}}</b>
            </div>
            <ng-container *ngIf="entrenadorInfo?.entrenador; else coachEmpty">
              <div class="client-coach-body">
                <span>{{inicialEntrenador}}</span>
                <div>
                  <h3>{{nombreEntrenador}}</h3>
                  <p>{{entrenadorInfo?.entrenador?.especialidad || 'Entrenamiento general'}}</p>
                  <small>Rutina actual: {{entrenadorInfo?.rutina?.nombre_rutina || 'Sin nombre'}}</small>
                </div>
              </div>
              <div class="client-coach-objective">
                <small>OBJETIVO DE LA RUTINA</small>
                <p>{{entrenadorInfo?.rutina?.objetivo || 'Tu entrenador todavía no registró un objetivo.'}}</p>
              </div>
            </ng-container>
            <ng-template #coachEmpty>
              <div class="client-empty-mini">
                <span>?</span>
                <div><b>Aún no tienes entrenador asignado</b><p>Puedes continuar con tus sesiones guiadas dentro del gimnasio mientras se completa la asignación.</p></div>
              </div>
            </ng-template>
          </article>
        </section>

        <section class="client-extra-grid two">
          <article class="client-extra-card">
            <div class="client-card-head"><div><span>ACTIVIDAD RECIENTE</span><h2>Esta semana</h2></div></div>
            <div class="client-activity-list" *ngIf="progreso?.ultimas_actividades?.length; else noActivity">
              <div *ngFor="let a of progreso.ultimas_actividades">
                <span>{{a.tipo==='Asistencia' ? '✓' : '⚡'}}</span>
                <div><b>{{a.titulo}}</b><p>{{a.detalle}}</p></div>
                <small>{{fecha(a.fecha)}}</small>
              </div>
            </div>
            <ng-template #noActivity>
              <div class="client-empty-block"><b>Aún no hay actividad esta semana</b><p>Cuando registres una asistencia o completes una sesión en el gimnasio aparecerá aquí.</p></div>
            </ng-template>
          </article>

          <article class="client-extra-card">
            <div class="client-card-head"><div><span>HISTORIAL</span><h2>Últimos registros</h2></div><button type="button" class="history-refresh-btn" (click)="cargarHistorial()" title="Actualizar historial">↻</button></div>
            <div class="client-history-tabs">
              <button type="button" [class.active]="historialTab==='casa'" (click)="seleccionarHistorialTab('casa')">Entrenamientos</button>
              <button type="button" [class.active]="historialTab==='gym'" (click)="seleccionarHistorialTab('gym')">Asistencias</button>
              <button type="button" [class.active]="historialTab==='reservas'" (click)="seleccionarHistorialTab('reservas')">Reservas</button>
              <button type="button" [class.active]="historialTab==='pagos'" (click)="seleccionarHistorialTab('pagos')">Pagos</button>
            </div>

            <div class="client-history-list" *ngIf="historialTab==='casa'">
              <div *ngFor="let h of historial?.entrenamientos_casa">
                <b>{{h.zona | titlecase}}</b><span>{{fecha(h.fecha)}}</span><small>{{minutos(h.duracion_segundos)}} min</small>
              </div>
              <p class="client-history-empty" *ngIf="!historial?.entrenamientos_casa?.length">Sin sesiones registradas.</p>
            </div>
            <div class="client-history-list" *ngIf="historialTab==='gym'">
              <div *ngFor="let h of historial?.asistencias">
                <b>Visita al gimnasio</b><span>{{fecha(h.fecha_hora_entrada)}}</span><small>{{h.estado || 'Registrada'}}</small>
              </div>
              <p class="client-history-empty" *ngIf="!historial?.asistencias?.length">Sin asistencias registradas.</p>
            </div>
            <div class="client-history-list" *ngIf="historialTab==='reservas'">
              <div *ngFor="let h of historial?.reservas">
                <b>{{h.clase?.nombre || 'Clase'}}</b><span>{{fecha(h.fecha_clase)}}</span><small>{{h.estado}}</small>
              </div>
              <p class="client-history-empty" *ngIf="!historial?.reservas?.length">Sin reservas registradas.</p>
            </div>
            <div class="client-history-list" *ngIf="historialTab==='pagos'">
              <div *ngFor="let h of historial?.pagos">
                <b>{{h.cliente_membresia?.membresia?.nombre || 'Membresía'}}</b><span>{{fecha(h.fecha_pago)}}</span><small>S/ {{h.monto | number:'1.2-2'}} · {{h.estado_pago}}</small>
              </div>
              <p class="client-history-empty" *ngIf="!historial?.pagos?.length">Sin pagos registrados.</p>
            </div>
          </article>
        </section>
        </ng-container>
      </ng-container>

      <ng-container *ngIf="modulo==='calendario'">
        <section class="calendar-v4" aria-label="Calendario personal de Mallqui Gym">
          <header class="calendar-v4-head">
            <div class="calendar-v4-copy">
              <span><i></i> AGENDA PERSONAL</span>
              <h1>Tu agenda de entrenamiento</h1>
              <p>Elige un día del calendario para ver qué tienes programado. Si una clase te interesa, pulsa Reservar.</p>
              <div>
                <button type="button" class="calendar-v4-primary" (click)="cargarCalendario()">↻ Actualizar agenda</button>
                <button type="button" class="calendar-v4-secondary" (click)="irMesActual()">Ir a hoy</button>
              </div>
            </div>

            <aside class="calendar-v4-next" *ngIf="proximoEventoCalendario; else agendaV4Libre">
              <small>{{proximoEventoCalendario.tipo==='recomendada' ? 'TE RECOMENDAMOS' : 'PRÓXIMA ACTIVIDAD'}}</small>
              <div class="calendar-v4-next-date">
                <strong>{{diaNumero(proximoEventoCalendario.fecha)}}</strong>
                <span>{{mesCorto(proximoEventoCalendario.fecha)}}</span>
              </div>
              <div class="calendar-v4-next-copy">
                <b>{{proximoEventoCalendario.titulo}}</b>
                <p>{{proximoEventoCalendario.detalle}}</p>
                <em *ngIf="proximoEventoCalendario.tipo==='recomendada'">{{proximoEventoCalendario.motivo}}</em>
                <button *ngIf="proximoEventoCalendario.tipo==='recomendada'"
                        type="button"
                        (click)="abrirConfirmacionCalendario(proximoEventoCalendario)">
                  Reservar esta clase
                </button>
              </div>
            </aside>

            <ng-template #agendaV4Libre>
              <aside class="calendar-v4-next empty">
                <small>AGENDA</small>
                <b>Sin actividades próximas</b>
                <p>Cuando existan clases activas, reservas o una rutina asignada aparecerán aquí.</p>
              </aside>
            </ng-template>
          </header>

          <section class="calendar-v4-workspace">
            <article class="calendar-v4-month">
              <header>
                <div><span>CALENDARIO</span><h2>{{mesCalendarioTitulo}}</h2></div>
                <div class="calendar-v4-nav">
                  <button type="button" (click)="cambiarMes(-1)" aria-label="Mes anterior">‹</button>
                  <button type="button" (click)="irMesActual()">Hoy</button>
                  <button type="button" (click)="cambiarMes(1)" aria-label="Mes siguiente">›</button>
                </div>
              </header>

              <div class="calendar-week-head">
                <span>LUN</span><span>MAR</span><span>MIÉ</span><span>JUE</span><span>VIE</span><span>SÁB</span><span>DOM</span>
              </div>

              <div class="calendar-month-grid">
                <button type="button"
                        *ngFor="let d of diasCalendario"
                        class="calendar-day calendar-v4-day"
                        [class.outside]="!d.actual"
                        [class.today]="d.hoy"
                        [class.selected]="diaSeleccionadoCalendario(d.fecha)"
                        [class.has-events]="d.eventos.length>0"
                        [attr.aria-pressed]="diaSeleccionadoCalendario(d.fecha)"
                        [attr.aria-label]="'Ver actividades del '+d.fecha.toLocaleDateString('es-PE')"
                        (click)="seleccionarDiaCalendario(d)">
                  <span>{{d.numero}}</span>
                  <div class="calendar-day-dots" *ngIf="d.eventos.length">
                    <i *ngFor="let e of eventosVistaDia(d.eventos)"
                       [class.home]="e.tipo==='casa'"
                       [class.membership]="e.tipo==='membresia'"
                       [class.recommended]="e.tipo==='recomendada'"></i>
                  </div>
                  <small *ngIf="d.eventos.length">{{d.eventos.length}} actividad{{d.eventos.length===1 ? '' : 'es'}}</small>
                </button>
              </div>

              <footer class="calendar-v4-legend">
                <span><i class="recommended"></i> Recomendada</span>
                <span><i></i> Reservada</span>
                <span><i class="home"></i> Rutina</span>
                <span><i class="membership"></i> Membresía</span>
              </footer>
            </article>

            <aside class="calendar-v4-agenda">
              <header>
                <div><span>DETALLE DEL DÍA</span><h2>{{diaAgendaTitulo}}</h2></div>
                <b>{{eventosAgendaDia.length}}</b>
              </header>

              <div class="calendar-agenda-list" *ngIf="eventosAgendaDia.length; else agendaV4DiaVacio">
                <button type="button" *ngFor="let e of eventosAgendaDia" (click)="eventoSeleccionado=e">
                  <span class="agenda-event-icon"
                        [class.home]="e.tipo==='casa'"
                        [class.membership]="e.tipo==='membresia'"
                        [class.recommended]="e.tipo==='recomendada'">
                    {{e.tipo==='recomendada' ? '◎' : (e.tipo==='clase' ? '▣' : (e.tipo==='casa' ? '⚡' : '✦'))}}
                  </span>
                  <div>
                    <small>{{tipoEventoNombre(e.tipo)}} · {{diaNombre(e.fecha)}}</small>
                    <b>{{e.titulo}}</b>
                    <p>{{e.detalle}}</p>
                  </div>
                  <em>›</em>
                </button>
              </div>

              <ng-template #agendaV4DiaVacio>
                <div class="calendar-agenda-empty">
                  <span>✓</span>
                  <b>Sin actividades ese día</b>
                  <p>No tienes actividades ni recomendaciones para esta fecha.</p>
                </div>
              </ng-template>

              <div class="calendar-selected-event" *ngIf="eventoSeleccionado">
                <button type="button" class="calendar-selected-close" (click)="eventoSeleccionado=null">×</button>
                <small>{{eventoSeleccionado.tipo==='recomendada' ? 'CLASE RECOMENDADA' : 'DETALLE DE ACTIVIDAD'}}</small>
                <span class="calendar-selected-icon"
                      [class.home]="eventoSeleccionado.tipo==='casa'"
                      [class.membership]="eventoSeleccionado.tipo==='membresia'"
                      [class.recommended]="eventoSeleccionado.tipo==='recomendada'">
                  {{eventoSeleccionado.tipo==='recomendada' ? '◎' : (eventoSeleccionado.tipo==='clase' ? '▣' : (eventoSeleccionado.tipo==='casa' ? '⚡' : '✦'))}}
                </span>
                <h3>{{eventoSeleccionado.titulo}}</h3>
                <p>{{eventoSeleccionado.detalle}}</p>
                <em *ngIf="eventoSeleccionado.motivo">{{eventoSeleccionado.motivo}}</em>
                <div><b>{{diaNombre(eventoSeleccionado.fecha) | titlecase}}</b><span>{{diaNumero(eventoSeleccionado.fecha)}} {{mesCorto(eventoSeleccionado.fecha)}}</span></div>
                <button *ngIf="eventoSeleccionado.tipo==='recomendada'"
                        type="button"
                        class="calendar-v4-reserve-detail"
                        (click)="abrirConfirmacionCalendario(eventoSeleccionado)">
                  Reservar esta clase
                </button>
              </div>
            </aside>
          </section>

          <section class="calendar-v4-recommended" *ngIf="recomendacionesCalendario.length" aria-label="Fechas de clases sugeridas">
            <header>
              <div>
                <span>PLAN SUGERIDO</span>
                <h2>Fechas que te recomendamos</h2>
                <p>El sistema toma tus clases disponibles y tu meta semanal para proponerte días sin reservar automáticamente.</p>
              </div>
              <b>{{recomendacionesCalendario.length}} sugerencia{{recomendacionesCalendario.length===1 ? '' : 's'}}</b>
            </header>

            <div class="calendar-v4-recommend-grid">
              <article *ngFor="let e of recomendacionesCalendario | slice:0:4">
                <div class="calendar-v4-rec-date">
                  <strong>{{diaNumero(e.fecha)}}</strong>
                  <span>{{mesCorto(e.fecha)}}</span>
                  <small>{{diaNombre(e.fecha)}}</small>
                </div>
                <div class="calendar-v4-rec-copy">
                  <span>{{e.favorita ? '★ FAVORITA' : 'CLASE DISPONIBLE'}}</span>
                  <h3>{{e.titulo}}</h3>
                  <p>{{e.detalle}}</p>
                  <small>{{e.motivo}}</small>
                  <em>{{e.cupos_disponibles}} cupo{{e.cupos_disponibles===1 ? '' : 's'}} disponible{{e.cupos_disponibles===1 ? '' : 's'}}</em>
                </div>
                <button type="button" (click)="abrirConfirmacionCalendario(e)">Reservar <span>→</span></button>
              </article>
            </div>
          </section>

          <section class="calendar-v4-stats">
            <article>
              <span>◎</span>
              <div><small>RECOMENDADAS</small><b>{{totalEventosTipo('recomendada')}}</b><p>fechas sugeridas</p></div>
            </article>
            <article>
              <span>▣</span>
              <div><small>RESERVADAS</small><b>{{totalEventosTipo('clase')}}</b><p>clases confirmadas</p></div>
            </article>
            <article>
              <span>⚡</span>
              <div><small>RUTINA</small><b>{{totalEventosTipo('casa')}}</b><p>eventos de entrenamiento</p></div>
            </article>
            <article>
              <span>✦</span>
              <div><small>MEMBRESÍA</small><b>{{totalEventosTipo('membresia')}}</b><p>fecha importante</p></div>
            </article>
          </section>

          <section *ngIf="reservaCalendarioPorConfirmar" class="wix-calendar-confirm-overlay"
                   (keydown.escape)="!reservandoClaseRecomendada && (reservaCalendarioPorConfirmar=null)">
            <div class="wix-calendar-confirm-dialog" role="dialog" aria-modal="true"
                 aria-labelledby="wix-calendar-confirm-title" tabindex="-1">
              <div class="wix-calendar-confirm-head">
                <span>RESERVAR SESIÓN</span>
                <button type="button" aria-label="Cerrar la confirmación" [disabled]="!!reservandoClaseRecomendada"
                        (click)="reservaCalendarioPorConfirmar=null">×</button>
              </div>
              <h2 id="wix-calendar-confirm-title">Confirma tu reserva</h2>
              <p>Revisa los datos antes de guardar tu reserva en Mallqui Gym.</p>
              <dl class="wix-calendar-confirm-details">
                <div><dt>Clase</dt><dd>{{reservaCalendarioPorConfirmar.titulo}}</dd></div>
                <div><dt>Fecha</dt><dd>{{diaNombre(reservaCalendarioPorConfirmar.fecha) | titlecase}},
                  {{diaNumero(reservaCalendarioPorConfirmar.fecha)}} de {{mesCorto(reservaCalendarioPorConfirmar.fecha)}}</dd></div>
                <div><dt>Horario</dt><dd>{{reservaCalendarioPorConfirmar.detalle || 'Consulta el horario de la clase'}}</dd></div>
                <div *ngIf="reservaCalendarioPorConfirmar.cupos_disponibles!=null">
                  <dt>Cupos disponibles</dt><dd>{{reservaCalendarioPorConfirmar.cupos_disponibles}}</dd>
                </div>
              </dl>
              <p class="wix-calendar-confirm-error" *ngIf="error" role="alert">{{error}}</p>
              <div class="wix-calendar-confirm-actions">
                <button type="button" class="wix-confirm-back" [disabled]="!!reservandoClaseRecomendada"
                        (click)="reservaCalendarioPorConfirmar=null">Volver al calendario</button>
                <button type="button" class="wix-confirm-save" [disabled]="!!reservandoClaseRecomendada"
                        (click)="confirmarReservaCalendario()">
                  {{reservandoClaseRecomendada ? 'Registrando reserva…' : 'Confirmar reserva'}} →
                </button>
              </div>
            </div>
          </section>

          <section class="calendar-v4-upcoming">
            <header>
              <div>
                <span>PRÓXIMAS FECHAS</span>
                <h2>Próximas actividades</h2>
                <p>Desde hoy: reservas, clases sugeridas, rutinas y vencimientos. Usa Reservar o Detalle.</p>
              </div>
              <button type="button" (click)="cargarCalendario()">↻ Actualizar</button>
            </header>

            <div class="calendar-v4-list" *ngIf="eventosProximosCalendario.length; else emptyCalendarV4">
              <article *ngFor="let e of eventosProximosCalendario" [class.recommended]="e.tipo==='recomendada'">
                <div class="client-date-box">
                  <strong>{{diaNumero(e.fecha)}}</strong>
                  <small>{{mesCorto(e.fecha)}}</small>
                </div>
                <div class="calendar-v4-list-copy">
                  <small>{{tipoEventoNombre(e.tipo)}}</small>
                  <b>{{e.titulo}}</b>
                  <p>{{e.detalle}}</p>
                  <em *ngIf="e.motivo">{{e.motivo}}</em>
                </div>
                <small class="client-event-day">{{diaNombre(e.fecha)}}</small>
                <button *ngIf="e.tipo==='recomendada'" type="button" (click)="abrirConfirmacionCalendario(e)">Reservar</button>
                <button *ngIf="e.tipo!=='recomendada'" type="button" (click)="seleccionarEventoCalendario(e)">Detalle</button>
              </article>
            </div>

            <ng-template #emptyCalendarV4>
              <div class="client-empty-block large">
                <b>No hay actividades programadas todavía</b>
                <p>Cuando tengas una rutina activa, el sistema calculará automáticamente tus próximos días de entrenamiento. Las reservas y clases también aparecerán aquí.</p>
              </div>
            </ng-template>
          </section>
        </section>
      </ng-container>

      <ng-container *ngIf="modulo==='avisos'">
        <header class="client-extra-hero notices-hero hero-photo hero-photo-avisos">
          <div>
            <span>CENTRO DE AVISOS</span>
            <h1>Notificaciones</h1>
            <p>Tus mensajes del gimnasio, clases programadas y recordatorios, todo en un solo lugar.</p>
          </div>
          <div class="mg-notice-hero-side">
            <div class="mg-notice-total-pill" role="status">
              <strong>{{notificaciones?.no_leidas || 0}}</strong>
              <span>{{(notificaciones?.no_leidas || 0)===1 ? 'actividad nueva' : 'actividades nuevas'}}</span>
            </div>
            <button *ngIf="hayAvisosPersistentesSinLeer" type="button"
              (click)="leerTodas()" [disabled]="marcandoTodosAvisos || !!marcandoAvisoId">
              {{marcandoTodosAvisos ? 'Marcando mensajes…' : 'Marcar mensajes como leídos'}}
            </button>
            <span *ngIf="!hayAvisosPersistentesSinLeer" class="mg-notices-all-read" role="status">
              <span aria-hidden="true">✓</span>
              {{(notificaciones?.no_leidas || 0)>0 ? 'Mensajes leídos · revisa tus próximas actividades' : 'Todos tus mensajes están al día'}}
            </span>
          </div>
        </header>

        <section class="mg-notice-board" aria-label="Bandeja de notificaciones">
          <header class="mg-notice-board-header">
            <div><span>TU BANDEJA</span><h2>Actividad y mensajes</h2></div>
            <div class="mg-notice-filters" role="group" aria-label="Filtrar notificaciones">
              <button type="button" [class.active]="filtroAvisos==='todas'"
                [attr.aria-pressed]="filtroAvisos==='todas'" (click)="filtroAvisos='todas'">
                Todas <b>{{notificaciones?.items?.length || 0}}</b>
              </button>
              <button type="button" [class.active]="filtroAvisos==='no_leidas'"
                [attr.aria-pressed]="filtroAvisos==='no_leidas'" (click)="filtroAvisos='no_leidas'">
                Pendientes <b>{{notificaciones?.no_leidas || 0}}</b>
              </button>
            </div>
          </header>
          <div class="client-notice-list">
            <article *ngFor="let n of avisosVisibles" [class.unread]="!n.leida">
              <span class="client-notice-icon" aria-hidden="true">{{iconoNotificacion(n.tipo)}}</span>
              <div>
                <small>{{n.tipo || 'Información'}} · {{fecha(n.fecha)}}</small>
                <h3>{{n.titulo}}</h3>
                <p>{{n.mensaje}}</p>
              </div>
              <button *ngIf="n.id_notificacion && !n.leida" type="button"
                [disabled]="!!marcandoAvisoId || marcandoTodosAvisos"
                (click)="leerNotificacion(n)">
                {{marcandoAvisoId===n.id_notificacion ? 'Guardando…' : 'Marcar leída'}}
              </button>
              <button *ngIf="esAvisoClase(n) && (!n.id_notificacion || n.leida)"
                type="button" (click)="navegar.emit('clases')">Ver clases →</button>
              <em *ngIf="n.leida && !esAvisoClase(n)">Leída</em>
              <em *ngIf="!n.leida && !n.id_notificacion && !esAvisoClase(n)" class="mg-notice-reminder-label">Recordatorio</em>
            </article>
            <div class="client-empty-block large" *ngIf="notificaciones?.items?.length && !avisosVisibles.length">
              <b>Sin avisos pendientes</b>
              <p>Ya revisaste todos tus mensajes. Los demás siguen disponibles en la pestaña Todas.</p>
              <button type="button" (click)="filtroAvisos='todas'">Ver todos los avisos</button>
            </div>
            <div class="client-empty-block large" *ngIf="!notificaciones?.items?.length">
              <b>{{notificacionesConsultadas ? 'Todavía no tienes notificaciones' : 'No se pudieron verificar las notificaciones'}}</b>
              <p>{{notificacionesConsultadas ? 'Cuando el gimnasio envíe mensajes o tengas clases programadas, aparecerán aquí.' : 'No hay resultados confirmados. Intenta consultar de nuevo.'}}</p>
              <button type="button" *ngIf="!notificacionesConsultadas" (click)="cargarNotificaciones()">Reintentar consulta</button>
            </div>
          </div>
          <p class="mg-notices-help">Los recordatorios de clases se calculan desde tu programación y no necesitan marcarse manualmente.</p>
        </section>
      </ng-container>


      <ng-container *ngIf="modulo==='club'">
        <section class="club-access-v2">
          <header class="client-extra-hero club-hero hero-photo hero-photo-club club-access-hero">
            <div>
              <span>ACCESO AL GIMNASIO</span>
              <h1>Tu credencial para ingresar a Mallqui Gym</h1>
              <p>Presenta tu código en recepción. El sistema valida tu membresía y registra la entrada o salida.</p>
            </div>
            <button type="button" (click)="cargarClub()">↻ Actualizar</button>
          </header>

          <section class="club-access-grid">
            <article class="client-digital-card club-card-v2">
              <div class="client-card-brand">
                <span>MALLQUI GYM</span>
                <small>CREDENCIAL DIGITAL</small>
              </div>

              <div class="client-card-person">
                <span>{{inicialSocio}}</span>
                <div>
                  <small>SOCIO</small>
                  <h2>{{nombreSocio}}</h2>
                  <p>{{credencial?.codigo_socio || 'MG------'}}</p>
                </div>
              </div>

              <div class="client-card-plan">
                <div><small>MEMBRESÍA</small><b>{{credencial?.membresia?.membresia?.nombre || 'Sin membresía activa'}}</b></div>
                <div><small>VIGENCIA</small><b>{{credencial?.membresia ? fechaCorta(credencial.membresia.fecha_fin) : '-'}}</b></div>
                <div><small>DÍAS RESTANTES</small><b>{{credencial?.dias_restantes || 0}}</b></div>
              </div>

              <div class="client-access-status"
                   [class.inside]="!!credencial?.asistencia_actual"
                   [class.blocked]="!credencial?.acceso_habilitado">
                <span>{{credencial?.acceso_habilitado ? (credencial?.asistencia_actual ? 'DENTRO DEL GYM' : 'ACCESO HABILITADO') : 'ACCESO NO HABILITADO'}}</span>
                <small>{{credencial?.estado_acceso || 'Sin estado de acceso'}}</small>
              </div>

              <div class="client-card-barcode-wrap" *ngIf="credencialBarcode">
                <img class="client-card-barcode" [src]="credencialBarcode" alt="Código de barras de la credencial">
                <small>Escanea este código en recepción para registrar entrada o salida.</small>
              </div>

              <div class="client-card-footer">
                <span [class.inactive]="credencial?.cliente?.estado!=='Activo'">{{credencial?.cliente?.estado || 'Sin estado'}}</span>
                <button type="button" (click)="imprimirCredencial()">Imprimir credencial</button>
              </div>
            </article>

            <article class="club-access-side">
              <div class="club-access-side-head">
                <span>ESTADO DE ACCESO</span>
                <h2>{{credencial?.asistencia_actual ? 'Actualmente estás dentro' : (credencial?.acceso_habilitado ? 'Listo para ingresar' : 'Acceso no disponible')}}</h2>
                <p>{{credencial?.asistencia_actual ? 'Tu entrada está registrada. Al salir vuelve a presentar tu credencial en recepción.' : (credencial?.acceso_habilitado ? 'Tu membresía está vigente y tu credencial puede ser validada en recepción.' : 'Necesitas una membresía vigente para registrar ingreso.')}}</p>
              </div>

              <div class="club-access-kpis">
                <article>
                  <small>CÓDIGO DE SOCIO</small>
                  <b>{{credencial?.codigo_socio || '-'}}</b>
                </article>
                <article>
                  <small>MEMBRESÍA</small>
                  <b>{{credencial?.membresia?.membresia?.nombre || 'Sin plan'}}</b>
                </article>
                <article>
                  <small>VIGENCIA</small>
                  <b>{{credencial?.membresia ? fechaCorta(credencial.membresia.fecha_fin) : '-'}}</b>
                </article>
                <article>
                  <small>ESTADO</small>
                  <b>{{credencial?.asistencia_actual ? 'Dentro' : 'Fuera'}}</b>
                </article>
              </div>

              <div class="club-access-steps">
                <div><span>1</span><p><b>Muestra tu credencial</b><small>Abre este código desde tu celular.</small></p></div>
                <div><span>2</span><p><b>Escanea en recepción</b><small>El personal valida tu membresía.</small></p></div>
                <div><span>3</span><p><b>Ingreso registrado</b><small>Tu estado cambia a “Dentro”.</small></p></div>
                <div><span>4</span><p><b>Registra tu salida</b><small>Vuelve a escanear al retirarte.</small></p></div>
              </div>

              <div class="club-access-actions">
                <button type="button" (click)="cargarClub()">↻ Actualizar estado</button>
                <button type="button" (click)="imprimirCredencial()">Imprimir credencial</button>
              </div>
            </article>
          </section>

          <section class="club-favorites-v2" *ngIf="clasesClub.length">
            <div class="client-card-head">
              <div><span>CLASES FAVORITAS</span><h2>Guarda tus preferidas</h2><p>{{favoritasCount}} favoritas</p></div>
            </div>
            <div class="client-favorite-list">
              <article *ngFor="let c of clasesClub">
                <button type="button" [class.active]="c.favorita" [disabled]="!!favoritaPendienteId" (click)="toggleFavorita(c)" [attr.aria-label]="c.favorita ? 'Quitar de favoritos' : 'Agregar a favoritos'">★</button>
                <div><b>{{c.nombre}}</b><small>{{c.dia_semana}} · {{hora(c.hora_inicio)}} - {{hora(c.hora_fin)}}</small></div>
                <span>{{c.entrenador ? (c.entrenador.nombres+' '+c.entrenador.apellidos) : 'Sin entrenador'}}</span>
              </article>
            </div>
          </section>

          <section class="club-feedback-v2">
            <article class="club-feedback-card">
              <div class="client-card-head"><div><span>TU OPINIÓN</span><h2>Ayúdanos a mejorar</h2><p>Evalúa el servicio del gimnasio.</p></div></div>
              <form class="client-feedback-form" (ngSubmit)="enviarOpinion()">
                <label>Categoría
                  <select [(ngModel)]="opinionForm.categoria" name="op_categoria">
                    <option>Servicio</option>
                    <option>Instalaciones</option>
                    <option>Clases</option>
                    <option>Aplicacion</option>
                  </select>
                </label>
                <label>Calificación
                  <div class="client-rating">
                    <button *ngFor="let n of [1,2,3,4,5]" type="button" [class.active]="opinionForm.calificacion>=n" (click)="opinionForm.calificacion=n">★</button>
                  </div>
                </label>
                <label>Comentario
                  <textarea [(ngModel)]="opinionForm.comentario" name="op_comentario" minlength="5" maxlength="1000" required placeholder="Cuéntanos qué funcionó bien o qué podemos mejorar..."></textarea>
                </label>
                <button type="submit" [disabled]="guardandoOpinion">{{guardandoOpinion ? 'Enviando...' : 'Enviar opinión'}}</button>
              </form>
            </article>

            <article class="club-feedback-card">
              <div class="client-card-head"><div><span>HISTORIAL</span><h2>Mis opiniones</h2></div></div>
              <div class="client-opinion-list">
                <article *ngFor="let o of opiniones">
                  <div><b>{{o.categoria}}</b><span>{{estrellas(o.calificacion)}}</span></div>
                  <p>{{o.comentario}}</p>
                  <small>{{fecha(o.fecha)}} · {{o.estado}}</small>
                </article>
                <div class="club-empty-dark" *ngIf="!opiniones.length">
                  <span>★</span><b>Aún no enviaste opiniones</b><p>Cuando quieras, puedes compartir tu experiencia desde este espacio.</p>
                </div>
              </div>
            </article>
          </section>
        </section>
      </ng-container>

      <ng-container *ngIf="modulo==='soporte'">
        <section class="support-center-v2" aria-label="Ayuda y atención al socio">
          <header class="wix-support-intro">
            <div><small>CONTACTO · MALLQUI GYM</small>
              <h1>¿Necesitas ayuda?</h1>
              <p>Elige un tema y escribe tu consulta al personal. Las respuestas quedarán guardadas en tu cuenta.</p>
            </div>
            <div class="wix-support-intro-status"><span aria-hidden="true">●</span>
              {{soporteRespondidos}} respondida{{soporteRespondidos===1 ? '' : 's'}}</div>
          </header>
          <section class="support-quick-help">
            <div class="support-section-head">
              <div><span>PASO 1 · ELIGE UN TEMA</span><h2>¿En qué te ayudamos?</h2></div>
              <p>Elige una opción. Después podrás revisar y editar tu mensaje antes de enviarlo.</p>
            </div>

            <div class="support-quick-grid">
              <button type="button" [class.selected]="categoriaSoporte==='Rutina y ejercicios'" [attr.aria-pressed]="categoriaSoporte==='Rutina y ejercicios'" (click)="prepararConsulta('rutina')">
                <span>🏋</span><div><b>Rutina y ejercicios</b><small>Nivel, objetivo, ejercicios y entrenador</small></div><em>→</em>
              </button>
              <button type="button" [class.selected]="categoriaSoporte==='Membresía'" [attr.aria-pressed]="categoriaSoporte==='Membresía'" (click)="prepararConsulta('membresia')">
                <span>✦</span><div><b>Membresía</b><small>Vigencia, renovación o plan contratado</small></div><em>→</em>
              </button>
              <button type="button" [class.selected]="categoriaSoporte==='Pago o boleta'" [attr.aria-pressed]="categoriaSoporte==='Pago o boleta'" (click)="prepararConsulta('pago')">
                <span>▤</span><div><b>Pago o boleta</b><small>Operación, comprobante o pago registrado</small></div><em>→</em>
              </button>
              <button type="button" [class.selected]="categoriaSoporte==='Clases y reservas'" [attr.aria-pressed]="categoriaSoporte==='Clases y reservas'" (click)="prepararConsulta('clase')">
                <span>▣</span><div><b>Clases y reservas</b><small>Horarios, cupos o reserva de clase</small></div><em>→</em>
              </button>
              <button type="button" [class.selected]="categoriaSoporte==='Ingreso y asistencia'" [attr.aria-pressed]="categoriaSoporte==='Ingreso y asistencia'" (click)="prepararConsulta('asistencia')">
                <span>✓</span><div><b>Ingreso y asistencia</b><small>Entrada, salida o credencial de acceso</small></div><em>→</em>
              </button>
              <button type="button" [class.selected]="categoriaSoporte==='Otra consulta'" [attr.aria-pressed]="categoriaSoporte==='Otra consulta'" (click)="prepararConsulta('otro')">
                <span>?</span><div><b>Otra consulta</b><small>Escribe directamente al personal</small></div><em>→</em>
              </button>
            </div>
          </section>

          <section class="support-workspace">
            <article class="support-compose-card">
              <div class="support-card-head">
                <div><span>PASO 2 · ESCRIBE Y ENVÍA</span><h2>Tu consulta</h2><p>Revisa el mensaje y presiona Enviar. Quedará guardado en tu cuenta.</p></div>
                <b *ngIf="categoriaSoporte">{{categoriaSoporte}}</b>
              </div>

              <form class="client-support-form support-form-v2" (ngSubmit)="enviarSoporte()">
                <label>Asunto
                  <input [(ngModel)]="soporteForm.asunto"
                         name="soporte_asunto"
                         maxlength="150"
                         required
                         placeholder="Ejemplo: consulta sobre mi membresía">
                </label>
                <label>Mensaje
                  <textarea [(ngModel)]="soporteForm.mensaje"
                            name="soporte_mensaje"
                            minlength="5"
                            maxlength="2000"
                            required
                            placeholder="Explica brevemente qué necesitas..."></textarea>
                  <small>{{soporteForm.mensaje.length}} / 2000 caracteres</small>
                </label>
                <p class="mg-support-compose-hint" role="status">
                  {{consultaSoporteLista ? 'Tu mensaje está listo. Al enviarlo quedará en Mis consultas.' : 'Completa el asunto y escribe al menos 5 caracteres para continuar.'}}
                </p>
                <button type="submit" class="mg-support-send"
                  [disabled]="enviandoSoporte || !consultaSoporteLista">
                  <span>{{enviandoSoporte ? 'Guardando consulta…' : 'Enviar mi consulta'}}</span><b aria-hidden="true">→</b>
                </button>
              </form>
            </article>

            <article class="support-tracking-card">
              <div class="support-card-head">
                <div><span>PASO 3 · REVISA RESPUESTAS</span><h2>Mis consultas</h2><p>{{soportePendientes}} pendiente(s) · {{soporteRespondidos}} respondida(s)</p></div>
                <button type="button" (click)="cargarSoporte()" [disabled]="cargando" aria-label="Actualizar mis consultas" title="Actualizar consultas">↻</button>
              </div>

              <div class="mg-support-history-toolbar" aria-label="Filtrar consultas guardadas">
                <div class="mg-support-history-tabs" role="group" aria-label="Estado de las consultas">
                  <button type="button" [class.active]="filtroConsultas==='todas'"
                    [attr.aria-pressed]="filtroConsultas==='todas'"
                    (click)="filtroConsultas='todas'">Todas <b>{{soporte.length}}</b></button>
                  <button type="button" [class.active]="filtroConsultas==='pendientes'"
                    [attr.aria-pressed]="filtroConsultas==='pendientes'"
                    (click)="filtroConsultas='pendientes'">Por responder <b>{{soportePendientes}}</b></button>
                  <button type="button" [class.active]="filtroConsultas==='respondidas'"
                    [attr.aria-pressed]="filtroConsultas==='respondidas'"
                    (click)="filtroConsultas='respondidas'">Respondidas <b>{{soporteRespondidos}}</b></button>
                </div>
                <span>{{soporteRespondidos}} respondidas</span>
              </div>

              <div class="client-support-list support-list-v2" aria-live="polite">
                <article *ngFor="let s of consultasVisibles" [class.support-answered]="s.estado!=='Pendiente' || !!s.respuesta">
                  <div class="support-item-top">
                    <span [class.done]="s.estado!=='Pendiente' || !!s.respuesta">{{s.respuesta ? 'Respondida' : s.estado}}</span>
                    <small>{{fecha(s.fecha)}}</small>
                  </div>

                  <div class="support-item-kind" *ngIf="esSolicitudRutina(s)">
                    <span>🏋</span><b>SOLICITUD DE RUTINA</b>
                  </div>

                  <h3>{{s.asunto}}</h3>
                  <details class="mg-support-sent-message">
                    <summary>Ver mensaje que enviaste <span aria-hidden="true">⌄</span></summary>
                    <p>{{s.mensaje}}</p>
                  </details>
                  <div class="mg-support-request-progress" role="status">
                    <span [class.done]="true"><i aria-hidden="true">✓</i> Enviada</span>
                    <span [class.done]="s.estado!=='Pendiente' || !!s.respuesta"><i aria-hidden="true">{{s.estado!=='Pendiente' || !!s.respuesta ? '✓' : '·'}}</i> Revisada</span>
                    <span [class.done]="!!s.respuesta"><i aria-hidden="true">{{s.respuesta ? '✓' : '·'}}</i> Respondida</span>
                  </div>

                  <div class="client-support-answer" *ngIf="s.respuesta">
                    <span>RESPUESTA DEL GIMNASIO</span>
                    <p>{{s.respuesta}}</p>
                    <small>{{fecha(s.fecha_respuesta)}}</small>
                    <button *ngIf="esSolicitudRutina(s)" class="mg-support-see-routine" type="button" (click)="navegar.emit('rutinas')">
                      Revisar mis rutinas <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </article>

                <div class="client-empty-block support-empty-v2" *ngIf="!consultasVisibles.length">
                  <span>{{filtroConsultas==='pendientes' ? '✓' : '?'}}</span>
                  <b>{{filtroConsultas==='pendientes' ? 'No tienes consultas pendientes' : (filtroConsultas==='respondidas' ? 'Todavía no tienes respuestas' : 'Aún no tienes consultas')}}</b>
                  <p>{{filtroConsultas==='pendientes' ? 'Las consultas respondidas permanecen guardadas en el historial.' : (filtroConsultas==='respondidas' ? 'El personal responderá aquí tus consultas guardadas.' : 'Elige un tema, escribe tu mensaje y envíalo al gimnasio.')}}</p>
                  <button type="button" *ngIf="filtroConsultas!=='todas'" class="mg-support-show-all"
                    (click)="filtroConsultas='todas'">Ver todas las consultas</button>
                </div>
              </div>
            </article>
          </section>

          <details class="mg-support-contact-details">
            <summary>
              <span class="mg-support-contact-icon" aria-hidden="true">☎</span>
              <span class="mg-support-contact-heading">
                <small>INFORMACIÓN DEL GIMNASIO</small>
                <strong>Contacto, ubicación y horario</strong>
                <span>Consulta los datos de atención cuando los necesites.</span>
              </span>
              <span class="mg-support-contact-open">Ver información <span aria-hidden="true">⌄</span></span>
              <span class="mg-support-contact-close">Ocultar información <span aria-hidden="true">⌃</span></span>
            </summary>
            <section class="client-support-contact-strip support-contact-v2" aria-label="Contacto del gimnasio">
            <article><span>☎</span><div><small>CONTACTO DIRECTO</small><b>{{gymInfo?.telefono || '939398148'}}</b><p>Personal de Mallqui Gym</p></div></article>
            <article><span>⌖</span><div><small>UBICACIÓN</small><b>{{gymInfo?.direccion || 'Jr. Los Laureles Mz 17 Lt 18'}}</b><p>{{gymInfo?.referencia || 'Referencia: Plaza de Laura Bosso'}}</p></div></article>
            <article><span>◷</span><div><small>HORARIO</small><b>Atención semanal</b><p>{{gymInfo?.horario_detalle || 'Consulta el horario de atención de Mallqui Gym.'}}</p></div></article>
            </section>
          </details>

        </section>
      </ng-container>
    </section>

    <ng-template #loadingTpl>
      <div class="client-extra-loading"><span></span><b>Cargando información...</b></div>
    </ng-template>
  `,
  styles: [`
    :host{display:block}
    .calendar-v4{display:grid;gap:18px;padding:10px 0 34px}
    .calendar-v4-head{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(300px,.6fr);gap:0;min-height:270px;background:#0d1217;border:1px solid #252d33;overflow:hidden;color:#fff}
    .calendar-v4-copy{padding:38px 42px;display:flex;flex-direction:column;justify-content:center;background:linear-gradient(110deg,#0d1217 0%,#10171d 72%,#131b21 100%)}
    .calendar-v4-copy>span{display:flex;align-items:center;gap:8px;color:#FF6B81;font-size:12px;font-weight:950;letter-spacing:1.4px}
    .calendar-v4-copy>span i{width:7px;height:7px;border-radius:50%;background:#F0445E;box-shadow:0 0 0 5px rgba(240,68,94,.10)}
    .calendar-v4-copy h1{margin:12px 0 7px;font-size:38px;line-height:1.02;letter-spacing:-1.3px;color:#fff}
    .calendar-v4-copy p{max-width:720px;margin:0;color:#98a3aa;font-size:12px;line-height:1.65}
    .calendar-v4-copy>div{display:flex;gap:9px;margin-top:22px;flex-wrap:wrap}
    .calendar-v4-primary,.calendar-v4-secondary{min-height:40px;padding:0 15px;border:1px solid #303840;font-size:12px;font-weight:950;letter-spacing:.45px;cursor:pointer}
    .calendar-v4-primary{border-color:#F0445E;background:#F0445E;color:#fff}
    .calendar-v4-secondary{background:#12181d;color:#d8dde0}
    .calendar-v4-next{padding:30px;display:grid;align-content:center;grid-template-columns:74px minmax(0,1fr);gap:16px;background:#121a21;border-left:1px solid #252d33;position:relative}
    .calendar-v4-next>small{grid-column:1/-1;color:#ff6178;font-size:12px;font-weight:950;letter-spacing:1.3px}
    .calendar-v4-next-date{width:68px;height:76px;display:grid;place-items:center;background:#fff;color:#112437;align-content:center}
    .calendar-v4-next-date strong{font-size:30px;line-height:1}.calendar-v4-next-date span{margin-top:5px;font-size:12px;font-weight:900;text-transform:uppercase}
    .calendar-v4-next-copy{min-width:0}.calendar-v4-next-copy b{display:block;color:#fff;font-size:18px}.calendar-v4-next-copy p{margin:6px 0 0;color:#aab3b8;font-size:12px;line-height:1.45}
    .calendar-v4-next-copy em{display:block;margin-top:7px;color:#ff8a9b;font-size:12px;font-style:normal}
    .calendar-v4-next-copy button{margin-top:12px;min-height:34px;padding:0 11px;border:1px solid #F0445E;background:transparent;color:#FF6B81;font-size:12px;font-weight:950;cursor:pointer}
    .calendar-v4-next.empty{display:flex;flex-direction:column;justify-content:center}.calendar-v4-next.empty>b{font-size:20px}.calendar-v4-next.empty>p{color:#8f999f;font-size:12px}
    .calendar-v4-recommended{border:1px solid #dfe5e9;background:#fff;padding:24px;color:#112437}
    .calendar-v4-recommended>header{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;padding-bottom:16px;border-bottom:1px solid #edf0f2}
    .calendar-v4-recommended>header span,.calendar-v4-month>header span,.calendar-v4-agenda>header span,.calendar-v4-upcoming>header span{display:block;color:#F0445E;font-size:12px;font-weight:950;letter-spacing:1.25px}
    .calendar-v4-recommended>header h2,.calendar-v4-month>header h2,.calendar-v4-agenda>header h2,.calendar-v4-upcoming>header h2{margin:5px 0 0;color:#102941;font-size:23px}
    .calendar-v4-recommended>header p,.calendar-v4-upcoming>header p{margin:5px 0 0;color:#768796;font-size:12px}
    .calendar-v4-recommended>header>b{padding:8px 10px;background:#fff2f4;color:#d92d49;font-size:12px}
    .calendar-v4-recommend-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:17px}
    .calendar-v4-recommend-grid article{display:grid;grid-template-columns:66px minmax(0,1fr);gap:12px;padding:14px;border:1px solid #e5eaee;background:#fbfcfd;min-height:148px}
    .calendar-v4-rec-date{display:flex;flex-direction:column;align-items:center;justify-content:center;background:#102b46;color:#fff;min-height:86px}
    .calendar-v4-rec-date strong{font-size:27px;line-height:1}.calendar-v4-rec-date span{margin-top:4px;font-size:12px;font-weight:900;text-transform:uppercase}.calendar-v4-rec-date small{margin-top:8px;color:#b8cad9;font-size:12px;text-transform:capitalize}
    .calendar-v4-rec-copy span{color:#F0445E;font-size:12px;font-weight:950;letter-spacing:.8px}.calendar-v4-rec-copy h3{margin:5px 0 4px;font-size:14px}.calendar-v4-rec-copy p{margin:0;color:#52697b;font-size:12px}.calendar-v4-rec-copy small{display:block;margin-top:6px;color:#7b8b98;font-size:12px;line-height:1.4}.calendar-v4-rec-copy em{display:block;margin-top:5px;color:#1b8a5a;font-size:12px;font-style:normal;font-weight:800}
    .calendar-v4-recommend-grid article>button{grid-column:1/-1;min-height:34px;border:0;background:#F0445E;color:#fff;font-size:12px;font-weight:950;cursor:pointer}
    .calendar-v4-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-left:1px solid #e1e6ea;border-top:1px solid #e1e6ea}
    .calendar-v4-stats article{display:grid;grid-template-columns:42px 1fr;gap:11px;align-items:center;padding:15px 17px;background:#fff;border-right:1px solid #e1e6ea;border-bottom:1px solid #e1e6ea}
    .calendar-v4-stats article>span{width:38px;height:38px;display:grid;place-items:center;background:#f4f7f9;color:#F0445E;font-size:15px}
    .calendar-v4-stats small{display:block;color:#84929e;font-size:12px;font-weight:950;letter-spacing:.9px}.calendar-v4-stats b{display:inline-block;margin-top:2px;color:#102941;font-size:23px}.calendar-v4-stats p{margin:0;color:#8c99a4;font-size:12px}
    .calendar-v4-workspace{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(310px,.55fr);gap:16px}
    .calendar-v4-month,.calendar-v4-agenda,.calendar-v4-upcoming{border:1px solid #dfe5e9;background:#fff;color:#112437}
    .calendar-v4-month{padding:22px}.calendar-v4-month>header,.calendar-v4-agenda>header,.calendar-v4-upcoming>header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:14px;border-bottom:1px solid #edf0f2}
    .calendar-v4-nav{display:flex;gap:6px}.calendar-v4-nav button{width:34px;height:32px;border:1px solid #dfe5e9;background:#fff;color:#24425d;font-size:12px;font-weight:900;cursor:pointer}.calendar-v4-nav button:nth-child(2){width:auto;padding:0 11px;font-size:12px}
    .calendar-v4-day{min-height:72px!important;background:#fff!important}.calendar-v4-day.today{background:#fff4f6!important}.calendar-v4-day.today>span{background:#F0445E!important;color:#fff!important}
    .calendar-day-dots i.recommended,.calendar-v4-legend i.recommended{background:#8b5cf6!important}.agenda-event-icon.recommended,.calendar-selected-icon.recommended{background:#f0eaff!important;color:#7449dd!important}
    .calendar-v4-legend{display:flex;gap:15px;flex-wrap:wrap;padding-top:14px;color:#7b8995;font-size:12px}.calendar-v4-legend span{display:flex;align-items:center;gap:6px}.calendar-v4-legend i{width:7px;height:7px;border-radius:50%;background:#2f7ee6}.calendar-v4-legend i.home{background:#F0445E}.calendar-v4-legend i.membership{background:#d49a26}
    .calendar-v4-agenda{padding:20px;align-self:start}.calendar-v4-agenda>header>b{width:30px;height:30px;display:grid;place-items:center;background:#102b46;color:#fff;font-size:12px}
    .calendar-v4-reserve-detail{width:100%;margin-top:12px;min-height:36px;border:0;background:#F0445E;color:#fff;font-size:12px;font-weight:950;cursor:pointer}
    .calendar-v4-upcoming{padding:22px}.calendar-v4-upcoming>header>button{min-height:34px;padding:0 11px;border:1px solid #dfe5e9;background:#fff;color:#24425d;font-size:12px;font-weight:900;cursor:pointer}
    .calendar-v4-list{display:grid;margin-top:12px}.calendar-v4-list article{display:grid;grid-template-columns:58px minmax(0,1fr) 90px 82px;gap:12px;align-items:center;padding:12px 4px;border-bottom:1px solid #edf0f2}.calendar-v4-list article.recommended{background:#fcfaff}.calendar-v4-list-copy small{color:#F0445E;font-size:12px;font-weight:950;letter-spacing:.8px}.calendar-v4-list-copy b{display:block;margin-top:3px;color:#102941;font-size:12px}.calendar-v4-list-copy p{margin:3px 0 0;color:#6f8190;font-size:12px}.calendar-v4-list-copy em{display:block;margin-top:3px;color:#8b5cf6;font-size:12px;font-style:normal}
    .calendar-v4-list article>button{min-height:31px;border:1px solid #dfe5e9;background:#fff;color:#24425d;font-size:12px;font-weight:900;cursor:pointer}.calendar-v4-list article.recommended>button{border-color:#F0445E;background:#F0445E;color:#fff}
    @media(max-width:1100px){.calendar-v4-recommend-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.calendar-v4-head{grid-template-columns:1fr}.calendar-v4-next{border-left:0;border-top:1px solid #252d33}.calendar-v4-workspace{grid-template-columns:1fr}.calendar-v4-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:650px){.calendar-v4-copy{padding:25px 20px}.calendar-v4-copy h1{font-size:31px}.calendar-v4-recommend-grid{grid-template-columns:1fr}.calendar-v4-stats{grid-template-columns:1fr 1fr}.calendar-v4-month{padding:12px}.calendar-v4-day{min-height:54px!important}.calendar-v4-list article{grid-template-columns:52px minmax(0,1fr) 72px}.calendar-v4-list article>.client-event-day{display:none}.calendar-v4-recommended{padding:16px}}
    .support-center-v2{display:grid;gap:18px}
    .support-center-hero{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;align-items:end!important;gap:24px!important}
    .support-hero-stats{display:grid;grid-template-columns:repeat(3,92px);gap:8px;position:relative;z-index:3}
    .support-hero-stats article{min-height:72px;padding:12px;border:1px solid rgba(255,255,255,.14);background:rgba(8,13,17,.48);backdrop-filter:blur(8px)}
    .support-hero-stats small{display:block;color:#F0445E;font-size:12px;font-weight:950;letter-spacing:1px}
    .support-hero-stats b{display:block;margin-top:6px;color:#fff;font-size:22px}
    .support-quick-help,.support-compose-card,.support-tracking-card{border:1px solid #252c31;background:#0d1114;color:#fff}
    .support-quick-help{padding:24px}
    .support-section-head,.support-card-head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px}
    .support-section-head span,.support-card-head>div>span{display:block;color:#F0445E;font-size:12px;font-weight:950;letter-spacing:1.4px}
    .support-section-head h2,.support-card-head h2{margin:6px 0 0;color:#fff;font-size:24px;letter-spacing:-.5px}
    .support-section-head p,.support-card-head p{margin:4px 0 0;color:#818c93;font-size:12px}
    .support-quick-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;margin-top:18px;border-top:1px solid #272e33;border-left:1px solid #272e33}
    .support-quick-grid button{min-height:86px;display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:10px;align-items:center;padding:14px;border:0;border-right:1px solid #272e33;border-bottom:1px solid #272e33;background:#101519;color:#fff;text-align:left;cursor:pointer}
    .support-quick-grid button:hover{background:#151b20}
    .support-quick-grid button>span{width:32px;height:32px;display:grid;place-items:center;border:1px solid rgba(240,68,94,.3);background:rgba(240,68,94,.07);color:#F0445E}
    .support-quick-grid b{display:block;font-size:12px}.support-quick-grid small{display:block;margin-top:3px;color:#7e8990;font-size:12px}.support-quick-grid em{font-style:normal;color:#F0445E}
    .support-contact-v2 article{border-radius:0!important;border-color:#272e33!important;background:#101519!important}
    .support-contact-v2 article>span{border-radius:0!important;background:#171d22!important;color:#F0445E!important}
    .support-contact-v2 b{color:#fff!important}.support-contact-v2 p{color:#7f8990!important}
    .support-workspace{display:grid;grid-template-columns:minmax(360px,.78fr) minmax(0,1.22fr);gap:16px}
    .support-compose-card,.support-tracking-card{padding:22px}
    .support-compose-card{align-self:start!important;height:auto!important;min-height:0!important}
    .support-card-head{align-items:flex-start;padding-bottom:16px;border-bottom:1px solid #272e33}
    .support-card-head>b{padding:7px 9px;border:1px solid rgba(240,68,94,.28);background:rgba(240,68,94,.07);color:#FF9CAF;font-size:12px;text-transform:uppercase}
    .support-card-head>button{width:38px;height:38px;border:1px solid #30373c;background:#141a1f;color:#fff;cursor:pointer}
    .support-form-v2{display:grid;gap:14px;margin-top:18px}
    .support-form-v2 label{display:grid;gap:7px;color:#d6dde1!important;font-size:12px;font-weight:850}
    .support-form-v2 input,.support-form-v2 textarea{
      width:100%!important;
      box-sizing:border-box!important;
      border:1px solid #343c42!important;
      border-radius:0!important;
      background:#11171b!important;
      color:#f4f7f8!important;
      font:inherit!important;
      padding:13px!important;
      box-shadow:none!important
    }
    .support-form-v2 input{min-height:48px!important}
    .support-form-v2 textarea{min-height:132px!important;resize:vertical!important}
    .support-form-v2 input::placeholder,.support-form-v2 textarea::placeholder{color:#717c83!important;opacity:1!important}
    .support-form-v2 input:focus,.support-form-v2 textarea:focus{
      outline:none!important;
      border-color:#F0445E!important;
      background:#151b20!important;
      box-shadow:0 0 0 2px rgba(240,68,94,.08)!important
    }
    .support-form-v2 label>small{justify-self:end;color:#667178;font-size:12px}
    .support-form-v2>button{
      min-height:48px!important;
      display:flex!important;
      align-items:center!important;
      justify-content:space-between!important;
      padding:0 16px!important;
      border:1px solid #F0445E!important;
      border-radius:0!important;
      background:#F0445E!important;
      color:#211116!important;
      font-size:14px!important;
      font-weight:850!important;
      cursor:pointer!important;
      box-shadow:none!important
    }
    .support-form-v2>button:disabled{opacity:.6;cursor:wait}
    .support-status-legend{display:flex;gap:14px;padding:12px 0;color:#7f8990;font-size:12px}
    .support-status-legend span{display:flex;align-items:center;gap:6px}.support-status-legend i{width:7px;height:7px;border-radius:50%;background:#f0ad4e}.support-status-legend i.answered{background:#dd7387}
    .support-list-v2{display:grid;gap:13px;max-height:none;overflow:visible;padding-right:0}
    .support-list-v2>article{padding:17px;border:1px solid #48565d;border-radius:13px;background:#222c31;min-width:0;overflow-wrap:anywhere}
    .support-list-v2>article.support-answered{border-left:3px solid #dd7387}
    .support-item-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
    .support-item-top>span{padding:5px 7px;background:rgba(240,173,78,.10);color:#e7b45f;font-size:12px;font-weight:950;text-transform:uppercase}
    .support-item-top>span.done{background:rgba(240,68,94,.09);color:#FF9CAF}
    .support-item-top small{color:#758087;font-size:12px}
    .support-item-kind{display:flex;align-items:center;gap:7px;margin-top:12px;color:#F0445E}.support-item-kind b{font-size:12px;letter-spacing:1px}
    .support-list-v2 h3{margin:9px 0;color:#fff;font-size:16px;line-height:1.35}.support-list-v2>article>p{margin:0;color:#d6dfe1;font-size:14px;line-height:1.55;overflow-wrap:anywhere}
    .support-flow{display:grid;grid-template-columns:auto 1fr auto 1fr auto;align-items:center;gap:7px;margin-top:14px;padding-top:12px;border-top:1px solid #262d32}
    .support-flow>span{width:26px;height:26px;display:grid;place-items:center;border:1px solid #333b41;color:#6f7a81;font-size:12px;font-weight:900}
    .support-flow>span.done{border-color:rgba(240,68,94,.38);color:#FF9CAF;background:rgba(240,68,94,.05)}
    .support-flow>span small{display:none}.support-flow>i{height:1px;background:#30373c}
    .client-support-answer{margin-top:14px;padding:13px;border:1px solid rgba(240,68,94,.28);background:rgba(240,68,94,.05)}
    .client-support-answer>span,.client-support-answer>b{display:block;color:#FF9CAF;font-size:12px;font-weight:950;letter-spacing:1px}
    .client-support-answer p{margin:7px 0;color:#d4dadd!important;font-size:12px!important;line-height:1.5}.client-support-answer small{color:#7d888e;font-size:12px}
    .support-empty-v2{padding:36px 18px!important;border:1px dashed #343c42!important;background:#11171b!important;text-align:center}.support-empty-v2>span{display:block;margin:auto auto 10px;width:34px;height:34px;line-height:34px;border:1px solid #333c42;color:#F0445E}

    /* Identidad visual de soporte: la paleta roja del portal del socio.
       Sólo afecta a Ayuda y soporte; los mensajes de error reales conservan su semántica. */
    .support-center-v2{--support-lime:#F0445E;--support-ink:#211116;--support-card:#221c23;--support-line:#6e414d;color:#fff4f6}
    .support-center-v2 .support-center-hero{border:1px solid var(--support-line)!important;border-radius:17px!important;overflow:hidden}
    .support-center-v2 .support-center-hero>div:first-child>span{color:var(--support-lime)!important}
    .support-center-v2 .support-hero-stats small{color:var(--support-lime)!important}
    .support-center-v2 .support-quick-help,
    .support-center-v2 .support-compose-card,
    .support-center-v2 .support-tracking-card{
      border:1px solid var(--support-line)!important;border-radius:16px!important;
      background:#211b23!important;box-shadow:none!important;min-width:0!important;
    }
    .support-center-v2 .support-quick-help{display:block!important;padding:24px!important}
    .support-center-v2 .support-section-head>div>span,
    .support-center-v2 .support-card-head>div>span{color:var(--support-lime)!important;font-size:12px!important}
    .support-center-v2 .support-section-head p,
    .support-center-v2 .support-card-head p{color:#ead6dc!important;font-size:14px!important;line-height:1.5!important}
    .support-center-v2 .support-quick-grid{
      display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;
      gap:12px!important;margin-top:20px!important;border:0!important;
    }
    .support-center-v2 .support-quick-grid>button{
      box-sizing:border-box!important;display:grid!important;grid-template-columns:42px minmax(0,1fr) 20px!important;
      min-width:0!important;min-height:91px!important;gap:12px!important;
      padding:15px!important;border:1px solid #68404b!important;border-radius:12px!important;
      background:#2b2028!important;color:#fff4f6!important;text-align:left!important;
      cursor:pointer!important;transition:background .16s,border-color .16s!important;
    }
    .support-center-v2 .support-quick-grid>button:is(:hover,:focus-visible){
      background:#3b2430!important;border-color:var(--support-lime)!important;
    }
    .support-center-v2 .support-quick-grid>button:focus-visible,
    .support-center-v2 .support-form-v2>button:focus-visible{
      outline:3px solid #ffe1e7!important;outline-offset:2px!important;
    }
    .support-center-v2 .support-quick-grid>button>span{
      box-sizing:border-box!important;display:grid!important;place-items:center!important;
      width:40px!important;height:40px!important;flex:none!important;font-size:22px!important;
      border-radius:10px!important;border:1px solid #ad6374!important;
      background:#452633!important;color:var(--support-lime)!important;
    }
    .support-center-v2 .support-quick-grid>button b{color:#fff!important;font-size:14px!important;line-height:1.35!important}
    .support-center-v2 .support-quick-grid>button small{
      color:#dfcdd3!important;font-size:12px!important;line-height:1.45!important;white-space:normal!important;
    }
    .support-center-v2 .support-quick-grid>button em{color:var(--support-lime)!important;font-size:18px!important}
    .support-center-v2 .support-contact-v2 article{
      min-width:0!important;background:#2b212a!important;
      border:1px solid var(--support-line)!important;border-radius:12px!important;
    }
    .support-center-v2 .support-contact-v2 article>span{
      display:grid!important;place-items:center!important;min-width:42px!important;height:42px!important;
      background:#472733!important;border:1px solid #a05d70!important;
      color:var(--support-lime)!important;border-radius:11px!important;
    }
    .support-center-v2 .support-contact-v2 article small{color:var(--support-lime)!important}
    .support-center-v2 .support-contact-v2 article p{color:#e4d3d9!important}
    .support-center-v2 .support-card-head>b{
      color:#ffd1da!important;background:#4c2937!important;
      border:1px solid #a35d71!important;border-radius:999px!important;
    }
    .support-center-v2 .support-form-v2 label{color:#fff1f4!important;font-size:14px!important}
    .support-center-v2 .support-form-v2 :is(input,textarea){
      border:1px solid #93606e!important;border-radius:10px!important;
      background:#19161a!important;color:#fff!important;
      font-size:15px!important;line-height:1.5!important;
    }
    .support-center-v2 .support-form-v2 :is(input,textarea):focus{
      border-color:var(--support-lime)!important;
      background:#291b24!important;box-shadow:0 0 0 3px rgba(240,68,94,.12)!important;
    }
    .support-center-v2 .support-form-v2>button{
      background:var(--support-lime)!important;border-color:var(--support-lime)!important;
      color:var(--support-ink)!important;border-radius:11px!important;
      font-size:15px!important;min-height:49px!important;
    }
    .support-center-v2 .support-list-v2>article{
      border:1px solid #68404b!important;background:#2b2128!important;border-radius:12px!important;
    }
    .support-center-v2 .support-item-kind{color:var(--support-lime)!important}
    .support-center-v2 .support-empty-v2>span{color:var(--support-lime)!important}
    .support-center-v2 .support-list-v2 h3{font-size:16px!important;line-height:1.4!important}
    .support-center-v2 .support-list-v2>article>p,
    .support-center-v2 .client-support-answer p{font-size:14px!important;line-height:1.6!important}
    @media(max-width:1000px){.support-center-v2 .support-quick-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
    @media(max-width:650px){
      .support-center-v2 .support-quick-grid{grid-template-columns:1fr!important}
      .support-center-v2 .support-quick-help,
      .support-center-v2 .support-compose-card,
      .support-center-v2 .support-tracking-card{padding:16px!important}
      .support-center-v2 .support-workspace{grid-template-columns:1fr!important}
    }

    /* UX Mallqui Gym · Ayuda del socio: único acento rojo, contenido primero. */
    .support-center-v2{
      --support-lime:#F0445E!important;--support-line:#53616a!important;
      --support-ink:#11191d!important;--support-card:#242e33!important;
      display:grid!important;gap:18px!important;background:transparent!important;
      color:#f8f5f7!important;
    }
    .support-center-v2 .support-quick-help,
    .support-center-v2 .support-compose-card,
    .support-center-v2 .support-tracking-card{
      background:linear-gradient(140deg,#273237,#1c272d)!important;
      border:1px solid #55666c!important;border-radius:16px!important;
      box-shadow:none!important;min-width:0!important;
    }
    .support-center-v2 .support-quick-help{padding:24px!important}
    .support-center-v2 .support-section-head{
      align-items:flex-start!important;gap:10px 24px!important;
      flex-wrap:wrap!important;
    }
    .support-center-v2 .support-section-head h2{font-size:clamp(22px,2vw,29px)!important;line-height:1.2!important}
    .support-center-v2 .support-section-head p{
      color:#e5d5dc!important;font-size:14px!important;max-width:510px!important;
    }
    .support-center-v2 .support-quick-grid{
      display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;
      gap:12px!important;margin-top:20px!important;
      border:0!important;
    }
    .support-center-v2 .support-quick-grid>button{
      background:#2a2029!important;border:1px solid #68404b!important;
      border-radius:12px!important;min-width:0!important;
      padding:16px!important;min-height:96px!important;
      grid-template-columns:42px minmax(0,1fr) 19px!important;
      box-shadow:none!important;text-align:left!important;
    }
    .support-center-v2 .support-quick-grid>button:is(:hover,:focus-visible){
      background:#38242d!important;border-color:#F0445E!important;
    }
    .support-center-v2 .support-quick-grid>button:focus-visible{
      outline:3px solid #ff9cac!important;outline-offset:2px!important;
    }
    .support-center-v2 .support-quick-grid>button>span{
      width:40px!important;height:40px!important;display:grid!important;place-items:center!important;
      background:#512a36!important;border:1px solid #a5596e!important;
      color:#FF6B81!important;border-radius:10px!important;font-size:20px!important;
    }
    .support-center-v2 .support-quick-grid>button b{
      color:#fff!important;font-size:15px!important;line-height:1.35!important;
    }
    .support-center-v2 .support-quick-grid>button small{
      color:#e2d3d9!important;font-size:13px!important;line-height:1.45!important;
    }
    .support-center-v2 .support-quick-grid>button em{color:#ff7189!important}
    .support-center-v2 .support-workspace{
      display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
      gap:16px!important;align-items:start!important;
    }
    .support-center-v2 .support-workspace>*{min-width:0!important;}
    .support-center-v2 .support-card-head>div>span{color:#FF6B81!important}
    .support-center-v2 .support-card-head h2{font-size:22px!important}
    .support-center-v2 .support-card-head p{
      color:#e1d0d7!important;font-size:14px!important;line-height:1.45!important;
    }
    .support-center-v2 .support-card-head>button{
      min-width:44px!important;min-height:44px!important;
      background:#3c2731!important;color:#fff!important;
      border:1px solid #865060!important;border-radius:11px!important;
      font-size:22px!important;
    }
    .support-center-v2 .support-form-v2 label{
      color:#f5e9ed!important;font-size:14px!important;line-height:1.4!important;
    }
    .support-center-v2 .support-form-v2 input,
    .support-center-v2 .support-form-v2 textarea{
      background:#17151a!important;border:1px solid #8b5363!important;
      border-radius:10px!important;color:#fff!important;
      font-size:15px!important;line-height:1.5!important;
      min-height:48px!important;
    }
    .support-center-v2 .support-form-v2 textarea{min-height:130px!important}
    .support-center-v2 .support-form-v2>button{
      min-height:50px!important;background:#F0445E!important;
      color:#251319!important;border-radius:11px!important;
      font-size:16px!important;font-weight:800!important;
    }
    .support-center-v2 .support-form-v2>button>span,
    .support-center-v2 .support-form-v2>button>b{color:#251319!important}
    .support-center-v2 .support-list-v2>article{
      background:#293338!important;border:1px solid #55666c!important;
      border-radius:11px!important;
    }
    .support-center-v2 .support-list-v2>article>p{
      font-size:14px!important;color:#e2d3d8!important;line-height:1.6!important;
    }
    .support-center-v2 .support-item-kind{color:#ff8294!important}
    .support-center-v2 .support-contact-v2{
      display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px!important;
    }
    .support-center-v2 .support-contact-v2 article{
      min-width:0!important;background:#211b22!important;
      border:1px solid #5e3a45!important;border-radius:13px!important;
      padding:18px!important;
    }
    .support-center-v2 .support-contact-v2 article>span{
      background:#4a2934!important;color:#FF6B81!important;
      border-color:#9b596c!important;border-radius:9px!important;
    }
    .support-center-v2 .support-contact-v2 small{color:#ff91a0!important}
    .support-center-v2 .support-contact-v2 b{overflow-wrap:anywhere!important;font-size:15px!important}
    .support-center-v2 .support-contact-v2 p{color:#ddcbd3!important;font-size:13px!important}
    @media(max-width:1020px){
      .support-center-v2 .support-quick-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}
      .support-center-v2 .support-workspace{grid-template-columns:1fr!important}
      .support-center-v2 .support-contact-v2{grid-template-columns:repeat(2,minmax(0,1fr))!important}
    }
    @media(max-width:650px){
      .support-center-v2 .support-quick-help{padding:18px!important}
      .support-center-v2 .support-quick-grid{grid-template-columns:1fr!important}
      .support-center-v2 .support-quick-grid>button{min-height:80px!important}
      .support-center-v2 .support-contact-v2{grid-template-columns:1fr!important}
      .support-center-v2 .support-compose-card,
      .support-center-v2 .support-tracking-card{padding:17px!important}
    }
    .club-access-v2{display:grid;gap:18px}
    .club-access-grid{display:grid;grid-template-columns:minmax(360px,.75fr) minmax(0,1.25fr);gap:16px}
    .club-card-v2{border-radius:0!important;border:1px solid #2a3136!important;box-shadow:none!important}
    .club-access-side{padding:24px;border:1px solid #2a3136;background:#0d1114;color:#fff}
    .club-access-side-head>span{display:block;color:#F0445E;font-size:12px;font-weight:950;letter-spacing:1.4px}
    .club-access-side-head h2{margin:7px 0 6px;color:#fff;font-size:27px;letter-spacing:-.6px}
    .club-access-side-head p{margin:0;color:#8a959c;font-size:12px;line-height:1.55}
    .club-access-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:20px;border-top:1px solid #272e33;border-left:1px solid #272e33}
    .club-access-kpis article{min-height:86px;padding:14px;border-right:1px solid #272e33;border-bottom:1px solid #272e33;background:#101519}
    .club-access-kpis small{display:block;color:#FF6B81;font-size:12px;font-weight:950;letter-spacing:1px}
    .club-access-kpis b{display:block;margin-top:6px;color:#fff;font-size:13px}
    .club-access-steps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:16px;border-top:1px solid #272e33;border-left:1px solid #272e33}
    .club-access-steps>div{display:grid;grid-template-columns:30px 1fr;gap:9px;min-height:80px;padding:13px;border-right:1px solid #272e33;border-bottom:1px solid #272e33;background:#101519}
    .club-access-steps>div>span{width:28px;height:28px;display:grid;place-items:center;border:1px solid rgba(240,68,94,.3);background:rgba(240,68,94,.07);color:#F0445E;font-size:12px;font-weight:950}
    .club-access-steps p{margin:0}.club-access-steps b{display:block;color:#fff;font-size:12px}.club-access-steps small{display:block;margin-top:3px;color:#7d888f;font-size:12px}
    .club-access-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px}
    .club-access-actions button{min-height:42px;padding:0 14px;border:1px solid #30373c;background:#141a1f;color:#fff;font-size:12px;font-weight:950;cursor:pointer}
    .club-access-actions button:first-child{border-color:#F0445E;background:#F0445E}
    .club-favorites-v2,.club-feedback-card{padding:22px;border:1px solid #2a3136;background:#0d1114;color:#fff}
    .club-favorites-v2 .client-card-head h2,.club-feedback-card .client-card-head h2{color:#fff!important}
    .club-favorites-v2 .client-card-head span,.club-feedback-card .client-card-head span{color:#F0445E!important}
    .club-favorites-v2 .client-card-head p,.club-feedback-card .client-card-head p{color:#7f8a91!important}
    .club-favorites-v2 .client-favorite-list{margin-top:14px}
    .club-favorites-v2 .client-favorite-list>article{border-radius:0!important;border-color:#2c3439!important;background:#11171b!important;color:#fff!important}
    .club-favorites-v2 .client-favorite-list b{color:#fff!important}.club-favorites-v2 .client-favorite-list small,.club-favorites-v2 .client-favorite-list>article>span{color:#7f8a91!important}
    .club-feedback-v2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
    .club-feedback-card .client-feedback-form{margin-top:16px}
    .club-feedback-card .client-feedback-form label{color:#c7cfd4!important}
    .club-feedback-card .client-feedback-form select,.club-feedback-card .client-feedback-form textarea{border-radius:0!important;border-color:#30373c!important;background:#141a1f!important;color:#fff!important}
    .club-feedback-card .client-feedback-form>button{border-radius:0!important;background:#F0445E!important;color:#fff!important}
    .club-feedback-card .client-opinion-list>article{border-radius:0!important;border-color:#2c3439!important;background:#11171b!important;color:#fff!important}
    .club-feedback-card .client-opinion-list b{color:#fff!important}.club-feedback-card .client-opinion-list p,.club-feedback-card .client-opinion-list small{color:#8a959c!important}
    .club-empty-dark{padding:34px 18px;border:1px dashed #343c42;background:#11171b;text-align:center}
    .club-empty-dark>span{display:block;width:36px;height:36px;line-height:36px;margin:0 auto 10px;border:1px solid #333c42;color:#FF6B81}.club-empty-dark>b{display:block;color:#fff;font-size:12px}.club-empty-dark>p{margin:6px 0 0;color:#7f8a91;font-size:12px}
    @media(max-width:980px){.support-workspace{grid-template-columns:1fr}.support-quick-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.support-center-hero{grid-template-columns:1fr!important}.support-hero-stats{grid-template-columns:repeat(3,minmax(0,1fr));width:100%}.club-access-grid,.club-feedback-v2{grid-template-columns:1fr}}
    @media(max-width:620px){.support-quick-help,.support-compose-card,.support-tracking-card{padding:16px}.support-quick-grid{grid-template-columns:1fr}.support-hero-stats{grid-template-columns:1fr}.support-section-head{align-items:flex-start;flex-direction:column}.support-list-v2{max-height:none}.club-access-side,.club-favorites-v2,.club-feedback-card{padding:16px}.club-access-kpis,.club-access-steps{grid-template-columns:1fr}}
  `]
})
export class ClienteExperienciaComponent implements OnInit, OnChanges, OnDestroy {
  get tieneActividadProgreso():boolean {
    return Number(this.progreso?.mes?.sesiones_casa||0)>0 ||
      Number(this.progreso?.mes?.asistencias_gimnasio||0)>0 ||
      Number(this.progreso?.mes?.minutos_entrenados||0)>0 ||
      Number(this.progreso?.semana?.sesiones_casa||0)>0;
  }
  @Input() modulo = 'progreso';
  @Input() gymInfo: any = {};
  @Output() notificacionesCambio = new EventEmitter<number>();
  @Output() navegar = new EventEmitter<string>();

  cargando = false;
  error = '';
  toast = '';
  progreso: any = null;
  mediciones: any[] = [];
  // Valores visibles en las capturas del usuario. Solo sirven para presentar
  // la referencia cuando la base de datos no contiene ninguna medición.
  // No se envían a MySQL ni se atribuyen al socio autenticado.
  readonly medicionesEjemplo: any[] = [
    { id: -1, fecha: '2026-03-18', peso: 67.8, cintura: 72, grasa: 21.2, brazo: 29.5 },
    { id: -2, fecha: '2026-03-04', peso: 68.5, cintura: 73, grasa: 22.1, brazo: null },
    { id: -3, fecha: '2026-02-18', peso: 69.2, cintura: 74, grasa: 22.8, brazo: null },
    { id: -4, fecha: '2026-02-02', peso: 70.1, cintura: 76, grasa: 23.4, brazo: null }
  ];
  get mostrandoMedicionesEjemplo(): boolean {
    return this.mediciones.length === 0;
  }
  get medicionesVisibles(): any[] {
    return this.mostrandoMedicionesEjemplo ? this.medicionesEjemplo : this.mediciones;
  }
  errorMediciones = '';
  guardandoMedicion = false;
  mostrarFormularioMedicion = false;
  medicionForm: { fecha: string; peso: number | null; cintura: number | null; grasa: number | null; brazo: number | null } = {
    fecha: '', peso: null, cintura: null, grasa: null, brazo: null
  };


  meta: any = { sesiones_semanales: 3, recordatorios: true };
  guardandoMeta = false;
  calendario: any[] = [];
  reservandoClaseRecomendada = 0;
  reservaCalendarioPorConfirmar:any=null;
  favoritaPendienteId = 0;
  marcandoAvisoId = 0;
  marcandoTodosAvisos = false;
  mesCalendario = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  fechaAgenda = new Date();
  eventoSeleccionado: any = null;
  credencial: any = null;
  clasesClub: any[] = [];
  opiniones: any[] = [];
  opinionForm: any = { categoria: 'Servicio', calificacion: 5, comentario: '' };
  guardandoOpinion = false;
  notificaciones: any = { no_leidas: 0, items: [] };
  notificacionesConsultadas = false;
  filtroAvisos: 'todas' | 'no_leidas' = 'todas';
  entrenadorInfo: any = null;
  historial: any = null;
  historialTab: 'casa' | 'gym' | 'reservas' | 'pagos' = 'casa';
  soporte: any[] = [];
  filtroConsultas: 'todas'|'pendientes'|'respondidas' = 'todas';
  soporteForm = { asunto: '', mensaje: '' };
  enviandoSoporte = false;
  categoriaSoporte = '';
  private autoRefreshId: any = null;
  private readonly autoRefreshMs = 30000;
  private onFocus = () => this.sincronizarModuloSilencioso();
  private onVisibility = () => { if (!document.hidden) this.sincronizarModuloSilencioso(); };

  constructor(private api: GymApiService) {}

  ngOnInit(): void {
    this.cargarModulo();
    this.iniciarActualizacionAutomatica();
  }

  ngOnDestroy(): void {
    if (this.autoRefreshId) clearInterval(this.autoRefreshId);
    window.removeEventListener('focus', this.onFocus);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['modulo'] && !changes['modulo'].firstChange) {
      this.cargarModulo();
    }
  }

  private iniciarActualizacionAutomatica(): void {
    if (this.autoRefreshId) clearInterval(this.autoRefreshId);
    this.autoRefreshId = setInterval(() => this.sincronizarModuloSilencioso(), this.autoRefreshMs);
    window.addEventListener('focus', this.onFocus);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  private sincronizarModuloSilencioso(): void {
    if (document.hidden || this.cargando) return;

    if (this.modulo === 'calendario') {
      this.api.calendarioCliente().subscribe({
        next: r => this.calendario = r || [],
        error: () => {}
      });
      return;
    }

    if (this.modulo === 'avisos') {
      this.api.notificacionesCliente().subscribe({
        next: r => {
          this.notificaciones = r || { no_leidas: 0, items: [] };
          this.notificacionesConsultadas = true;
          this.notificacionesCambio.emit(Number(this.notificaciones?.no_leidas || 0));
        },
        error: () => {}
      });
      return;
    }

    if (this.modulo === 'soporte') {
      this.api.soporteCliente().subscribe({
        next: r => this.soporte = r || [],
        error: () => {}
      });
      return;
    }

    if (this.modulo === 'progreso') {
      this.api.progresoCliente().subscribe({ next: r => this.progreso = r, error: () => {} });
      this.api.medicionesCliente().subscribe({ next: r => { this.mediciones = r?.medidas || []; this.errorMediciones = ''; }, error: () => {} });
      this.api.metaCliente().subscribe({
        next: r => this.meta = {
          sesiones_semanales: Number(r?.sesiones_semanales || 3),
          recordatorios: r?.recordatorios !== false
        },
        error: () => {}
      });
      this.api.historialCliente().subscribe({ next: r => this.historial = r, error: () => {} });
      this.api.entrenadorCliente().subscribe({ next: r => this.entrenadorInfo = r, error: () => {} });
      return;
    }

    if (this.modulo === 'club') {
      this.api.credencialCliente().subscribe({ next: r => this.credencial = r, error: () => {} });
      this.api.clasesFavoritasCliente().subscribe({ next: r => this.clasesClub = r || [], error: () => {} });
      this.api.opinionesCliente().subscribe({ next: r => this.opiniones = r || [], error: () => {} });
    }
  }

  private cargarModulo(): void {
    this.error = '';
    if (this.modulo === 'progreso') {
      this.cargarProgreso();
      this.cargarMediciones();
      this.cargarMeta();
      this.cargarEntrenador();
      this.cargarHistorial();
    }
    if (this.modulo === 'calendario') this.cargarCalendario();
    if (this.modulo === 'club') this.cargarClub();
    if (this.modulo === 'avisos') this.cargarNotificaciones();
    if (this.modulo === 'soporte') this.cargarSoporte();
  }

  cargarProgreso(mostrarAviso = false): void {
    this.cargando = true;
    this.api.progresoCliente().subscribe({
      next: r => {
        this.progreso = r;
        this.cargando = false;
        if (mostrarAviso) this.mostrarToast('Progreso actualizado.');
      },
      error: e => {
        // No convertir la falla de MySQL en estadísticas falsas con cero.
        this.error = 'No se pudo actualizar tu progreso. '+this.mensajeError(e);
        this.cargando = false;
      }
    });
  }

  cargarMeta(): void {
    this.api.metaCliente().subscribe({
      next: r => this.meta = {
        sesiones_semanales: Number(r?.sesiones_semanales || 3),
        recordatorios: r?.recordatorios !== false
      },
      error: () => { if (this.modulo === 'progreso') this.error = 'No se pudo verificar la meta semanal guardada.'; }
    });
  }

  seleccionarMetaSesiones(sesiones: number): void {
    this.meta = {
      ...this.meta,
      sesiones_semanales: Math.max(1, Math.min(4, Number(sesiones || 1)))
    };
  }

  actualizarProgresoCompleto(): void {
    this.error = '';
    this.cargarProgreso(true);
    this.cargarMediciones();
    this.cargarMeta();
    this.cargarEntrenador();
    this.cargarHistorial();
  }

  cargarMediciones(): void {
    this.api.medicionesCliente().subscribe({
      next: r => {
        this.mediciones = Array.isArray(r?.medidas) ? r.medidas : [];
        this.errorMediciones = '';
      },
      error: () => {
        this.errorMediciones = 'No se pudieron consultar las mediciones. Puedes volver a intentarlo con «Actualizar datos».';
      }
    });
  }

  get fechaMaximaMedicion(): string {
    const hoy = new Date();
    return [hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, '0'), String(hoy.getDate()).padStart(2, '0')].join('-');
  }

  abrirFormularioMedicion(): void {
    this.mostrarFormularioMedicion = !this.mostrarFormularioMedicion;
    if (this.mostrarFormularioMedicion) {
      this.medicionForm = { fecha: this.fechaMaximaMedicion, peso: null, cintura: null, grasa: null, brazo: null };
      this.errorMediciones = '';
    }
  }

  registrarMedicion(): void {
    if (this.guardandoMedicion) return;
    const campos = ['peso', 'cintura', 'grasa', 'brazo'] as const;
    if (!campos.some(campo => this.medicionForm[campo] !== null && this.medicionForm[campo] !== undefined)) {
      this.errorMediciones = 'Ingresa por lo menos una medida.';
      return;
    }
    if (!this.medicionForm.fecha || this.medicionForm.fecha > this.fechaMaximaMedicion) {
      this.errorMediciones = 'Selecciona una fecha válida que no sea futura.';
      return;
    }
    this.guardandoMedicion = true;
    this.errorMediciones = '';
    this.api.registrarMedicionCliente({ ...this.medicionForm }).subscribe({
      next: r => {
        this.guardandoMedicion = false;
        this.mostrarFormularioMedicion = false;
        this.mostrarToast(r?.mensaje || 'Medición registrada.');
        this.cargarMediciones();
      },
      error: e => {
        this.guardandoMedicion = false;
        this.errorMediciones = this.mensajeError(e);
      }
    });
  }

  get ultimaMedicion(): any | null {
    return this.medicionesVisibles.length ? this.medicionesVisibles[0] : null;
  }

  formatearFechaLargaMedicion(fecha: string): string {
    const partes = String(fecha || '').slice(0, 10).split('-').map(Number);
    if (partes.length !== 3 || !partes.every(Number.isFinite)) return '—';
    return new Date(partes[0], partes[1] - 1, partes[2])
      .toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  formatearFechaMedicion(fecha: string): string {
    if (!fecha) return '—';
    const partes = String(fecha).slice(0, 10).split('-').map(Number);
    const d = partes.length === 3 ? new Date(partes[0], partes[1] - 1, partes[2]) : new Date(fecha);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  variacionFilaMedicion(indice: number): string {
    const actual = this.medicionesVisibles[indice];
    const previo = this.medicionesVisibles[indice + 1];
    if (actual?.peso == null || previo?.peso == null) return '—';
    const cambio = Number(actual.peso) - Number(previo.peso);
    return Number.isFinite(cambio) ? (cambio > 0 ? '+' : '') + cambio.toFixed(1) + ' kg' : '—';
  }

  get mesesPesoGrafico(): Array<{ etiqueta: string; peso: number | null; x: number; y: number | null }> {
    if (this.mostrandoMedicionesEjemplo) {
      // Las capturas proporcionan puntos visuales de octubre a marzo, pero no
      // valores mensuales exactos para octubre-enero. Estas posiciones solo
      // replican la forma de la curva y la diferencia rotulada de -4.8 kg.
      const referencia = [
        { etiqueta: 'Oct', peso: 72.6, y: 56 },
        { etiqueta: 'Nov', peso: 71.6, y: 78 },
        { etiqueta: 'Dic', peso: 70.6, y: 99 },
        { etiqueta: 'Ene', peso: 69.6, y: 121 },
        { etiqueta: 'Feb', peso: 69.2, y: 143 },
        { etiqueta: 'Mar', peso: 67.8, y: 162 }
      ];
      return referencia.map((m, i) => ({ ...m, x: 40 + i * 108 }));
    }
    const fechaUltima = this.mediciones[0]?.fecha;
    const partes = fechaUltima ? String(fechaUltima).slice(0, 10).split('-').map(Number) : [];
    const referencia = partes.length === 3 && partes.every(Number.isFinite)
      ? new Date(partes[0], partes[1] - 1, 1)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const meses = Array.from({ length: 6 }, (_, i) => {
      const mes = new Date(referencia.getFullYear(), referencia.getMonth() - 5 + i, 1);
      const clave = mes.getFullYear() + '-' + String(mes.getMonth() + 1).padStart(2, '0');
      const ultima = this.mediciones.find(m => String(m.fecha || '').startsWith(clave)
        && m.peso !== null && m.peso !== undefined && Number.isFinite(Number(m.peso)));
      return {
        etiqueta: mes.toLocaleDateString('es-PE', { month: 'short' }).replace('.', ''),
        peso: ultima ? Number(ultima.peso) : null,
        x: 40 + i * 108,
        y: null as number | null
      };
    });
    const pesos = meses.map(m => m.peso).filter((v): v is number => v !== null);
    const minimo = pesos.length ? Math.min(...pesos) : 0;
    const maximo = pesos.length ? Math.max(...pesos) : 0;
    const rango = Math.max(maximo - minimo, 1);
    return meses.map(m => ({
      ...m,
      y: m.peso === null ? null : 166 - ((m.peso - minimo) / rango) * 112
    }));
  }

  get hayPesosGraficables(): boolean {
    return this.mesesPesoGrafico.some(m => m.peso !== null);
  }

  get lineaPesoGrafico(): string {
    const puntos = this.mesesPesoGrafico.filter(m => m.y !== null);
    return puntos.map((m, i) => (i ? 'L ' : 'M ') + m.x + ' ' + m.y).join(' ');
  }

  get areaPesoGrafico(): string {
    const puntos = this.mesesPesoGrafico.filter(m => m.y !== null);
    if (puntos.length < 2) return '';
    return this.lineaPesoGrafico + ' L ' + puntos[puntos.length - 1].x + ' 188 L ' + puntos[0].x + ' 188 Z';
  }

  get variacionPesoTotal(): string {
    const puntos = this.mesesPesoGrafico.filter(m => m.peso !== null);
    if (puntos.length < 2) return '—';
    const cambio = Number(puntos[puntos.length - 1].peso) - Number(puntos[0].peso);
    return (cambio > 0 ? '+' : '') + cambio.toFixed(1) + ' kg';
  }

  seleccionarHistorialTab(tab: 'casa' | 'gym' | 'reservas' | 'pagos'): void {
    this.historialTab = tab;
    if (!this.historial) this.cargarHistorial();
  }

  guardarMeta(): void {
    if (this.guardandoMeta) return;
    const sesiones = Math.max(1, Math.min(4, Number(this.meta?.sesiones_semanales || 3)));
    this.guardandoMeta = true;
    this.error = '';
    this.api.guardarMetaCliente({
      sesiones_semanales: sesiones,
      recordatorios: Boolean(this.meta?.recordatorios)
    }).subscribe({
      next: r => {
        this.guardandoMeta = false;
        this.meta = r?.meta || this.meta;
        this.mostrarToast(r?.mensaje || 'Meta semanal actualizada.');
        this.cargarProgreso();
      },
      error: e => {
        this.guardandoMeta = false;
        this.error = this.mensajeError(e);
      }
    });
  }

  cargarCalendario(): void {
    this.cargando = true;
    this.api.calendarioCliente().subscribe({
      next: r => {
        this.calendario = r || [];
        // Iniciar en el mes de hoy y no en el primer evento histórico.
        const hoy = new Date();
        this.mesCalendario = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        this.fechaAgenda = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
        this.eventoSeleccionado = null;
        this.cargando = false;
      },
      error: e => { this.error = this.mensajeError(e); this.cargando = false; }
    });
  }

  get mesCalendarioTitulo(): string {
    return this.mesCalendario.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })
      .replace(/^./, x => x.toUpperCase());
  }

  get recomendacionesCalendario(): any[] {
    return this.calendario.filter((e:any) => String(e?.tipo || '').toLowerCase() === 'recomendada');
  }

  get proximoEventoCalendario(): any {
    if (!this.calendario.length) return null;
    const ahora = new Date();
    ahora.setHours(0,0,0,0);
    return [...this.calendario]
      .filter((e:any) => {
        const d = this.fechaLocal(e?.fecha);
        return d ? d.getTime() >= ahora.getTime() : false;
      })
      .sort((a:any,b:any) => {
        const da = this.fechaLocal(a?.fecha)?.getTime() || 0;
        const db = this.fechaLocal(b?.fecha)?.getTime() || 0;
        return da-db;
      })[0] || null;
  }

  get eventosProximosCalendario():any[] {
    const hoy=new Date();hoy.setHours(0,0,0,0);
    return [...this.calendario]
      .filter((e:any)=>{const fecha=this.fechaLocal(e?.fecha);return !!fecha&&fecha.getTime()>=hoy.getTime();})
      .sort((a:any,b:any)=>(this.fechaLocal(a?.fecha)?.getTime()||0)-(this.fechaLocal(b?.fecha)?.getTime()||0))
      .slice(0,12);
  }
  totalEventosTipo(tipo: string): number {
    return this.calendario.filter((e:any) => String(e?.tipo || '').toLowerCase() === tipo).length;
  }

  abrirConfirmacionCalendario(e:any):void{
    if(this.reservandoClaseRecomendada)return;
    if(!Number(e?.id_clase)||!String(e?.fecha||"")){
      this.error="No se pudo identificar esta clase. Actualiza la agenda.";return;
    }
    if(e?.cupos_disponibles!=null && Number(e.cupos_disponibles)<=0){
      this.error="Esta clase no tiene cupos disponibles. Elige otra fecha.";return;
    }
    this.error="";
    this.reservaCalendarioPorConfirmar={...e};
    setTimeout(()=>document.querySelector<HTMLElement>(".wix-calendar-confirm-dialog")?.focus(),0);
  }

  confirmarReservaCalendario():void{
    if(!this.reservaCalendarioPorConfirmar||this.reservandoClaseRecomendada)return;
    this.reservarRecomendada(this.reservaCalendarioPorConfirmar);
  }

  reservarRecomendada(e:any): void {
    const idClase = Number(e?.id_clase || 0);
    const fecha = String(e?.fecha || '');
    if (!idClase || !fecha || this.reservandoClaseRecomendada) return;

    this.error = '';
    this.reservandoClaseRecomendada = idClase;
    this.api.reservarClase(idClase, fecha).subscribe({
      next: r => {
        this.reservandoClaseRecomendada = 0;
        this.reservaCalendarioPorConfirmar = null;
        this.eventoSeleccionado = null;
        this.mostrarToast(r?.mensaje || 'Clase reservada correctamente.');
        this.cargarCalendario();
      },
      error: e2 => {
        this.reservandoClaseRecomendada = 0;
        this.error = this.mensajeError(e2);
      }
    });
  }

  get diasCalendario(): any[] {
    const y = this.mesCalendario.getFullYear();
    const m = this.mesCalendario.getMonth();
    const primero = new Date(y,m,1);
    const offset = (primero.getDay()+6)%7;
    const inicio = new Date(y,m,1-offset);
    const hoy = new Date();
    hoy.setHours(0,0,0,0);

    return Array.from({length:42},(_,i)=>{
      const fecha = new Date(inicio);
      fecha.setDate(inicio.getDate()+i);
      fecha.setHours(0,0,0,0);
      return {
        fecha,
        numero:fecha.getDate(),
        actual:fecha.getMonth()===m,
        hoy:fecha.getTime()===hoy.getTime(),
        eventos:this.eventosEnFecha(fecha),
      };
    });
  }

  get eventosAgendaDia(): any[] {
    return this.eventosEnFecha(this.fechaAgenda);
  }

  eventosVistaDia(eventos:any): any[] {
    return Array.isArray(eventos) ? eventos.slice(0,3) : [];
  }

  get diaAgendaTitulo(): string {
    return this.fechaAgenda.toLocaleDateString('es-PE',{
      weekday:'long',day:'numeric',month:'long'
    }).replace(/^./,x=>x.toUpperCase());
  }

  cambiarMes(delta:number): void {
    this.mesCalendario = new Date(
      this.mesCalendario.getFullYear(),
      this.mesCalendario.getMonth()+delta,
      1
    );
    this.fechaAgenda = new Date(
      this.mesCalendario.getFullYear(),
      this.mesCalendario.getMonth(),
      1
    );
    this.eventoSeleccionado = null;
  }

  irMesActual(): void {
    const hoy = new Date();
    this.mesCalendario = new Date(hoy.getFullYear(),hoy.getMonth(),1);
    this.fechaAgenda = new Date(hoy.getFullYear(),hoy.getMonth(),hoy.getDate());
    this.eventoSeleccionado = null;
  }

  diaSeleccionadoCalendario(fecha:Date): boolean {
    return !!fecha && fecha.getFullYear()===this.fechaAgenda.getFullYear()
      && fecha.getMonth()===this.fechaAgenda.getMonth()
      && fecha.getDate()===this.fechaAgenda.getDate();
  }
  seleccionarDiaCalendario(d:any): void {
    if (!d?.fecha) return;
    this.fechaAgenda = new Date(d.fecha);
    if (!d.actual) {
      this.mesCalendario = new Date(d.fecha.getFullYear(),d.fecha.getMonth(),1);
    }
    this.eventoSeleccionado = d.eventos?.[0] || null;
  }

  seleccionarEventoCalendario(e:any): void {
    this.eventoSeleccionado = e;
    const d = this.fechaLocal(e?.fecha);
    if (d) {
      this.fechaAgenda = new Date(d.getFullYear(),d.getMonth(),d.getDate());
      this.mesCalendario = new Date(d.getFullYear(),d.getMonth(),1);
    }
    setTimeout(()=>document.querySelector('.calendar-selected-event')?.scrollIntoView({behavior:'smooth',block:'nearest'}),0);
  }

  tipoEventoNombre(tipo:any): string {
    const t = String(tipo || '').toLowerCase();
    if (t==='recomendada') return 'Clase recomendada';
    if (t==='casa') return 'Entrenamiento en el gimnasio';
    if (t==='membresia') return 'Membresía';
    return 'Clase reservada';
  }

  imagenEventoCalendario(e:any): string {
    const tipo=String(e?.tipo||'').toLowerCase();
    const detalle=String(e?.detalle||'').toLowerCase();

    // Recursos locales: calendario funcional incluso sin Internet.
    if(tipo==='membresia') return 'assets/mallqui/mallqui-cover.webp';
    if(tipo==='recomendada') return 'assets/mallqui/mallqui-trainer-ai-4k.webp';
    if(tipo==='clase') return 'assets/mallqui/mallqui-gallery-1.webp';
    if(detalle.includes('pierna')) return 'assets/mallqui/mallqui-beginner-ai-4k.webp';
    if(detalle.includes('brazo')) return 'assets/mallqui/mallqui-pro-ai-4k.webp';
    if(detalle.includes('core') || detalle.includes('abdomen')) return 'assets/mallqui/mallqui-gallery-4.webp';
    return 'assets/mallqui/mallqui-hero-4k.webp';
  }

  private eventosEnFecha(fecha:Date): any[] {
    const y=fecha.getFullYear(), m=fecha.getMonth(), d=fecha.getDate();
    return this.calendario.filter((e:any)=>{
      const x=this.fechaLocal(e?.fecha);
      return !!x && x.getFullYear()===y && x.getMonth()===m && x.getDate()===d;
    });
  }

  cargarClub(): void {
    this.cargando = true;
    this.error = '';
    let pendientes = 3;
    const terminar = () => { pendientes--; if (pendientes <= 0) this.cargando = false; };

    this.api.credencialCliente().subscribe({
      next: r => { this.credencial = r; terminar(); },
      error: e => { this.error = this.mensajeError(e); terminar(); }
    });

    this.api.clasesFavoritasCliente().subscribe({
      next: r => { this.clasesClub = r || []; terminar(); },
      error: e => { this.error = this.mensajeError(e); terminar(); }
    });

    this.api.opinionesCliente().subscribe({
      next: r => { this.opiniones = r || []; terminar(); },
      error: e => { this.error = this.mensajeError(e); terminar(); }
    });
  }

  toggleFavorita(clase: any): void {
    const id = Number(clase?.id_clase || 0);
    if (!id || this.favoritaPendienteId) return;
    this.favoritaPendienteId = id;

    const req = clase.favorita
      ? this.api.quitarClaseFavorita(id)
      : this.api.agregarClaseFavorita(id);

    req.subscribe({
      next: r => {
        this.favoritaPendienteId = 0;
        clase.favorita = !clase.favorita;
        this.mostrarToast(r?.mensaje || 'Favoritos actualizados.');
      },
      error: e => { this.favoritaPendienteId = 0; this.error = this.mensajeError(e); }
    });
  }

  enviarOpinion(): void {
    if (this.guardandoOpinion) return;
    if (String(this.opinionForm?.comentario || '').trim().length < 5) {
      this.error = 'Escribe un comentario de al menos 5 caracteres.';
      return;
    }

    this.guardandoOpinion = true;
    this.error = '';

    this.api.guardarOpinionCliente({
      categoria: this.opinionForm.categoria,
      calificacion: Number(this.opinionForm.calificacion || 5),
      comentario: String(this.opinionForm.comentario || '').trim()
    }).subscribe({
      next: r => {
        this.guardandoOpinion = false;
        this.opinionForm = { categoria: 'Servicio', calificacion: 5, comentario: '' };
        this.mostrarToast(r?.mensaje || 'Opinión registrada.');
        this.api.opinionesCliente().subscribe(x => this.opiniones = x || []);
      },
      error: e => {
        this.guardandoOpinion = false;
        this.error = this.mensajeError(e);
      }
    });
  }

  get favoritasCount(): number {
    return this.clasesClub.filter((x: any) => x.favorita).length;
  }

  get nombreSocio(): string {
    const x = this.credencial?.cliente;
    return x ? `${x.nombres || ''} ${x.apellidos || ''}`.trim() || 'Socio Mallqui' : 'Socio Mallqui';
  }

  get inicialSocio(): string {
    return this.nombreSocio.charAt(0).toUpperCase() || 'M';
  }

  get credencialBarcode(): string {
    const codigo=String(this.credencial?.codigo_barras || this.credencial?.codigo_socio || '').trim();
    return codigo ? code128DataUri(codigo,{height:52,module:2,quiet:12,text:true}) : '';
  }

  imprimirCredencial(): void {
    if(!this.credencial)return;
    const codigo=String(this.credencial?.codigo_barras || this.credencial?.codigo_socio || '');
    const barcode=code128Svg(codigo,{height:58,module:2,quiet:14,text:true});
    const gimnasio=this.credencial?.gimnasio || {};
    const plan=this.credencial?.membresia?.membresia?.nombre || 'Sin membresía activa';
    const vigencia=this.credencial?.membresia?.fecha_fin ? this.fechaCorta(this.credencial.membresia.fecha_fin) : '-';
    const html=`<!doctype html><html><head><meta charset="utf-8"><title>Credencial Mallqui Gym</title><style>
      body{font-family:Arial,sans-serif;background:#eef3f6;padding:30px;color:#102f4b}
      .card{max-width:620px;margin:auto;background:#fff;border:1px solid #dbe4ea;border-radius:20px;padding:24px;box-shadow:0 12px 35px rgba(16,47,75,.12)}
      h1{margin:0 0 4px;font-size:24px}.muted{color:#6d8190}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:18px 0}
      .item{padding:12px;border-radius:12px;background:#f6f9fb}.item small{display:block;color:#7a8d9c;font-size:10px;font-weight:700}.item b{display:block;margin-top:4px}
      .barcode{text-align:center;margin-top:18px;padding:16px;background:#fff;border:1px dashed #ccd8df;border-radius:12px}
      .state{display:inline-block;padding:7px 10px;border-radius:999px;background:#e8f7ee;color:#1e6a3d;font-weight:700;font-size:11px}
      @media print{body{background:#fff;padding:0}.card{box-shadow:none;border-color:#bbb}}
    </style></head><body><div class="card">
      <h1>${gimnasio.nombre || 'Mallqui Gym'}</h1>
      <div class="muted">Credencial digital de socio</div>
      <p><span class="state">${this.credencial?.estado_acceso || 'Acceso'}</span></p>
      <div class="grid">
        <div class="item"><small>SOCIO</small><b>${this.nombreSocio}</b></div>
        <div class="item"><small>CÓDIGO</small><b>${codigo}</b></div>
        <div class="item"><small>MEMBRESÍA</small><b>${plan}</b></div>
        <div class="item"><small>VIGENCIA</small><b>${vigencia}</b></div>
      </div>
      <div class="barcode">${barcode}<div class="muted">Presentar en recepción</div></div>
    </div><script>window.print()<\/script></body></html>`;
    const w=window.open('','_blank');
    if(w){w.document.write(html);w.document.close();}
  }

  fechaCorta(valor: any): string {
    if (!valor) return '-';
    const d = new Date(valor);
    return Number.isNaN(d.getTime()) ? String(valor) : d.toLocaleDateString('es-PE');
  }

  hora(valor: any): string {
    return String(valor || '').slice(0,5);
  }

  estrellas(valor: any): string {
    const n = Math.max(0, Math.min(5, Number(valor || 0)));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  cargarNotificaciones(): void {
    if (this.cargando) return;
    this.cargando = true;
    this.error = '';
    this.api.notificacionesCliente().subscribe({
      next: r => {
        this.notificaciones = r || { no_leidas: 0, items: [] };
        this.notificacionesConsultadas = true;
        this.notificacionesCambio.emit(Number(this.notificaciones?.no_leidas || 0));
        this.cargando = false;
      },
      error: e => {
        // Mantener avisos y contadores anteriores, sin afirmar que están vacíos.
        this.error = 'No se pudieron consultar las notificaciones. '+this.mensajeError(e);
        this.cargando = false;
      }
    });
  }

  cargarEntrenador(): void {
    this.api.entrenadorCliente().subscribe({
      next: r => this.entrenadorInfo = r,
      error: () => this.entrenadorInfo = null
    });
  }

  cargarHistorial(): void {
    this.api.historialCliente().subscribe({
      next: r => this.historial = r,
      error: () => this.historial = null
    });
  }

  get soportePendientes(): number {
    return (this.soporte || []).filter((s: any) => String(s?.estado || '').toLowerCase() === 'pendiente' && !s?.respuesta).length;
  }

  get soporteRespondidos(): number {
    return (this.soporte || []).filter((s: any) => Boolean(s?.respuesta) || String(s?.estado || '').toLowerCase() !== 'pendiente').length;
  }
  get consultaSoporteLista():boolean{
    return !!this.soporteForm.asunto.trim() && this.soporteForm.mensaje.trim().length>=5;
  }
  get consultasVisibles():any[]{
    const consultas=this.soporte||[];
    if(this.filtroConsultas==='pendientes')return consultas.filter((s:any)=>String(s?.estado||'').toLowerCase()==='pendiente' && !s?.respuesta);
    if(this.filtroConsultas==='respondidas')return consultas.filter((s:any)=>Boolean(s?.respuesta)||String(s?.estado||'').toLowerCase()!=='pendiente');
    return consultas;
  }

  esSolicitudRutina(s: any): boolean {
    return String(s?.asunto || '').toLowerCase().includes('rutina');
  }

  prepararConsulta(tipo: 'rutina' | 'membresia' | 'pago' | 'clase' | 'asistencia' | 'otro'): void {
    const plantillas: Record<string, { categoria: string; asunto: string; mensaje: string }> = {
      rutina: {
        categoria: 'Rutina y ejercicios',
        asunto: 'Consulta sobre mi rutina',
        mensaje: 'Necesito ayuda con mi rutina de entrenamiento. Quisiera revisar mi objetivo, nivel, ejercicios o indicaciones del entrenador.'
      },
      membresia: {
        categoria: 'Membresía',
        asunto: 'Consulta sobre mi membresía',
        mensaje: 'Necesito ayuda con el estado, vigencia o renovación de mi membresía.'
      },
      pago: {
        categoria: 'Pago o boleta',
        asunto: 'Consulta sobre pago o boleta',
        mensaje: 'Necesito ayuda con un pago, número de operación o comprobante de mi membresía.'
      },
      clase: {
        categoria: 'Clases y reservas',
        asunto: 'Consulta sobre clases o reservas',
        mensaje: 'Necesito ayuda con horarios, disponibilidad o una reserva de clase.'
      },
      asistencia: {
        categoria: 'Ingreso y asistencia',
        asunto: 'Consulta sobre ingreso o asistencia',
        mensaje: 'Necesito ayuda con mi credencial, registro de entrada, salida o historial de asistencias.'
      },
      otro: {
        categoria: 'Otra consulta',
        asunto: '',
        mensaje: ''
      }
    };

    const p = plantillas[tipo];
    this.categoriaSoporte = p.categoria;
    this.soporteForm = { asunto: p.asunto, mensaje: p.mensaje };

    setTimeout(() => {
      document.querySelector('.support-compose-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

  cargarSoporte(): void {
    this.cargando = true;
    this.api.soporteCliente().subscribe({
      next: r => { this.soporte = r || []; this.cargando = false; },
      error: e => { this.error = this.mensajeError(e); this.cargando = false; }
    });
  }

  enviarSoporte(): void {
    if (this.enviandoSoporte) return;
    if (!this.soporteForm.asunto.trim() || this.soporteForm.mensaje.trim().length < 5) {
      this.error = 'Completa el asunto y escribe un mensaje de al menos 5 caracteres.';
      return;
    }

    const esRutina = this.soporteForm.asunto.trim().toLowerCase().includes('rutina');
    const rutinaPendiente = esRutina && (this.soporte || []).some((s: any) =>
      String(s?.estado || '').toLowerCase() === 'pendiente' &&
      String(s?.asunto || '').toLowerCase().includes('rutina') &&
      !s?.respuesta
    );

    if (rutinaPendiente) {
      this.error = 'Ya tienes una solicitud de rutina pendiente. Espera la respuesta del gimnasio o usa esa misma consulta para el seguimiento.';
      return;
    }

    this.error = '';
    this.enviandoSoporte = true;
    this.api.crearSoporteCliente({
      asunto: this.soporteForm.asunto.trim(),
      mensaje: this.soporteForm.mensaje.trim()
    }).subscribe({
      next: r => {
        this.enviandoSoporte = false;
        this.soporteForm = { asunto: '', mensaje: '' };
        this.categoriaSoporte = '';
        this.mostrarToast(r?.mensaje || 'Consulta enviada.');
        this.cargarSoporte();
      },
      error: e => {
        this.enviandoSoporte = false;
        this.error = this.mensajeError(e);
      }
    });
  }

  leerNotificacion(n: any): void {
    if (!n?.id_notificacion || n.leida || this.marcandoAvisoId || this.marcandoTodosAvisos) return;
    this.marcandoAvisoId=Number(n.id_notificacion);
    this.api.leerNotificacionCliente(Number(n.id_notificacion)).subscribe({
      next: () => {
        this.marcandoAvisoId=0;
        n.leida = true;
        this.notificaciones.no_leidas = Math.max(0, Number(this.notificaciones.no_leidas || 0) - 1);
        this.notificacionesCambio.emit(Number(this.notificaciones.no_leidas || 0));
      },
      error: e => { this.marcandoAvisoId=0; this.error = this.mensajeError(e); }
    });
  }

  get avisosVisibles(): any[] {
    const items = Array.isArray(this.notificaciones?.items) ? this.notificaciones.items : [];
    return this.filtroAvisos === 'no_leidas' ? items.filter((n: any) => !n.leida) : items;
  }

  esAvisoClase(n: any): boolean {
    return /clase|sesion|sesión|reserva/i.test(String(n?.tipo || '') + ' ' + String(n?.titulo || ''));
  }

  get hayAvisosPersistentesSinLeer(): boolean {
    return (this.notificaciones?.items || []).some((n: any) => n.origen === 'admin' && !n.leida);
  }

  leerTodas(): void {
    if (!this.hayAvisosPersistentesSinLeer || this.marcandoTodosAvisos || this.marcandoAvisoId) return;
    this.marcandoTodosAvisos=true;
    this.api.leerTodasNotificacionesCliente().subscribe({
      next: () => {
        this.marcandoTodosAvisos=false;
        // La API distingue avisos persistentes de recordatorios automáticos.
        (this.notificaciones.items || []).forEach((n: any) => {
          if (n.origen === 'admin') n.leida = true;
        });
        this.notificaciones.no_leidas = (this.notificaciones.items || []).filter((n: any) => !n.leida).length;
        this.notificacionesCambio.emit(Number(this.notificaciones.no_leidas || 0));
        this.mostrarToast('Notificaciones marcadas como leídas.');
      },
      error: e => { this.marcandoTodosAvisos=false; this.error = this.mensajeError(e); }
    });
  }

  get nombreEntrenador(): string {
    const e = this.entrenadorInfo?.entrenador;
    if (!e) return 'Pendiente de asignación';
    return `${e.nombres || ''} ${e.apellidos || ''}`.trim() || 'Entrenador';
  }

  get inicialEntrenador(): string {
    return this.nombreEntrenador.charAt(0).toUpperCase() || 'E';
  }

  minutos(segundos: any): number {
    return Math.max(0, Math.round(Number(segundos || 0) / 60));
  }

  fecha(valor: any): string {
    if (!valor) return '-';
    const d = new Date(valor);
    return Number.isNaN(d.getTime()) ? String(valor) : d.toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' });
  }

  diaNumero(valor: string): string {
    const d = this.fechaLocal(valor);
    return d ? String(d.getDate()).padStart(2, '0') : '--';
  }

  mesCorto(valor: string): string {
    const d = this.fechaLocal(valor);
    return d ? d.toLocaleDateString('es-PE', { month: 'short' }).replace('.', '').toUpperCase() : '';
  }

  diaNombre(valor: string): string {
    const d = this.fechaLocal(valor);
    return d ? d.toLocaleDateString('es-PE', { weekday: 'long' }) : '';
  }

  iconoNotificacion(tipo: string): string {
    const t = String(tipo || '').toLowerCase();
    if (t.includes('membres')) return '✦';
    if (t.includes('clase')) return '▣';
    if (t.includes('entrena')) return '⚡';
    if (t.includes('soporte')) return '?';
    return '●';
  }

  private fechaLocal(valor: string): Date | null {
    if (!valor) return null;
    const solo = /^\d{4}-\d{2}-\d{2}$/.test(valor);
    const d = new Date(solo ? valor + 'T12:00:00' : valor);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  private mostrarToast(mensaje: string): void {
    this.toast = '✓ ' + mensaje;
    setTimeout(() => this.toast = '', 2600);
  }

  private mensajeError(e: any): string {
    const errores = e?.error?.errors;
    if (errores) {
      const primero = Object.values(errores)[0] as any;
      if (Array.isArray(primero) && primero[0]) return String(primero[0]);
    }
    return e?.error?.mensaje || e?.error?.message || 'No se pudo cargar la información.';
  }
}

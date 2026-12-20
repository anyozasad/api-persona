import { Component, OnInit, OnDestroy, ViewEncapsulation, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, finalize, timeout } from 'rxjs';
import { AuthService } from '../../../auth.service';
import { GymApiService } from '../../../core/services/gym-api.service';
import { imprimirQrFiscal } from '../../../shared/boleta-qr';
import { ClienteExperienciaComponent } from './cliente-experiencia.component';
import { PedidosClienteComponent } from './pedidos-cliente.component';
import { ClienteHerramientasComponent } from './cliente-herramientas.component';
import { code128DataUri, code128Svg } from '../../../shared/code128';
import {
  activeClasses, activeRoutine, attendanceOpen, attendanceThisMonth, daysUntil,
  hasDuplicateReservation, latestCompletedPayment, localDateIso, normalizeEmail, normalizeOperationNumber,
  normalizePhone, normalizeText, parseLocalDate, profileCompletionPercent, reservationActive,
  reservationAttended, reservationCancelled, safeArray, safeModule, sortNewest,
  uniqueById, uniqueTrainingZones, weeklyTrainingDaysLimit
} from './portal-cliente-quality';

@Component({
  selector: 'app-usuario',
  standalone: true,
  imports: [CommonModule, FormsModule, ClienteExperienciaComponent, ClienteHerramientasComponent, PedidosClienteComponent],
  styleUrls: ['../mallqui-member.css', '../ui-readable.css', './usuario-productos.css', './usuario-clases.css', './usuario-perfil.css', './usuario-ux-claro.css', './usuario-ux-final.css', './usuario-ux-compacto.css', './usuario-rojo-ux.css', './usuario-paleta-carbon.css', './usuario-entrenamiento-profesional.css', './usuario-experiencia-final.css', './usuario-rutinas-claro.css', './usuario-interiores-premium.css', './usuario-wix-refinado.css', './usuario-wix-flujos.css', './usuario-entrenar-rutinas-clases.css', './usuario-wix-cuenta-avisos.css', './usuario-wix-flujo-premium.css', './usuario-wix-bienestar-rediseno.css', './usuario-mobile-topbar.css', './usuario-identidad-vibrante.css', './usuario-direccion-arte-premium.css', './usuario-inicio-referencia-funcional.css', './usuario-rutina-referencia-final.css', './usuario-pagos-referencia.css', './usuario-productos-fotos-premium.css', './usuario-mobile-responsive-final-2026.css', './usuario-pedido-producto-profesional.css', './usuario-mobile-cards-readable-2026.css', './usuario-entradas-suaves-2026.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div id="mallqui-mobile-member" class="member-page" [class.mg-overview-reference]="moduloActivo==='inicio'" [class.mg-routine-reference]="moduloActivo==='rutinas'" [class.wix-reference-interior]="['productos','pagos','soporte','calendario'].includes(moduloActivo)" [class.mg-six-help]="moduloActivo==='soporte'" [class.mg-six-notices]="moduloActivo==='avisos'" [class.mg-six-profile]="moduloActivo==='perfil'" [class.mg-black-interiors]="moduloActivo!=='inicio'" data-ui-version="plomo-mallqui-20261202-r2">
      <header class="member-topbar mallqui-apex-header member-enter-down">
        <div class="mallqui-apex-nav">
          <button type="button" class="mallqui-apex-brand" (click)="abrirModulo('inicio')" aria-label="Ir al inicio de Mallqui Gym">
            <img src="assets/mallqui-logo.svg" alt="Mallqui Gym">
            <span><b>MALLQUI <strong>GYM</strong></b><small>PUCALLPA · PERÚ</small></span>
          </button>

          <nav class="mallqui-apex-menu mg-overview-nav" aria-label="Navegación principal">
            <button type="button" [class.active]="moduloActivo==='inicio'" (click)="abrirModulo('inicio')">Inicio</button>
            <button type="button" [class.active]="moduloActivo==='rutinas'" (click)="abrirModulo('rutinas')" title="Ver el plan indicado por tu entrenador">Mi rutina</button>
            <button type="button" [class.active]="moduloActivo==='progreso'" (click)="abrirModulo('progreso')" title="Ver mis avances y asistencias">Mi progreso</button>
            <button type="button" [class.active]="moduloActivo==='pagos'" (click)="abrirPagosDesdeInicio()" title="Ver mis pagos y comprobantes">Mis pagos</button>
            <button type="button" [class.active]="moduloActivo==='productos'" (click)="abrirModulo('productos')">Productos</button>
            <button type="button" [class.active]="moduloActivo==='soporte'" (click)="abrirModulo('soporte')">Ayuda</button>
          </nav>

          <div class="mallqui-apex-user">
            <button type="button" class="mallqui-apex-bell" [class.active]="moduloActivo==='avisos'" [attr.aria-current]="moduloActivo==='avisos' ? 'page' : null" (click)="abrirModulo('avisos')" aria-label="Avisos">
              <svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"/><path d="M10 21h4"/></svg>
              <b *ngIf="avisosNoLeidos>0">{{avisosNoLeidos>9 ? '9+' : avisosNoLeidos}}</b>
            </button>
            <button type="button" class="mallqui-apex-profile" [class.active]="moduloActivo==='perfil'" [attr.aria-current]="moduloActivo==='perfil' ? 'page' : null" (click)="abrirModulo('perfil')" aria-label="Abrir mi perfil">
              <span>{{nombreCorto.charAt(0).toUpperCase()}}</span>
              <div><b>{{nombreCorto}}</b><small>{{membresiaActual?.estado || (membresiaActual ? 'Membresía registrada' : 'Socio Mallqui')}}</small></div>
            </button>
            <button type="button" class="mallqui-apex-logout" (click)="cerrarSesion()" aria-label="Cerrar sesión">
              <svg viewBox="0 0 24 24"><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5"/><path d="M14 8l4 4-4 4M18 12H9"/></svg>
            </button>
          </div>
        </div>
      </header>



    <div *ngIf="confirmandoSalida" class="mallqui-logout-overlay" role="presentation">
      <section class="mallqui-logout-dialog" role="dialog" aria-modal="true"
               aria-labelledby="mallqui-logout-titulo" aria-describedby="mallqui-logout-descripcion"
               tabindex="-1" (keydown.escape)="!saliendo && (confirmandoSalida=false)">
        <div class="mallqui-logout-icon" aria-hidden="true">↪</div>
        <h2 id="mallqui-logout-titulo">{{cerrarTodasAlSalir ? '¿Cerrar todas tus sesiones?' : '¿Deseas cerrar sesión?'}}</h2>
        <p id="mallqui-logout-descripcion">
          {{cerrarTodasAlSalir ? 'Se cerrarán las sesiones de todos tus dispositivos y tendrás que iniciar sesión otra vez.' : '¿Estás seguro de que deseas salir de tu cuenta?'}}
        </p>
        <div class="mallqui-logout-buttons">
          <button type="button" class="mallqui-logout-cancel" [disabled]="saliendo" (click)="confirmandoSalida=false; cerrarTodasAlSalir=false">No, cancelar</button>
          <button type="button" class="mallqui-logout-accept" [disabled]="saliendo" (click)="confirmarCierreSesion()">{{saliendo ? 'Cerrando sesión...' : 'Sí, cerrar sesión'}}</button>
        </div>
      </section>
    </div>
      <div *ngIf="mobileMenuAbierto" class="member-mobile-menu-backdrop"
           (click)="mobileMenuAbierto=false" (keydown.escape)="mobileMenuAbierto=false">
        <aside class="member-mobile-menu-sheet" role="dialog" aria-modal="true"
          aria-label="Opciones de mi cuenta" tabindex="-1" (click)="$event.stopPropagation()">
          <div class="member-mobile-menu-head">
            <div>
              <span>MALLQUI GYM</span>
              <h3>Mi cuenta</h3>
            </div>
            <button type="button" (click)="mobileMenuAbierto=false" aria-label="Cerrar menú">×</button>
          </div>
          <div class="member-mobile-menu-grid">
            <button type="button" [class.active]="moduloActivo==='pagos'" (click)="abrirModulo('pagos')"><i>▤</i><span>Mi membresía</span></button>
            <button type="button" [class.active]="moduloActivo==='perfil'" (click)="abrirModulo('perfil')"><i>♙</i><span>Ajustes de la cuenta</span></button>
            <button type="button" [class.active]="moduloActivo==='productos'" [attr.aria-current]="moduloActivo==='productos' ? 'page' : null" (click)="abrirModulo('productos')"><i>▧</i><span>Productos</span></button>
            <button type="button" [class.active]="moduloActivo==='soporte'" [attr.aria-current]="moduloActivo==='soporte' ? 'page' : null" (click)="abrirModulo('soporte')"><i>?</i><span>Ayuda</span></button>
          </div>
          <details class="member-mobile-more">
            <summary>Más opciones: progreso, avisos y calendario</summary>
            <div class="member-mobile-menu-grid">
              <button type="button" [class.active]="moduloActivo==='progreso'" (click)="abrirModulo('progreso')"><i>◎</i><span>Mi progreso</span></button>
              <button type="button" [class.active]="moduloActivo==='avisos'" (click)="abrirModulo('avisos')"><i>●</i><span>Avisos</span></button>
              <button type="button" [class.active]="moduloActivo==='bienestar'" [attr.aria-current]="moduloActivo==='bienestar' ? 'page' : null" (click)="abrirModulo('bienestar')"><i>♡</i><span>Bienestar</span></button>
              <button type="button" [class.active]="moduloActivo==='calendario'" [attr.aria-current]="moduloActivo==='calendario' ? 'page' : null" (click)="abrirModulo('calendario')"><i>◫</i><span>Calendario</span></button>
            </div>
          </details>
          <div class="member-mobile-system" [class.offline]="!dbConectada || !dbOperativa">
            <i></i>
            <div>
              <b>{{dbConectada && dbOperativa ? 'Información disponible' : 'No se pudo actualizar tu información'}}</b>
              <small>{{dbConectada && dbOperativa ? 'Tus datos y reservas están conectados.' : 'Vuelve a intentar o solicita ayuda en recepción.'}}</small>
            </div>
          </div>
          <button type="button" class="member-mobile-logout" (click)="cerrarSesion()">Cerrar sesión</button>
        </aside>
      </div>

      <main class="member-main">
        <nav *ngIf="moduloActivo!=='inicio' && moduloActivo!=='rutinas' && moduloActivo!=='pagos'" class="member-task-path" aria-label="Tu ubicación en Mi cuenta">
          <span class="member-task-breadcrumb">
            Inicio <i aria-hidden="true">›</i>
            <ng-container *ngIf="moduloActivo==='reservas' || moduloActivo==='calendario'">Clases <i aria-hidden="true">›</i></ng-container>
            <ng-container *ngIf="moduloActivo==='pedidos'">Productos <i aria-hidden="true">›</i></ng-container>
            <strong>{{tituloModuloActual}}</strong>
          </span>
          <button type="button" class="member-task-return"
            (click)="abrirModulo(moduloActivo==='reservas' || moduloActivo==='calendario' ? 'clases' : moduloActivo==='pedidos' ? 'productos' : 'inicio')">
            {{moduloActivo==='reservas' || moduloActivo==='calendario' ? '← Volver a Clases' : moduloActivo==='pedidos' ? '← Volver a Productos' : '← Volver a Inicio'}}
          </button>
        </nav>
        <!-- El menú sigue operativo mientras llega cada respuesta de Laravel.
             Nunca reemplazar una sección completa por una pantalla vacía. -->
        <section *ngIf="!modulosConsultados.has(moduloActivo) && (cargando || actualizandoModulo) && !['inicio','pagos','bienestar','soporte','avisos','progreso','calendario','pedidos'].includes(moduloActivo)"
          class="member-module-card member-loading-inline" role="status" aria-live="polite">
          <span class="mg-home-loading-dot" aria-hidden="true"></span>
          <h2>Abriendo {{tituloModuloActual}}...</h2>
          <p>Estamos consultando esta sección. Puedes utilizar el menú mientras se actualiza.</p>
        </section>
        <section *ngIf="!modulosConsultados.has(moduloActivo) && !cargando && !actualizandoModulo && !['inicio','pagos','bienestar','soporte','avisos','progreso','calendario','pedidos'].includes(moduloActivo)"
          class="member-module-card member-loading-inline" role="alert">
          <h2>No se pudo consultar esta sección</h2>
          <p>Tus datos siguen guardados. Intenta actualizar la información.</p>
          <button type="button" class="module-refresh-btn" (click)="sincronizarDatosCliente(false)">Volver a intentar</button>
        </section>
        <section *ngIf="!cargando && moduloActivo==='productos'" class="member-one-task-guide" aria-label="Qué puedes hacer aquí">
          <b>PRODUCTOS</b>
          <span>Consulta artículos y solicita productos disponibles del gimnasio.</span>
        </section>
        <div *ngIf="sinConexion" class="mg-offline-notice" role="status"><strong>Información temporalmente no disponible</strong><span>Puedes consultar contenido previamente cargado. Los cambios de cuenta, pagos y reservas solo se confirmarán cuando el sistema responda.</span></div>
        <div *ngIf="error" class="member-toast member-toast-error" role="alert"><span aria-hidden="true">!</span><b>{{error}}</b></div>
        <div *ngIf="modulosConError.length" class="member-toast member-toast-error member-sync-banner" role="alert">
          <span class="member-sync-symbol" aria-hidden="true">!</span>
          <div class="member-sync-copy">
            <b>No se pudo actualizar parte de tu información.</b>
            <p>Las consultas pendientes no se consideran registros vacíos. Conservamos los datos que ya estaban cargados.</p>
            <details>
              <summary>Ver módulos pendientes ({{modulosConError.length}})</summary>
              <ul>
                <li *ngFor="let modulo of modulosConError">
                  {{modulo}}
                  <small *ngIf="erroresDetallePortal[modulo]?.http">
                    · HTTP {{erroresDetallePortal[modulo].http}}
                  </small>
                  <small *ngIf="erroresDetallePortal[modulo]?.http===0"> · Sin respuesta de Laravel</small>
                </li>
              </ul>
            </details>
          </div>
          <button type="button" class="member-sync-retry" (click)="sincronizarDatosCliente()" [disabled]="actualizandoModulo">
            {{actualizandoModulo ? 'Consultando...' : 'Volver a intentar'}}
          </button>
        </div>
        <div *ngIf="toast" class="member-toast member-toast-success"><span aria-hidden="true">✓</span><b>{{toast}}</b></div>
        <!-- Diálogo fuera de las tarjetas animadas para evitar que se corte en la parte superior. -->
        <section *ngIf="reservaReprogramacionPendiente" class="mg-booking-overlay"
          role="presentation" (keydown.escape)="cerrarReprogramacionReserva()">
          <div class="mg-booking-dialog mg-reprogram-dialog" role="dialog"
            aria-modal="true" aria-labelledby="mg-reprogram-title"
            aria-describedby="mg-reprogram-description" tabindex="-1">
            <div class="mg-booking-top">
              <span>MIS RESERVAS · REPROGRAMAR</span>
              <button type="button" [disabled]="reservaReprogramandoId>0"
                aria-label="Cerrar reprogramación" (click)="cerrarReprogramacionReserva()">×</button>
            </div>
            <div class="mg-booking-scrollarea">
            <h2 id="mg-reprogram-title">Cambia la fecha de tu clase</h2>
            <p id="mg-reprogram-description">La reserva mantiene su número y clase. Elige una nueva fecha con cupo disponible; no necesitas crear otra reserva.</p>
            <div class="mg-booking-review">
              <div><small>CLASE</small><strong>{{reservaReprogramacionPendiente.clase?.nombre || 'Clase reservada'}}</strong></div>
              <div><small>FECHA ACTUAL</small><strong>{{fechaCortaPortal(reservaReprogramacionPendiente.fecha_clase)}} · {{reservaReprogramacionPendiente.clase?.hora_inicio ? horaClaseCorta(reservaReprogramacionPendiente.clase.hora_inicio) : 'Horario no indicado'}}</strong></div>
            </div>
            <p class="mg-reprogram-notice">Puedes cambiar tu fecha hasta 2 horas antes de la clase original. La nueva fecha debe estar dentro de tu membresía vigente.</p>
            <p *ngIf="cargandoReprogramacionReserva" class="mg-calendar-status" role="status">Consultando fechas y cupos disponibles…</p>
            <div class="mg-calendar-section-label" *ngIf="!cargandoReprogramacionReserva && fechasReprogramacionReserva.length">
              <span>ELIGE UNA NUEVA FECHA</span><small>{{fechasReprogramacionReserva.length}} fechas con cupos</small>
            </div>
            <div class="mg-calendar-choices" *ngIf="!cargandoReprogramacionReserva && fechasReprogramacionReserva.length"
                role="group" aria-label="Nuevas fechas disponibles">
              <button type="button" *ngFor="let d of fechasReprogramacionReserva"
                [class.selected]="fechaReprogramacionElegida===d.fecha"
                [attr.aria-pressed]="fechaReprogramacionElegida===d.fecha"
                [disabled]="reservaReprogramandoId>0 || !fechaDentroDeMembresia(d.fecha)"
                (click)="fechaReprogramacionElegida=d.fecha">
                <strong>{{fechaCortaPortal(d.fecha)}}</strong>
                <small>{{fechaDentroDeMembresia(d.fecha) ? (d.cupos_disponibles+' '+(d.cupos_disponibles===1 ? 'cupo libre' : 'cupos libres')) : 'Fuera de tu membresía'}}</small>
              </button>
            </div>
            <div class="mg-membership-limit" *ngIf="fechasReprogramacionReserva.length && !hayFechaReprogramablePorMembresia">
              <strong>Estas fechas no están cubiertas por tu membresía.</strong>
              <p>Consulta la vigencia de tu plan antes de cambiar la reserva.</p>
              <button type="button" (click)="cerrarReprogramacionReserva(); abrirModulo('pagos')">Ver mi membresía →</button>
            </div>
            <p *ngIf="!cargandoReprogramacionReserva && !fechasReprogramacionReserva.length && !errorReprogramacionReserva"
                class="mg-calendar-status" role="status">No hay otras fechas con cupos libres durante los próximos 60 días.</p>
            <p *ngIf="errorReprogramacionReserva" class="mg-booking-warning" role="alert">{{errorReprogramacionReserva}}</p>
            <p *ngIf="fechaReprogramacionElegida" class="mg-reprogram-confirmation" role="status">
              Nueva fecha: <strong>{{fechaCortaPortal(fechaReprogramacionElegida)}}</strong>.
              No se cambiará tu reserva hasta que confirmes.
            </p>
            <button type="button" class="mg-calendar-retry" *ngIf="errorReprogramacionReserva || (!cargandoReprogramacionReserva && !fechasReprogramacionReserva.length)"
              [disabled]="cargandoReprogramacionReserva || reservaReprogramandoId>0"
              (click)="cargarFechasReprogramacionReserva()">Actualizar fechas</button>
            </div>
            <div class="mg-booking-actions">
              <button type="button" class="mg-booking-cancel" [disabled]="reservaReprogramandoId>0"
                (click)="cerrarReprogramacionReserva()">Conservar mi fecha</button>
              <button type="button" class="mg-booking-submit" [disabled]="reservaReprogramandoId>0 || cargandoReprogramacionReserva || !fechaReprogramacionElegida"
                (click)="confirmarReprogramacionReserva()">
                {{reservaReprogramandoId>0 ? 'Guardando cambio…' : 'Confirmar nueva fecha'}}
              </button>
            </div>
          </div>
        </section>
        <section *ngIf="reservaCancelacionPendiente" class="mg-booking-overlay"
          role="presentation" (keydown.escape)="cerrarCancelacionReserva()">
          <div class="mg-booking-dialog mg-cancel-dialog" role="dialog"
            aria-modal="true" [attr.aria-busy]="reservaCancelandoId>0"
            aria-labelledby="mg-cancel-title" aria-describedby="mg-cancel-help" tabindex="-1">
            <div class="mg-booking-top">
              <span>GESTIONAR MI RESERVA</span>
              <button type="button" aria-label="Cerrar confirmación de cancelación"
                [disabled]="reservaCancelandoId>0" (click)="cerrarCancelacionReserva()">×</button>
            </div>
            <div class="mg-booking-scrollarea">
            <h2 id="mg-cancel-title">¿Cancelar esta reserva?</h2>
            <p id="mg-cancel-help">Si la cancelas, esta clase dejará de estar reservada en tu cuenta.</p>
            <div class="mg-booking-review">
              <div><small>CLASE</small><strong>{{reservaCancelacionPendiente.clase?.nombre || 'Clase reservada'}}</strong></div>
              <div><small>FECHA</small><strong>{{fechaCortaPortal(reservaCancelacionPendiente.fecha_clase)}} · {{reservaCancelacionPendiente.clase?.hora_inicio ? horaClaseCorta(reservaCancelacionPendiente.clase.hora_inicio) : 'Horario no indicado'}}</strong></div>
              <div><small>ESTADO ACTUAL</small><strong>{{reservaCancelacionPendiente.estado}}</strong></div>
            </div>
            <p class="mg-booking-warning" *ngIf="error" role="alert">{{error}}</p>
            </div>
            <div class="mg-booking-actions">
              <button type="button" class="mg-booking-cancel" [disabled]="reservaCancelandoId>0"
                (click)="cerrarCancelacionReserva()">Mantener reserva</button>
              <button type="button" class="mg-booking-submit mg-cancel-submit" [disabled]="reservaCancelandoId>0"
                (click)="confirmarCancelacionReserva()">
                {{reservaCancelandoId>0 ? 'Cancelando…' : 'Sí, cancelar reserva'}} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </section>
        <section *ngIf="claseCalendarioReserva" class="mg-booking-overlay" role="presentation"
          (keydown.escape)="cerrarCalendarioReserva()">
          <div class="mg-booking-dialog mg-booking-calendar" role="dialog" aria-modal="true"
            aria-labelledby="mg-booking-calendar-title" aria-describedby="mg-booking-calendar-help"
            [attr.aria-busy]="cargandoCalendarioReserva || reservaCreandoId>0" tabindex="-1">
            <div class="mg-booking-top">
              <span>RESERVAR SESIÓN · MIS CLASES</span>
              <button type="button" aria-label="Cerrar calendario y continuar en Clases"
                [disabled]="reservaCreandoId>0" (click)="cerrarCalendarioReserva()">×</button>
            </div>
            <div class="mg-booking-scrollarea">
            <h2 id="mg-booking-calendar-title">Elige tu fecha</h2>
            <p id="mg-booking-calendar-help">
              <strong>{{claseCalendarioReserva.nombre}}</strong> ·
              {{claseCalendarioReserva.dia_semana}} ·
              {{horaClaseCorta(claseCalendarioReserva.hora_inicio)}}–{{horaClaseCorta(claseCalendarioReserva.hora_fin)}}.
              Consulta las próximas fechas con cupos registrados.
            </p>
            <p class="mg-calendar-status" *ngIf="cargandoCalendarioReserva" role="status">
              Consultando la disponibilidad real del gimnasio…
            </p>
            <div class="mg-calendar-section-label" *ngIf="!cargandoCalendarioReserva && fechasDisponiblesCalendario.length">
              <span>FECHAS CON CUPOS</span><small>{{fechasDisponiblesCalendario.length}} opciones encontradas</small>
            </div>
            <div *ngIf="!cargandoCalendarioReserva && fechasDisponiblesCalendario.length"
                 class="mg-calendar-choices" role="group" aria-label="Seleccionar fecha disponible">
              <button *ngFor="let dia of fechasDisponiblesCalendario" type="button"
                [class.selected]="fechaElegidaCalendario===dia.fecha"
                [attr.aria-pressed]="fechaElegidaCalendario===dia.fecha"
                [disabled]="reservaCreandoId>0 || !fechaDentroDeMembresia(dia.fecha)"
                (click)="seleccionarFechaCalendario(dia.fecha)">
                <strong>{{fechaCortaPortal(dia.fecha)}}</strong>
                <small>{{fechaDentroDeMembresia(dia.fecha) ? (dia.cupos_disponibles+' '+(dia.cupos_disponibles===1 ? 'cupo libre' : 'cupos libres')) : 'Membresía no cubre esta fecha'}}</small>
              </button>
            </div>
            <div class="mg-membership-limit" *ngIf="fechasDisponiblesCalendario.length && !hayFechaReservablePorMembresia">
              <strong>Tu membresía no cubre estas fechas.</strong>
              <p>Revisa tu fecha de vencimiento para poder reservar una próxima clase.</p>
              <button type="button" (click)="cerrarCalendarioReserva(); abrirModulo('pagos')">Ver membresías →</button>
            </div>
            <div *ngIf="!cargandoCalendarioReserva && !fechasDisponiblesCalendario.length && !errorDisponibilidadCalendario"
                class="mg-calendar-status" role="status">
              No hay cupos libres en los próximos 60 días. Puedes regresar a Clases y elegir otro horario.
            </div>
            <p *ngIf="errorDisponibilidadCalendario" class="mg-booking-warning" role="alert">
              {{errorDisponibilidadCalendario}}
            </p>
            <p *ngIf="error" class="mg-booking-warning" role="alert">{{error}}</p>
            <div *ngIf="fechaElegidaCalendario && !cargandoCalendarioReserva" class="mg-calendar-selected">
              <small>RESUMEN DE TU RESERVA</small>
              <strong>{{claseCalendarioReserva.nombre}} · {{fechaCortaPortal(fechaElegidaCalendario)}}</strong>
              <span>{{horaClaseCorta(claseCalendarioReserva.hora_inicio)}}–{{horaClaseCorta(claseCalendarioReserva.hora_fin)}}</span>
            </div>
            <button *ngIf="errorDisponibilidadCalendario || (!cargandoCalendarioReserva && !fechasDisponiblesCalendario.length)"
              type="button" class="mg-calendar-retry" [disabled]="cargandoCalendarioReserva || reservaCreandoId>0"
              (click)="cargarDisponibilidadCalendario()">Actualizar disponibilidad</button>
            </div>
            <div class="mg-booking-actions">
              <button type="button" class="mg-booking-cancel"
                [disabled]="reservaCreandoId>0" (click)="cerrarCalendarioReserva()">Volver a Clases</button>
              <button type="button" class="mg-booking-submit"
                [disabled]="reservaCreandoId>0 || cargandoCalendarioReserva || !fechaElegidaCalendario"
                (click)="confirmarCalendarioReserva()">
                {{reservaCreandoId>0 ? 'Guardando reserva…' : 'Confirmar esta fecha'}} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </section>
        <section *ngIf="clasePendienteConfirmacion" class="mg-booking-overlay"
          role="presentation" (keydown.escape)="cerrarConfirmacionReserva()">
          <div class="mg-booking-dialog" role="dialog" aria-modal="true" [attr.aria-busy]="reservaCreandoId>0"
            aria-labelledby="mg-booking-title" aria-describedby="mg-booking-help" tabindex="-1">
            <div class="mg-booking-top">
              <span>CONFIRMA TU HORARIO</span>
              <button type="button" aria-label="Cerrar confirmación de reserva"
                [disabled]="reservaCreandoId>0" (click)="cerrarConfirmacionReserva()">×</button>
            </div>
            <h2 id="mg-booking-title">¿Reservar esta clase?</h2>
            <p id="mg-booking-help">Revisa la fecha y el horario. La reserva se guardará en tu cuenta solo cuando confirmes.</p>
            <div class="mg-booking-review">
              <div><small>CLASE</small><strong>{{clasePendienteConfirmacion.nombre}}</strong></div>
              <div><small>PRÓXIMA FECHA</small><strong>{{fechaProximaClaseLegible(clasePendienteConfirmacion)}}</strong></div>
              <div><small>HORARIO</small><strong>{{horaClaseCorta(clasePendienteConfirmacion.hora_inicio)}} – {{horaClaseCorta(clasePendienteConfirmacion.hora_fin)}}</strong></div>
              <div><small>ENTRENADOR</small><strong>{{nombrePersona(clasePendienteConfirmacion.entrenador) || 'Por confirmar'}}</strong></div>
            </div>
            <p class="mg-booking-warning" *ngIf="error" role="alert">{{error}}</p>
            <div class="mg-booking-actions">
              <button type="button" class="mg-booking-cancel" [disabled]="reservaCreandoId>0"
                (click)="cerrarConfirmacionReserva()">Volver a clases</button>
              <button type="button" class="mg-booking-submit" [disabled]="reservaCreandoId>0"
                (click)="confirmarReservaPendiente()">
                {{reservaCreandoId>0 ? 'Guardando reserva…' : 'Confirmar reserva'}} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </section>
        <section *ngIf="pedidoProducto" class="mallqui-order-overlay" role="presentation" (keydown.escape)="!pedidoProcesando && cerrarPedidoProducto()">
                <div class="mallqui-order-dialog" role="dialog" aria-modal="true" aria-labelledby="mallqui-order-heading" tabindex="-1">
                  <div class="mallqui-order-heading">
                    <div><span>COMPRA · MALLQUI GYM</span><h3 id="mallqui-order-heading">Detalles del producto</h3></div>
                    <button type="button" (click)="cerrarPedidoProducto()" [disabled]="pedidoProcesando" aria-label="Cerrar pedido">×</button>
                  </div>
                  <div *ngIf="!pedidoConfirmado; else pedidoEnviado" class="mallqui-order-details">
                    <div class="mallqui-order-product">
                      <div class="mg-order-detail-image-wrap">
                        <img class="mg-product-detail-photo" [src]="fotoCompletaProducto(pedidoProducto)" [alt]="pedidoProducto.nombre_producto" decoding="async" (error)="imagenProductoPresentacionError($event,pedidoProducto)">
                      </div>
                      <div class="mg-order-product-info">
                        <b>{{pedidoProducto.nombre_producto}}</b>
                        <small>Stock disponible: {{pedidoProducto.stock}} unidades</small>
                        <small>Máximo por pedido: {{cantidadMaximaPedido}} unidades</small>
                        <strong>S/ {{pedidoProducto.precio_venta | number:'1.2-2'}} por unidad</strong>
                      </div>
                    </div>
                    <section class="mg-product-purpose-detail" aria-label="Información de uso del producto"><h4>¿Para qué sirve este producto?</h4><p>{{paraQueSirveProducto(pedidoProducto)}}</p><small *ngIf="esSuplementoProducto(pedidoProducto)">Información general. Revisa los ingredientes, las precauciones y el modo de uso en el envase original.</small></section>
                    <label for="mallqui-product-quantity">¿Cuántas unidades necesitas?</label>
                    <div class="mallqui-order-quantity">
                      <button type="button" aria-label="Quitar una unidad" [disabled]="pedidoCantidad<=1" (click)="pedidoCantidad=pedidoCantidad-1">−</button>
                      <input id="mallqui-product-quantity" type="number" [min]="1" [max]="cantidadMaximaPedido" [(ngModel)]="pedidoCantidad" inputmode="numeric" [disabled]="pedidoProcesando" aria-label="Cantidad de unidades del pedido">
                      <button type="button" aria-label="Agregar una unidad" [disabled]="pedidoCantidad>=cantidadMaximaPedido" (click)="pedidoCantidad=pedidoCantidad+1">+</button>
                    </div>
                    <div class="mallqui-order-total" aria-live="polite"><span>Total estimado</span><strong>S/ {{pedidoProducto.precio_venta * pedidoCantidad | number:'1.2-2'}}</strong></div>
                    <p class="mallqui-order-note">Al continuar, se abrirá la página oficial de Mercado Pago para completar el cobro. La boleta estará disponible después de su emisión oficial.</p>
                    <p *ngIf="pedidoError" class="mallqui-order-error" role="alert">{{pedidoError}}</p>
                    <div *ngIf="enlacePagoSeguroProducto && enlacePagoSeguroProductoId===NumberProductoId(pedidoProducto) && enlacePagoSeguroCantidad===pedidoCantidad"
                         class="mg-product-checkout-recovery" role="status">
                      <span>El pago seguro está preparado. Si no se abrió automáticamente:</span>
                      <a [href]="enlacePagoSeguroProducto" target="_self" rel="noopener noreferrer">Continuar al pago oficial →</a>
                      <small>La compra todavía no figura pagada.</small>
                    </div>
                    <div class="mallqui-order-buttons">
                      <button type="button" class="mallqui-order-cancel" (click)="agregarAlCarrito()" [disabled]="pedidoProcesando">Añadir al carrito</button>
                      <button type="button" class="mallqui-order-confirm" (click)="avanzarPagoProducto()" [disabled]="pedidoProcesando || pedidoCantidad<1 || pedidoCantidad>cantidadMaximaPedido || pedidoCantidad%1!==0">{{pedidoProcesando ? 'Conectando...' : 'Pagar ahora'}}</button>
                    </div>
                  </div>
                  <ng-template #pedidoEnviado>
                    <div class="mallqui-order-success" role="status">
                      <span>✓</span><h4>Pedido registrado</h4>
                      <div class="mg-order-receipt" aria-label="Resumen del pedido">
                         <div><small>NÚMERO DE PEDIDO</small><b>#{{pedidoConfirmado?.id_pedido || 'Por asignar'}}</b></div>
                         <div><small>PRODUCTO</small><b>{{pedidoConfirmado?.producto?.nombre_producto || pedidoProducto.nombre_producto}}</b></div>
                         <div><small>CANTIDAD</small><b>{{pedidoConfirmado?.cantidad || pedidoCantidad}} unidad(es)</b></div>
                         <div><small>FORMA DE PAGO</small><b>{{pedidoConfirmado?.metodo_pago || metodoPagoProducto}}</b></div>
                         <div><small>ESTADO</small><b>Pendiente de confirmación</b></div>
                       </div>
                      <p>Tu solicitud fue recibida. Recepción confirmará el cobro y la entrega. Cuando la venta esté registrada y se emita su boleta electrónica, podrás consultarla en Mis pagos.</p>
                      <div class="mallqui-order-buttons">
                        <button type="button" class="mallqui-order-cancel" (click)="cerrarPedidoProducto()">Cerrar</button>
                        <button type="button" class="mallqui-order-confirm" (click)="cerrarPedidoProducto(); abrirModulo('pagos')">Ver mis pagos</button>
                      </div>
                    </div>
                  </ng-template>
                </div>
              </section>

        <section *ngIf="carritoAbierto" class="mallqui-order-overlay" role="presentation"
          (keydown.escape)="cerrarCarritoProductos()">
          <div class="mallqui-order-dialog mg-cart-dialog" role="dialog" aria-modal="true"
            aria-labelledby="mg-cart-title" tabindex="-1">
            <header class="mallqui-order-heading">
              <div><span>PRODUCTOS · MALLQUI GYM</span><h3 id="mg-cart-title">{{carritoConfirmado ? 'Solicitud registrada' : (pasoCarritoProducto==='pago' ? 'Forma de pago del carrito' : 'Mi carrito')}}</h3></div>
              <button type="button" [disabled]="carritoProcesando" (click)="cerrarCarritoProductos()" aria-label="Cerrar carrito">×</button>
            </header>
            <ng-container *ngIf="!carritoConfirmado; else carritoEnviado">
              <p class="mg-cart-description">Revisa las cantidades y el importe antes de abrir directamente el pago oficial de Mercado Pago.</p>
              <div class="mg-cart-items" *ngIf="carritoProductos.length; else carritoVacio">
                <article *ngFor="let item of carritoProductos">
                  <div class="mg-cart-item-image">
                    <img class="mg-product-cart-photo" [src]="fotoCompletaProducto(item)" [alt]="item.nombre_producto" decoding="async" (error)="imagenProductoPresentacionError($event,item)">
                  </div>
                  <div class="mg-cart-item-info">
                    <b>{{item.nombre_producto}}</b>
                    <small>S/ {{item.precio_venta | number:'1.2-2'}} por unidad</small>
                    <div class="mg-cart-quantity">
                      <button type="button" [disabled]="carritoProcesando || item.cantidad<=1"
                        [attr.aria-label]="'Reducir '+item.nombre_producto"
                        (click)="ajustarCantidadCarrito(item,-1)">−</button>
                      <strong>{{item.cantidad}}</strong>
                      <button type="button" [disabled]="carritoProcesando || item.cantidad>=item.stock || item.cantidad>=10"
                        [attr.aria-label]="'Aumentar '+item.nombre_producto"
                        (click)="ajustarCantidadCarrito(item,1)">+</button>
                      <button type="button" class="mg-cart-remove" [disabled]="carritoProcesando"
                        (click)="quitarDelCarrito(item.id_producto)">Quitar</button>
                    </div>
                  </div>
                  <strong class="mg-cart-item-price">S/ {{item.precio_venta * item.cantidad | number:'1.2-2'}}</strong>
                </article>
              </div>
              <ng-template #carritoVacio>
                <p class="mg-calendar-status">Tu carrito está vacío. Explora Productos y selecciona un artículo.</p>
              </ng-template>
              <div class="mg-cart-total">
                <span>{{carritoCantidadTotal}} {{carritoCantidadTotal===1 ? 'producto' : 'productos'}} · Total referencial</span>
                <strong>S/ {{carritoTotalReferencial | number:'1.2-2'}}</strong>
              </div>
              <p class="mg-cart-disclaimer">El cobro se procesa exclusivamente en Mercado Pago. Tu compra aparecerá pagada cuando el proveedor confirme la transacción.</p>
              <p *ngIf="carritoError" class="mallqui-order-error" role="alert">{{carritoError}}</p>
              <div *ngIf="enlacePagoSeguroCarrito" class="mg-product-checkout-recovery" role="status">
                <span>Tu carrito está preparado para el pago. Si no se abrió automáticamente:</span>
                <a [href]="enlacePagoSeguroCarrito" target="_self" rel="noopener noreferrer">Ir al pago oficial de Mercado Pago →</a>
                <small>Solo Mercado Pago confirmará el cobro. No vuelvas a crear otro pedido para este carrito.</small>
              </div>
              <div class="mallqui-order-buttons">
                <button type="button" class="mallqui-order-cancel" [disabled]="carritoProcesando"
                  (click)="cerrarCarritoProductos()">Seguir viendo productos</button>
                <button type="button" class="mallqui-order-confirm" [disabled]="carritoProcesando || !carritoProductos.length"
                  (click)="avanzarPagoCarrito()">
                  {{carritoProcesando ? 'Conectando al pago...' : 'Pagar ahora'}}
                </button>
              </div>
            </ng-container>
            <ng-template #carritoEnviado>
              <div class="mallqui-order-success" role="status">
                <span>✓</span>
                <h4>Tu solicitud quedó guardada</h4>
                <div class="mg-order-receipt">
                  <div><small>N.º DE SOLICITUD</small><b>#{{carritoConfirmado?.id_pedido}}</b></div>
                  <div><small>ARTÍCULOS</small><b>{{carritoConfirmado?.cantidad}}</b></div>
                  <div><small>TOTAL REFERENCIAL</small><b>S/ {{carritoConfirmado?.total_referencial | number:'1.2-2'}}</b></div>
                  <div><small>FORMA DE PAGO</small><b>{{carritoConfirmado?.metodo_pago || metodoPagoCarrito}}</b></div>
                  <div><small>ESTADO</small><b>Pendiente de confirmación</b></div>
                </div>
                <p>Recepción revisará tu pedido. Todavía no se ha cobrado ni descontado stock. La boleta electrónica del Perú estará disponible en Mis pagos después del cobro y su emisión tributaria.</p>
                <div class="mallqui-order-buttons">
                  <button type="button" class="mallqui-order-cancel" (click)="cerrarCarritoProductos()">Cerrar</button>
                  <button type="button" class="mallqui-order-confirm"
                    (click)="cerrarCarritoProductos();abrirModulo('pagos')">Ver mis pagos</button>
                </div>
              </div>
            </ng-template>
          </div>
        </section>

        <section *ngIf="!['inicio','casa','rutinas','clases','progreso','reservas','pagos','avisos','productos','bienestar','perfil','asistencias','pedidos'].includes(moduloActivo)" class="member-page-context" [class.mg-context-support]="moduloActivo==='soporte'">
          <div>
            <span>MI ESPACIO · MALLQUI GYM</span>
            <h2>{{tituloModuloActual}}</h2>
            <p>{{moduloActivo==='soporte' ? 'Elige un tema, envía tu consulta y consulta la respuesta desde tu cuenta.' : subtituloModuloActual}}</p>
          </div>
        </section>

        <app-pedidos-cliente *ngIf="moduloActivo==='pedidos'"
          (verProductos)="abrirModulo('productos')"
          (verAyuda)="abrirModulo('soporte')">
        </app-pedidos-cliente>

        <section *ngIf="moduloActivo==='inicio'" class="member-dashboard mallqui-apex-home member-enter-up">

          <section class="mallqui-apex-hero">
            <img class="mallqui-apex-static" src="assets/mallqui/mallqui-hero-interior-4k.webp" alt="" aria-hidden="true">
            <div class="mallqui-apex-carousel" aria-hidden="true">
              <img class="mallqui-apex-slide slide-1" src="assets/mallqui/mallqui-hero-interior-4k.webp" alt="" fetchpriority="high" decoding="async">
              <img class="mallqui-apex-slide slide-2" src="assets/mallqui/mallqui-referencia-gym-equipos-4k.webp" alt="" decoding="async">
              <img class="mallqui-apex-slide slide-3" src="assets/mallqui/mallqui-foto-real-cardio-4k.webp" alt="" decoding="async">
              <img class="mallqui-apex-slide slide-4" src="assets/mallqui/mallqui-referencia-foto-personas-4k.webp" alt="" decoding="async">
            </div>
            <div class="mallqui-apex-shade" aria-hidden="true"></div>

            <div class="mallqui-apex-social" aria-hidden="true">
              <span>MG</span><i></i><small>MALLQUI GYM</small>
            </div>

            <div class="mallqui-apex-copy">
              <span class="mallqui-apex-kicker">TU ESPACIO · MALLQUI GYM</span>
              <h1>TU ENTRENAMIENTO,<br><strong>A TU RITMO.</strong></h1>
              <h2>Tu espacio personal en Mallqui Gym.</h2>
              <p>Hola, <b>{{nombreCorto}}</b>. Tu entrenador te indica qué ejercicios hacer. Aquí puedes consultar tu rutina, reservar clases y revisar tu membresía.</p>

              <div *ngIf="cargando" class="mg-home-data-loading" role="status" aria-live="polite">
                <span class="mg-home-loading-dot" aria-hidden="true"></span>
                Consultando tu información personal…
              </div>
              <div *ngIf="!cargando && !portalCargado" class="mg-home-data-error" role="alert">
                <p>No se pudieron consultar los datos de tu cuenta. La pantalla principal sigue disponible.</p>
                <button type="button" (click)="cargar()">Reintentar carga de datos <span aria-hidden="true">↻</span></button>
              </div>

              <div class="mallqui-apex-actions" *ngIf="portalCargado">
                <button type="button" class="apex-primary" (click)="irMasInformacionInicio()" title="Bajar a la información de mi entrenamiento">
                  <span>Más información</span><em>↓</em>
                </button>
                <button type="button" class="apex-secondary" (click)="abrirModulo(tieneRutinaAsignadaGym ? 'rutinas' : 'progreso')">
                  <span>{{tieneRutinaAsignadaGym ? 'Mis ejercicios' : 'Mi progreso'}}</span><em>↗</em>
                </button>
              </div>

              <div class="mallqui-apex-proof">
                <span><i>✓</i>Ejercicios indicados por tu entrenador</span>
                <span><i>✓</i>Seguimiento de tus actividades</span>
                <span><i>✓</i>Seguimiento personal</span>
              </div>
            </div>

            <aside class="mallqui-apex-coach" *ngIf="portalCargado && rutinaActual?.entrenador">
              <div class="apex-coach-top">
                <span>GUÍA EN SALA</span>
                <b><i></i>{{rutinaActual?.entrenador ? 'Entrenador asignado' : 'Disponible'}}</b>
              </div>
              <div class="apex-coach-body">
                <img src="assets/mallqui/mallqui-trainer-4k.webp" alt="Personal de Mallqui Gym">
                <div>
                  <h3>{{rutinaActual?.entrenador ? nombreEntrenador : 'Personal de Mallqui Gym'}}</h3>
                  <p>{{rutinaActual?.entrenador ? 'Tu entrenador puede orientarte durante la sesión y revisar tu rutina.' : 'Recibe orientación del personal y solicita tu rutina desde tu cuenta.'}}</p>
                </div>
              </div>
              <button type="button" (click)="tieneRutinaAsignadaGym ? abrirModulo('rutinas') : solicitarRutinaAlPersonal()" [disabled]="procesandoSolicitudRutina">
                {{tieneRutinaAsignadaGym ? 'Ver mi rutina' : 'Solicitar rutina'}} <span>→</span>
              </button>
            </aside>

            <div class="mallqui-apex-bottom" *ngIf="portalCargado">
              <div>
                <small>MI RUTINA</small>
                <b>{{tieneRutinaAsignadaGym ? 'ASIGNADA' : 'PENDIENTE'}}</b>
                <span>indicada por el entrenador</span>
              </div>
              <div>
                <small>RESERVAS</small>
                <b>{{showcaseReservas}}</b>
                <span>activas</span>
              </div>
              <div>
                <small>PROGRESO</small>
                <b>{{showcaseProgreso}}%</b>
                <span>meta mensual</span>
              </div>
              <div>
                <small>MEMBRESÍA</small>
                <b>{{membresiaActual ? 'ACTIVA' : 'PENDIENTE'}}</b>
                <span>{{membresiaActual ? (diasRestantesMembresia + ' días restantes') : 'Revisa tus planes'}}</span>
              </div>
            </div>

            <div class="mallqui-apex-scroll" aria-hidden="true"><span>SCROLL</span><i>↓</i></div>
          </section>

          <!-- La portada conserva el único botón del siguiente paso.
               El estado detallado se consulta en las tarjetas de Mi actividad. -->

          <!-- Resumen real del socio: referencias funcionales de GymFIT, identidad Mallqui.
               El carrusel mallqui-apex-hero de arriba permanece intacto. -->
          <section id="mg-informacion-inicio" class="mallqui-apex-dashboard mg-overview-home" *ngIf="portalCargado" aria-label="Resumen de mi entrenamiento" style="scroll-margin-top: 90px;">
            <header class="mg-overview-heading">
              <div class="mg-overview-heading-copy">
                <span>MI ESPACIO · MALLQUI GYM</span>
                <h2>Hola, {{nombreCorto}}</h2>
                <p>Tu entrenamiento, membresía y actividad en un solo lugar.</p>
              </div>
              <div class="mg-overview-last-visit">
                <i aria-hidden="true"></i>
                {{ultimaAsistencia ? 'Última visita: '+fechaCortaPortal(ultimaAsistencia.fecha_hora_entrada) : 'Aún sin visitas registradas'}}
              </div>
            </header>

            <div class="mg-overview-grid">
              <article class="mg-overview-routine" aria-label="Rutina activa">
                <span class="mg-overview-routine-pill">
                  <i aria-hidden="true"></i>
                  {{tieneRutinaAsignadaGym ? 'Rutina activa' : (solicitudRutinaPendiente ? 'Rutina en preparación' : 'Sin rutina activa')}}
                </span>
                <h3>{{tieneRutinaAsignadaGym ? rutinaActual.nombre_rutina : (solicitudRutinaPendiente ? 'Tu entrenador está preparando tu plan' : 'Comienza con tu rutina')}}</h3>
                <p>{{tieneRutinaAsignadaGym ? (rutinaActual.objetivo || 'Plan indicado por tu entrenador') : (solicitudRutinaPendiente ? 'Recibirás indicaciones cuando el entrenador publique tus ejercicios.' : 'Revisa tus rutinas o solicita un plan personalizado.')}}</p>
                <div class="mg-overview-routine-spacer"></div>
                <div class="mg-overview-progress-track" [attr.aria-label]="'Indicador mensual de actividad, '+showcaseProgreso+' por ciento'">
                  <span [style.width.%]="showcaseProgreso"></span>
                </div>
                <div class="mg-overview-routine-meta">
                  <small>{{showcaseAsistencias}} {{showcaseAsistencias===1 ? 'asistencia' : 'asistencias'}} este mes</small>
                  <strong>{{showcaseProgreso}}% de actividad</strong>
                </div>
                <button type="button" (click)="abrirModulo('rutinas')">
                  {{tieneRutinaAsignadaGym ? 'Ver entrenamiento de hoy' : 'Ver mis rutinas'}} <span aria-hidden="true">→</span>
                </button>
              </article>

              <article class="mg-overview-payment" aria-label="Próxima renovación de membresía">
                <span class="mg-overview-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <rect x="3" y="5" width="18" height="16" rx="1"/><path d="M7 3v4M17 3v4M3 10h18"/>
                  </svg>
                </span>
                <small>Próxima renovación</small>
                <h3>{{membresiaActual ? fechaCortaPortal(membresiaActual.fecha_fin) : 'Sin fecha programada'}}</h3>
                <div class="mg-overview-payment-plan">
                  <span>{{membresiaActual ? nombreMembresiaVisible(membresiaActual) : 'Sin membresía activa'}}</span>
                  <strong *ngIf="precioMembresiaVigente !== null">S/ {{precioMembresiaVigente | number:'1.2-2'}}</strong>
                </div>
                <p class="mg-overview-payment-note">La fecha indica el fin de vigencia; cualquier renovación se confirma con recepción.</p>
                <button type="button" (click)="abrirPagosDesdeInicio()">Ver pagos</button>
              </article>

              <article class="mg-overview-progress" aria-label="Mi progreso">
                <div class="mg-overview-card-heading">
                  <div><h3>Tu progreso</h3><small>Actividad registrada en Mallqui Gym</small></div>
                  <button type="button" (click)="abrirModulo('progreso')">Ver detalle <span aria-hidden="true">→</span></button>
                </div>
                <div class="mg-overview-progress-value">
                  <strong>{{showcaseProgreso}}<span>%</span></strong>
                  <p>Indicador de actividad mensual</p>
                </div>
                <div class="mg-overview-progress-track">
                  <span [style.width.%]="showcaseProgreso"></span>
                </div>
                <div class="mg-overview-progress-numbers">
                  <div><b>{{showcaseAsistencias}}</b><small>Asistencias del mes</small></div>
                  <div><b>{{showcaseRutinas}}</b><small>Rutinas registradas</small></div>
                  <div><b>{{showcaseReservas}}</b><small>Reservas activas</small></div>
                </div>
              </article>

              <article class="mg-overview-membership" aria-label="Estado de membresía">
                <div class="mg-overview-card-heading">
                  <div><h3>Estado de membresía</h3><small>{{membresiaActual ? nombreMembresiaVisible(membresiaActual) : 'Aún no tienes membresía activa'}}</small></div>
                  <span class="mg-overview-membership-pill" [class.is-inactive]="!membresiaActual">
                    <i aria-hidden="true"></i>{{membresiaActual ? 'Activa' : 'Pendiente'}}
                  </span>
                </div>
                <dl class="mg-overview-membership-list">
                  <div><dt>Vigencia</dt><dd>{{membresiaActual ? (fechaCortaPortal(membresiaActual.fecha_inicio)+' – '+fechaCortaPortal(membresiaActual.fecha_fin)) : 'Sin vigencia'}}</dd></div>
                  <div><dt>Días restantes</dt><dd>{{membresiaActual ? diasRestantesMembresia : 0}}</dd></div>
                  <div><dt>Entrenamiento</dt><dd>{{tieneRutinaAsignadaGym ? 'Rutina asignada' : 'Por asignar'}}</dd></div>
                </dl>
                <button type="button" (click)="abrirConsultaMembresiaDesdeInicio()">Consultar membresía <span aria-hidden="true">→</span></button>
              </article>
            </div>

          </section>

        </section>

        <section *ngIf="moduloActivo==='productos' && modulosConsultados.has('productos')" class="member-shop-page member-enter-up" aria-label="Productos del gimnasio">
          <header class="wix-products-head">
            <div class="wix-products-head-copy">
              <small>TIENDA · MALLQUI GYM</small>
              <h1>Productos del gimnasio</h1>
              <p>Elige un producto, comprueba su precio y cantidad, y envía el pedido a recepción.</p>
            </div>
            <div class="wix-products-head-actions">
              <button type="button" class="wix-products-cart" (click)="abrirCarritoProductos()">
                <svg class="mg-header-action-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 2-1.58L22 7H5"/></svg> Mi carrito <b>{{carritoCantidadTotal}}</b>
              </button>
              <button type="button" class="wix-products-orders" (click)="abrirModulo('pagos')">
                <svg class="mg-header-action-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg> Mis pagos <span aria-hidden="true">→</span>
              </button>
            </div>
          </header>
            <section class="mallqui-products-home" [class.order-open]="!!pedidoProducto">
              <header class="mallqui-products-home-head">
                <div>
                  <span>CATÁLOGO</span>
                   <h3>Elige tus productos</h3>
                   <p>Productos del gimnasio y artículos de marcas reales. Compra los disponibles; en los de referencia, consulta primero el precio y las existencias.</p>
                </div>
              </header>

              <div class="mg-shop-search">
                <label for="mg-product-search">¿Qué producto necesitas?</label>
                <input id="mg-product-search" type="search" name="busquedaProducto"
                  [(ngModel)]="busquedaProducto" placeholder="Busca por nombre o categoría..." autocomplete="off">
              </div>
              <div class="mg-shop-utility" aria-label="Preferencias del catálogo">
                  <label class="mg-shop-stock-only">
                    <input type="checkbox" [(ngModel)]="soloProductosConStock" name="soloStockCliente">
                    <span>Solo disponibles</span>
                  </label>
                  <label class="mg-shop-sort-label" for="mg-shop-sort">Ordenar por
                    <select id="mg-shop-sort" [(ngModel)]="ordenarProductosCliente" name="ordenProductosCliente">
                      <option value="disponibilidad">Disponibilidad</option>
                      <option value="precio-asc">Menor precio</option>
                      <option value="precio-desc">Mayor precio</option>
                      <option value="nombre">Nombre A-Z</option>
                    </select>
                  </label>
                  <span class="mg-shop-result-count" role="status">{{productosInicioVisibles.length}} de {{productosDisponibles.length}} productos</span>
                  <button type="button" class="mg-shop-reset" *ngIf="busquedaProducto || categoriaProductoSeleccionada!=='Todas' || soloProductosConStock || ordenarProductosCliente!=='disponibilidad'"
                    (click)="limpiarFiltrosProductosCliente()">Restablecer filtros</button>
              </div>
              <div class="mg-cart-banner" *ngIf="carritoProductos.length" role="region" aria-label="Resumen de productos seleccionados">
                <span><strong>{{carritoCantidadTotal}} artículo(s) en tu carrito</strong>
                  <small>Total referencial: S/ {{carritoTotalReferencial | number:'1.2-2'}}</small></span>
                <button type="button" (click)="abrirCarritoProductos()">Revisar carrito <span aria-hidden="true">→</span></button>
              </div>
              <div class="mg-shop-categories" role="group" aria-label="Filtrar productos por categoría" *ngIf="categoriasProductoInicio.length > 1">
                <button type="button" [class.active]="categoriaProductoSeleccionada==='Todas'"
                  [attr.aria-pressed]="categoriaProductoSeleccionada==='Todas'"
                  (click)="categoriaProductoSeleccionada='Todas'">Todos</button>
                <button type="button" *ngFor="let categoria of categoriasProductoInicio"
                  [class.active]="categoriaProductoSeleccionada===categoria"
                  [attr.aria-pressed]="categoriaProductoSeleccionada===categoria"
                  (click)="categoriaProductoSeleccionada=categoria">{{categoria}}</button>
              </div>
              <div class="mallqui-products-home-grid" *ngIf="productosDisponibles.length && productosInicioVisibles.length; else sinProductosInicio">
                <article *ngFor="let p of productosInicioVisibles" class="mallqui-product-purchase-card">
                  <div class="mallqui-product-home-media" [class.has-photo]="!!p.foto || !!imagenProductoIA(p)" [class.mg-ai-photo]="!!imagenProductoIA(p)" [class.mg-real-brand-photo]="!imagenProductoIA(p)">
                    <img class="mallqui-product-photo-hero" [src]="fotoCompletaProducto(p)" [alt]="p.nombre_producto || 'Producto del gimnasio'" loading="lazy" decoding="async" (load)="prepararFondoFotoMarca($event,p)" (error)="imagenProductoPresentacionError($event,p)">
                  </div>
                  <div class="mallqui-product-home-copy">
                    <span>{{nombreCategoriaProductoInicio(p)}}</span>
                    <h4>{{p.nombre_producto}}</h4>
                    <p class="mg-product-purpose"><strong>¿Para qué sirve?</strong> {{paraQueSirveProducto(p)}}</p>
                    <div>
                      <b>{{p.precio_venta>0 ? ('S/ '+(p.precio_venta | number:'1.2-2')) : 'Precio por confirmar'}}</b>
                    </div>
                  </div>
                  <span class="mallqui-product-home-status" [class.sin-stock]="p.stock<=0 || p.precio_venta<=0">
                    {{esProductoPorConfirmar(p) ? 'POR CONFIRMAR' : (p.stock>0 && p.precio_venta>0 ? 'DISPONIBLE' : 'AGOTADO')}}
                  </span>
                  <button *ngIf="esProductoPorConfirmar(p)" type="button" class="mallqui-product-order-button mg-product-coming-soon"
                    (click)="abrirModulo('soporte')" title="Consultar disponibilidad de este artículo al personal">
                    Consultar disponibilidad <span>→</span>
                  </button>
                  <button *ngIf="!esProductoPorConfirmar(p)" type="button" class="mallqui-product-order-button"
                    [disabled]="p.stock<=0 || p.precio_venta<=0 || compraDirectaProcesandoId>0"
                    (click)="pagarProductoDirecto(p,1)">
                    {{compraDirectaProcesandoId===p.id_producto ? 'Abriendo pago seguro...' : (p.stock>0 && p.precio_venta>0 ? 'Comprar ahora' : 'Agotado')}} <span>→</span>
                  </button>
                  <p *ngIf="errorPagoEnLinea && errorPagoProductoId===NumberProductoId(p)"
                     class="mg-product-pay-error" role="alert">{{errorPagoEnLinea}}</p>
                  <div *ngIf="enlacePagoSeguroProducto && enlacePagoSeguroProductoId===NumberProductoId(p) && enlacePagoSeguroCantidad===1"
                       class="mg-product-checkout-recovery" role="status">
                    <span>El pago seguro está preparado para este producto. Si no se abrió automáticamente:</span>
                    <a [href]="enlacePagoSeguroProducto" target="_self" rel="noopener noreferrer">Ir al pago oficial de Mercado Pago →</a>
                    <small>El pedido sigue pendiente. No se ha realizado ningún cobro todavía.</small>
                  </div>
                  <button *ngIf="!esProductoPorConfirmar(p) && p.stock>0 && p.precio_venta>0" type="button"
                    class="mg-product-detail-secondary" [disabled]="compraDirectaProcesandoId>0"
                    (click)="abrirPedidoProducto(p)">Ver detalles y elegir cantidad</button>
                </article>
              </div>

              <ng-template #sinProductosInicio>
                <div class="mallqui-products-home-empty">
                  <b>{{busquedaProducto || categoriaProductoSeleccionada!=='Todas' || soloProductosConStock ? 'No encontramos productos con esos filtros' : 'No hay productos publicados'}}</b>
                  <p>{{busquedaProducto || categoriaProductoSeleccionada!=='Todas' || soloProductosConStock ? 'Prueba con otro nombre o elimina los filtros.' : 'Cuando administración publique productos, aparecerán aquí con precio y stock.'}}</p>
                  <button *ngIf="busquedaProducto || categoriaProductoSeleccionada!=='Todas' || soloProductosConStock || ordenarProductosCliente!=='disponibilidad'" type="button" class="mg-shop-clear" (click)="limpiarFiltrosProductosCliente()">Mostrar todos</button>
                </div>
              </ng-template>




            </section>

        </section>

        <section *ngIf="moduloActivo==='bienestar'" class="member-wellbeing-page mg-wix-redesign member-enter-up" aria-label="Bienestar y entrenamiento">
          <header class="mg-subpage-heading" aria-labelledby="mg-wix-bienestar-titulo">
            <div class="mg-wix-bienestar-copy">
              <span class="mg-wix-bienestar-eyebrow"><i aria-hidden="true"></i> ENTRENAMIENTO PERSONAL · MALLQUI GYM</span>
              <h1 id="mg-wix-bienestar-titulo">CONSEJOS PARA <em>ENTRENAR.</em></h1>
              <p>Muévete con propósito. Encuentra el enfoque que mejor se adapte a ti y comienza tu entrenamiento acompañado por Mallqui Gym.</p>
              <div class="mg-wix-bienestar-actions">
                <button type="button" class="mg-wix-bienestar-start" (click)="abrirModulo('casa')">Empezar a entrenar <span aria-hidden="true">↗</span></button>
                <a href="#mg-wix-bienestar-enfoques">Explorar los enfoques <span aria-hidden="true">↓</span></a>
              </div>
              <div class="mg-wix-bienestar-proof">
                <strong>05 <span>enfoques</span></strong>
                <span class="mg-wix-bienestar-rule" aria-hidden="true"></span>
                <p>Cardio, fuerza, acondicionamiento y movimiento adaptado a tu objetivo.</p>
              </div>
            </div>
            <div class="mg-wix-bienestar-visual">
              <img src="assets/mallqui/mallqui-hero-interior-4k.webp" alt="Interior real de Mallqui Gym con máquinas de entrenamiento" fetchpriority="high">
              <div class="mg-wix-bienestar-photo-label"><small>PUCALLPA · PERÚ</small><strong>Tu progreso comienza aquí.</strong></div>
              <button type="button" class="mg-wix-bienestar-back" (click)="abrirModulo('inicio')">← Volver al inicio</button>
            </div>
          </header>
          <div class="mg-wix-bienestar-strip" aria-label="Orientación del gimnasio">
            <strong>MALLQUI GYM <span aria-hidden="true">✳</span></strong>
            <span>ENTRENA MEJOR</span>
            <span>PROGRESA A TU RITMO</span>
            <span>ENCUENTRA TU OBJETIVO</span>
          </div>
          <section class="mallqui-focus-section" id="mg-wix-bienestar-enfoques">
            <div class="mallqui-focus-head">
              <div>
                <span>ENFOQUES DE ENTRENAMIENTO</span>
                <h2>Tu entrenamiento, <em>tu objetivo.</em></h2>
              </div>
              <p>Opciones de entrenamiento que Mallqui Gym puede trabajar contigo según tu rutina y la orientación del personal.</p>
            </div>

            <div class="mallqui-focus-grid">
              <article class="focus-action-card" role="button" tabindex="0"
                       aria-label="Ver entrenamiento cardiovascular"
                       (click)="abrirEnfoqueEntrenamiento('Cardiovascular')"
                       (keydown.enter)="abrirEnfoqueEntrenamiento('Cardiovascular')">
                <span class="focus-index">01</span>
                <div class="focus-icon focus-photo"><img src="assets/mallqui/mallqui-foto-real-cardio-4k.webp" alt="Entrenamiento cardiovascular en caminadora"></div>
                <small>RESISTENCIA Y SALUD</small>
                <h3>Cardiovascular</h3>
                <p>Trabajo de resistencia, capacidad cardiovascular y acondicionamiento general.</p>
                <span class="focus-card-action">Ver entrenamiento <b>→</b></span>
              </article>

              <article class="focus-action-card" role="button" tabindex="0"
                       aria-label="Ver entrenamiento para masa muscular"
                       (click)="abrirEnfoqueEntrenamiento('Masa muscular')"
                       (keydown.enter)="abrirEnfoqueEntrenamiento('Masa muscular')">
                <span class="focus-index">02</span>
                <div class="focus-icon focus-photo"><img src="assets/mallqui/mallqui-referencia-gym-equipos-4k.webp" alt="Entrenamiento de fuerza con pesas"></div>
                <small>FUERZA</small>
                <h3>Masa muscular</h3>
                <p>Rutinas orientadas al desarrollo de fuerza y masa muscular con seguimiento del gimnasio.</p>
                <span class="focus-card-action">Ver entrenamiento <b>→</b></span>
              </article>

              <article class="focus-action-card" role="button" tabindex="0"
                       aria-label="Ver entrenamiento de tonificación"
                       (click)="abrirEnfoqueEntrenamiento('Tonificación')"
                       (keydown.enter)="abrirEnfoqueEntrenamiento('Tonificación')">
                <span class="focus-index">03</span>
                <div class="focus-icon focus-photo"><img src="assets/mallqui/mallqui-referencia-foto-personas-4k.webp" alt="Acondicionamiento y tonificación en gimnasio"></div>
                <small>ACONDICIONAMIENTO</small>
                <h3>Tonificación</h3>
                <p>Trabajo equilibrado de fuerza, resistencia y control corporal.</p>
                <span class="focus-card-action">Ver entrenamiento <b>→</b></span>
              </article>

              <article class="focus-action-card" role="button" tabindex="0"
                       aria-label="Ver entrenamiento CrossFit"
                       (click)="abrirEnfoqueEntrenamiento('CrossFit')"
                       (keydown.enter)="abrirEnfoqueEntrenamiento('CrossFit')">
                <span class="focus-index">04</span>
                <div class="focus-icon focus-photo"><img src="assets/mallqui/mallqui-hero-interior-4k.webp" alt="Entrenamiento funcional en gimnasio"></div>
                <small>ENTRENAMIENTO FUNCIONAL</small>
                <h3>CrossFit</h3>
                <p>Sesiones funcionales de intensidad adaptada, combinando fuerza, movilidad y resistencia.</p>
                <span class="focus-card-action">Ver entrenamiento <b>→</b></span>
              </article>

              <article class="focus-action-card" role="button" tabindex="0"
                       aria-label="Ver entrenamiento para pérdida de peso"
                       (click)="abrirEnfoqueEntrenamiento('Pérdida de peso')"
                       (keydown.enter)="abrirEnfoqueEntrenamiento('Pérdida de peso')">
                <span class="focus-index">05</span>
                <div class="focus-icon focus-photo"><img src="assets/mallqui/mallqui-foto-real-cardio-4k.webp" alt="Cardio y acondicionamiento en caminadora"></div>
                <small>AERÓBICO + ANAERÓBICO</small>
                <h3>Pérdida de peso</h3>
                <p>Trabajo cardiovascular y de acondicionamiento orientado a mejorar la condición física.</p>
                <span class="focus-card-action">Ver entrenamiento <b>→</b></span>
              </article>
            </div>

          </section>

          <section class="mallqui-wellbeing-section">
            <div class="mallqui-wellbeing-head">
              <div>
                <span>ACTIVIDAD FÍSICA Y BIENESTAR</span>
                <h2>Movimiento que <em>transforma.</em></h2>
                <p>Referencia informativa basada en el material del gimnasio sobre sedentarismo y actividad física.</p>
              </div>
              <b>MENOS SEDENTARISMO · MÁS MOVIMIENTO</b>
            </div>

            <div class="mallqui-wellbeing-grid">
              <article>
                <span class="wellbeing-index">01</span>
                <div class="wellbeing-icon wellbeing-photo"><img src="assets/mallqui/mallqui-foto-real-cardio-4k.webp" alt="Actividad cardiovascular y resistencia"></div>
                <small>SALUD CARDIOVASCULAR</small>
                <h3>Resistencia y corazón</h3>
                <p>La actividad física regular puede apoyar la resistencia cardiovascular y la salud general. Si una persona tiene hipertensión, enfermedad cardiaca u otra condición diagnosticada, su entrenamiento debe seguir indicaciones profesionales.</p>
                <button type="button" (click)="abrirEnfoqueEntrenamiento('Cardiovascular')">Ver enfoque cardiovascular <span>→</span></button>
              </article>

              <article>
                <span class="wellbeing-index">02</span>
                <div class="wellbeing-icon wellbeing-photo"><img src="assets/mallqui/mallqui-referencia-gym-equipos-4k.webp" alt="Fuerza muscular y movilidad"></div>
                <small>MÚSCULO Y ESQUELETO</small>
                <h3>Fuerza y movilidad</h3>
                <p>El trabajo progresivo de fuerza y movilidad ayuda a mantener la función física. Ante dolor lumbar, lesión, osteoporosis o molestias articulares, el ejercicio debe adaptarse con orientación adecuada.</p>
                <button type="button" (click)="abrirEnfoqueEntrenamiento('Tonificación')">Ver enfoque de tonificación <span>→</span></button>
              </article>

              <article>
                <span class="wellbeing-index">03</span>
                <div class="wellbeing-icon wellbeing-photo"><img src="assets/mallqui/mallqui-referencia-foto-personas-4k.webp" alt="Meditación y bienestar mental"></div>
                <small>BIENESTAR MENTAL</small>
                <h3>Actividad y estado de ánimo</h3>
                <p>Mantenerse activo puede apoyar el bienestar, el descanso y el manejo del estrés. No reemplaza la atención de un profesional cuando existen problemas de salud mental.</p>
                <button type="button" (click)="abrirEnfoqueEntrenamiento('Cardiovascular')">Ver actividad guiada <span>→</span></button>
              </article>

              <article>
                <span class="wellbeing-index">04</span>
                <div class="wellbeing-icon wellbeing-photo"><img src="assets/mallqui/mallqui-hero-interior-4k.webp" alt="Acondicionamiento físico y salud metabólica"></div>
                <small>SALUD METABÓLICA</small>
                <h3>Acondicionamiento general</h3>
                <p>Combinar movimiento, fuerza y trabajo cardiovascular puede apoyar la salud metabólica y la condición física. El sistema no propone cambios rápidos de peso ni sustituye indicaciones médicas.</p>
                <button type="button" (click)="abrirEnfoqueEntrenamiento('Pérdida de peso')">Ver aeróbico + anaeróbico <span>→</span></button>
              </article>

              <article>
                <span class="wellbeing-index">05</span>
                <div class="wellbeing-icon wellbeing-photo"><img src="assets/mallqui/mallqui-foto-real-cardio-4k.webp" alt="Ejercicio de resistencia y capacidad respiratoria"></div>
                <small>CAPACIDAD RESPIRATORIA</small>
                <h3>Resistencia física</h3>
                <p>El ejercicio progresivo puede mejorar la capacidad física general. Si existen asma u otras enfermedades respiratorias, la intensidad debe ajustarse con indicaciones del profesional de salud y del entrenador.</p>
                <button type="button" (click)="abrirEnfoqueEntrenamiento('Cardiovascular')">Ver entrenamiento progresivo <span>→</span></button>
              </article>
            </div>

            <div class="mallqui-wellbeing-note">
              <span>REFERENCIA DEL GIMNASIO</span>
              <p>El afiche original relaciona la inactividad física con distintas enfermedades. En el sistema esta información se usa solo como educación y prevención: <b>el ejercicio no diagnostica ni cura enfermedades</b>. La rutina final debe adaptarse al usuario y ser registrada por el entrenador.</p>
            </div>
          </section>

        </section>

        <section *ngIf="moduloActivo==='inicio' && portalCargado" class="mg-home-gym-details">
          <header class="mg-home-info-heading"><strong>Horario, ubicación y contacto del gimnasio</strong></header>
        <section class="gym-real-info-panel member-enter-up">
          <div class="gym-real-info-head">
            <div>
              <span>INFORMACIÓN DE MALLQUI GYM</span>
              <h2>Todo lo que necesitas antes de venir</h2>
              <p>{{modulosConError.includes('Configuración') ? 'No se pudo verificar la información del gimnasio en este momento.' : 'Datos proporcionados por el gimnasio y cargados desde el sistema.'}}</p>
            </div>
            <b>{{gymInfo?.nombre_gimnasio || 'Mallqui Gym'}}</b>
          </div>

          <div class="gym-real-info-grid" *ngIf="!modulosConError.includes('Configuración') || gymInfo?.direccion || gymInfo?.nombre_gimnasio; else informacionGymPendiente">
            <article>
              <i>⌖</i>
              <div><small>UBICACIÓN</small><b>{{gymInfo?.direccion || 'Jr. Los Laureles Mz 17 Lt 18'}}</b><p>{{gymInfo?.referencia || 'Referencia: Plaza de Laura Bosso'}}</p></div>
            </article>
            <article>
              <i>☎</i>
              <div><small>CONTACTO</small><b>{{gymInfo?.telefono || '939398148'}}</b><p>Comunícate con el personal del gimnasio.</p></div>
            </article>
            <article class="wide">
              <i>◷</i>
              <div><small>HORARIO DE ATENCIÓN</small><b>Atención de lunes a domingo</b><p>{{gymInfo?.horario_detalle || 'Lunes a viernes: 6:00 a. m. - 12:00 p. m. y 2:00 p. m. - 9:30 p. m. | Sábado: 6:00 a. m. - 12:00 p. m. y 2:00 p. m. - 8:30 p. m. | Domingo: atención hasta el mediodía.'}}</p></div>
            </article>
            <article>
              <i>S/</i>
              <div><small>TARIFAS</small><b>{{resumenMensualidades}}</b><p>Ingreso o rutina diaria: S/ {{(gymInfo?.tarifa_diaria || 6) | number:'1.2-2'}}</p></div>
            </article>
            <article>
              <i>✓</i>
              <div><small>ATENCIÓN EN SALA</small><b>Guía del personal del gym</b><p>Las instrucciones y orientación están a cargo del personal de Mallqui Gym.</p></div>
            </article>
            <article class="wide">
              <i>▤</i>
              <div><small>PRODUCTOS EN RECEPCIÓN</small><b>Productos para consumo</b><p>{{gymInfo?.mensaje_productos || 'Energizantes, bebidas y productos para consumo disponibles en recepción.'}}</p></div>
            </article>
          </div>
          <ng-template #informacionGymPendiente>
            <div class="member-empty-state" role="status">
              <h3>Información del gimnasio pendiente</h3>
              <p>No se pudo comprobar la configuración en Laravel/MySQL. Los datos no se reemplazarán por información de ejemplo.</p>
              <button type="button" class="member-form-submit" (click)="sincronizarDatosCliente()" [disabled]="actualizandoModulo">
                {{actualizandoModulo ? 'Consultando...' : 'Volver a consultar'}}
              </button>
            </div>
          </ng-template>
        </section>
        </section>

        <section *ngIf="moduloActivo==='casa'" class="member-module home-training-module module-training-v34 member-enter-up">

          <section class="mg-focus-train" *ngIf="!sesionCasaActiva && !sesionCasaTerminada" aria-label="Tu espacio de entrenamiento">
            <div class="mg-focus-train-body">
              <div class="mg-focus-train-copy">
                <div class="mg-focus-meta">
                  <span class="mg-focus-kicker">ENTRENAMIENTO PERSONAL · MALLQUI GYM</span>
                  <span class="mg-focus-phase" [class.is-ready]="tieneRutinaAsignadaGym">
                    <i aria-hidden="true"></i>
                    {{tieneRutinaAsignadaGym ? 'Rutina publicada' : (solicitudRutinaPendiente ? 'Solicitud en revisión' : (!membresiaActual ? 'Membresía pendiente' : 'Primer paso'))}}
                  </span>
                </div>
                <h1>{{tieneRutinaAsignadaGym ? 'Tu rutina está lista.' : (solicitudRutinaPendiente ? 'Tu solicitud está en revisión.' : (!membresiaActual ? 'Comienza con tu membresía.' : 'Prepara tu primer entrenamiento.'))}}</h1>
                <p>{{tieneRutinaAsignadaGym
                  ? 'Tu entrenador ha publicado tus ejercicios. Consulta el plan y comienza cuando estés listo.'
                  : (solicitudRutinaPendiente ? 'Tu solicitud ya está guardada. No necesitas enviarla otra vez. Consulta aquí la respuesta del gimnasio.'
                    : (!membresiaActual ? 'Selecciona una membresía antes de solicitar tu rutina personalizada.'
                    : 'Cuéntanos tu objetivo y nivel para que el entrenador prepare tus ejercicios.'))}}</p>
                <div class="mg-focus-train-cta">
                  <button type="button" class="mg-focus-primary"
                    [disabled]="procesandoSolicitudRutina || iniciandoSesionCasa"
                    (click)="tieneRutinaAsignadaGym ? iniciarEntrenamientoCasa() : (solicitudRutinaPendiente ? abrirModulo('soporte') : (!membresiaActual ? abrirModulo('pagos') : mostrarFormularioRutina()))">
                    {{tieneRutinaAsignadaGym ? (iniciandoSesionCasa ? 'Iniciando sesión…' : 'Empezar entrenamiento') : (solicitudRutinaPendiente ? 'Consultar mi solicitud' : (!membresiaActual ? 'Ver membresías' : 'Elegir objetivo y nivel'))}}
                    <span aria-hidden="true">→</span>
                  </button>
                  <button *ngIf="tieneRutinaAsignadaGym" type="button" class="mg-focus-text-button" (click)="abrirModulo('rutinas')">
                    Ver ejercicios del plan <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </div>
              <div class="mg-focus-train-visual" aria-hidden="true">
                <img src="assets/mallqui/mallqui-referencia-gym-equipos-4k.webp"
                  alt="" loading="lazy">
                <span>ENTRENA CON UN PLAN REAL</span>
              </div>
            </div>
            <div class="mg-focus-train-progress" aria-label="Progreso de tu entrenamiento">
              <div class="mg-focus-stage" [class.is-done]="!!membresiaActual">
                <span>{{membresiaActual ? '✓' : '1'}}</span>
                <div class="mg-focus-stage-copy"><strong>Membresía</strong>
                  <small>{{membresiaActual ? ('Vigente hasta '+fechaCortaPortal(membresiaActual.fecha_fin)) : 'Por activar'}}</small>
                  <span class="mg-focus-stage-state">{{membresiaActual ? 'Confirmada' : 'Pendiente'}}</span>
                </div>
              </div>
              <div class="mg-focus-stage" [class.is-done]="tieneRutinaAsignadaGym" [class.is-current]="!tieneRutinaAsignadaGym && !!membresiaActual">
                <span>{{tieneRutinaAsignadaGym ? '✓' : '2'}}</span>
                <div class="mg-focus-stage-copy"><strong>Rutina</strong>
                  <small>{{tieneRutinaAsignadaGym ? (ejerciciosCasaActuales.length+' ejercicios asignados') : (solicitudRutinaPendiente ? 'En revisión del entrenador' : 'Por solicitar')}}</small>
                  <span class="mg-focus-stage-state">{{tieneRutinaAsignadaGym ? 'Publicada' : (solicitudRutinaPendiente ? 'En revisión' : 'Por solicitar')}}</span>
                </div>
              </div>
              <div class="mg-focus-stage" [class.is-done]="puedeEntrenarRutinaGym">
                <span>{{puedeEntrenarRutinaGym ? '✓' : '3'}}</span>
                <div class="mg-focus-stage-copy"><strong>Entrenamiento</strong>
                  <small>{{puedeEntrenarRutinaGym ? 'Disponible para comenzar' : 'Después de publicar tu rutina'}}</small>
                  <span class="mg-focus-stage-state">{{puedeEntrenarRutinaGym ? 'Disponible' : 'Por activar'}}</span>
                </div>
              </div>
            </div>
          </section>
           <details id="perfil-entrenamiento" class="training-profile-guide member-extra-details"
                    *ngIf="!sesionCasaActiva && !sesionCasaTerminada && !solicitudRutinaPendiente && !tieneRutinaAsignadaGym">
            <summary><span><i aria-hidden="true">01</i> {{tieneRutinaAsignadaGym ? 'Mis preferencias de entrenamiento' : 'Prepara tu solicitud al entrenador'}}</span><small>{{solicitudRutinaPendiente ? 'Tu solicitud ya fue enviada' : 'Elige tu meta y confirma tu nivel'}}</small></summary>
            <div class="training-profile-guide-head">
              <div>
                <small>ORIENTACIÓN DEL ENTRENAMIENTO</small>
                <h2>Un plan pensado para ti</h2>
                <p>Elige el objetivo y tu nivel. Se guardarán en tu cuenta para que el entrenador prepare un plan personalizado; la rutina definitiva la asigna el personal.</p>
              </div>
              <span>{{enfoqueInicioSeleccionado || 'Cardiovascular'}}</span>
            </div>

            <div class="train-premium-goals" role="group" aria-label="Seleccionar objetivo del entrenamiento">
              <span>¿CUÁL ES TU OBJETIVO?</span>
              <div>
                <button type="button" *ngFor="let objetivo of objetivosDisponiblesEntrenamiento"
                  [class.active]="enfoqueInicioSeleccionado===objetivo"
                  [attr.aria-pressed]="enfoqueInicioSeleccionado===objetivo"
                  [disabled]="guardandoPreferenciaEntrenamiento"
                  (click)="abrirEnfoqueEntrenamiento(objetivo)">{{objetivo}}</button>
              </div>
            </div>
            <div class="training-level-selector">
              <span>NIVEL</span>
              <button type="button"
                      [class.active]="nivelEntrenamiento==='Principiante'"
                      (click)="seleccionarNivelEntrenamiento('Principiante')">
                Principiante
              </button>
              <button type="button"
                      [class.active]="nivelEntrenamiento==='Intermedio'"
                      (click)="seleccionarNivelEntrenamiento('Intermedio')">
                Intermedio
              </button>
              <button type="button"
                      [class.active]="nivelEntrenamiento==='Avanzado'"
                      (click)="seleccionarNivelEntrenamiento('Avanzado')">
                Avanzado
              </button>
            </div>

            <div class="mg-training-profile-summary" role="status" aria-live="polite">
              <span>DATOS PARA TU ENTRENADOR</span>
              <p><strong>Objetivo:</strong> {{enfoqueInicioSeleccionado}} <b aria-hidden="true">·</b>
                 <strong>Nivel:</strong> {{nivelEntrenamiento}}</p>
              <small>Se utilizarán para preparar tu rutina. Solo aparecerán ejercicios cuando el entrenador asigne un plan real a tu cuenta.</small>
            </div>

            <div class="training-profile-actions" *ngIf="!tieneRutinaAsignadaGym && !solicitudRutinaPendiente">
              <button type="button"
                      class="training-profile-primary"
                      (click)="tieneRutinaAsignadaGym ? abrirModulo('rutinas') : (solicitudRutinaPendiente ? abrirModulo('soporte') : solicitarRutinaConPerfil())"
                      [disabled]="procesandoSolicitudRutina">
                <span>🏋</span>
                <div>
                  <b>{{tieneRutinaAsignadaGym ? 'Ver mi rutina registrada' : (solicitudRutinaPendiente ? 'Ver solicitud enviada' : (procesandoSolicitudRutina ? 'Enviando solicitud...' : 'Enviar solicitud a mi entrenador'))}}</b>
                  <small>{{tieneRutinaAsignadaGym ? 'Ver ejercicios reales asignados por tu entrenador' : (solicitudRutinaPendiente ? 'Tu solicitud está en revisión' : 'Confirma tu nivel y objetivo para solicitar tu rutina')}}</small>
                </div>
                <em>→</em>
              </button>
            </div>

            <p class="training-profile-note">
              Esta guía no reemplaza la rutina asignada por el entrenador. Cuando el personal registre tu plan, la sección Entrenar mostrará los ejercicios reales, sus series, repeticiones, carga y descansos.
            </p>
          </details>

          <details class="mg-train-more" *ngIf="membresiaActual && !sesionCasaActiva && !sesionCasaTerminada">
            <summary>Servicios adicionales de mi cuenta <span aria-hidden="true">⌄</span></summary>
            <nav class="mg-training-quicklinks" aria-label="Herramientas de acceso al gimnasio">
            <button type="button" (click)="abrirModulo('rutinas')">Indicaciones del entrenador <span aria-hidden="true">→</span></button>
            <button type="button" *ngIf="ultimoPagoCompletado"
                    (click)="comprobante(ultimoPagoCompletado)">Último comprobante <span aria-hidden="true">→</span></button>
            </nav>
          </details>

          <div *ngIf="errorCasa" class="home-training-alert">{{errorCasa}}</div>

          <section class="gym-assigned-routine gym-assigned-routine-real"
                   *ngIf="!sesionCasaActiva && !sesionCasaTerminada && tieneRutinaAsignadaGym">
            <div class="gym-assigned-routine-head">
              <div class="gym-assigned-icon">🏋</div>
              <div>
                <small>RUTINA ACTIVA ASIGNADA POR TU ENTRENADOR</small>
                <h3>{{rutinaActual.nombre_rutina}}</h3>
                <p>{{rutinaActual.objetivo || 'Plan de entrenamiento personalizado'}} · {{ejerciciosCasaActuales.length}} ejercicios</p>
              </div>
              <button type="button" class="gym-assigned-view" (click)="abrirModulo('rutinas')">Ver detalle →</button>
            </div>

            <div class="gym-assigned-exercises">
              <article *ngFor="let e of ejerciciosCasaActuales; let i=index">
                <span>{{i+1}}</span>
                <div>
                  <b>{{e.nombre}}</b>
                  <small>{{e.equipo}}</small>
                </div>
                <p><b>{{e.series}}</b><small>series</small></p>
                <p><b>{{e.repeticiones}}</b><small>reps</small></p>
                <p><b>{{textoPesoGym(e)}}</b><small>carga</small></p>
                <p><b>{{e.descanso}} s</b><small>descanso</small></p>
              </article>
            </div>

            <div class="gym-assigned-actions">
              <div>
                <small>LISTA PARA ENTRENAR</small>
                <b>{{totalSeriesCasaActuales}} series programadas · {{duracionEstimadaCasa(zonaCasaSeleccionada)}} min aprox.</b>
              </div>
              <button type="button" class="gym-assigned-start" (click)="iniciarEntrenamientoCasa()" [disabled]="!membresiaActual || iniciandoSesionCasa || procesandoFinSesionCasa">
                <span>▶</span>
                {{iniciandoSesionCasa ? 'Iniciando entrenamiento...' : (membresiaActual ? 'Iniciar rutina asignada' : 'Membresía no activa')}}
              </button>
            </div>
          </section>

          <section id="sesion-entrenamiento-casa" *ngIf="sesionCasaActiva" class="gym-workout-session">
            <header class="gym-workout-session-head">
              <div>
                <span><i></i> ENTRENAMIENTO EN CURSO · MALLQUI GYM</span>
                <h2>{{nombreRutinaSesionGym}}</h2>
                <p>{{rutinaActual?.entrenador ? ('Entrenador: '+nombreEntrenador) : 'Sesión de musculación en sala'}}</p>
              </div>

              <div class="gym-workout-head-stats">
                <article><small>EJERCICIO</small><b>{{indiceEjercicioCasa+1}} / {{ejerciciosCasaActuales.length}}</b></article>
                <article><small>SERIE</small><b>{{serieCasaActual}} / {{seriesCasaTotalActual}}</b></article>
                <article><small>TIEMPO</small><b>{{formatoTiempoCasa(segundosTranscurridosCasa)}}</b></article>
              </div>
            </header>

            <div *ngIf="errorCasa" class="home-training-alert">{{errorCasa}}</div>

            <section class="gym-workout-current" *ngIf="faseCasa==='ejercicio' && ejercicioCasaActual">
              <article class="gym-workout-exercise">
                <div class="gym-workout-photo">
                  <img [src]="imagenEjercicioCasa(ejercicioCasaActual)"
                       (error)="ocultarImagenEjercicio($event)"
                       [alt]="ejercicioCasaActual.nombre">
                  <span>ESTACIÓN {{indiceEjercicioCasa+1}}</span>
                </div>

                <div class="gym-workout-copy">
                  <span>EJERCICIO ACTUAL</span>
                  <h3>{{ejercicioCasaActual.nombre}}</h3>

                  <div class="gym-workout-equipment">
                    <i>🏋</i>
                    <div><small>EQUIPO / MÁQUINA</small><b>{{ejercicioCasaActual.equipo || 'Área de musculación'}}</b></div>
                  </div>

                  <div class="gym-workout-prescription">
                    <article><small>SERIES</small><b>{{seriesCasaTotalActual}}</b></article>
                    <article><small>REPETICIONES</small><b>{{prescripcionEjercicioCasa(ejercicioCasaActual)}}</b></article>
                    <article><small>CARGA</small><b>{{textoPesoGym(ejercicioCasaActual)}}</b></article>
                    <article><small>DESCANSO</small><b>{{ejercicioCasaActual.descanso || 45}} s</b></article>
                  </div>

                  <p class="gym-workout-observation" *ngIf="ejercicioCasaActual.observaciones">
                    <span>INDICACIÓN DEL ENTRENADOR</span>
                    {{ejercicioCasaActual.observaciones}}
                  </p>

                  <button type="button"
                          class="gym-technique-toggle"
                          (click)="verEjercicioCasa=verEjercicioCasa===ejercicioCasaActual.id?'':ejercicioCasaActual.id">
                    {{verEjercicioCasa===ejercicioCasaActual.id ? 'Ocultar indicaciones' : 'Ver indicaciones'}}
                  </button>

                  <div class="gym-live-technique" *ngIf="verEjercicioCasa===ejercicioCasaActual.id">
                    <p *ngFor="let paso of ejercicioCasaActual.instrucciones; let p=index">
                      <span>{{p+1}}</span>{{paso}}
                    </p>
                  </div>
                </div>
              </article>

              <aside class="gym-set-control">
                <div class="gym-set-control-head">
                  <span>CONTROL DE SERIES</span>
                  <h3>Registra lo que haces</h3>
                  <p>No necesitas tocar un botón por cada repetición. Completa la serie y márcala una sola vez.</p>
                </div>

                <div class="gym-set-list">
                  <article *ngFor="let serie of seriesArrayCasa(ejercicioCasaActual)"
                           [class.done]="serie < serieCasaActual"
                           [class.active]="serie===serieCasaActual">
                    <span>{{serie < serieCasaActual ? '✓' : serie}}</span>
                    <div>
                      <b>Serie {{serie}}</b>
                      <small>{{prescripcionEjercicioCasa(ejercicioCasaActual)}} · {{textoPesoGym(ejercicioCasaActual)}}</small>
                    </div>
                    <em>{{serie < serieCasaActual ? 'Completada' : (serie===serieCasaActual ? 'En curso' : 'Pendiente')}}</em>
                  </article>
                </div>

                <label class="gym-load-input">
                  <span>Carga usada en este ejercicio</span>
                  <div>
                    <input type="number"
                           min="0"
                           step="0.5"
                           [ngModel]="cargaActualGym(ejercicioCasaActual)"
                           (ngModelChange)="actualizarCargaGym(ejercicioCasaActual,$event)"
                           (change)="guardarCargaGym(ejercicioCasaActual)"
                           name="cargaGymActual"
                           placeholder="0">
                    <b>kg</b>
                  </div>
                  <small *ngIf="ejercicioCasaActual.peso_recomendado">
                    Recomendado por la rutina: {{ejercicioCasaActual.peso_recomendado}} kg
                  </small>
                  <small *ngIf="!ejercicioCasaActual.peso_recomendado">
                    Registra la carga que estás utilizando en el gimnasio.
                  </small>
                </label>

                <button type="button"
                        class="gym-complete-set"
                        (click)="completarSerieGym()"
                        [disabled]="sesionCasaPausada || guardandoSerieGym">
                  <span>✓</span>
                  <div>
                    <b>{{guardandoSerieGym ? 'Guardando serie...' : ('Completar serie '+serieCasaActual)}}</b>
                    <small>{{prescripcionEjercicioCasa(ejercicioCasaActual)}} realizadas</small>
                  </div>
                </button>
              </aside>
            </section>

            <section class="gym-workout-rest" *ngIf="faseCasa==='descanso'">
              <article class="gym-workout-rest-timer">
                <span>DESCANSO PROGRAMADO</span>
                <strong>{{formatoTiempoCasa(segundosCasa)}}</strong>
                <p>{{textoDescansoCasa}}</p>
                <button type="button" (click)="saltarDescansoGym()">Saltar descanso →</button>
              </article>

              <article class="gym-workout-next">
                <small>{{serieCasaActual < seriesCasaTotalActual ? 'SIGUIENTE SERIE' : 'SIGUIENTE EJERCICIO'}}</small>
                <h3>{{serieCasaActual < seriesCasaTotalActual ? ejercicioCasaActual?.nombre : (siguienteEjercicioCasa?.nombre || 'Finalizar rutina')}}</h3>

                <ng-container *ngIf="serieCasaActual < seriesCasaTotalActual">
                  <p>Serie {{serieCasaActual+1}} de {{seriesCasaTotalActual}}</p>
                  <div><span>Equipo</span><b>{{ejercicioCasaActual?.equipo}}</b></div>
                  <div><span>Objetivo</span><b>{{prescripcionEjercicioCasa(ejercicioCasaActual)}}</b></div>
                  <div><span>Carga</span><b>{{textoPesoGym(ejercicioCasaActual)}}</b></div>
                </ng-container>

                <ng-container *ngIf="serieCasaActual >= seriesCasaTotalActual && siguienteEjercicioCasa">
                  <p>Prepárate para cambiar de estación.</p>
                  <div><span>Equipo</span><b>{{siguienteEjercicioCasa.equipo}}</b></div>
                  <div><span>Series</span><b>{{siguienteEjercicioCasa.series}} × {{siguienteEjercicioCasa.repeticiones}}</b></div>
                  <div><span>Carga</span><b>{{textoPesoGym(siguienteEjercicioCasa)}}</b></div>
                </ng-container>
              </article>
            </section>

            <section class="gym-workout-progress">
              <div>
                <span>PROGRESO DE LA RUTINA</span>
                <b>{{progresoCasa}}%</b>
              </div>
              <div class="gym-workout-progress-track"><i [style.width.%]="progresoCasa"></i></div>
            </section>

            <section class="gym-workout-table">
              <header>
                <div>
                  <span>RUTINA DE HOY</span>
                  <h3>{{ejerciciosCasaActuales.length}} ejercicios programados</h3>
                </div>
                <small>{{totalSeriesCasaActuales}} series en total</small>
              </header>

              <div class="gym-workout-table-head">
                <span>#</span><span>Ejercicio</span><span>Equipo</span><span>Series × reps</span><span>Carga</span><span>Descanso</span><span>Estado</span>
              </div>

              <article *ngFor="let e of ejerciciosCasaActuales; let i=index"
                       [class.current]="i===indiceEjercicioCasa"
                       [class.done]="i<indiceEjercicioCasa">
                <span>{{numeroFilaGym(i)}}</span>
                <div><b>{{e.nombre}}</b><small *ngIf="e.observaciones">{{e.observaciones}}</small></div>
                <b>{{e.equipo}}</b>
                <b>{{e.series}} × {{e.repeticiones}}</b>
                <b>{{textoPesoGym(e)}}</b>
                <b>{{e.descanso}} s</b>
                <em>{{estadoFilaGym(i)}}</em>
              </article>
            </section>

            <footer class="gym-workout-actions">
              <button type="button" class="control-secondary" (click)="togglePausaCasa()">
                {{sesionCasaPausada ? '▶ Continuar sesión' : 'Ⅱ Pausar sesión'}}
              </button>
              <button type="button" class="control-danger" (click)="cancelarSesionCasa()">Finalizar antes de tiempo</button>
            </footer>
          </section>

          <section *ngIf="sesionCasaTerminada" class="home-session-complete">
            <div class="complete-badge" aria-hidden="true">✓</div>
            <span>SESIÓN COMPLETADA</span>
            <h2>Entrenamiento terminado</h2>
            <p>Completaste tu sesión de {{metaZonaCasa(zonaCasaSeleccionada).nombre}} dentro del gimnasio. Se guardaron tus ejercicios, series y tiempo de entrenamiento.</p>

            <div class="complete-summary">
              <div><small>EJERCICIOS</small><b>{{ejerciciosCasaActuales.length}}</b></div>
              <div><small>SERIES</small><b>{{totalSeriesCasaActuales}}</b></div>
              <div><small>ZONA</small><b>{{metaZonaCasa(zonaCasaSeleccionada).nombre}}</b></div>
              <div><small>TIEMPO</small><b>{{formatoTiempoCasa(segundosTranscurridosCasa)}}</b></div>
            </div>

            <div class="complete-actions">
              <button type="button" class="complete-action-primary" (click)="reiniciarSesionCasa()">
                <span>↻</span>
                <div><b>Elegir otro entrenamiento</b><small>Volver a grupos musculares</small></div>
                <em>Continuar →</em>
              </button>

              <button type="button" class="complete-action-secondary" (click)="abrirModulo('progreso')">
                <span>▥</span>
                <div><b>Ver mi progreso</b><small>Revisar actividad guardada</small></div>
              </button>

              <button type="button" class="complete-action-ghost" (click)="abrirModulo('inicio')">
                <span>⌂</span><b>Volver al inicio</b>
              </button>
            </div>
          </section>

          <section class="member-module-card home-history-card" *ngIf="historialCasa.length">
            <div class="card-title-block"><span>HISTORIAL</span><h2>Últimas sesiones en el gym</h2><p>Tu progreso queda guardado en el sistema.</p></div>
            <div class="home-history-list">
              <div *ngFor="let sesion of historialCasa.slice(0,6)">
                <span>{{metaZonaCasa(sesion.zona).icono}}</span>
                <div><b>{{metaZonaCasa(sesion.zona).nombre}}</b><small>{{fecha(sesion.fecha)}} · {{sesion.ejercicios_completados}}/{{sesion.ejercicios_total}} ejercicios</small></div>
                <em>{{formatoTiempoCasa(sesion.duracion_segundos)}}</em>
              </div>
            </div>
          </section>
        </section>

        <section *ngIf="moduloActivo==='rutinas' && modulosConsultados.has('rutinas')" class="member-module module-routines-v34 mg-routines-page mg-routine-reference-page member-enter-up" aria-label="Mi rutina de entrenamiento">
          <div class="mg-ref-routine-container">
            <header class="mg-ref-routine-heading">
              <div>
                <span class="mg-ref-eyebrow">ENTRENAMIENTO DE HOY</span>
                <h1>{{tieneRutinaAsignadaGym ? rutinaActual.nombre_rutina : 'Mi rutina'}}</h1>
              </div>
            </header>

            <div class="mg-ref-routine-stats">
              <article class="mg-ref-stat">
                <span class="mg-ref-stat-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 5 14 14M7 3l2 2-4 4-2-2m14 8 2 2-4 4-2-2M18 3l3 3M3 18l3 3"/></svg></span>
                <div><strong>{{tieneRutinaAsignadaGym ? diaEntrenamientoActual : 'Pendiente'}}</strong><small>Día de entrenamiento</small></div>
              </article>
              <article class="mg-ref-stat">
                <span class="mg-ref-stat-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="1"/><path d="M7 3v4m10-4v4M3 10h18"/></svg></span>
                <div><strong>{{tieneRutinaAsignadaGym ? (minutosEstimadosRutina+' min') : 'Por definir'}}</strong><small>Duración estimada</small></div>
              </article>
              <article class="mg-ref-stat">
                <span class="mg-ref-stat-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 18V5m0 13h16M7 15l5-5 3 2 5-7"/></svg></span>
                <div><strong>{{tieneRutinaAsignadaGym ? (nivelEntrenamiento || 'Por definir') : 'Por definir'}}</strong><small>Nivel de intensidad</small></div>
              </article>
            </div>

            <section class="mg-ref-exercises" aria-label="Ejercicios de hoy">
              <header class="mg-ref-exercises-heading">
                <div>
                  <h2>Ejercicios de hoy</h2>
                  <p>{{ejerciciosCompletadosVista}} de {{ejerciciosDisponiblesCliente}} completados</p>
                </div>
                <strong class="mg-ref-exercise-percent">{{porcentajeCompletadoVista}}%</strong>
              </header>

              <div *ngIf="tieneRutinaAsignadaGym" class="mg-ref-exercise-progress" role="progressbar" [attr.aria-valuenow]="ejerciciosCompletadosVista" [attr.aria-valuemax]="ejerciciosDisponiblesCliente" aria-valuemin="0" aria-label="Ejercicios completados">
                <span [style.width.%]="porcentajeCompletadoVista"></span>
              </div>

              <div *ngIf="!tieneRutinaAsignadaGym" class="mg-ref-info" role="status">
                Tu entrenador todavía no ha publicado ejercicios para tu rutina. Cuando los agregue, aparecerán aquí.
              </div>

              <div *ngIf="tieneRutinaAsignadaGym" class="mg-ref-exercise-list">
                <div *ngFor="let e of (rutinaActual?.detalles || []); let i=index" class="mg-ref-exercise-row" [class.is-completed]="ejercicioCompletadoVista(e)">
                  <button type="button" class="mg-ref-check" role="checkbox"
                    [attr.aria-checked]="ejercicioCompletadoVista(e)"
                    [attr.aria-label]="(ejercicioCompletadoVista(e) ? 'Desmarcar ' : 'Marcar como completado: ') + e.ejercicio"
                    [disabled]="!membresiaActual || rutinaVistaGuardandoId>0 || rutinaVistaCerradaHoy || !!rutinaVistaCompletadosGuardados[e.id_detalle_rutina]"
                    (click)="alternarEjercicioVista(e)">
                    <span *ngIf="ejercicioCompletadoVista(e)" aria-hidden="true">✓</span>
                  </button>
                  <div class="mg-ref-exercise-info">
                    <strong>{{e.ejercicio || ('Ejercicio '+(i+1))}}</strong>
                    <span>{{e.series || 0}} series · {{e.repeticiones || 0}} repeticiones
                      <ng-container *ngIf="e.descanso_segundos"> · {{e.descanso_segundos}} s de descanso</ng-container>
                    </span>
                    <small *ngIf="e.observaciones">{{e.observaciones}}</small>
                  </div>
                  <span class="mg-ref-exercise-weight" *ngIf="e.peso_recomendado && e.peso_recomendado>0">{{e.peso_recomendado}} kg</span>
                  <span class="mg-ref-exercise-weight" *ngIf="!e.peso_recomendado || e.peso_recomendado<=0">Sin carga</span>
                </div>
              </div>

              <div *ngIf="tieneRutinaAsignadaGym && !membresiaActual" class="mg-ref-info" role="status">
                Necesitas una membresía vigente para registrar ejercicios completados. Puedes consultar la rutina mientras tanto.
                <button type="button" (click)="abrirModulo('pagos')">Ver membresía</button>
              </div>
              <div *ngIf="rutinaVistaCerradaHoy && tieneRutinaAsignadaGym" class="mg-ref-info" role="status">
                El entrenamiento de hoy ya quedó guardado en tu progreso. Puedes revisar tus resultados en Mi progreso.
                <button type="button" (click)="abrirModulo('progreso')">Ver progreso</button>
              </div>
              <div *ngIf="tieneRutinaAsignadaGym && ejerciciosDisponiblesCliente>0 && ejerciciosCompletadosVista===ejerciciosDisponiblesCliente && !rutinaVistaSesionId && !rutinaVistaCerradaHoy" class="mg-ref-info" role="status">
                Ya completaste los ejercicios asignados. Tus avances se conservan hasta que tu entrenador publique otros.
              </div>
              <p *ngIf="rutinaVistaError" class="mg-ref-error" role="alert">{{rutinaVistaError}}</p>
              <footer class="mg-ref-exercises-footer" *ngIf="tieneRutinaAsignadaGym && !rutinaVistaCerradaHoy && (ejerciciosCompletadosVista<ejerciciosDisponiblesCliente || rutinaVistaSesionId>0)">
                <span>{{ejerciciosCompletadosVista ? 'Los ejercicios marcados se guardan en tu sesión real.' : 'Marca los ejercicios cuando los termines. Se guardarán en tu cuenta.'}}</span>
                <button type="button" [disabled]="!membresiaActual || rutinaVistaGuardandoId>0 || rutinaVistaFinalizando || !rutinaVistaSesionId || ejerciciosCompletadosVista===0"
                  (click)="finalizarRutinaVista()">
                  {{rutinaVistaFinalizando ? 'Guardando…' : 'Guardar entrenamiento'}}
                </button>
              </footer>
            </section>

          </div>
        </section>

        <section *ngIf="moduloActivo==='clases' && modulosConsultados.has('clases')" class="member-module classes-live-page member-enter-up">
          <section class="classes-live-head">
            <div class="classes-live-copy">
              <span>CLASES · MALLQUI GYM</span>
              <h1>Clases y horarios</h1>
              <p>Selecciona la clase, abre su calendario y elige una fecha con cupos. Después revisa y confirma la reserva.</p>
              <div class="classes-live-actions">
                <button type="button" class="primary" (click)="abrirModulo('reservas')">Ver mis reservas <span>→</span></button>
                <button type="button" class="secondary" (click)="abrirModulo('calendario')">Ver agenda</button>
              </div>
            </div>


          </section>

          <section class="classes-live-content">
            <header class="classes-live-section-head">
              <div>
                <span>HORARIOS DISPONIBLES</span>
                <h2>Próximas clases</h2>
                <p *ngIf="clases.length">La fecha de cada clase se calcula según el día y horario registrado.</p>
                <p *ngIf="!clases.length">El sistema sigue consultando nuevos horarios automáticamente.</p>
              </div>
              <span class="classes-live-chip" [class.offline]="modulosConError.includes('Clases')"><i></i>
                {{modulosConError.includes('Clases') ? 'Consulta pendiente' : 'Datos actualizados'}}
              </span>
            </header>

            <div class="mg-class-finder" *ngIf="clases.length">
              <div class="mg-class-finder-copy"><span>BUSCAR UNA CLASE</span><b>¿Qué quieres entrenar?</b><small>Busca por nombre o día y elige un horario disponible.</small></div>
              <label for="mg-class-search">
                <span class="mg-class-search-icon" aria-hidden="true">⌕</span>
                <input id="mg-class-search" type="search" name="buscarClasePortal"
                  [(ngModel)]="busquedaClasesPortal" autocomplete="off"
                  placeholder="Ej.: funcional, lunes, yoga..." aria-label="Buscar clases del gimnasio">
              </label>
              <details #filtrosClases class="mg-class-more" aria-label="Opciones de filtro">
                <summary>Filtrar horarios <span aria-hidden="true">⌄</span><b *ngIf="horarioClasesPortal!=='todos' || soloClasesAfinObjetivo || diaClasesPortal!=='todos' || ordenClasesPortal!=='fecha'" class="mg-filters-applied">Activo</b></summary>
                <div class="mg-class-more-body">
                  <label class="mg-class-time-filter" for="mg-class-time">Horario que prefieres
                    <select id="mg-class-time" [(ngModel)]="horarioClasesPortal" name="horarioClasesPortal">
                      <option value="todos">Cualquier hora</option>
                      <option value="manana" [disabled]="!hayClasesEnHorarioPortal('manana')">Mañana · antes de las 12</option>
                      <option value="tarde" [disabled]="!hayClasesEnHorarioPortal('tarde')">Tarde · 12 a 18</option>
                      <option value="noche" [disabled]="!hayClasesEnHorarioPortal('noche')">Noche · desde las 18</option>
                    </select>
                  </label>
                  <label class="mg-class-day-filter" for="mg-class-day">Día de la semana
                    <select id="mg-class-day" [(ngModel)]="diaClasesPortal" name="diaClasesPortal">
                      <option value="todos">Todos los días</option>
                      <option *ngFor="let dia of diasDisponiblesClasesPortal" [value]="dia" [disabled]="!hayClasesEnDiaPortal(dia)">{{dia}}</option>
                    </select>
                  </label>
                  <label class="mg-class-order-filter" for="mg-class-order">Ordenar resultados
                    <select id="mg-class-order" [(ngModel)]="ordenClasesPortal" name="ordenClasesPortal">
                      <option value="fecha">Fecha más próxima</option>
                      <option value="nombre">Nombre de clase</option>
                    </select>
                  </label>
                  <button *ngIf="clasesParaMiPortal" type="button" class="mg-class-only-match"
                    [class.active]="soloClasesAfinObjetivo" [attr.aria-pressed]="soloClasesAfinObjetivo"
                    [disabled]="!soloClasesAfinObjetivo && !hayClasesAfinConFiltrosPortal()"
                    (click)="soloClasesAfinObjetivo=!soloClasesAfinObjetivo">
                    <span aria-hidden="true">✦</span> Solo para mi objetivo <b>{{clasesParaMiPortal}}</b>
                  </button>
                </div>
              </details>
            </div>
            <div class="mg-class-results-info" role="status" *ngIf="clases.length">
              <span><b>{{clasesFiltradasPortal.length}}</b> {{clasesFiltradasPortal.length===1 ? 'clase encontrada' : 'clases encontradas'}} de {{clases.length}} registradas</span>
              <button type="button" *ngIf="busquedaClasesPortal || soloClasesAfinObjetivo || horarioClasesPortal!=='todos' || diaClasesPortal!=='todos' || ordenClasesPortal!=='fecha'"
                (click)="mostrarTodasLasClasesPortal()">Quitar filtros <span aria-hidden="true">×</span></button>
            </div>

            <div class="classes-live-grid" *ngIf="clases.length && clasesFiltradasPortal.length">
              <article class="classes-live-card" *ngFor="let c of clasesFiltradasPortal"
                [class.recommended]="claseAfinObjetivo(c)" [class.booked]="!!reservaActivaParaClase(c)">
                <div class="classes-live-card-top">
                   <span>{{reservaActivaParaClase(c) ? 'YA RESERVADA' : (claseAfinObjetivo(c) ? 'RECOMENDADA PARA TI' : 'CLASE DISPONIBLE')}}</span>
                   <b>{{c.dia_semana}}</b>
                 </div>
                 <div class="mg-focus-class-heading">
                   <span class="mg-focus-class-glyph" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                         stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M5 8v8M8 6v12M16 6v12M19 8v8M3 10v4M21 10v4M8 12h8"/>
                    </svg>
                  </span>
                   <div>
                     <small>CLASE DEL GIMNASIO</small>
                     <h3>{{c.nombre}}</h3>
                   </div>
                 </div>
                <p class="classes-live-trainer"><span aria-hidden="true">●</span> {{nombrePersona(c.entrenador) && nombrePersona(c.entrenador)!=='-' ? nombrePersona(c.entrenador) : 'Entrenador no indicado'}}</p>

                <div class="classes-live-date">
                  <div>
                    <small>PRÓXIMA FECHA</small>
                    <strong>{{fechaProximaClaseLegible(c)}}</strong>
                  </div>
                  <div>
                    <small>HORARIO</small>
                    <strong>{{horaClaseCorta(c.hora_inicio)}} - {{horaClaseCorta(c.hora_fin)}}</strong>
                  </div>
                </div>

                <div class="classes-live-card-bottom">
                  <span *ngIf="claseAfinObjetivo(c)">Coincide con tu objetivo: {{enfoqueInicioSeleccionado}}</span>
                  <span *ngIf="!claseAfinObjetivo(c)">Horario calculado automáticamente</span>
                  <button type="button"
                          (click)="reservaActivaParaClase(c) ? abrirModulo('reservas') : abrirCalendarioReserva(c)"
                          [class.reserva-existente]="!!reservaActivaParaClase(c)"
                          [disabled]="reservaCreandoId>0 || modulosConError.includes('Reservas') || modulosConError.includes('Clases')">
                    {{reservaActivaParaClase(c) ? 'Ver mi reserva' : 'Elegir fecha y reservar'}} <b>→</b>
                  </button>
                </div>
              </article>
            </div>

            <section class="mg-class-no-results" *ngIf="clases.length && !clasesFiltradasPortal.length" role="status">
              <span class="mg-class-no-results-icon" aria-hidden="true">⌕</span>
              <div class="mg-class-no-results-text">
                <span>FILTROS SIN RESULTADOS</span>
                <h3>No hay clases con esos filtros</h3>
                <p>Hay {{clases.length}} {{clases.length===1 ? 'clase registrada' : 'clases registradas'}}. Puedes cambiar los filtros o verlas todas.</p>
              </div>
              <button type="button" (click)="mostrarTodasLasClasesPortal()">
                Mostrar las {{clases.length}} {{clases.length===1 ? 'clase' : 'clases'}} <span aria-hidden="true">→</span>
              </button>
            </section>

            <section class="classes-live-empty" *ngIf="!clases.length">
                <div class="classes-live-empty-main">
                  <span class="classes-live-empty-icon">◆</span>
                  <div>
                    <small>{{modulosConError.includes('Clases') ? 'CONSULTA NO DISPONIBLE' : 'SIN CLASES GRUPALES ACTIVAS'}}</small>
                    <h3>{{modulosConError.includes('Clases') ? 'No se pudieron consultar las clases.' : 'Todavía no hay clases grupales activas.'}}</h3>
                    <p>{{modulosConError.includes('Clases') ? 'Los horarios no se han confirmado. Usa «Volver a intentar» cuando Laravel responda.' : 'Cuando el gimnasio publique un horario activo, aparecerá aquí automáticamente.'}}</p>
                  </div>
                </div>

                <aside class="classes-live-suggestion">
                  <span>MIENTRAS TANTO</span>
                  <h4>{{guiaEnfoqueInicio.clase}}</h4>
                  <p>Según tu objetivo <b>{{enfoqueInicioSeleccionado}}</b> y nivel <b>{{nivelEntrenamiento}}</b>, puedes continuar con tu entrenamiento guiado.</p>
                  <div>
                    <small *ngFor="let e of guiaEnfoqueInicio.ejercicios | slice:0:3">{{e}}</small>
                  </div>
                  <button type="button" (click)="abrirModulo('casa')">Ir a mi entrenamiento <span>→</span></button>
                </aside>
              </section>
          </section>
        </section>

        <section *ngIf="moduloActivo==='reservas' && modulosConsultados.has('reservas')" class="member-module apex-reservations-page member-enter-up">
          <section class="apex-reservations-hero" aria-label="Mis reservas en Mallqui Gym">
            <img class="apex-reservations-photo" src="assets/mallqui/mallqui-hero-interior-4k.webp"
                 alt="" aria-hidden="true" loading="lazy">
            <div class="apex-reservations-shade" aria-hidden="true"></div>
            <div class="apex-reservations-copy">
              <span class="apex-reservations-kicker">MALLQUI GYM · MI AGENDA</span>
              <h1>MIS <strong>RESERVAS.</strong></h1>
              <p>Tus clases en un solo lugar. Revisa tus próximas sesiones, cambia la fecha cuando sea necesario o consulta tu historial.</p>
              <div class="mg-reservations-hero-actions">
                <button type="button" class="mg-reservations-discover" (click)="abrirModulo('clases')">
                  Explorar clases <span aria-hidden="true">→</span>
                </button>
                <button type="button" class="apex-reservations-refresh"
                  (click)="sincronizarDatosCliente()" [disabled]="actualizandoModulo">
                  {{actualizandoModulo ? 'Actualizando…' : 'Actualizar mis reservas'}} <span aria-hidden="true">↻</span>
                </button>
              </div>
            </div>
            <span class="mg-reservations-hero-note" aria-hidden="true">ENTRENA · PROGRESA · REPITE</span>
          </section>
          <section class="mg-reservations-overview" aria-label="Resumen de reservas">
            <div><span class="mg-reservations-overview-icon" aria-hidden="true">◷</span>
              <div><small>PRÓXIMAS CLASES</small><b>{{reservasProximasPortal.length}}</b><span>Por asistir</span></div>
            </div>
            <div><span class="mg-reservations-overview-icon" aria-hidden="true">✓</span>
              <div><small>ASISTIDAS</small><b>{{reservasAsistidas}}</b><span>Completadas</span></div>
            </div>
            <div><span class="mg-reservations-overview-icon" aria-hidden="true">▤</span>
              <div><small>CANCELADAS</small><b>{{reservasCanceladas}}</b><span>En el historial</span></div>
            </div>
          </section>

          <section class="apex-reservations-content">
            <div class="apex-reservations-heading">
              <div><span>MI AGENDA PERSONAL</span><h2>{{filtroReservasPortal==='proximas' ? 'Próximas reservas' : filtroReservasPortal==='historial' ? 'Mi historial' : 'Todas mis reservas'}}</h2>
                <p>Selecciona una reserva para gestionarla. Los cambios se guardan al confirmar.</p></div>
            </div>
            <div class="mg-reservas-toolbar" role="group" aria-label="Seleccionar las reservas que deseas consultar">
              <button type="button" [class.active]="filtroReservasPortal==='proximas'" [attr.aria-pressed]="filtroReservasPortal==='proximas'" (click)="filtroReservasPortal='proximas'">
                Próximas <span>{{reservasProximasPortal.length}}</span>
              </button>
              <button type="button" [class.active]="filtroReservasPortal==='historial'" [attr.aria-pressed]="filtroReservasPortal==='historial'" (click)="filtroReservasPortal='historial'">
                Historial <span>{{reservasHistorialPortal.length}}</span>
              </button>
              <button type="button" [class.active]="filtroReservasPortal==='todas'" [attr.aria-pressed]="filtroReservasPortal==='todas'" (click)="filtroReservasPortal='todas'">
                Todas <span>{{reservas.length}}</span>
              </button>
            </div>
            <div class="apex-reservation-list" *ngIf="reservasVisiblesPortal.length">
              <article *ngFor="let r of reservasVisiblesPortal">
                <div class="apex-reservation-number">◷</div>
                <div class="apex-reservation-main">
                  <small>CLASE</small>
                  <h3>{{r.clase?.nombre || 'Clase'}}</h3>
                  <p>{{fechaCortaPortal(r.fecha_clase)}} · {{r.clase?.hora_inicio ? horaClaseCorta(r.clase.hora_inicio) : 'Horario no indicado'}}</p>
                </div>
                <em [class.cancelled]="r.estado!=='Reservada'">{{r.estado}}</em>
                <div class="mg-reservation-manage" *ngIf="(r.estado==='Reservada' || r.estado==='Confirmada') && esReservaFuturaParaCambios(r)">
                  <button type="button" class="mg-reservation-reschedule" [disabled]="reservaCancelandoId!==0 || reservaReprogramandoId!==0"
                    (click)="abrirReprogramacionReserva(r)">Reprogramar <span aria-hidden="true">↗</span></button>
                  <button type="button" class="mg-reservation-cancel" [disabled]="reservaCancelandoId!==0 || reservaReprogramandoId!==0"
                    (click)="solicitarCancelarReserva(r)">
                    {{reservaCancelandoId===r.id_reserva ? 'Cancelando...' : 'Cancelar'}} <span aria-hidden="true">→</span>
                  </button>
                </div>
              </article>
            </div>

            <article class="apex-reservations-empty mg-reservas-empty" *ngIf="!reservasVisiblesPortal.length">
              <span>{{filtroReservasPortal==='proximas' ? 'SIN RESERVAS PRÓXIMAS' : filtroReservasPortal==='historial' ? 'SIN HISTORIAL' : 'AGENDA VACÍA'}}</span>
              <h3>{{filtroReservasPortal==='proximas' ? 'Tu próxima clase está por descubrir.' : filtroReservasPortal==='historial' ? 'Aún no tienes reservas anteriores.' : 'Todavía no tienes reservas.'}}</h3>
              <p>{{filtroReservasPortal==='proximas' ? 'Explora los horarios reales y elige una clase. Si ya reservaste anteriormente, consulta tu historial.' : filtroReservasPortal==='historial' ? 'Las asistencias, cancelaciones y reservas pasadas aparecerán aquí cuando existan.' : 'Selecciona una clase para comenzar tu agenda personal.'}}</p>
              <div>
                <button *ngIf="filtroReservasPortal!=='historial'" type="button" class="primary" (click)="abrirModulo('clases')">Explorar clases <span aria-hidden="true">→</span></button>
                <button *ngIf="filtroReservasPortal==='proximas' && reservasHistorialPortal.length" type="button" class="secondary" (click)="filtroReservasPortal='historial'">Ver historial <span aria-hidden="true">↗</span></button>
                <button *ngIf="filtroReservasPortal==='historial'" type="button" class="secondary" (click)="filtroReservasPortal='proximas'">Ver próximas <span aria-hidden="true">→</span></button>
              </div>
            </article>
          </section>
        </section>

        <section *ngIf="moduloActivo==='asistencias' && modulosConsultados.has('asistencias')" class="member-module mg-attendance-page member-enter-up">
          <div class="member-module-hero hero-photo hero-photo-asistencias">
            <div><span>SEGUIMIENTO · MALLQUI GYM</span><h1>Mis asistencias</h1><p>Consulta las visitas registradas por el personal del gimnasio y las indicaciones de tu entrenador.</p></div>
            <button type="button" class="module-refresh-btn" (click)="sincronizarDatosCliente()" [disabled]="actualizandoModulo">
              {{actualizandoModulo ? 'Actualizando...' : '↻ Actualizar'}}
            </button>
            <div class="module-hero-icon">✓</div>
          </div>

          <section class="attendance-access-panel">
            <div class="attendance-access-copy">
              <span>ATENCIÓN EN EL GIMNASIO · MALLQUI GYM</span>
              <h2>Tu entrenador te dará las indicaciones al llegar</h2>
              <p>Cuando asistas al gimnasio, el entrenador te orientará sobre tus clases, ejercicios y rutina asignada. La asistencia la registra el personal; no tienes que mostrar un código de barras ni iniciar una sesión por tu cuenta.</p>
              <div class="attendance-access-actions">
                <button type="button" class="attendance-access-primary" (click)="abrirModulo('rutinas')">
                  <span>✓</span>
                  <div><b>Ver las indicaciones de mi entrenador</b><small>Consultar ejercicios y rutinas asignadas</small></div>
                  <em>→</em>
                </button>
                <button type="button" class="attendance-access-secondary" (click)="sincronizarDatosCliente()" [disabled]="actualizandoModulo">
                  {{actualizandoModulo ? 'Actualizando...' : '↻ Actualizar mis asistencias'}}
                </button>
              </div>
            </div>
            <div class="attendance-access-status" [class.inside]="!!asistenciaAbierta">
              <small>INFORMACIÓN DE TU CUENTA</small>
              <strong>{{rutinasActivasCliente.length ? 'RUTINA ASIGNADA' : 'PENDIENTE DE INDICACIONES'}}</strong>
              <span>{{rutinasActivasCliente.length ? 'Tu plan está disponible para consulta. Sigue las indicaciones presenciales del entrenador.' : 'Consulta con tu entrenador cuando llegues al gimnasio.'}}</span>
              <div>
                <b>{{nombreMembresiaVisible(membresiaActual)}}</b>
                <small *ngIf="membresiaActual">{{diasRestantesMembresia}} días restantes</small>
              </div>
            </div>
          </section>

                    <details class="attendance-how-it-works">
            <summary class="attendance-how-title">
              <span>ASÍ FUNCIONA</span>
              <h2>Atención y entrenamiento en el gimnasio <span aria-hidden="true">⌄</span></h2>
            </summary>
            <div class="attendance-how-grid">
              <article><span>1</span><div><b>Llega al gimnasio</b><p>Comunica tu nombre al personal que te atiende.</p></div></article>
              <article><span>2</span><div><b>Habla con tu entrenador</b><p>Él te indica la clase y los ejercicios que te corresponden.</p></div></article>
              <article><span>3</span><div><b>Entrena con indicaciones</b><p>Sigue la rutina y las correcciones del entrenador.</p></div></article>
              <article><span>4</span><div><b>Consulta tu asistencia</b><p>El personal registra tu visita y tú puedes verla aquí.</p></div></article>
            </div>
          </details>

                    <section class="client-rf-summary" *ngIf="asistencias.length" aria-label="Resumen de visitas registradas">
            <article><small>ESTE MES</small><b>{{asistenciasMesActual}}</b><span>Visitas registradas</span></article>
            <article><small>TOTAL</small><b>{{asistencias.length}}</b><span>Historial completo</span></article>
            <article><small>ESTADO ACTUAL</small><b>{{asistenciaAbierta ? 'Dentro' : 'Fuera'}}</b><span>{{asistenciaAbierta ? 'Ingreso abierto' : 'Sin ingreso abierto'}}</span></article>
            <article><small>ÚLTIMA VISITA</small><b>{{ultimaAsistencia ? fechaCortaPortal(ultimaAsistencia.fecha_hora_entrada) : '-'}}</b><span>{{ultimaAsistencia ? duracionAsistencia(ultimaAsistencia) : 'Sin visitas registradas'}}</span></article>
          </section>

          <div class="attendance-timeline">
            <article *ngFor="let a of asistencias">
              <span class="timeline-dot"></span>
              <div>
                <small>ENTRADA</small>
                <h3>{{fecha(a.fecha_hora_entrada)}}</h3>
                <p>{{a.fecha_hora_salida ? ('Salida: '+fecha(a.fecha_hora_salida)) : 'Salida pendiente · actualmente dentro del gimnasio'}}</p>
                <p class="attendance-duration">Duración: {{duracionAsistencia(a)}}</p>
              </div>
              <em>{{a.estado || (a.fecha_hora_salida ? 'Completada' : 'En curso')}}</em>
            </article>

            <article class="member-empty-card member-empty-guided" *ngIf="!asistencias.length">
              <span>✓</span><h3>Tu historial empieza desde cero</h3>
              <p>Tu primera visita aparecerá aquí cuando el personal del gimnasio registre tu asistencia.</p>
              <div class="empty-actions">
                <button type="button" class="empty-primary" (click)="abrirModulo('rutinas')">Ver mi rutina</button>
                <button type="button" class="empty-secondary" (click)="sincronizarDatosCliente()">Actualizar historial</button>
              </div>
            </article>
          </div>
        </section>

        <section *ngIf="moduloActivo==='pagos'" class="member-module membership-real-module member-enter-up">
          <!-- La vista principal respeta la referencia entregada por el usuario.
               Los datos de la referencia son ejemplos, nunca se incorporan a pagos reales. -->
          <section *ngIf="pestanaMembresia==='pagos' && !mostrarFormularioPago" class="mg-pay-reference" aria-label="Mis pagos">
            <header class="mg-pay-reference-top">
              <div>
                <span>FACTURACIÓN</span>
                <h2>Mis pagos</h2>
              </div>
              <div class="mg-pay-reference-top-actions">

                <button type="button" class="mg-pay-reference-action" (click)="alternarPagoDirecto()">▤ Pagar membresía</button>
              </div>
            </header>

            <p class="mg-pay-reference-note" *ngIf="consultandoHistorialProductos && !pagos.length" role="status">Consultando historial de compras y pagos...</p>
            <p class="mg-pay-reference-note" *ngIf="!consultandoHistorialProductos && !historialPagosCompleto.length" role="status">No hay pagos ni pedidos de productos registrados en tu cuenta.</p>
            <p class="mg-pay-reference-note" *ngIf="errorHistorialProductos" role="alert">{{errorHistorialProductos}}</p>


            <article class="mg-pay-reference-history" id="membresia-historial">
              <header class="mg-pay-reference-history-header">
                <div>
                  <h3>Historial de pagos</h3>
                  <p>Membresías, compras de productos y pedidos a recepción</p>
                </div>
                <button type="button" (click)="descargarHistorialPagosReales()">
                  Descargar
                </button>
              </header>
              <div class="mg-pay-reference-table-scroll">
                <table class="mg-pay-reference-table">
                  <thead>
                    <tr><th>Referencia</th><th>Fecha</th><th>Concepto</th><th>Total</th><th>Estado</th><th aria-label="Comprobante"></th></tr>
                  </thead>
                  <tbody *ngIf="!historialPagosCompleto.length">
                    <tr><td colspan="6" class="mg-pay-reference-empty">{{consultandoHistorialProductos ? 'Consultando tus movimientos...' : 'Cuando registres un pedido o se confirme una compra de producto, aparecerá aquí junto a los pagos de tu membresía.'}}</td></tr>
                  </tbody>
                  <tbody *ngIf="historialPagosCompleto.length">
                    <tr *ngFor="let movimiento of historialPagosCompleto">
                      <td class="mg-pay-reference-id">#{{movimiento.referencia}}</td>
                      <td>{{fechaCortaPortal(movimiento.fecha)}}</td>
                      <td>{{movimiento.concepto}}</td>
                      <td>{{movimiento.total===null ? 'Por confirmar' : ('S/ '+(movimiento.total | number:'1.2-2'))}}</td>
                      <td>
                        <span class="mg-pay-reference-status"
                              [class.rejected]="movimiento.estado==='Rechazado' || movimiento.estado==='Cancelado' || movimiento.estado==='Anulado'"
                              [class.pending]="movimiento.estado==='Pendiente' || movimiento.estado==='En revisión'">
                          {{movimiento.estado}}
                        </span>
                      </td>
                      <td>
                        <button type="button" *ngIf="movimiento.tipo==='membresia' && movimiento.estado==='Aprobado'"
                                class="mg-pay-reference-receipt" title="Consultar comprobante de membresía"
                                aria-label="Consultar comprobante de membresía" (click)="abrirBoletaConfirmada(movimiento.registro)">▤</button>
                        <button type="button" *ngIf="movimiento.tipo==='venta' && movimiento.estado==='Aprobado'"
                                class="mg-pay-reference-receipt" title="Consultar boleta electrónica del producto"
                                aria-label="Consultar boleta electrónica de la compra" (click)="abrirBoletaProductoDesdePagos(movimiento.registro)">▤</button>
                        <button type="button" *ngIf="movimiento.tipo==='pedido'"
                                class="mg-pay-reference-receipt" title="Consultar seguimiento del pedido"
                                aria-label="Consultar seguimiento del pedido" (click)="consultarDetallePedidoEnPagos(movimiento.registro)">▤</button>
                        <span *ngIf="(movimiento.tipo==='membresia' || movimiento.tipo==='venta') && movimiento.estado!=='Aprobado'"
                              title="Comprobante no disponible todavía" aria-label="Comprobante pendiente">—</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div *ngIf="consultandoBoletaProductoPagosId" class="mg-pay-detail-message" role="status">Consultando boleta electrónica...</div>
              <div *ngIf="mensajeBoletaProductoPagos" class="mg-pay-detail-message" role="status">{{mensajeBoletaProductoPagos}}</div>
              <section *ngIf="detallePedidoEnPagos as detalle" class="mg-pay-detail-message" aria-label="Seguimiento de compra">
                <div class="mg-pay-detail-heading">
                  <strong>Pedido #{{detalle.id_pedido}} · {{detalle.estado}}</strong>
                  <button type="button" (click)="detallePedidoEnPagos=null" aria-label="Cerrar detalle">×</button>
                </div>
                <p>{{conceptoPedidoProducto(detalle)}}</p>
                <p>Importe referencial: {{detalle.total_referencial===null ? 'Por confirmar' : ('S/ '+(detalle.total_referencial | number:'1.2-2'))}}</p>
                <p *ngIf="detalle.respuesta">Respuesta de recepción: {{detalle.respuesta}}</p>
                <small>El pedido figura como pagado únicamente si el cobro fue confirmado por el proveedor o el negocio.</small>
              </section>
              <div *ngIf="boletaProductoPagos as boleta" class="mg-pay-cpe-overlay" role="presentation" (keydown.escape)="cerrarBoletaProductoPagos()">
                <section class="mg-pay-cpe-dialog" role="dialog" aria-modal="true" tabindex="-1" aria-label="Boleta electrónica">
                  <div class="mg-pay-cpe-toolbar"><strong>BOLETA DE TU COMPRA</strong>
                    <button type="button" (click)="cerrarBoletaProductoPagos()" aria-label="Cerrar">×</button>
                  </div>
                  <article id="mg-boleta-producto-pagos" class="mg-pay-cpe-paper">
                    <h2>{{boleta.razon_social}}</h2>
                    <p *ngIf="boleta.direccion">{{boleta.direccion}}</p>
                    <p>RUC: <b>{{boleta.ruc}}</b></p>
                    <h3>{{boleta.tipo_comprobante || 'COMPROBANTE ELECTRÓNICO'}}</h3>
                    <h2>{{boleta.numero}}</h2>
                    <p>Fecha: {{boleta.fecha_emision | date:'dd/MM/yyyy HH:mm'}}</p>
                    <p>Cliente: {{boleta.cliente || 'Consumidor final'}}</p>
                    <p *ngIf="boleta.numero_documento_cliente">Documento: {{boleta.numero_documento_cliente}}</p>
                    <p>Estado informado por el emisor: {{boleta.estado_emisor}}</p>
                    <table>
                      <thead><tr><th>Cantidad</th><th>Producto</th><th>Precio</th><th>Importe</th></tr></thead>
                      <tbody><tr *ngFor="let item of boleta.items">
                        <td>{{item.cantidad}}</td><td>{{item.nombre}}</td>
                        <td>S/ {{item.precio_unitario | number:'1.2-2'}}</td>
                        <td>S/ {{item.subtotal | number:'1.2-2'}}</td>
                      </tr></tbody>
                    </table>
                    <div class="mg-pay-cpe-totals">
                      <p>Operaciones gravadas: S/ {{boleta.subtotal | number:'1.2-2'}}</p>
                      <p *ngIf="boleta.exoneradas">Exoneradas: S/ {{boleta.exoneradas | number:'1.2-2'}}</p>
                      <p *ngIf="boleta.inafectas">Inafectas: S/ {{boleta.inafectas | number:'1.2-2'}}</p>
                      <p>IGV: S/ {{boleta.igv | number:'1.2-2'}}</p>
                      <h3>Total: S/ {{boleta.total | number:'1.2-2'}}</h3>
                    </div>
                    <img *ngIf="qrBoletaProductoPagos" [src]="qrBoletaProductoPagos" width="175" height="175" alt="QR fiscal suministrado por el emisor">
                    <p *ngIf="boleta.valor_resumen">Resumen: {{boleta.valor_resumen}}</p>
                    <small>{{boleta.nota}}</small>
                    <p *ngIf="!boleta.verificado_directamente_sunat">Verifica la autenticidad en SUNAT. La plataforma todavía no la confirmó directamente.</p>
                  </article>
                  <div class="mg-pay-cpe-actions">
                    <button type="button" (click)="imprimirBoletaProductoPagos()">Imprimir / guardar PDF</button>
                    <a href="https://ww3.sunat.gob.pe/ol-ti-itconsvalicpe/ConsValiCpe.htm" target="_blank" rel="noopener noreferrer">Consulta SUNAT</a>
                    <button type="button" (click)="cerrarBoletaProductoPagos()">Cerrar</button>
                  </div>
                </section>
              </div>
              <div class="mg-pay-reference-extra-actions" *ngIf="pagosPendientesCliente.length">
                <strong>Solicitudes pendientes</strong>
                <div *ngFor="let p of pagosPendientesCliente">
                  <span>#PG-{{p.id_pago}} · {{p.metodo_pago}}</span>
                  <button type="button" *ngIf="p.metodo_pago==='Efectivo'" [disabled]="!!cancelandoSolicitudPagoId"
                          (click)="cancelarSolicitudPago(p)">Cancelar solicitud</button>
                  <button type="button" *ngIf="p.metodo_pago!=='Efectivo'"
                          (click)="sincronizarDatosCliente(false)">Actualizar estado</button>
                </div>
              </div>
            </article>


          </section>

          <!-- Checkout de membresía. Ningún dato de tarjeta se recopila.
               Los comprobantes solo provienen de /mi-cuenta/pagos/{id}/comprobante
               después de que recepción confirma el pago real. -->
          <section *ngIf="mostrarFormularioPago" class="mg-checkout-flow" id="paso-pago-membresia" aria-label="Completar pago de membresía">
            <button type="button" class="mg-checkout-back" (click)="regresarHistorialPagos()">‹ Volver a pagos</button>

            <div class="mg-checkout-header">
              <div>
                <span>{{pasoCheckoutPago==='formulario' ? 'PAGO DE MEMBRESÍA' : 'ESTADO DE TU PAGO'}}</span>
                <h2>{{pasoCheckoutPago==='formulario' ? 'Completa tu pago' : (pasoCheckoutPago==='pendiente' ? 'Solicitud recibida' : (pasoCheckoutPago==='aprobado' ? '¡Pago aprobado!' : 'Pago rechazado'))}}</h2>
              </div>
            </div>

            <ng-container *ngIf="pasoCheckoutPago==='formulario'">
              <div *ngIf="!portalCargado || !modulosConsultados.has('pagos')" class="mg-checkout-alert" role="status">
                Consultando las membresías disponibles.
                <button type="button" (click)="cargar()" [disabled]="cargando">Actualizar opciones</button>
              </div>
              <div *ngIf="portalCargado && modulosConsultados.has('pagos') && !planesRenovacion.length"
                   class="mg-checkout-alert" role="status">No hay membresías disponibles para comprar. Consulta con recepción.</div>

              <form *ngIf="portalCargado && modulosConsultados.has('pagos') && planesRenovacion.length"
                    class="mg-checkout-grid" (ngSubmit)="comprarMembresia()" aria-label="Formulario de pago">
                <article class="mg-checkout-panel">
                  <h3>Pago seguro de membresía</h3>
                  <p class="mg-checkout-muted">Paga tu plan en el sitio oficial de Mercado Pago, igual que los productos del gimnasio. Allí podrás elegir los medios de pago disponibles.</p>

                  <label>Membresía
                    <select name="id_membresia" [(ngModel)]="pagoForm.id_membresia" required>
                      <option [ngValue]="0">Selecciona una membresía</option>
                      <option *ngFor="let m of planesRenovacion" [ngValue]="m.id_membresia">
                        {{m.nombre}} · S/ {{m.precio | number:'1.2-2'}}
                      </option>
                    </select>
                  </label>
                  <div class="mg-checkout-method-summary">
                    <span aria-hidden="true">▤</span>
                    <div><b>Mercado Pago · Checkout Pro</b>
                      <small>Serás dirigido al pago oficial. No solicitamos datos de tarjeta en Mallqui Gym.</small>
                    </div>
                  </div>
                  <label>Fecha solicitada de inicio
                    <input type="date" name="fechaPago" [(ngModel)]="pagoForm.fecha_inicio" [min]="fechaMinimaPago">
                  </label>
                  <p *ngIf="error" class="mg-checkout-alert" role="alert">{{error}}</p>
                </article>

                <article class="mg-checkout-panel mg-checkout-summary">
                  <h3>Resumen</h3>
                  <div class="mg-checkout-divider"></div>
                  <div class="mg-checkout-summary-line">
                    <div><b>{{planPagoSeleccionado?.nombre || 'Elige una membresía'}}</b>
                      <small>{{planPagoSeleccionado ? ((planPagoSeleccionado.duracion_meses || 1) + ' mes(es)') : 'Sin selección'}} · {{fechaCortaPortal(pagoForm.fecha_inicio)}}</small>
                    </div>
                    <b>{{planPagoSeleccionado ? 'S/ ' : ''}}{{planPagoSeleccionado?.precio != null ? (planPagoSeleccionado.precio | number:'1.2-2') : '—'}}</b>
                  </div>
                  <div class="mg-checkout-divider"></div>
                  <div class="mg-checkout-summary-line">
                    <span>Subtotal</span>
                    <span>{{planPagoSeleccionado ? 'S/ ' : ''}}{{planPagoSeleccionado?.precio != null ? (planPagoSeleccionado.precio | number:'1.2-2') : '—'}}</span>
                  </div>
                  <div class="mg-checkout-summary-line mg-checkout-total">
                    <strong>Total</strong>
                    <strong>{{planPagoSeleccionado ? 'S/ ' : ''}}{{planPagoSeleccionado?.precio != null ? (planPagoSeleccionado.precio | number:'1.2-2') : '—'}}</strong>
                  </div>
                  <button type="submit" class="mg-checkout-submit"
                          [disabled]="procesandoCompra || !planPagoSeleccionado">
                    {{procesandoCompra ? 'Abriendo Mercado Pago...' : 'Pagar plan con Mercado Pago'}} 🔒
                  </button>
                  <p class="mg-checkout-muted mg-checkout-legal">El plan se activará cuando Mercado Pago confirme un cobro real. La boleta electrónica se emite por separado mediante SUNAT.</p>
                </article>
              </form>
            </ng-container>

            <article *ngIf="pasoCheckoutPago==='pendiente'" class="mg-checkout-result" role="status">
              <span class="mg-checkout-status-icon pending" aria-hidden="true">◷</span>
              <h3>Solicitud de pago registrada</h3>
              <p>Recibimos tu solicitud. Recepción comprobará el pago; todavía no se ha aprobado ni activado tu membresía.</p>
              <p class="mg-checkout-result-info">Referencia #PG-{{pagoEnSeguimientoId}} · Estado: <b>Pendiente de verificación</b></p>
              <p *ngIf="mensajeResultadoCheckout" class="mg-checkout-muted">{{mensajeResultadoCheckout}}</p>
              <div class="mg-checkout-result-actions">
                <button type="button" class="mg-checkout-submit" [disabled]="consultandoEstadoCheckout" (click)="verificarEstadoPago()">
                  {{consultandoEstadoCheckout ? 'Consultando...' : 'Consultar estado del pago'}}
                </button>
                <button type="button" class="mg-checkout-secondary" (click)="regresarHistorialPagos()">Volver a Mis pagos</button>
              </div>
              <small>La boleta estará disponible al confirmarse el pago.</small>
            </article>

            <article *ngIf="pasoCheckoutPago==='rechazado'" class="mg-checkout-result" role="alert">
              <span class="mg-checkout-status-icon rejected" aria-hidden="true">×</span>
              <h3>Pago rechazado</h3>
              <p>La solicitud #PG-{{pagoEnSeguimientoId}} fue rechazada. No se emitió ninguna boleta ni se activó la membresía.</p>
              <div class="mg-checkout-result-actions">
                <button type="button" class="mg-checkout-submit" (click)="reiniciarCheckoutPago()">Registrar otro pago</button>
                <button type="button" class="mg-checkout-secondary" (click)="regresarHistorialPagos()">Volver a Mis pagos</button>
              </div>
            </article>

            <ng-container *ngIf="pasoCheckoutPago==='aprobado' && ultimaBoleta">
              <article class="mg-checkout-result approved" role="status">
                <span class="mg-checkout-status-icon approved" aria-hidden="true">✓</span>
                <h3>¡Pago aprobado!</h3>
                <p>Tu pago fue confirmado por el gimnasio. La membresía figura como activa o programada según el periodo indicado.</p>
                <p class="mg-checkout-result-info">Pago #PG-{{ultimaBoleta.id_pago}} confirmado. {{ultimaBoleta.comprobante_electronico ? ultimaBoleta.tipo_comprobante : 'Referencia interna'}}: {{ultimaBoleta.numero_comprobante}}.</p>
                <button type="button" class="mg-checkout-secondary" (click)="abrirModulo('inicio')">Ir al inicio</button>
              </article>

              <!-- La boleta existente se presenta como último paso y conserva el
                   mismo método imprimirBoleta para imprimir o guardar en PDF. -->
              <article class="mg-checkout-receipt mg-cpe-peru" aria-label="Comprobante del pago">
                <header>
                  <span>{{ultimaBoleta.comprobante_electronico ? 'COMPROBANTE ELECTRÓNICO PERÚ' : 'PAGO CONFIRMADO'}}</span>
                  <h3>{{ultimaBoleta.comprobante_electronico ? ultimaBoleta.tipo_comprobante : 'Constancia de pago del gimnasio'}}</h3>
                </header>
                <div class="mg-checkout-receipt-paper mg-boleta-pe">
                  <div class="mg-receipt-center mg-boleta-pe-heading">
                    <strong>{{ultimaBoleta.empresa?.nombre || 'MALLQUI GYM'}}</strong>
                    <small *ngIf="ultimaBoleta.empresa?.direccion">{{ultimaBoleta.empresa.direccion}}</small>
                    <small *ngIf="ultimaBoleta.empresa?.ruc">RUC: {{ultimaBoleta.empresa.ruc}}</small>
                    <b>{{ultimaBoleta.tipo_comprobante}}</b>
                    <strong>{{ultimaBoleta.numero_comprobante}}</strong>
                  </div>

                  <p class="mg-boleta-pe-status" *ngIf="ultimaBoleta.comprobante_electronico">
                    Documento electrónico registrado · Estado informado: {{ultimaBoleta.estado_sunat}}.
                    Verifica los datos en SUNAT antes de utilizarlo para trámites.
                  </p>
                  <div class="mg-receipt-row"><span>Fecha de {{ultimaBoleta.comprobante_electronico ? 'emisión' : 'pago'}}</span><b>{{fechaCortaPortal(ultimaBoleta.fecha_emision || ultimaBoleta.fecha_pago || ultimaBoleta.fecha)}}</b></div>
                  <div class="mg-receipt-row"><span>Adquirente</span><b>{{ultimaBoleta.cliente || 'Sin nombre registrado'}}</b></div>
                  <div class="mg-receipt-row" *ngIf="ultimaBoleta.dni"><span>Documento</span><b>{{ultimaBoleta.dni}}</b></div>
                  <div class="mg-boleta-pe-items">
                    <div class="mg-boleta-pe-items-head"><span>Cant.</span><span>Descripción</span><span>Importe</span></div>
                    <div class="mg-boleta-pe-items-line">
                      <span>1</span><span>{{ultimaBoleta.membresia || 'Membresía del gimnasio'}}</span>
                      <b>S/ {{ultimaBoleta.monto | number:'1.2-2'}}</b>
                    </div>
                  </div>
                  <div class="mg-receipt-row"><span>Periodo</span><b>{{ultimaBoleta.periodo?.inicio || ultimaBoleta.periodo?.fecha_inicio}} al {{ultimaBoleta.periodo?.fin || ultimaBoleta.periodo?.fecha_fin}}</b></div>
                  <div class="mg-receipt-row"><span>Medio de pago</span><b>{{ultimaBoleta.metodo_pago}}</b></div>
                  <div class="mg-receipt-row" *ngIf="ultimaBoleta.comprobante_electronico && ultimaBoleta.operaciones_gravadas !== null"><span>Operación gravada</span><b>S/ {{ultimaBoleta.operaciones_gravadas | number:'1.2-2'}}</b></div>
                  <div class="mg-receipt-row" *ngIf="ultimaBoleta.operaciones_exoneradas"><span>Exoneradas</span><b>S/ {{ultimaBoleta.operaciones_exoneradas | number:'1.2-2'}}</b></div>
                  <div class="mg-receipt-row" *ngIf="ultimaBoleta.operaciones_inafectas"><span>Inafectas</span><b>S/ {{ultimaBoleta.operaciones_inafectas | number:'1.2-2'}}</b></div>
                  <div class="mg-receipt-row" *ngIf="ultimaBoleta.comprobante_electronico && ultimaBoleta.igv !== null"><span>IGV informado</span><b>S/ {{ultimaBoleta.igv | number:'1.2-2'}}</b></div>
                  <div class="mg-receipt-row mg-receipt-total"><span>Total pagado</span><b>S/ {{ultimaBoleta.monto | number:'1.2-2'}}</b></div>
                  <div class="mg-boleta-pe-qr" *ngIf="qrOriginalBoleta(ultimaBoleta) as qrEmitido">
                    <img [src]="qrEmitido" alt="Código QR del comprobante de pago electrónico emitido" width="185" height="185">
                    <small>QR proporcionado en los datos del comprobante electrónico</small>
                  </div>
                  <p class="mg-boleta-pe-qr-pendiente"
                    *ngIf="ultimaBoleta.comprobante_electronico && !qrOriginalBoleta(ultimaBoleta)">
                    El emisor electrónico no proporcionó un QR para esta boleta. Solicita el documento original en recepción.
                  </p>
                  <div class="mg-boleta-pe-verify" *ngIf="ultimaBoleta.comprobante_electronico">
                    <small *ngIf="ultimaBoleta.valor_resumen">Valor resumen: {{ultimaBoleta.valor_resumen}}</small>
                    <a href="https://ww3.sunat.gob.pe/ol-ti-itconsvalicpe/ConsValiCpe.htm" target="_blank" rel="noopener noreferrer">Consultar validez del CPE en SUNAT</a>
                  </div>
                  <small class="mg-checkout-muted mg-boleta-pe-footer">{{ultimaBoleta.nota_tributaria}}</small>
                </div>
                <div class="mg-checkout-result-actions">
                  <button *ngIf="ultimaBoleta.comprobante_electronico" type="button" class="mg-checkout-submit" (click)="imprimirBoleta(ultimaBoleta)">
                    Imprimir comprobante electrónico
                  </button>
                  <p *ngIf="!ultimaBoleta.comprobante_electronico">El comprobante electrónico aparecerá cuando el emisor lo registre.</p>
                  <button type="button" class="mg-checkout-secondary" (click)="regresarHistorialPagos()">Volver a Mis pagos</button>
                </div>
              </article>
            </ng-container>
          </section>
        </section>

        <section *ngIf="moduloActivo==='perfil' && modulosConsultados.has('perfil')" class="member-module member-enter-up">
          <div class="member-module-hero hero-photo hero-photo-perfil">
            <div><span>CUENTA PERSONAL</span><h1>Mi perfil</h1><p>Mantén actualizada tu información de contacto y seguridad.</p></div>
            <button type="button" class="module-refresh-btn" (click)="sincronizarDatosCliente()" [disabled]="actualizandoModulo">
              {{actualizandoModulo ? 'Actualizando...' : '↻ Actualizar'}}
            </button>
            <div class="module-hero-icon">♙</div>
          </div>

          <section class="profile-layout">
            <aside class="profile-summary-card profile-photo-card">
              <input #fotoPerfilInput
                     type="file"
                     accept="image/jpeg,image/png,image/webp"
                     hidden
                     (change)="seleccionarFotoPerfil($event)">

              <button type="button"
                      class="profile-photo-picker"
                      (click)="fotoPerfilInput.click()"
                      [attr.aria-label]="fotoPerfilUrl || fotoPerfilPreview ? 'Cambiar foto de perfil' : 'Agregar foto de perfil'">
                <img *ngIf="fotoPerfilPreview || fotoPerfilUrl"
                     [src]="fotoPerfilPreview || fotoPerfilUrl"
                     [alt]="'Foto de perfil de '+nombreCorto">
                <span *ngIf="!fotoPerfilPreview && !fotoPerfilUrl" class="profile-photo-letter">
                  {{nombreCorto.charAt(0).toUpperCase()}}
                </span>
                <span class="profile-photo-overlay">
                  <b>⌁</b>
                  <small>{{fotoPerfilUrl || fotoPerfilPreview ? 'Cambiar foto' : 'Agregar foto'}}</small>
                </span>
              </button>

              <div class="profile-photo-pending" *ngIf="fotoPerfilArchivo">
                <span>NUEVA FOTO SELECCIONADA</span>
                <button type="button"
                        (click)="guardarFotoPerfil()"
                        [disabled]="subiendoFotoPerfil">
                  {{subiendoFotoPerfil ? 'Guardando...' : 'Guardar foto'}}
                </button>
                <button type="button"
                        class="cancel"
                        (click)="cancelarFotoPerfil()"
                        [disabled]="subiendoFotoPerfil">
                  Cancelar
                </button>
              </div>

              <button *ngIf="fotoPerfilUrl && !fotoPerfilArchivo"
                      type="button"
                      class="profile-photo-remove"
                      (click)="eliminarFotoPerfil()"
                      [disabled]="eliminandoFotoPerfil">
                {{eliminandoFotoPerfil ? 'Quitando...' : 'Quitar foto'}}
              </button>

              <p class="profile-photo-error" *ngIf="errorFotoPerfil">{{errorFotoPerfil}}</p>

              <h2>{{nombreCorto}}</h2>
              <p>{{perfil?.correo || 'Cliente Mallqui Gym'}}</p>
              <span>{{perfil?.estado || 'Activo'}}</span>
              <div class="mg-profile-completion" aria-label="Progreso de datos de tu perfil">
                <div class="mg-profile-completion-head"><strong>Mi información</strong><span>{{porcentajePerfil}}% completo</span></div>
                <div class="mg-profile-completion-track" role="progressbar" aria-label="Perfil completo" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="porcentajePerfil"><span [style.width.%]="porcentajePerfil"></span></div>
                <p>{{porcentajePerfil===100 ? 'Tus datos principales están completos.' : 'Completa los datos que faltan y guarda los cambios.'}}</p>
              </div>
              <div class="mg-profile-id-card">
                <small>DOCUMENTO DE IDENTIDAD</small>
                <strong>{{perfil?.dni || 'No registrado'}}</strong>
                <p>Para cambiar el documento o el estado de la cuenta, consulta en recepción.</p>
              </div>
            </aside>

            <article class="member-module-card profile-edit-card">
              <div class="card-title-block"><span>DATOS PERSONALES</span><h2>Actualizar información</h2><p>Modifica tus datos y guarda los cambios.</p></div>
              <form class="member-form profile-form-grid" (ngSubmit)="guardarPerfil()">
                <p class="mg-profile-form-intro full">Modifica solo los campos que quieras actualizar. Tu documento y el estado de tu cuenta se gestionan en recepción.</p>
                <label>Nombres<input [(ngModel)]="perfil.nombres" (ngModelChange)="perfilEnEdicion=true" name="nombres" required></label>
                <label>Apellidos<input [(ngModel)]="perfil.apellidos" (ngModelChange)="perfilEnEdicion=true" name="apellidos" required></label>
                <label>Correo<input type="email" [(ngModel)]="perfil.correo" (ngModelChange)="perfilEnEdicion=true" name="correo" required></label>
                <label>Teléfono<input [(ngModel)]="perfil.telefono" (ngModelChange)="perfilEnEdicion=true" name="telefono"></label>
                <label>Fecha de nacimiento<input type="date" [(ngModel)]="perfil.fecha_nacimiento" (ngModelChange)="perfilEnEdicion=true" name="fechaNacimiento"></label>
                <label>Sexo
                  <select [(ngModel)]="perfil.sexo" (ngModelChange)="perfilEnEdicion=true" name="sexo">
                    <option value="">No especificado</option>
                    <option value="Masculino">Masculino</option>
                    <option value="Femenino">Femenino</option>
                    <option value="Otro">Otro</option>
                  </select>
                </label>
                <label class="full">Mi dirección de contacto<input [(ngModel)]="perfil.direccion" (ngModelChange)="perfilEnEdicion=true" name="direccion"></label>
                <div class="mg-profile-save-bar full" role="status">
                  <p>{{perfilEnEdicion ? 'Tienes cambios pendientes de guardar.' : 'Tus datos se muestran tal como están registrados.'}}</p>
                  <button *ngIf="perfilEnEdicion" class="mg-profile-discard" type="button"
                    [disabled]="guardandoPerfil || descartandoPerfil" (click)="descartarCambiosPerfil()">
                    {{descartandoPerfil ? 'Restaurando…' : 'Descartar cambios'}}
                  </button>
                  <button class="member-form-submit" type="submit" [disabled]="guardandoPerfil || !perfilEnEdicion">
                    {{guardandoPerfil ? 'Guardando datos…' : 'Guardar mis cambios'}} <span aria-hidden="true">→</span>
                  </button>
                </div>
              </form>
            </article>
          </section>

          <details class="mg-profile-wallet">
            <summary><span><i aria-hidden="true">▤</i> Mis pagos y métodos utilizados</span>
              <small>Historial real de pagos registrados por el gimnasio</small></summary>
            <div class="mg-profile-wallet-content">
              <p>Consulta los pagos y su estado en MySQL. Mallqui Gym no almacena tarjetas bancarias en esta cuenta ni realiza cargos desde esta pantalla.</p>
              <article *ngFor="let p of pagos | slice:0:6">
                <div><strong>{{p.metodo_pago || 'Pago registrado'}}</strong>
                  <small>{{fecha(p.fecha_pago)}} · {{p.estado_pago==='Completado' ? 'Confirmado' : (p.estado_pago==='Pendiente' ? 'En verificación' : p.estado_pago)}}</small></div>
                <b>S/ {{p.monto | number:'1.2-2'}}</b>
              </article>
              <p *ngIf="!pagos.length">No tienes pagos registrados. Elige un plan desde Membresía para comenzar.</p>
              <button type="button" (click)="abrirModulo('pagos')">Consultar membresía y comprobantes <span aria-hidden="true">→</span></button>
            </div>
          </details>

          <details class="mg-profile-security">
            <summary class="mg-profile-security-summary">
              <span class="mg-profile-security-icon" aria-hidden="true">♙</span>
              <span class="mg-profile-security-intro"><small>SEGURIDAD</small><strong>Contraseña y sesiones</strong><em>Ábrelo cuando necesites cambiar tu contraseña o cerrar sesiones.</em></span>
              <span class="mg-profile-security-chevron" aria-hidden="true">⌄</span>
            </summary>
            <section class="profile-security-grid">
            <article class="member-module-card">
              <div class="card-title-block"><span>SEGURIDAD</span><h2>Cambiar contraseña</h2><p>Actualiza tu contraseña desde tu cuenta.</p></div>
              <form class="member-form" (ngSubmit)="cambiarContrasenaCliente()">
                <label>Contraseña actual<input type="password" [(ngModel)]="seguridadForm.actual" name="seg_actual" autocomplete="current-password" required></label>
                <label>Nueva contraseña<input type="password" [(ngModel)]="seguridadForm.nueva" name="seg_nueva" minlength="8" autocomplete="new-password" required></label>
                <label>Confirmar contraseña<input type="password" [(ngModel)]="seguridadForm.confirmacion" name="seg_confirmacion" minlength="8" autocomplete="new-password" required></label>
                <button class="member-form-submit" type="submit" [disabled]="guardandoContrasena">{{guardandoContrasena ? 'Actualizando contraseña...' : 'Actualizar contraseña'}} <span>→</span></button>
              </form>
            </article>

            <article class="member-module-card session-security-card">
              <div class="card-title-block"><span>SESIONES</span><h2>Proteger mi cuenta</h2><p>Si usaste tu cuenta en otro equipo, puedes cerrar todas las sesiones activas.</p></div>
              <div class="session-security-info">
                <span>✓</span>
                <div><b>Sesión protegida con Laravel Sanctum</b><p>Al cerrar todas las sesiones tendrás que iniciar sesión nuevamente.</p></div>
              </div>
              <button class="member-danger-action" type="button" (click)="cerrarTodasSesiones()">Cerrar todas las sesiones</button>
            </article>
          </section>
          </details>
        </section>
        <app-cliente-experiencia
          *ngIf="moduloActivo==='progreso' || moduloActivo==='calendario' || moduloActivo==='avisos' || moduloActivo==='soporte'"
          [modulo]="moduloActivo"
          [gymInfo]="gymInfo"
          [consultaInicial]="consultaInicialSocio"
          (notificacionesCambio)="avisosNoLeidos=$event"
          (navegar)="abrirModulo($event)">
        </app-cliente-experiencia>

        <!-- Herramientas del historial de asistencias; se omiten por completo en Mi perfil. -->
        <details class="member-tools-disclosure"
          [class.mg-utility-tools]="true"
          *ngIf="moduloActivo==='asistencias' && asistencias.length>0">
          <summary>
            <span class="member-tools-summary-icon" aria-hidden="true">+</span>
            <span>
              <b>Filtrar y exportar visitas</b>
              <small>Consulta fechas y descarga tu historial registrado</small>
            </span>
            <span class="member-tools-summary-action">
              <span class="mg-tools-closed">Ver opciones</span>
              <span class="mg-tools-open">Ocultar opciones</span>
              <span class="mg-tools-chevron" aria-hidden="true">⌄</span>
            </span>
          </summary>
          <app-cliente-herramientas
            [modulo]="'asistencias'"
            [clases]="clases"
            [reservas]="reservas"
            [asistencias]="asistencias"
            [pagos]="pagos"
            [perfil]="perfil"
            [membresiaActual]="membresiaActual"
            [enfoque]="enfoqueInicioSeleccionado">
          </app-cliente-herramientas>
        </details>
      </main>

      <nav class="member-mobile-bottom-nav" aria-label="Navegación móvil">
        <button type="button" [class.active]="moduloActivo==='inicio'" (click)="abrirModulo('inicio')"><i>⌂</i><span>Inicio</span></button>
        <button type="button" [class.active]="moduloActivo==='rutinas'" (click)="abrirModulo('rutinas')"><i>⚡</i><span>Mi rutina</span></button>
        <button type="button" [class.active]="moduloActivo==='progreso'" (click)="abrirModulo('progreso')"><i>◎</i><span>Progreso</span></button>
        <button type="button" [class.active]="moduloActivo==='pagos'" (click)="abrirPagosDesdeInicio()"><i>▤</i><span>Mis pagos</span></button>
        <button type="button" [class.active]="mobileMenuAbierto || ['perfil','progreso','avisos','soporte','productos'].includes(moduloActivo)" [attr.aria-expanded]="mobileMenuAbierto" aria-label="Abrir opciones de mi cuenta" (click)="mobileMenuAbierto=!mobileMenuAbierto"><i>♙</i><span>Cuenta</span></button>
      </nav>

      <ng-template #cargandoTpl>
        <main class="member-main">
          <div class="member-loading-card">
            <span class="loading-ring"></span>
            <h2>Preparando tu portal...</h2>
            <p>Estamos cargando tu información de Mallqui Gym.</p>
          </div>
        </main>
      </ng-template>
    </div>
  `,
  styles: [`
    :host{display:block}
    .member-page .member-desktop-actions{
      position:sticky;
      top:72px;
      z-index:28;
      display:flex;
      align-items:center;
      justify-content:center;
      gap:6px;
      min-height:42px;
      padding:5px 18px;
      border-bottom:1px solid rgba(255,255,255,.08);
      background:rgba(9,12,15,.96);
      backdrop-filter:blur(12px);
    }
    .member-page .member-desktop-actions button{
      min-height:30px;
      padding:0 11px;
      border:1px solid transparent;
      background:transparent;
      color:#929ca3;
      font-size:12px;
      font-weight:900;
      letter-spacing:.45px;
      text-transform:uppercase;
      cursor:pointer;
    }
    .member-page .member-desktop-actions button span{margin-right:5px;color:#F0445E}
    .member-page .member-desktop-actions button:hover,
    .member-page .member-desktop-actions button.active{
      border-color:rgba(240,68,94,.28);
      background:rgba(240,68,94,.07);
      color:#fff;
    }
    @media(max-width:1150px){
      .member-page .member-desktop-actions{display:none}
    }
    .member-page .train-step.locked{cursor:default;opacity:.66}
    .member-page .train-step:disabled{cursor:not-allowed;opacity:.52}
    .member-page .train-step:disabled:hover{transform:none!important}
    .member-page .focus-action-card{cursor:pointer;transition:background .18s ease,transform .18s ease}
    .member-page .mallqui-focus-grid .focus-icon.focus-photo{
      width:74px!important;
      height:74px!important;
      display:block!important;
      padding:0!important;
      margin-bottom:22px!important;
      border:1px solid rgba(240,68,94,.32)!important;
      border-radius:0!important;
      background:#11161b!important;
      overflow:hidden!important;
      color:transparent!important;
      font-size:0!important;
      box-shadow:none!important;
    }
    .member-page .mallqui-focus-grid .focus-icon.focus-photo img{
      width:100%!important;
      height:100%!important;
      display:block!important;
      object-fit:cover!important;
      object-position:center!important;
      filter:saturate(.9) contrast(1.04)!important;
      transition:transform .25s ease,filter .25s ease!important;
    }
    .member-page .mallqui-focus-grid .focus-action-card:hover .focus-icon.focus-photo img{
      transform:scale(1.06)!important;
      filter:saturate(1.05) contrast(1.05)!important;
    }
    .member-page .focus-action-card:hover{background:#15191d!important;transform:translateY(-2px)}
    .member-page .focus-action-card:focus-visible{outline:2px solid #F0445E;outline-offset:-2px}
    .member-page .focus-card-action{display:inline-flex;align-items:center;gap:8px;margin-top:18px;color:#F0445E;font-size:12px;font-weight:950;letter-spacing:.9px;text-transform:uppercase}
    .member-page .focus-card-action b{font-size:13px}
    .member-page .focus-selected-notice{display:flex;align-items:center;justify-content:space-between;gap:18px;margin:18px max(28px,2.2vw) 0;padding:16px 18px;border:1px solid rgba(240,68,94,.25);background:#101418;color:#fff}
    .member-page .focus-selected-notice div{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
    .member-page .focus-selected-notice small{color:#F0445E;font-size:12px;font-weight:950;letter-spacing:1.2px}
    .member-page .focus-selected-notice b{font-size:13px}
    .member-page .focus-selected-notice span{color:#8f989f;font-size:12px}
    .member-page .focus-selected-notice button{min-height:40px;padding:0 14px;border:1px solid #F0445E;background:#F0445E;color:#fff;font-size:12px;font-weight:950;cursor:pointer}
    .member-page .module-classes-v34 .portal-stat-action{cursor:pointer;transition:background .18s ease,border-color .18s ease}
    .member-page .module-classes-v34 .portal-stat-action:hover{background:rgba(240,68,94,.06)!important;border-color:rgba(240,68,94,.28)!important}
    .member-page .module-classes-v34 .portal-stat-action:focus-visible{outline:2px solid #F0445E;outline-offset:2px}
    .member-page .training-profile-guide{margin:18px max(28px,2.2vw);padding:28px;border:1px solid rgba(255,255,255,.10);background:#0d1013;color:#fff}
    .member-page .training-profile-guide-head{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,.09)}
    .member-page .training-profile-guide-head small,.member-page .training-exercise-preview-title small{display:block;color:#F0445E;font-size:12px;font-weight:950;letter-spacing:1.5px}
    .member-page .training-profile-guide-head h2{margin:7px 0 5px;color:#fff;font-size:29px;letter-spacing:-.7px}
    .member-page .training-profile-guide-head p{max-width:720px;margin:0;color:#8f989f;font-size:12px;line-height:1.55}
    .member-page .training-profile-guide-head>span{padding:9px 12px;border:1px solid rgba(240,68,94,.32);background:rgba(240,68,94,.08);color:#FF6B81;font-size:12px;font-weight:950;text-transform:uppercase}
    .member-page .training-level-selector{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:18px 0}
    .member-page .training-level-selector>span{margin-right:5px;color:#7f8a91;font-size:12px;font-weight:950;letter-spacing:1.4px}
    .member-page .training-level-selector button{min-height:36px;padding:0 12px;border:1px solid #30363b;background:#14191e;color:#adb5ba;font-size:12px;font-weight:900;cursor:pointer}
    .member-page .training-level-selector button.active{border-color:#F0445E;background:#F0445E;color:#fff}
    .member-page .training-profile-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid rgba(255,255,255,.09);border-left:1px solid rgba(255,255,255,.09)}
    .member-page .training-profile-cards article{min-height:135px;padding:18px;border-right:1px solid rgba(255,255,255,.09);border-bottom:1px solid rgba(255,255,255,.09);background:#101418}
    .member-page .training-profile-cards small{display:block;color:#FF6B81;font-size:12px;font-weight:950;letter-spacing:1.1px}
    .member-page .training-profile-cards b{display:block;margin:9px 0 6px;color:#fff;font-size:15px;line-height:1.15}
    .member-page .training-profile-cards p{margin:0;color:#828d94;font-size:12px;line-height:1.45}
    .member-page .training-exercise-preview{margin-top:18px;border:1px solid rgba(255,255,255,.09);background:#101418}
    .member-page .training-exercise-preview-title{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px;border-bottom:1px solid rgba(255,255,255,.09)}
    .member-page .training-exercise-preview-title h3{margin:5px 0 0;color:#fff;font-size:18px}
    .member-page .training-exercise-preview-title>b{color:#FF6B81;font-size:12px}
    .member-page .training-exercise-preview-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
    .member-page .training-exercise-preview-list>div.training-reference-exercise{
      display:grid!important;
      grid-template-columns:112px minmax(0,1fr)!important;
      gap:14px!important;
      align-items:center!important;
      min-height:104px!important;
      padding:12px 16px!important;
      border-right:1px solid rgba(255,255,255,.08)!important;
      border-bottom:1px solid rgba(255,255,255,.08)!important;
      background:#101418!important;
    }
    .member-page .training-reference-photo{
      position:relative!important;
      width:112px!important;
      height:78px!important;
      overflow:hidden!important;
      border:1px solid rgba(240,68,94,.26)!important;
      background:#0b0f12!important;
    }
    .member-page .training-reference-photo img{
      width:100%!important;
      height:100%!important;
      display:block!important;
      object-fit:cover!important;
      object-position:center!important;
      filter:saturate(.92) contrast(1.04)!important;
    }
    .member-page .training-reference-photo>span{
      position:absolute!important;
      left:6px!important;
      top:6px!important;
      width:24px!important;
      height:24px!important;
      display:grid!important;
      place-items:center!important;
      border:1px solid rgba(255,255,255,.18)!important;
      background:#F0445E!important;
      color:#fff!important;
      font-size:12px!important;
      font-weight:950!important;
      box-shadow:0 3px 10px rgba(0,0,0,.28)!important;
    }
    .member-page .training-reference-copy b{
      display:block!important;
      color:#fff!important;
      font-size:12px!important;
      line-height:1.25!important;
    }
    .member-page .training-reference-copy small{
      display:block!important;
      margin-top:5px!important;
      color:#7f898f!important;
      font-size:12px!important;
      line-height:1.4!important;
    }
    .member-page .training-profile-actions{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;margin-top:18px}
    .member-page .training-profile-primary{min-height:56px;padding:0 16px;border:1px solid #F0445E;background:#F0445E;color:#fff;display:grid;grid-template-columns:32px 1fr auto;gap:12px;align-items:center;text-align:left;cursor:pointer}
    .member-page .training-profile-primary b{display:block;font-size:12px}.member-page .training-profile-primary small{display:block;margin-top:3px;color:#ffd7dd;font-size:12px}
    .member-page .training-profile-primary em{font-style:normal;font-size:18px}
    .member-page .training-profile-secondary{min-height:56px;padding:0 18px;border:1px solid #30363b;background:#14191e;color:#fff;font-size:12px;font-weight:950;cursor:pointer}
    .member-page .training-profile-note{margin:14px 0 0;color:#7f898f;font-size:12px;line-height:1.5}
    .member-page .mallqui-wellbeing-section{padding:54px max(48px,4vw) 58px;border-top:1px solid rgba(255,255,255,.08);background:#0a0d0f;color:#fff}
    .member-page .mallqui-wellbeing-head{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;margin-bottom:28px}
    .member-page .mallqui-wellbeing-head>div>span{display:block;margin-bottom:8px;color:#F0445E;font-size:12px;font-weight:950;letter-spacing:1.8px}
    .member-page .mallqui-wellbeing-head h2{margin:0;color:#fff;font-size:38px;line-height:1;letter-spacing:-1.3px}
    .member-page .mallqui-wellbeing-head p{max-width:650px;margin:9px 0 0;color:#89939a;font-size:12px;line-height:1.55}
    .member-page .mallqui-wellbeing-head>b{padding:9px 12px;border:1px solid rgba(240,68,94,.28);background:rgba(240,68,94,.06);color:#FF6B81;font-size:12px;letter-spacing:1px;white-space:nowrap}
    /* Bienestar: estilos unificados en mallqui-member.css para evitar solapamientos. */

    .member-page .attendance-access-panel{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(280px,.6fr);gap:16px;margin:20px max(28px,2.2vw);padding:24px;border:1px solid rgba(255,255,255,.09);background:#0d1013;color:#fff}
    .member-page .attendance-access-copy>span,.member-page .attendance-how-title>span{display:block;color:#F0445E;font-size:12px;font-weight:950;letter-spacing:1.4px}
    .member-page .attendance-access-copy h2{margin:8px 0 6px;color:#fff;font-size:27px;letter-spacing:-.6px}
    .member-page .attendance-access-copy>p{max-width:760px;margin:0;color:#8e989f;font-size:12px;line-height:1.55}
    .member-page .attendance-access-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:18px}
    .member-page .attendance-access-primary{min-height:54px;min-width:290px;padding:0 14px;border:1px solid #F0445E;background:#F0445E;color:#fff;display:grid;grid-template-columns:30px 1fr auto;gap:10px;align-items:center;text-align:left;cursor:pointer}
    .member-page .attendance-access-primary b{display:block;font-size:12px}.member-page .attendance-access-primary small{display:block;margin-top:2px;color:#ffd6dc;font-size:12px}.member-page .attendance-access-primary em{font-style:normal;font-size:16px}
    .member-page .attendance-access-secondary{min-height:54px;padding:0 14px;border:1px solid #30363b;background:#14191e;color:#fff;font-size:12px;font-weight:900;cursor:pointer}
    .member-page .attendance-access-status{padding:20px;border:1px solid #30363b;background:#11161a}
    .member-page .attendance-access-status>small{display:block;color:#7f8a91;font-size:12px;font-weight:950;letter-spacing:1.2px}
    .member-page .attendance-access-status>strong{display:block;margin:8px 0 4px;color:#fff;font-size:24px;letter-spacing:-.6px}
    .member-page .attendance-access-status>span{display:block;color:#8f989f;font-size:12px;line-height:1.45}
    .member-page .attendance-access-status>div{margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08)}
    .member-page .attendance-access-status>div b{display:block;color:#fff;font-size:12px}.member-page .attendance-access-status>div small{display:block;margin-top:3px;color:#7f8a91;font-size:12px}
    .member-page .attendance-access-status.inside{border-color:rgba(64,199,122,.35);background:rgba(64,199,122,.05)}.member-page .attendance-access-status.inside>strong{color:#73d99f}
    .member-page .attendance-access-status.blocked{border-color:rgba(240,68,94,.28)}.member-page .attendance-access-status.blocked>strong{color:#FF6B81}
    .member-page .attendance-how-it-works{margin:0 max(28px,2.2vw) 18px;padding:22px;border:1px solid rgba(255,255,255,.09);background:#101418;color:#fff}
    .member-page .attendance-how-title h2{margin:6px 0 18px;color:#fff;font-size:20px}
    .member-page .attendance-how-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid rgba(255,255,255,.08);border-left:1px solid rgba(255,255,255,.08)}
    .member-page .attendance-how-grid article{display:grid;grid-template-columns:34px 1fr;gap:10px;min-height:105px;padding:15px;border-right:1px solid rgba(255,255,255,.08);border-bottom:1px solid rgba(255,255,255,.08)}
    .member-page .attendance-how-grid article>span{width:30px;height:30px;display:grid;place-items:center;border:1px solid rgba(240,68,94,.30);background:rgba(240,68,94,.07);color:#F0445E;font-size:12px;font-weight:950}
    .member-page .attendance-how-grid b{display:block;color:#fff;font-size:12px}.member-page .attendance-how-grid p{margin:4px 0 0;color:#7f8a91;font-size:12px;line-height:1.45}
    .member-page .attendance-timeline .attendance-duration{margin-top:4px!important;color:#FF6B81!important;font-weight:800}
    .member-page .client-rf-summary{
      grid-template-columns:repeat(4,minmax(0,1fr))!important;
      gap:0!important;
      margin:0 max(28px,2.2vw) 18px!important;
      border-top:1px solid rgba(255,255,255,.09)!important;
      border-left:1px solid rgba(255,255,255,.09)!important;
      background:#0d1013!important;
    }
    .member-page .client-rf-summary article{
      min-height:112px!important;
      padding:20px!important;
      border:0!important;
      border-right:1px solid rgba(255,255,255,.09)!important;
      border-bottom:1px solid rgba(255,255,255,.09)!important;
      border-radius:0!important;
      background:#101418!important;
      box-shadow:none!important;
      color:#fff!important;
    }
    .member-page .client-rf-summary article:hover{
      background:#141a1f!important;
      transform:none!important;
    }
    .member-page .client-rf-summary article small{
      display:block!important;
      color:#F0445E!important;
      font-size:12px!important;
      font-weight:950!important;
      letter-spacing:1.2px!important;
    }
    .member-page .client-rf-summary article b{
      display:block!important;
      margin:9px 0 4px!important;
      color:#fff!important;
      font-size:26px!important;
      line-height:1!important;
      letter-spacing:-.6px!important;
    }
    .member-page .client-rf-summary article span{
      color:#7f8a91!important;
      font-size:12px!important;
    }
    .member-page .attendance-timeline{
      margin:0 max(28px,2.2vw) 24px!important;
    }
    .member-page .attendance-timeline .member-empty-card.member-empty-guided{
      min-height:240px!important;
      display:flex!important;
      flex-direction:column!important;
      align-items:center!important;
      justify-content:center!important;
      padding:30px 20px!important;
      border:1px solid rgba(255,255,255,.09)!important;
      border-radius:0!important;
      background:
        linear-gradient(145deg,rgba(240,68,94,.045),transparent 55%),
        #0f1316!important;
      color:#fff!important;
      box-shadow:none!important;
      text-align:center!important;
    }
    .member-page .attendance-timeline .member-empty-card.member-empty-guided>span{
      width:48px!important;
      height:48px!important;
      display:grid!important;
      place-items:center!important;
      margin-bottom:14px!important;
      border:1px solid rgba(240,68,94,.32)!important;
      border-radius:0!important;
      background:rgba(240,68,94,.07)!important;
      color:#F0445E!important;
      font-size:17px!important;
    }
    .member-page .attendance-timeline .member-empty-card.member-empty-guided h3{
      margin:0 0 6px!important;
      color:#fff!important;
      font-size:18px!important;
    }
    .member-page .attendance-timeline .member-empty-card.member-empty-guided p{
      max-width:620px!important;
      margin:0!important;
      color:#8c969d!important;
      font-size:12px!important;
      line-height:1.55!important;
    }
    .member-page .attendance-timeline .empty-actions{
      display:flex!important;
      gap:9px!important;
      justify-content:center!important;
      flex-wrap:wrap!important;
      margin-top:18px!important;
    }
    .member-page .attendance-timeline .empty-actions button{
      min-height:44px!important;
      padding:0 16px!important;
      border-radius:0!important;
      font-size:12px!important;
      font-weight:950!important;
      cursor:pointer!important;
    }
    .member-page .attendance-timeline .empty-primary{
      border:1px solid #F0445E!important;
      background:#F0445E!important;
      color:#fff!important;
    }
    .member-page .attendance-timeline .empty-secondary{
      border:1px solid #30373c!important;
      background:#141a1f!important;
      color:#fff!important;
    }
    .member-page .attendance-timeline .empty-primary:hover{background:#E33852!important}
    .member-page .attendance-timeline .empty-secondary:hover{border-color:#F0445E!important}
    @media(max-width:1000px){.member-page .attendance-access-panel{grid-template-columns:1fr}.member-page .attendance-how-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.member-page .client-rf-summary{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
    @media(max-width:620px){.member-page .attendance-access-panel,.member-page .attendance-how-it-works{margin-left:14px;margin-right:14px;padding:18px}.member-page .attendance-access-actions{display:grid}.member-page .attendance-access-primary{min-width:0;width:100%}.member-page .attendance-how-grid,.member-page .client-rf-summary{grid-template-columns:1fr!important}}
    @media(max-width:1200px){.member-page .mallqui-wellbeing-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.member-page .mallqui-wellbeing-grid article{min-height:270px}}
    @media(max-width:700px){.member-page .mallqui-wellbeing-section{padding:36px 14px 42px}.member-page .mallqui-wellbeing-head{align-items:flex-start;flex-direction:column}.member-page .mallqui-wellbeing-head h2{font-size:31px}.member-page .mallqui-wellbeing-head>b{white-space:normal}.member-page .mallqui-wellbeing-grid{grid-template-columns:1fr}}
    @media(max-width:900px){.member-page .training-profile-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.member-page .training-profile-actions{grid-template-columns:1fr}}
    @media(max-width:620px){.member-page .training-profile-guide{margin:14px;padding:18px}.member-page .training-profile-guide-head{flex-direction:column}.member-page .training-profile-cards,.member-page .training-exercise-preview-list{grid-template-columns:1fr}.member-page .training-level-selector button{flex:1}.member-page .training-exercise-preview-list>div.training-reference-exercise{grid-template-columns:96px minmax(0,1fr)!important}.member-page .training-reference-photo{width:96px!important;height:72px!important}}
    .mg-product-pay-error{padding:12px 14px;margin:9px 0 11px;border-left:3px solid #f36b87;background:#34242c;color:#fff;font-size:12px;line-height:1.55}
    .mg-product-checkout-recovery{display:flex;flex-direction:column;gap:9px;margin:10px 0;padding:13px 14px;background:#19242a;border:1px solid #49515a;color:#f4f4f4;font-size:13px;line-height:1.5}
    .mg-product-checkout-recovery a{display:block;padding:12px 13px;text-align:center;background:#fc6381;color:#161519!important;text-decoration:none;font-weight:800;border-radius:3px}
    .mg-product-checkout-recovery a:focus-visible{outline:2px solid #fff;outline-offset:2px}
    .mg-product-checkout-recovery small{color:#d8dde3}
    .mg-online-payment-error{margin:12px 0 18px;padding:13px 17px;border:1px solid #a84b64;background:#2b1d27;color:#fff}
    .member-page .mg-product-detail-secondary{display:block;width:100%;margin-top:7px;padding:10px 12px;background:transparent;border:1px solid #50565f;color:#e5e5e5;font:inherit;font-size:12px;font-weight:700;cursor:pointer;border-radius:3px}
    .member-page .mg-product-detail-secondary:hover{border-color:#fc6381;color:#fff;background:#292b33}
    .member-page .mg-product-detail-secondary:disabled{opacity:.5;cursor:not-allowed}
    .mg-pay-detail-message{padding:15px 18px;background:#1d252f;border-top:1px solid #39414b;color:#f5f5f5;font-size:13px}
    .mg-pay-detail-message p{margin:7px 0}.mg-pay-detail-message small{color:#cbd0d4}
    .mg-pay-detail-heading{display:flex;justify-content:space-between;align-items:center;gap:14px}
    .mg-pay-detail-heading button{background:none;border:0;color:#fff;font-size:22px;cursor:pointer}
    .mg-pay-cpe-overlay{position:fixed;inset:0;z-index:9999;background:#000b;display:flex;align-items:center;justify-content:center;padding:15px}
    .mg-pay-cpe-dialog{background:#22262b;color:#fff;border:1px solid #424751;width:min(98vw,760px);max-height:95vh;overflow-y:auto;box-shadow:0 25px 75px #0009}
    .mg-pay-cpe-toolbar,.mg-pay-cpe-actions{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:16px 20px}
    .mg-pay-cpe-toolbar button{background:transparent;color:#fff;border:0;font-size:24px;cursor:pointer}
    .mg-pay-cpe-paper{background:#fff;color:#171717;margin:0 20px;padding:25px;font-size:13px}
    .mg-pay-cpe-paper h2,.mg-pay-cpe-paper h3{text-align:center;margin:9px 0}
    .mg-pay-cpe-paper table{width:100%;border-collapse:collapse;margin:16px 0}
    .mg-pay-cpe-paper th,.mg-pay-cpe-paper td{text-align:left;border-bottom:1px solid #ddd;padding:7px}
    .mg-pay-cpe-totals{text-align:right}
    .mg-pay-cpe-paper img{display:block;margin:12px auto;background:#fff;max-width:100%}
    .mg-pay-cpe-actions button,.mg-pay-cpe-actions a{font-size:13px;text-decoration:none;background:#3b454f;color:#fff;border:0;padding:10px 14px;cursor:pointer}
    @media(max-width:500px){.mg-pay-cpe-paper{margin:0 7px;padding:14px}.mg-pay-cpe-actions{padding:10px 7px}}
    @media(max-width:700px){.member-page .focus-selected-notice{align-items:flex-start;flex-direction:column}.member-page .focus-selected-notice button{width:100%}}
  `]
})
export class UsuarioComponent implements OnInit, OnDestroy {
  @ViewChild('filtrosClases') private filtrosClasesEl?:ElementRef<HTMLDetailsElement>;
  moduloActivo='inicio'; cargando=true; portalCargado=false; error=''; toast='';
  // Solo muestra datos tras recibir la sección real; evita mensajes falsos de "sin registros".
  modulosConsultados = new Set<string>();
  modulosConError:string[]=[];
  erroresDetallePortal: Record<string,{http:number}>={};
  guardandoPreferenciaEntrenamiento=false;
  guardandoPerfil=false;
  descartandoPerfil=false;
  perfilEnEdicion=false;
  guardandoContrasena=false;
  guardandoSerieGym=false;
  iniciandoSesionCasa=false;
  procesandoFinSesionCasa=false;
  cancelandoSesionCasa=false;
  actualizandoPausaCasa=false;
  cancelandoSolicitudPagoId=0;
  reservaCreandoId=0;
  reservaCancelandoId=0;
  reservaReprogramacionPendiente:any=null;
  reservaReprogramandoId=0;
  cargandoReprogramacionReserva=false;
  fechasReprogramacionReserva:Array<{fecha:string;cupos_disponibles:number}>=[];
  fechaReprogramacionElegida='';
  errorReprogramacionReserva='';
  private idConsultaReprogramacionReserva=0;
  filtroReservasPortal: 'proximas' | 'historial' | 'todas' = 'proximas';
  avisosNoLeidos=0;
  mobileMenuAbierto=false;
  confirmandoSalida=false;
  cerrarTodasAlSalir=false;
  saliendo=false;
  apiConectada=false;
  dbConectada=false;
  sinConexion = typeof navigator !== 'undefined' && !navigator.onLine;
  private alDesconectar = () => { this.sinConexion = true; };
  private alReconectar = () => { this.sinConexion = false; this.sincronizarPortalAutomatico(); };
  dbOperativa=false;
  dbMotor='MySQL';
  resumen:any=null; perfil:any={}; membresiaActual:any=null; membresiaProxima:any=null; historialMembresias:any[]=[]; membresiasDisponibles:any[]=[]; gymInfo:any={};
  pagos:any[]=[]; rutinas:any[]=[]; asistencias:any[]=[]; reservas:any[]=[]; clases:any[]=[]; compras:any[]=[]; productosDisponibles:any[]=[];
  solicitudesProductos:any[]=[];
  consultandoHistorialProductos=false;
  errorHistorialProductos='';
  /** Historial único: cada movimiento conserva su origen (membresía, venta o pedido). */
  get historialPagosCompleto():Array<{tipo:'membresia'|'venta'|'pedido';referencia:string;fecha:string;concepto:string;total:number|null;estado:string;registro:any}>{
    const membresias=this.pagos.map((p:any)=>({
      tipo:'membresia' as const,
      referencia:'PG-'+p.id_pago,
      fecha:String(p.fecha_pago||''),
      concepto:this.nombreMembresiaVisible(p.cliente_membresia),
      total:Number(p.monto||0),
      estado:p.estado_pago==='Completado'?'Aprobado':String(p.estado_pago||'Pendiente'),
      registro:p
    }));
    const ventas=this.compras
      .filter((v:any)=>Number(v?.id_venta||v?.id)>0)
      .map((v:any)=>{
        const estadoOriginal=String(v?.estado||'Registrado').trim().toLowerCase();
        const estado=['anulado','cancelado'].includes(estadoOriginal) ? 'Anulado'
          : ['registrado','pagado','completado','confirmado'].includes(estadoOriginal) ? 'Aprobado'
          : 'En revisión';
        return {
          tipo:'venta' as const,
          referencia:'VTA-'+Number(v.id_venta||v.id),
          fecha:String(v.fecha_venta||v.fecha||''),
          concepto:this.conceptoCompraProducto(v),
          total:Number(v.total||0),
          estado,
          registro:v
        };
      });
    const pedidos=this.solicitudesProductos
      .filter((s:any)=>Number(s?.id_pedido)>0)
      .map((s:any)=>{
        const estadoOriginal=String(s?.estado||'Pendiente').toLowerCase();
        const estado=estadoOriginal==='pagado' ? 'Pago confirmado'
          : estadoOriginal.includes('rechaz') || estadoOriginal.includes('cancel') ? 'Rechazado'
          : estadoOriginal==='pendiente' || estadoOriginal==='nuevo' || estadoOriginal==='abierto' ? 'Pendiente'
          : 'En revisión';
        return {
          tipo:'pedido' as const,
          referencia:'PED-'+Number(s.id_pedido),
          fecha:String(s.fecha||''),
          concepto:this.conceptoPedidoProducto(s),
          total:s.total_referencial==null ? null : Number(s.total_referencial),
          estado,
          registro:s
        };
      });
    return [...membresias,...ventas,...pedidos].sort((a,b)=>
      (Date.parse(b.fecha)||0)-(Date.parse(a.fecha)||0) || b.referencia.localeCompare(a.referencia)
    );
  }

  conceptoCompraProducto(venta:any):string{
    const items=Array.isArray(venta?.detalles) ? venta.detalles : [];
    const nombres=items.map((item:any)=>{
      const nombre=String(item?.producto?.nombre_producto||item?.producto?.nombre||item?.nombre_producto||item?.nombre||'').trim();
      return nombre ? (Number(item?.cantidad)>1 ? Number(item.cantidad)+' × ' : '')+nombre : '';
    }).filter(Boolean);
    return nombres.length ? nombres.join(', ') : 'Compra de productos del gimnasio';
  }

  conceptoPedidoProducto(pedido:any):string{
    const items=Array.isArray(pedido?.items) ? pedido.items : [];
    const nombres=items.map((item:any)=>String(item?.nombre_producto||'').trim()).filter(Boolean);
    if(nombres.length)return 'Pedido: '+nombres.join(', ');
    const producto=String(pedido?.producto||'').trim();
    return 'Pedido: '+(producto||'Producto del gimnasio');
  }

  cargarHistorialComprasYPedidos():void{
    if(this.consultandoHistorialProductos)return;
    this.consultandoHistorialProductos=true;
    this.errorHistorialProductos='';
    this.api.pedidosCliente().subscribe({
      next:r=>{
        this.consultandoHistorialProductos=false;
        this.solicitudesProductos=Array.isArray(r?.solicitudes)?r.solicitudes:[];
        this.compras=sortNewest(uniqueById(safeArray(r?.compras),['id_venta']),'fecha_venta');
        this.errorHistorialProductos=String(r?.aviso_compras||'');
      },
      error:()=>{
        this.consultandoHistorialProductos=false;
        this.errorHistorialProductos='No pudimos actualizar las compras de productos. Vuelve a ingresar a Mis pagos.';
      }
    });
  }

  boletaProductoPagos:any=null;
  qrBoletaProductoPagos:string|null=null;
  consultandoBoletaProductoPagosId=0;
  mensajeBoletaProductoPagos='';
  detallePedidoEnPagos:any=null;

  consultarDetallePedidoEnPagos(pedido:any):void{
    this.detallePedidoEnPagos=pedido||null;
  }

  abrirBoletaProductoDesdePagos(venta:any):void{
    const id=Number(venta?.id_venta||venta?.id||0);
    if(!Number.isInteger(id)||id<=0||this.consultandoBoletaProductoPagosId)return;
    this.consultandoBoletaProductoPagosId=id;
    this.mensajeBoletaProductoPagos='';
    this.boletaProductoPagos=null;
    this.qrBoletaProductoPagos=null;
    this.api.comprobanteCompraCliente(id).subscribe({
      next:(res:any)=>{
        this.consultandoBoletaProductoPagosId=0;
        if(res?.disponible===true && res?.numero && Array.isArray(res?.items)){
          this.boletaProductoPagos=res;
          this.qrBoletaProductoPagos=this.imagenQrEmitido(res.qr_texto);
        }else{
          this.mensajeBoletaProductoPagos=String(res?.mensaje||'Aún no existe una boleta electrónica emitida para esta compra.');
        }
      },
      error:(e:any)=>{
        this.consultandoBoletaProductoPagosId=0;
        this.mensajeBoletaProductoPagos=String(e?.error?.mensaje||'No se pudo consultar la boleta. Vuelve a intentar desde Mis pagos.');
      }
    });
  }

  cerrarBoletaProductoPagos():void{
    this.boletaProductoPagos=null;
    this.qrBoletaProductoPagos=null;
  }

  imprimirBoletaProductoPagos():void{
    if(!this.boletaProductoPagos)return;
    const recibo=document.getElementById('mg-boleta-producto-pagos');
    if(!recibo)return;
    const ventana=window.open('','_blank','width=750,height=850');
    if(!ventana){this.mensajeBoletaProductoPagos='El navegador bloqueó la ventana de impresión.';return;}
    ventana.opener=null;
    ventana.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8">'
      +'<title>Boleta electrónica · Mallqui Gym</title>'
      +'<style>body{background:#fff;color:#161616;font:13px Arial,sans-serif;margin:20px}'
      +'.mg-pay-cpe-paper{max-width:700px;margin:auto;padding:20px;border:1px solid #d4d4d4}'
      +'h2,h3{text-align:center}table{width:100%;border-collapse:collapse;margin:16px 0}'
      +'th,td{text-align:left;padding:9px 5px;border-bottom:1px solid #ddd}p{line-height:1.5}'
      +'.mg-pay-cpe-totals{text-align:right}img{display:block;margin:10px auto}</style></head><body>'
      +recibo.outerHTML+'</body></html>');
    ventana.document.close();
    ventana.focus();
    ventana.print();
  }

  mostrarTodosProductosInicio=false;
  busquedaProducto='';
  categoriaProductoSeleccionada='Todas';
  ordenarProductosCliente: 'disponibilidad'|'precio-asc'|'precio-desc'|'nombre' = 'disponibilidad';
  pestanaMembresia: 'suscripciones'|'planes'|'pagos' = 'pagos';
  mostrarFormularioPago = false;
  pasoCheckoutPago: 'formulario'|'pendiente'|'aprobado'|'rechazado' = 'formulario';
  pagoEnSeguimientoId = 0;
  consultandoEstadoCheckout = false;
  mensajeResultadoCheckout = '';

  /** El historial de pagos siempre muestra los registros reales del socio. */
  mostrarPagosReales = true;
  get pagosPendientesCliente():any[]{return this.pagos.filter(p=>p.estado_pago==='Pendiente');}
  cerrarBoletaReferencia():void{}

  /** Exporta pagos del socio; este CSV no sustituye a las boletas confirmadas. */
  descargarHistorialPagosReales():void{
    const filas=[
      ['REFERENCIA','FECHA','CONCEPTO','TOTAL_S/','ESTADO'],
      ...this.historialPagosCompleto.map(movimiento=>[
        movimiento.referencia,
        this.fechaCortaPortal(movimiento.fecha),
        movimiento.concepto,
        movimiento.total===null?'':movimiento.total.toFixed(2),
        movimiento.estado
      ])
    ];
    const csv='\uFEFF'+filas.map(f=>f.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='mis_pagos_mallqui_gym.csv';a.click();
    URL.revokeObjectURL(url);
  }

  soloProductosConStock=false;
  busquedaClasesPortal='';
  soloClasesAfinObjetivo=false;
  clasePendienteConfirmacion:any=null;
  claseCalendarioReserva:any=null;
  fechasDisponiblesCalendario:Array<{fecha:string;cupos_disponibles:number}>=[];
  fechaElegidaCalendario='';
  cargandoCalendarioReserva=false;
  errorDisponibilidadCalendario='';
  private consultaCalendarioReservaId=0;
  reservaCancelacionPendiente:any=null;
  private claseReservaOrigenFoco:HTMLElement|null=null;
  horarioClasesPortal: 'todos'|'manana'|'tarde'|'noche'='todos';
  diaClasesPortal='todos';
  ordenClasesPortal:'fecha'|'nombre'='fecha';
  carritoProductos:Array<{id_producto:number;nombre_producto:string;precio_venta:number;stock:number;foto:string|null;cantidad:number}>=[];
  carritoAbierto=false;
  carritoProcesando=false;
  carritoError='';
  carritoConfirmado:any=null;
  pedidoProducto:any=null;
  pedidoCantidad=1;
  pasoCompraProducto:'detalle'|'pago'='detalle';
  metodoPagoProducto:'Efectivo'|'Yape'|'Plin'|'Transferencia'|'MercadoPago'='Efectivo';
  referenciaPagoProducto='';
  pasoCarritoProducto:'resumen'|'pago'='resumen';
  metodoPagoCarrito:'Efectivo'|'Yape'|'Plin'|'Transferencia'|'MercadoPago'='Efectivo';
  referenciaPagoCarrito='';
  readonly opcionesPagoCompra=[
    {valor:'Efectivo',titulo:'Efectivo en recepción',detalle:'Paga al recoger tu compra.'},
    {valor:'Yape',titulo:'Yape',detalle:'Recepción te indicará el QR o número oficial.'},
    {valor:'Plin',titulo:'Plin',detalle:'Recepción te indicará los datos oficiales.'},
    {valor:'Transferencia',titulo:'Transferencia bancaria',detalle:'Solicita la cuenta oficial a recepción.'},
    {valor:'MercadoPago',titulo:'Pago en línea · Mercado Pago',detalle:'Paga en la página oficial. Se confirma cuando el proveedor valide el cobro.'}
  ];
  pedidoProcesando=false;
  pedidoError='';
  pedidoConfirmado:any=null;
  fotoPerfilUrl='';
  fotoPerfilPreview='';
  fotoPerfilArchivo:File|null=null;
  subiendoFotoPerfil=false;
  eliminandoFotoPerfil=false;
  errorFotoPerfil='';
  private fotoPerfilObjectUrl='';
  fechasReserva:Record<number,string>={};
  pagoForm:any={id_membresia:0,fecha_inicio:localDateIso(),metodo_pago:'Yape',numero_operacion:''};
  ultimaBoleta:any=null;
  procesandoCompra=false;
  procesandoSolicitudRutina=false;
  solicitudRutinaPendiente:any=null;
  /** Progreso respaldado por una sesión registrada en MySQL, no datos de ejemplo. */
  rutinaVistaCompletados:Record<number,boolean>={};
  // Las sesiones ya finalizadas permanecen completadas al publicar más ejercicios.
  rutinaVistaCompletadosGuardados:Record<number,boolean>={};
  rutinaVistaSesionId=0;
  rutinaVistaGuardandoId=0;
  rutinaVistaFinalizando=false;
  rutinaVistaCerradaHoy=false;
  rutinaVistaInicioMs=0;
  rutinaVistaError='';

  consultaSolicitudRutinaEnCurso=false;
  actualizandoModulo=false;
  seguridadForm:any={actual:'',nueva:'',confirmacion:''};
  enfoqueInicioSeleccionado='';
  nivelEntrenamiento='Principiante';

  diasSemanaCasa=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  objetivosCasaMeta=[
    {id:'fuerza',nombre:'Fuerza',icono:'⚡',descripcion:'Fortalecer músculos de forma gradual y controlada.'},
    {id:'resistencia',nombre:'Resistencia',icono:'◷',descripcion:'Mantener el esfuerzo moderado durante más tiempo.'},
    {id:'movilidad',nombre:'Movilidad',icono:'↔',descripcion:'Mejorar control, postura y amplitud cómoda de movimiento.'},
  ];
  zonasCasaMeta=[
    {id:'piernas',nombre:'Piernas',icono:'🦵',subtitulo:'MÁQUINAS + PESAS',enfoque:'Tren inferior',descripcion:'Prensa, extensión de cuádriceps, curl femoral y sentadilla con mancuernas.'},
    {id:'gluteos',nombre:'Glúteos',icono:'↥',subtitulo:'BANCO + POLEA',enfoque:'Glúteos y cadera',descripcion:'Hip thrust, sentadilla sumo, abductores y patada de glúteo en polea.'},
    {id:'brazos',nombre:'Brazos',icono:'💪',subtitulo:'MANCUERNAS + POLEA',enfoque:'Bíceps y tríceps',descripcion:'Curl de bíceps, martillo y extensiones de tríceps con polea y mancuerna.'},
    {id:'pecho',nombre:'Pecho',icono:'◆',subtitulo:'BANCO + MÁQUINA',enfoque:'Pecho y empuje',descripcion:'Press de banca, press en máquina, aperturas con mancuernas y banco.'},
    {id:'espalda',nombre:'Espalda',icono:'✦',subtitulo:'POLEAS + MANCUERNA',enfoque:'Dorsales y espalda',descripcion:'Jalón al pecho, remo sentado, remo con mancuerna y pullover en polea.'},
    {id:'hombros',nombre:'Hombros',icono:'↻',subtitulo:'PESAS + POLEA',enfoque:'Deltoides',descripcion:'Press de hombros, elevaciones con mancuernas y face pull en polea.'},
    {id:'core',nombre:'Abdomen / Core',icono:'◎',subtitulo:'MÁQUINA + BANCO',enfoque:'Zona media',descripcion:'Crunch en máquina, plancha, elevación de rodillas y press Pallof en polea.'},
  ];
  planCasa:any={dias:['Lunes','Miércoles','Viernes'],zonas:['piernas','brazos','core'],objetivo:'fuerza'};
  catalogoCasa:Record<string,any[]>={piernas:[],gluteos:[],brazos:[],pecho:[],espalda:[],hombros:[],core:[]};
  historialCasa:any[]=[];
  zonaCasaSeleccionada='piernas';
  casaCargado=false;
  errorCasa='';
  verEjercicioCasa='';
  sesionCasaActiva=false;
  sesionCasaPausada=false;
  sesionCasaTerminada=false;
  idSesionCasaActiva:number|null=null;
  indiceEjercicioCasa=0;
  faseCasa:'ejercicio'|'descanso'='ejercicio';
  segundosCasa=0;
  segundosTranscurridosCasa=0;
  repsCasaHechas=0;
  serieCasaActual=1;
  cargasGym:Record<string,string|number>={};
  ladoCasa:'derecho'|'izquierdo'='derecho';
  private timerCasa:any=null;
  private planSolicitadoRuta='';
  private moduloRutaObservado=false;
  private navegacionPortal?:Subscription;
  private portalCarga?:Subscription;
  private autoSyncPortal:any=null;
  // Datos de Usuario, Dashboard y Entrenador provienen de Laravel/MySQL.
  // No consultar si la pestaña está oculta o hay acciones en curso.
  private readonly autoSyncCadaMs=60000;
  private consultaPortalEnCurso=false;
  private sincronizacionPendiente=false;
  private onWindowFocus=()=>this.sincronizarPortalAutomatico();
  private onVisibilityChange=()=>{ if(!document.hidden)this.sincronizarPortalAutomatico(); };

  constructor(
    private api:GymApiService,
    private auth:AuthService,
    private router:Router,
    private route:ActivatedRoute
  ){}

  ngOnInit():void{
    this.sinConexion = !navigator.onLine;
    window.addEventListener('offline', this.alDesconectar);
    window.addEventListener('online', this.alReconectar);
    // El perfil almacenado en MySQL es la fuente de verdad. Nunca mostrar
    // preferencias de otra cuenta guardadas en el mismo navegador.
    this.enfoqueInicioSeleccionado='Cardiovascular';
    this.nivelEntrenamiento='Principiante';
    const moduloRuta=String(this.route.snapshot.queryParamMap.get('modulo')||'').trim();
    this.planSolicitadoRuta=String(this.route.snapshot.queryParamMap.get('plan')||'').trim();
    // Al ingresar normalmente, abrir siempre la pantalla principal.
    // Solo un enlace explícito (?modulo=...) o un plan elegido debe
    // abrir directamente otra sección; nunca restaurar la anterior.
    try{
      this.moduloActivo=moduloRuta
        ? (['casa','club','asistencias'].includes(moduloRuta) ? 'rutinas' : safeModule(moduloRuta))
        : (this.planSolicitadoRuta ? 'pagos' : 'inicio');
    }catch{this.moduloActivo='inicio';}
    // Un enlace directo a «Mis pagos» debe abrir el historial, no las suscripciones.
    // Los enlaces con ?plan= conservan su flujo de selección y compra.
    if(this.moduloActivo==='pagos')this.pestanaMembresia='pagos';
    if(this.moduloActivo==='pagos' && this.planSolicitadoRuta)this.mostrarFormularioPago=true;
    // El diagnóstico integral comprueba caja/ventas y puede tardar decenas de
    // segundos; no bloquear ni competir con los datos del socio al iniciar.
    this.cargar();
    if(this.moduloActivo==='pagos')this.cargarHistorialComprasYPedidos();
    // Solo consultar solicitudes si esta pantalla las usa.
    if (this.moduloActivo==='inicio' || this.moduloActivo==='rutinas') this.cargarSolicitudRutina();

    // Al retroceder o avanzar en el navegador, restaurar la sección visible.
    // Sin ?modulo la primera entrada siempre empieza en Inicio.
    this.navegacionPortal=this.route?.queryParamMap?.subscribe(parametros=>{
      const valor=parametros.get('modulo');
      if(valor===null && !this.moduloRutaObservado) return;
      this.moduloRutaObservado=true;
      const destino=['casa','club','asistencias'].includes(String(valor||'')) ? 'rutinas'
        : safeModule(valor||'inicio');
      if(destino!==this.moduloActivo) this.abrirModulo(destino,true);
    });

    this.iniciarSincronizacionAutomatica();
  }
  ngOnDestroy():void{
    window.removeEventListener('offline', this.alDesconectar);
    window.removeEventListener('online', this.alReconectar);
    this.portalCarga?.unsubscribe();
    this.navegacionPortal?.unsubscribe();
    this.detenerTimerCasa();
    if(this.autoSyncPortal)clearInterval(this.autoSyncPortal);
    if(this.fotoPerfilObjectUrl)URL.revokeObjectURL(this.fotoPerfilObjectUrl);
    window.removeEventListener('focus',this.onWindowFocus);
    window.removeEventListener('storage',this.alActualizarProductosDeOtraPestana);
    document.removeEventListener('visibilitychange',this.onVisibilityChange);
  }

  /** Cuando otro administrador guarda un producto en otra pestaña del mismo
   *  navegador, consultar los datos de la tienda de nuevo desde Laravel/MySQL.
   *  No trasladar datos de catálogo mediante localStorage. */
  private readonly alActualizarProductosDeOtraPestana = (evento:StorageEvent):void => {
    if(evento.key!=='mallqui_gym_productos_version' || this.moduloActivo!=='productos')return;
    if(this.cargando || this.actualizandoModulo || this.consultaPortalEnCurso ||
       this.pedidoProcesando || this.carritoProcesando)return;
    this.sincronizarDatosCliente(false);
  };

  iniciarSincronizacionAutomatica():void{
    if(this.autoSyncPortal)clearInterval(this.autoSyncPortal);
    this.autoSyncPortal=setInterval(()=>this.sincronizarPortalAutomatico(),this.autoSyncCadaMs);
    window.addEventListener('focus',this.onWindowFocus);
    window.addEventListener('storage',this.alActualizarProductosDeOtraPestana);
    document.addEventListener('visibilitychange',this.onVisibilityChange);
  }

  sincronizarPortalAutomatico():void{
    if(this.sinConexion || !navigator.onLine || document.hidden || this.cargando || this.actualizandoModulo || this.sesionCasaActiva || this.consultaPortalEnCurso)return;
    this.consultaPortalEnCurso=true;
    const vistaSolicitada=this.moduloActivo;
    this.api.cargarPortalCliente(vistaSolicitada).subscribe({
      next:r=>{
        this.consultaPortalEnCurso=false;
        this.modulosConsultados.add(vistaSolicitada);
        this.modulosConError=Array.isArray(r?.erroresModulos) ? r.erroresModulos : [];
        this.erroresDetallePortal=r?.erroresDetalle||{};
        const camposPortal:Record<string,string>={Resumen:'resumen',Perfil:'perfil','Membresía':'membresia',Pagos:'pagos',Rutinas:'rutinas',Asistencias:'asistencias',Reservas:'reservas',Compras:'compras',Productos:'productos',Clases:'clases',Planes:'membresiasDisponibles','Configuración':'gymInfo'};
        const disponible=(nombre:string)=>!this.modulosConError.includes(nombre) && Object.prototype.hasOwnProperty.call(r||{},camposPortal[nombre]||'');
        if(disponible('Resumen')) this.resumen=r.resumen;
        if(disponible('Perfil') && this.moduloActivo!=='perfil' && !this.perfilEnEdicion && !this.guardandoPerfil){
          this.perfil=this.normalizarPerfil(r.perfil||{});
          this.aplicarPreferenciasPerfil();
        }
        if(disponible('Membresía')){
          this.membresiaActual=r.membresia?.actual||null;
          this.membresiaProxima=r.membresia?.proxima||null;this.historialMembresias=safeArray(r.membresia?.historial);
        }
        if(disponible('Planes')) this.membresiasDisponibles=safeArray(r.membresiasDisponibles);
        if(disponible('Configuración')) this.gymInfo=r.gymInfo||{};
        if(disponible('Pagos')) this.pagos=sortNewest(uniqueById(safeArray(r.pagos),['id_pago']),'fecha_pago');
        if(disponible('Rutinas')) this.rutinas=sortNewest(uniqueById(safeArray(r.rutinas),['id_rutina']),'fecha_inicio');
        if(disponible('Asistencias')) this.asistencias=sortNewest(uniqueById(safeArray(r.asistencias),['id_asistencia']),'fecha_hora_entrada');
        if(disponible('Reservas')) this.reservas=sortNewest(uniqueById(safeArray(r.reservas),['id_reserva']),'fecha_clase');
        if(disponible('Clases')) this.clases=activeClasses(uniqueById(safeArray(r.clases),['id_clase']));
        if(disponible('Compras')) this.compras=sortNewest(uniqueById(safeArray(r.compras),['id_venta']),'fecha_venta');
        if(disponible('Productos')) this.productosDisponibles=this.normalizarProductosPortal(r.productos);
        if(disponible('Planes') && disponible('Pagos')) this.preseleccionarPlanActual();
        this.cargarContadorAvisos();
        if((this.moduloActivo==='rutinas' && !this.rutinaVistaGuardandoId && !this.rutinaVistaFinalizando) ||
           (this.moduloActivo==='casa' && !this.sesionCasaActiva && !this.sesionCasaTerminada)){
          this.cargarEntrenamientoCasa();
        }
      },
      error:e=>{
        this.consultaPortalEnCurso=false;
        this.error=this.errorApi(e);
        this.cargarEstadoSistema();
      }
    });
  }

  cargarEstadoSistema():void{
    this.api.estadoSistema().subscribe({
      next:r=>{
        this.apiConectada=Boolean(r?.api);
        this.dbConectada=Boolean(r?.database);
        this.dbOperativa=Boolean(r?.operativo);
        this.dbMotor=String(r?.motor || 'MySQL').toUpperCase();
      },
      error:e=>{
        this.apiConectada=Boolean(e?.error?.api);
        this.dbConectada=false;
        this.dbOperativa=false;
        this.dbMotor=String(e?.error?.motor || 'MySQL').toUpperCase();
      }
    });
  }

  cargar():void{
    // El inicio se muestra desde el primer momento, aun si Laravel tarda.
    // Los datos del socio se muestran solo cuando el servidor responde.
    this.portalCarga?.unsubscribe();
    this.cargando=true;
    this.portalCargado=false;
    this.error='';
    const vistaSolicitada = this.moduloActivo;
    this.portalCarga=this.api.cargarPortalCliente(vistaSolicitada).pipe(
      timeout(45000),
      finalize(()=>{this.cargando=false;})
    ).subscribe({
      next:r=>{
        if(!r || typeof r!=='object'){
          this.error='El servidor no entregó información válida de tu cuenta. Intenta nuevamente.';
          return;
        }
        this.modulosConError=Array.isArray(r.erroresModulos) ? r.erroresModulos : [];
        this.erroresDetallePortal=r.erroresDetalle||{};
        this.resumen=r.resumen;
        this.perfil=this.normalizarPerfil(r.perfil);
        this.aplicarPreferenciasPerfil();
        this.membresiaActual=r.membresia?.actual;
        this.membresiaProxima=r.membresia?.proxima||null;
        this.historialMembresias=safeArray(r.membresia?.historial);
        this.membresiasDisponibles=safeArray(r.membresiasDisponibles);
        this.gymInfo=r.gymInfo||{};
        this.pagos=sortNewest(uniqueById(safeArray(r.pagos),['id_pago']),'fecha_pago');
        this.rutinas=sortNewest(uniqueById(safeArray(r.rutinas),['id_rutina']),'fecha_inicio');
        this.asistencias=sortNewest(uniqueById(safeArray(r.asistencias),['id_asistencia']),'fecha_hora_entrada');
        this.reservas=sortNewest(uniqueById(safeArray(r.reservas),['id_reserva']),'fecha_clase');
        this.clases=activeClasses(uniqueById(safeArray(r.clases),['id_clase']));
        this.compras=sortNewest(uniqueById(safeArray(r.compras),['id_venta']),'fecha_venta');
        this.productosDisponibles=this.normalizarProductosPortal(r.productos);
        this.preseleccionarPlanActual();
        this.aplicarPlanSolicitadoRuta();
        this.portalCargado=true;
        this.modulosConsultados.add(vistaSolicitada);
        this.apiConectada=true;
        this.dbConectada=true; // Se obtuvo información del socio desde Laravel + MySQL.
        this.dbOperativa=true;
        if(this.moduloActivo==='perfil')this.cargarFotoPerfil();
        if(this.moduloActivo==='casa' || this.moduloActivo==='rutinas')this.cargarEntrenamientoCasa();
        this.cargarContadorAvisos();
      },
      error:e=>{
        this.modulosConError=[];
        this.cargarEstadoSistema();
        this.error=e?.name==='TimeoutError'
          ? 'La conexión está tardando demasiado. Comprueba Laravel y MySQL y vuelve a intentar.'
          : this.errorApi(e);
      }
    });
  }
  aplicarPlanSolicitadoRuta():void{
    const parametro=String(this.planSolicitadoRuta||'').trim();
    if(!parametro)return;

    const numero=Number(parametro);
    const plan=this.planesRenovacion.find((m:any)=>
      (numero>0 && Number(m?.id_membresia)===numero) ||
      String(m?.nombre||'').toLowerCase()===parametro.toLowerCase()
    );

    if(plan){
      this.pagoForm={...this.pagoForm,id_membresia:Number(plan.id_membresia)};
      this.moduloActivo='pagos';
      this.pestanaMembresia='pagos';
      this.mostrarFormularioPago=true;
      try{localStorage.setItem('mallqui_modulo_cliente','pagos');}catch{}
      this.planSolicitadoRuta='';
      // El socio acaba de elegir este plan desde Inicio y de iniciar sesión:
      // ir al mismo checkout oficial que se usa en compras de productos.
      setTimeout(()=>this.comprarMembresia(),0);
    }
  }

  preseleccionarPlanActual():void{
    if(this.planesRenovacion.some((m:any)=>Number(m.id_membresia)===Number(this.pagoForm?.id_membresia||0)))return;

    const idActual=Number(this.membresiaActual?.membresia?.id_membresia||this.membresiaActual?.id_membresia||0);
    const actual=this.planesRenovacion.find((m:any)=>Number(m?.id_membresia)===idActual);

    const pagoPendiente=this.pagos.find((p:any)=>p?.estado_pago==='Pendiente');
    const idPendiente=Number(
      pagoPendiente?.cliente_membresia?.membresia?.id_membresia||
      pagoPendiente?.cliente_membresia?.id_membresia||
      0
    );
    const planPendiente=this.planesRenovacion.find((m:any)=>Number(m?.id_membresia)===idPendiente);

    // Nunca seleccionar automáticamente la primera tarifa: el socio debe elegir
    // expresamente cuando no existe un plan vigente o pendiente válido.
    const planInicial=actual||planPendiente||null;
    if(planInicial){
      this.pagoForm={
        ...this.pagoForm,
        id_membresia:Number(planInicial.id_membresia),
        numero_operacion:String(
          planPendiente && pagoPendiente?.numero_operacion
            ? pagoPendiente.numero_operacion
            : (this.pagoForm?.numero_operacion||'')
        )
      };
    } else {
      this.pagoForm={...this.pagoForm,id_membresia:0,numero_operacion:''};
    }
  }

  /** Acceso directo desde Inicio: abre la consulta de membresía ya preparada. */
  consultaInicialSocio: 'membresia' | '' = '';

  abrirConsultaMembresiaDesdeInicio():void {
    this.consultaInicialSocio='membresia';
    this.abrirModulo('soporte');
  }

  abrirModulo(m:string,desdeUrl=false){
    this.mobileMenuAbierto=false;
    m=['casa','club','asistencias'].includes(m) ? 'rutinas' : safeModule(m);
    // Al abrir Mis reservas desde una clase, mostrar la reserva actual y no
    // conservar accidentalmente el filtro Historial de una visita anterior.
    if(m==='reservas' && this.moduloActivo!=='reservas'){
      this.filtroReservasPortal='proximas';
    }
    if(m==='clases' && this.moduloActivo!=='clases') this.limpiarFiltrosClasesPortal();
    this.moduloActivo=m;
    if(m!=='soporte')this.consultaInicialSocio='';
    if(m==='pagos'){
      this.pestanaMembresia='pagos';
      this.cargarHistorialComprasYPedidos();
    }
    try{localStorage.setItem('mallqui_modulo_cliente',m);}catch{}
    if(!desdeUrl){
      // Guardar el módulo en la URL. F5, Atrás y Adelante abren la pantalla
      // real del socio; antes solo cambiaba una variable y la URL era antigua.
      this.moduloRutaObservado=true;
      void this.router?.navigate?.([],{
        relativeTo:this.route,
        queryParams:{modulo:m},
        queryParamsHandling:'merge'
      });
    }
    document.title='Mallqui Gym · '+this.tituloModuloActual;
    this.error='';

    if(m==='inicio' || m==='casa' || m==='rutinas')this.cargarSolicitudRutina();
    if(m==='casa'){
      // Entrenar siempre vuelve a consultar rutina y membresía para reflejar
      // asignaciones hechas por el personal sin obligar al cliente a recargar la página.
      this.cargarEntrenamientoCasa();
    }
    if(m==='avisos')this.cargarContadorAvisos();
    if(m==='perfil')this.cargarFotoPerfil();

    // Al navegar, cancelar una consulta inicial para una vista anterior y
    // solicitar la sección nueva. No esperar 30-45 segundos tras un clic.
    if (this.cargando && !this.portalCargado && this.portalCarga) {
      this.cargar();
    } else if (['casa','rutinas','clases','reservas','asistencias','pagos','perfil','productos','progreso','calendario'].includes(m)) {
      this.sincronizarDatosCliente(false);
    }

    window.scrollTo({top:0,behavior:'smooth'});
  }

  abrirEnfoqueEntrenamiento(enfoque:string):void{
    if(this.guardandoPreferenciaEntrenamiento)return;
    this.guardandoPreferenciaEntrenamiento=true;
    this.errorCasa='';
    this.api.actualizarPerfilCliente({enfoque_entrenamiento:enfoque}).subscribe({
      next:r=>{
        this.guardandoPreferenciaEntrenamiento=false;
        this.perfil=this.normalizarPerfil(r?.cliente||{...this.perfil,enfoque_entrenamiento:enfoque});
        this.aplicarPreferenciasPerfil();
        if(this.moduloActivo!=='casa')this.abrirModulo('casa');
        this.ok('Objetivo guardado en tu cuenta: '+enfoque);
      },
      error:e=>{
        this.guardandoPreferenciaEntrenamiento=false;
        this.errorCasa='No se pudo guardar el objetivo: '+this.errorApi(e);
        this.error=this.errorCasa;
      }
    });
  }

  seleccionarNivelEntrenamiento(nivel:'Principiante'|'Intermedio'|'Avanzado'):void{
    if(this.guardandoPreferenciaEntrenamiento)return;
    this.guardandoPreferenciaEntrenamiento=true;
    this.errorCasa='';
    this.api.actualizarPerfilCliente({nivel_entrenamiento:nivel}).subscribe({
      next:r=>{
        this.guardandoPreferenciaEntrenamiento=false;
        this.perfil=this.normalizarPerfil(r?.cliente||{...this.perfil,nivel_entrenamiento:nivel});
        this.aplicarPreferenciasPerfil();
        this.ok('Nivel de entrenamiento guardado: '+nivel);
      },
      error:e=>{
        this.guardandoPreferenciaEntrenamiento=false;
        this.errorCasa='No se pudo guardar el nivel: '+this.errorApi(e);
        this.error=this.errorCasa;
      }
    });
  }

  get guiaEnfoqueInicio():any{
    const objetivo=this.enfoqueInicioSeleccionado||'Cardiovascular';
    const nivel=this.nivelEntrenamiento||'Principiante';

    const guias:Record<string,any>={
      'Cardiovascular':{
        tipo:'Aeróbico cardiovascular',
        descripcion:'Trabajo progresivo para mejorar resistencia y condición física general.',
        niveles:{
          Principiante:{clase:'Adaptación cardiovascular',ejercicios:['Caminata en cinta','Bicicleta estática','Elíptica suave','Movilidad general']},
          Intermedio:{clase:'Cardio de resistencia moderada',ejercicios:['Caminata con inclinación o trote suave','Bicicleta con intervalos moderados','Elíptica','Remo ergómetro']},
          Avanzado:{clase:'Resistencia cardiovascular supervisada',ejercicios:['Intervalos controlados en cinta','Bicicleta por bloques','Remo ergómetro','Trabajo de movilidad y recuperación']}
        }
      },
      'Masa muscular':{
        tipo:'Fuerza y musculación',
        descripcion:'Entrenamiento de fuerza con progresión técnica y cargas definidas por el entrenador.',
        niveles:{
          Principiante:{clase:'Adaptación a máquinas',ejercicios:['Prensa de piernas','Press de pecho en máquina','Remo sentado','Jalón al pecho']},
          Intermedio:{clase:'Fuerza de cuerpo completo',ejercicios:['Sentadilla goblet','Press de pecho','Remo en polea','Press de hombros con carga moderada']},
          Avanzado:{clase:'Musculación planificada por grupos',ejercicios:['Prensa o sentadilla según técnica','Press de pecho según rutina','Remo con resistencia','Jalón o trabajo de espalda según plan']}
        }
      },
      'Tonificación':{
        tipo:'Fuerza + acondicionamiento',
        descripcion:'Combinación de fuerza, movilidad y resistencia con prioridad en técnica y control corporal.',
        niveles:{
          Principiante:{clase:'Circuito básico de cuerpo completo',ejercicios:['Sentadilla al banco','Remo en polea','Press de pecho en máquina','Plancha modificada']},
          Intermedio:{clase:'Circuito de acondicionamiento',ejercicios:['Sentadilla goblet','Remo en polea','Press con mancuernas','Press Pallof']},
          Avanzado:{clase:'Circuito de fuerza y resistencia',ejercicios:['Trabajo de piernas según rutina','Empuje de tren superior','Tracción de espalda','Core y movilidad']}
        }
      },
      'CrossFit':{
        tipo:'Entrenamiento funcional',
        descripcion:'Trabajo funcional adaptado al nivel. La técnica y la supervisión tienen prioridad sobre la intensidad.',
        niveles:{
          Principiante:{clase:'CrossFit técnico adaptado',ejercicios:['Sentadilla sin carga','Step-up bajo','Remo en máquina','Movilidad general']},
          Intermedio:{clase:'Circuito funcional moderado',ejercicios:['Sentadilla goblet','Step-up','Remo ergómetro','Trabajo de empuje controlado']},
          Avanzado:{clase:'Circuito funcional supervisado',ejercicios:['Patrones de sentadilla','Patrones de empuje','Patrones de tracción','Trabajo cardiovascular por estaciones']}
        }
      },
      'Pérdida de peso':{
        tipo:'Aeróbico + anaeróbico',
        descripcion:'Enfoque de acondicionamiento y salud que combina cardio y fuerza. No propone cambios rápidos de peso ni dietas restrictivas.',
        niveles:{
          Principiante:{clase:'Cardio + fuerza básica',ejercicios:['Caminata en cinta','Bicicleta estática','Prensa de piernas','Remo sentado']},
          Intermedio:{clase:'Circuito aeróbico y de fuerza',ejercicios:['Cardio moderado por bloques','Prensa de piernas','Remo en polea','Circuito de cuerpo completo']},
          Avanzado:{clase:'Acondicionamiento mixto supervisado',ejercicios:['Intervalos cardiovasculares controlados','Circuito de fuerza','Trabajo funcional','Movilidad y recuperación']}
        }
      }
    };

    const base=guias[objetivo]||guias['Cardiovascular'];
    const detalle=base.niveles[nivel]||base.niveles.Principiante;
    return {
      tipo:base.tipo,
      clase:detalle.clase,
      descripcion:base.descripcion,
      ejercicios:detalle.ejercicios
    };
  }

  imagenEjercicioReferencia(nombre:string):string{
    const n=String(nombre||'').toLowerCase();

    // Todas las referencias visuales son locales para que el sistema funcione sin Internet.
    if(n.includes('bicicleta')){
      return 'assets/mallqui/mallqui-gallery-1.webp';
    }
    if(n.includes('elíptica') || n.includes('eliptica')){
      return 'assets/mallqui/mallqui-gallery-2.webp';
    }
    if(n.includes('remo')){
      return 'assets/mallqui/mallqui-gallery-3.webp';
    }
    if(n.includes('movilidad') || n.includes('plancha') || n.includes('core') || n.includes('pallof')){
      return 'assets/mallqui/mallqui-gallery-4.webp';
    }
    if(n.includes('prensa') || n.includes('piernas') || n.includes('sentadilla') || n.includes('step-up') || n.includes('step up')){
      return 'assets/mallqui/mallqui-beginner-ai-4k.webp';
    }
    if(n.includes('press de pecho') || n.includes('empuje')){
      return 'assets/mallqui/mallqui-pro-ai-4k.webp';
    }
    if(n.includes('jalón') || n.includes('jalon') || n.includes('tracción') || n.includes('traccion') || n.includes('espalda')){
      return 'assets/mallqui/mallqui-hero-interior-4k.webp';
    }
    if(n.includes('mancuerna') || n.includes('hombro') || n.includes('fuerza') || n.includes('funcional') || n.includes('circuito')){
      return 'assets/mallqui/mallqui-hero-interior-4k.webp';
    }
    if(n.includes('caminata') || n.includes('trote') || n.includes('cinta') || n.includes('intervalo') || n.includes('cardio')){
      return 'assets/mallqui/mallqui-hero-4k.webp';
    }

    return 'assets/mallqui/mallqui-hero-interior-4k.webp';
  }

  imagenReferenciaFallback(event:Event):void{
    const img=event.target as HTMLImageElement;
    if(!img || img.dataset['fallbackAplicado']==='1')return;
    img.dataset['fallbackAplicado']='1';
    img.src='assets/mallqui/mallqui-hero-interior-4k.webp';
  }

  cargarSolicitudRutina():void{
    if(this.consultaSolicitudRutinaEnCurso)return;
    this.consultaSolicitudRutinaEnCurso=true;
    this.api.soporteCliente().subscribe({
      next:(items:any[])=>{
        this.consultaSolicitudRutinaEnCurso=false;
        this.solicitudRutinaPendiente=(items||[]).find((s:any)=>
          String(s?.estado||'').toLowerCase()==='pendiente' &&
          String(s?.asunto||'').toLowerCase().includes('rutina')
        )||null;
      },
      error:()=>{this.consultaSolicitudRutinaEnCurso=false;}
    });
  }

  solicitarRutinaConPerfil():void{
    if(this.solicitudRutinaPendiente){
      this.ok('Tu solicitud ya está pendiente. El entrenador la revisará.');
      this.abrirModulo('rutinas');
      return;
    }
    if(!this.membresiaActual){
      this.abrirModulo('pagos');
      return;
    }
    if(this.tieneRutinaAsignadaGym){
      this.abrirModulo('rutinas');
      return;
    }
    if(this.procesandoSolicitudRutina)return;

    this.procesandoSolicitudRutina=true;
    this.errorCasa='';
    const g=this.guiaEnfoqueInicio;
    const mensaje=[
      'Solicito una rutina de entrenamiento en Mallqui Gym.',
      'Nivel: '+this.nivelEntrenamiento+'.',
      'Objetivo: '+this.enfoqueInicioSeleccionado+'.',
      'Tipo de entrenamiento: '+g.tipo+'.',
      'Clase de sesión: '+g.clase+'.',
      'Ejercicios de referencia: '+g.ejercicios.join(', ')+'.',
      'Solicito que el entrenador revise estos datos y registre la rutina final con series, repeticiones, carga y descansos.'
    ].join(' ');

    this.api.crearSoporteCliente({
      asunto:'Solicitud de rutina - '+this.enfoqueInicioSeleccionado,
      mensaje
    }).subscribe({
      next:r=>{
        this.procesandoSolicitudRutina=false;
        this.solicitudRutinaPendiente=r?.solicitud||this.solicitudRutinaPendiente;
        this.ok(r?.mensaje||'Solicitud de rutina enviada con tu nivel y objetivo.');
        this.abrirModulo('rutinas');
      },
      error:e=>{
        this.procesandoSolicitudRutina=false;
        this.errorCasa=this.errorApi(e);
      }
    });
  }

  irAClasesDisponibles():void{
    if(this.moduloActivo!=='clases'){
      this.moduloActivo='clases';
    }
    setTimeout(()=>{
      document.getElementById('clases-disponibles')?.scrollIntoView({behavior:'smooth',block:'start'});
    },0);
  }

  cargarFotoPerfil():void{
    this.api.fotoPerfilCliente().subscribe({
      next:(blob:Blob)=>{
        if(!blob || !blob.size){
          this.fotoPerfilUrl='';
          return;
        }
        if(this.fotoPerfilObjectUrl)URL.revokeObjectURL(this.fotoPerfilObjectUrl);
        this.fotoPerfilObjectUrl=URL.createObjectURL(blob);
        this.fotoPerfilUrl=this.fotoPerfilObjectUrl;
        this.errorFotoPerfil='';
      },
      error:e=>{
        if(Number(e?.status||0)===404){
          if(this.fotoPerfilObjectUrl)URL.revokeObjectURL(this.fotoPerfilObjectUrl);
          this.fotoPerfilObjectUrl='';
          this.fotoPerfilUrl='';
          this.errorFotoPerfil='';
        }
      }
    });
  }

  seleccionarFotoPerfil(event:Event):void{
    const input=event.target as HTMLInputElement;
    const archivo=input.files?.[0]||null;
    input.value='';
    if(!archivo)return;

    const tipos=['image/jpeg','image/png','image/webp'];
    if(!tipos.includes(archivo.type)){
      this.errorFotoPerfil='Usa una imagen JPG, PNG o WEBP.';
      return;
    }
    if(archivo.size>3*1024*1024){
      this.errorFotoPerfil='La foto debe pesar máximo 3 MB.';
      return;
    }

    this.fotoPerfilArchivo=archivo;
    this.errorFotoPerfil='';
    const lector=new FileReader();
    lector.onload=()=>this.fotoPerfilPreview=String(lector.result||'');
    lector.readAsDataURL(archivo);
  }

  guardarFotoPerfil():void{
    if(!this.fotoPerfilArchivo || this.subiendoFotoPerfil)return;
    this.subiendoFotoPerfil=true;
    this.errorFotoPerfil='';
    this.api.actualizarFotoPerfilCliente(this.fotoPerfilArchivo).subscribe({
      next:r=>{
        this.subiendoFotoPerfil=false;
        this.fotoPerfilArchivo=null;
        this.fotoPerfilPreview='';
        this.ok(r?.mensaje||'Foto de perfil actualizada.');
        this.cargarFotoPerfil();
      },
      error:e=>{
        this.subiendoFotoPerfil=false;
        this.errorFotoPerfil=this.errorApi(e);
      }
    });
  }

  cancelarFotoPerfil():void{
    this.fotoPerfilArchivo=null;
    this.fotoPerfilPreview='';
    this.errorFotoPerfil='';
  }

  eliminarFotoPerfil():void{
    if(this.eliminandoFotoPerfil)return;
    this.eliminandoFotoPerfil=true;
    this.errorFotoPerfil='';
    this.api.eliminarFotoPerfilCliente().subscribe({
      next:r=>{
        this.eliminandoFotoPerfil=false;
        if(this.fotoPerfilObjectUrl)URL.revokeObjectURL(this.fotoPerfilObjectUrl);
        this.fotoPerfilObjectUrl='';
        this.fotoPerfilUrl='';
        this.fotoPerfilPreview='';
        this.fotoPerfilArchivo=null;
        this.ok(r?.mensaje||'Foto de perfil eliminada.');
      },
      error:e=>{
        this.eliminandoFotoPerfil=false;
        this.errorFotoPerfil=this.errorApi(e);
      }
    });
  }

  normalizarPerfil(datos:any):any{
    const p={...(datos||{})};
    const limpiar=(v:any)=>typeof v==='string' ? v.trim().replace(/\s+/g,' ') : v;
    for(const campo of ['nombres','apellidos','telefono','direccion','sexo']){
      if(p[campo]!==undefined && p[campo]!==null)p[campo]=limpiar(p[campo]);
    }
    if(p.correo!==undefined && p.correo!==null)p.correo=String(p.correo).trim().toLowerCase();
    if(p.fecha_nacimiento)p.fecha_nacimiento=String(p.fecha_nacimiento).slice(0,10);
    if(p.enfoque_entrenamiento)p.enfoque_entrenamiento=limpiar(p.enfoque_entrenamiento);
    if(p.nivel_entrenamiento)p.nivel_entrenamiento=limpiar(p.nivel_entrenamiento);
    return p;
  }

  private aplicarPreferenciasPerfil():void{
    const enfoque=String(this.perfil?.enfoque_entrenamiento||'').trim();
    const nivel=String(this.perfil?.nivel_entrenamiento||'').trim();
    const opciones=['Cardiovascular','Masa muscular','Tonificación','CrossFit','Pérdida de peso'];
    this.enfoqueInicioSeleccionado=opciones.includes(enfoque)?enfoque:'Cardiovascular';
    this.nivelEntrenamiento=['Principiante','Intermedio','Avanzado'].includes(nivel)
      ? nivel as 'Principiante'|'Intermedio'|'Avanzado'
      : 'Principiante';
    // Caché secundaria únicamente después de recibir un perfil válido.
    try{
      localStorage.setItem('mallqui_enfoque_entrenamiento',this.enfoqueInicioSeleccionado);
      localStorage.setItem('mallqui_nivel_entrenamiento',this.nivelEntrenamiento);
    }catch{}
  }

  sincronizarDatosCliente(mostrarAviso=true):void{
    if(this.actualizandoModulo){
      // No perder los cambios recién guardados mientras una consulta sigue activa.
      this.sincronizacionPendiente=true;
      return;
    }
    this.actualizandoModulo=true;
    this.error='';

    const vistaSolicitada=this.moduloActivo;
    this.api.cargarPortalCliente(vistaSolicitada).subscribe({
      next:r=>{
        this.modulosConsultados.add(vistaSolicitada);
        this.modulosConError=Array.isArray(r?.erroresModulos) ? r.erroresModulos : [];this.erroresDetallePortal=r?.erroresDetalle||{};
        const camposPortal:Record<string,string>={Resumen:'resumen',Perfil:'perfil','Membresía':'membresia',Pagos:'pagos',Rutinas:'rutinas',Asistencias:'asistencias',Reservas:'reservas',Compras:'compras',Productos:'productos',Clases:'clases',Planes:'membresiasDisponibles','Configuración':'gymInfo'};
        const disponible=(nombre:string)=>!this.modulosConError.includes(nombre) && Object.prototype.hasOwnProperty.call(r||{},camposPortal[nombre]||'');
        if(disponible('Resumen')) this.resumen=r.resumen;
        if(disponible('Perfil') && !this.perfilEnEdicion && !this.guardandoPerfil){this.perfil=this.normalizarPerfil(r.perfil||{});this.aplicarPreferenciasPerfil();}
        if(disponible('Membresía')){this.membresiaActual=r.membresia?.actual||null;this.membresiaProxima=r.membresia?.proxima||null;this.historialMembresias=safeArray(r.membresia?.historial);}
        if(disponible('Planes')) this.membresiasDisponibles=safeArray(r.membresiasDisponibles);
        if(disponible('Configuración')) this.gymInfo=r.gymInfo||{};
        if(disponible('Pagos')) this.pagos=sortNewest(uniqueById(safeArray(r.pagos),['id_pago']),'fecha_pago');
        if(disponible('Rutinas')) this.rutinas=sortNewest(uniqueById(safeArray(r.rutinas),['id_rutina']),'fecha_inicio');
        if(disponible('Asistencias')) this.asistencias=sortNewest(uniqueById(safeArray(r.asistencias),['id_asistencia']),'fecha_hora_entrada');
        if(disponible('Reservas')) this.reservas=sortNewest(uniqueById(safeArray(r.reservas),['id_reserva']),'fecha_clase');
        if(disponible('Clases')) this.clases=activeClasses(uniqueById(safeArray(r.clases),['id_clase']));
        if(disponible('Compras')) this.compras=sortNewest(uniqueById(safeArray(r.compras),['id_venta']),'fecha_venta');
        if(disponible('Productos')) this.productosDisponibles=this.normalizarProductosPortal(r.productos);
        this.preseleccionarPlanActual();
        if(this.moduloActivo==='rutinas' && !this.rutinaVistaGuardandoId && !this.rutinaVistaFinalizando){
          this.cargarEntrenamientoCasa();
        }
        if(mostrarAviso && !this.modulosConError.length)this.ok('Información actualizada');
        else if(mostrarAviso)this.ok('Se actualizaron los módulos disponibles. Revisa los pendientes.');
        this.finalizarSincronizacionCliente();
      },
      error:e=>{
        this.error=this.errorApi(e);
        this.finalizarSincronizacionCliente();
      }
    });
  }

  private finalizarSincronizacionCliente():void{
    this.actualizandoModulo=false;
    if(this.sincronizacionPendiente){
      this.sincronizacionPendiente=false;
      this.sincronizarDatosCliente(false);
    }
  }

  irConfigCasa():void{
    setTimeout(()=>{
      document.getElementById('config-entreno-casa')?.scrollIntoView({behavior:'smooth',block:'start'});
    },0);
  }

  actualizarSeccion(modulo:'rutinas'|'clases'):void{
    if(this.actualizandoModulo)return;
    this.abrirModulo(modulo);
    this.sincronizarDatosCliente(true);
  }

  /* Mantiene el menú principal sincronizado con la acción que está viendo el usuario.
     Flujo: Inicio → Entrenar → Rutinas → Clases/Reservas → Progreso/Asistencias. */
  get navPrincipalActivo():string{
    const m=this.moduloActivo;
    if(m==='casa')return 'entrenar';
    if(m==='rutinas')return 'rutinas';
    if(m==='calendario')return 'calendario';
    if(m==='progreso' || m==='asistencias')return 'progreso';
    return 'inicio';
  }
  cargarContadorAvisos(){this.api.notificacionesCliente().subscribe({next:r=>this.avisosNoLeidos=Number(r?.no_leidas||0),error:()=>{}});}
  get nombreCorto():string{
    const valor=String(this.perfil?.nombres || this.auth.usuario?.nombres || 'Miembro').trim();
    return valor.split(/\s+/).filter(Boolean).map((p:string)=>p.charAt(0).toUpperCase()+p.slice(1).toLowerCase()).join(' ');
  }
  get tituloModuloActual():string{
    const titulos:Record<string,string>={
      pedidos:'Mis pedidos',casa:'Mis rutinas',rutinas:'Mi rutina',clases:'Clases del gimnasio',productos:'Productos del gimnasio',bienestar:'Consejos para entrenar',
      reservas:'Mis reservas',asistencias:'Mis asistencias',progreso:'Mi progreso',
      calendario:'Mi calendario',club:'Acceso al gimnasio',avisos:'Avisos',pagos:'Membresía y pagos',
      soporte:'Ayuda y soporte',perfil:'Mi perfil'
    };
    return titulos[this.moduloActivo] || 'Mi espacio';
  }
  get subtituloModuloActual():string{
    const textos:Record<string,string>={
      casa:'Planifica tu sesión dentro del gimnasio y sigue cada ejercicio paso a paso.',
      rutinas:'Consulta las rutinas asignadas por tu entrenador.',
      clases:'Encuentra horarios disponibles y reserva sin complicaciones.',
      reservas:'Revisa tus próximas clases y administra tus reservas.',
      asistencias:'Consulta tus ingresos registrados en el gimnasio.',
      progreso:'Mira tu actividad, constancia e historial reciente.',
      calendario:'Ten tus próximas actividades y fechas importantes en un solo lugar.',
      club:'Consulta las rutinas publicadas por tu entrenador.',
      avisos:'Mensajes importantes del gimnasio y recordatorios.',
      pagos:'Revisa tu membresía, compras realizadas y boletas generadas.',
      soporte:'Escríbenos cuando necesites ayuda y revisa nuestras respuestas.',
      perfil:'Actualiza tus datos y protege tu cuenta.'
    };
    return textos[this.moduloActivo] || '';
  }

  get historialMembresiasAnteriores():any[]{
    const actual=Number(this.membresiaActual?.id_cliente_membresia||0);
    const proxima=Number(this.membresiaProxima?.id_cliente_membresia||0);
    return safeArray(this.historialMembresias).filter((item:any)=>{
      const id=Number(item?.id_cliente_membresia||0);
      return id>0 && id!==actual && id!==proxima;
    });
  }

  get planesRenovacion():any[]{
    // Las mismas tres opciones de la pantalla pública, tomadas de MySQL.
    // No inventar precios ni mostrar planes duplicados o inactivos.
    const validos=safeArray(this.membresiasDisponibles)
      .filter((m:any)=>String(m?.estado||'Activo').trim().toLowerCase()==='activo')
      .filter((m:any)=>Number(m?.id_membresia)>0
        && String(m?.nombre||'').trim().length>0
        && Number.isFinite(Number(m?.precio)) && Number(m?.precio)>0
        && !/dummy|prueba|test|demo|ejemplo|simulaci[oó]n/i.test(String(m?.nombre||''))
        && [1,2,3].includes(Number(m?.duracion_meses)))
      .sort((a:any,b:any)=>Number(a.duracion_meses)-Number(b.duracion_meses)
        || Number(a.id_membresia)-Number(b.id_membresia));
    return [1,2,3].map(meses=>{
      const delMes=validos.filter((m:any)=>Number(m.duracion_meses)===meses);
      const oficial=delMes.find((m:any)=>meses===1
        ? /mensualidad/i.test(String(m.nombre))
        : /promoci[oó]n/i.test(String(m.nombre)));
      return oficial||delMes[0]||null;
    }).filter((m:any)=>Boolean(m));
  }

  nombrePlanNormalizado(plan:any):string{
    return String(plan?.nombre||'').trim().toUpperCase();
  }

  subtituloPlanGym(plan:any):string{
    const meses=Number(plan?.duracion_meses||1);
    if(meses===1)return 'MENSUALIDAD';
    if(meses===2)return 'PROMOCIÓN 2 MESES';
    if(meses===3)return 'PROMOCIÓN 3 MESES';
    return 'MEMBRESÍA MALLQUI GYM';
  }

  iconoPlanGym(plan:any):string{
    const meses=Number(plan?.duracion_meses||1);
    if(meses===1)return '1';
    if(meses===2)return '2';
    if(meses===3)return '3';
    return '▤';
  }

  beneficiosPlanGym(plan:any):string[]{
    if(Array.isArray(plan?.beneficios) && plan.beneficios.length){
      return plan.beneficios
        .map((x:any)=>String(x||'').trim())
        .filter((x:string)=>Boolean(x));
    }

    const meses=Number(plan?.duracion_meses||1);
    return [
      `Acceso al gimnasio durante ${meses} mes${meses===1?'':'es'}`,
      'Guía e instrucciones a cargo del personal del gym',
      'Orientación del entrenador y consulta de asistencias'
    ];
  }

  get resumenMensualidades():string{
    const opciones=this.planesRenovacion
      .slice(0,3)
      .map((m:any)=>{
        const meses=Number(m?.duracion_meses||1);
        return `${meses} mes${meses===1?'':'es'} S/ ${Number(m?.precio||0).toFixed(0)}`;
      });
    return opciones.length ? opciones.join(' · ') : 'Consulta las mensualidades disponibles';
  }

  seleccionarPlanRenovacion(plan:any):void{
    const id=Number(plan?.id_membresia||0);
    if(!id)return;
    this.pagoForm={...this.pagoForm,id_membresia:id};
    this.pestanaMembresia='pagos';
    this.mostrarFormularioPago=true;
    this.error='';
    // Al elegir el plan, llevar al formulario REAL de pago para que el socio
    // no tenga que buscar el siguiente paso en una pantalla muy larga.
    setTimeout(() => {
      document.getElementById('paso-pago-membresia')?.scrollIntoView({
        behavior:'smooth',block:'start'
      });
    },0);
  }

  get planPagoSeleccionado():any{
    const id=Number(this.pagoForm?.id_membresia||0);
    return this.planesRenovacion.find((m:any)=>Number(m?.id_membresia)===id)||null;
  }

  get fechaMinimaPago():string{
    return localDateIso();
  }

  get fechaInicioRenovacion():string{
    const solicitada=String(this.pagoForm?.fecha_inicio||this.fechaMinimaPago);
    if(!this.membresiaActual?.fecha_fin)return solicitada;

    const fin=parseLocalDate(this.membresiaActual.fecha_fin);
    if(!fin)return solicitada;

    const siguiente=new Date(fin);
    siguiente.setDate(siguiente.getDate()+1);

    const pedida=parseLocalDate(solicitada);
    const real=pedida && pedida>siguiente ? pedida : siguiente;
    return localDateIso(real);
  }

  get instruccionMetodoPago():string{
    const metodo=String(this.pagoForm?.metodo_pago||'Yape');
    if(metodo==='Efectivo'){
      return 'Paga en recepción. La solicitud permanecerá pendiente hasta que el personal confirme el efectivo recibido.';
    }
    if(metodo==='Yape' || metodo==='Plin'){
      return 'Registra el número real de operación. El personal verificará el abono antes de activar tu plan.';
    }
    if(metodo==='Transferencia'){
      return 'Registra el código de tu transferencia. Recepción comprobará el ingreso antes de activar tu plan.';
    }
    return 'Ingresa la referencia real de la operación. Esto NO realiza un cobro ni confirma automáticamente el pago.';
  }

  get siguientePasoModulo():string{
    if(!this.perfilCompleto)return 'perfil';
    if(!this.membresiaActual)return 'pagos';
    if(!this.tieneRutinaAsignadaGym)return this.solicitudRutinaPendiente ? 'soporte' : 'rutinas';
    if(!this.reservasActivas.length)return 'progreso';
    return 'progreso';
  }
  get siguientePasoTitulo():string{
    const m=this.siguientePasoModulo;
    if(m==='perfil')return 'Completa tus datos';
    if(m==='pagos')return 'Activa tu mensualidad';
    if(m==='rutinas')return 'Solicita tu rutina al entrenador';
    if(m==='soporte')return 'Tu solicitud está en revisión';
    if(m==='progreso')return 'Consulta tu progreso';
    return 'Revisa tu progreso';
  }
  get siguientePasoDescripcion():string{
    const m=this.siguientePasoModulo;
    if(m==='perfil')return 'Agrega teléfono y dirección para dejar tu cuenta lista.';
    if(m==='pagos')return 'Elige una mensualidad o promoción y registra tu pago para comenzar a usar el gimnasio.';
    if(m==='rutinas')return 'En Mis rutinas solicita indicaciones; el entrenador preparará y publicará los ejercicios.';
    if(m==='soporte')return 'Ya enviaste tu solicitud. Revisa la respuesta del gimnasio en Ayuda y soporte.';
    if(m==='progreso')return 'Revisa tus avances y actividad registrados.';
    return 'Mira tus sesiones, asistencias, calendario y actividad reciente.';
  }
  get siguientePasoBoton():string{
    const m=this.siguientePasoModulo;
    if(m==='perfil')return 'Completar perfil';
    if(m==='pagos')return 'Ver membresías';
    if(m==='rutinas')return 'Solicitar mi rutina';
    if(m==='soporte')return 'Revisar mi solicitud';
    if(m==='progreso')return 'Ver mi progreso';
    return 'Ver progreso';
  }
  get siguientePasoIcono():string{
    const m=this.siguientePasoModulo;
    if(m==='perfil')return '♙';
    if(m==='pagos')return '✦';
    if(m==='rutinas')return '🏋';
    if(m==='soporte')return '✉';
    if(m==='progreso')return '▣';
    return '◎';
  }
  irSiguientePaso(){this.abrirModulo(this.siguientePasoModulo);}

  irMasInformacionInicio():void{
    document.getElementById('mg-informacion-inicio')?.scrollIntoView({behavior:'smooth',block:'start'});
  }

  /** El socio ve únicamente planes publicados o finalizados, nunca borradores internos. */
  get rutinasVisiblesCliente(): any[] {
    return this.rutinas.filter((r:any) => ['activo','finalizado'].includes(
      String(r?.estado || '').trim().toLowerCase()));
  }


  /** Separación de estados reales para que el cliente no confunda un historial con un plan activo. */
  get rutinasActivasCliente():any[]{
    return this.rutinasVisiblesCliente.filter((r:any)=>
      String(r?.estado||'').trim().toLowerCase()==='activo');
  }
  get rutinasFinalizadasCliente():any[]{
    return this.rutinasVisiblesCliente.filter((r:any)=>
      String(r?.estado||'').trim().toLowerCase()==='finalizado');
  }
  get ejerciciosHistorialCliente():number{
    return this.rutinasFinalizadasCliente.reduce((total:number,r:any)=>
      total+(Array.isArray(r?.detalles)?r.detalles.length:0),0);
  }
  get diaEntrenamientoActual():string{
    return new Date().toLocaleDateString('es-PE',{weekday:'long'}).replace(/^./,c=>c.toUpperCase());
  }
  get minutosEstimadosRutina():number{
    const detalles=Array.isArray(this.rutinaActual?.detalles) ? this.rutinaActual.detalles : [];
    if(!detalles.length)return 0;
    const total=detalles.reduce((n:number,e:any)=>{
      const series=Math.min(30,Math.max(1,Number(e?.series||1)));
      const reps=Math.min(500,Math.max(1,Number(e?.repeticiones||8)));
      const descanso=Math.min(900,Math.max(0,Number(e?.descanso_segundos||0)));
      return n+series*(reps*3+descanso);
    },0);
    return Math.max(5,Math.round(total/60));
  }
  ejercicioCompletadoVista(e:any):boolean{
    return Boolean(this.rutinaVistaCompletados[Number(e?.id_detalle_rutina||0)]);
  }
  get ejerciciosCompletadosVista():number{
    return (this.rutinaActual?.detalles||[]).filter((e:any)=>this.ejercicioCompletadoVista(e)).length;
  }
  get porcentajeCompletadoVista():number{
    const total=this.ejerciciosDisponiblesCliente;
    return total ? Math.round(100*this.ejerciciosCompletadosVista/total) : 0;
  }
  /** Respeta ejercicios terminados en MySQL y deja disponibles los agregados por el entrenador. */
  sincronizarRutinaVistaConServidor(activa:any,historial:any[]):void{
    const idRutina=Number(this.rutinaActual?.id_rutina||0);
    const hoy=localDateIso();
    const esDeRutina=(s:any)=>idRutina>0 && Number(s?.id_rutina||0)===idRutina;
    const sesionActiva=activa && esDeRutina(activa) ? activa : null;
    const finalizadas=(Array.isArray(historial)?historial:[]).filter((s:any)=>
      esDeRutina(s) && ['Completada','Parcial'].includes(String(s?.estado||'')));
    const terminadaHoy=!sesionActiva ? finalizadas.find((s:any)=>
      String(s?.fecha||'').slice(0,10)===hoy) : null;
    this.rutinaVistaSesionId=sesionActiva ? Number(sesionActiva.id_sesion_casa||0) : 0;
    this.rutinaVistaCompletadosGuardados={};
    for(const sesion of finalizadas){
      for(const e of (sesion?.detalles||[])){
        const id=Number(e?.id_detalle_rutina||0);
        if(id>0 && e?.completado)this.rutinaVistaCompletadosGuardados[id]=true;
      }
    }
    this.rutinaVistaCompletados={...this.rutinaVistaCompletadosGuardados};
    for(const e of (sesionActiva?.detalles||[])){
      const id=Number(e?.id_detalle_rutina||0);
      if(id>0 && !this.rutinaVistaCompletadosGuardados[id]){
        this.rutinaVistaCompletados[id]=Boolean(e?.completado);
      }
    }
    const total=this.ejerciciosDisponiblesCliente;
    this.rutinaVistaCerradaHoy=Boolean(terminadaHoy && total>0 && this.ejerciciosCompletadosVista===total);
    this.rutinaVistaInicioMs=sesionActiva?.fecha ? (Date.parse(sesionActiva.fecha)||Date.now()):Date.now();
    this.rutinaVistaError='';
  }
  actualizarRutinaVista():void{
    this.sincronizarDatosCliente(false);
    this.cargarEntrenamientoCasa();
  }
  alternarEjercicioVista(e:any):void{
    const idEjercicio=Number(e?.id_detalle_rutina||0);
    const idRutina=Number(this.rutinaActual?.id_rutina||0);
    if(!idEjercicio||!idRutina||this.rutinaVistaCompletadosGuardados[idEjercicio]||this.rutinaVistaGuardandoId||this.rutinaVistaFinalizando||this.rutinaVistaCerradaHoy)return;
    if(!this.membresiaActual){this.rutinaVistaError='Se requiere una membresía activa para registrar ejercicios.';return;}
    const nuevoEstado=!this.ejercicioCompletadoVista(e);
    this.rutinaVistaGuardandoId=idEjercicio;
    this.rutinaVistaError='';
    const guardar=(idSesion:number)=>{
      this.api.actualizarSesionCasaCliente(idSesion,{
        id_detalle_rutina:idEjercicio,
        completado:nuevoEstado,
        series_realizadas:nuevoEstado?Math.max(0,Number(e?.series||0)):0,
        repeticiones_realizadas:nuevoEstado?Math.max(0,Number(e?.repeticiones||0)):0
      }).subscribe({
        next:r=>{
          this.rutinaVistaSesionId=idSesion;
          this.rutinaVistaCompletados={
            ...this.rutinaVistaCompletados,
            [idEjercicio]:nuevoEstado
          };
          this.rutinaVistaGuardandoId=0;
          this.rutinaVistaError='';
          if(r?.sesion?.fecha && !this.rutinaVistaInicioMs)this.rutinaVistaInicioMs=Date.parse(r.sesion.fecha)||Date.now();
        },
        error:err=>{
          this.rutinaVistaGuardandoId=0;
          this.rutinaVistaError='No se pudo guardar el ejercicio: '+this.errorApi(err);
        }
      });
    };
    if(this.rutinaVistaSesionId){guardar(this.rutinaVistaSesionId);return;}
    this.api.iniciarSesionCasaCliente(idRutina).subscribe({
      next:r=>{
        const sesion=r?.sesion||null;
        const id=Number(sesion?.id_sesion_casa||0);
        if(!id){this.rutinaVistaGuardandoId=0;this.rutinaVistaError='El sistema no confirmó la sesión de entrenamiento.';return;}
        this.rutinaVistaSesionId=id;
        this.rutinaVistaInicioMs=sesion?.fecha?(Date.parse(sesion.fecha)||Date.now()):Date.now();
        this.rutinaVistaCompletados={...this.rutinaVistaCompletadosGuardados};
        for(const item of (sesion?.detalles||[])){
          const itemId=Number(item?.id_detalle_rutina||0);
          if(itemId>0 && !this.rutinaVistaCompletadosGuardados[itemId]){
            this.rutinaVistaCompletados[itemId]=Boolean(item?.completado);
          }
        }
        guardar(id);
      },
      error:err=>{this.rutinaVistaGuardandoId=0;this.rutinaVistaError='No se pudo iniciar el entrenamiento: '+this.errorApi(err);}
    });
  }
  finalizarRutinaVista():void{
    if(this.rutinaVistaFinalizando||this.rutinaVistaGuardandoId||!this.rutinaVistaSesionId||this.ejerciciosCompletadosVista===0)return;
    const rutina=this.rutinaActual;
    if(!rutina?.id_rutina)return;
    const ejercicios=(rutina.detalles||[]).map((e:any)=>{
      const hecho=this.ejercicioCompletadoVista(e);
      return {
        id_detalle_rutina:Number(e.id_detalle_rutina),
        series_realizadas:hecho?Math.max(0,Number(e?.series||0)):0,
        repeticiones_realizadas:hecho?Math.max(0,Number(e?.repeticiones||0)):0,
        peso_utilizado:null,
        completado:hecho
      };
    });
    this.rutinaVistaFinalizando=true;this.rutinaVistaError='';
    const segundos=Math.min(14400,Math.max(1,Math.floor((Date.now()-(this.rutinaVistaInicioMs||Date.now()))/1000)));
    this.api.registrarSesionCasaCliente({
      id_sesion_casa:this.rutinaVistaSesionId,
      id_rutina:Number(rutina.id_rutina),
      duracion_segundos:segundos,
      ejercicios
    }).subscribe({
      next:r=>{
        this.rutinaVistaFinalizando=false;
        this.rutinaVistaSesionId=0;
        this.rutinaVistaCerradaHoy=true;
        if(this.sesionCasaActiva)this.limpiarSesionCasaLocal();
        this.sesionCasaTerminada=true;
        this.ok(r?.mensaje||'Entrenamiento guardado correctamente.');
        this.cargarEntrenamientoCasa();
      },
      error:err=>{this.rutinaVistaFinalizando=false;this.rutinaVistaError='No se pudo finalizar el entrenamiento: '+this.errorApi(err);}
    });
  }

  get ejerciciosDisponiblesCliente():number{
    return Array.isArray(this.rutinaActual?.detalles)?this.rutinaActual.detalles.length:0;
  }
  get estadoPlanCliente():'error'|'listo'|'pendiente'|'publicado'|'historial'|'nuevo'{
    if(this.modulosConError.includes('Rutinas'))return 'error';
    if(this.tieneRutinaAsignadaGym)return 'listo';
    if(this.solicitudRutinaPendiente)return 'pendiente';
    if(this.rutinasActivasCliente.length)return 'publicado';
    if(this.rutinasFinalizadasCliente.length)return 'historial';
    return 'nuevo';
  }
  get tituloEstadoPlanCliente():string{
    switch(this.estadoPlanCliente){
      case 'error':return 'No se pudo consultar tu plan';
      case 'listo':return 'Tienes una rutina lista para entrenar';
      case 'pendiente':return 'Tu nueva rutina está en preparación';
      case 'publicado':return 'Tu plan está registrado';
      case 'historial':return 'Tu rutina anterior ya finalizó';
      default:return 'Aún no tienes una rutina activa';
    }
  }
  get detalleEstadoPlanCliente():string{
    switch(this.estadoPlanCliente){
      case 'error':return 'No podemos confirmar los datos de MySQL en este momento. Vuelve a consultar antes de solicitar otro plan.';
      case 'listo':return 'Tu entrenador publicó los ejercicios. Puedes ver cada serie, repetición y descanso o iniciar tu entrenamiento.';
      case 'pendiente':return 'Tu solicitud ya fue enviada. El gimnasio debe preparar y publicar los ejercicios. No necesitas enviarla otra vez.';
      case 'publicado':return 'Tu entrenador registró un plan, pero todavía no hay ejercicios disponibles para iniciar una sesión. Consulta con el gimnasio.';
      case 'historial':return 'Tu último plan terminó y puedes revisarlo abajo. Para volver a entrenar, solicita una nueva rutina.';
      default:return 'Solicita un plan personalizado. Cuando tu entrenador lo publique, aquí verás tus ejercicios.';
    }
  }
  /** Solo devuelve planes activos dentro de sus fechas; nunca revive un plan finalizado del resumen. */
  get rutinaActual():any{
    const preferida=this.resumen?.rutina_actual;
    const candidatas=preferida?[preferida,...this.rutinas]:this.rutinas;
    return activeRoutine(candidatas);
  }
  get nombreEntrenador():string{return this.nombrePersona(this.rutinaActual?.entrenador) || 'Personal de Mallqui Gym';}
  /** Reservas futuras y vigentes; el historial conserva estados finales y fechas pasadas. */
  get reservasProximasPortal(): any[] {
    const hoy = localDateIso();
    return this.reservas.filter((r:any) =>
      reservationActive(r) && String(r?.fecha_clase || '').slice(0,10) >= hoy)
      .sort((a:any,b:any) => String(a?.fecha_clase||'').localeCompare(String(b?.fecha_clase||'')));
  }
  get reservasHistorialPortal(): any[] {
    const hoy = localDateIso();
    return this.reservas.filter((r:any) =>
      !reservationActive(r) || String(r?.fecha_clase || '').slice(0,10) < hoy)
      .sort((a:any,b:any) => String(b?.fecha_clase||'').localeCompare(String(a?.fecha_clase||'')));
  }
  get reservasVisiblesPortal(): any[] {
    if (this.filtroReservasPortal === 'proximas') return this.reservasProximasPortal;
    if (this.filtroReservasPortal === 'historial') return this.reservasHistorialPortal;
    return [...this.reservasProximasPortal, ...this.reservasHistorialPortal];
  }
  get reservasActivas():any[]{return this.reservas.filter(reservationActive);}
  get reservasAsistidas():number{return this.reservas.filter(reservationAttended).length;}
  get reservasCanceladas():number{return this.reservas.filter(reservationCancelled).length;}
  get asistenciasMesActual():number{return attendanceThisMonth(this.asistencias).length;}
  /** Clases del servidor filtradas y ordenadas por próxima fecha; no crea horarios. */
  get diasDisponiblesClasesPortal():string[]{
    return Array.from(new Set(this.clases.map((clase:any)=>String(clase?.dia_semana||'').trim())
      .filter((dia:string)=>dia.length>0)))
      .sort((a,b)=>['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].indexOf(a)-
        ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].indexOf(b));
  }

  // Consultar horarios publicados en MySQL antes de habilitar una opción.
  // No se crean clases ni se ignoran filtros elegidos por el usuario.
  private coincideHorarioClasePortal(
    c:any, horario:'todos'|'manana'|'tarde'|'noche', dia:string
  ):boolean{
    if(dia!=='todos' &&
      this.normalizarTextoGym(c?.dia_semana)!==this.normalizarTextoGym(dia))return false;
    if(horario==='todos')return true;
    const hora=Number(String(c?.hora_inicio||'').slice(0,2));
    if(!Number.isInteger(hora)||hora<0||hora>23)return false;
    if(horario==='manana')return hora<12;
    if(horario==='tarde')return hora>=12&&hora<18;
    return hora>=18;
  }
  hayClasesEnHorarioPortal(horario:'manana'|'tarde'|'noche'):boolean{
    return this.clases.some((c:any)=>
      (!this.soloClasesAfinObjetivo||this.claseAfinObjetivo(c)) &&
      this.coincideHorarioClasePortal(c,horario,this.diaClasesPortal));
  }
  hayClasesEnDiaPortal(dia:string):boolean{
    return this.clases.some((c:any)=>
      (!this.soloClasesAfinObjetivo||this.claseAfinObjetivo(c)) &&
      this.coincideHorarioClasePortal(c,this.horarioClasesPortal,dia));
  }
  hayClasesAfinConFiltrosPortal():boolean{
    return this.clases.some((c:any)=>
      this.claseAfinObjetivo(c) &&
      this.coincideHorarioClasePortal(c,this.horarioClasesPortal,this.diaClasesPortal));
  }
  get clasesFiltradasPortal():any[]{
    const q=this.normalizarTextoGym(this.busquedaClasesPortal);
    return this.clases.filter((c:any)=>{
      if(this.soloClasesAfinObjetivo && !this.claseAfinObjetivo(c))return false;
      if(!this.coincideHorarioClasePortal(c,this.horarioClasesPortal,this.diaClasesPortal))return false;
      if(!q)return true;
      return [
        c?.nombre,c?.descripcion,c?.dia_semana,c?.sala,
        this.nombrePersona(c?.entrenador)
      ].some(value=>this.normalizarTextoGym(value).includes(q));
    }).sort((a:any,b:any)=>{
      if(this.ordenClasesPortal==='nombre'){
        return String(a?.nombre||'').localeCompare(String(b?.nombre||''),'es');
      }
      const fechaA=this.proximaFechaClaseISO(a),fechaB=this.proximaFechaClaseISO(b);
      const diff=fechaA.localeCompare(fechaB);
      return diff || String(a?.hora_inicio||'').localeCompare(String(b?.hora_inicio||''));
    });
  }
  get clasesParaMiPortal():number{
    return this.clases.filter((c:any)=>this.claseAfinObjetivo(c)).length;
  }
  limpiarFiltrosClasesPortal():void{
    this.busquedaClasesPortal='';
    this.soloClasesAfinObjetivo=false;
    this.horarioClasesPortal='todos';
    this.diaClasesPortal='todos';
    this.ordenClasesPortal='fecha';
  }
  mostrarTodasLasClasesPortal():void{
    this.limpiarFiltrosClasesPortal();
    if(this.filtrosClasesEl?.nativeElement) this.filtrosClasesEl.nativeElement.open=false;
  }

  get categoriasProductoInicio():string[]{
    // Categorías obtenidas del catálogo real, sin añadir categorías ficticias.
    return Array.from(new Set(this.productosDisponibles.map((p:any)=>this.nombreCategoriaProductoInicio(p))))
      .sort((a,b)=>a.localeCompare(b,'es'));
  }
  get productosInicioVisibles(): any[] {
    const q=this.normalizarTextoGym(this.busquedaProducto);
    const categoria=this.categoriaProductoSeleccionada;
    return this.productosDisponibles.filter((p:any)=>
      (categoria==='Todas' || this.nombreCategoriaProductoInicio(p)===categoria) &&
      (!this.soloProductosConStock || (Number(p.stock)>0 && Number(p.precio_venta)>0)) &&
      (!q || this.normalizarTextoGym(p?.nombre_producto).includes(q) ||
      this.normalizarTextoGym(p?.descripcion).includes(q) ||
      this.normalizarTextoGym(this.nombreCategoriaProductoInicio(p)).includes(q) ||
      this.normalizarTextoGym(this.paraQueSirveProducto(p)).includes(q)))
      .sort((a:any,b:any)=>{
        if(this.ordenarProductosCliente==='precio-asc')return Number(a.precio_venta)-Number(b.precio_venta);
        if(this.ordenarProductosCliente==='precio-desc')return Number(b.precio_venta)-Number(a.precio_venta);
        if(this.ordenarProductosCliente==='nombre')return String(a.nombre_producto||'').localeCompare(String(b.nombre_producto||''),'es');
        const disponible=(p:any)=>Number(p.stock)>0 && Number(p.precio_venta)>0 ? 1 : 0;
        return disponible(b)-disponible(a);
      });
  }
  limpiarFiltrosProductosCliente():void {
    this.busquedaProducto='';
    this.categoriaProductoSeleccionada='Todas';
    this.soloProductosConStock=false;
    this.ordenarProductosCliente='disponibilidad';
  }

  get cantidadMaximaPedido():number {
    return Math.max(0,Math.min(10,Math.floor(Number(this.pedidoProducto?.stock||0))));
  }
  compraDirectaProcesandoId=0;
  errorPagoEnLinea='';
  errorPagoProductoId=0;
  enlacePagoSeguroProducto='';
  enlacePagoSeguroProductoId=0;
  enlacePagoSeguroCantidad=0;
  enlacePagoSeguroCarrito='';
  cantidadCompraDirecta=1;

  NumberProductoId(p:any):number { return Number(p?.id_producto||0); }

  /** Un solo paso: comprobar disponibilidad y abrir el checkout oficial. */
  pagarProductoDirecto(producto:any,cantidad:number=1):void{
    const id=Number(producto?.id_producto||0);
    const maximo=Math.min(10,Math.floor(Number(producto?.stock||0)));
    if(this.compraDirectaProcesandoId || this.pedidoProcesando)return;
    this.errorPagoProductoId=id;
    if(!Number.isInteger(id)||id<=0||!Number.isInteger(cantidad)||cantidad<1||cantidad>maximo||
       !Number.isFinite(Number(producto?.precio_venta))||Number(producto?.precio_venta)<=0){
      this.errorPagoEnLinea='El producto o la cantidad seleccionada no está disponible.';
      this.pedidoError=this.errorPagoEnLinea;
      return;
    }
    // Reutilizar el checkout generado para el mismo producto/cantidad,
    // evitando crear pedidos duplicados cuando el navegador no redirige.
    if(this.enlacePagoSeguroProducto &&
       this.enlacePagoSeguroProductoId===id &&
       this.enlacePagoSeguroCantidad===cantidad){
      try{window.location.assign(this.enlacePagoSeguroProducto);}catch{}
      return;
    }
    this.enlacePagoSeguroProducto='';
    this.enlacePagoSeguroProductoId=0;
    this.enlacePagoSeguroCantidad=0;
    this.errorPagoEnLinea='';
    this.pedidoError='';
    this.cantidadCompraDirecta=cantidad;
    this.compraDirectaProcesandoId=id;
    this.pedidoProcesando=true;
    const falla=(mensaje:string)=>{
      this.compraDirectaProcesandoId=0;
      this.pedidoProcesando=false;
      this.errorPagoEnLinea=mensaje;
      this.pedidoError=mensaje;
    };
    // Evitar pedidos pendientes si todavía no existen credenciales reales.
    this.api.disponibilidadPagoOnlineProducto().subscribe({
      next:(estado)=>{
        if(!estado?.habilitado){
          falla('Pago en línea aún no disponible: falta completar la conexión de Mercado Pago del gimnasio. No se realizó ningún cobro.');
          return;
        }
        this.api.solicitarProductoCliente(id,cantidad,'MercadoPago').subscribe({
          next:(pedido:any)=>{
            const idPedido=Number(pedido?.id_pedido||0);
            if(!Number.isInteger(idPedido)||idPedido<=0){
              falla('No se registró el pedido correctamente. No se realizó ningún cobro.');
              return;
            }
            this.iniciarPagoOnlineProducto(idPedido,false);
          },
          error:(e:any)=>falla(this.errorApi(e))
        });
      },
      error:()=>falla('No pudimos conectar con el pago seguro. Comprueba la conexión y vuelve a intentarlo; no se realizó ningún cobro.')
    });
  }

  abrirPedidoProducto(p:any):void {
    if(this.pedidoProcesando)return;
    if(!Number(p?.id_producto)||Number(p?.stock)<=0||Number(p?.precio_venta)<=0){
      this.error='Este producto no está disponible. Actualiza el catálogo.';return;
    }
    this.pedidoProducto={...p};
    this.pedidoCantidad=1;
    this.pasoCompraProducto='detalle';
    this.metodoPagoProducto='Efectivo';
    this.referenciaPagoProducto='';
    this.pedidoConfirmado=null;
    this.pedidoError='';
  }
  cerrarPedidoProducto():void {
    if(this.pedidoProcesando)return;
    this.pedidoProducto=null;
    this.pedidoConfirmado=null;
    this.pedidoError='';
    this.pedidoCantidad=1;
    this.pasoCompraProducto='detalle';
    this.metodoPagoProducto='Efectivo';
    this.referenciaPagoProducto='';
  }
  get carritoCantidadTotal():number{
    return this.carritoProductos.reduce((sum,item)=>sum+item.cantidad,0);
  }
  get carritoTotalReferencial():number{
    return Math.round(this.carritoProductos.reduce((sum,item)=>sum+item.precio_venta*item.cantidad,0)*100)/100;
  }
  agregarAlCarrito():void{
    const p=this.pedidoProducto;
    if(!p || this.pedidoProcesando)return;
    this.enlacePagoSeguroCarrito='';
    const cantidad=Number(this.pedidoCantidad);
    const id=Number(p.id_producto);
    if(!Number.isInteger(cantidad)||cantidad<1||cantidad>10||cantidad>Number(p.stock)){
      this.pedidoError='Selecciona una cantidad válida, dentro del stock disponible.';return;
    }
    const existente=this.carritoProductos.find(x=>x.id_producto===id);
    const total=(existente?.cantidad||0)+cantidad;
    if(total>10 || total>Number(p.stock)){
      this.pedidoError='Ya tienes unidades de este artículo en el carrito. Máximo disponible: '+Math.min(10,Number(p.stock))+'.';
      return;
    }
    if(existente){
      existente.cantidad=total;
      existente.precio_venta=Number(p.precio_venta);
      existente.stock=Number(p.stock);
    }else{
      this.carritoProductos.push({
        id_producto:id,nombre_producto:String(p.nombre_producto),precio_venta:Number(p.precio_venta),
        stock:Number(p.stock),foto:p.foto||null,cantidad
      });
    }
    this.cerrarPedidoProducto();
    this.ok('Producto añadido. Revisa el carrito antes de enviarlo a recepción.');
  }
  quitarDelCarrito(id:number):void{
    if(this.carritoProcesando)return;
    this.enlacePagoSeguroCarrito='';
    this.carritoProductos=this.carritoProductos.filter(x=>x.id_producto!==id);
  }
  ajustarCantidadCarrito(item:any,delta:number):void{
    if(this.carritoProcesando)return;
    this.enlacePagoSeguroCarrito='';
    const nueva=Number(item?.cantidad)+delta;
    if(nueva>=1 && nueva<=10 && nueva<=Number(item?.stock))item.cantidad=nueva;
  }
  abrirCarritoProductos():void{
    this.carritoAbierto=true;
    this.carritoError='';
    this.carritoConfirmado=null;
    this.pasoCarritoProducto='resumen';
    this.metodoPagoCarrito='Efectivo';
    this.referenciaPagoCarrito='';
    setTimeout(()=>{
      if(this.carritoAbierto)document.querySelector<HTMLElement>('.mg-cart-dialog')?.focus();
    },0);
  }
  cerrarCarritoProductos():void{
    if(this.carritoProcesando)return;
    this.carritoAbierto=false;
    this.carritoError='';
    this.carritoConfirmado=null;
    this.pasoCarritoProducto='resumen';
    this.metodoPagoCarrito='Efectivo';
    this.referenciaPagoCarrito='';
  }
  avanzarPagoProducto():void {
    if(!this.pedidoProducto||this.pedidoProcesando)return;
    this.pagarProductoDirecto(this.pedidoProducto,Number(this.pedidoCantidad));
  }

  volverDetalleProducto():void {
    if(this.pedidoProcesando)return;
    this.pedidoError='';
    this.pasoCompraProducto='detalle';
  }

  avanzarPagoCarrito():void {
    if(this.carritoProcesando || !this.carritoProductos.length)return;
    if(this.enlacePagoSeguroCarrito){
      try{window.location.assign(this.enlacePagoSeguroCarrito);}catch{}
      return;
    }
    this.carritoError='';
    this.carritoProcesando=true;
    this.api.disponibilidadPagoOnlineProducto().subscribe({
      next:(estado)=>{
        this.carritoProcesando=false;
        if(!estado?.habilitado){
          this.carritoError=String(estado?.mensaje||'El pago en línea todavía no está disponible.');
          return;
        }
        this.metodoPagoCarrito='MercadoPago';
        this.enviarCarritoProductos();
      },
      error:(e:any)=>{
        this.carritoProcesando=false;
        this.carritoError=String(e?.error?.mensaje||
          'No se pudo abrir el checkout seguro. No se realizó ningún cobro.');
      }
    });
  }

  volverResumenCarrito():void {
    if(this.carritoProcesando)return;
    this.carritoError='';
    this.pasoCarritoProducto='resumen';
  }

  iniciarPagoOnlineProducto(idPedido:number,esCarrito:boolean):void{
    this.api.iniciarCheckoutMercadoPagoProducto(idPedido).subscribe({
      next:r=>{
        const url=String(r?.url_pago||'');
        let destino:URL|null=null;
        try{destino=new URL(url);}catch{}
        const host=destino?.hostname.toLowerCase()||'';
        if(destino?.protocol==='https:' &&
          (host==='mercadopago.com' || host==='mercadopago.com.pe' ||
           host.endsWith('.mercadopago.com') || host.endsWith('.mercadopago.com.pe'))){
          // La API ya entregó un checkout válido. No dejar el botón bloqueado:
          // si el navegador no redirige, mantener un enlace HTML accesible.
          this.compraDirectaProcesandoId=0;
          this.pedidoProcesando=false;
          this.carritoProcesando=false;
          if(esCarrito){
            this.enlacePagoSeguroCarrito=destino.href;
          }else{
            this.enlacePagoSeguroProducto=destino.href;
            this.enlacePagoSeguroProductoId=this.errorPagoProductoId ||
              Number(this.pedidoProducto?.id_producto||0);
            this.enlacePagoSeguroCantidad=this.cantidadCompraDirecta;
            this.errorPagoEnLinea='';
            this.pedidoError='';
          }
          try{
            window.location.assign(destino.href);
          }catch{
            // El enlace oficial queda visible junto al producto o carrito.
          }
          return;
        }
        this.falloPagoOnlineProducto(idPedido,esCarrito,'El proveedor no entregó un enlace seguro.');
      },
      error:e=>this.falloPagoOnlineProducto(idPedido,esCarrito,
        String(e?.error?.mensaje||'El gimnasio aún no ha activado el pago en línea.'))
    });
  }

  falloPagoOnlineProducto(idPedido:number,esCarrito:boolean,mensaje:string):void{
    this.compraDirectaProcesandoId=0;
    this.pedidoProcesando=false;
    const aviso='No se abrió Mercado Pago. '+mensaje+' El pedido #'+idPedido+' queda pendiente y no se realizó ningún cobro.';
    if(esCarrito){
      this.carritoProcesando=false;
      this.carritoError=aviso;
    }else{
      this.errorPagoEnLinea=aviso;
      this.pedidoError=aviso;
    }
    // Conservar el producto y la posición de desplazamiento: la persona puede
    // ver el fallo y reintentar sin perder lo que había seleccionado.
  }

  enviarCarritoProductos():void{
    if(this.carritoProcesando || !this.carritoProductos.length)return;
    const items=this.carritoProductos.map(x=>({id_producto:x.id_producto,cantidad:x.cantidad}));
    this.carritoProcesando=true;
    this.carritoError='';
    this.api.solicitarCarritoCliente(items,this.metodoPagoCarrito,this.referenciaPagoCarrito.trim() || undefined).subscribe({
      next:pedido=>{
        const id=Number(pedido?.id_pedido||0);
        if(this.metodoPagoCarrito==='MercadoPago' && id){
          this.iniciarPagoOnlineProducto(id,true); return;
        }
        this.carritoProcesando=false;
        this.carritoProductos=[];
        this.cerrarCarritoProductos();
        this.abrirModulo('pagos');
        this.ok('Pedido guardado en Mis pagos. Recepción confirmará el cobro y la entrega.');
      },
      error:e=>{
        this.carritoProcesando=false;
        this.carritoError=this.errorApi(e);
      }
    });
  }

  enviarPedidoProducto():void {
    if(this.pedidoProcesando||!this.pedidoProducto||this.pasoCompraProducto!=='pago')return;
    const cantidad=Number(this.pedidoCantidad);
    if(!Number.isInteger(cantidad)||cantidad<1||cantidad>this.cantidadMaximaPedido){
      this.pedidoError='Elige entre 1 y '+this.cantidadMaximaPedido+' unidades disponibles.';return;
    }
    this.pedidoProcesando=true;
    this.pedidoError='';
    this.api.solicitarProductoCliente(Number(this.pedidoProducto.id_producto),cantidad,this.metodoPagoProducto,this.referenciaPagoProducto.trim() || undefined).subscribe({
      next:(pedido:any)=>{
        const id=Number(pedido?.id_pedido||0);
        if(this.metodoPagoProducto==='MercadoPago' && id){
          this.iniciarPagoOnlineProducto(id,false); return;
        }
        this.pedidoProcesando=false;
        this.cerrarPedidoProducto();
        this.abrirModulo('pagos');
        this.ok('Pedido guardado en Mis pagos. Recepción confirmará el cobro y la entrega.');
      },
      error:(e:any)=>{
        this.pedidoProcesando=false;
        this.pedidoError=this.errorApi(e);
      }
    });
  }

  // Las referencias añadidas son productos de marcas reales, pero no se
  // consideran disponibles en Mallqui Gym hasta confirmar precio y stock.
  esProductoReferenciaReal(p:any):boolean {
    return /^MG-RV-[0-9]{2}$/.test(String(p?.codigo_producto || p?.codigo || '').trim());
  }

  esProductoPorConfirmar(p:any):boolean {
    return this.esProductoReferenciaReal(p)
      && !(Number(p?.precio_venta)>0 && Number(p?.stock)>0);
  }

  nombreCategoriaProductoInicio(p:any): string {
    return String(p?.categoria?.nombre_categoria || 'Producto').toUpperCase();
  }

  inicialProductoInicio(p:any): string {
    return String(p?.nombre_producto || 'P').trim().charAt(0).toUpperCase() || 'P';
  }

  private normalizarProductosPortal(items:any):any[]{
    return uniqueById(safeArray(items),['id_producto'])
      // Un producto agotado sigue mostrando su foto y ficha: solo se desactiva su disponibilidad.
      .filter((p:any)=>!p?.estado || String(p.estado).trim().toLowerCase()==='activo')
      // Los registros de prueba no representan un artículo comercial identificado.
      // No publicarlos con una foto o precio como si fueran productos reales.
      .filter((p:any)=>!/^producto\s+prueba(?:\s+\d+)?$/i.test(String(p?.nombre_producto||p?.nombre||'').trim()))
      .map((p:any)=>({...p,foto:this.fotoProductoSegura(p?.foto)}));
  }

  private fotoProductoSegura(foto:any):string|null{
    const src=String(foto??'').trim();
    if(!src)return null;
    if(/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(src))return src;
    // Las rutas públicas relativas procedentes del backend también son válidas.
    if(/^(?:assets|storage|uploads)\/[a-zA-Z0-9_./%+-]+\.(?:png|jpe?g|webp|svg)(?:\?[^#]*)?$/i.test(src))
      return '/'+src;
    if(/^https?:\/\//i.test(src) || src.startsWith('/'))return src;
    return null;
  }

  // Los diez productos identificados por sus fotos originales (34 fotografías en
  // la galería original) tienen una imagen de estudio ilustrativa en el catálogo.
  // Los otros productos conservan su foto real; jamás se modifican los datos MySQL.
  indiceImagenProductoIA(p:any):number{
    // Reconocer nombres de la galería original aunque la API use el esquema
    // original (nombre/codigo), el moderno o varíen acentos y espacios.
    const nombre=String(p?.nombre_producto || p?.nombre || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .trim().toLocaleLowerCase('es').replace(/\s+/g,' ');
    const indicePorNombre:Record<string,number>={
      'level pro creatine monohydrate 250 g':0,
      'shaker un 20 anos - blanco':1,
      'universe nutrition bcaa 6000 - fruit punch':2,
      'hd blueberry 135 ml - bebida energetica':3,
      'universe nutrition bigm vainilla 2 kg':4,
      'universe nutrition collagen pro - fruit punch':5,
      'universe nutrition noxrage - fruit punch':6,
      'an pro mass xl - sobre 60 g':7,
      'correas para pesas an usa - azul':8,
      'universe nutrition noxrage - citrus punch':9
    };
    if(Object.prototype.hasOwnProperty.call(indicePorNombre,nombre)){
      return indicePorNombre[nombre];
    }
    if(nombre)return -1;
    const codigo=String(p?.codigo_producto || p?.codigo || '')
      .trim().toUpperCase();
    const indicePorCodigo:Record<string,number>={
      'PROD-001':0,'PROD-002':1,'PROD-003':2,'PROD-004':3,
      'PROD-005':4,'PROD-006':5,'PROD-007':6,'PROD-008':7,
      'PROD-009':8,'PROD-0010':9,'PROD-010':9
    };
    return indicePorCodigo[codigo]??-1;
  }


  // Presentación de las fotografías auténticas sobre un fondo de estudio.
  // Se suprime únicamente el fondo de la foto. Nunca se genera ni reemplaza
  // el envase original, y los blancos de sus etiquetas se mantienen intactos.
  private readonly fotosMarcaSinFondo = new Map<string,string>();

  prepararFondoFotoMarca(event:Event,p:any):void {
    // Conservar las fotos de estudio existentes; aplicar el mismo acabado a
    // todas las fotografías reales del catálogo y las nuevas del inventario.
    if(this.imagenProductoIA(p))return;
    const img=event.target as HTMLImageElement|null;
    if(!img || !img.naturalWidth || !img.naturalHeight)return;
    const origen=img.currentSrc || img.src;
    if(origen.startsWith('data:image/'))return;
    const guardada=this.fotosMarcaSinFondo.get(origen);
    if(guardada){
      img.dataset['mallquiEstudioListo']='1';
      img.src=guardada;
      return;
    }
    try{
      const escala=Math.min(1,760/Math.max(img.naturalWidth,img.naturalHeight));
      const ancho=Math.max(1,Math.round(img.naturalWidth*escala));
      const alto=Math.max(1,Math.round(img.naturalHeight*escala));
      if(ancho<50 || alto<50)return;
      const canvas=document.createElement('canvas');
      canvas.width=ancho;canvas.height=alto;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx)return;
      ctx.drawImage(img,0,0,ancho,alto);
      const pixeles=ctx.getImageData(0,0,ancho,alto);
      const d=pixeles.data,total=ancho*alto;
      const esquina=(x:number,y:number):boolean=>{
        const i=(y*ancho+x)*4;
        return d[i+3]===255 && Math.min(d[i],d[i+1],d[i+2])>212;
      };
      const margenX=Math.max(2,Math.round(ancho*.025));
      const margenY=Math.max(2,Math.round(alto*.025));
      const esquinas=[
        esquina(margenX,margenY),esquina(ancho-margenX-1,margenY),
        esquina(margenX,alto-margenY-1),esquina(ancho-margenX-1,alto-margenY-1)
      ].filter(Boolean).length;
      // No intervenir las fotografías que ya tienen estudio oscuro/transparencia.
      if(esquinas<3)return;

      // Fondo claro conectado con los bordes: se excluyen las letras y las
      // zonas blancas interiores de los envases, que no forman parte del fondo.
      const visitado=new Uint8Array(total);
      const cola=new Int32Array(total);
      let ini=0,fin=0;
      const fondo=(i:number):boolean=>{
        const k=i*4,r=d[k],g=d[k+1],b=d[k+2];
        return d[k+3]>0 && Math.min(r,g,b)>211
          && Math.max(r,g,b)-Math.min(r,g,b)<47 && r+g+b>653;
      };
      const encolar=(i:number):void=>{
        if(!visitado[i] && fondo(i)){
          visitado[i]=1;
          cola[fin++]=i;
        }
      };
      for(let x=0;x<ancho;x++){encolar(x);encolar(total-ancho+x);}
      for(let y=0;y<alto;y++){encolar(y*ancho);encolar(y*ancho+ancho-1);}
      while(ini<fin){
        const i=cola[ini++],x=i%ancho;
        if(x>0)encolar(i-1);
        if(x<ancho-1)encolar(i+1);
        if(i>=ancho)encolar(i-ancho);
        if(i<total-ancho)encolar(i+ancho);
      }
      if(fin<total*.025)return;

      // Algunas bolsas blancas no tienen contorno oscuro cerrado. En esos
      // casos conservamos el interior completo de su silueta, sin agujeros.
      const izquierda=new Int32Array(alto),derecha=new Int32Array(alto);
      izquierda.fill(-1);derecha.fill(-1);
      const xi=Math.floor(ancho*.08),xf=Math.ceil(ancho*.92);
      for(let y=0;y<alto;y++){
        let rr=0,gg=0,bb=0,cuenta=0;
        const bandas=[
          [Math.floor(ancho*.025),Math.floor(ancho*.09)],
          [Math.floor(ancho*.91),Math.floor(ancho*.975)]
        ];
        for(const [a,b] of bandas){
          for(let x=a;x<b;x++){
            const k=(y*ancho+x)*4;
            rr+=d[k];gg+=d[k+1];bb+=d[k+2];cuenta++;
          }
        }
        if(!cuenta)continue;
        const r=rr/cuenta,g=gg/cuenta,b=bb/cuenta;
        let puntos=0,l=ancho,rgt=-1;
        for(let x=xi;x<xf;x++){
          const k=(y*ancho+x)*4;
          const dif=Math.max(
            Math.abs(d[k]-r),Math.abs(d[k+1]-g),Math.abs(d[k+2]-b)
          );
          if(dif>14){
            puntos++;
            if(x<l)l=x;
            if(x>rgt)rgt=x;
          }
        }
        if(puntos>Math.max(7,ancho*.045) && rgt-l>ancho*.075){
          izquierda[y]=l;derecha[y]=rgt;
        }
      }
      let interiorQuitado=0,interiorTotal=0,filasValidas=0;
      for(let y=Math.floor(alto*.2);y<Math.ceil(alto*.8);y++){
        if(izquierda[y]<0)continue;
        filasValidas++;
        const l=izquierda[y],r=derecha[y];
        for(let x=l;x<=r;x++){
          interiorTotal++;
          if(visitado[y*ancho+x])interiorQuitado++;
        }
      }
      const nombreParaRecorte=String(p?.nombre_producto||'').toLowerCase();
      // Solo las bolsas claras necesitan conservar el blanco del envase.
      // En guantes y correas el espacio entre piezas debe ser transparente.
      const esAccesorioAbierto=/guantes|gloves|correas|straps|wristwrap|lifting straps|grips|cinturon|cinturón/i.test(nombreParaRecorte);
      const protegerEnvaseBlanco=!esAccesorioAbierto
        && filasValidas>alto*.25
        && interiorTotal>0 && interiorQuitado/interiorTotal>.17;

      if(protegerEnvaseBlanco){
        const lOriginal=izquierda.slice(),rOriginal=derecha.slice();
        for(let y=0;y<alto;y++){
          const li:number[]=[],rd:number[]=[];
          for(let j=Math.max(0,y-4);j<=Math.min(alto-1,y+4);j++){
            if(lOriginal[j]<0)continue;
            li.push(lOriginal[j]);rd.push(rOriginal[j]);
          }
          if(li.length<3){izquierda[y]=-1;derecha[y]=-1;continue;}
          li.sort((a,b)=>a-b);rd.sort((a,b)=>a-b);
          izquierda[y]=li[Math.floor(li.length/2)];
          derecha[y]=rd[Math.floor(rd.length/2)];
        }
        const suavidad=Math.max(2,Math.round(ancho*.006));
        for(let y=0;y<alto;y++){
          for(let x=0;x<ancho;x++){
            const k=(y*ancho+x)*4;
            if(izquierda[y]<0){d[k+3]=0;continue;}
            const distancia=Math.min(x-izquierda[y],derecha[y]-x);
            d[k+3]=distancia<=-1 ? 0
              : distancia<suavidad
                ? Math.round(255*Math.max(0,(distancia+1)/(suavidad+1)))
                : 255;
          }
        }
      }else{
        // Jarras, botes y botellas de borde definido: conservamos su
        // silueta exacta, sin rellenar los espacios entre objetos.
        for(let i=0;i<total;i++){
          if(visitado[i])d[i*4+3]=0;
        }
      }
      // Los espacios grandes blancos de guantes, agarres y correas
      // deben mostrar el fondo, sin borrar logos blancos pequeños.
      if(/guantes|gloves|correas|straps|wristwrap/i.test(nombreParaRecorte)){
        const revisado=new Uint8Array(total);
        const colaHuecos=new Int32Array(total);
        for(let i=0;i<total;i++){
          const k=i*4;
          if(revisado[i] || d[k+3]<10 || d[k]<226 || d[k+1]<226 || d[k+2]<226)continue;
          let inicio=0,finHueco=0;
          revisado[i]=1;colaHuecos[finHueco++]=i;
          let tocaBorde=false;
          while(inicio<finHueco){
            const pos=colaHuecos[inicio++],x=pos%ancho,y=Math.floor(pos/ancho);
            if(x===0 || x===ancho-1 || y===0 || y===alto-1)tocaBorde=true;
            const vecinos=[x>0?pos-1:-1,x<ancho-1?pos+1:-1,y>0?pos-ancho:-1,y<alto-1?pos+ancho:-1];
            for(const v of vecinos){
              if(v<0 || revisado[v])continue;
              const kk=v*4;
              if(d[kk+3]>10 && Math.min(d[kk],d[kk+1],d[kk+2])>225){
                revisado[v]=1;colaHuecos[finHueco++]=v;
              }
            }
          }
          if(!tocaBorde && finHueco>total*.009){
            for(let j=0;j<finHueco;j++)d[colaHuecos[j]*4+3]=0;
          }
        }
      }
      ctx.putImageData(pixeles,0,0);

      // El mismo fondo de estudio se aplica desde CSS a TODAS las
      // tarjetas mediante estudio-productos-unificado.svg. Aquí solo se
      // presenta la fotografía original recortada y su reflejo, sin pintar
      // otro fondo dentro de la imagen que rompa la uniformidad.
      let xMin=ancho,yMin=alto,xMax=-1,yMax=-1;
      for(let y=0;y<alto;y++){
        for(let x=0;x<ancho;x++){
          if(d[(y*ancho+x)*4+3]>52){
            xMin=Math.min(xMin,x);xMax=Math.max(xMax,x);
            yMin=Math.min(yMin,y);yMax=Math.max(yMax,y);
          }
        }
      }
      if(xMax<=xMin || yMax<=yMin)return;
      const fotoW=xMax-xMin+1,fotoH=yMax-yMin+1;
      const escenario=document.createElement('canvas');
      escenario.width=560;
      escenario.height=740;
      const ec=escenario.getContext('2d');
      if(!ec)return;
      const escalaProducto=Math.min(390/fotoW,445/fotoH);
      const anchoFoto=Math.max(1,Math.round(fotoW*escalaProducto));
      const altoFoto=Math.max(1,Math.round(fotoH*escalaProducto));
      const fotoX=Math.round((560-anchoFoto)/2);
      const fotoY=576-altoFoto;
      // Sombra neutra y reflejo del producto, sobre fondo transparente.
      ec.save();
      ec.translate(280,578);
      ec.scale(1,.13);
      const r=Math.max(125,anchoFoto*.52);
      const sombra=ec.createRadialGradient(0,0,5,0,0,r);
      sombra.addColorStop(0,'rgba(0,0,0,.57)');
      sombra.addColorStop(1,'rgba(0,0,0,0)');
      ec.fillStyle=sombra;
      ec.beginPath();ec.arc(0,0,r,0,Math.PI*2);ec.fill();
      ec.restore();
      ec.save();
      ec.translate(0,1152);
      ec.scale(1,-1);
      ec.globalAlpha=.18;
      ec.filter='blur(3px)';
      ec.drawImage(canvas,xMin,yMin,fotoW,fotoH,fotoX,fotoY,anchoFoto,altoFoto);
      ec.restore();
      // Desvanecer el reflejo en el suelo sin tocar el envase principal.
      ec.save();
      ec.globalCompositeOperation='destination-out';
      const difuminar=ec.createLinearGradient(0,579,0,740);
      difuminar.addColorStop(0,'rgba(0,0,0,0)');
      difuminar.addColorStop(.52,'rgba(0,0,0,.70)');
      difuminar.addColorStop(1,'rgba(0,0,0,1)');
      ec.fillStyle=difuminar;
      ec.fillRect(0,579,560,161);
      ec.restore();
      ec.save();
      ec.shadowColor='rgba(220,225,235,.10)';
      ec.shadowBlur=8;
      ec.drawImage(canvas,xMin,yMin,fotoW,fotoH,fotoX,fotoY,anchoFoto,altoFoto);
      ec.restore();
      const resultado=escenario.toDataURL('image/webp',.94);
      this.fotosMarcaSinFondo.set(origen,resultado);
      img.dataset['mallquiEstudioListo']='1';
      img.src=resultado;
    }catch{
      // Si una foto no permite edición local se mantiene el original, sin
      // filtros que la oscurezcan ni borren sus etiquetas.
    }
  }

  // Vista profesional: fotos originales de marca empaquetadas en la propia web.
  // Si un archivo local no carga, conservamos la URL auténtica de Wix como respaldo.
  fotoCompletaProducto(p:any):string{
    if(this.esProductoReferenciaReal(p)){
      const codigo=String(p?.codigo_producto || p?.codigo || '').trim();
      const numero=Number(codigo.slice(-2));
      const extensiones=['jpg','png','jpg','jpeg','jpg','jpg','jpg','jpg','jpg','jpg',
        'jpg','jpg','jpg','jpg','jpg','png','jpg','jpg','jpg','jpg','jpg','png',
        'jpg','jpg','jpg','jpg','png','png','png','jpg'];
      const extension=extensiones[numero-1];
      if(extension)return '/assets/mallqui/marcas-reales/'+codigo.toLowerCase()+'.'+extension;
    }
    return this.imagenProductoIA(p) || p?.foto || '/assets/mallqui/producto-sin-imagen.svg';
  }

  private nombreInformativoProducto(p:any):string{
    return String(p?.nombre_producto || p?.nombre || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .toLocaleLowerCase('es').replace(/\s+/g,' ').trim();
  }

  esSuplementoProducto(p:any):boolean{
    const n=this.nombreInformativoProducto(p);
    return /creatine|bcaa|bigm|collagen|noxrage|pro mass/.test(n);
  }

  paraQueSirveProducto(p:any):string{
    const n=this.nombreInformativoProducto(p);
    const explicaciones:Record<string,string>={
      'level pro creatine monohydrate 250 g':
        'Creatina monohidrato: se utiliza para complementar la dieta y apoyar el rendimiento en ejercicios breves e intensos.',
      'shaker un 20 anos - blanco':
        'Vaso mezclador reutilizable para preparar y transportar batidos de proteína, creatina u otras bebidas.',
      'universe nutrition bcaa 6000 - fruit punch':
        'Suplemento de aminoácidos de cadena ramificada (BCAA) para complementar el aporte de aminoácidos de la alimentación.',
      'hd blueberry 135 ml - bebida energetica':
        'Bebida energética sabor arándano. Revisa en su etiqueta la cafeína, los azúcares y las advertencias antes de consumirla.',
      'universe nutrition bigm vainilla 2 kg':
        'Ganador de masa con proteínas y carbohidratos, pensado para complementar la ingesta diaria de calorías.',
      'universe nutrition collagen pro - fruit punch':
        'Complemento alimenticio que aporta colágeno; consulta la etiqueta para conocer sus ingredientes y porciones.',
      'universe nutrition noxrage - fruit punch':
        'Preentreno para usar antes de la actividad física. Revisa sus ingredientes, estimulantes y dosis indicadas.',
      'an pro mass xl - sobre 60 g':
        'Suplemento en sobre para preparar una bebida nutricional y complementar la alimentación, según su etiquetado.',
      'correas para pesas an usa - azul':
        'Correas de agarre para mejorar la sujeción de barras o mancuernas al realizar ejercicios de fuerza.',
      'universe nutrition noxrage - citrus punch':
        'Preentreno sabor cítrico para antes de entrenar; verifica la composición y las precauciones del fabricante.'
    };
    if(explicaciones[n])return explicaciones[n];
    const descr=String(p?.descripcion||'').trim();
    if(descr && !/^producto disponible en recepci[oó]n/i.test(descr))return descr;
    return 'Consulta en recepción las características y el uso indicado de este producto.';
  }

  // Fotos de estudio anteriores, creadas a partir de los productos reales originales.
  imagenProductoIA(p:any):string|null{
    const indice=this.indiceImagenProductoIA(p);
    if(indice<0)return null;
    const archivos=[
      'level-pro-creatine','shaker-un-blanco','un-bcaa-6000',
      'hd-blueberry-135','un-bigm-vainilla','un-collagen-pro',
      'un-noxrage-fruit-punch','an-pro-mass-xl','an-usa-correas-azul',
      'un-noxrage-citrus-punch'
    ];
    return '/assets/mallqui/productos-ia/'+archivos[indice]+'-studio-v2.png';
  }

  private imagenProductoOriginal(p:any):string|null {
    const indice=this.indiceImagenProductoIA(p);
    if(indice<0)return null;
    const fotos=['foto-12.jpg','foto-13.jpg','foto-16.jpg','foto-14.jpg',
      'foto-15.jpg','foto-17.jpg','foto-09.jpg','foto-33.jpg',
      'foto-11.jpg','foto-29.jpg'];
    return '/assets/mallqui/fotos-reales/'+fotos[indice];
  }

  // Una foto de estudio fiel al artículo; si falla, volver a la fotografía
  // original de MySQL y después a la fotografía real del ZIP.
  imagenProductoPresentacionError(event:Event,p:any):void{
    const img=event.target as HTMLImageElement|null;
    if(!img)return;
    const paso=img.dataset['mallquiFotoRespaldo']||'0';
    const original=String(p?.foto||'').trim();
    const fotoOriginal=String(p?.foto||'').trim();
    const fotoRealIdentificada=this.imagenProductoOriginal(p);
    if(paso==='0' && fotoOriginal){
      img.dataset['mallquiFotoRespaldo']='1';
      img.src=fotoOriginal;
      return;
    }
    if(paso==='1' && fotoRealIdentificada && fotoRealIdentificada !== fotoOriginal){
      img.dataset['mallquiFotoRespaldo']='2';
      img.src=fotoRealIdentificada;
      return;
    }
    if(paso!=='3'){
      img.dataset['mallquiFotoRespaldo']='3';
      img.src='/assets/mallqui/producto-sin-imagen.svg';
      return;
    }
    img.onerror=null;
  }

  imagenProductoError(p:any):void{if(p)p.foto=null;}

  get asistenciaAbierta():any{return attendanceOpen(this.asistencias);}

  get ultimaAsistencia():any{
    return Array.isArray(this.asistencias) && this.asistencias.length ? this.asistencias[0] : null;
  }

  duracionAsistencia(a:any):string{
    if(!a?.fecha_hora_entrada)return '-';
    const inicio=parseLocalDate(a.fecha_hora_entrada);
    const fin=a?.fecha_hora_salida ? parseLocalDate(a.fecha_hora_salida) : new Date();
    if(!inicio || !fin)return '-';
    const minutos=Math.max(0,Math.floor((fin.getTime()-inicio.getTime())/60000));
    const h=Math.floor(minutos/60);
    const m=minutos%60;
    if(h<=0)return m+' min';
    return h+' h '+String(m).padStart(2,'0')+' min';
  }

  get porcentajePerfil():number { return profileCompletionPercent(this.perfil); }
  get perfilCompleto():boolean{return this.porcentajePerfil===100;}

  get planCasaConfigurado():boolean{
    return Boolean(
      this.casaCargado &&
      Array.isArray(this.planCasa?.dias) && this.planCasa.dias.length > 0 &&
      Array.isArray(this.planCasa?.zonas) && this.planCasa.zonas.length > 0
    );
  }

  get primeraActividadRegistrada():boolean{
    return Boolean(
      this.historialCasa.length ||
      this.reservas.length ||
      this.asistencias.length ||
      this.rutinas.length
    );
  }

  get onboardingPasos():any[]{
    return [
      {
        titulo:'Completar perfil',
        descripcion:'Confirma tus datos personales y de contacto.',
        icono:'♙',
        modulo:'perfil',
        done:this.perfilCompleto,
      },
      {
        titulo:'Elegir membresía',
        descripcion:'Selecciona la mensualidad o promoción con la que usarás el gimnasio.',
        icono:'✦',
        modulo:'pagos',
        done:Boolean(this.membresiaActual),
      },
      {
        titulo:'Tener una rutina asignada',
        descripcion:'Tu entrenador registra los ejercicios, series, repeticiones, carga y descansos.',
        icono:'⚡',
        modulo:'rutinas',
        done:this.tieneRutinaAsignadaGym,
      },
      {
        titulo:'Registrar tu primera actividad',
        descripcion:'Entrena dentro del gym, reserva una clase o registra una asistencia.',
        icono:'✓',
        modulo:'casa',
        done:this.primeraActividadRegistrada,
      },
    ];
  }

  get onboardingCompletados():number{
    return this.onboardingPasos.filter((p:any)=>p.done).length;
  }

  get onboardingProgreso():number{
    return Math.round((this.onboardingCompletados / Math.max(1,this.onboardingPasos.length))*100);
  }

  irPasoOnboarding(paso:any):void{
    this.abrirModulo(paso?.modulo || 'inicio');
  }
  get actividadRegistrada():boolean{
    return this.asistencias.length>0 || this.historialCasa.length>0;
  }
  get porcentajeInicio():number{
    const pasos=[
      this.perfilCompleto,
      !!this.membresiaActual,
      this.tieneRutinaAsignadaGym,
      this.reservasActivas.length>0,
      this.actividadRegistrada
    ];
    return Math.round((pasos.filter(Boolean).length/pasos.length)*100);
  }
  get progresoMensualPortal():number{
    const asistencias=Math.min(Number(this.resumen?.asistencias_mes||0),12)/12;
    const rutinas=Math.min(this.rutinas.length,4)/4;
    const reservas=Math.min(this.reservasActivas.length,4)/4;
    return Math.max(0,Math.min(100,Math.round((asistencias*.45+rutinas*.30+reservas*.25)*100)));
  }

  /* El inicio muestra únicamente información real de la cuenta del cliente.
     Si todavía no existen registros, se muestra 0 en lugar de datos de demostración. */
  get showcaseAsistencias():number{return Number(this.resumen?.asistencias_mes||0);}
  get showcaseRutinas():number{return this.rutinas.length;}
  get showcaseReservas():number{return this.reservasActivas.length;}
  get showcaseProgreso():number{return this.progresoMensualPortal;}

  fechaCortaPortal(v:any):string{
    if(!v)return 'Por confirmar';
    const d=parseLocalDate(v);
    if(!d)return String(v);
    return d.toLocaleDateString('es-PE',{day:'2-digit',month:'short',year:'numeric'});
  }

  nombreMembresiaVisible(relacion:any):string{
    if(!relacion)return 'Sin membresía activa';
    const membresia=relacion?.membresia||relacion||{};
    const nombre=String(membresia?.nombre||'').trim();
    const meses=Math.max(0,Number(membresia?.duracion_meses||0));
    const oficial=/^(Mensualidad 1 mes|Promoción 2 meses|Promocion 2 meses|Promoción 3 meses|Promocion 3 meses)$/i.test(nombre);
    if(oficial)return nombre;
    if(meses===1)return 'Mensualidad vigente · 1 mes';
    if(meses>1)return `Membresía vigente · ${meses} meses`;
    return nombre || 'Membresía vigente';
  }

  /** Ver los pagos reales, no el catálogo de planes. */
  abrirPagosDesdeInicio():void{
    this.cerrarBoletaReferencia();
    this.pestanaMembresia='pagos';
    this.mostrarFormularioPago=false;
    this.abrirModulo('pagos');
  }

  alternarPagoDirecto():void{
    this.cerrarBoletaReferencia();
    this.mostrarFormularioPago=true;
    this.pestanaMembresia='pagos';
    this.pasoCheckoutPago='formulario';
    this.pagoEnSeguimientoId=0;
    this.mensajeResultadoCheckout='';
    this.ultimaBoleta=null;
    setTimeout(()=>document.getElementById('paso-pago-membresia')?.scrollIntoView({behavior:'smooth',block:'start'}),0);
  }

  regresarHistorialPagos():void{
    this.mostrarFormularioPago=false;
    this.pestanaMembresia='pagos';
    this.mensajeResultadoCheckout='';
    this.mostrarPagosReales=this.pagos.length>0;
  }

  reiniciarCheckoutPago():void{
    this.pasoCheckoutPago='formulario';
    this.pagoEnSeguimientoId=0;
    this.ultimaBoleta=null;
    this.mensajeResultadoCheckout='';
    this.pagoForm={...this.pagoForm,numero_operacion:''};
  }

  /** Verifica primero en Laravel; jamás convierte una solicitud pendiente en pago aprobado. */
  verificarEstadoPago():void{
    if(!this.pagoEnSeguimientoId||this.consultandoEstadoCheckout)return;
    this.consultandoEstadoCheckout=true;
    this.mensajeResultadoCheckout='';
    const idConsultado=this.pagoEnSeguimientoId;
    this.api.pagosCliente().subscribe({
      next:datos=>{
        this.pagos=sortNewest(uniqueById(safeArray(datos),['id_pago']),'fecha_pago');
        const pago=this.pagos.find((p:any)=>Number(p.id_pago)===idConsultado);
        if(!pago){
          this.consultandoEstadoCheckout=false;
          this.mensajeResultadoCheckout='No se encontró el registro de este pago. Actualiza el historial.';
          return;
        }
        if(pago.estado_pago==='Rechazado'||pago.estado_pago==='Cancelado'){
          this.consultandoEstadoCheckout=false;
          this.pasoCheckoutPago='rechazado';
          return;
        }
        if(pago.estado_pago!=='Completado'){
          this.consultandoEstadoCheckout=false;
          this.pasoCheckoutPago='pendiente';
          this.mensajeResultadoCheckout='Recepción todavía no confirma este pago.';
          return;
        }
        this.api.comprobantePagoCliente(idConsultado).subscribe({
          next:res=>{
            this.consultandoEstadoCheckout=false;
            const boleta=res?.comprobante;
            if(!boleta||boleta.estado_pago!=='Completado'||Number(boleta.id_pago)!==idConsultado){
              this.mensajeResultadoCheckout='El comprobante todavía no está disponible.';
              this.pasoCheckoutPago='pendiente';
              return;
            }
            this.ultimaBoleta=boleta;
            this.pasoCheckoutPago='aprobado';
            this.mostrarPagosReales=true;
          },
          error:e=>{
            this.consultandoEstadoCheckout=false;
            this.pasoCheckoutPago='pendiente';
            this.mensajeResultadoCheckout=this.errorApi(e);
          }
        });
      },
      error:e=>{
        this.consultandoEstadoCheckout=false;
        this.mensajeResultadoCheckout=this.errorApi(e);
      }
    });
  }

  /** Muestra la misma boleta interna usada por el sistema, consultada del servidor. */
  abrirBoletaConfirmada(p:any):void{
    if(!p||p.estado_pago!=='Completado')return;
    const id=Number(p.id_pago||0);
    if(!id)return;
    this.pagoEnSeguimientoId=id;
    this.mostrarFormularioPago=true;
    this.pasoCheckoutPago='pendiente';
    this.ultimaBoleta=null;
    this.mensajeResultadoCheckout='Consultando el comprobante confirmado...';
    this.verificarEstadoPago();
    setTimeout(()=>document.getElementById('paso-pago-membresia')?.scrollIntoView({behavior:'smooth',block:'start'}),0);
  }

  /** Precio informativo del plan actual; no inventa un próximo cobro. */
  get precioMembresiaVigente():number|null{
    const plan=this.membresiaActual?.membresia;
    const raw=plan?.precio ?? plan?.precio_mensual ?? null;
    if(raw===null || raw===undefined || raw==='')return null;
    const importe=Number(raw);
    return Number.isFinite(importe) && importe>=0 ? importe : null;
  }

  get ultimoPagoCompletado():any{return latestCompletedPayment(this.pagos);}
  get diasRestantesMembresia():number{return daysUntil(this.membresiaActual?.fecha_fin);}

  accionPasoRutinaGym():void{
    if(this.tieneRutinaAsignadaGym){
      this.abrirModulo('rutinas');
      return;
    }
    this.ok('Aún no tienes una rutina asignada. Puedes solicitarla al personal desde esta misma pantalla.');
    setTimeout(()=>{
      document.getElementById('acciones-rutina-gym')?.scrollIntoView({behavior:'smooth',block:'center'});
    },0);
  }

  accionPasoEntrenarGym():void{
    if(!this.puedeEntrenarRutinaGym){
      this.ok('Primero necesitas una rutina asignada para comenzar el entrenamiento.');
      setTimeout(()=>{
        document.getElementById('acciones-rutina-gym')?.scrollIntoView({behavior:'smooth',block:'center'});
      },0);
      return;
    }
    this.iniciarEntrenamientoCasa();
  }

  readonly objetivosDisponiblesEntrenamiento=['Cardiovascular','Masa muscular','Tonificación','CrossFit','Pérdida de peso'];

  /** Desde Mis rutinas, el cliente elige el objetivo antes de enviar. */
  prepararNuevaRutinaCliente():void{
    if(this.procesandoSolicitudRutina || this.solicitudRutinaPendiente)return;
    if(!this.membresiaActual){
      this.abrirModulo('pagos');
      return;
    }
    this.abrirModulo('casa');
    setTimeout(()=>this.mostrarFormularioRutina(),0);
  }

  mostrarFormularioRutina():void{
    // El botón principal abre las preferencias; NO crea una solicitud automáticamente.
    const panel=document.getElementById('perfil-entrenamiento') as HTMLDetailsElement|null;
    if(panel){
      panel.open=true;
      panel.scrollIntoView({behavior:'smooth',block:'start'});
    }
  }

  accionEntrenamientoPrincipal():void{
    if(!this.membresiaActual){
      this.abrirModulo('pagos');
      return;
    }
    if(!this.tieneRutinaAsignadaGym){
      this.solicitarRutinaConPerfil();
      return;
    }
    this.iniciarEntrenamientoCasa();
  }

  solicitarRutinaAlPersonal():void{
    if(!this.membresiaActual){
      this.abrirModulo('pagos');
      return;
    }
    if(this.tieneRutinaAsignadaGym){
      this.abrirModulo('rutinas');
      return;
    }
    if(this.procesandoSolicitudRutina)return;

    this.procesandoSolicitudRutina=true;
    this.errorCasa='';
    const crear=()=>{
      this.api.crearSoporteCliente({
        asunto:'Solicitud de rutina',
        mensaje:'Tengo una membresía vigente y solicito que el personal de Mallqui Gym registre mi rutina de entrenamiento en el sistema.'
      }).subscribe({
        next:r=>{
          this.procesandoSolicitudRutina=false;
          this.solicitudRutinaPendiente=r?.solicitud||this.solicitudRutinaPendiente;
          this.ok(r?.mensaje||'Solicitud de rutina enviada al personal del gimnasio.');
          this.abrirModulo('rutinas');
        },
        error:e=>{
          this.procesandoSolicitudRutina=false;
          this.errorCasa=this.errorApi(e);
        }
      });
    };

    this.api.soporteCliente().subscribe({
      next:(items:any[])=>{
        const pendiente=(items||[]).find((s:any)=>
          String(s?.estado||'').toLowerCase()==='pendiente' &&
          String(s?.asunto||'').toLowerCase().includes('rutina')
        );
        if(pendiente){
          this.procesandoSolicitudRutina=false;
          this.solicitudRutinaPendiente=pendiente;
          this.ok('Ya tienes una solicitud de rutina pendiente con el gimnasio.');
          this.abrirModulo('rutinas');
          return;
        }
        crear();
      },
      error:()=>crear()
    });
  }

  irDetalleEntrenamiento():void{
    if(!this.tieneRutinaAsignadaGym){
      this.solicitarRutinaAlPersonal();
      return;
    }
    setTimeout(()=>{
      document.querySelector('.gym-assigned-routine-real')?.scrollIntoView({behavior:'smooth',block:'start'});
    },0);
  }

  nombrePersona(p:any):string{return p?[`${p.nombres||''}`,`${p.apellidos||''}`].join(' ').trim():'-';}
  fecha(v:any):string{if(!v)return '-';const d=parseLocalDate(v);return d?d.toLocaleString('es-PE'):String(v);}

  cargarEntrenamientoCasa():void{
    this.api.entrenamientoCasaCliente().subscribe({
      next:r=>{
        const rutina=r?.rutina||null;
        // Un valor null explícito significa membresía vencida o inexistente:
        // jamás conservar una membresía antigua como si siguiera vigente.
        this.membresiaActual=r?.membresia??null;
        this.resumen={
          ...(this.resumen||{}),
          rutina_actual:rutina,
          membresia_actual:this.membresiaActual
        };

        if(rutina){
          const resto=(this.rutinas||[]).filter((x:any)=>Number(x?.id_rutina)!==Number(rutina.id_rutina));
          this.rutinas=[rutina,...resto];
        }

        const planGuardado=r?.plan||null;
        this.planCasa={
          dias:Array.isArray(planGuardado?.dias) ? [...planGuardado.dias] : [],
          zonas:Array.isArray(planGuardado?.zonas) ? [...planGuardado.zonas] : [],
          objetivo:String(planGuardado?.objetivo||rutina?.objetivo||'fuerza')
        };
        this.reconstruirCatalogoCasa();
        this.historialCasa=r?.historial||[];
        this.sincronizarRutinaVistaConServidor(r?.sesion_activa,this.historialCasa);
        if(r?.sesion_activa && !this.sesionCasaActiva){
          this.restaurarSesionCasa(r.sesion_activa);
        }
        this.casaCargado=true;
        this.errorCasa='';
      },
      error:e=>{this.errorCasa=this.errorApi(e);this.casaCargado=false;}
    });
  }

  seleccionarObjetivoCasa(objetivo:string):void{
    if(this.sesionCasaActiva)return;
    const existe=this.objetivosCasaMeta.some((o:any)=>o.id===objetivo);
    if(!existe)return;
    this.planCasa={...this.planCasa,objetivo};
    this.errorCasa='';
  }

  toggleDiaCasa(dia:string):void{
    const dias=[...(this.planCasa.dias||[])];
    const i=dias.indexOf(dia);
    if(i>=0){
      if(dias.length===1){this.errorCasa='Mantén al menos un día de entrenamiento en el gimnasio.';return;}
      dias.splice(i,1);
    }else{
      if(dias.length>=4){this.errorCasa='Puedes programar hasta 4 días por semana para estas sesiones.';return;}
      dias.push(dia);
      dias.sort((a:string,b:string)=>this.diasSemanaCasa.indexOf(a)-this.diasSemanaCasa.indexOf(b));
    }
    this.planCasa={...this.planCasa,dias};
    this.errorCasa='';
  }

  toggleZonaCasa(zona:string):void{
    const zonas=[...(this.planCasa.zonas||[])];
    const i=zonas.indexOf(zona);
    if(i>=0){
      if(zonas.length===1){this.errorCasa='Selecciona al menos una zona de entrenamiento.';return;}
      zonas.splice(i,1);
    }else{
      zonas.push(zona);
    }
    this.planCasa={...this.planCasa,zonas};
    if(!zonas.includes(this.zonaCasaSeleccionada))this.zonaCasaSeleccionada=zonas[0];
    this.errorCasa='';
  }

  guardarPlanCasa():void{
    this.errorCasa='';
    this.planCasa={...this.planCasa,dias:weeklyTrainingDaysLimit(this.planCasa.dias),zonas:uniqueTrainingZones(this.planCasa.zonas)};
    this.api.guardarPlanCasaCliente({dias:this.planCasa.dias,zonas:this.planCasa.zonas,objetivo:this.planCasa.objetivo||'fuerza'}).subscribe({
      next:r=>{this.planCasa={...r.plan};this.ok(r.mensaje||'Plan semanal guardado');},
      error:e=>this.errorCasa=this.errorApi(e)
    });
  }

  seleccionarZonaCasa(zona:string):void{
    if(this.sesionCasaActiva)return;
    this.zonaCasaSeleccionada=zona;
    this.verEjercicioCasa='';
  }

  ejerciciosZonaCasa(zona:string):any[]{return this.catalogoCasa?.[zona]||[];}

  get tieneRutinaAsignadaGym():boolean{
    return Array.isArray(this.rutinaActual?.detalles) && this.rutinaActual.detalles.length>0;
  }

  normalizarTextoGym(valor:any):string{
    return String(valor||'')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g,'')
      .trim()
      .toLowerCase();
  }

  equipoRutinaGym(nombre:any,equipoRegistrado:any=''):string{
    const guardado=String(equipoRegistrado||'').trim();
    if(guardado)return guardado;
    const n=this.normalizarTextoGym(nombre);
    if(n.includes('prensa'))return 'Máquina de prensa';
    if(n.includes('extension') && n.includes('cuadr'))return 'Máquina de extensión de cuádriceps';
    if(n.includes('femoral'))return 'Máquina de curl femoral';
    if(n.includes('abdu'))return 'Máquina de abductores';
    if(n.includes('aductor'))return 'Máquina de aductores';
    if(n.includes('jalon'))return 'Polea alta';
    if(n.includes('face pull'))return 'Polea alta con cuerda';
    if(n.includes('triceps') && n.includes('polea'))return 'Polea alta';
    if(n.includes('pallof'))return 'Polea';
    if(n.includes('polea'))return 'Polea';
    if(n.includes('remo') && n.includes('mancuerna'))return 'Banco y mancuerna';
    if(n.includes('remo'))return 'Polea baja';
    if(n.includes('press') && n.includes('banca'))return 'Banco y peso libre';
    if(n.includes('press') && n.includes('pecho'))return 'Máquina de pecho';
    if(n.includes('press') && n.includes('hombro'))return 'Banco y mancuernas';
    if(n.includes('hip thrust'))return 'Banco y barra';
    if(n.includes('sentadilla'))return 'Rack / peso libre';
    if(n.includes('curl') || n.includes('biceps'))return 'Mancuernas';
    if(n.includes('elevacion'))return 'Mancuernas';
    if(n.includes('apertura'))return 'Banco y mancuernas';
    if(n.includes('crunch'))return 'Máquina abdominal';
    if(n.includes('plancha'))return 'Colchoneta';
    return 'Área de musculación';
  }

  zonaEjercicioGym(detalle:any):string{
    const registrada=String(detalle?.zona||'').trim().toLowerCase();
    if(['piernas','gluteos','brazos','pecho','espalda','hombros','core'].includes(registrada))return registrada;
    const n=this.normalizarTextoGym(detalle?.ejercicio||detalle?.nombre||'');
    if(/glute|hip thrust|abdu|patada/.test(n))return 'gluteos';
    if(/prensa|sentadilla|cuadr|femoral|zancada|pantorr|step|pierna/.test(n))return 'piernas';
    if(/biceps|triceps|curl|brazo/.test(n))return 'brazos';
    if(/pecho|banca|pectoral|apertura/.test(n))return 'pecho';
    if(/hombro|delto|elevacion lateral|face pull/.test(n))return 'hombros';
    if(/remo|jalon|espalda|dorsal|pullover/.test(n))return 'espalda';
    if(/abdominal|crunch|plancha|pallof|core/.test(n))return 'core';
    return String(this.planCasa?.zonas?.[0]||'core');
  }

  reconstruirCatalogoCasa():void{
    const catalogo:Record<string,any[]>={piernas:[],gluteos:[],brazos:[],pecho:[],espalda:[],hombros:[],core:[]};
    for(const ejercicio of this.ejerciciosRutinaAsignadaGym){
      const zona=String(ejercicio?.zona||'core');
      (catalogo[zona]||catalogo['core']).push(ejercicio);
    }
    this.catalogoCasa=catalogo;
    const primera=Object.keys(catalogo).find(z=>catalogo[z].length>0);
    if(primera && !catalogo[this.zonaCasaSeleccionada]?.length)this.zonaCasaSeleccionada=primera;
  }

  private restaurarSesionCasa(sesion:any):void{
    const id=Number(sesion?.id_sesion_casa||0);
    if(!id)return;
    this.idSesionCasaActiva=id;
    this.sesionCasaActiva=true;
    this.sesionCasaPausada=String(sesion?.estado||'')==='Pausada';
    this.sesionCasaTerminada=false;
    this.segundosTranscurridosCasa=Math.max(0,Number(sesion?.duracion_segundos||0));
    this.faseCasa='ejercicio';

    const detalles=Array.isArray(sesion?.detalles)?sesion.detalles:[];
    this.cargasGym={};
    for(const detalle of detalles){
      const ejercicio=this.ejerciciosRutinaAsignadaGym.find((e:any)=>Number(e.id_detalle_rutina)===Number(detalle?.id_detalle_rutina));
      if(ejercicio && detalle?.peso_utilizado!==null && detalle?.peso_utilizado!==undefined){
        this.cargasGym[this.claveEjercicioGym(ejercicio)]=Number(detalle.peso_utilizado);
      }
    }

    const indice=this.ejerciciosRutinaAsignadaGym.findIndex((e:any)=>{
      const d=detalles.find((x:any)=>Number(x?.id_detalle_rutina)===Number(e.id_detalle_rutina));
      return !d || !d.completado;
    });
    this.indiceEjercicioCasa=indice>=0?indice:Math.max(0,this.ejerciciosCasaActuales.length-1);
    const actual=this.ejercicioCasaActual;
    const progreso=detalles.find((x:any)=>Number(x?.id_detalle_rutina)===Number(actual?.id_detalle_rutina));
    this.serieCasaActual=Math.min(this.seriesCasaTotalActual,Math.max(1,Number(progreso?.series_realizadas||0)+1));
    this.repsCasaHechas=Number(progreso?.repeticiones_realizadas||0);
    this.detenerTimerCasa();
    if(!this.sesionCasaPausada)this.timerCasa=setInterval(()=>this.tickCasa(),1000);
  }

  get ejerciciosRutinaAsignadaGym():any[]{
    const detalles=Array.isArray(this.rutinaActual?.detalles) ? this.rutinaActual.detalles : [];
    return detalles.map((d:any,i:number)=>({
      id:'rutina_'+String(d?.id_detalle_rutina||i+1),
      id_detalle_rutina:Number(d?.id_detalle_rutina||0),
      nombre:String(d?.ejercicio||('Ejercicio '+(i+1))),
      modo:'repeticiones',
      repeticiones:Math.max(1,Number(d?.repeticiones||10)),
      por_lado:false,
      series:Math.max(1,Number(d?.series||3)),
      segundos:45,
      descanso:Math.max(10,Number(d?.descanso_segundos||45)),
      icono:'🏋',
      zona:this.zonaEjercicioGym(d),
      equipo:this.equipoRutinaGym(d?.ejercicio,d?.equipo),
      peso_recomendado:Number(d?.peso_recomendado||0),
      observaciones:String(d?.observaciones||'').trim(),
      instrucciones:String(d?.observaciones||'').trim()
        ? [String(d.observaciones)]
        : ['No hay indicaciones adicionales registradas por el entrenador para este ejercicio.'],
      origen:'rutina_asignada'
    }));
  }

  get ejerciciosCasaActuales():any[]{
    return this.tieneRutinaAsignadaGym ? this.ejerciciosRutinaAsignadaGym : [];
  }

  get puedeEntrenarRutinaGym():boolean{
    return Boolean(this.membresiaActual && this.tieneRutinaAsignadaGym);
  }

  get ejercicioCasaActual():any{return this.ejerciciosCasaActuales[this.indiceEjercicioCasa]||null;}
  get siguienteEjercicioCasa():any{
    const siguienteIndice=this.indiceEjercicioCasa+1;
    return siguienteIndice<this.ejerciciosCasaActuales.length
      ? this.ejerciciosCasaActuales[siguienteIndice]
      : null;
  }

  get nombreRutinaSesionGym():string{
    return this.tieneRutinaAsignadaGym
      ? String(this.rutinaActual?.nombre_rutina||'Rutina asignada')
      : 'Sin rutina asignada';
  }

  claveEjercicioGym(e:any):string{
    return String(e?.id||e?.nombre||'ejercicio');
  }

  cargaActualGym(e:any):string|number{
    const clave=this.claveEjercicioGym(e);
    const valor=this.cargasGym[clave];
    if(valor!==undefined && valor!==null && valor!=='')return valor;
    const recomendado=Number(e?.peso_recomendado||0);
    return recomendado>0 ? recomendado : '';
  }

  actualizarCargaGym(e:any,valor:any):void{
    const clave=this.claveEjercicioGym(e);
    this.cargasGym={...this.cargasGym,[clave]:valor};
  }

  guardarCargaGym(e:any):void{
    if(!this.idSesionCasaActiva || !e?.id_detalle_rutina)return;
    const valor=Number(this.cargaActualGym(e));
    this.api.actualizarSesionCasaCliente(this.idSesionCasaActiva,{
      duracion_segundos:Math.max(0,this.segundosTranscurridosCasa),
      id_detalle_rutina:Number(e.id_detalle_rutina),
      peso_utilizado:Number.isFinite(valor) && valor>=0 ? valor : null
    }).subscribe({error:err=>this.errorCasa='No se pudo guardar la carga: '+this.errorApi(err)});
  }

  textoPesoGym(e:any):string{
    const carga=this.cargaActualGym(e);
    if(carga!=='' && carga!==null && carga!==undefined)return String(carga)+' kg';
    const recomendado=Number(e?.peso_recomendado||0);
    return recomendado>0 ? recomendado+' kg recomendados' : 'Según indicación del entrenador';
  }

  numeroFilaGym(indice:number):string|number{
    return indice<this.indiceEjercicioCasa ? '✓' : indice+1;
  }

  estadoFilaGym(indice:number):string{
    if(indice<this.indiceEjercicioCasa)return 'Completado';
    if(indice>this.indiceEjercicioCasa)return 'Pendiente';
    return this.faseCasa==='descanso' ? 'Descanso' : 'En curso';
  }

  metaZonaCasa(zona:string):any{
    return this.zonasCasaMeta.find((z:any)=>z.id===zona)||this.zonasCasaMeta[0];
  }

  metaObjetivoCasa(objetivo:string):any{
    return this.objetivosCasaMeta.find((o:any)=>o.id===objetivo)||this.objetivosCasaMeta[0];
  }

  repeticionesObjetivoCasa(e:any):number{
    const base=Math.max(1,Number(e?.repeticiones||8));
    if((this.planCasa?.objetivo||'fuerza')==='resistencia')return Math.min(14,base+2);
    if((this.planCasa?.objetivo||'fuerza')==='movilidad')return Math.min(8,base);
    return base;
  }

  segundosObjetivoCasa(e:any):number{
    const base=Math.max(15,Number(e?.segundos||30));
    if((this.planCasa?.objetivo||'fuerza')==='resistencia')return Math.min(45,base+5);
    if((this.planCasa?.objetivo||'fuerza')==='movilidad')return Math.min(35,base);
    return base;
  }

  prescripcionEjercicioCasa(e:any):string{
    if(!e)return '-';
    if(e.modo==='repeticiones'){
      const reps=e?.origen==='rutina_asignada'
        ? Math.max(1,Number(e?.repeticiones||1))
        : this.repeticionesObjetivoCasa(e);
      return e.por_lado ? (reps+' por cada lado') : (reps+' repeticiones');
    }
    return this.segundosObjetivoCasa(e)+' segundos';
  }

  duracionEstimadaCasa(zona:string):number{
    const porZona=this.ejerciciosZonaCasa(zona);
    const lista=porZona.length ? porZona : (this.tieneRutinaAsignadaGym ? this.ejerciciosRutinaAsignadaGym : []);
    const total=lista.reduce((s:number,e:any)=>{
      const trabajo=e?.modo==='repeticiones'
        ? Math.max(30,this.repeticionesObjetivoCasa(e)*(e?.por_lado?4:3))
        : this.segundosObjetivoCasa(e);
      const series=this.seriesEjercicioCasa(e);
      const descanso=Math.max(0,Number(e?.descanso||0));
      return s+((trabajo+descanso)*series);
    },0);
    return Math.max(1,Math.ceil(total/60));
  }

  get agendaCasaSemanal():any[]{
    let indiceZona=0;
    const zonas=(this.planCasa.zonas||[]).length?this.planCasa.zonas:['piernas'];
    const hoy=this.diasSemanaCasa[(new Date().getDay()+6)%7];
    return this.diasSemanaCasa.map((dia:string)=>{
      const activo=(this.planCasa.dias||[]).includes(dia);
      const zonaId=activo?zonas[indiceZona++%zonas.length]:'';
      return {
        dia,
        hoy:dia===hoy,
        activo,
        zona:activo?this.metaZonaCasa(zonaId):null,
        ejercicios:activo?this.ejerciciosZonaCasa(zonaId).length:0,
        minutos:activo?this.duracionEstimadaCasa(zonaId):0,
      };
    });
  }

  get entrenamientoCasaHoy():any{
    return this.agendaCasaSemanal.find((x:any)=>x.hoy) || null;
  }

  prepararEntrenamientoCasaHoy():void{
    const hoy=this.entrenamientoCasaHoy;
    if(hoy?.activo && hoy?.zona?.id){
      this.zonaCasaSeleccionada=hoy.zona.id;
    }
    this.abrirModulo('casa');
  }

  get seriesCasaTotalActual():number{
    return Math.max(1,Number(this.ejercicioCasaActual?.series||1));
  }

  seriesEjercicioCasa(e:any):number{
    return Math.max(1,Number(e?.series||1));
  }

  seriesArrayCasa(e:any):number[]{
    return Array.from({length:this.seriesEjercicioCasa(e)},(_,i)=>i+1);
  }

  get totalSeriesCasaActuales():number{
    return this.ejerciciosCasaActuales.reduce((total:number,e:any)=>total+this.seriesEjercicioCasa(e),0);
  }

  get equiposCasaActuales():string[]{
    return Array.from(new Set(this.ejerciciosCasaActuales.map((e:any)=>String(e?.equipo||'Equipo del gimnasio'))));
  }

  get textoDescansoCasa():string{
    if(this.serieCasaActual<this.seriesCasaTotalActual){
      return 'Descansa y prepárate para la serie '+(this.serieCasaActual+1)+' de '+this.seriesCasaTotalActual;
    }
    return this.siguienteEjercicioCasa
      ? 'Recupera antes de pasar a '+this.siguienteEjercicioCasa.nombre
      : 'Último descanso antes de completar la sesión';
  }

  get objetivoRepsCasa():number{
    return this.ejercicioCasaActual?.modo==='repeticiones'
      ? this.repeticionesObjetivoCasa(this.ejercicioCasaActual)
      : 0;
  }

  completarSerieGym():void{
    if(this.guardandoSerieGym)return;
    if(!this.sesionCasaActiva || this.sesionCasaPausada || this.faseCasa!=='ejercicio')return;
    if(!this.idSesionCasaActiva || !this.ejercicioCasaActual?.id_detalle_rutina){
      this.errorCasa='La sesión no está registrada en la base de datos.';
      return;
    }

    const e=this.ejercicioCasaActual;
    const peso=Number(this.cargaActualGym(e));
    const completaEjercicio=this.serieCasaActual>=this.seriesCasaTotalActual;
    this.guardandoSerieGym=true;
    this.api.actualizarSesionCasaCliente(this.idSesionCasaActiva,{
      duracion_segundos:Math.max(0,this.segundosTranscurridosCasa),
      id_detalle_rutina:Number(e.id_detalle_rutina),
      series_realizadas:this.serieCasaActual,
      repeticiones_realizadas:Math.max(1,Number(e?.repeticiones||1)),
      peso_utilizado:Number.isFinite(peso) && peso>=0 ? peso : null,
      completado:completaEjercicio
    }).subscribe({
      next:()=>{
        this.guardandoSerieGym=false;
        this.errorCasa='';
        this.siguienteFaseCasa();
      },
      error:err=>{
        this.guardandoSerieGym=false;
        this.errorCasa='No se pudo guardar la serie: '+this.errorApi(err);
      }
    });
  }

  saltarDescansoGym():void{
    if(!this.sesionCasaActiva || this.faseCasa!=='descanso')return;
    this.segundosCasa=0;
    this.siguienteFaseCasa();
  }

  avanzarEjercicioCasa():void{
    if(!this.sesionCasaActiva)return;
    if(this.faseCasa==='descanso'){
      this.saltarDescansoGym();
      return;
    }
    this.completarSerieGym();
  }

  iniciarEntrenamientoCasa():void{
    if(this.iniciandoSesionCasa || this.procesandoFinSesionCasa || this.cancelandoSesionCasa)return;
    if(!this.membresiaActual){
      this.errorCasa='No puedes iniciar una sesión porque no tienes una membresía activa registrada.';
      return;
    }
    if(!this.tieneRutinaAsignadaGym){
      this.errorCasa='Aún no tienes una rutina activa asignada. El entrenador o administrador debe registrarla primero.';
      return;
    }
    if(!this.ejerciciosCasaActuales.length){
      this.errorCasa='La rutina asignada todavía no tiene ejercicios registrados.';
      return;
    }

    if(this.idSesionCasaActiva){
      this.sesionCasaActiva=true;
      this.sesionCasaPausada=false;
      this.detenerTimerCasa();
      this.timerCasa=setInterval(()=>this.tickCasa(),1000);
      return;
    }

    const idRutina=Number(this.rutinaActual?.id_rutina||0);
    if(!idRutina){
      this.errorCasa='No se pudo identificar la rutina activa.';
      return;
    }

    this.errorCasa='';
    this.iniciandoSesionCasa=true;
    this.api.iniciarSesionCasaCliente(idRutina).subscribe({
      next:r=>{
        this.iniciandoSesionCasa=false;
        this.indiceEjercicioCasa=0;
        this.faseCasa='ejercicio';
        this.segundosCasa=0;
        this.segundosTranscurridosCasa=0;
        this.repsCasaHechas=0;
        this.serieCasaActual=1;
        this.ladoCasa='derecho';
        this.cargasGym={};
        this.restaurarSesionCasa(r?.sesion);
        this.ok(r?.mensaje||'Entrenamiento iniciado');
        setTimeout(()=>{
          document.querySelector('#sesion-entrenamiento-casa')?.scrollIntoView({behavior:'smooth',block:'start'});
        },80);
      },
      error:e=>{this.iniciandoSesionCasa=false;this.errorCasa=this.errorApi(e);}
    });
  }

  private tickCasa():void{
    if(!this.sesionCasaActiva||this.sesionCasaPausada)return;

    this.segundosTranscurridosCasa++;
    if(this.idSesionCasaActiva && this.segundosTranscurridosCasa%15===0){
      this.api.actualizarSesionCasaCliente(this.idSesionCasaActiva,{
        duracion_segundos:this.segundosTranscurridosCasa,
        estado:'EnCurso'
      }).subscribe({error:()=>{}});
    }

    if(this.faseCasa==='descanso'){
      this.segundosCasa=Math.max(0,this.segundosCasa-1);
      if(this.segundosCasa<=0)this.siguienteFaseCasa();
      return;
    }

    if(this.ejercicioCasaActual?.modo==='tiempo'){
      this.segundosCasa=Math.max(0,this.segundosCasa-1);
      if(this.segundosCasa<=0)this.siguienteFaseCasa();
    }
  }

  siguienteFaseCasa():void{
    if(!this.sesionCasaActiva)return;

    if(this.faseCasa==='ejercicio'){
      this.faseCasa='descanso';
      this.segundosCasa=Math.max(10,Number(this.ejercicioCasaActual?.descanso||30));
      return;
    }

    // Si todavía faltan series del ejercicio actual, repetimos el mismo ejercicio.
    if(this.serieCasaActual<this.seriesCasaTotalActual){
      this.serieCasaActual++;
      this.faseCasa='ejercicio';
      this.repsCasaHechas=0;
      this.ladoCasa='derecho';
      this.segundosCasa=this.ejercicioCasaActual?.modo==='tiempo'
        ? this.segundosObjetivoCasa(this.ejercicioCasaActual)
        : 0;
      return;
    }

    // Al completar todas las series, avanzamos al siguiente ejercicio.
    if(this.indiceEjercicioCasa>=this.ejerciciosCasaActuales.length-1){
      this.completarSesionCasa();
      return;
    }

    this.indiceEjercicioCasa++;
    this.serieCasaActual=1;
    this.faseCasa='ejercicio';
    this.repsCasaHechas=0;
    this.ladoCasa='derecho';
    this.segundosCasa=this.ejercicioCasaActual?.modo==='tiempo'
      ? this.segundosObjetivoCasa(this.ejercicioCasaActual)
      : 0;
  }

  togglePausaCasa():void{
    if(!this.idSesionCasaActiva || this.actualizandoPausaCasa || this.procesandoFinSesionCasa || this.cancelandoSesionCasa)return;
    const nuevoEstado=this.sesionCasaPausada?'EnCurso':'Pausada';
    this.actualizandoPausaCasa=true;
    this.api.actualizarSesionCasaCliente(this.idSesionCasaActiva,{
      duracion_segundos:Math.max(0,this.segundosTranscurridosCasa),
      estado:nuevoEstado
    }).subscribe({
      next:()=>{
        this.actualizandoPausaCasa=false;
        this.sesionCasaPausada=nuevoEstado==='Pausada';
        if(this.sesionCasaPausada){
          this.detenerTimerCasa();
        }else{
          this.detenerTimerCasa();
          this.timerCasa=setInterval(()=>this.tickCasa(),1000);
        }
      },
      error:e=>{this.actualizandoPausaCasa=false;this.errorCasa='No se pudo cambiar el estado de la sesión: '+this.errorApi(e);}
    });
  }

  private limpiarSesionCasaLocal():void{
    this.detenerTimerCasa();
    this.sesionCasaActiva=false;
    this.sesionCasaPausada=false;
    this.indiceEjercicioCasa=0;
    this.repsCasaHechas=0;
    this.serieCasaActual=1;
    this.ladoCasa='derecho';
    this.segundosCasa=0;
    this.segundosTranscurridosCasa=0;
    this.idSesionCasaActiva=null;
  }

  cancelarSesionCasa():void{
    if(this.cancelandoSesionCasa || this.procesandoFinSesionCasa || this.iniciandoSesionCasa)return;
    if(!confirm('¿Terminar esta sesión antes de completarla?'))return;
    if(!this.idSesionCasaActiva){
      this.limpiarSesionCasaLocal();
      this.sesionCasaTerminada=false;
      return;
    }

    const id=this.idSesionCasaActiva;
    this.cancelandoSesionCasa=true;
    this.api.cancelarSesionCasaCliente(id,Math.max(0,this.segundosTranscurridosCasa)).subscribe({
      next:r=>{
        this.cancelandoSesionCasa=false;
        if(r?.sesion)this.historialCasa=[r.sesion,...this.historialCasa.filter((x:any)=>Number(x?.id_sesion_casa)!==id)];
        this.limpiarSesionCasaLocal();
        this.sesionCasaTerminada=false;
        this.ok(r?.mensaje||'Sesión cancelada');
      },
      error:e=>{this.cancelandoSesionCasa=false;this.errorCasa='No se pudo cancelar la sesión: '+this.errorApi(e);}
    });
  }

  private completarSesionCasa():void{
    if(this.procesandoFinSesionCasa || this.cancelandoSesionCasa)return;
    if(!this.idSesionCasaActiva){
      this.errorCasa='La sesión no tiene un registro activo en la base de datos.';
      return;
    }

    this.procesandoFinSesionCasa=true;
    this.detenerTimerCasa();
    this.sesionCasaPausada=true;

    const idSesion=this.idSesionCasaActiva;
    const duracion=Math.max(1,this.segundosTranscurridosCasa);
    const idRutina=Number(this.rutinaActual?.id_rutina||0);
    const ejercicios=this.ejerciciosCasaActuales.map((e:any)=>({
      id_detalle_rutina:Number(e?.id_detalle_rutina||0),
      series_realizadas:this.seriesEjercicioCasa(e),
      repeticiones_realizadas:Math.max(1,Number(e?.repeticiones||1)),
      peso_utilizado:(()=>{
        const valor=Number(this.cargaActualGym(e));
        return Number.isFinite(valor) && valor>=0 ? valor : null;
      })(),
      completado:true
    }));

    this.api.registrarSesionCasaCliente({
      id_sesion_casa:idSesion,
      id_rutina:idRutina,
      duracion_segundos:duracion,
      ejercicios
    }).subscribe({
      next:r=>{
        this.procesandoFinSesionCasa=false;
        this.limpiarSesionCasaLocal();
        this.sesionCasaTerminada=true;
        if(r?.sesion)this.historialCasa=[r.sesion,...this.historialCasa.filter((x:any)=>Number(x?.id_sesion_casa)!==idSesion)];
        this.ok(r?.mensaje||'Entrenamiento guardado');
      },
      error:e=>{
        this.procesandoFinSesionCasa=false;
        this.sesionCasaPausada=false;
        this.sesionCasaActiva=true;
        this.timerCasa=setInterval(()=>this.tickCasa(),1000);
        this.errorCasa='No se pudo finalizar el entrenamiento: '+this.errorApi(e);
      }
    });
  }

  reiniciarSesionCasa():void{
    this.sesionCasaTerminada=false;
    this.indiceEjercicioCasa=0;
    this.repsCasaHechas=0;
    this.serieCasaActual=1;
    this.ladoCasa='derecho';
    this.segundosCasa=0;
    this.segundosTranscurridosCasa=0;
    window.scrollTo({top:0,behavior:'smooth'});
  }

  private detenerTimerCasa():void{
    if(this.timerCasa){
      clearInterval(this.timerCasa);
      this.timerCasa=null;
    }
  }

  formatoTiempoCasa(segundos:any):string{
    const s=Math.max(0,Number(segundos)||0);
    const min=Math.floor(s/60);
    const sec=Math.floor(s%60);
    return String(min).padStart(2,'0')+':'+String(sec).padStart(2,'0');
  }

  get progresoCasa():number{
    const ejercicios=this.ejerciciosCasaActuales;
    if(!ejercicios.length)return 0;

    const totalSeries=ejercicios.reduce((s:number,e:any)=>s+this.seriesEjercicioCasa(e),0);
    if(!totalSeries)return 0;

    const seriesAnteriores=ejercicios
      .slice(0,this.indiceEjercicioCasa)
      .reduce((s:number,e:any)=>s+this.seriesEjercicioCasa(e),0);

    const completasAntesActual=seriesAnteriores+Math.max(0,this.serieCasaActual-1);
    const actualCompletada=this.faseCasa==='descanso' ? 1 : 0;

    return Math.min(100,Math.round(((completasAntesActual+actualCompletada)/totalSeries)*100));
  }

  get temporizadorFondoCasa():string{
    const actual=this.ejercicioCasaActual;
    const total=Math.max(1,Number(actual?.descanso||30));
    const pct=this.faseCasa==='descanso'
      ? Math.max(0,Math.min(100,((total-this.segundosCasa)/total)*100))
      : 0;
    return 'conic-gradient(#2f78c8 '+pct+'%, #e7edf3 '+pct+'%)';
  }

  imagenEjercicioCasa(ejercicio:any):string{
    const id=String(ejercicio?.id||'');
    const mapa:Record<string,string>={
      sentadilla_silla:'assets/mallqui/mallqui-pro-ai-4k.webp',
      zancada_asistida:'assets/mallqui/mallqui-pro-ai-4k.webp',
      talones:'assets/mallqui/mallqui-pro-ai-4k.webp',
      marcha:'assets/mallqui/mallqui-hero-interior-4k.webp',
      flexion_pared_brazos:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      circulos_brazos:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      empuje_palmas:'assets/mallqui/mallqui-hero-interior-4k.webp',
      extension_triceps_pared:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      flexion_pared_pecho:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      presion_pecho:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      apertura_brazos:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      plancha_pared_pecho:'assets/mallqui/mallqui-beginner-ai-4k.webp',
      bird_dog_espalda:'assets/mallqui/mallqui-beginner-ai-4k.webp',
      angel_pared:'assets/mallqui/mallqui-hero-interior-4k.webp',
      remo_isometrico:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      cobra_suave:'assets/mallqui/mallqui-hero-interior-4k.webp',
      elevacion_lateral_hombros:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      deslizamiento_pared:'assets/mallqui/mallqui-hero-interior-4k.webp',
      rotacion_externa:'assets/mallqui/mallqui-hero-interior-4k.webp',
      circulos_hombros:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      puente_gluteos:'assets/mallqui/mallqui-pro-ai-4k.webp',
      abduccion_pie:'assets/mallqui/mallqui-pro-ai-4k.webp',
      patada_atras:'assets/mallqui/mallqui-pro-ai-4k.webp',
      sentadilla_gluteos:'assets/mallqui/mallqui-pro-ai-4k.webp',
      dead_bug:'assets/exercises/deadbug_human.webp',
      bird_dog_core:'assets/mallqui/mallqui-beginner-ai-4k.webp',
      rodilla_mano:'assets/mallqui/mallqui-beginner-ai-4k.webp',
      respiracion_core:'assets/mallqui/mallqui-beginner-ai-4k.webp',
      sentadilla_mancuernas:'assets/mallqui/mallqui-pro-ai-4k.webp',
      prensa_piernas:'assets/mallqui/mallqui-pro-ai-4k.webp',
      extension_cuadriceps:'assets/mallqui/mallqui-pro-ai-4k.webp',
      curl_femoral:'assets/mallqui/mallqui-pro-ai-4k.webp',
      curl_biceps_mancuernas:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      curl_martillo:'assets/mallqui/mallqui-hero-interior-4k.webp',
      triceps_polea:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      triceps_mancuerna:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      press_banca_mancuernas:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      press_pecho_maquina:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      aperturas_mancuernas:'assets/mallqui/mallqui-hero-interior-4k.webp',
      flexiones_banco:'assets/mallqui/mallqui-hero-interior-4k.webp',
      jalon_pecho:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      remo_sentado:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      remo_mancuerna:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      pullover_polea:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      press_hombros:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      elevacion_lateral_mancuernas:'assets/mallqui/mallqui-hero-interior-4k.webp',
      face_pull:'assets/mallqui/mallqui-referencia-gym-equipos-4k.webp',
      elevacion_frontal_mancuernas:'assets/mallqui/mallqui-hero-interior-4k.webp',
      hip_thrust_banco:'assets/mallqui/mallqui-hero-interior-4k.webp',
      sentadilla_sumo_mancuerna:'assets/mallqui/mallqui-pro-ai-4k.webp',
      abduccion_maquina:'assets/mallqui/mallqui-pro-ai-4k.webp',
      patada_polea:'assets/mallqui/mallqui-pro-ai-4k.webp',
      crunch_maquina:'assets/mallqui/mallqui-beginner-ai-4k.webp',
      plancha_colchoneta:'assets/mallqui/mallqui-beginner-ai-4k.webp',
      elevacion_rodillas_banco:'assets/mallqui/mallqui-beginner-ai-4k.webp',
      pallof_polea:'assets/mallqui/mallqui-hero-interior-4k.webp'
    };
    return mapa[id] || 'assets/mallqui/mallqui-hero-interior-4k.webp';
  }

  ocultarImagenEjercicio(event:any):void{
    const img=event?.target as HTMLImageElement;
    if(img)img.style.display='none';
  }

  descartarCambiosPerfil():void{
    if(!this.perfilEnEdicion || this.guardandoPerfil || this.descartandoPerfil)return;
    this.descartandoPerfil=true;
    this.error='';
    // Releer solo la cuenta del socio, sin cambiar su sesión ni otros módulos.
    this.api.perfilCliente().subscribe({
      next:datos=>{
        this.perfil=this.normalizarPerfil(datos);
        this.perfilEnEdicion=false;
        this.descartandoPerfil=false;
        this.ok('Se descartaron los cambios sin guardar.');
      },
      error:e=>{
        this.descartandoPerfil=false;
        this.error='No se pudo recuperar tu información guardada: '+this.errorApi(e);
      }
    });
  }

  irSeccionMembresia(id:string):void{
    if(this.moduloActivo!=='pagos')return;
    const mapa: Record<string,'suscripciones'|'planes'|'pagos'>={
      'membresia-actual':'suscripciones','membresia-planes':'planes','membresia-historial':'pagos'
    };
    if(!mapa[id])return;
    this.pestanaMembresia=mapa[id];
    document.querySelector('.wix-membership-tabs')?.scrollIntoView({behavior:'smooth',block:'start'});
  }

  guardarPerfil(){
    if(this.guardandoPerfil)return;
    const datos={
      nombres:normalizeText(this.perfil?.nombres),
      apellidos:normalizeText(this.perfil?.apellidos),
      correo:normalizeEmail(this.perfil?.correo),
      telefono:normalizePhone(this.perfil?.telefono),
      direccion:normalizeText(this.perfil?.direccion),
      fecha_nacimiento:this.perfil?.fecha_nacimiento||null,
      sexo:this.perfil?.sexo||null
    };
    if(!datos.nombres || !datos.apellidos || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo)){
      this.error='Completa tus nombres, apellidos y un correo electrónico válido.';
      return;
    }
    this.guardandoPerfil=true;
    this.error='';
    this.api.actualizarPerfilCliente(datos).subscribe({
      next:r=>{
        this.guardandoPerfil=false;
        this.perfil=this.normalizarPerfil(r?.cliente||datos);
        this.perfilEnEdicion=false;
        this.ok(r?.mensaje||'Perfil actualizado y guardado.');
      },
      error:e=>{
        this.guardandoPerfil=false;
        this.error=this.errorApi(e);
      }
    });
  }
  cambiarContrasenaCliente(){
    if(this.guardandoContrasena)return;
    if(!this.seguridadForm.actual||!this.seguridadForm.nueva){this.error='Completa la contraseña actual y la nueva.';return;}
    if(String(this.seguridadForm.nueva).length<8){this.error='La nueva contraseña debe tener mínimo 8 caracteres.';return;}
    if(this.seguridadForm.nueva!==this.seguridadForm.confirmacion){this.error='Las contraseñas nuevas no coinciden.';return;}
    this.guardandoContrasena=true;
    this.auth.cambiarContrasena(this.seguridadForm.actual,this.seguridadForm.nueva).subscribe({
      next:r=>{this.guardandoContrasena=false;this.seguridadForm={actual:'',nueva:'',confirmacion:''};this.ok(r.mensaje||'Contraseña actualizada');},
      error:e=>{this.guardandoContrasena=false;this.error=this.errorApi(e);}
    });
  }
  cerrarTodasSesiones(){
    this.mobileMenuAbierto=false;
    this.cerrarTodasAlSalir=true;
    this.confirmandoSalida=true;
  }
  diaSemanaClaseNumero(nombre:any):number{
    const n=String(nombre||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const mapa:Record<string,number>={domingo:0,lunes:1,martes:2,miercoles:3,jueves:4,viernes:5,sabado:6};
    return Object.prototype.hasOwnProperty.call(mapa,n) ? mapa[n] : -1;
  }

  proximaFechaClaseISO(c:any):string{
    const dia=this.diaSemanaClaseNumero(c?.dia_semana);
    if(dia<0)return '';

    const ahora=new Date();
    const fecha=new Date(ahora.getFullYear(),ahora.getMonth(),ahora.getDate());
    let delta=(dia-fecha.getDay()+7)%7;

    if(delta===0){
      const hora=String(c?.hora_inicio||'00:00').slice(0,5).split(':').map(Number);
      const inicio=new Date(fecha);
      inicio.setHours(hora[0]||0,hora[1]||0,0,0);
      if(inicio.getTime()<=ahora.getTime())delta=7;
    }

    fecha.setDate(fecha.getDate()+delta);
    const y=fecha.getFullYear();
    const m=String(fecha.getMonth()+1).padStart(2,'0');
    const d=String(fecha.getDate()).padStart(2,'0');
    return `${y}-${m}-${d}`;
  }

  fechaProximaClaseLegible(c:any):string{
    const iso=this.proximaFechaClaseISO(c);
    const d=new Date(iso+'T12:00:00');
    return d.toLocaleDateString('es-PE',{weekday:'long',day:'2-digit',month:'short'})
      .replace(/^./,x=>x.toUpperCase());
  }

  horaClaseCorta(v:any):string{
    return String(v||'--:--').slice(0,5);
  }

  claseAfinObjetivo(c:any):boolean{
    const nombre=this.normalizarTextoGym(c?.nombre);
    const objetivo=this.normalizarTextoGym(this.enfoqueInicioSeleccionado);
    const palabras:Record<string,string[]>={
      cardiovascular:['cardio','spinning','ciclismo','aerob','zumba','running'],
      'masa muscular':['fuerza','muscul','pesas','body pump'],
      tonificacion:['funcional','tonific','circuito','body'],
      crossfit:['crossfit','cross','funcional'],
      'perdida de peso':['cardio','aerob','zumba','spinning','funcional']
    };
    return (palabras[objetivo]||[]).some(x=>nombre.includes(x));
  }

  reservaActivaParaClase(c:any):any|null{
    const id=Number(c?.id_clase||0);
    if(!id)return null;
    const proxima=this.proximaFechaClaseISO(c);
    return (this.reservas||[]).find((r:any)=>
      Number(r?.id_clase||0)===id &&
      ['Reservada','Confirmada'].includes(String(r?.estado||'')) &&
      String(r?.fecha_clase||'').slice(0,10)===proxima) || null;
  }

  abrirCalendarioReserva(c:any):void{
    const id=Number(c?.id_clase||0);
    if(!Number.isInteger(id) || id<1){
      this.error='Esta clase todavía no tiene un horario válido registrado.';
      return;
    }
    if(this.reservaCreandoId)return;
    // Mantener el socio en /usuario?modulo=clases: nunca enviar el botón
    // al sitio público ni a la pantalla de inicio.
    this.error='';
    this.claseReservaOrigenFoco=document.activeElement instanceof HTMLElement
      ? document.activeElement : null;
    this.claseCalendarioReserva=c;
    this.cargarDisponibilidadCalendario();
    setTimeout(()=>{
      if(this.claseCalendarioReserva===c){
        document.querySelector<HTMLElement>('.mg-booking-calendar')?.focus();
      }
    },0);
  }

  cargarDisponibilidadCalendario():void{
    const clase=this.claseCalendarioReserva;
    const id=Number(clase?.id_clase||0);
    if(!id || this.reservaCreandoId)return;
    const consulta=++this.consultaCalendarioReservaId;
    this.cargandoCalendarioReserva=true;
    this.fechasDisponiblesCalendario=[];
    this.fechaElegidaCalendario='';
    this.errorDisponibilidadCalendario='';
    this.error='';
    this.api.disponibilidadClase(id).subscribe({
      next:respuesta=>{
        if(consulta!==this.consultaCalendarioReservaId || this.claseCalendarioReserva!==clase)return;
        const fechas=Array.isArray(respuesta?.fechas)?respuesta.fechas:[];
        const hoy=localDateIso();
        this.fechasDisponiblesCalendario=fechas
          .filter((d:any)=>/^\d{4}-\d{2}-\d{2}$/.test(String(d?.fecha||''))
            && String(d.fecha)>=hoy && d.disponible && Number(d.cupos_disponibles)>0)
          .map((d:any)=>({fecha:String(d.fecha),cupos_disponibles:Number(d.cupos_disponibles)}))
          .sort((a,b)=>a.fecha.localeCompare(b.fecha));
        this.cargandoCalendarioReserva=false;
      },
      error:()=>{
        if(consulta!==this.consultaCalendarioReservaId || this.claseCalendarioReserva!==clase)return;
        this.cargandoCalendarioReserva=false;
        this.errorDisponibilidadCalendario='No se pudieron comprobar los cupos de esta clase. Inténtalo de nuevo sin salir del dashboard.';
      }
    });
  }

  fechaDentroDeMembresia(fecha:string):boolean{
    const f=String(fecha||'').slice(0,10);
    const inicio=String(this.membresiaActual?.fecha_inicio||'').slice(0,10);
    const fin=String(this.membresiaActual?.fecha_fin||'').slice(0,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(f) || !/^\d{4}-\d{2}-\d{2}$/.test(fin))return false;
    return !!this.membresiaActual && f<=fin &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || f>=inicio);
  }

  get hayFechaReservablePorMembresia():boolean{
    return this.fechasDisponiblesCalendario.some(d=>this.fechaDentroDeMembresia(d.fecha));
  }

  get hayFechaReprogramablePorMembresia():boolean{
    return this.fechasReprogramacionReserva.some(d=>this.fechaDentroDeMembresia(d.fecha));
  }

  seleccionarFechaCalendario(fecha:string):void{
    if(this.cargandoCalendarioReserva || this.reservaCreandoId)return;
    if(!this.fechasDisponiblesCalendario.some(x=>x.fecha===fecha))return;
    if(!this.fechaDentroDeMembresia(fecha)){
      this.error='Tu membresía no cubre la fecha seleccionada.';
      return;
    }
    this.fechaElegidaCalendario=fecha;
    this.error='';
  }

  confirmarCalendarioReserva():void{
    const clase=this.claseCalendarioReserva;
    const id=Number(clase?.id_clase||0);
    if(!id || this.cargandoCalendarioReserva || this.reservaCreandoId)return;
    if(!this.fechasDisponiblesCalendario.some(x=>x.fecha===this.fechaElegidaCalendario)){
      this.error='Selecciona primero una fecha con cupos disponibles.';
      return;
    }
    if(!this.fechaDentroDeMembresia(this.fechaElegidaCalendario)){
      this.error='Tu membresía no cubre esta fecha. Revisa tu plan antes de reservar.';
      return;
    }
    this.fechasReserva[id]=this.fechaElegidaCalendario;
    this.reservar(clase);
  }

  cerrarCalendarioReserva(sinRestaurarFoco=false):void{
    if(this.reservaCreandoId)return;
    ++this.consultaCalendarioReservaId;
    this.claseCalendarioReserva=null;
    this.fechasDisponiblesCalendario=[];
    this.fechaElegidaCalendario='';
    this.cargandoCalendarioReserva=false;
    this.errorDisponibilidadCalendario='';
    this.error='';
    const boton=this.claseReservaOrigenFoco;
    this.claseReservaOrigenFoco=null;
    if(!sinRestaurarFoco)setTimeout(()=>boton?.focus(),0);
  }

  abrirConfirmacionReserva(c:any):void{
    if(this.reservaCreandoId || !Number(c?.id_clase))return;
    if(this.reservaActivaParaClase(c)){
      this.abrirModulo('reservas');
      return;
    }
    this.error='';
    this.claseReservaOrigenFoco=document.activeElement instanceof HTMLElement
      ? document.activeElement : null;
    this.clasePendienteConfirmacion=c;
    setTimeout(()=>{
      if(this.clasePendienteConfirmacion===c){
        document.querySelector<HTMLElement>('.mg-booking-dialog')?.focus();
      }
    },0);
  }
  cerrarConfirmacionReserva():void{
    if(this.reservaCreandoId)return;
    this.clasePendienteConfirmacion=null;
    this.error='';
    const origen=this.claseReservaOrigenFoco;
    this.claseReservaOrigenFoco=null;
    setTimeout(()=>origen?.focus(),0);
  }
  confirmarReservaPendiente():void{
    if(!this.clasePendienteConfirmacion || this.reservaCreandoId)return;
    this.reservarProximaClase(this.clasePendienteConfirmacion);
  }
  reservarProximaClase(c:any):void{
    const fecha=this.proximaFechaClaseISO(c);
    if(!fecha){
      this.error='La clase no tiene un día válido configurado. Consulta al gimnasio antes de reservar.';
      return;
    }
    this.fechasReserva[c.id_clase]=fecha;
    this.reservar(c);
  }

  reservar(c:any){
    if(this.reservaCreandoId)return;
    const idClase=Number(c?.id_clase||0);
    if(!Number.isInteger(idClase) || idClase<1){
      this.error='La clase seleccionada no es válida.';
      return;
    }
    const f=String(this.fechasReserva[idClase]||'').trim();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(f)){
      this.error='Selecciona una fecha válida para la clase.';
      return;
    }
    const fechaClase=parseLocalDate(f);
    if(!fechaClase || localDateIso(fechaClase)!==f || f<localDateIso()){
      this.error='Selecciona una fecha de hoy en adelante.';
      return;
    }
    const dia=this.diaSemanaClaseNumero(c?.dia_semana);
    if(dia<0 || fechaClase.getDay()!==dia){
      this.error='La fecha no coincide con el día programado para esta clase.';
      return;
    }
    if(f===localDateIso()){
      const hora=String(c?.hora_inicio||'').slice(0,5).split(':').map(Number);
      if(hora.length!==2 || !Number.isFinite(hora[0]) || !Number.isFinite(hora[1])){
        this.error='La clase no tiene un horario válido configurado.';
        return;
      }
      const inicio=new Date(fechaClase);
      inicio.setHours(hora[0],hora[1],0,0);
      if(inicio.getTime()<=Date.now()){
        this.error='La clase de hoy ya comenzó. Elige la próxima fecha disponible.';
        return;
      }
    }
    if(hasDuplicateReservation(this.reservas,idClase,f)){
      this.error='';
      this.ok('Esta clase ya está reservada. Puedes ver el detalle en Mis reservas.');
      this.clasePendienteConfirmacion=null;
      this.cerrarCalendarioReserva(true);
      this.abrirModulo('reservas');
      return;
    }
    this.reservaCreandoId=idClase;
    this.error='';
    this.api.reservarClase(idClase,f).subscribe({
      next:r=>{
        this.reservaCreandoId=0;
        this.ok(r.mensaje||'Reserva creada');
        this.fechasReserva[c.id_clase]='';
        this.clasePendienteConfirmacion=null;
        this.cerrarCalendarioReserva(true);
        this.sincronizarDatosCliente(false);
        this.abrirModulo('reservas');
      },
      error:e=>{
        this.reservaCreandoId=0;
        this.error=this.errorApi(e);
      }
    });
  }
  esReservaFuturaParaCambios(r:any):boolean{
    if(!r || !['Reservada','Confirmada'].includes(String(r.estado||'')))return false;
    const iso=String(r.fecha_clase||'').slice(0,10);
    return /^\d{4}-\d{2}-\d{2}$/.test(iso) && iso>=localDateIso();
  }

  abrirReprogramacionReserva(r:any):void{
    if(!this.esReservaFuturaParaCambios(r) || this.reservaReprogramandoId)return;
    this.reservaReprogramacionPendiente=r;
    this.fechaReprogramacionElegida='';
    this.errorReprogramacionReserva='';
    this.cargarFechasReprogramacionReserva();
    setTimeout(()=>{
      if(this.reservaReprogramacionPendiente===r)document.querySelector<HTMLElement>('.mg-reprogram-dialog')?.focus();
    },0);
  }

  cargarFechasReprogramacionReserva():void{
    const reserva=this.reservaReprogramacionPendiente;
    const id=Number(reserva?.id_clase || reserva?.clase?.id_clase || 0);
    if(!id || this.reservaReprogramandoId)return;
    const consulta=++this.idConsultaReprogramacionReserva;
    this.fechasReprogramacionReserva=[];
    this.fechaReprogramacionElegida='';
    this.cargandoReprogramacionReserva=true;
    this.errorReprogramacionReserva='';
    this.api.disponibilidadClase(id).subscribe({
      next:data=>{
        if(consulta!==this.idConsultaReprogramacionReserva || reserva!==this.reservaReprogramacionPendiente)return;
        const original=String(reserva?.fecha_clase||'').slice(0,10);
        this.fechasReprogramacionReserva=(Array.isArray(data?.fechas)?data.fechas:[])
          .filter((x:any)=>x?.disponible && Number(x.cupos_disponibles)>0
            && /^\d{4}-\d{2}-\d{2}$/.test(String(x.fecha||''))
            && String(x.fecha)>=(localDateIso()) && String(x.fecha)!==original)
          .map((x:any)=>({fecha:String(x.fecha),cupos_disponibles:Number(x.cupos_disponibles)}))
          .sort((a,b)=>a.fecha.localeCompare(b.fecha));
        this.cargandoReprogramacionReserva=false;
      },
      error:()=>{
        if(consulta!==this.idConsultaReprogramacionReserva || reserva!==this.reservaReprogramacionPendiente)return;
        this.errorReprogramacionReserva='No se pudo consultar la disponibilidad real. Reintenta sin salir del dashboard.';
        this.cargandoReprogramacionReserva=false;
      }
    });
  }

  confirmarReprogramacionReserva():void{
    const reserva=this.reservaReprogramacionPendiente;
    if(!reserva || this.reservaReprogramandoId || this.cargandoReprogramacionReserva)return;
    const nueva=this.fechaReprogramacionElegida;
    if(!this.fechasReprogramacionReserva.some(x=>x.fecha===nueva))return;
    if(!this.fechaDentroDeMembresia(nueva)){
      this.errorReprogramacionReserva='La fecha debe estar dentro de tu membresía vigente.';
      return;
    }
    const id=Number(reserva.id_reserva);
    this.reservaReprogramandoId=id;
    this.errorReprogramacionReserva='';
    this.api.reprogramarReserva(id,nueva).subscribe({
      next:r=>{
        this.reservaReprogramandoId=0;
        this.cerrarReprogramacionReserva();
        this.ok(r?.mensaje || 'Reserva reprogramada');
        this.filtroReservasPortal='proximas';
        this.sincronizarDatosCliente(false);
      },
      error:e=>{
        this.reservaReprogramandoId=0;
        this.errorReprogramacionReserva=this.errorApi(e);
      }
    });
  }

  cerrarReprogramacionReserva():void{
    if(this.reservaReprogramandoId)return;
    ++this.idConsultaReprogramacionReserva;
    this.reservaReprogramacionPendiente=null;
    this.fechasReprogramacionReserva=[];
    this.fechaReprogramacionElegida='';
    this.errorReprogramacionReserva='';
    this.cargandoReprogramacionReserva=false;
  }

  solicitarCancelarReserva(r:any):void{
    if(this.reservaCancelandoId || !Number(r?.id_reserva))return;
    if(!['Reservada','Confirmada'].includes(String(r?.estado||'')))return;
    this.error='';
    this.reservaCancelacionPendiente=r;
    setTimeout(()=>{
      if(this.reservaCancelacionPendiente===r){
        document.querySelector<HTMLElement>('.mg-cancel-dialog')?.focus();
      }
    },0);
  }
  cerrarCancelacionReserva():void{
    if(this.reservaCancelandoId)return;
    this.reservaCancelacionPendiente=null;
    this.error='';
  }
  confirmarCancelacionReserva():void{
    const r=this.reservaCancelacionPendiente;
    if(!r || this.reservaCancelandoId)return;
    this.cancelarReserva(r);
  }
  cancelarReserva(r:any):void{
    if(this.reservaCancelandoId || !Number(r?.id_reserva))return;
    this.reservaCancelandoId=Number(r.id_reserva);
    this.error='';
    this.api.cancelarReserva(r.id_reserva).subscribe({
      next:x=>{
        this.reservaCancelandoId=0;
        this.reservaCancelacionPendiente=null;
        this.ok(x?.mensaje||'Reserva cancelada');
        this.sincronizarDatosCliente(false);
      },
      error:e=>{
        this.reservaCancelandoId=0;
        this.error=this.errorApi(e);
      }
    });
  }
  cargarReservas(){
    this.api.reservasCliente().subscribe({
      next:r=>this.reservas=r,
      error:e=>this.error=this.errorApi(e)
    });
  }
  get ultimaBoletaBarcode():string{
    const codigo=String(this.ultimaBoleta?.codigo_barras||'').trim();
    return codigo ? code128DataUri(codigo,{height:54,module:2,quiet:12,text:true}) : '';
  }

  comprarMembresia(){
    if(this.procesandoCompra)return;
    const plan=this.planPagoSeleccionado;
    if(!plan){
      this.error='Selecciona una membresía disponible.';
      return;
    }
    this.procesandoCompra=true;
    this.error='';
    this.api.checkoutMembresiaMercadoPago({
      id_membresia:Number(plan.id_membresia),
      fecha_inicio:String(this.pagoForm.fecha_inicio||this.fechaMinimaPago)
    }).subscribe({
      next:r=>{
        const url=String(r?.url_pago||'');
        let destino:URL|null=null;
        try{destino=new URL(url);}catch{}
        const host=destino?.hostname.toLowerCase()||'';
        if(destino?.protocol==='https:' &&
            (host==='mercadopago.com' || host==='mercadopago.com.pe' ||
              host.endsWith('.mercadopago.com') || host.endsWith('.mercadopago.com.pe'))){
          window.location.assign(destino.href);
          return;
        }
        this.procesandoCompra=false;
        this.error='No se recibió el enlace oficial de Mercado Pago. No se realizó ningún cobro.';
      },
      error:e=>{
        this.procesandoCompra=false;
        this.error=this.errorApi(e);
      }
    });
  }
  usarPagoPendiente(p:any){
    if(this.procesandoCompra || !p || p.estado_pago!=='Pendiente')return;
    const idPlan=Number(
      p?.cliente_membresia?.membresia?.id_membresia||
      p?.cliente_membresia?.id_membresia||
      0
    );
    if(!this.planesRenovacion.some((plan:any)=>Number(plan.id_membresia)===idPlan)){
      this.error='La membresía de este pago pendiente ya no está disponible. Consulta al administrador.';
      return;
    }
    const metodos=['Yape','Plin','Transferencia','Tarjeta','Efectivo'];
    const metodo=String(p?.metodo_pago||'').trim();
    if(!metodos.includes(metodo) || metodo==='Efectivo'){
      this.error='Este pago pendiente no se puede completar desde este formulario. Consulta en recepción.';
      return;
    }
    // Recuperar también el método original: reutilizar otro método crea una
    // solicitud distinta y puede confundir el número de operación.
    this.pagoForm={
      ...this.pagoForm,
      id_membresia:idPlan,
      metodo_pago:metodo,
      numero_operacion:String(p?.numero_operacion||'')
    };
    this.error='';
    this.toast='✓ Solicitud recuperada. Verifica el número de operación antes de confirmar.';
    setTimeout(()=>this.toast='',2600);
    setTimeout(()=>{
      document.querySelector('.membership-checkout-card')?.scrollIntoView({behavior:'smooth',block:'start'});
    },0);
  }
  cancelarSolicitudPago(p:any){
    if(this.cancelandoSolicitudPagoId || !p?.id_pago || p.estado_pago!=='Pendiente')return;
    if(!confirm('¿Cancelar esta solicitud de pago pendiente?'))return;
    this.cancelandoSolicitudPagoId=Number(p.id_pago);
    this.api.cancelarSolicitudPago(Number(p.id_pago)).subscribe({
      next:r=>{this.cancelandoSolicitudPagoId=0;this.ok(r.mensaje||'Registro cancelado');this.sincronizarDatosCliente(false);},
      error:e=>{this.cancelandoSolicitudPagoId=0;this.error=this.errorApi(e);}
    });
  }
  qrOriginalBoleta(c:any): string|null {
    // Mostrar exclusivamente el texto QR recibido del emisor electrónico.
    if(!c?.comprobante_electronico || !c?.qr_texto) return null;
    return this.imagenQrEmitido(c.qr_texto);
  }
  private ultimoQr: { texto:string; imagen:string|null } | null = null;
  private imagenQrEmitido(texto:string):string|null {
    if (!texto) return null;
    if (this.ultimoQr?.texto === texto) return this.ultimoQr.imagen;
    const svg = imprimirQrFiscal(texto);
    const imagen = svg ? 'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) : null;
    this.ultimoQr = {texto, imagen};
    return imagen;
  }

  imprimirBoleta(c:any){
    if(!c)return;

    const empresa=c?.empresa||{};
    const periodoInicio=c?.periodo?.inicio||c?.periodo?.fecha_inicio||'-';
    const periodoFin=c?.periodo?.fin||c?.periodo?.fecha_fin||'-';
    const esCpe=c?.comprobante_electronico===true && ['01','03'].includes(String(c?.tipo_documento||''))
      && ['ACEPTADA','INFORMADA'].includes(String(c?.estado_sunat||''));
    if (!esCpe) {
      this.error = 'La boleta de venta electrónica todavía no está emitida ni vinculada por el emisor autorizado. Consulta en recepción.';
      return;
    }
    const numero=String(c?.numero_comprobante||('PG-'+String(c?.id_pago||'')));
    const monto=Math.max(0,Number(c?.monto||0));
    const gravado=esCpe ? Number(c?.operaciones_gravadas ?? 0) : monto/1.18;
    const igv=esCpe ? Number(c?.igv ?? 0) : monto-gravado;
    const exonerado=esCpe ? Number(c?.operaciones_exoneradas ?? 0) : 0;
    const inafecto=esCpe ? Number(c?.operaciones_inafectas ?? 0) : 0;

    const entidades:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'};
    const safe=(v:any)=>String(v??'').replace(/[&<>"']/g,(m:string)=>entidades[m]||m);

    const fechaRaw=String((esCpe && c?.fecha_emision) || c?.fecha || c?.fecha_pago || '');
    let fechaTexto=fechaRaw||'-';
    let horaTexto='-';
    if(fechaRaw){
      const d=parseLocalDate(fechaRaw);
      if(d){
        fechaTexto=d.toLocaleDateString('es-PE',{day:'2-digit',month:'2-digit',year:'numeric'});
        horaTexto=d.toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'});
      }
    }

    const unidades=[
      '', 'UNO','DOS','TRES','CUATRO','CINCO','SEIS','SIETE','OCHO','NUEVE',
      'DIEZ','ONCE','DOCE','TRECE','CATORCE','QUINCE','DIECISÉIS','DIECISIETE','DIECIOCHO','DIECINUEVE','VEINTE'
    ];
    const decenas=['','','VEINTE','TREINTA','CUARENTA','CINCUENTA','SESENTA','SETENTA','OCHENTA','NOVENTA'];
    const centenas=['','CIENTO','DOSCIENTOS','TRESCIENTOS','CUATROCIENTOS','QUINIENTOS','SEISCIENTOS','SETECIENTOS','OCHOCIENTOS','NOVECIENTOS'];
    const enteroLetras=(n:number):string=>{
      n=Math.max(0,Math.floor(n));
      if(n===0)return 'CERO';
      if(n===100)return 'CIEN';
      if(n<21)return unidades[n];
      if(n<30)return 'VEINTI'+unidades[n-20];
      if(n<100){
        const d=Math.floor(n/10),u=n%10;
        return decenas[d]+(u?' Y '+unidades[u]:'');
      }
      if(n<1000){
        const cen=Math.floor(n/100),r=n%100;
        return centenas[cen]+(r?' '+enteroLetras(r):'');
      }
      if(n<1000000){
        const miles=Math.floor(n/1000),r=n%1000;
        const pref=miles===1?'MIL':enteroLetras(miles)+' MIL';
        return pref+(r?' '+enteroLetras(r):'');
      }
      return String(n);
    };

    const centimos=Math.round((monto-Math.floor(monto))*100);
    const montoLetras=enteroLetras(Math.floor(monto))+' CON '+String(centimos).padStart(2,'0')+'/100 SOLES';

    const ruc=String(empresa.ruc||'').trim();
    const rucValido=/^\d{11}$/.test(ruc);
    // Un RUC registrado NO demuestra que SUNAT haya aceptado un CPE.
    const documentoTitulo=esCpe
      ? (c?.tipo_documento==='01' ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA')
      : 'CONSTANCIA DE PAGO';

    const qrContenido=[
      'MALLQUI GYM',
      'COMPROBANTE '+numero,
      'DNI '+String(c?.dni||''),
      'FECHA '+fechaTexto,
      'TOTAL '+monto.toFixed(2),
      'OPERACION '+String(c?.numero_operacion||'')
    ].join('|');
    // Código de barras Data URI generado localmente: funciona también sin Internet.
    const codigoLocal=code128DataUri(qrContenido,{height:72,module:2,quiet:12,text:false});

    const html=`<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>${safe(numero)} - Mallqui Gym</title>
<style>
  @page{size:A4 portrait;margin:8mm}
  *{box-sizing:border-box}
  html,body{margin:0;padding:0;background:#fff;color:#000}
  body{
    font-family:"Courier New",Courier,monospace;
    font-size:11px;
    line-height:1.25;
    -webkit-print-color-adjust:exact;
    print-color-adjust:exact;
  }
  .ticket{
    width:104mm;
    margin:0 auto;
    padding:4mm 5mm 6mm;
    background:#fff;
  }
  .center{text-align:center}
  .empresa{
    font-size:15px;
    font-weight:900;
    line-height:1.08;
    text-transform:uppercase;
  }
  .empresa-sub{
    margin-top:2px;
    font-size:10px;
    font-weight:700;
    line-height:1.2;
    text-transform:uppercase;
  }
  .ruc{
    margin-top:3px;
    font-size:11px;
    font-weight:900;
  }
  .contacto{
    margin-top:2px;
    font-size:9px;
    line-height:1.25;
  }
  .doc-title{
    margin-top:7px;
    font-size:12px;
    font-weight:900;
    text-transform:uppercase;
  }
  .numero{
    margin-top:2px;
    font-size:12px;
    font-weight:900;
  }
  .buyer{
    margin-top:9px;
    font-size:10px;
    line-height:1.45;
  }
  .buyer b{
    font-size:11px;
    font-weight:900;
  }
  .row{
    display:grid;
    grid-template-columns:42mm 1fr;
    gap:3mm;
    margin-top:2px;
  }
  .label{font-weight:900}
  .sep{
    border-top:1px solid #000;
    margin:8px 0 6px;
  }
  table{
    width:100%;
    border-collapse:collapse;
    table-layout:fixed;
  }
  thead{
    border-top:1px solid #000;
    border-bottom:1px solid #000;
  }
  th{
    padding:5px 2px;
    font-size:9px;
    font-weight:900;
    text-align:left;
  }
  td{
    padding:6px 2px;
    font-size:9px;
    vertical-align:top;
  }
  .cant{width:12%}
  .descripcion{width:50%}
  .pu{width:18%;text-align:right}
  .totalcol{width:20%;text-align:right}
  .desc-main{font-weight:900}
  .desc-sub{
    display:block;
    margin-top:2px;
    font-size:8px;
    line-height:1.25;
  }
  .totals{
    margin-top:8px;
    border-top:1px solid #000;
    border-bottom:1px solid #000;
    padding:5px 0;
  }
  .total-line{
    display:grid;
    grid-template-columns:1fr 13mm 23mm;
    gap:2mm;
    align-items:center;
    padding:2px 0;
    font-size:11px;
    font-weight:900;
  }
  .total-line span:nth-child(2),
  .total-line span:nth-child(3){text-align:right}
  .importe{
    margin-top:7px;
    font-size:10px;
    font-weight:900;
  }
  .detalle{
    margin-top:6px;
    font-size:9px;
    line-height:1.35;
  }
  .detalle b{font-weight:900}
  .footer{
    margin-top:8px;
    padding-top:6px;
    border-top:1px solid #000;
    text-align:center;
    font-size:8px;
    line-height:1.35;
  }
  .qr{
    margin-top:7px;
    text-align:center;
    min-height:48mm;
  }
  .qr img{
    width:82mm;
    max-width:100%;
    height:24mm;
    object-fit:contain;
    image-rendering:pixelated;
  }
  .qr-fallback{
    margin-top:4px;
    font-size:7px;
    word-break:break-all;
  }
  .nota-legal{
    margin-top:5px;
    font-size:7px;
    line-height:1.25;
    font-weight:700;
  }
  @media print{
    html,body{width:auto!important;min-width:0!important;background:#fff!important}
    .ticket{
      width:104mm!important;
      max-width:104mm!important;
      margin:0 auto!important;
      padding:0!important;
    }
  }
</style>
</head>
<body>
<section class="ticket">
  <header class="center">
    <div class="empresa">${safe(empresa.nombre||'MALLQUI GYM')}</div>
    <div class="empresa-sub">${safe(empresa.direccion||'JR. LOS LAURELES MZ 17 LT 18')}<br>PUCALLPA - UCAYALI - PERÚ</div>
    ${rucValido ? '<div class="ruc">RUC '+safe(ruc)+'</div>' : ''}
    <div class="contacto">
      ${empresa.telefono ? 'TELÉFONO '+safe(empresa.telefono) : 'TELÉFONO 939398148'}
      ${empresa.correo ? '<br>'+safe(empresa.correo) : ''}
    </div>
    <div class="doc-title">${safe(documentoTitulo)}</div>
    <div class="numero">${safe(numero)}</div>
  </header>

  <section class="buyer">
    <b>ADQUIRIENTE</b>
    <div><span class="label">${esCpe && c?.tipo_documento==='01' ? 'RUC:' : 'DNI:'}</span> ${safe(c?.dni||'-')}</div>
    <div><span class="label">NOMBRE:</span> ${safe(c?.cliente||'-')}</div>
    <div><span class="label">FECHA EMISIÓN:</span> ${safe(fechaTexto)} &nbsp; ${safe(horaTexto)}</div>
    <div><span class="label">VIGENCIA HASTA:</span> ${safe(periodoFin)}</div>
    <div><span class="label">MONEDA:</span> SOLES</div>
    <div><span class="label">IGV:</span> 18.00 %</div>
  </section>

  <div class="sep"></div>

  <table>
    <thead>
      <tr>
        <th class="cant">[ CANT. ]</th>
        <th class="descripcion">DESCRIPCIÓN</th>
        <th class="pu">P/U</th>
        <th class="totalcol">TOTAL</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="cant">[ 1 ]</td>
        <td class="descripcion">
          <span class="desc-main">MEMBRESÍA ${safe(c?.membresia||'MALLQUI GYM')}</span>
          <span class="desc-sub">Servicio de gimnasio</span>
          <span class="desc-sub">Periodo: ${safe(periodoInicio)} al ${safe(periodoFin)}</span>
          <span class="desc-sub">Código: ${safe(String(c?.id_pago||numero).replace(/\D/g,'').slice(-12)||'-')}</span>
        </td>
        <td class="pu">${monto.toFixed(2)}</td>
        <td class="totalcol">${monto.toFixed(2)}</td>
      </tr>
    </tbody>
  </table>

  <section class="totals">
    <div class="total-line"><span>GRAVADA</span><span>S/</span><span>${gravado.toFixed(2)}</span></div>
    <div class="total-line"><span>IGV</span><span>S/</span><span>${igv.toFixed(2)}</span></div>
    ${exonerado ? '<div class="total-line"><span>EXONERADA</span><span>S/</span><span>'+exonerado.toFixed(2)+'</span></div>' : ''}
    ${inafecto ? '<div class="total-line"><span>INAFECTA</span><span>S/</span><span>'+inafecto.toFixed(2)+'</span></div>' : ''}
    <div class="total-line"><span>TOTAL</span><span>S/</span><span>${monto.toFixed(2)}</span></div>
  </section>

  <div class="importe">IMPORTE EN LETRAS: ${safe(montoLetras)}</div>

  <section class="detalle">
    <div><b>FORMA DE PAGO:</b> ${safe(c?.metodo_pago||'CONTADO')}</div>
    <div><b>COND. VENTA:</b> CONTADO</div>
    <div><b>N° OPERACIÓN:</b> ${safe(c?.numero_operacion||'-')}</div>
    <div><b>OBSERVACIONES:</b> MEMBRESÍA REGISTRADA EN MALLQUI GYM.</div>
  </section>

  <footer class="footer">
    Representación impresa de ${safe(documentoTitulo)}.
    ${esCpe
      ? '<div class="nota-legal">CPE vinculado al emisor: '+safe(c?.estado_sunat||'')+
        ' · CDR: '+safe(c?.cdr_codigo||'-')+
        '. Consulta su validez en el portal SUNAT con RUC, serie, número, fecha e importe.</div>'+
        imprimirQrFiscal(c?.qr_texto)+
        '<div class="nota-legal"><a href="https://ww3.sunat.gob.pe/ol-ti-itconsvalicpe/ConsValiCpe.htm">Consultar validez en SUNAT</a></div>'
      : '<div class="qr"><img src="'+safe(codigoLocal)+'" alt="Identificador interno del pago">'+
        '<div class="qr-fallback">Referencia interna: '+safe(numero)+'</div></div>'+
        '<div class="nota-legal">Documento de pago interno. Solicita la factura o boleta electrónica emitida en recepción.</div>'}
  </footer>
</section>

<script>
  window.addEventListener('load',function(){
    setTimeout(function(){window.print();},700);
  });
<\/script>
</body>
</html>`;

    const w=window.open('','_blank');
    if(w){w.document.write(html);w.document.close();}
  }

  comprobante(p:any){
    this.api.comprobantePagoCliente(p.id_pago).subscribe({
      next:r=>this.imprimirBoleta(r.comprobante),
      error:e=>this.error=this.errorApi(e)
    });
  }
  cerrarSesion(){
    this.mobileMenuAbierto=false;
    this.cerrarTodasAlSalir=false;
    this.confirmandoSalida=true;
  }
  confirmarCierreSesion(){
    if (!this.confirmandoSalida || this.saliendo) return;
    this.saliendo=true;
    const peticion=this.cerrarTodasAlSalir ? this.auth.logoutTodos() : this.auth.logout();
    peticion.subscribe({
      next:()=>{this.auth.limpiarSesion();void this.router.navigate(['/login']);},
      error:()=>{
        // Incluso si el servidor no responde, la sesión local debe finalizar.
        this.auth.limpiarSesion();
        void this.router.navigate(['/login']);
      }
    });
  }
  ok(m:string){this.error='';this.toast='✓ '+m;setTimeout(()=>this.toast='',2600);}
  errorApi(e:any):string{
    if(e?.status===0)return 'No hay conexión con Laravel. Comprueba que esté encendido y vuelve a intentar.';
    const errores=e?.error?.errors;
    const primero=errores ? Object.values(errores)[0] : null;
    const crudo=Array.isArray(primero) ? String(primero[0]||'')
      : String(e?.error?.mensaje||e?.error?.message||e?.error?.error||e?.message||'No se pudo completar la operación.');
    if(/has already been taken/i.test(crudo)) return 'Este dato ya existe en la base de datos. Ingresa uno diferente.';
    if(/field is required/i.test(crudo)) return 'Completa los campos obligatorios antes de guardar.';
    if(/must be a valid email/i.test(crudo)) return 'Ingresa una dirección de correo válida.';
    if(e?.status>=500){
      const mensaje=String(e?.error?.mensaje||'').trim();
      // Mantener diagnósticos de negocio legibles sin exponer SQL o trazas.
      if(mensaje && mensaje.length<240 && !/SQLSTATE|SQL syntax|QueryException|stack trace|select \*|insert into|update [\w]+ set/i.test(mensaje)) return mensaje;
      return 'Laravel no pudo completar la operación. Verifica la conexión y las tablas de MySQL.';
    }
    return crudo;
  }
}

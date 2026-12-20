import { imprimirQrFiscal } from '../../../shared/boleta-qr';
import { SunatEmisionComponent } from './sunat-emision.component';
import { Component, HostListener, Input, OnDestroy, OnInit, Optional, ViewChild, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminApiService } from './admin-api.service';
import { AuthService } from './auth.service';
import { ProductosComponent } from './pages/productos/productos';
import { AdminClienteFichaComponent } from './admin-cliente-ficha.component';
import { AdminComunicacionComponent } from './admin-comunicacion.component';
import { AdminGymSuiteComponent } from './admin-gym-suite.component';
import { AdminApplicationsComponent } from './admin-applications.component';
import { AdminDashboardToolsComponent } from './admin-dashboard-tools.component';
import { AdminEstadisticasFigmaComponent } from './admin-estadisticas-figma.component';
import { catchError, forkJoin, of, Subscription, switchMap, tap, timeout } from 'rxjs';

@Component({
  selector: 'app-admin-integrado',
  standalone: true,
  imports: [CommonModule, FormsModule, SunatEmisionComponent, ProductosComponent, AdminComunicacionComponent, AdminClienteFichaComponent, AdminGymSuiteComponent, AdminApplicationsComponent, AdminDashboardToolsComponent, AdminEstadisticasFigmaComponent],
  styleUrls: ['../mallqui-admin.css', '../ui-readable.css', './styles/admin-live.css', '../crossfit-final.css', './styles/admin-dashboard-polish.css', './styles/admin-dashboard-premium.css', './styles/admin-mantis-interactions.css', './styles/admin-dashboard-refined.css', './styles/admin-mantis-reference.css', './styles/admin-efsrt-validation.css', './styles/admin-mallqui-original-palette.css', './styles/admin-claridad.css', './styles/admin-efsrt-simplificado.css', './styles/admin-navegacion-clara.css', './styles/admin-usabilidad.css', './styles/admin-ux-claridad-final.css', './styles/admin-auditoria-practica.css', './styles/admin-pasos-faciles.css', './styles/admin-experiencia-amigable.css', './styles/admin-carbon-premium.css', './styles/admin-reservas-claras.css', './styles/admin-ui-product-finish.css', './styles/admin-mobile-topbar.css', './styles/admin-identidad-premium-real.css', './styles/admin-diseno-referencia-vigorlook.css', './styles/admin-vigorlook-sistema-unificado.css', './styles/admin-navegacion-interior-editorial.css', './styles/admin-menu-logout-premium-final.css', './styles/admin-notificaciones-vigorlook-premium.css', './styles/admin-cinco-modulos-refinados.css', './styles/admin-gymdash-figma-2026.css', './styles/admin-gymdash-layout-final.css', './styles/admin-gymdash-fidelidad-final.css', './styles/admin-gymdash-captura-exacta.css', './styles/admin-gymdash-usuarios-cards.css', './styles/admin-gymdash-menu-botones.css', './styles/admin-gymdash-config-fiel.css', './styles/admin-rutinas-figma-fiel.css', './styles/admin-usuarios-figma-fiel.css', './styles/admin-ejercicios-modal-figma.css', './styles/admin-gymdash-menu-colapsable.css', './styles/admin-gymdash-cuenta-final.css', './styles/admin-mobile-responsive-final-2026.css', './styles/admin-gymdash-productos-final.css', './styles/admin-mobile-cards-readable-2026.css', './styles/admin-entradas-suaves-2026.css', './styles/admin-ventas-productos-figma-final-2026.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
  <div id="mallqui-gymdash-reference" class="admin-shell admin-home-redesign mg-admin-studio mg-admin-vigorlook" [class.admin-sidebar-collapsed]="sidebarCerrado" [class.mg-mantis-collapsed]="sidebarCerrado" [class.mg-mantis-dark]="modoDashboard==='oscuro'" [class.mg-mantis-compact]="densidadDashboard==='compacta'" [class.mg-gymdash-home]="seccion==='dashboard'" [class.gd-members-screen]="seccion==='clientes'" [class.gd-figma-primary]="gdVistaFigmaPrincipal" [class.gd-products-screen]="seccion==='productos'">
    <header class="mg-current-topbar">
      <div class="mg-mantis-identity">
        <button type="button" class="mg-mantis-icon-button mg-mantis-nav-toggle" (click)="toggleSidebar()"
          [attr.aria-label]="sidebarCerrado ? 'Expandir menú' : 'Contraer menú'" [attr.title]="sidebarCerrado ? 'Expandir menú' : 'Contraer menú'">☰</button>
        <div class="mg-top-greeting">
          <h1>{{seccion==='dashboard' ? 'Panel de Control' : tituloActual}}</h1>
          <span>{{fechaDashboard}}</span>
        </div>
      </div>

      <div class="mg-mantis-search-wrap">
        <label class="admin-wix-search">
          <span>⌕</span>
          <input type="text" [(ngModel)]="busquedaAdmin"
            (input)="abrirBuscadorMantis()"
            (keydown.enter)="buscarEnPanel(); cerrarMenusMantis()"
            placeholder="¿Qué necesitas hacer? Ej.: inventario" aria-label="Buscar módulo del panel"
            autocomplete="off">
          <kbd>↵</kbd>
        </label>
        <div *ngIf="busquedaAbierta && busquedaAdmin.trim().length > 0" class="mg-mantis-search-results" role="listbox" aria-label="Módulos disponibles">
          <div class="mg-mantis-dropdown-title">ACCESO RÁPIDO</div>
          <button type="button" *ngFor="let modulo of accesosRapidosDashboard" (click)="irAAccesoRapido(modulo.id)"
            role="option" [attr.aria-selected]="seccion===modulo.id">
            <span>↗</span><strong>{{modulo.nombre}}</strong><small>Abrir módulo</small>
          </button>
          <p *ngIf="!accesosRapidosDashboard.length">No hay coincidencias. Prueba con socios, pagos, inventario o reservas.</p>
        </div>
      </div>

      <div class="mg-mantis-top-actions">
        <button type="button" class="mg-mantis-icon-button" (click)="actualizarSegcionActual()"
          [disabled]="actualizandoDatos" aria-label="Actualizar módulo actual" title="Actualizar el módulo que estás viendo">↻</button>
        <button type="button" class="mg-mantis-icon-button mg-mantis-bell"
          (click)="alternarAlertasMantis()" [attr.aria-expanded]="avisosAbiertos"
          aria-label="Notificaciones y pendientes" title="Notificaciones">
          <svg class="mg-notification-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/>
            <path d="M10 21h4"/>
          </svg>
          <i *ngIf="totalAlertasDashboard()>0"></i>
        </button>
        <button type="button" class="mg-mantis-profile-button"
          (click)="alternarPerfilMantis()" [attr.aria-expanded]="perfilAbiertoMantis"
          aria-label="Opciones de mi cuenta" title="Opciones de mi cuenta">
          <span class="gd-user-avatar" aria-hidden="true">{{gdInicialesCuenta}}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <circle cx="12" cy="8" r="3.3"/><path d="M5 20v-1.5a7 7 0 0 1 14 0V20"/>
          </svg>
          <span class="gd-profile-fullname">{{gdNombreCuenta}}</span>
          <span class="gd-account-chevron" aria-hidden="true">⌄</span>
        </button>
        <button type="button" class="mg-mantis-icon-button mg-mantis-exit-button"
          (click)="cerrarSesion()" [disabled]="saliendo || confirmandoSalida"
          aria-label="Cerrar sesión" title="Cerrar sesión">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/>
            <path d="M14 16l4-4-4-4M8 12h10"/>
          </svg>
        </button>
      </div>

      <div *ngIf="avisosAbiertos" class="mg-mantis-dropdown mg-mantis-alerts" role="region" aria-label="Notificaciones">
        <div class="mg-mantis-dropdown-heading">
          <div class="mg-vigor-alert-heading-copy">
            <span class="mg-vigor-alert-eyebrow">CENTRO DE AVISOS</span>
            <strong>Notificaciones</strong>
          </div>
          <div class="mg-vigor-alert-heading-actions">
            <span *ngIf="totalAlertasDashboard()>0" class="mg-vigor-alert-total" aria-label="Pendientes">{{totalAlertasDashboard()}}</span>
            <button type="button" class="mg-vigor-alert-close" (click)="cerrarMenusMantis()" aria-label="Cerrar notificaciones">×</button>
          </div>
        </div>
        <div class="mg-admin-payment-alerts" *ngIf="notificacionesPagosRealizados.length" aria-label="Pagos confirmados de clientes">
          <strong class="mg-admin-payment-alerts-title">PAGOS RECIBIDOS</strong>
          <button type="button" class="mg-admin-payment-alert" *ngFor="let aviso of notificacionesPagosRealizados.slice(0,8)"
                  (click)="irAAccesoRapido(aviso.destino)">
            <span class="mg-admin-payment-alert-icon" aria-hidden="true">S/</span>
            <span class="mg-admin-payment-alert-content">
              <strong>{{aviso.cliente}} realizó un pago</strong>
              <small>{{aviso.concepto}} · S/ {{aviso.monto | number:'1.2-2'}}</small>
              <small>{{aviso.fecha | date:'dd/MM/yyyy HH:mm'}}</small>
            </span>
            <span class="mg-admin-payment-alert-unread" *ngIf="!pagosNotificadosVistos.has(aviso.id)" aria-label="Nuevo"></span>
          </button>
        </div>
        <div *ngIf="alertasRapidasDashboard.length" class="mg-vigor-alert-list">
          <button type="button" class="mg-vigor-alert-item" *ngFor="let aviso of alertasRapidasDashboard" (click)="irAAccesoRapido(aviso.id)">
            <span class="mg-mantis-alert-icon" aria-hidden="true">{{aviso.icono}}</span>
            <span class="mg-vigor-alert-item-copy">
              <strong>{{aviso.nombre}}</strong>
              <small>{{aviso.cantidad}} {{aviso.cantidad===1 ? 'pendiente' : 'pendientes'}}</small>
            </span>
            <span class="mg-vigor-alert-arrow" aria-hidden="true">›</span>
          </button>
        </div>
        <p *ngIf="!alertasRapidasDashboard.length && !notificacionesPagosRealizados.length" class="mg-mantis-no-alerts">No tienes avisos registrados.</p>
      </div>

      <div *ngIf="perfilAbiertoMantis" class="mg-mantis-dropdown mg-mantis-profile-dropdown gd-account-final" role="region" aria-label="Opciones de mi cuenta">
        <div class="mg-mantis-dropdown-heading">
          <strong>Mi cuenta</strong>
          <button type="button" (click)="cerrarMenusMantis()" aria-label="Cerrar perfil">×</button>
        </div>
        <p class="mg-mantis-dropdown-subtitle">{{gdNombreCuenta}} · Administrador</p>
        <button type="button" class="gd-account-action" (click)="irAAccesoRapido('configuracion')"><span class="gd-account-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2m4 0h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg></span><span>Ajustes del gimnasio</span></button>
        <button type="button" class="gd-account-action" (click)="gdAbrirSeguridadCuenta()"><span class="gd-account-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg></span><span>Cambiar contraseña y permisos</span></button>
        <button type="button" class="gd-account-action" (click)="gdAbrirHerramientasAvanzadas()"><span class="gd-account-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M4 7h7M17 7h3M4 17h3M13 17h7"/><circle cx="14" cy="7" r="3"/><circle cx="10" cy="17" r="3"/></svg></span><span>Herramientas y diagnóstico avanzados</span></button>
        <button type="button" class="gd-account-action" (click)="actualizarSegcionActual(); cerrarMenusMantis()"><span class="gd-account-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.9-4"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.9 4"/><path d="M20 20v-5h-5"/></svg></span><span>Actualizar pantalla</span></button>
        <button type="button" class="gd-account-action gd-account-logout" (click)="cerrarMenusMantis(); cerrarSesion()"><span class="gd-account-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg></span><span>Cerrar sesión</span></button>
      </div>
    </header>

    <div *ngIf="confirmandoSalida" class="mallqui-logout-overlay" role="presentation">
      <section class="mallqui-logout-dialog" role="dialog" aria-modal="true"
               aria-labelledby="mallqui-logout-titulo" aria-describedby="mallqui-logout-descripcion"
               tabindex="-1" (keydown.escape)="!saliendo && (confirmandoSalida=false)">
        <div class="mallqui-logout-icon" aria-hidden="true"><svg class="mallqui-exit-door-svg" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M12.5 3.5H19a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-6.5"/><path d="M3.5 12h12"/><path d="m10.5 7 5 5-5 5"/></svg></div>
        <h2 id="mallqui-logout-titulo">¿Estás seguro de que quieres cerrar sesión?</h2>
        <p id="mallqui-logout-descripcion">Tendrás que iniciar sesión nuevamente para continuar.</p>
        <div class="mallqui-logout-buttons">
          <button type="button" class="mallqui-logout-cancel" [disabled]="saliendo" (click)="confirmandoSalida=false">Cancelar</button>
          <button type="button" class="mallqui-logout-accept" [disabled]="saliendo" (click)="confirmarCierreSesion()"><svg class="mallqui-logout-button-door" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 3.5H19a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-6.5"/><path d="M3.5 12h12"/><path d="m10.5 7 5 5-5 5"/></svg>{{saliendo ? 'Cerrando sesión...' : 'Sí, cerrar sesión'}}</button>
        </div>
      </section>
    </div>
    <button *ngIf="busquedaAbierta || avisosAbiertos || perfilAbiertoMantis" type="button"
      class="mg-mantis-dismiss" aria-label="Cerrar desplegables" (click)="cerrarMenusMantis()"></button>

    <div *ngIf="personalizadorAbierto" class="mg-mantis-drawer-overlay">
      <button type="button" class="mg-mantis-drawer-backdrop" (click)="personalizadorAbierto=false" aria-label="Cerrar personalizador"></button>
      <aside class="mg-mantis-drawer" role="dialog" aria-modal="true" aria-label="Personalizar dashboard">
        <header>
          <div><small>APARIENCIA</small><h2>Personalizar panel</h2><p>Los cambios se guardan en este navegador.</p></div>
          <button type="button" (click)="personalizadorAbierto=false" aria-label="Cerrar personalizador">×</button>
        </header>
        <section>
          <h3>Tema</h3>
          <div class="mg-mantis-setting-row">
            <button type="button" [class.active]="modoDashboard==='claro'" (click)="guardarAparienciaMantis('tema','claro')">☀ Claro</button>
            <button type="button" [class.active]="modoDashboard==='oscuro'" (click)="guardarAparienciaMantis('tema','oscuro')">☾ Oscuro</button>
          </div>
        </section>
        <section>
          <h3>Identidad visual</h3>
          <p class="mg-mantis-palette-note">Negro, gris plomo y blanco · Mallqui Gym</p>
        </section>
        <section>
          <h3>Espaciado</h3>
          <div class="mg-mantis-setting-row">
            <button type="button" [class.active]="densidadDashboard==='normal'" (click)="guardarAparienciaMantis('densidad','normal')">Cómodo</button>
            <button type="button" [class.active]="densidadDashboard==='compacta'" (click)="guardarAparienciaMantis('densidad','compacta')">Compacto</button>
          </div>
        </section>
        <section>
          <h3>Menú lateral</h3>
          <button type="button" class="mg-mantis-setting-wide" (click)="toggleSidebar()">{{sidebarCerrado ? 'Expandir menú' : 'Contraer menú'}}</button>
        </section>
        <footer><button type="button" (click)="restablecerAparienciaMantis()">Restablecer apariencia</button></footer>
      </aside>
    </div>
    <button type="button" class="mg-mobile-navigation-backdrop"
      *ngIf="!sidebarCerrado" (click)="toggleSidebar()"
      aria-label="Cerrar menú de navegación y volver al contenido"></button>
    <aside class="mg-current-sidebar" id="mallqui-admin-menu">
      <div class="mg-brand" aria-label="Mallqui Gym, panel de administración">
        <img class="mg-brand-logo" src="/assets/mallqui-logo.svg" alt="" width="44" height="44">
        <span class="gd-plain-brand">Mallqui Gym</span>
        <button type="button" class="gd-sidebar-close" [attr.aria-expanded]="!sidebarCerrado" [attr.aria-label]="sidebarCerrado ? 'Expandir menú' : 'Contraer menú'" [attr.title]="sidebarCerrado ? 'Expandir menú' : 'Contraer menú'" (click)="toggleSidebar()">{{sidebarCerrado ? '☰' : '×'}}</button>
      </div>

      <nav class="admin-main-nav mg-clear-navigation mg-focus-sidebar gd-figma-nav" aria-label="Menú principal de Mallqui Gym">
        <button type="button" *ngFor="let item of gdMenuPrincipal" class="mg-focus-nav-button"
          [class.active]="seccion===item.destino" [attr.aria-current]="seccion===item.destino?'page':null"
          [attr.title]="item.ayuda" (click)="cambiarSegcion(item.destino)">
          <span class="mg-focus-nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path [attr.d]="item.icono"/>
            </svg>
          </span>
          <span>{{item.nombre}}</span>
        </button>
      </nav>

      <footer class="mg-vigor-admin-footer" aria-label="Cuenta del administrador">
        <span class="mg-vigor-admin-avatar" aria-hidden="true">{{(auth.usuario?.nombre_usuario || 'Admin').slice(0,2).toUpperCase()}}</span>
        <div class="mg-vigor-admin-account">
          <strong>{{auth.usuario?.nombre_usuario || 'Administrador'}}</strong>
          <small>Administrador</small>
        </div>
      </footer>
    </aside>

    <main class="mg-current-content">
      

      <nav class="admin-mobile-modules mg-efsrt-mobile-menu" aria-label="Acceso rápido en móvil">
        <button type="button" [class.active]="seccion==='dashboard'" (click)="cambiarSegcion('dashboard')"><span>⌂</span><b>Inicio</b></button>
        <button type="button" [class.active]="seccion==='clientes'" (click)="cambiarSegcion('clientes')"><span>♙</span><b>Socios</b></button>
        <button type="button" [class.active]="seccion==='productos'" (click)="cambiarSegcion('productos')"><span>▦</span><b>Productos</b></button>
        <button type="button" (click)="toggleSidebar()" [attr.aria-expanded]="!sidebarCerrado"><span>☰</span><b>Menú</b></button>
      </nav>

      <div class="mg-current-workspace">
      <div *ngIf="toast" class="mg-action-feedback success" role="status" aria-live="polite">{{toast}}</div>
      <div *ngIf="clienteDesactivarId !== null" class="gu-modal-overlay" (keydown.escape)="cerrarConfirmacionDesactivarCliente()">
        <section class="gu-modal" role="alertdialog" aria-modal="true" aria-labelledby="gu-desactivar-titulo" aria-describedby="gu-desactivar-mensaje">
          <header class="gu-modal-heading">
            <div><h2 id="gu-desactivar-titulo">Desactivar usuario</h2><p id="gu-desactivar-mensaje">¿Deseas desactivar este usuario? Podrás cambiar su estado después desde Editar usuario.</p></div>
            <button class="gu-close" type="button" (click)="cerrarConfirmacionDesactivarCliente()" [disabled]="clienteDesactivando" aria-label="Cerrar">×</button>
          </header>
          <footer class="gu-modal-footer">
            <button class="gu-create" type="button" (click)="confirmarDesactivarCliente()" [disabled]="clienteDesactivando">
              {{clienteDesactivando ? 'Desactivando...' : 'Desactivar usuario'}}
            </button>
            <button class="gu-cancel" type="button" (click)="cerrarConfirmacionDesactivarCliente()" [disabled]="clienteDesactivando">Cancelar</button>
          </footer>
        </section>
      </div>
      <div *ngIf="error && !clienteFormularioAbierto && !(seccion==='reservas' && reservaError) && !(seccion==='planes' && planError) && !(seccion==='dashboard' && estadoOperativoDashboard?.operativo===false && error.startsWith('No se pudieron sincronizar:'))"
           class="mg-action-feedback error" role="alert">
        <span>{{error}}</span>
        <button type="button" class="mg-feedback-close" aria-label="Cerrar mensaje de error" (click)="error=''">×</button>
        <button *ngIf="errorEsquemaMysql" class="admin-secondary" type="button"
          [disabled]="reparandoMysql" (click)="repararEsquemaMysql()">
          {{reparandoMysql ? 'Respaldando y reparando...' : 'Respaldar y reparar base de datos'}}
        </button>
      </div>

      <section class="mg-focus-taskbar mg-compact-modules mg-role-nav" *ngIf="!gdVistaFigmaPrincipal && seccion!=='productos' && seccion!=='membresias' && areaActualAdmin as area" [attr.aria-label]="'Módulos de '+area.nombre">
        <nav class="mg-focus-task-tabs" [attr.aria-label]="'Elegir tarea en '+area.nombre">
          <button type="button" *ngFor="let tarea of area.opciones"
            [class.active]="seccion===tarea.id"
            [attr.aria-current]="seccion===tarea.id ? 'page' : null"
            [attr.title]="tarea.nombre + ': ' + (guiasTareasAdmin[tarea.id] || area.ayuda)"
            (click)="cambiarSegcion(tarea.id)">
              <span *ngIf="area.id==='ventas' || area.id==='inventario'" class="gd-task-icon" aria-hidden="true">{{
                tarea.id==='ventas' ? '▤' : tarea.id==='historial-ventas' ? '▥' : tarea.id==='caja' ? '▣' : tarea.id==='gastos' ? '◷' :
                tarea.id==='productos' ? '▦' : tarea.id==='inventario' ? '◫' : tarea.id==='compras' ? '▧' : '♙'
              }}</span>
              <span class="gd-task-label">{{tarea.nombre}}</span>
            </button>
        </nav>
      </section>
      <section class="mg-role-task-guide" *ngIf="seccion!=='dashboard' && seccion!=='membresias'" aria-label="Para qué sirve esta pantalla">
        <div>
          <small class="mg-task-location">Inicio › {{areaActualAdmin?.nombre || 'Más herramientas'}} › {{tituloActual}}</small>
          <b>ESTÁS EN: {{tituloActual}}</b><p>{{guiaTareaAdmin}}</p>
        </div>
        <button *ngIf="areaActualAdmin" type="button" class="mg-task-return"
          (click)="cambiarSegcion(['usuarios','auditoria','mantenimiento-sistema','verificacion-efsrt'].includes(seccion) ? 'configuracion' : 'dashboard')">
          {{['usuarios','auditoria','mantenimiento-sistema','verificacion-efsrt'].includes(seccion) ? '← Volver a Ajustes' : '← Volver a Inicio'}}
        </button>
        <details *ngIf="pasosAdminFaciles[seccion]?.length" class="mg-role-howto">
          <summary>¿Cómo lo hago?</summary>
          <ol><li *ngFor="let paso of pasosAdminFaciles[seccion]">{{paso}}</li></ol>
        </details>
      </section>
      <section class="mg-module-shell-head" *ngIf="seccion!=='dashboard' && !areaActualAdmin && !['aplicaciones','calendario-admin','tareas-admin','tablas-admin','componentes-ui','membresias'].includes(seccion)">
        <div class="mg-module-shell-copy">
          <p>{{subtituloActual}}</p>
        </div>
        <div class="mg-module-shell-actions">
          <span class="mg-module-state" *ngIf="['configuracion','verificacion-efsrt','productos','kardex'].includes(seccion)">{{estadoModuloActual}}</span>
          <button type="button" class="mg-back-home"
            (click)="cambiarSegcion(['usuarios','auditoria','mantenimiento-sistema','verificacion-efsrt'].includes(seccion) ? 'configuracion' : 'dashboard')"
            [attr.aria-label]="['usuarios','auditoria','mantenimiento-sistema','verificacion-efsrt'].includes(seccion) ? 'Volver a configuración' : 'Volver al panel principal'">
            {{['usuarios','auditoria','mantenimiento-sistema','verificacion-efsrt'].includes(seccion) ? '← Configuración' : '← Inicio'}}
          </button>
        </div>
      </section>



      <ng-container *ngIf="seccion==='dashboard'">
        <section class="mg-dashboard mg-efsrt-dashboard" aria-label="Panel de control de Mallqui Gym">

          <!-- Un solo aviso discreto: no repetir el mismo diagnóstico en
               una etiqueta grande y otra tarjeta amarilla. La advertencia
               desaparece al verificar la reparación real en MySQL. -->
          <section class="mg-efsrt-data-status mg-operational-diagnostic mg-diagnostic-compact"
                   *ngIf="mostrarAvisoOperativoInicio"
                   role="status" aria-label="Estado de la base de datos">
            <div class="mg-diagnostic-summary">
              <span class="mg-diagnostic-dot" aria-hidden="true">!</span>
              <div class="mg-diagnostic-copy">
                <strong>{{estadoConexionDashboard}}</strong>
                <p>{{mensajeSincronizacion}}</p>
                <details class="mg-diagnostic-details" *ngIf="estadoOperativoDashboard?.database===true">
                  <summary>Ver detalles de la base de datos</summary>
                  <small>Base: {{estadoOperativoDashboard?.base_datos || 'sin identificar'}}</small>
                  <p *ngIf="estadoOperativoDashboard?.faltantes?.length">
                    Revisar: {{estadoOperativoDashboard.faltantes.join(', ')}}.
                  </p>
                  <small>Socios: {{clientes.length}} · Productos: {{productos.length}}</small>
                </details>
              </div>
              <div class="mg-operational-repair"
                   *ngIf="estadoOperativoDashboard?.database===true && estadoOperativoDashboard?.operativo===false">
                <button type="button" class="mg-diagnostic-fix"
                        [disabled]="reparandoMysql" (click)="repararEsquemaMysql()">
                  {{reparandoMysql ? 'Corrigiendo MySQL…' : 'Corregir y verificar'}}
                </button>
              </div>
            </div>
            <p *ngIf="reparandoMysql" class="mg-diagnostic-feedback" aria-live="polite">
              Creando respaldo SQL antes de corregir. No cierres el panel.
            </p>
            <p *ngIf="reparacionMysqlMensaje" class="mg-diagnostic-feedback" aria-live="polite">{{reparacionMysqlMensaje}}</p>
            <div *ngIf="reparacionMysqlError" class="mg-diagnostic-feedback mg-backup-help" role="alert">
              <strong>No se pudo completar la corrección de MySQL.</strong>
              <span>La reparación se detuvo para proteger tus registros. Revisa la copia de seguridad antes de volver a intentarlo.</span>
              <details>
                <summary>Ver detalles técnicos</summary>
                <p>{{reparacionMysqlError}}</p>
                <small *ngIf="reparacionMysqlCodigo">Código: {{reparacionMysqlCodigo}}</small>
                <small *ngIf="reparacionMysqlEtapa"> · Etapa: {{reparacionMysqlEtapa}}</small>
                <p *ngIf="reparacionMysqlProblemas.length">Revisar: {{reparacionMysqlProblemas.join(', ')}}.</p>
              </details>
            </div>
          </section>



          <section class="mg-efsrt-kpis" aria-label="Indicadores obtenidos de MySQL">
            <article>
              <span>Alumnos activos</span><span class="gd-kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 9a3 3 0 0 1 0 6M17 17a4 4 0 0 1 4 3"/></svg></span>
              <strong>{{indicadoresRapidos?.clientes?.activos ?? (fuenteKpiDisponible('socios') ? (dashboard?.clientes?.activos ?? clientesActivos ?? 0) : '—')}}</strong>
              <small>{{indicadoresRapidos?.clientes || fuenteKpiDisponible('socios') ? 'Activos' : (dashboardCargando ? 'Cargando…' : 'Sin datos')}}</small>
            </article>
            <article>
              <span>Reservas de hoy</span><span class="gd-kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M7 2v5M17 2v5M3 9h18M8 14l3 3 5-5"/></svg></span>
              <strong>{{indicadoresRapidos?.reservas?.hoy ?? (fuenteKpiDisponible('reservas') ? (dashboard?.reservas?.hoy ?? reservasHoyDashboard().length) : '—')}}</strong>
              <small>{{indicadoresRapidos?.reservas || fuenteKpiDisponible('reservas') ? 'Hoy' : (dashboardCargando ? 'Cargando…' : 'Sin datos')}}</small>
            </article>
            <article>
              <span>Membresías por vencer</span><span class="gd-kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg></span>
              <strong>{{indicadoresRapidos?.membresias?.por_vencer_7_dias ?? (dashboardCargando ? '—' : (dashboard?.membresias ? totalMembresiasPorVencerDashboard : '—'))}}</strong>
              <small>{{indicadoresRapidos?.membresias || dashboard?.membresias ? '7 días' : (dashboardCargando ? 'Cargando…' : 'Sin datos')}}</small>
            </article>
            <article>
              <span>Ingresos del mes</span><span class="gd-kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 15h3M14 15h4"/></svg></span>
              <strong>{{indicadoresRapidos?.ingresos ? 'S/ ' + (indicadoresRapidos.ingresos.total_mes | number:'1.2-2') : (fuenteKpiDisponible('ingresos') ? 'S/ ' + ((dashboard?.ingresos?.total_mes ?? 0) | number:'1.2-2') : '—')}}</strong>
              <small>{{indicadoresRapidos?.ingresos || fuenteKpiDisponible('ingresos') ? 'Este mes' : (dashboardCargando ? 'Cargando…' : 'Sin datos')}}</small>
            </article>
          </section>

          <section class="gd-live-feed" aria-label="Actividad reciente y próximos eventos">
            <article class="gd-feed-card gd-activity-card">
              <header>
                <div>
                  <h3>Actividad Reciente</h3>
                  <p>Últimos movimientos registrados en el gimnasio.</p>
                </div>
                <button type="button" (click)="cambiarSegcion('reservas')" aria-label="Consultar todas las reservas">Ver reservas →</button>
              </header>
              <div class="gd-activity-stream" *ngIf="actividadRecienteGymDash().length; else gdSinActividad">
                <button type="button" class="gd-activity-line"
                        *ngFor="let item of actividadRecienteGymDash().slice(0,5)"
                        (click)="cambiarSegcion(item.destino)" [attr.aria-label]="'Abrir '+item.titulo">
                  <span class="gd-activity-dot" [class.gd-money]="item.tipo==='pago'"
                        [class.gd-booked]="item.tipo==='reserva'" aria-hidden="true"></span>
                  <span class="gd-activity-main">
                    <strong>{{item.titulo}}</strong>
                    <small>{{item.descripcion}}</small>
                  </span>
                  <time>{{item.fecha | date:'dd/MM, HH:mm'}}</time>
                </button>
              </div>
              <ng-template #gdSinActividad>
                <div class="gd-feed-empty">
                  <strong>{{dashboardCargando && actividadRapida===null ? 'Consultando movimientos...' : 'Sin movimientos recientes'}}</strong>
                  <p>{{dashboardCargando && actividadRapida===null ? 'Cargando registros del gimnasio.' : 'Las reservas y pagos registrados aparecerán aquí.'}}</p>
                </div>
              </ng-template>
              <div class="gd-feed-footer">
                <span class="gd-data-dot"></span> Información del sistema
              </div>
            </article>

            <article class="gd-feed-card gd-upcoming-card">
              <header>
                <div><h3>Próximos Eventos</h3><p>Clases y reservas programadas.</p></div>
              </header>
              <div class="gd-upcoming-list" *ngIf="eventosProximosGymDash().length; else gdSinEventos">
                <button type="button" class="gd-upcoming-item"
                        *ngFor="let evento of eventosProximosGymDash().slice(0,4)"
                        (click)="cambiarSegcion(evento.destino)"
                        [attr.aria-label]="'Ver '+evento.titulo">
                  <span class="gd-event-date">
                    <strong>{{evento.fecha | date:'dd'}}</strong>
                    <small>{{evento.fecha | date:'MMM'}}</small>
                  </span>
                  <span class="gd-event-info">
                    <strong>{{evento.titulo}}</strong>
                    <small>{{evento.descripcion}}</small>
                    <time>{{evento.fecha | date:'EEE, HH:mm'}}</time>
                  </span>
                  <span class="gd-event-arrow" aria-hidden="true">›</span>
                </button>
              </div>
              <ng-template #gdSinEventos>
                <div class="gd-feed-empty">
                  <strong>{{dashboardCargando && eventosRapidos===null ? 'Consultando agenda...' : 'No hay clases próximas'}}</strong>
                  <p>Cuando se registren horarios o reservas aparecerán aquí.</p>
                </div>
              </ng-template>
              <div class="gd-upcoming-footer">
                <button type="button" (click)="cambiarSegcion('reservas')">Gestionar reservas →</button>
              </div>
            </article>
          </section>

          <div class="mg-efsrt-grid" *ngIf="totalMembresiasPorVencerDashboard > 0 || reservasHoyDashboard().length > 0">
            <section class="mg-efsrt-panel mg-efsrt-renewals" *ngIf="totalMembresiasPorVencerDashboard > 0" [class.warning]="totalMembresiasPorVencerDashboard > 0">
              <div class="mg-efsrt-heading"><h3>Vencimientos de membresías</h3><p>Alertas para el administrador.</p></div>
              <strong class="mg-efsrt-renewal-count">{{totalMembresiasPorVencerDashboard}}</strong>
              <p *ngIf="!totalMembresiasPorVencerDashboard">
                {{dashboard ? 'No hay vencimientos durante los próximos siete días.' : 'Actualiza el panel para comprobar las membresías.'}}
              </p>
              <div class="mg-efsrt-renewal-rows" *ngIf="totalMembresiasPorVencerDashboard">
                <p *ngFor="let registro of membresiasPorVencerDashboard.slice(0,3)">
                  <b>{{nombreCliente(registro.cliente)}}</b>
                  <span>{{registro.fecha_fin}} · {{registro.membresia?.nombre || 'Membresía'}}</span>
                </p>
              </div>
            </section>

            <section class="mg-efsrt-panel mg-efsrt-bookings" *ngIf="reservasHoyDashboard().length > 0">
              <div class="mg-efsrt-heading"><h3>Próximas reservas</h3><p>Sesiones registradas para hoy.</p></div>
              <div *ngIf="reservasHoyDashboard().length; else sinAgendaEfsrt">
                <p *ngFor="let reserva of reservasHoyDashboard().slice(0,4)">
                  <strong>{{reserva.clase?.hora_inicio || '—'}}</strong>
                  <span>{{nombreCliente(reserva.cliente) || 'Socio'}} · {{reserva.clase?.nombre || 'Sesión'}}</span>
                </p>
              </div>
              <ng-template #sinAgendaEfsrt><p class="mg-efsrt-empty">No hay reservas registradas para hoy.</p></ng-template>
            </section>
          </div>



        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='progreso-fisico'">
        <section class="mg-business-page">
          <header class="mg-business-head">
            <div><span>PROGRESO FÍSICO</span><h2>Medidas y evolución del socio</h2><p>Registra peso, grasa corporal, cintura y brazo para controlar el avance real.</p></div>
          </header>
          <section class="mg-business-selector">
            <label>Socio
              <select [(ngModel)]="progresoClienteId" (ngModelChange)="cargarProgresoFisico()">
                <option [ngValue]="0">Seleccionar socio</option>
                <option *ngFor="let c of clientes" [ngValue]="c.id_cliente">{{nombreCliente(c)}} · {{c.dni}}</option>
              </select>
            </label>
          </section>

          <ng-container *ngIf="progresoClienteId">
            <p *ngIf="progresoCargando" class="mg-action-feedback" role="status">Cargando mediciones del socio...</p>
            <p *ngIf="progresoError" class="mg-action-feedback error" role="alert">{{progresoError}}</p>
            <div *ngIf="progresoDatos?.advertencias?.length" class="mg-action-feedback error" role="alert">
              <strong>Progreso Físico: tablas pendientes en MySQL</strong>
              <p *ngFor="let aviso of progresoDatos.advertencias">{{aviso}}</p>
            </div>
            <section class="mg-progress-kpis">
              <article><small>Peso actual</small><b>{{progresoDatos?.medidas?.[0]?.peso ?? '-'}} <em>kg</em></b></article>
              <article><small>Grasa corporal</small><b>{{progresoDatos?.medidas?.[0]?.grasa ?? '-'}} <em>%</em></b></article>
              <article><small>Cintura</small><b>{{progresoDatos?.medidas?.[0]?.cintura ?? '-'}} <em>cm</em></b></article>
              <article><small>Brazo</small><b>{{progresoDatos?.medidas?.[0]?.brazo ?? '-'}} <em>cm</em></b></article>
            </section>

            <section class="mg-business-grid two">
              <article class="mg-business-card">
                <h3>Registrar nueva medición</h3>
                <form class="mg-measure-form" (ngSubmit)="guardarMedidaProgreso()">
                  <div><label>Peso (kg)<input type="number" step="0.1" min="0" [(ngModel)]="medidaForm.peso" name="mpeso"></label>
                  <label>Grasa (%)<input type="number" step="0.1" min="0" [(ngModel)]="medidaForm.grasa" name="mgrasa"></label></div>
                  <div><label>Cintura (cm)<input type="number" step="0.1" min="0" [(ngModel)]="medidaForm.cintura" name="mcintura"></label>
                  <label>Brazo (cm)<input type="number" step="0.1" min="0" [(ngModel)]="medidaForm.brazo" name="mbrazo"></label></div>
                  <label>Fecha<input type="date" [(ngModel)]="medidaForm.fecha" name="mfecha"></label>
                  <button type="submit" class="admin-primary" [disabled]="progresoCargando || !progresoDatos || medicionesProgresoIncompletas">Guardar medición</button>
                </form>
              </article>

              <article class="mg-business-card">
                <h3>Rutina actual</h3>
                <div class="mg-routine-summary" *ngIf="progresoDatos?.rutina; else sinRutinaProgreso">
                  <b>Rutina asignada</b>
                  <p>{{progresoDatos?.rutina?.observaciones || 'Plan de entrenamiento activo.'}}</p>
                </div>
                <ng-template #sinRutinaProgreso><p class="mg-empty-copy">{{rutinasProgresoIncompletas ? 'No se puede comprobar la rutina porque faltan columnas o tablas de MySQL.' : 'El socio todavía no tiene una rutina asignada.'}}</p></ng-template>
              </article>
            </section>

            <article class="mg-business-card">
              <div class="mg-business-card-head"><div><h3>Historial de mediciones</h3><p>Evolución ordenada desde la medición más reciente.</p></div></div>
              <div class="table-wrap">
                <table class="management-table">
                  <thead><tr><th>Fecha</th><th>Peso</th><th>Grasa</th><th>Cintura</th><th>Brazo</th><th>Acción</th></tr></thead>
                  <tbody>
                    <tr *ngFor="let m of progresoDatos?.medidas || []">
                      <td>{{m.fecha}}</td><td>{{m.peso ?? '-'}} kg</td><td>{{m.grasa ?? '-'}}%</td><td>{{m.cintura ?? '-'}} cm</td><td>{{m.brazo ?? '-'}} cm</td>
                      <td><button type="button" class="table-danger" (click)="eliminarMedidaProgreso(m.id)">Eliminar</button></td>
                    </tr>
                    <tr *ngIf="!(progresoDatos?.medidas || []).length"><td colspan="6">No hay mediciones registradas.</td></tr>
                  </tbody>
                </table>
              </div>
            </article>
          </ng-container>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='documentos-socio'">
        <section class="mg-business-page">
          <header class="mg-business-head">
            <div><span>DOCUMENTOS DEL SOCIO</span><h2>Carnet y comprobantes</h2><p>Genera información de identificación y comprobantes desde los registros reales del socio.</p></div>
          </header>
          <section class="mg-business-grid two">
            <article class="mg-business-card">
              <h3>Carnet de socio</h3>
              <label>Seleccionar socio
                <select [(ngModel)]="documentoClienteId">
                  <option [ngValue]="0">Seleccionar</option>
                  <option *ngFor="let c of clientes" [ngValue]="c.id_cliente">{{nombreCliente(c)}} · {{c.dni}}</option>
                </select>
              </label>
              <button type="button" class="admin-primary" [disabled]="!documentoClienteId" (click)="generarCarnetSocio()">Generar carnet</button>

              <div class="mg-member-card" *ngIf="carnetDatos">
                <div class="mg-member-card-brand">MALLQUI <b>GYM</b></div>
                <div class="mg-member-card-person">
                  <span>{{inicialesCliente(carnetDatos.socio)}}</span>
                  <div><strong>{{nombreCliente(carnetDatos.socio)}}</strong><small>DNI {{carnetDatos.socio?.dni}}</small></div>
                </div>
                <div class="mg-member-card-info">
                  <p><span>Plan</span><b>{{carnetDatos.suscripcion?.plan || 'Sin plan'}}</b></p>
                  <p><span>Vencimiento</span><b>{{carnetDatos.suscripcion?.fecha_fin || '-'}}</b></p>
                  <p><span>Código</span><b>{{carnetDatos.qr_texto || carnetDatos.socio?.dni}}</b></p>
                </div>
              </div>
            </article>

            <article class="mg-business-card">
              <h3>Constancia de pago de membresía</h3>
              <p>Selecciona un pago confirmado. Las solicitudes pendientes o rechazadas no generan constancias.</p>
              <label>Pago confirmado
                <select [(ngModel)]="documentoPagoId" (ngModelChange)="comprobanteDatos=null">
                  <option [ngValue]="0">Seleccionar pago</option>
                  <option *ngFor="let p of pagos" [ngValue]="p.id_pago" [disabled]="p.estado_pago!=='Completado'">
                    {{clientePago(p)}} · {{planPago(p)}} · S/ {{p.monto | number:'1.2-2'}} · {{p.estado_pago}}
                  </option>
                </select>
              </label>
              <button type="button" class="admin-primary" [disabled]="!documentoPagoId" (click)="generarComprobanteMembresia()">Consultar comprobante</button>
              <div class="mg-receipt-preview" *ngIf="comprobanteDatos">
                <strong>{{comprobanteDatos.tipo_comprobante}} · {{comprobanteDatos.numero_comprobante}}</strong>
                <p>Socio: {{comprobanteDatos.cliente}}</p>
                <p>{{comprobanteDatos.tipo_documento==='01' ? 'RUC' : 'DNI'}}: {{comprobanteDatos.dni}}</p>
                <p>Plan: {{comprobanteDatos.membresia}}</p>
                <p>Fecha de pago: {{fecha(comprobanteDatos.fecha_pago)}}</p>
                <p>Método: {{comprobanteDatos.metodo_pago}}</p>
                <p>Estado: {{comprobanteDatos.estado_pago}}</p>
                <p>Total: S/ {{comprobanteDatos.monto | number:'1.2-2'}}</p>
                <p><small>{{comprobanteDatos.nota_tributaria}}</small></p>
                <button type="button" class="admin-primary" (click)="imprimirComprobantePago()">Abrir / imprimir comprobante</button>
              </div>
            </article>
          </section>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='verificacion-efsrt'">
        <section class="efsrt-head">
          <div>
            <small>REVISIÓN TÉCNICA DEL PROYECTO</small>
            <h2>Comprobación EFSRT — Mallqui Gym</h2>
            <p>Verificación de la conexión MySQL, existencia de tablas y coherencia de los registros reales.</p>
          </div>
          <div class="efsrt-export-actions">
            <button type="button" class="admin-secondary"
              (click)="descargarInformeEfsrt()" [disabled]="verificacionEfsrtCargando || !verificacionEfsrt?.semanas?.length">
              Descargar revisión CSV
            </button>

          </div>
        </section>
        <p class="efsrt-notice warn" *ngIf="verificacionEfsrtError">{{verificacionEfsrtError}}</p>
        <p class="efsrt-notice" *ngIf="verificacionEfsrtCargando">Consultando datos reales del servidor...</p>
        <ng-container *ngIf="verificacionEfsrt as revision">
          <section class="efsrt-summary">
            <article><span>Conexión</span><strong>MySQL</strong><small>{{revision.conexion}}</small></article>
            <article><span>Módulos revisados</span><strong>{{revision.total_modulos}}</strong><small>Revisión de estructura</small></article>
            <article><span>Estructura disponible</span><strong>{{revision.modulos_con_estructura}}</strong><small>Sin tablas faltantes</small></article>
            <article><span>Semanas con observaciones</span><strong>{{revision.semanas_pendientes}}</strong><small>Requieren revisión o evidencia</small></article>
          </section>
          <p class="efsrt-notice">{{revision.nota}} Fecha de la consulta: {{revision.fecha_revision}}. Base: {{revision.base_datos}}.</p>
          <p class="efsrt-notice" *ngIf="revision.funciones_portal as portal">
            <strong>Calidad del portal (150 elementos):</strong> {{portal.definidas}} capacidades catalogadas
            ({{portal.rutas_api}} contratos API y {{portal.referencias_interfaz}} referencias de interfaz).
            {{portal.estructura_verificada}} verificaciones estructurales correctas y
            {{portal.estructura_pendiente}} pendientes.
            {{portal.alcance}}
          </p>
          <section class="efsrt-weekly" *ngIf="revision.semanas?.length" aria-label="Revisión de las 11 semanas EFSRT">
            <div class="efsrt-weekly-head">
              <div><h3>Revisión de las 11 semanas</h3>
                <p>Los pendientes se calculan con datos reales. Tener un módulo visible no significa haber aprobado sus pruebas.</p></div>
              <strong>{{revision.semanas_pendientes}} con observaciones</strong>
            </div>
            <label class="efsrt-week-selector">
              <span>Seleccionar semana que deseas revisar</span>
              <select [(ngModel)]="semanaEfsrtSeleccionada" aria-label="Seleccionar semana EFSRT">
                <option *ngFor="let semana of revision.semanas" [value]="semana.semana">
                  Semana {{semana.semana < 10 ? '0' + semana.semana : semana.semana}} — {{semana.titulo}}
                </option>
              </select>
            </label>
            <div class="efsrt-weekly-grid">
              <article *ngIf="semanaEfsrtActual as semana" class="efsrt-week-card">
                <div class="efsrt-week-top">
                  <b>Semana {{semana.semana < 10 ? '0' + semana.semana : semana.semana}}</b>
                  <span [class.pending]="semana.estado==='pendiente'">{{
                    semana.estado==='pendiente' ? 'Pendiente' : 'Verificar en equipo'
                  }}</span>
                </div>
                <h4>{{semana.titulo}}</h4>
                <p *ngFor="let detalle of semana.observaciones">{{detalle}}</p>
                <details class="efsrt-week-activities" *ngIf="semana.actividades?.length">
                  <summary>Ver las {{semana.actividades.length}} actividades de la bitácora</summary>
                  <ol>
                    <li *ngFor="let actividad of semana.actividades">
                      <span>{{actividad.actividad}}</span>
                      <small>Evidencia: {{actividad.evidencia}} ·
                        {{actividad.estado==='programada_por_validar' ? 'Programada / no validada' : 'Requiere comprobación'}}
                      </small>
                    </li>
                  </ol>
                </details>
                <button type="button" (click)="cambiarSegcion(semana.destino)">Revisar función</button>
              </article>
            </div>
          </section>
          <div class="efsrt-table-wrap">
            <table class="efsrt-table">
              <thead><tr><th>Área del proyecto</th><th>Estructura</th><th>Registros</th><th>Faltantes</th></tr></thead>
              <tbody>
                <tr *ngFor="let modulo of revision.modulos">
                  <td><button type="button" class="efsrt-module-link"
                       (click)="cambiarSegcion(modulo.destino)"
                       [attr.aria-label]="'Abrir ' + modulo.nombre"
                       [title]="'Ir al módulo ' + modulo.nombre">{{modulo.nombre}}</button></td>
                  <td><span class="efsrt-status" [class.missing]="modulo.estado!=='estructura_disponible'">
                    {{modulo.estado==='estructura_disponible' ? 'Disponible' : 'Incompleta'}}
                  </span></td>
                  <td>{{modulo.registros===null ? 'Sin tabla' : modulo.registros}}</td>
                  <td>{{modulo.faltantes.length ? modulo.faltantes.join(', ') : 'Ninguna'}}</td>
                  
                </tr>
              </tbody>
            </table>
          </div>
          <section class="efsrt-issues">
            <h3>Coherencia de la base de datos</h3>
            <p *ngIf="!revision.alertas.length" class="efsrt-noproblems">No se detectaron anomalías en los controles de integridad aplicados. Revisa también el funcionamiento de los módulos con datos reales.</p>
            <article *ngFor="let alerta of revision.alertas">
              <p><b>{{alerta.cantidad}}</b> · {{alerta.mensaje}}</p>
              <button type="button" (click)="cambiarSegcion(alerta.destino)">Revisar datos ›</button>
            </article>
          </section>
          <p class="efsrt-notice warn">La presencia de tablas no prueba por sí sola que todos los formularios funcionen. Para la evaluación hay que ejecutar altas, cambios, reservas, pagos, asistencia, pruebas y respaldos con el profesor.</p>
        </ng-container>
      </ng-container>

      <ng-container *ngIf="seccion==='mantenimiento-sistema'">
        <section class="mg-business-page">
          <header class="mg-business-head">
            <div><span>MANTENIMIENTO DEL SISTEMA</span><h2>Respaldo y mantenimiento técnico</h2><p>Herramientas para proteger la información y mantener el sistema estable.</p></div>
          </header>
          <section class="mg-maintenance-grid">
            <article class="mg-maintenance-card">
              <i>⇩</i><div><h3>Crear backup</h3><p>Descarga una copia SQL de la base de datos principal.</p></div>
              <button type="button" class="admin-primary" (click)="descargarBackupSistema()">Descargar backup</button>
            </article>
            <article class="mg-maintenance-card">
              <i>↻</i><div><h3>Limpiar caché</h3><p>Actualiza cachés internas sin eliminar información del gimnasio.</p></div>
              <button type="button" class="admin-secondary" (click)="limpiarCacheSistema()">Limpiar caché</button>
            </article>
            <article class="mg-maintenance-card">
              <i>⇧</i><div><h3>Restaurar backup</h3><p>Selecciona un archivo SQL generado previamente por Mallqui Gym.</p></div>
              <input type="file" accept=".sql" (change)="seleccionarBackupRestaurar($event)">
              <button type="button" class="admin-secondary" [disabled]="!backupRestaurarArchivo" (click)="restaurarBackupSistema()">Restaurar</button>
            </article>
          </section>
        </section>
      </ng-container>

      <app-admin-applications
        *ngIf="['aplicaciones','calendario-admin','tareas-admin','tablas-admin','componentes-ui'].includes(seccion)"
        [modulo]="seccion"
        [clientes]="clientes"
        [productos]="productos"
        [reservas]="reservas"
        (navegar)="cambiarSegcion($event)"
        (refrescarDatos)="actualizarDashboardCompleto()">
      </app-admin-applications>

      <app-admin-gym-suite
        *ngIf="suiteModules.includes(seccion)"
        [modulo]="seccion">
      </app-admin-gym-suite>


      <!-- La opción que antes era «Ejercicios» muestra ahora Membresías,
           conservando el diseño del dashboard y usando solo socios reales. -->
      <section *ngIf="seccion==='membresias' || seccion==='ejercicios-gymdash'" class="gd-fitness-screen gd-memberships-page" aria-label="Control de membresías">
        <div class="gd-fitness-heading gd-membership-heading">
          <div>
            <span class="gd-membership-eyebrow">CONTROL DE ACCESO</span>
            <h2>Membresías</h2>
            <p>Consulta las membresías, su vigencia y el acceso de los socios de Mallqui Gym.</p>
          </div>
          <button type="button" class="gd-fitness-new" (click)="gdAbrirRegistrarMembresia()">＋ Registrar membresía</button>
        </div>

        <div class="gd-fitness-kpis gd-membership-kpis">
          <article><small>Activas</small><strong>{{membresiasCargando ? '—' : gdMembresiasActivas}}</strong></article>
          <article><small>Vencidas</small><strong>{{membresiasCargando ? '—' : gdMembresiasVencidas}}</strong></article>
          <article><small>Suspendidas</small><strong>{{membresiasCargando ? '—' : gdMembresiasSuspendidas}}</strong></article>
        </div>

        <div class="gd-fitness-actions gd-membership-toolbar">
          <label class="gd-fitness-search">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
            <input type="search" [(ngModel)]="gdMembresiasBusqueda"
                   placeholder="Buscar socio, correo o membresía..." aria-label="Buscar membresías">
          </label>
          <button type="button" class="gd-membership-refresh" [disabled]="membresiasCargando"
                  (click)="cargarClientes();cargarMembresias()">↻ Actualizar</button>
        </div>

        <p *ngIf="membresiasCargando" class="gd-membership-info" role="status">Consultando membresías de MySQL...</p>
        <p *ngIf="!membresiasCargando && membresiasError" class="gd-membership-info" role="alert">
          {{membresiasError}} <button type="button" (click)="cargarMembresias()">Reintentar</button>
        </p>
        <article class="gd-membership-table-card" *ngIf="!membresiasCargando && !membresiasError">
          <div class="gd-membership-table-scroll">
            <table class="gd-membership-table">
              <thead>
                <tr><th>Usuario</th><th>Perfil</th><th>Validación</th><th>Membresía</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                <tr *ngFor="let r of gdMembresiasFiltradas">
                  <td>
                    <div class="gd-membership-person">
                      <span class="gd-membership-avatar" aria-hidden="true">{{inicialesCliente(r.cliente)}}</span>
                      <div><strong>{{nombreCliente(r.cliente)}}</strong><small>{{r.cliente.correo || 'Correo no registrado'}}</small></div>
                    </div>
                  </td>
                  <td>{{r.cliente.rol || r.cliente.usuario?.rol || 'Socio'}}</td>
                  <td><span class="gd-membership-badge"
                            [class.disabled]="r.cliente.estado==='Inactivo'">
                            {{r.cliente.estado==='Activo' ? 'Habilitada' : (r.cliente.estado==='Inactivo' ? 'Inactiva' : (r.cliente.estado || 'Sin validar'))}}
                      </span></td>
                  <td><span class="gd-membership-badge"
                            [class.expired]="r.estado==='Vencida'"
                            [class.disabled]="r.estado==='Suspendida' || r.estado==='Cancelada'"
                            [class.neutral]="r.estado==='Sin membresía' || r.estado==='Pendiente'">
                            {{r.estado}}
                      </span><small *ngIf="r.membresia">{{r.membresia.membresia?.nombre || ''}}</small></td>
                  <td class="gd-membership-actions-cell">
                    <div class="gd-membership-actions">
                      <button type="button" class="gd-membership-icon-action" title="Editar membresía"
                              [disabled]="!r.membresia || r.estado==='Cancelada'"
                              [attr.aria-label]="'Editar membresía de '+nombreCliente(r.cliente)"
                              (click)="gdAbrirEdicionMembresia(r)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="m16 5 3 3M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z"/>
                        </svg>
                      </button>
                      <button type="button" class="gd-membership-icon-action gd-membership-remove-action"
                              title="Cancelar membresía" [disabled]="!r.membresia || r.estado==='Cancelada'"
                              [attr.aria-label]="'Cancelar membresía de '+nombreCliente(r.cliente)"
                              (click)="gdAbrirCancelacionMembresia(r)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v6m4-6v6"/>
                        </svg>
                      </button>
                      <button type="button" class="gd-membership-detail"
                              (click)="gdVerDetalleMembresia(r)"
                              [attr.aria-label]="'Ver detalles de '+nombreCliente(r.cliente)">Ver detalles</button>
                    </div>
                  </td>
                </tr>
                <tr *ngIf="!gdMembresiasFiltradas.length">
                  <td colspan="5" class="gd-membership-empty">
                    {{gdMembresiasBusqueda ? 'No se encontraron socios con ese criterio.' : 'No hay socios registrados para mostrar.'}}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
        <!-- Detalle de socio sin abandonar la nueva pantalla de Membresías. -->
        <div *ngIf="gdDetalleMembresia" class="gd-membership-modal-backdrop"
             (keydown.escape)="gdDetalleMembresia=null">
          <section class="gd-membership-modal gd-membership-detail-modal" role="dialog" aria-modal="true"
                   aria-label="Detalles de la membresía">
            <header class="gd-membership-modal-head">
              <div><span>CONTROL DE MEMBRESÍAS</span><h2>{{nombreCliente(gdDetalleMembresia.cliente)}}</h2></div>
              <button type="button" aria-label="Cerrar detalle" (click)="gdDetalleMembresia=null">×</button>
            </header>
            <div class="gd-membership-modal-body">
              <dl class="gd-membership-detail-list">
                <div><dt>Socio</dt><dd>{{nombreCliente(gdDetalleMembresia.cliente)}}</dd></div>
                <div><dt>Correo</dt><dd>{{gdDetalleMembresia.cliente.correo || 'No registrado'}}</dd></div>
                <div><dt>Membresía</dt><dd>{{gdDetalleMembresia.membresia?.membresia?.nombre || 'Sin membresía'}}</dd></div>
                <div><dt>Estado</dt><dd>{{gdDetalleMembresia.estado}}</dd></div>
                <div><dt>Inicio</dt><dd>{{gdDetalleMembresia.membresia?.fecha_inicio ? fechaCortaLegible(gdDetalleMembresia.membresia.fecha_inicio) : '—'}}</dd></div>
                <div><dt>Vencimiento</dt><dd>{{gdDetalleMembresia.membresia?.fecha_fin ? fechaCortaLegible(gdDetalleMembresia.membresia.fecha_fin) : '—'}}</dd></div>
              </dl>
              <div class="gd-membership-modal-actions">
                <button type="button" (click)="gdDetalleMembresia=null">Cerrar</button>
                <button type="button" class="gd-membership-modal-primary"
                        (click)="abrirMembresiaDeSocio(gdDetalleMembresia.cliente)">Asignar o renovar</button>
              </div>
            </div>
          </section>
        </div>

        <div *ngIf="gdEdicionMembresia" class="gd-membership-modal-backdrop" (keydown.escape)="gdCerrarAccionesMembresia()">
          <section class="gd-membership-modal gd-membership-edit-modal" role="dialog" aria-modal="true"
                   aria-labelledby="gd-membership-edit-title">
            <header class="gd-membership-modal-head">
              <div><span>CONTROL DE MEMBRESÍAS</span>
                <h2 id="gd-membership-edit-title">Editar membresía</h2>
                <p>{{nombreCliente(gdEdicionMembresia.cliente)}} · {{gdEdicionMembresia.membresia?.membresia?.nombre || 'Membresía'}}</p>
              </div>
              <button type="button" aria-label="Cerrar edición" [disabled]="gdAccionMembresiaGuardando" (click)="gdCerrarAccionesMembresia()">×</button>
            </header>
            <form class="gd-membership-modal-body gd-membership-edit-form" (ngSubmit)="gdGuardarEdicionMembresia()" novalidate>
              <p class="gd-membership-edit-hint">Corrige las fechas y el estado. Los pagos y comprobantes originales se conservarán.</p>
              <div class="gd-member-quick-dates">
                <label class="gd-member-quick-field">Fecha de inicio
                  <input type="date" name="gdEditInicio" [(ngModel)]="gdEditarContratoForm.fecha_inicio" required>
                </label>
                <label class="gd-member-quick-field">Fecha de vencimiento
                  <input type="date" name="gdEditFin" [(ngModel)]="gdEditarContratoForm.fecha_fin"
                         [min]="gdEditarContratoForm.fecha_inicio" required>
                </label>
              </div>
              <label class="gd-member-quick-field">Estado
                <select name="gdEditEstado" [(ngModel)]="gdEditarContratoForm.estado" required>
                  <option value="Activo">Activa</option><option value="Suspendido">Suspendida</option>
                  <option value="Vencido">Vencida</option>
                </select>
              </label>
              <p *ngIf="gdMembresiaAccionError" class="gd-member-quick-alert" role="alert">{{gdMembresiaAccionError}}</p>
              <footer class="gd-member-quick-actions">
                <button type="button" class="gd-member-quick-cancel" [disabled]="gdAccionMembresiaGuardando"
                        (click)="gdCerrarAccionesMembresia()">Cancelar</button>
                <button type="submit" class="gd-member-quick-submit"
                        [disabled]="gdAccionMembresiaGuardando || !gdEditarContratoForm.fecha_inicio ||
                        !gdEditarContratoForm.fecha_fin || gdEditarContratoForm.fecha_fin < gdEditarContratoForm.fecha_inicio">
                  {{gdAccionMembresiaGuardando ? 'Guardando…' : 'Guardar cambios'}}
                </button>
              </footer>
            </form>
          </section>
        </div>

        <div *ngIf="gdCancelacionMembresia" class="gd-membership-modal-backdrop" (keydown.escape)="gdCerrarAccionesMembresia()">
          <section class="gd-membership-modal gd-membership-cancel-modal" role="alertdialog" aria-modal="true"
                   aria-labelledby="gd-membership-cancel-title">
            <header class="gd-membership-modal-head">
              <div><span>CONFIRMAR ACCIÓN</span><h2 id="gd-membership-cancel-title">¿Cancelar esta membresía?</h2></div>
              <button type="button" aria-label="Cerrar confirmación" [disabled]="gdAccionMembresiaGuardando"
                      (click)="gdCerrarAccionesMembresia()">×</button>
            </header>
            <div class="gd-membership-modal-body">
              <p><strong>{{nombreCliente(gdCancelacionMembresia.cliente)}}</strong></p>
              <p>{{gdCancelacionMembresia.membresia?.membresia?.nombre || 'Membresía'}} · {{gdCancelacionMembresia.estado}}</p>
              <p class="gd-membership-cancel-warning">Se cancelará el acceso. Los pagos, boletas e historial no se borrarán. Tampoco se realizará un reembolso automático.</p>
              <p *ngIf="gdMembresiaAccionError" class="gd-member-quick-alert" role="alert">{{gdMembresiaAccionError}}</p>
              <div class="gd-member-quick-actions">
                <button type="button" class="gd-member-quick-cancel" [disabled]="gdAccionMembresiaGuardando"
                        (click)="gdCerrarAccionesMembresia()">Volver</button>
                <button type="button" class="gd-membership-confirm-cancel"
                        [disabled]="gdAccionMembresiaGuardando" (click)="gdConfirmarCancelacionMembresia()">
                  {{gdAccionMembresiaGuardando ? 'Cancelando…' : 'Sí, cancelar membresía'}}
                </button>
              </div>
            </div>
          </section>
        </div>

        <!-- El formulario real solo se abre al pulsar «Registrar membresía»;
             no vuelve a mostrarse el antiguo módulo con pestañas y columnas. -->
        <div *ngIf="gdMembresiaFormularioAbierto" class="gd-membership-modal-backdrop"
             (keydown.escape)="gdCerrarRegistrarMembresia()">
          <section class="gd-membership-modal gd-membership-register-modal" role="dialog" aria-modal="true"
                   aria-labelledby="gd-member-register-title">
            <header class="gd-membership-modal-head gd-member-quick-header">
              <div class="gd-member-quick-intro">
                <h2 id="gd-member-register-title">Registrar membresía</h2>
              </div>
              <button type="button" aria-label="Cerrar formulario" (click)="gdCerrarRegistrarMembresia()"
                      [disabled]="membresiaGuardando">×</button>
            </header>
            <div class="gd-membership-modal-body">
              <p *ngIf="ultimoAccesoCliente" class="gd-membership-modal-info" role="status">
                Cuenta del socio creada: {{ultimoAccesoCliente}}.
              </p>
              <form class="gd-member-quick-form" (ngSubmit)="contratarMembresia()" novalidate>
                <label class="gd-member-quick-field" for="gd-socio-membresia-buscar">Buscar socio
                  <input id="gd-socio-membresia-buscar" name="gdBuscarSocio" type="search"
                         autocomplete="off"
                         [ngModel]="gdBuscarSocioMembresia || (membresiaForm.id_cliente && nombreSocioEnMembresia!=='Sin socio seleccionado' ? nombreSocioEnMembresia : '')"
                         (ngModelChange)="gdActualizarBusquedaSocioMembresia($event)"
                         placeholder="Nombre o DNI">
                </label>
                <div *ngIf="gdBuscarSocioMembresia.trim() && !membresiaForm.id_cliente"
                     class="gd-member-quick-options" role="group" aria-label="Resultados de búsqueda de socios">
                  <button *ngFor="let c of gdSociosEncontradosMembresia" type="button"
                          (click)="gdSeleccionarSocioMembresia(c)">
                    <strong>{{nombreCliente(c)}}</strong><small>DNI: {{c.dni || 'No registrado'}}</small>
                  </button>
                  <p *ngIf="!gdSociosEncontradosMembresia.length" role="status">
                    No se encontró el socio. Comprueba su nombre o DNI.
                  </p>
                </div>
                <p *ngIf="membresiaForm.id_cliente" class="gd-member-quick-selected" role="status">
                  ✓ Socio seleccionado: <b>{{nombreSocioEnMembresia}}</b>
                  <button type="button" (click)="gdCambiarSocioMembresia()">Cambiar</button>
                </p>
                <p *ngIf="membresiaEstadoCargando" class="gd-member-quick-status" role="status">
                  Consultando la membresía de este socio…
                </p>
                <p *ngIf="membresiaEstadoError" class="gd-member-quick-alert" role="alert">
                  {{membresiaEstadoError}}
                  <button type="button" (click)="consultarEstadoMembresiaSocio()">Reintentar</button>
                </p>
                <p *ngIf="membresiaVigente" class="gd-member-quick-selected">
                  Este socio ya tiene una membresía vigente. Se renovará el mismo plan:
                  <b>{{membresiaVigente.membresia?.nombre}}</b>.
                </p>
                <label class="gd-member-quick-field" for="gd-membresia-tarifa">Tipo de membresía
                  <select id="gd-membresia-tarifa" name="mplan"
                          [(ngModel)]="membresiaForm.id_membresia" required
                          [disabled]="!membresiaForm.id_cliente || membresiaEstadoCargando || !!membresiaEstadoError || !!membresiaVigente">
                    <option [ngValue]="0">Selecciona una membresía</option>
                    <option *ngFor="let m of planesOfertaPrincipal" [ngValue]="m.id_membresia">
                      {{m.nombre}} · {{m.duracion_meses}} mes(es) · S/ {{m.precio | number:'1.2-2'}}
                    </option>
                    <option *ngIf="membresiaVigente" [ngValue]="membresiaForm.id_membresia">
                      {{membresiaVigente.membresia?.nombre}} (plan vigente)
                    </option>
                  </select>
                </label>
                <p *ngIf="planesCargando && !membresiaVigente" class="gd-member-quick-status">Consultando tarifas…</p>
                <p *ngIf="planesError && !membresiaVigente" class="gd-member-quick-alert" role="alert">{{planesError}}</p>
                <div class="gd-member-quick-dates">
                  <label class="gd-member-quick-field">Fecha de inicio
                    <input type="date" [value]="gdFechaInicioMembresiaVista" readonly
                           aria-label="Fecha de inicio estimada">
                  </label>
                  <label class="gd-member-quick-field">Fecha de fin
                    <input type="date" [value]="gdFechaFinMembresiaVista" readonly
                           aria-label="Fecha de fin estimada según membresía">
                  </label>
                </div>
                <small class="gd-member-quick-hint">Fechas orientativas. El sistema confirma el periodo al guardar.</small>
                <div class="gd-member-quick-payment">
                  <label class="gd-member-quick-field">Método de pago
                    <select [(ngModel)]="membresiaForm.metodo_pago" name="mmetodo">
                      <option>Efectivo</option><option>Yape</option><option>Plin</option>
                      <option>Transferencia</option><option>Tarjeta</option>
                    </select>
                  </label>
                  <label *ngIf="membresiaForm.metodo_pago!=='Efectivo'" class="gd-member-quick-field">N.º de operación
                    <input [(ngModel)]="membresiaForm.numero_operacion" name="moperacion"
                           maxlength="100" autocomplete="off" placeholder="Referencia del pago" required>
                  </label>
                </div>
                <p *ngIf="membresiaForm.metodo_pago==='Efectivo' && !caja?.caja_abierta"
                   class="gd-member-quick-alert" role="status">
                  Para continuar con el cobro desde esta pantalla, selecciona Yape, Plin, Transferencia o Tarjeta.
                </p>
                <p *ngIf="planEnMembresia" class="gd-member-quick-total">
                  <span>Total a registrar</span>
                  <strong>S/ {{planEnMembresia.precio | number:'1.2-2'}}</strong>
                </p>
                <p *ngIf="error" class="gd-member-quick-alert" role="alert">{{error}}</p>
                <footer class="gd-member-quick-actions">
                  <button type="button" class="gd-member-quick-cancel"
                          [disabled]="membresiaGuardando" (click)="gdCerrarRegistrarMembresia()">Cancelar</button>
                  <button type="submit" class="gd-member-quick-submit"
                          [disabled]="membresiaGuardando || !membresiaForm.id_cliente || membresiaEstadoCargando ||
                                      !!membresiaEstadoError || !planEnMembresia ||
                                      (membresiaForm.metodo_pago!=='Efectivo' && !membresiaForm.numero_operacion?.trim()) ||
                                      (membresiaForm.metodo_pago==='Efectivo' && !caja?.caja_abierta)">
                    {{membresiaGuardando ? 'Guardando…' : (membresiaVigente ? 'Renovar membresía' : 'Crear membresía')}}
                  </button>
                </footer>
              </form>
              <p *ngIf="error" class="gd-membership-modal-error" role="alert">{{error}}</p>
            </div>
          </section>
        </div>
      </section>

      <section *ngIf="seccion==='biblioteca-ejercicios'" class="gd-fitness-screen gd-exercises-page"
               aria-label="Biblioteca de ejercicios reales">
        <div class="gd-fitness-heading">
          <div><h2>Biblioteca de Ejercicios</h2>
          <p>Ejercicios registrados en las rutinas de Mallqui Gym. Cada cambio se guarda en el sistema real.</p></div>
        </div>
        <div class="gd-fitness-kpis">
          <article><small>Total Ejercicios</small><strong>{{gdEjercicios.length}}</strong></article>
          <article><small>Rutinas registradas</small><strong>{{rutinas.length}}</strong></article>
          <article><small>Con equipo definido</small><strong>{{gdEjerciciosConEquipo}}</strong></article>
          <article><small>Tipos distintos</small><strong>{{gdTiposEjercicios}}</strong></article>
        </div>
        <div class="gd-fitness-actions">
          <label class="gd-fitness-search">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
            <input type="search" [(ngModel)]="gdEjerciciosBusqueda"
               placeholder="Buscar por nombre, categoría o rutina..." aria-label="Buscar ejercicios">
          </label>
          <button type="button" class="gd-fitness-new" (click)="gdNuevoEjercicio()">＋ Nuevo Ejercicio</button>
          <button type="button" *ngIf="gdEjerciciosRutinaSeleccionadaId"
            (click)="gdEjerciciosRutinaSeleccionadaId=0;gdEjerciciosBusqueda=''"
            aria-label="Mostrar todos los ejercicios registrados">Ver todos los ejercicios</button>
          <button type="button" (click)="gdVolverARutinas()"
            aria-label="Volver a las rutinas registradas">← Volver a Rutinas</button>
        </div>
        <div *ngIf="gdEjercicioFormularioAbierto" class="gex-modal-overlay"
             (keydown.escape)="gdCerrarEjercicio()">
          <form class="gex-modal" role="dialog" aria-modal="true" aria-labelledby="gex-modal-title"
                autocomplete="off" #gexForm="ngForm" (ngSubmit)="gdGuardarEjercicio()">
            <header class="gex-modal-header">
              <div>
                <h2 id="gex-modal-title">{{gdEjercicioEditandoId ? 'Editar Ejercicio' : 'Crear Nuevo Ejercicio'}}</h2>
                <p>{{gdEjercicioEditandoId ? 'Actualiza los datos de tu biblioteca' : 'Agrega un nuevo ejercicio a la biblioteca'}}</p>
              </div>
              <button type="button" class="gex-modal-close" (click)="gdCerrarEjercicio()"
                      [disabled]="gdEjercicioGuardando" aria-label="Cerrar ventana">×</button>
            </header>

            <div class="gex-modal-scroll">
              <label class="gex-field">
                <span>Nombre del Ejercicio *</span>
                <input name="gexnombre" [(ngModel)]="gdEjercicioForm.ejercicio"
                       required maxlength="150" placeholder="Ej: Flexiones de pecho" autofocus>
              </label>

              <label class="gex-field">
                <span>Descripción *</span>
                <textarea name="gexdescripcion" rows="3" [(ngModel)]="gdEjercicioForm.descripcion"
                          required maxlength="1000"
                          placeholder="Describe la técnica y objetivos del ejercicio"></textarea>
              </label>

              <div class="gex-fields-two">
                <label class="gex-field">
                  <span>Categoría *</span>
                  <select name="gexcategoria" required [(ngModel)]="gdEjercicioForm.categoria">
                    <option>Cardio</option><option>Fuerza</option>
                    <option>Flexibilidad</option><option>Funcional</option><option>Mixto</option>
                  </select>
                </label>
                <label class="gex-field">
                  <span>Dificultad *</span>
                  <select name="gexdificultad" required [(ngModel)]="gdEjercicioForm.dificultad">
                    <option>Principiante</option><option>Intermedio</option><option>Avanzado</option>
                  </select>
                </label>
              </div>

              <label class="gex-field">
                <span>Grupos Musculares</span>
                <input name="gexmusculos" [(ngModel)]="gdEjercicioForm.grupos_musculares"
                       maxlength="200" placeholder="Ej: Pecho, Tríceps, Hombros (separados por comas)">
              </label>

              <label class="gex-field">
                <span>Equipamiento *</span>
                <input name="gexequipo" [(ngModel)]="gdEjercicioForm.equipo" required
                       maxlength="120" placeholder="Ej: Mancuernas, Sin equipo, Barra">
              </label>

              <div class="gex-fields-three">
                <label class="gex-field">
                  <span>Duración (min) *</span>
                  <input name="gexduracion" type="number" [(ngModel)]="gdEjercicioForm.duracion_min"
                         required min="1" max="240" placeholder="3">
                </label>
                <label class="gex-field">
                  <span>Series</span>
                  <input name="gexseries" type="number" [(ngModel)]="gdEjercicioForm.series"
                         required min="1" max="20" placeholder="3">
                </label>
                <label class="gex-field">
                  <span>Repeticiones</span>
                  <input name="gexrepeticiones" type="number" [(ngModel)]="gdEjercicioForm.repeticiones"
                         required min="1" max="200" placeholder="12">
                </label>
              </div>

              <label class="gex-field gex-upload-field">
                <span>Video Demostrativo (Opcional)</span>
                <input #gexVideoFile hidden type="file" accept="video/mp4,video/quicktime,video/x-msvideo,video/webm,.mp4,.mov,.avi,.webm"
                       (change)="gdSeleccionarArchivoEjercicio($event,'video')">
                <button type="button" class="gex-upload-button" (click)="gexVideoFile.click()">
                  <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.7">
                    <rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>
                  </svg>
                  {{gdEjercicioArchivoVideo?.name || (gdEjercicioForm.video_url ? 'Cambiar Video' : 'Seleccionar Video')}}
                </button>
                <small>Formatos MP4, MOV, AVI o WEBM. Máximo 50 MB.</small>
              </label>

              <label class="gex-field gex-upload-field">
                <span>Imagen de Referencia (Opcional)</span>
                <input #gexImageFile hidden type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                       (change)="gdSeleccionarArchivoEjercicio($event,'imagen')">
                <button type="button" class="gex-upload-button" (click)="gexImageFile.click()">
                  <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.7">
                    <rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/>
                    <path d="m4 17 5-5 4 3 3-4 4 6"/>
                  </svg>
                  {{gdEjercicioArchivoImagen?.name || (gdEjercicioForm.imagen_url ? 'Cambiar Imagen' : 'Seleccionar Imagen')}}
                </button>
                <small>JPG, PNG o WEBP. Máximo 5 MB.</small>
              </label>

              <div class="gex-routine-section">
                <label class="gex-field">
                  <span>Rutina donde se guardará *</span>
                  <select name="gexrutina" required [(ngModel)]="gdEjercicioForm.id_rutina"
                          [disabled]="!!gdEjercicioEditandoId">
                    <option [ngValue]="0">Seleccionar rutina</option>
                    <option *ngFor="let r of rutinas" [ngValue]="r.id_rutina" [disabled]="r.estado==='Finalizado'">
                      {{r.nombre_rutina}} · {{nombreCliente(r.cliente)}}{{r.estado==='Finalizado'?' (finalizada)':''}}
                    </option>
                  </select>
                </label>
                <small>Los ejercicios se guardan en la rutina seleccionada para que el entrenador pueda utilizarlos.</small>
              </div>

              <div *ngIf="gdEjercicioError" class="gex-form-error" role="alert">{{gdEjercicioError}}</div>
            </div>

            <footer class="gex-modal-footer">
              <button type="submit" class="gex-create"
                      [disabled]="gexForm.invalid || gdEjercicioGuardando || !gdEjercicioForm.id_rutina">
                {{gdEjercicioGuardando ? 'Guardando...' : (gdEjercicioEditandoId ? 'Guardar Cambios' : 'Crear Ejercicio')}}
              </button>
              <button type="button" class="gex-cancel" [disabled]="gdEjercicioGuardando"
                      (click)="gdCerrarEjercicio()">Cancelar</button>
            </footer>
          </form>
        </div>
        <div class="gd-fitness-grid">
          <article class="gd-fitness-card" *ngFor="let e of gdEjerciciosVisibles">
            <header>
              <div><h3>{{e.ejercicio}}</h3><small>{{e.nombre_rutina}}</small></div>
              <button type="button" class="gd-fitness-more" [attr.aria-label]="'Opciones del ejercicio '+e.ejercicio"
                [attr.aria-expanded]="gdEjercicioMenuId===e.id_detalle_rutina"
                (click)="gdEjercicioMenuId=gdEjercicioMenuId===e.id_detalle_rutina?null:e.id_detalle_rutina">⋯</button>
            </header>
            <p class="gex-card-description">{{e.descripcion || e.observaciones || 'Ejercicio de '+e.nombre_socio}}</p>
            <div class="gex-card-media" *ngIf="e.video_url || e.imagen_url">
              <video *ngIf="e.video_url" [src]="e.video_url" controls playsinline preload="metadata"
                     [attr.aria-label]="'Video de '+e.ejercicio"></video>
              <img *ngIf="!e.video_url && e.imagen_url" [src]="e.imagen_url"
                   [alt]="'Imagen de referencia de '+e.ejercicio" loading="lazy">
            </div>
            <div class="gd-fitness-tags">
              <span>{{e.categoria || e.zona || 'Entrenamiento'}}</span>
              <span>{{e.dificultad || e.estado_rutina || 'Rutina'}}</span>
              <span>{{e.completado ? '✓ Completado' : 'Pendiente'}}</span>
            </div>
            <div class="gd-fitness-meta">
              <span *ngIf="e.duracion_min">{{e.duracion_min}} min</span>
              <span>{{e.series}} series × {{e.repeticiones}} rep.</span>
              <span>{{e.descanso_segundos??0}} s descanso</span>
            </div>
            <footer><span>{{e.equipo || 'Sin equipo registrado'}}</span>
              <button type="button" (click)="gdEditarEjercicio(e)" [disabled]="e.estado_rutina==='Finalizado'" [title]="e.estado_rutina==='Finalizado'?'Ejercicio de una rutina finalizada':'Editar ejercicio'">Editar</button>
            </footer>
            <div class="gd-fitness-menu" *ngIf="gdEjercicioMenuId===e.id_detalle_rutina">
              <button type="button" (click)="gdEditarEjercicio(e)" [disabled]="e.estado_rutina==='Finalizado'">Editar ejercicio</button>
              <button type="button" (click)="gdEliminarEjercicio(e)" [disabled]="e.estado_rutina==='Finalizado'">Eliminar de la rutina</button>
            </div>
          </article>
          <div *ngIf="!gdEjerciciosVisibles.length" class="gd-fitness-empty">
            <h3>No hay ejercicios que mostrar</h3>
            <p>{{gdEjerciciosBusqueda?'Prueba otra búsqueda.':'Aún no se han guardado ejercicios en las rutinas.'}}</p>
            <button type="button" (click)="gdEjerciciosBusqueda=''">Ver todos</button>
          </div>
        </div>
      </section>

      <section *ngIf="seccion==='rutinas-gymdash'" class="gf-routines" aria-label="Rutinas del gimnasio">
        <div class="gf-actions">
          <label class="gf-search" aria-label="Buscar rutinas">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>
            </svg>
            <input type="search" [(ngModel)]="gdRutinasBusqueda" placeholder="Buscar rutinas..."
                   aria-label="Buscar rutinas por nombre, categoría o entrenador">
          </label>
          <button type="button" class="gf-new" (click)="gdNuevaRutina()">
            <span aria-hidden="true">＋</span> Nueva Rutina
          </button>
        </div>
        <div class="gf-grid">
          <article class="gf-card" *ngFor="let r of gdRutinasVisibles"
                   [class.gf-card-with-video]="gdRutinaVideoDirecto(r)"
                   [attr.aria-label]="'Rutina ' + r.nombre_rutina">
            <div class="gf-card-head">
              <h3>{{r.nombre_rutina}}</h3>
              <button type="button" class="gf-more"
                      [attr.aria-label]="'Opciones de la rutina '+r.nombre_rutina"
                      [attr.aria-expanded]="gdRutinaMenuId===r.id_rutina"
                      (click)="gdRutinaMenuId=gdRutinaMenuId===r.id_rutina?null:r.id_rutina">⋯</button>
              <div class="gf-card-menu" *ngIf="gdRutinaMenuId===r.id_rutina">
                <button type="button" (click)="gdRutinaMenuId=null;gdEjerciciosRutinaSeleccionadaId=0;gdEjerciciosBusqueda='';cambiarSegcion('biblioteca-ejercicios')">Ir a Biblioteca de ejercicios</button>
              </div>
            </div>
            <p class="gf-description">{{r.descripcion || r.objetivo || 'Rutina registrada para entrenamiento personalizado.'}}</p>

            <div class="gf-video" *ngIf="gdRutinaVideoDirecto(r)">
              <video [src]="r.video_url" controls playsinline preload="metadata"
                     [attr.aria-label]="'Video tutorial de '+r.nombre_rutina"></video>
              <span class="gf-video-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3z"/></svg>
                Tutorial
              </span>
            </div>

            <div class="gf-tags" [class.gf-tags-no-video]="!gdRutinaVideoDirecto(r)">
              <span [class]="gdColorCategoria(r)">{{gdRutinaCategoria(r)}}</span>
              <span [class]="gdColorDificultad(r)">{{r.dificultad || 'Nivel por definir'}}</span>
              <span class="gf-tag-video" *ngIf="gdRutinaVideoDirecto(r)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="15" height="14" rx="2"/><path d="m18 9 4-3v12l-4-3z"/></svg> Con video
              </span>
              <a *ngIf="r.video_url && !gdRutinaVideoDirecto(r)" class="gf-video-link"
                 [href]="r.video_url" target="_blank" rel="noopener noreferrer">Ver video enlazado</a>
            </div>

            <div class="gf-stats">
              <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><circle cx="12" cy="12" r="8.3"/><path d="M12 7v5l3.3 2"/></svg>
                <strong>{{r.duracion_min ? r.duracion_min+'min' : '—'}}</strong><small>Duración</small>
              </div>
              <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m7 4 3 3-3 3-3-3zm10 10 3 3-3 3-3-3zM9 15l6-6M12 19l7-7M5 12l7-7"/></svg>
                <strong>{{r.detalles?.length || 0}}</strong><small>Ejercicios</small>
              </div>
              <div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m2-13a3 3 0 0 1 0 6m1 2a5 5 0 0 1 3 5v2"/></svg>
                <strong>{{r.id_cliente ? 1 : 0}}</strong><small>Asignados</small>
              </div>
            </div>
            <footer class="gf-card-footer">
              <span>Por {{nombreEntrenador(r.entrenador)}}</span>
              <time>{{fechaCortaLegible(r.fecha_inicio)}}</time>
            </footer>
            <p class="gf-routine-completion-line">
              {{r.ejercicios_completados || 0}} de {{r.detalles?.length || 0}} ejercicios completados por el socio
            </p>
            <button type="button" class="gf-view-exercises" (click)="gdAbrirEjerciciosRutina(r)">
              Ver ejercicios <span aria-hidden="true">›</span>
            </button>
          </article>

          <div class="gf-empty" *ngIf="!gdRutinasVisibles.length">
            <strong>No se encontraron rutinas</strong>
            <p>{{gdRutinasBusqueda ? 'Prueba con otro nombre o entrenador.' : 'Registra una nueva rutina para comenzar.'}}</p>
            <button *ngIf="gdRutinasBusqueda" type="button" (click)="gdRutinasBusqueda=''">Mostrar todas las rutinas</button>
            <button *ngIf="!gdRutinasBusqueda" type="button" (click)="gdNuevaRutina()">Nueva Rutina</button>
          </div>
        </div>

        <div class="gf-summary" aria-label="Rutinas reales por categoría">
          <article *ngFor="let c of gdResumenRutinasPorCategoria" [class]="'gf-summary-'+c.clase">
            <strong>{{c.total}}</strong><span>{{c.nombre}}</span>
          </article>
        </div>

        <div class="gf-modal-overlay" *ngIf="gdRutinaFormularioAbierto"
             (keydown.escape)="gdRutinaFormularioAbierto=false">
          <form class="gf-modal" (ngSubmit)="gdGuardarRutina()" #formRutina="ngForm"
                role="dialog" aria-modal="true" aria-labelledby="gf-modal-title">
            <header class="gf-modal-header">
              <div><h2 id="gf-modal-title">Crear Nueva Rutina</h2><p>Diseña una rutina y asígnala a un socio</p></div>
              <button type="button" class="gf-close" (click)="gdRutinaFormularioAbierto=false" aria-label="Cerrar">×</button>
            </header>

            <div class="gf-modal-body">
              <label>Nombre de la Rutina
                <input name="gfNombre" [(ngModel)]="gdRutinaForm.nombre_rutina"
                       required maxlength="150" placeholder="Ej: Cardio Intenso"
                       autocomplete="off">
              </label>
              <label>Descripción
                <textarea name="gfDescripcion" [(ngModel)]="gdRutinaForm.descripcion"
                          rows="2" maxlength="1000"
                          placeholder="Describe el objetivo y características de la rutina"></textarea>
              </label>
              <div class="gf-form-two">
                <label>Duración (min)
                  <input type="number" name="gfDuracion" min="1" max="600"
                         [(ngModel)]="gdRutinaForm.duracion_min" required>
                </label>
                <label>Nº Ejercicios previstos
                  <input type="number" name="gfEjercicios" min="1" max="30"
                         [(ngModel)]="gdRutinaForm.ejercicios_previstos" required>
                </label>
              </div>
              <div class="gf-form-two">
                <label>Categoría
                  <select name="gfCategoria" [(ngModel)]="gdRutinaForm.categoria" required>
                    <option value="" disabled>Seleccionar categoría</option>
                    <option>Cardio</option><option>Fuerza</option><option>Flexibilidad</option>
                    <option>Funcional</option><option>Mixto</option>
                  </select>
                </label>
                <label>Dificultad
                  <select name="gfDificultad" [(ngModel)]="gdRutinaForm.dificultad" required>
                    <option value="" disabled>Seleccionar dificultad</option>
                    <option>Principiante</option><option>Intermedio</option><option>Avanzado</option>
                  </select>
                </label>
              </div>
              <label>Video Tutorial (opcional)
                <input type="url" name="gfVideo" [(ngModel)]="gdRutinaForm.video_url"
                       maxlength="2048" placeholder="Enlace HTTPS del video (MP4 o WebM)">
              </label>
              <small class="gf-field-help">Puedes usar un enlace de video alojado en un servicio externo. El video no se guarda como archivo en el servidor.</small>
              <div class="gf-form-divider"></div>
              <p class="gf-assignment-title">Asignación real del entrenamiento</p>
              <div class="gf-form-two">
                <label>Socio
                  <select name="gfSocio" [(ngModel)]="gdRutinaForm.id_cliente" required>
                    <option [ngValue]="0">Seleccionar socio</option>
                    <option *ngFor="let c of clientes" [ngValue]="c.id_cliente">{{nombreCliente(c)}}</option>
                  </select>
                </label>
                <label>Entrenador
                  <select name="gfEntrenador" [(ngModel)]="gdRutinaForm.id_entrenador" required>
                    <option [ngValue]="0">Seleccionar entrenador</option>
                    <option *ngFor="let e of entrenadores" [ngValue]="e.id_entrenador">{{nombreEntrenador(e)}}</option>
                  </select>
                </label>
              </div>
              <label>Fecha de inicio
                <input type="date" name="gfInicio" [(ngModel)]="gdRutinaForm.fecha_inicio" required>
              </label>
              <p class="gf-field-help">La rutina se guardará como borrador. El entrenador añadirá los ejercicios reales antes de activarla.</p>
              <div *ngIf="error" class="gf-modal-error" role="alert">{{error}}</div>
            </div>

            <footer class="gf-modal-footer">
              <button type="submit" class="gf-submit" [disabled]="gdRutinaGuardando || !formRutina.valid || !gdRutinaForm.id_cliente || !gdRutinaForm.id_entrenador">
                {{gdRutinaGuardando ? 'Guardando...' : 'Crear Rutina'}}
              </button>
              <button type="button" class="gf-cancel" (click)="gdRutinaFormularioAbierto=false">Cancelar</button>
            </footer>
          </form>
        </div>
      </section>

      <ng-container *ngIf="seccion==='clientes'">
        <section class="gu-users" *ngIf="!clienteFormularioAbierto" aria-label="Usuarios de Mallqui Gym">
          <div class="gu-toolbar" role="search" aria-label="Buscar usuarios">
            <label class="gu-search">
              <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>
              </svg>
              <input type="search" [(ngModel)]="clientesBusqueda" (ngModelChange)="clientesPagina=1"
                     placeholder="Buscar usuarios..." aria-label="Buscar por nombre, DNI, correo o teléfono">
            </label>
            <button type="button" class="gu-new" (click)="nuevoCliente()">
              <span aria-hidden="true">＋</span> Nuevo Usuario
            </button>
          </div>

          <div class="gu-cards">
            <article class="gu-card" *ngFor="let c of clientesPaginados"
                     [attr.aria-label]="'Usuario '+nombreCliente(c)">
              <div class="gu-card-top">
                <span class="gu-avatar" aria-hidden="true">{{inicialesCliente(c)}}</span>
                <div class="gu-card-heading">
                  <h3>{{nombreCliente(c)}}</h3>
                  <p>Miembro desde {{guFechaMiembro(c)}}</p>
                </div>
                <button type="button" class="gu-menu-trigger"
                  [attr.aria-label]="'Opciones de '+nombreCliente(c)"
                  [attr.aria-expanded]="clienteMenuAbiertoId===c.id_cliente"
                  (click)="clienteMenuAbiertoId=clienteMenuAbiertoId===c.id_cliente?null:c.id_cliente">⋯</button>
                <div class="gu-popover" *ngIf="clienteMenuAbiertoId===c.id_cliente"
                     (keydown.escape)="clienteMenuAbiertoId=null">
                  <button type="button" (click)="clienteMenuAbiertoId=null;editarCliente(c)">Editar usuario</button>
                  <button type="button" (click)="clienteMenuAbiertoId=null;abrirMembresiaDeSocio(c)">Gestionar membresía</button>
                  <button type="button" *ngIf="c.estado==='Activo'"
                    (click)="clienteMenuAbiertoId=null;desactivarCliente(c.id_cliente)">Desactivar usuario</button>
                  <button type="button" *ngIf="c.estado!=='Activo'"
                    (click)="clienteMenuAbiertoId=null;editarCliente(c)">Cambiar estado</button>
                </div>
              </div>
              <div class="gu-contact">
                <p>
                  <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>
                  </svg>
                  <span>{{c.correo || 'Correo no registrado'}}</span>
                </p>
                <p>
                  <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true">
                    <path d="M8 4 5.5 4.7c-1 .3-1.8 1.4-1.5 2.5a17 17 0 0 0 12.8 12.8c1.1.3 2.2-.5 2.5-1.5L20 16l-4.5-2-2.3 2a13 13 0 0 1-5.1-5.1l2-2.3L8 4Z"/>
                  </svg>
                  <span>{{c.telefono || 'Teléfono no registrado'}}</span>
                </p>
              </div>
              <div class="gu-tags">
                <span class="gu-status"
                      [class.gu-active]="c.estado==='Activo'"
                      [class.gu-inactive]="c.estado==='Inactivo'"
                      [class.gu-suspended]="guUsuarioSuspendido(c)">
                  {{c.estado || 'Sin estado'}}
                </span>
                <span class="gu-membership" *ngIf="guMembresiaSocio(c) as plan"
                      [class.gu-premium]="guTipoMembresia(plan)==='premium'"
                      [class.gu-vip]="guTipoMembresia(plan)==='vip'">
                  {{plan}}
                </span>
                <span class="gu-membership" *ngIf="!guMembresiaSocio(c)">Sin membresía</span>
              </div>
              <p class="gu-last-activity">{{guUltimaActividad(c)}}</p>
            </article>
            <div class="gu-empty" *ngIf="!clientesPaginados.length">
              <strong>No se encontraron usuarios</strong>
              <p>{{clientesBusqueda ? 'Prueba otro nombre, correo o DNI.' : 'Registra tu primer usuario para empezar.'}}</p>
              <button type="button" (click)="clientesBusqueda='';clientesPagina=1">Mostrar todos</button>
            </div>
          </div>

          <div class="gu-summary" aria-label="Resumen de usuarios registrados">
            <div class="gu-summary-card gu-summary-total"><strong>{{clientes.length}}</strong><span>Total Usuarios</span></div>
            <div class="gu-summary-card gu-summary-active"><strong>{{clientesActivos}}</strong><span>Activos</span></div>
            <div class="gu-summary-card gu-summary-inactive"><strong>{{guUsuariosInactivos}}</strong><span>Inactivos</span></div>
            <div class="gu-summary-card gu-summary-suspended"><strong>{{guUsuariosSuspendidos}}</strong><span>Suspendidos</span></div>
          </div>
          <nav class="gu-pagination" aria-label="Navegar entre usuarios" *ngIf="clientesPaginasTotal>1">
            <span>Mostrando {{clientesPaginados.length}} de {{clientesFiltrados.length}} usuarios</span>
            <div>
              <button type="button" [disabled]="clientesPagina<=1" (click)="clientesPagina=clientesPagina-1">Anterior</button>
              <span>Página {{clientesPagina}} de {{clientesPaginasTotal}}</span>
              <button type="button" [disabled]="clientesPagina>=clientesPaginasTotal" (click)="clientesPagina=clientesPagina+1">Siguiente</button>
            </div>
          </nav>
        </section>

        <div *ngIf="clienteFormularioAbierto && !!clienteEditandoId" class="gu-modal-overlay"
             (keydown.escape)="cerrarFormularioCliente()">
          <form class="gu-modal" role="dialog" aria-modal="true" aria-labelledby="gu-edit-title"
                autocomplete="off" (ngSubmit)="guardarCliente()" #clienteNgForm="ngForm">
            <header class="gu-modal-heading">
              <div><h2 id="gu-edit-title">Editar Usuario</h2><p>Modifica los datos del socio y guarda los cambios</p></div>
              <button type="button" class="gu-close" (click)="cerrarFormularioCliente()" aria-label="Cerrar">×</button>
            </header>
            <div class="gu-modal-content">
              <label class="gu-field">Nombres
                <input name="editNombres" [(ngModel)]="clienteForm.nombres" required maxlength="100"
                       placeholder="Nombres del socio">
              </label>
              <label class="gu-field">Apellidos
                <input name="editApellidos" [(ngModel)]="clienteForm.apellidos" required maxlength="100"
                       placeholder="Apellidos del socio">
              </label>
              <label class="gu-field">DNI
                <input name="editDni" [(ngModel)]="clienteForm.dni" required minlength="8" maxlength="8"
                       inputmode="numeric" pattern="[0-9]{8}" placeholder="8 dígitos">
              </label>
              <label class="gu-field">Email
                <input name="editCorreo" type="email" [(ngModel)]="clienteForm.correo" maxlength="150"
                       placeholder="correo@ejemplo.com">
              </label>
              <label class="gu-field">Teléfono
                <input name="editTelefono" [(ngModel)]="clienteForm.telefono" maxlength="25"
                       inputmode="tel" placeholder="Ej: 999 123 456">
              </label>
              <label class="gu-field">Dirección
                <input name="editDireccion" [(ngModel)]="clienteForm.direccion"
                       placeholder="Dirección del socio">
              </label>
              <label class="gu-field">Estado
                <select name="editEstado" [(ngModel)]="clienteForm.estado">
                  <option>Activo</option>
                  <option>Inactivo</option>
                </select>
              </label>
              <div *ngIf="clienteRegistroError" class="gu-error" role="alert">{{clienteRegistroError}}</div>
              <p class="gu-help" *ngIf="clienteNgForm.invalid">
                Completa los campos obligatorios. El DNI debe tener 8 números y el correo debe ser válido.
              </p>
            </div>
            <footer class="gu-modal-footer">
              <button type="submit" class="gu-create" [disabled]="clienteNgForm.invalid || guardandoCliente">
                {{guardandoCliente ? 'Guardando...' : 'Guardar cambios'}}
              </button>
              <button type="button" class="gu-cancel" (click)="cerrarFormularioCliente()">Cancelar</button>
            </footer>
          </form>
        </div>

        <div *ngIf="clienteFormularioAbierto && !clienteEditandoId" class="gu-modal-overlay"
             (keydown.escape)="cerrarFormularioCliente()">
          <form class="gu-modal" role="dialog" aria-modal="true" aria-labelledby="gu-title"
                autocomplete="off" (ngSubmit)="guardarCliente()" #guNewForm="ngForm">
            <header class="gu-modal-heading">
              <div><h2 id="gu-title">Crear Nuevo Usuario</h2><p>Agrega un nuevo miembro al gimnasio</p></div>
              <button type="button" class="gu-close" (click)="cerrarFormularioCliente()" aria-label="Cerrar">×</button>
            </header>
            <div class="gu-modal-content">
              <label class="gu-field">Nombre Completo
                <input name="guNombreCompleto" [(ngModel)]="guNombreCompleto"
                       (ngModelChange)="guActualizarNombreCompleto()" required
                       placeholder="Ej: Juan Pérez" maxlength="200" autofocus>
              </label>
              <label class="gu-field">Email
                <input name="guCorreo" type="email" [(ngModel)]="clienteForm.correo"
                       [required]="clienteForm.crear_acceso" maxlength="150"
                       placeholder="juan.perez@email.com" autocomplete="off">
              </label>
              <label class="gu-field">Teléfono
                <input name="guTelefono" [(ngModel)]="clienteForm.telefono"
                       maxlength="25" inputmode="tel" placeholder="Ej: 999 123 456">
              </label>
              <label class="gu-field">Tipo de Membresía
                <select name="guMembresia" [(ngModel)]="guPlanElegidoId">
                  <option [ngValue]="0">Seleccionar al terminar el registro</option>
                  <option *ngFor="let p of planesOfertaPrincipal" [ngValue]="p.id_membresia">
                    {{p.nombre}}
                  </option>
                </select>
              </label>
              <small class="gu-help">La membresía elegida se confirmará y pagará en el siguiente paso. No se realiza un cobro aquí.</small>
              <div class="gu-required">
                <label class="gu-field">DNI <span class="gu-required-star">*</span>
                  <input name="guDni" [(ngModel)]="clienteForm.dni" (ngModelChange)="clienteForm.dni=limpiarDniSocio($event)" required minlength="8"
                         maxlength="8" inputmode="numeric" pattern="[0-9]{8}"
                         placeholder="8 dígitos" autocomplete="off">
                </label>
              </div>
              <label class="gu-access-toggle">
                <input type="checkbox" name="guCrearAcceso" [(ngModel)]="clienteForm.crear_acceso">
                <span>Crear acceso para ingresar al sistema</span>
              </label>
              <div class="gu-name-parts" *ngIf="clienteForm.crear_acceso">
                <label class="gu-field">Usuario de acceso
                  <input name="guUsuario" [(ngModel)]="clienteForm.nombre_usuario"
                         required maxlength="80" autocomplete="off" placeholder="Nombre de usuario">
                </label>
                <label class="gu-field">Contraseña temporal
                  <input name="guClave" type="password" [(ngModel)]="clienteForm.contrasena"
                         required minlength="8" maxlength="100" autocomplete="new-password"
                         placeholder="Mínimo 8 caracteres">
                </label>
              </div>
              <div *ngIf="clienteRegistroError" class="gu-error" role="alert">
                {{clienteRegistroError}}
              </div>
              <p class="gu-help" *ngIf="guNewForm.invalid || !clienteForm.nombres.trim() || !clienteForm.apellidos.trim()">
                Completa los campos obligatorios y escribe nombre y apellido en «Nombre Completo».
              </p>
            </div>
            <footer class="gu-modal-footer">
              <button type="submit" class="gu-create"
                      [disabled]="guNewForm.invalid || guardandoCliente || !clienteForm.nombres.trim() || !clienteForm.apellidos.trim()">
                {{guardandoCliente ? 'Guardando...' : 'Crear Usuario'}}
              </button>
              <button type="button" class="gu-cancel" (click)="cerrarFormularioCliente()">Cancelar</button>
            </footer>
          </form>
        </div>
      </ng-container>

      <ng-container *ngIf="seccion==='pagos'">
        <section class="admin-list-card">
          <div class="management-heading">
            <div>
              <h2>Historial de pagos de membresías</h2>
              <p>En un pago completado, pulsa SUNAT para revisar la boleta o factura. Confirma primero los pagos en efectivo en recepción.</p>
            </div>
            <button class="admin-secondary" type="button" (click)="cambiarSegcion('historial-ventas')">Comprobantes de ventas</button>
            <span class="big-number">{{pagos.length}}</span>
          </div>
          <div *ngIf="comprobanteDatos && seccion==='pagos'" class="mg-receipt-preview" aria-live="polite">
            <strong>{{comprobanteDatos.tipo_comprobante}} · {{comprobanteDatos.numero_comprobante}}</strong>
            <p>{{comprobanteDatos.cliente}} · {{comprobanteDatos.membresia}} · S/ {{comprobanteDatos.monto | number:'1.2-2'}}</p>
            <p>{{comprobanteDatos.nota_tributaria}}</p>
            <button type="button" class="admin-primary" (click)="imprimirComprobantePago()">Abrir / imprimir</button>
            <button type="button" class="admin-secondary" (click)="comprobanteDatos=null">Cerrar</button>
          </div>
          <div *ngIf="pagosError" class="mg-action-feedback error" role="alert">
            <strong>Pagos no disponibles</strong>
            <p>{{pagosError}}. No se mostrará una lista vacía como si no existieran pagos.</p>
            <button type="button" class="admin-secondary" (click)="cargarPagos()">Volver a consultar</button>
            <button type="button" class="admin-secondary" [disabled]="reparandoMysql" (click)="repararEsquemaMysql()">{{reparandoMysql?'Reparando...':'Respaldar y reparar MySQL'}}</button>
            <button type="button" class="admin-secondary" (click)="cambiarSegcion('configuracion')">Ver diagnóstico</button>
          </div>
          
            <div class="mg-membership-search mg-context-search" role="search" aria-label="Buscar pagos registrados">
              <label class="mg-membership-search-input" for="mg-buscar-pagos">
                <span aria-hidden="true">⌕</span>
                <input id="mg-buscar-pagos" type="search" [(ngModel)]="busquedasTablas['pagos']"
                  placeholder="Socio, plan, método, operación, fecha o estado" aria-label="Buscar pagos: Socio, plan, método, operación, fecha o estado"
                  autocomplete="off" spellcheck="false">
              </label>
              <button type="button" *ngIf="busquedasTablas['pagos']" class="mg-membership-search-clear"
                (click)="busquedasTablas['pagos']=''" aria-label="Limpiar búsqueda de pagos">Limpiar</button>
              <span class="mg-membership-search-count" role="status" aria-live="polite">
                {{pagosBuscados.length}} de {{pagos.length}} pagos
              </span>
            </div>
            <p class="mg-context-empty" *ngIf="pagos.length && !pagosBuscados.length">
              No se encontraron pagos con ese criterio.
              <button type="button" (click)="busquedasTablas['pagos']=''">Ver todos</button>
            </p>
            <div class="table-wrap"><table class="management-table"><thead><tr><th>ID</th><th>Cliente</th><th>Plan</th><th>Monto</th><th>Método</th><th>N° operación</th><th>Fecha</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
            <tr *ngFor="let p of pagosBuscados">
              <td>{{p.id_pago}}</td><td>{{clientePago(p)}}</td><td>{{planPago(p)}}</td><td>S/ {{p.monto | number:'1.2-2'}}</td><td>{{p.metodo_pago}}</td><td>{{p.numero_operacion || '-'}}</td><td>{{fecha(p.fecha_pago)}}</td><td>{{p.estado_pago}}</td>
              <td>
                <ng-container *ngIf="p.estado_pago==='Pendiente'">
                  <button type="button" [attr.aria-label]="'Confirmar el pago pendiente número '+p.id_pago" title="Confirmar este abono pendiente" (click)="confirmarPagoPendiente(p)">Confirmar abono</button>
                  <button type="button" [attr.aria-label]="'Rechazar el pago pendiente número '+p.id_pago" title="Rechazar este pago pendiente" (click)="rechazarPagoPendiente(p)">Rechazar pago</button>
                </ng-container>
                <button *ngIf="p.estado_pago==='Completado'" type="button" class="table-action"
                  (click)="verComprobantePago(p)">Ver comprobante</button>
                <app-sunat-emision *ngIf="p.estado_pago==='Completado'" origen="pago" [id]="p.id_pago" [concepto]="planPago(p)==='-' ? 'Membresía' : planPago(p)"
                  [total]="p.monto" [cliente]="clientePago(p)" [dni]="(p.cliente_membresia || p.clienteMembresia)?.cliente?.dni" (aceptado)="verComprobantePago(p)"></app-sunat-emision>
                <small *ngIf="p.estado_pago!=='Pendiente' && p.estado_pago!=='Completado'">Sin constancia</small>
              </td>
            </tr>
            <tr *ngIf="!pagos.length && !pagosCargando && !pagosError"><td colspan="9">No hay pagos registrados.</td></tr>
            <tr *ngIf="pagosCargando"><td colspan="9">Consultando pagos y solicitudes pendientes en MySQL...</td></tr>
          </tbody></table></div>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='entrenador'">
        <section class="trainer-single-layout">
          <article class="admin-form-card trainer-single-form" *ngIf="!entrenadores.length || entrenadorEditandoId">
            <div class="management-heading">
              <div>
                <h2>{{entrenadorEditandoId ? 'Editar entrenador principal' : 'Registrar entrenador principal'}}</h2>
                <p>Mallqui Gym trabaja con un solo entrenador. Sus datos se usarán en clases y rutinas.</p>
              </div>
              <span>🏋</span>
            </div>

            <form (ngSubmit)="guardarEntrenador()" autocomplete="off">
              <div class="form-row">
                <label>DNI<input [(ngModel)]="entrenadorForm.dni" name="edni" required></label>
                <label>Especialidad<input [(ngModel)]="entrenadorForm.especialidad" name="eespecialidad" placeholder="Ej. Musculación y acondicionamiento"></label>
              </div>
              <div class="form-row">
                <label>Nombres<input [(ngModel)]="entrenadorForm.nombres" name="enombres" required></label>
                <label>Apellidos<input [(ngModel)]="entrenadorForm.apellidos" name="eapellidos" required></label>
              </div>
              <div class="form-row">
                <label>Correo<input type="email" [(ngModel)]="entrenadorForm.correo" name="ecorreo" autocomplete="off"></label>
                <label>Teléfono<input [(ngModel)]="entrenadorForm.telefono" name="etelefono"></label>
              </div>
              <div class="form-row">
                <label>Fecha contratación<input type="date" [(ngModel)]="entrenadorForm.fecha_contratacion" name="efecha" required></label>
                <label>Salario<input type="number" min="0" [(ngModel)]="entrenadorForm.salario" name="esalario" required></label>
              </div>

              <ng-container *ngIf="!entrenadorEditandoId">
                <label class="trainer-access-check">
                  <input type="checkbox" [(ngModel)]="entrenadorForm.crear_acceso" name="eacceso">
                  Crear cuenta de acceso para el entrenador
                </label>
                <div class="form-row" *ngIf="entrenadorForm.crear_acceso">
                  <label>Usuario<input [(ngModel)]="entrenadorForm.nombre_usuario" name="eusuario" autocomplete="off" placeholder="Nombre de usuario"></label>
                  <label>Contraseña<input type="password" minlength="8" [(ngModel)]="entrenadorForm.contrasena" name="eclave" autocomplete="new-password"></label>
                </div>
              </ng-container>

              <div class="form-row">
                <button class="admin-primary" type="submit">{{entrenadorEditandoId ? 'Guardar cambios' : 'Registrar entrenador'}}</button>
                <button *ngIf="entrenadorEditandoId" class="admin-secondary" type="button" (click)="cancelarEdicionEntrenador()">Cancelar</button>
              </div>
            </form>
          </article>

          <article class="trainer-main-card" *ngIf="entrenadores[0] as e; else sinEntrenadorPrincipal">
            <div class="trainer-main-top">
              <div class="trainer-main-avatar">{{(e.nombres || 'E').charAt(0)}}{{(e.apellidos || '').charAt(0)}}</div>
              <div>
                <span>ENTRENADOR PRINCIPAL</span>
                <h2>{{nombreEntrenador(e)}}</h2>
                <p>{{e.especialidad || 'Sin especialidad registrada'}}</p>
              </div>
              <span class="trainer-main-status" [class.inactive]="e.estado!=='Activo'">{{e.estado}}</span>
            </div>

            <div class="trainer-main-data">
              <article><small>DNI</small><b>{{e.dni || '-'}}</b></article>
              <article><small>CORREO</small><b>{{e.correo || '-'}}</b></article>
              <article><small>TELÉFONO</small><b>{{e.telefono || '-'}}</b></article>
              <article><small>CLASES</small><b>{{e.clases_count || 0}}</b></article>
              <article><small>RUTINAS</small><b>{{e.rutinas_count || 0}}</b></article>
              <article><small>CONTRATACIÓN</small><b>{{e.fecha_contratacion || '-'}}</b></article>
            </div>

            <div class="trainer-main-note">
              <span>✓</span>
              <div>
                <b>Este entrenador se asigna como responsable principal del gimnasio.</b>
                <small>Cuando crees una clase o una rutina, el sistema lo seleccionará automáticamente.</small>
              </div>
            </div>

            <button class="admin-primary trainer-edit-button" type="button" (click)="editarEntrenador(e)">Editar datos del entrenador</button>
          </article>

          <ng-template #sinEntrenadorPrincipal>
            <article class="trainer-main-card trainer-empty-card">
              <span>🏋</span>
              <h2>Aún no hay entrenador registrado</h2>
              <p>Completa el formulario para registrar al único entrenador principal de Mallqui Gym.</p>
            </article>
          </ng-template>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='productos'">
        <div class="embedded-productos"><app-productos (productosActualizados)="sincronizarCatalogoProductos()"></app-productos></div>
      </ng-container>

      <ng-container *ngIf="seccion==='clases'">
        <section class="management-grid mg-class-page" aria-label="Gestión de clases">
          <p class="mg-clarity-intro"><strong>Clases y horarios.</strong> Completa el formulario y consulta las clases guardadas debajo. Cada acción está junto a su clase.</p>
          <article class="admin-form-card mg-class-editor">
            <div class="management-heading"><div><h2>{{claseEditandoId ? 'Editar clase' : 'Programar clase'}}</h2><p>Define el día, el horario y los cupos. Los cambios se guardan en MySQL.</p></div></div>
            <form (ngSubmit)="guardarClase()" class="mg-clarity-form">
              <label>Nombre<input [(ngModel)]="claseForm.nombre" name="clnombre" required placeholder="Ej.: Entrenamiento funcional"></label>
              <label>Descripción<input [(ngModel)]="claseForm.descripcion" name="cldescripcion" placeholder="Opcional"></label>
              <label *ngIf="entrenadorPrincipalActivo as entrenadorPrincipal">Entrenador principal
                <input [value]="nombreEntrenador(entrenadorPrincipal)" readonly></label>
              <div *ngIf="!entrenadorPrincipalActivo" class="trainer-required-note mg-required-cta" role="alert">
                <span>!</span><div><b>Falta un entrenador activo.</b><small>Regístralo antes de programar una clase.</small>
                  <button type="button" class="admin-secondary" (click)="cambiarSegcion('entrenador')">Ir a Entrenadores</button>
                </div>
              </div>
              <div class="form-row"><label>Día<select [(ngModel)]="claseForm.dia_semana" name="cldia"><option *ngFor="let d of dias">{{d}}</option></select></label><label>Cupo máximo<input type="number" min="1" [(ngModel)]="claseForm.cupo_maximo" name="clcupo"></label></div>
              <div class="form-row"><label>Hora inicio<input type="time" [(ngModel)]="claseForm.hora_inicio" name="clinicio" required></label><label>Hora fin<input type="time" [(ngModel)]="claseForm.hora_fin" name="clfin" required></label></div>
              <label>Estado<select [(ngModel)]="claseForm.estado" name="clestado"><option>Activo</option><option>Inactivo</option></select></label>
              <div class="form-row"><button class="admin-primary" type="submit" [disabled]="!entrenadorPrincipalActivo">{{claseEditandoId ? 'Guardar cambios' : 'Guardar clase'}}</button>
                <button *ngIf="claseEditandoId" class="admin-secondary" type="button" (click)="cancelarEdicionClase()">Cancelar edición</button></div>
            </form>
          </article>
          <article class="admin-list-card wide-card mg-class-list">
            <div class="management-heading"><div><h2>Clases registradas</h2><p>{{clases.length}} clases guardadas en MySQL. Para modificar una, pulsa Editar.</p></div></div>
            
            <div class="mg-membership-search mg-context-search" role="search" aria-label="Buscar clases registrados">
              <label class="mg-membership-search-input" for="mg-buscar-clases">
                <span aria-hidden="true">⌕</span>
                <input id="mg-buscar-clases" type="search" [(ngModel)]="busquedasTablas['clases']"
                  placeholder="Nombre, día, entrenador, horario o estado" aria-label="Buscar clases: Nombre, día, entrenador, horario o estado"
                  autocomplete="off" spellcheck="false">
              </label>
              <button type="button" *ngIf="busquedasTablas['clases']" class="mg-membership-search-clear"
                (click)="busquedasTablas['clases']=''" aria-label="Limpiar búsqueda de clases">Limpiar</button>
              <span class="mg-membership-search-count" role="status" aria-live="polite">
                {{clasesBuscadas.length}} de {{clases.length}} clases
              </span>
            </div>
            <p class="mg-context-empty" *ngIf="clases.length && !clasesBuscadas.length">
              No se encontraron clases con ese criterio.
              <button type="button" (click)="busquedasTablas['clases']=''">Ver todos</button>
            </p>
            <div class="table-wrap"><table class="management-table mg-class-table">
                <thead><tr><th>Clase</th><th>Entrenador</th><th>Día</th><th>Horario</th><th>Cupo</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody><tr *ngFor="let c of clasesBuscadas">
                  <td class="mg-cell-name"><b>{{c.nombre}}</b><small *ngIf="c.descripcion">{{c.descripcion}}</small></td>
                  <td>{{nombreEntrenador(c.entrenador)}}</td><td>{{c.dia_semana}}</td>
                  <td class="mg-cell-time">{{horaCorta(c.hora_inicio)}} – {{horaCorta(c.hora_fin)}}</td>
                  <td>{{c.cupo_maximo}}</td>
                  <td><span class="mg-readable-status" [class.is-active]="c.estado==='Activo'">{{c.estado}}</span></td>
                  <td><div class="mg-table-actions"><button type="button" class="table-action" [attr.aria-label]="'Editar clase '+c.nombre" title="Modificar horario, cupo o datos de esta clase" (click)="editarClase(c)">Editar</button><button *ngIf="c.estado==='Activo'" type="button" class="table-danger" [attr.aria-label]="'Desactivar clase '+c.nombre" title="Desactivar esta clase" (click)="desactivarClase(c.id_clase)">Desactivar</button></div></td>
                </tr><tr *ngIf="!clases.length"><td colspan="7">Todavía no hay clases registradas.</td></tr></tbody>
              </table></div>
          </article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='proveedores'">
        <section class="management-grid">
          <article class="admin-form-card">
            <div class="management-heading"><div><h2>{{proveedorEditandoId ? 'Editar proveedor' : 'Nuevo proveedor'}}</h2><p>{{proveedorEditandoId ? 'Modifica los datos y guarda los cambios.' : 'Registro directo en Laravel.'}}</p></div><span>▤</span></div>
            <form (ngSubmit)="guardarProveedor()">
              <div class="form-row"><label>RUC<input [(ngModel)]="proveedorForm.ruc" name="pruc" required></label><label>Razón social<input [(ngModel)]="proveedorForm.razon_social" name="prazon" required></label></div>
              <div class="form-row"><label>Contacto<input [(ngModel)]="proveedorForm.contacto" name="pcontacto"></label><label>Teléfono<input [(ngModel)]="proveedorForm.telefono" name="ptelefono"></label></div>
              <label>Correo<input type="email" [(ngModel)]="proveedorForm.correo" name="pcorreo"></label>
              <label>Dirección<input [(ngModel)]="proveedorForm.direccion" name="pdireccion"></label>
              <label>Estado<select [(ngModel)]="proveedorForm.estado" name="pestado"><option>Activo</option><option>Inactivo</option></select></label>
              <div class="form-row">
                <button class="admin-primary" type="submit">{{proveedorEditandoId ? 'Guardar cambios' : 'Guardar proveedor'}}</button>
                <button *ngIf="proveedorEditandoId" class="admin-secondary" type="button" (click)="cancelarEdicionProveedor()">Cancelar</button>
              </div>
            </form>
          </article>
          <article class="admin-list-card wide-card">
            <div class="management-heading"><div><h2>Proveedores</h2><p>{{proveedores.length}} registrados.</p></div></div>
            
            <div class="mg-membership-search mg-context-search" role="search" aria-label="Buscar proveedores registrados">
              <label class="mg-membership-search-input" for="mg-buscar-proveedores">
                <span aria-hidden="true">⌕</span>
                <input id="mg-buscar-proveedores" type="search" [(ngModel)]="busquedasTablas['proveedores']"
                  placeholder="RUC, razón social, contacto o teléfono" aria-label="Buscar proveedores: RUC, razón social, contacto o teléfono"
                  autocomplete="off" spellcheck="false">
              </label>
              <button type="button" *ngIf="busquedasTablas['proveedores']" class="mg-membership-search-clear"
                (click)="busquedasTablas['proveedores']=''" aria-label="Limpiar búsqueda de proveedores">Limpiar</button>
              <span class="mg-membership-search-count" role="status" aria-live="polite">
                {{proveedoresBuscados.length}} de {{proveedores.length}} proveedores
              </span>
            </div>
            <p class="mg-context-empty" *ngIf="proveedores.length && !proveedoresBuscados.length">
              No se encontraron proveedores con ese criterio.
              <button type="button" (click)="busquedasTablas['proveedores']=''">Ver todos</button>
            </p>
            <div class="table-wrap"><table class="management-table"><thead><tr><th>RUC</th><th>Razón social</th><th>Contacto</th><th>Teléfono</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
              <tr *ngFor="let p of proveedoresBuscados"><td>{{p.ruc}}</td><td><b>{{p.razon_social}}</b></td><td>{{p.contacto}}</td><td>{{p.telefono}}</td><td>{{p.estado}}</td><td><button class="table-action" type="button" (click)="editarProveedor(p)">Editar</button> <button *ngIf="p.estado==='Activo'" class="table-danger" type="button" (click)="desactivarProveedor(p.id_proveedor)">Desactivar</button></td></tr>
            </tbody></table></div>
          </article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='compras'">
        <section class="management-grid">
          <article class="admin-form-card"><div class="management-heading"><div><h2>Registrar compra</h2><p>Agrega varios productos antes de confirmar.</p></div><span>↓</span></div>
            <form (ngSubmit)="registrarCompra()">
              <label>Proveedor<select [(ngModel)]="compraForm.id_proveedor" name="coprov"><option [ngValue]="0">Seleccionar</option><option *ngFor="let p of proveedores" [ngValue]="p.id_proveedor">{{p.razon_social}}</option></select></label>
              <div class="form-row"><label>Producto<select [(ngModel)]="compraForm.id_producto" name="coprod"><option [ngValue]="0">Seleccionar</option><option *ngFor="let p of productos" [ngValue]="p.id_producto">{{p.nombre_producto}}</option></select></label><label>Cantidad<input type="number" min="1" [(ngModel)]="compraForm.cantidad" name="cocantidad"></label></div>
              <div class="form-row"><label>Precio compra<input type="number" step="0.01" min="0.01" [(ngModel)]="compraForm.precio_compra" name="coprecio"></label><button class="admin-secondary" type="button" (click)="agregarItemCompra()">+ Agregar producto</button></div>
              <div class="table-wrap" *ngIf="compraItems.length"><table class="management-table"><thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subtotal</th><th></th></tr></thead><tbody><tr *ngFor="let i of compraItems;let ix=index"><td>{{nombreProducto(i.id_producto)}}</td><td>{{i.cantidad}}</td><td>S/ {{i.precio_compra}}</td><td>S/ {{i.cantidad*i.precio_compra | number:'1.2-2'}}</td><td><button class="table-danger" type="button" title="Quitar de esta compra, sin borrar el producto del inventario" (click)="quitarItemCompra(ix)">Quitar de compra</button></td></tr></tbody></table></div>
              <div class="form-row"><label>Comprobante<select [(ngModel)]="compraForm.tipo_comprobante" name="cotipo"><option>Factura</option><option>Boleta</option></select></label><label>Número<input [(ngModel)]="compraForm.numero_comprobante" name="conumero" required></label></div>
              <p *ngIf="!compraItems.length || !compraForm.id_proveedor || !compraForm.numero_comprobante?.trim()" class="mg-boton-bloqueado-explicacion" role="status">
                 {{!compraForm.id_proveedor ? 'Selecciona primero un proveedor.' : !compraItems.length ? 'Agrega un producto antes de registrar la compra.' : 'Escribe el número del comprobante para finalizar.'}}
               </p>
               <button class="admin-primary" type="submit" [disabled]="compraGuardando || !compraForm.id_proveedor || !compraItems.length || !compraForm.numero_comprobante?.trim()">{{compraGuardando ? 'Guardando compra...' : 'Registrar compra (' + compraItems.length + ' productos)'}}</button>
            </form>
          </article>
          <article class="admin-list-card wide-card"><div class="management-heading"><div><h2>Compras</h2><p>{{compras.length}} registros.</p></div></div>
            <div class="mg-membership-search mg-context-search" role="search" aria-label="Buscar compras registrados">
              <label class="mg-membership-search-input" for="mg-buscar-compras">
                <span aria-hidden="true">⌕</span>
                <input id="mg-buscar-compras" type="search" [(ngModel)]="busquedasTablas['compras']"
                  placeholder="Proveedor, comprobante, fecha o estado" aria-label="Buscar compras: Proveedor, comprobante, fecha o estado"
                  autocomplete="off" spellcheck="false">
              </label>
              <button type="button" *ngIf="busquedasTablas['compras']" class="mg-membership-search-clear"
                (click)="busquedasTablas['compras']=''" aria-label="Limpiar búsqueda de compras">Limpiar</button>
              <span class="mg-membership-search-count" role="status" aria-live="polite">
                {{comprasBuscadas.length}} de {{compras.length}} compras
              </span>
            </div>
            <p class="mg-context-empty" *ngIf="compras.length && !comprasBuscadas.length">
              No se encontraron compras con ese criterio.
              <button type="button" (click)="busquedasTablas['compras']=''">Ver todos</button>
            </p>
            <div class="table-wrap"><table class="management-table"><thead><tr><th>ID</th><th>Proveedor</th><th>Comprobante</th><th>Fecha</th><th>Total</th><th>Estado</th><th>Acción</th></tr></thead><tbody><tr *ngFor="let c of comprasBuscadas"><td>{{c.id_compra}}</td><td>{{c.proveedor?.razon_social}}</td><td>{{c.tipo_comprobante}} {{c.numero_comprobante}}</td><td>{{fecha(c.fecha_compra)}}</td><td>S/ {{c.total | number:'1.2-2'}}</td><td>{{c.estado}}</td><td><button *ngIf="c.estado!=='Anulado'" class="table-danger" type="button" (click)="anularCompra(c.id_compra)">Anular</button></td></tr></tbody></table></div></article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='ventas'">
        <form class="sales-pos-form" (ngSubmit)="registrarVenta()">
          <section class="sales-pos-layout">
            <article class="admin-form-card sales-entry-card">
              <div class="management-heading">
                <div>
                  <h2><span class="sales-step-label">Paso 1</span> Agregar productos</h2>
                  <p>Selecciona el socio, el producto y la cantidad.</p>
                </div>
                <span class="sales-step-icon" aria-hidden="true">1</span>
              </div>

              <label>
                Cliente
                <select [(ngModel)]="ventaForm.id_cliente" name="vcliente" required>
                  <option [ngValue]="0" disabled>Selecciona un socio</option>
                  <option *ngFor="let c of clientes" [ngValue]="c.id_cliente">{{nombreCliente(c)}}</option>
                </select>
              </label>
              <p class="sales-field-hint" *ngIf="!ventaForm.id_cliente">
                Selecciona un socio registrado para poder emitir la boleta o factura.
              </p>
              <p class="sales-field-hint" *ngIf="!clientes.length">
                No hay socios disponibles. <button class="sales-inline-link" type="button"
                  (click)="cambiarSegcion('clientes')">Ir a Socios para registrar uno</button>
              </p>

              <div class="form-row sales-product-row">
                <label>
                  Producto
                  <select [(ngModel)]="ventaForm.id_producto" name="vproducto">
                    <option [ngValue]="0">Seleccionar producto</option>
                    <option *ngFor="let p of productos" [ngValue]="p.id_producto">
                      {{p.nombre_producto}} · Stock {{p.stock}}
                    </option>
                  </select>
                </label>
                <label>
                  Cantidad
                  <input type="number" min="1" [(ngModel)]="ventaForm.cantidad"
                       name="vcantidad" aria-label="Cantidad de unidades del producto">
                </label>
              </div>

              <button class="admin-secondary sales-add-button" type="button" (click)="agregarItemVenta()"
                [disabled]="!ventaForm.id_producto || ventaForm.cantidad < 1"
                aria-label="Agregar producto seleccionado al carrito">
                + Agregar producto al carrito
              </button>

              <div class="sales-entry-help" role="status">
                <span aria-hidden="true">{{ventaItems.length ? '✓' : 'i'}}</span>
                <p>
                  <b>{{ventaItems.length ? 'Productos agregados al carrito' : 'Primero elige un producto'}}</b>
                  <small>{{ventaItems.length ? 'Revisa las cantidades a la derecha y continúa con el cobro.' :
                    'Selecciona un producto y pulsa «Agregar producto al carrito».'}}</small>
                </p>
              </div>
            </article>

            <article class="admin-list-card sales-cart-card">
              <div class="management-heading">
                <div>
                  <h2><span class="sales-step-label">Paso 2</span> Revisar carrito</h2>
                  <p>{{ventaItems.length}} {{ventaItems.length === 1 ? 'producto agregado' : 'productos agregados'}}.</p>
                </div>
                <span class="sales-step-icon" aria-hidden="true">2</span>
              </div>

              <div class="sales-cart-empty" *ngIf="!ventaItems.length">
                <span>🛒</span>
                <div>
                  <b>El carrito está vacío</b>
                  <p>Elige un producto en el paso 1 y pulsa «Agregar producto al carrito».</p>
                </div>
              </div>

              <div class="table-wrap sales-cart-table" *ngIf="ventaItems.length">
                <table class="management-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Cant.</th>
                      <th>Precio</th>
                      <th>Subtotal</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let i of ventaItems; let ix=index">
                      <td><b>{{nombreProducto(i.id_producto)}}</b></td>
                      <td>{{i.cantidad}}</td>
                      <td>S/ {{precioProducto(i.id_producto) | number:'1.2-2'}}</td>
                      <td><b>S/ {{i.cantidad*precioProducto(i.id_producto) | number:'1.2-2'}}</b></td>
                      <td><button class="table-danger" type="button" title="Quitar del carrito, sin borrar el producto del inventario" (click)="quitarItemVenta(ix)">Quitar del carrito</button></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </article>

            <article class="admin-form-card sales-checkout-card">
              <div class="management-heading">
                <div>
                  <h2><span class="sales-step-label">Paso 3</span> Confirmar cobro</h2>
                  <p>Comprueba el importe y el método de pago antes de registrar la venta.</p>
                </div>
                <span class="sales-step-icon" aria-hidden="true">3</span>
              </div>

              <div class="sales-checkout-content">
                <div class="sales-totals">
                  <article>
                    <p>Subtotal sin IGV</p>
                    <h2>S/ {{subtotalVentaPreview | number:'1.2-2'}}</h2>
                  </article>
                  <article>
                    <p>IGV incluido {{ventaForm.igv_porcentaje}}%</p>
                    <h2>S/ {{igvVentaPreview | number:'1.2-2'}}</h2>
                  </article>
                  <article class="sales-total-main">
                    <p>Total a cobrar</p>
                    <h2>S/ {{totalVentaPreview | number:'1.2-2'}}</h2>
                  </article>
                </div>

                <div class="sales-payment-fields">
                  <label>
                    Comprobante
                    <select [(ngModel)]="ventaForm.tipo_comprobante" name="vtipo">
                      <option>Boleta</option>
                      <!-- El flujo de venta al consumidor final registra BOLETA, no factura. -->
                    </select>
                  </label>
                  <label>
                    Número
                    <input [value]="'VTA: se registra al confirmar el pago'" name="vnumero" readonly>
                  </label>
                  <label>
                    Método de pago
                    <select [(ngModel)]="ventaForm.metodo_pago" name="vmetodo">
                      <option>Efectivo</option>
                      <option>Yape</option>
                      <option>Plin</option>
                      <option>Transferencia</option>
                      <option>Tarjeta</option>
                    </select>
                  </label>
                  <label *ngIf="ventaForm.metodo_pago!=='Efectivo'">
                    Número de operación
                    <input [(ngModel)]="ventaForm.numero_operacion" name="voperacion"
                      placeholder="Número obligatorio del pago" required>
                  </label>
                </div>

                <div class="sales-checkout-actions">
                  <p class="sales-checkout-note" *ngIf="!caja?.caja_abierta">
                    La caja está cerrada. <button type="button" class="sales-inline-link"
                      (click)="irACajaParaContinuar('ventas')">Abrir caja</button> antes de cobrar. Puedes regresar sin perder el carrito.
                  </p>
                  <p class="sales-checkout-note" *ngIf="caja?.caja_abierta && !ventaItems.length">
                    Agrega al menos un producto al carrito para continuar.
                  </p>
                  <p class="sales-checkout-note" *ngIf="caja?.caja_abierta && !!ventaItems.length && !ventaForm.id_cliente">
                    Selecciona el socio que realizará la compra.
                  </p>
                  <button class="admin-primary sales-charge-button" type="submit"
                    [disabled]="ventaGuardando || !ventaItems.length || !ventaForm.id_cliente || !caja?.caja_abierta ||
                      (ventaForm.metodo_pago!=='Efectivo' && !ventaForm.numero_operacion.trim())">
                    {{ventaGuardando ? 'Registrando cobro en MySQL…' : 'Confirmar cobro · S/ ' + (totalVentaPreview | number:'1.2-2')}}
                  </button>
                </div>
              </div>
            </article>
          </section>
        </form>
      </ng-container>

      <ng-container *ngIf="seccion==='caja'">
        <div class="mg-wizard-attention" *ngIf="moduloPendienteTrasCaja" role="status">
          <strong>Estabas registrando {{moduloPendienteTrasCaja==='ventas' ? 'una venta' : 'una membresía'}}.</strong>
          <p>{{caja?.caja_abierta ? 'La caja está abierta. Puedes regresar al cobro con los datos que habías seleccionado.' : 'Abre la caja para continuar. No se han eliminado los datos de tu formulario.'}}</p>
          <button type="button" class="admin-primary" *ngIf="caja?.caja_abierta" (click)="volverAlCobroPendiente()">Volver a {{moduloPendienteTrasCaja==='ventas' ? 'la venta' : 'la membresía'}} →</button>
        </div>
        <section class="management-grid">
          <article class="admin-form-card" *ngIf="!caja?.caja_abierta"><div class="management-heading"><div><h2>Abrir caja</h2><p>Necesaria para cobrar en efectivo.</p></div><span>$</span></div><form (ngSubmit)="abrirCaja()"><label>Monto inicial<input type="number" min="0" step="0.01" [(ngModel)]="cajaAbrirForm.monto_inicial" name="camonto"></label><label>Observación<input [(ngModel)]="cajaAbrirForm.observacion" name="caobs"></label><button class="admin-primary" type="submit">Abrir caja</button></form></article>
          <article class="admin-form-card" *ngIf="caja?.caja_abierta"><div class="management-heading"><div><h2>Caja abierta</h2><p>Monto esperado: S/ {{caja?.resumen?.monto_esperado ?? 0 | number:'1.2-2'}}</p></div><span>$</span></div><form (ngSubmit)="movimientoCaja()"><div class="form-row"><label>Tipo<select [(ngModel)]="movCajaForm.tipo" name="mctipo"><option>Ingreso</option><option>Egreso</option></select></label><label>Monto<input type="number" min="0.01" step="0.01" [(ngModel)]="movCajaForm.monto" name="mcmonto"></label></div><label>Descripción<input [(ngModel)]="movCajaForm.descripcion" name="mcdesc" required></label><button class="admin-primary" type="submit">Registrar movimiento</button></form><hr><form (ngSubmit)="cerrarCaja()"><label>Monto real contado<input type="number" min="0" step="0.01" [(ngModel)]="cajaCerrarForm.monto_real" name="ccmonto"></label><button class="admin-secondary" type="submit">Cerrar caja</button></form></article>
          <article class="admin-list-card wide-card"><div class="management-heading"><div><h2>Historial de cajas</h2><p>{{historialCaja.length}} registros.</p></div></div><div class="table-wrap"><table class="management-table"><thead><tr><th>ID</th><th>Apertura</th><th>Cierre</th><th>Inicial</th><th>Esperado</th><th>Real</th><th>Estado</th></tr></thead><tbody><tr *ngFor="let c of historialCaja"><td>{{c.id_caja}}</td><td>{{fecha(c.fecha_apertura)}}</td><td>{{fecha(c.fecha_cierre)}}</td><td>S/ {{c.monto_inicial}}</td><td>S/ {{c.monto_esperado ?? '-'}}</td><td>S/ {{c.monto_real ?? '-'}}</td><td>{{c.estado}}</td></tr></tbody></table></div></article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='historial-ventas'">
        <section class="admin-list-card">
          <div class="management-heading">
            <div><h2>Historial de ventas</h2><p>{{ventas.length}} operaciones registradas.</p></div>

          </div>
          
            <div class="mg-membership-search mg-context-search" role="search" aria-label="Buscar ventas registrados">
              <label class="mg-membership-search-input" for="mg-buscar-historialVentas">
                <span aria-hidden="true">⌕</span>
                <input id="mg-buscar-historialVentas" type="search" [(ngModel)]="busquedasTablas['historialVentas']"
                  placeholder="Cliente, comprobante, fecha, método o estado" aria-label="Buscar ventas: Cliente, comprobante, fecha, método o estado"
                  autocomplete="off" spellcheck="false">
              </label>
              <button type="button" *ngIf="busquedasTablas['historialVentas']" class="mg-membership-search-clear"
                (click)="busquedasTablas['historialVentas']=''" aria-label="Limpiar búsqueda de ventas">Limpiar</button>
              <span class="mg-membership-search-count" role="status" aria-live="polite">
                {{ventasBuscadas.length}} de {{ventas.length}} ventas
              </span>
            </div>
            <p class="mg-context-empty" *ngIf="ventas.length && !ventasBuscadas.length">
              No se encontraron ventas con ese criterio.
              <button type="button" (click)="busquedasTablas['historialVentas']=''">Ver todos</button>
            </p>
            <div class="table-wrap">
            <table class="management-table">
              <thead><tr><th>ID</th><th>Cliente</th><th>Registro de venta</th><th>Fecha</th><th>Método</th><th>Total</th><th>Estado</th><th>Comprobante SUNAT</th></tr></thead>
              <tbody>
                <tr *ngFor="let v of ventasBuscadas">
                  <td>{{v.id_venta || v.id || '—'}}</td>
                  <td>{{nombreClienteVenta(v.cliente)}}</td>
                  <td>Venta: {{v.numero_comprobante || (v.id_venta || v.id)}}<small> · Número fiscal solo tras emisión SUNAT</small></td>
                  <td>{{fecha(v.fecha_venta || v.fecha)}}</td>
                  <td>{{v.metodo_pago}}</td>
                  <td><b>S/ {{v.total | number:'1.2-2'}}</b></td>
                  <td>{{v.estado || 'Registrado'}}</td>
                  <td>
                    <app-sunat-emision *ngIf="v.estado==='Registrado' && v.id_venta" origen="venta" [id]="v.id_venta" concepto="Venta de productos"
                      [total]="v.total" [cliente]="nombreClienteVenta(v.cliente)" [dni]="v.cliente?.dni"></app-sunat-emision>
                    <button class="admin-secondary" type="button" (click)="abrirRegistroBoletaVenta(v)">Vincular boleta emitida</button></td>
                </tr>
                <tr *ngIf="!ventas.length"><td colspan="8">Aún no hay ventas registradas.</td></tr>
              </tbody>

            </table>
          </div>
          <section *ngIf="ventaBoletaSeleccionada" class="admin-form-card" aria-label="Vincular boleta electrónica SUNAT">
            <div class="management-heading">
              <div>
                <small>BOLETA DE VENTA ELECTRÓNICA · SUNAT</small>
                <h2>Vincular boleta original de la venta #{{ventaBoletaSeleccionada.id_venta || ventaBoletaSeleccionada.id}}</h2>
                <p>Primero emite la boleta oficialmente en SUNAT SEE-SOL o en el sistema de emisión autorizado. Después copia los datos fiscales originales. Esto no genera una boleta por sí solo.</p>
                <a href="https://www.gob.pe/7334-sistema-de-emision-electronica-sol-emitir-boleta-de-venta-electronica"
                   target="_blank" rel="noopener noreferrer">Cómo emitir la boleta en SUNAT</a>
              </div>
              <button type="button" class="admin-secondary" [disabled]="guardandoBoletaSunat" (click)="cerrarRegistroBoletaVenta()">Cerrar</button>
            </div>
            <form (ngSubmit)="vincularBoletaElectronicaVenta()" class="member-form">
              <div class="form-row">
                <label>RUC emisor<input name="boletaRuc" [(ngModel)]="boletaSunatForm.ruc_emisor" maxlength="11" required></label>
                <label>Razón social emisora<input name="boletaRazon" [(ngModel)]="boletaSunatForm.razon_social_emisor" required></label>
                <label>Dirección del emisor<input name="boletaDireccion" [(ngModel)]="boletaSunatForm.direccion_emisor"></label>
              </div>
              <div class="form-row">
                <label>Serie oficial<input name="boletaSerie" [(ngModel)]="boletaSunatForm.serie" placeholder="B001" maxlength="4" required></label>
                <label>Correlativo oficial<input name="boletaCorrelativo" type="number" min="1" [(ngModel)]="boletaSunatForm.correlativo" required></label>
                <label>Fecha de emisión<input name="boletaFecha" type="date" [(ngModel)]="boletaSunatForm.fecha_emision" required></label>
              </div>
              <div class="form-row">
                <label>Documento del cliente<input name="boletaDni" [(ngModel)]="boletaSunatForm.numero_documento_cliente"></label>
                <label>Nombre del cliente<input name="boletaCliente" [(ngModel)]="boletaSunatForm.nombre_cliente"></label>
                <label>Total S/<input name="boletaTotal" type="number" step="0.01" [(ngModel)]="boletaSunatForm.total" readonly></label>
                <label>IGV S/<input name="boletaIgv" type="number" step="0.01" [(ngModel)]="boletaSunatForm.igv" readonly></label>
              </div>
              <div class="form-row">
                <label>Emisor autorizado
                  <select name="boletaProveedor" [(ngModel)]="boletaSunatForm.proveedor_emision">
                    <option value="SUNAT SEE-SOL">SUNAT SEE-SOL</option>
                    <option value="PSE">PSE / proveedor autorizado</option>
                    <option value="OSE">OSE / operador autorizado</option>
                  </select>
                </label>
                <label>Estado reportado por el emisor
                  <select name="boletaEstado" [(ngModel)]="boletaSunatForm.estado_sunat">
                    <option value="INFORMADA">Informada</option>
                    <option value="ACEPTADA">Aceptada</option>
                  </select>
                </label>
                <label>Referencia oficial del emisor<input name="boletaReferencia" [(ngModel)]="boletaSunatForm.referencia_proveedor" required></label>
                <label>CDR del emisor (si aplica)<input name="boletaCdr" [(ngModel)]="boletaSunatForm.cdr_codigo"></label>
              </div>
              <div class="form-row">
                <label>Valor resumen del XML / emisor<input name="boletaResumen" [(ngModel)]="boletaSunatForm.valor_resumen" required></label>
              </div>
              <div class="form-row">
                <label>Contenido ORIGINAL del código QR SUNAT
                  <textarea name="boletaQrOriginal" rows="3" [(ngModel)]="boletaSunatForm.qr_texto" required
                    placeholder="RUC|03|B001|NÚMERO|IGV|TOTAL|FECHA|TIPO_DOC|DOC|VALOR_RESUMEN"></textarea>
                </label>
              </div>
              <p>El sistema verificará que el QR coincida con el RUC, serie, número, fecha, cliente, IGV, total y resumen. Para acreditar validez tributaria, consulta también en SUNAT.</p>
              <button class="admin-primary" type="submit" [disabled]="guardandoBoletaSunat">
                {{guardandoBoletaSunat ? 'Vinculando boleta...' : 'Vincular boleta original'}}
              </button>
            </form>
          </section>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='gastos'">
        <section class="operation-locked-main expense-fetch-note" *ngIf="cajaCargando">
          <h2>Consultando estado de caja</h2>
          <p>Revisando la caja actual y sus movimientos guardados en MySQL.</p>
        </section>
        <section class="operation-locked-main expense-fetch-note" *ngIf="!cajaCargando && cajaError">
          <small>NO SE PUDO CONSULTAR CAJA</small>
          <h2>Estado de caja sin verificar</h2>
          <p>{{cajaError}}. No se permite registrar egresos hasta confirmar el saldo.</p>
          <button type="button" class="admin-secondary" (click)="cargarCaja()">Volver a consultar</button>
        </section>
        <ng-container *ngIf="!cajaCargando && !cajaError">
          <section class="operation-locked-state" *ngIf="!caja?.caja_abierta; else gastosCajaAbierta">
            <div class="operation-locked-main">
              <span class="operation-locked-icon">▣</span>
              <small>{{cajaInconsistente ? 'REVISIÓN NECESARIA' : 'CAJA SIN APERTURA ACTIVA'}}</small>
              <h2>{{cajaInconsistente ? 'El historial y el estado actual no coinciden' : 'No hay caja abierta para registrar gastos'}}</h2>
              <p>{{cajaInconsistente ? 'El historial registra una caja abierta, pero la consulta de la caja actual no la encontró. Revisa Caja antes de mover dinero.' : 'Puedes revisar el historial. Para registrar un nuevo gasto primero debes abrir la caja en el módulo Caja.'}}</p>
              <button type="button" class="admin-primary" (click)="cambiarSegcion('caja')">
                {{cajaInconsistente ? 'Revisar estado de caja' : 'Abrir caja'}}
              </button>
            </div>
            <article class="operation-locked-side">
              <span>Última caja registrada</span>
              <ng-container *ngIf="historialCaja[0] as ultima; else sinHistorialCaja">
                <h3>{{etiquetaCaja(ultima)}}</h3>
                <p>{{ultima.estado || 'Sin estado registrado'}} · Apertura: {{fecha(ultima.fecha_apertura)}}</p>
                <div><small>Monto inicial</small><b>S/ {{ultima.monto_inicial ?? 0 | number:'1.2-2'}}</b></div>
                <div *ngIf="ultima.fecha_cierre && ultima.monto_real != null">
                  <small>Monto contado al cierre</small><b>S/ {{ultima.monto_real | number:'1.2-2'}}</b>
                </div>
                <p class="expense-no-close" *ngIf="!ultima.fecha_cierre">Esta caja no tiene cierre confirmado en el historial.</p>
              </ng-container>
              <ng-template #sinHistorialCaja>
                <h3>Sin cajas registradas</h3>
                <p>Al abrir la primera caja aparecerá aquí.</p>
              </ng-template>
            </article>
          </section>
          <section class="expense-history-card" *ngIf="!caja?.caja_abierta && historialCaja.length">
            <div class="management-heading">
              <div><h2>Historial reciente de caja</h2><p>Registros conservados en MySQL; consultar no modifica ningún movimiento.</p></div>
              <button type="button" class="admin-secondary" (click)="cambiarSegcion('caja')">Ver caja y movimientos</button>
            </div>
            <div class="table-wrap">
              <table class="management-table">
                <thead><tr><th>Caja</th><th>Apertura</th><th>Cierre</th><th>Estado</th><th>Monto inicial</th><th>Contado al cierre</th></tr></thead>
                <tbody>
                  <tr *ngFor="let fila of historialCaja.slice(0,5)">
                    <td>{{etiquetaCaja(fila)}}</td>
                    <td>{{fecha(fila.fecha_apertura)}}</td>
                    <td>{{fila.fecha_cierre ? fecha(fila.fecha_cierre) : 'Sin cierre'}}</td>
                    <td>{{fila.estado || 'Sin información'}}</td>
                    <td>S/ {{fila.monto_inicial ?? 0 | number:'1.2-2'}}</td>
                    <td>{{fila.fecha_cierre && fila.monto_real != null ? 'S/ ' + (fila.monto_real | number:'1.2-2') : 'Pendiente de cierre'}}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          <ng-template #gastosCajaAbierta>
            <section class="management-grid">
              <article class="admin-form-card">
                <div class="management-heading">
                  <div>
                    <h2>Registrar gasto</h2>
                    <p>{{etiquetaCaja(caja?.caja)}} · saldo esperado S/ {{caja?.resumen?.monto_esperado ?? 0 | number:'1.2-2'}}</p>
                  </div>
                  <span>↓</span>
                </div>
                <form (ngSubmit)="registrarGasto()">
                  <label>Descripción
                    <input [(ngModel)]="gastoForm.descripcion" name="gasto_descripcion" required minlength="3" placeholder="Ej. compra de productos de limpieza">
                  </label>
                  <label>Monto S/
                    <input type="number" min="0.01" step="0.01" [(ngModel)]="gastoForm.monto" name="gasto_monto" required>
                  </label>
                  <button class="admin-primary" type="submit" [disabled]="!gastoForm.descripcion.trim() || gastoForm.monto<=0">Registrar gasto</button>
                </form>
              </article>
              <article class="admin-list-card wide-card">
                <div class="management-heading">
                  <div><h2>Gastos de la caja actual</h2><p>{{gastosActuales.length}} egresos registrados.</p></div>
                  <strong class="expense-total">S/ {{totalGastosCajaActual | number:'1.2-2'}}</strong>
                </div>
                <div class="table-wrap" *ngIf="gastosActuales.length; else sinGastosCaja">
                  <table class="management-table">
                    <thead><tr><th>Fecha</th><th>Descripción</th><th>Origen</th><th>Monto</th><th>Estado</th></tr></thead>
                    <tbody>
                      <tr *ngFor="let g of gastosActuales">
                        <td>{{fecha(g.fecha_movimiento)}}</td>
                        <td><b>{{g.descripcion}}</b></td>
                        <td>{{g.origen}}</td>
                        <td><b>S/ {{g.monto | number:'1.2-2'}}</b></td>
                        <td>{{g.estado}}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <ng-template #sinGastosCaja>
                  <div class="admin-empty-state compact">
                    <span>✓</span><b>Sin gastos en esta caja</b><p>Aún no se han registrado egresos durante la caja actual.</p>
                  </div>
                </ng-template>
              </article>
            </section>
          </ng-template>
        </ng-container>
      </ng-container>

      <ng-container *ngIf="seccion==='inventario'">
        <section class="admin-list-card" aria-label="Control de existencias de productos">
          <div class="management-heading">
            <div>
              <span class="mg-stock-label">CONTROL DE EXISTENCIAS</span>
              <h2>Stock disponible</h2>
              <p>Revisa cuántas unidades hay en el gimnasio. Los cambios se registran en Movimientos de stock; los datos del producto se editan en Productos.</p>
            </div>
            <div class="mg-stock-actions">
              <button type="button" class="admin-secondary" (click)="cargarStockPanel()" [disabled]="stockConsultando">
                {{stockConsultando ? 'Consultando…' : '↻ Actualizar existencias'}}
              </button>
              <button type="button" class="admin-secondary" (click)="cambiarSegcion('compras')">Registrar compra</button>
              <button type="button" class="admin-primary" (click)="cambiarSegcion('kardex')">Registrar ajuste de stock</button>
            </div>
          </div>

          <div *ngIf="stockConsultando" class="mg-stock-loading" role="status" aria-live="polite">
            Consultando las existencias registradas en MySQL…
          </div>
          <div *ngIf="!stockConsultando && stockError" class="mg-stock-error" role="alert">
            <b>No se pudo consultar el stock.</b>
            <p>{{stockError}} No se han borrado productos ni existencias.</p>
            <button type="button" class="admin-secondary" (click)="cargarStockPanel()">Volver a consultar</button>
          </div>

          <ng-container *ngIf="!stockConsultando && !stockError">
            <div class="mg-stock-summary">
              <article><small>PRODUCTOS REGISTRADOS</small><strong>{{productos.length}}</strong><span>Artículos en el catálogo</span></article>
              <article><small>UNIDADES DISPONIBLES</small><strong>{{stockUnidadesTotales}}</strong><span>Cantidad física registrada</span></article>
              <article><small>STOCK BAJO</small><strong>{{stockProductosBajos}}</strong><span>Al mínimo configurado o por debajo</span></article>
              <article><small>AGOTADOS</small><strong>{{stockProductosAgotados}}</strong><span>Sin unidades disponibles</span></article>
            </div>

            <div class="mg-stock-toolbar">
              <label class="mg-stock-search">Buscar por producto o código
                <input type="search" [(ngModel)]="stockBusqueda" placeholder="Ej. guantes o ACC-001" autocomplete="off"
                       aria-label="Buscar productos por nombre o código">
              </label>
              <label class="mg-stock-select">Mostrar
                <select [(ngModel)]="stockFiltro" aria-label="Filtrar por nivel de stock">
                  <option value="todos">Todos los productos</option>
                  <option value="bajo">Stock bajo</option>
                  <option value="agotado">Agotados</option>
                </select>
              </label>
            </div>

            <div class="table-wrap">
              <table class="management-table">
                <thead>
                  <tr><th>Producto</th><th>Código</th><th>Existencias</th><th>Mínimo</th><th>Estado de stock</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let p of stockProductosFiltrados">
                    <td>
                      <img *ngIf="fotoProductoDisponibleDashboard(p.foto)" [src]="p.foto" width="36" height="36"
                        alt="" loading="lazy" style="object-fit:contain;vertical-align:middle;margin-right:8px">
                      <b>{{p.nombre_producto}}</b>
                    </td>
                    <td>{{p.codigo_producto || 'Sin código'}}</td>
                    <td><b>{{p.stock ?? 0}}</b> {{p.unidad_medida || 'unid.'}}</td>
                    <td>{{p.stock_minimo ?? 0}}</td>
                    <td>
                      <span [class.mg-stock-warning]="stockEstadoProducto(p)!=='Disponible'">
                        {{stockEstadoProducto(p)}}
                      </span>
                    </td>
                  </tr>
                  <tr *ngIf="!productos.length"><td colspan="5">
                    No hay productos registrados en la base de datos consultada. Primero regístralos en Productos.
                  </td></tr>
                  <tr *ngIf="productos.length && !stockProductosFiltrados.length"><td colspan="5">
                    No hay productos con los filtros seleccionados.
                  </td></tr>
                </tbody>
              </table>
            </div>
            <p class="mg-stock-footnote">Se muestran {{stockProductosFiltrados.length}} de {{productos.length}} productos. Las compras y ventas modifican existencias según sus operaciones guardadas. Los ajustes manuales quedan en Movimientos de stock.</p>
            <div class="mg-stock-actions mg-stock-foot-actions">
              <button type="button" class="admin-secondary" (click)="cambiarSegcion('kardex')">Ver historial de movimientos</button>
              <button type="button" class="admin-secondary" (click)="cambiarSegcion('productos')">Editar productos del catálogo</button>
            </div>
          </ng-container>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='kardex'">
        <section class="management-grid">
          <article class="admin-form-card">
            <div class="management-heading">
              <div><h2>Ajustar stock</h2><p>Usa esta opción para correcciones, mermas o ingresos manuales que no provienen de una compra.</p></div><span>↕</span>
            </div>
            <form (ngSubmit)="ajustarStock()">
              <label>Producto
                <select [(ngModel)]="ajusteForm.id_producto" name="ajproducto" required>
                  <option [ngValue]="0">Seleccionar</option>
                  <option *ngFor="let p of productos" [ngValue]="p.id_producto">{{p.nombre_producto}} · Stock {{p.stock}}</option>
                </select>
              </label>
              <div class="form-row">
                <label>Tipo<select [(ngModel)]="ajusteForm.tipo" name="ajtipo"><option>Entrada</option><option>Salida</option></select></label>
                <label>Cantidad<input type="number" min="1" [(ngModel)]="ajusteForm.cantidad" name="ajcantidad" required></label>
              </div>
              <label>Motivo<input [(ngModel)]="ajusteForm.motivo" name="ajmotivo" required minlength="3" placeholder="Ej. Corrección de conteo físico"></label>
              <button class="admin-primary" type="submit" [disabled]="!ajusteForm.id_producto || ajusteForm.cantidad<1 || !ajusteForm.motivo.trim()">Registrar ajuste</button>
            </form>
          </article>

          <article class="admin-list-card wide-card">
            <div class="management-heading">
              <div><h2>Movimientos de inventario</h2><p>{{kardex.length}} movimientos registrados. Cada movimiento conserva su origen y saldo.</p></div>

            </div>
            
            <div class="mg-membership-search mg-context-search" role="search" aria-label="Buscar movimientos registrados">
              <label class="mg-membership-search-input" for="mg-buscar-kardex">
                <span aria-hidden="true">⌕</span>
                <input id="mg-buscar-kardex" type="search" [(ngModel)]="busquedasTablas['kardex']"
                  placeholder="Producto, fecha, tipo o motivo" aria-label="Buscar movimientos: Producto, fecha, tipo o motivo"
                  autocomplete="off" spellcheck="false">
              </label>
              <button type="button" *ngIf="busquedasTablas['kardex']" class="mg-membership-search-clear"
                (click)="busquedasTablas['kardex']=''" aria-label="Limpiar búsqueda de movimientos">Limpiar</button>
              <span class="mg-membership-search-count" role="status" aria-live="polite">
                {{kardexBuscado.length}} de {{kardex.length}} movimientos
              </span>
            </div>
            <p class="mg-context-empty" *ngIf="kardex.length && !kardexBuscado.length">
              No se encontraron movimientos con ese criterio.
              <button type="button" (click)="busquedasTablas['kardex']=''">Ver todos</button>
            </p>
            <div class="table-wrap">
              <table class="management-table">
                <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th>Cantidad</th><th>Stock anterior</th><th>Stock nuevo</th><th>Motivo / origen</th></tr></thead>
                <tbody>
                  <tr *ngFor="let k of kardexBuscado">
                    <td>{{fecha(k.fecha || k.created_at)}}</td>
                    <td><b>{{k.producto?.nombre_producto || k.nombre_producto || nombreProducto(k.id_producto)}}</b></td>
                    <td>{{k.tipo || k.tipo_movimiento || '-'}}</td>
                    <td>{{k.cantidad ?? '-'}}</td>
                    <td>{{k.stock_anterior ?? '-'}}</td>
                    <td><b>{{k.stock_nuevo ?? k.stock_actual ?? '-'}}</b></td>
                    <td>{{k.motivo || k.origen || k.descripcion || '-'}}</td>
                  </tr>
                  <tr *ngIf="!kardex.length"><td colspan="7">Todavía no hay movimientos de Kardex.</td></tr>
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='reporte-asistencias'">
        <section class="report-grid">
          <article><span>✓</span><p>Total asistencias</p><h2>{{reporteAsistencias?.total ?? 0}}</h2></article>
          <article><span>◷</span><p>Desde</p><h2>{{reporteAsistencias?.desde || '-'}}</h2></article>
          <article><span>◷</span><p>Hasta</p><h2>{{reporteAsistencias?.hasta || '-'}}</h2></article>
        </section>
        <section class="admin-list-card">
          <div class="management-heading"><div><h2>Asistencias por día</h2><p>Reporte calculado directamente desde MySQL.</p></div></div>
          <div class="table-wrap">
            <table class="management-table">
              <thead><tr><th>Fecha</th><th>Total de asistencias</th></tr></thead>
              <tbody>
                <tr *ngFor="let d of reporteAsistencias?.por_dia"><td>{{d.fecha}}</td><td><b>{{d.total}}</b></td></tr>
                <tr *ngIf="!reporteAsistencias?.por_dia?.length"><td colspan="2">No hay asistencias para el periodo actual.</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='categorias'">
        <section class="management-grid">
          <article class="admin-form-card">
            <div class="management-heading"><div><h2>{{categoriaEditandoId ? 'Editar categoría' : 'Nueva categoría'}}</h2><p>{{categoriaEditandoId ? 'Actualiza la categoría seleccionada.' : 'Organiza los productos del gimnasio.'}}</p></div><span>▦</span></div>
            <form (ngSubmit)="guardarCategoria()">
              <label>Nombre<input [(ngModel)]="categoriaForm.nombre_categoria" name="catnombre" required></label>
              <label>Descripción<input [(ngModel)]="categoriaForm.descripcion" name="catdescripcion"></label>
              <label>Estado<select [(ngModel)]="categoriaForm.estado" name="catestado"><option>Activo</option><option>Inactivo</option></select></label>
              <div class="form-row">
                <button class="admin-primary" type="submit">{{categoriaEditandoId ? 'Guardar cambios' : 'Guardar categoría'}}</button>
                <button *ngIf="categoriaEditandoId" class="admin-secondary" type="button" (click)="cancelarEdicionCategoria()">Cancelar</button>
              </div>
            </form>
          </article>
          <article class="admin-list-card wide-card">
            <div class="management-heading"><div><h2>Categorías</h2><p>{{categorias.length}} registradas.</p></div></div>
            
            <div class="mg-membership-search mg-context-search" role="search" aria-label="Buscar categorías registrados">
              <label class="mg-membership-search-input" for="mg-buscar-categorias">
                <span aria-hidden="true">⌕</span>
                <input id="mg-buscar-categorias" type="search" [(ngModel)]="busquedasTablas['categorias']"
                  placeholder="Nombre, descripción o estado" aria-label="Buscar categorías: Nombre, descripción o estado"
                  autocomplete="off" spellcheck="false">
              </label>
              <button type="button" *ngIf="busquedasTablas['categorias']" class="mg-membership-search-clear"
                (click)="busquedasTablas['categorias']=''" aria-label="Limpiar búsqueda de categorías">Limpiar</button>
              <span class="mg-membership-search-count" role="status" aria-live="polite">
                {{categoriasBuscadas.length}} de {{categorias.length}} categorías
              </span>
            </div>
            <p class="mg-context-empty" *ngIf="categorias.length && !categoriasBuscadas.length">
              No se encontraron categorías con ese criterio.
              <button type="button" (click)="busquedasTablas['categorias']=''">Ver todos</button>
            </p>
            <div class="table-wrap"><table class="management-table"><thead><tr><th>ID</th><th>Nombre</th><th>Descripción</th><th>Productos</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
              <tr *ngFor="let c of categoriasBuscadas"><td>{{c.id_categoria}}</td><td><b>{{c.nombre_categoria}}</b></td><td>{{c.descripcion || '-'}}</td><td>{{c.productos_count ?? 0}}</td><td>{{c.estado}}</td><td><button class="table-action" type="button" (click)="editarCategoria(c)">Editar</button> <button *ngIf="c.estado==='Activo'" class="table-danger" type="button" (click)="desactivarCategoria(c.id_categoria)">Desactivar</button></td></tr>
              <tr *ngIf="!categorias.length"><td colspan="6">No hay categorías registradas.</td></tr>
            </tbody></table></div>
          </article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='reservas'">
        <section class="management-grid mg-reservas-ui" aria-label="Gestión de reservas">
          <article class="admin-form-card">
            <div class="management-heading">
              <div>
                <h2>{{reservaEditandoId ? 'Editar reserva' : 'Registrar reserva'}}</h2>
                <p>Selecciona al socio, la clase y la fecha.</p>
              </div>
            </div>
            <div class="mg-reserva-prerequisito" *ngIf="!clientes.length || !clases.length" role="status">
              <strong>Antes de registrar una reserva</strong>
              <p>{{!clientes.length ? 'No hay socios disponibles. Registra un socio primero.' : 'No hay clases disponibles. Registra una clase con horario y cupos.'}}</p>
              <button type="button" class="admin-secondary" (click)="cambiarSegcion(!clientes.length ? 'clientes' : 'clases')">
                {{!clientes.length ? 'Ir a Socios' : 'Ir a Clases y horarios'}}
              </button>
            </div>
            <form (ngSubmit)="guardarReservaAdmin()">
              <label><span class="mg-reserva-label">Socio</span>
                <select name="resSocio" style="font-size:16px!important" [(ngModel)]="reservaForm.id_cliente" (ngModelChange)="reservaError=''" required>
                  <option [ngValue]="0">Selecciona un socio</option>
                  <option *ngFor="let c of clientes" [ngValue]="c.id_cliente" [disabled]="c.estado!=='Activo'">
                    {{nombreCliente(c)}} · {{c.dni}}
                  </option>
                </select>
              </label>
              <label><span class="mg-reserva-label">Clase y horario</span>
                <select name="resClase" style="font-size:16px!important" [(ngModel)]="reservaForm.id_clase" (ngModelChange)="ajustarFechaAlElegirClase()" required>
                  <option [ngValue]="0">Selecciona una clase</option>
                  <option *ngFor="let c of clases" [ngValue]="c.id_clase" [disabled]="c.estado!=='Activo'">
                    {{c.nombre}} · {{c.dia_semana}} · {{c.hora_inicio}}
                  </option>
                </select>
              </label>
              <label><span class="mg-reserva-label">Fecha de la clase</span>
                <input type="date" name="resFecha" style="font-size:16px!important" [(ngModel)]="reservaForm.fecha_clase" (ngModelChange)="reservaError=''"
                  [min]="fechaMinimaReserva" [attr.aria-describedby]="'mg-ayuda-reserva'" required>
              </label>
              <p class="mg-reserva-ayuda" id="mg-ayuda-reserva" *ngIf="reservaForm.id_clase">Día de clase: <strong>{{diaClaseSeleccionada}}</strong>. La membresía y los cupos se comprobarán al guardar.</p>
              <div class="mg-reserva-fecha-invalida" role="alert" *ngIf="!fechaCoincideConClase && reservaForm.id_clase && reservaForm.fecha_clase">
                <strong>La fecha no corresponde a esta clase.</strong>
                <p>Esta clase se dicta los {{diaClaseSeleccionada}}. El día que elegiste no coincide con su horario.</p>
                <button class="admin-secondary" type="button" *ngIf="fechaSugeridaReserva"
                  (click)="usarFechaSugeridaReserva()">Usar {{fechaSugeridaReserva | date:'dd/MM/yyyy'}}</button>
              </div>
              <div class="mg-reserva-error" role="alert" *ngIf="reservaError">
                <strong>No se pudo guardar la reserva</strong>
                <p>{{reservaError}}</p>
                <button type="button" class="admin-secondary" *ngIf="reservaError.toLowerCase().includes('membresía') || reservaError.toLowerCase().includes('membresia')"
                  (click)="revisarMembresiaDesdeReserva()">Revisar membresía del socio seleccionado</button>
              </div>
              <div class="form-row">
                <button class="admin-primary mg-reserva-submit" type="submit" [disabled]="!reservaListaParaGuardar"
                  [title]="reservaListaParaGuardar ? 'Guardar reserva en el sistema' : 'Completa socio, clase y fecha válida'">
                  {{reservaGuardando ? 'Guardando...' : (reservaEditandoId ? 'Guardar cambios de la reserva' : 'Registrar reserva')}}
                </button>
                <button *ngIf="reservaEditandoId" class="admin-secondary" type="button"
                  (click)="cancelarEdicionReservaAdmin()">Cancelar edición</button>
              </div>
            </form>
          </article>
          <article class="admin-list-card wide-card">
            <div class="management-heading"><div><h2>Reservas registradas</h2><p>Consulta las reservas, edita una fecha o registra asistencias.</p></div><span class="mg-reserva-total" aria-label="Cantidad de reservas">{{reservasCargando || reservasError ? '—' : reservas.length}} {{reservasCargando ? 'cargando' : reservasError ? 'sin datos' : reservas.length===1 ? 'reserva' : 'reservas'}}</span></div>
            <div class="mg-reservas-empty-state" *ngIf="reservasCargando" role="status" aria-live="polite">
              <strong>Cargando reservas...</strong><p>Consultando las reservas guardadas en MySQL.</p>
            </div>
            <div class="mg-reservas-empty-state" *ngIf="!reservasCargando && reservasError" role="alert">
              <strong>No se pudieron consultar las reservas</strong>
              <p>{{reservasError}}. Los registros no se han borrado.</p>
              <button type="button" class="admin-secondary" (click)="cargarReservas()">Reintentar consulta</button>
            </div>
            <div class="mg-reservas-empty-state" *ngIf="!reservasCargando && !reservasError && !reservas.length" role="status">
              <span class="mg-reservas-empty-icon" aria-hidden="true">▦</span>
              <strong>Aún no hay reservas</strong>
              <p>Selecciona un socio, una clase y una fecha para registrar la primera. Después aparecerá aquí y podrás administrar su asistencia.</p>
            </div>
            <div *ngIf="!reservasCargando && !reservasError && reservas.length"
                 class="mg-membership-search" role="search" aria-label="Buscar reservas registradas">
              <label class="mg-membership-search-input" for="mg-buscar-reservas">
                <span class="mg-reservas-search-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></span>
                <input id="mg-buscar-reservas" type="search" [(ngModel)]="reservasBusqueda"
                  placeholder="Buscar socio, DNI, clase, fecha o estado..."
                  aria-label="Buscar una reserva por socio, DNI, clase, fecha o estado"
                  autocomplete="off" spellcheck="false">
              </label>
              <button type="button" *ngIf="reservasBusqueda" class="mg-membership-search-clear"
                (click)="reservasBusqueda=''" aria-label="Limpiar búsqueda de reservas">Limpiar</button>
              <button type="button" *ngIf="reservasSocioId" class="mg-membership-search-clear"
                (click)="reservasSocioId=null;reservasSocioNombre=''" aria-label="Quitar filtro de socio">
                Socio: {{reservasSocioNombre}} ×
              </button>
              <span class="mg-membership-search-count" role="status" aria-live="polite">
                {{reservasFiltradas.length}} de {{reservas.length}} reservas
              </span>
            </div>
            <div class="table-wrap mg-reservas-lista" *ngIf="!reservasCargando && !reservasError && reservas.length">
              <table class="management-table">
                <thead><tr><th>Socio</th><th>Clase y entrenador</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  <tr *ngFor="let r of reservasFiltradas">
                    <td><strong>{{nombreCliente(r.cliente)}}</strong><small>Reserva #{{r.id_reserva}}</small></td>
                    <td><strong>{{r.clase?.nombre || 'Clase no disponible'}}</strong><small>{{nombreEntrenador(r.clase?.entrenador)}}</small></td>
                    <td>{{r.fecha_clase | date:'dd/MM/yyyy'}}</td>
                    <td><span class="mg-reserva-estado-chip" [class.mg-reserva-chip-finalizada]="r.estado==='Asistio' || r.estado==='NoAsistio' || r.estado==='Cancelada'">{{r.estado==='Asistio' ? 'Asistió' : r.estado==='NoAsistio' ? 'No asistió' : r.estado}}</span></td>
                    <td>
                      <div class="mg-reserva-row-actions" *ngIf="reservaAdmiteCambioEstado(r); else reservaFinalizadaAcciones">
                        <button class="mg-reserva-edit-btn" type="button" (click)="editarReservaAdmin(r)"
                          [attr.aria-label]="'Editar reserva de '+nombreCliente(r.cliente)">Editar</button>
                        <button type="button" class="mg-reserva-acciones mg-asistencia-menu mg-reserva-menu-trigger"
                          [attr.aria-label]="'Registrar asistencia de '+nombreCliente(r.cliente)"
                          aria-haspopup="dialog"
                          [attr.aria-expanded]="menuReservaActual?.id_reserva===r.id_reserva && menuReservaTipo==='asistencia'"
                          title="Elegir si el socio asistió o no asistió"
                          (click)="alternarMenuReserva(r,'asistencia',$event)">Asistencia <span aria-hidden="true">⌄</span></button>
                        <button type="button" class="mg-reserva-acciones mg-reserva-more mg-reserva-menu-trigger"
                          [attr.aria-label]="'Más opciones de la reserva de '+nombreCliente(r.cliente)"
                          aria-haspopup="dialog"
                          [attr.aria-expanded]="menuReservaActual?.id_reserva===r.id_reserva && menuReservaTipo==='mas'"
                          title="Otras acciones de la reserva"
                          (click)="alternarMenuReserva(r,'mas',$event)">Más <span aria-hidden="true">⌄</span></button>
                      </div>
                      <ng-template #reservaFinalizadaAcciones><span class="mg-reserva-completada">Sin acciones pendientes</span></ng-template>
                    </td>
                  </tr>
                  <tr *ngIf="reservas.length && !reservasFiltradas.length">
                    <td colspan="5" class="mg-membership-search-empty">
                      No se encontraron reservas con ese criterio.
                      <button type="button" (click)="reservasBusqueda='';reservasSocioId=null;reservasSocioNombre=''">Ver todas</button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='reportes-admin'">
        <!-- Vista de Estadísticas como Figma: solamente los indicadores y gráficos. -->
        <app-admin-estadisticas-figma
          [dashboard]="dashboard"
          [reporteIngresos]="reporteIngresos">
        </app-admin-estadisticas-figma>
      </ng-container>
      <ng-container *ngIf="seccion==='configuracion'">
        <section class="config-page gd-figma-config">
          <nav class="gd-config-tabs" role="tablist" aria-label="Configuración del gimnasio">
            <button type="button" role="tab" *ngFor="let tab of gdConfigTabs"
              [class.active]="gdConfigTab===tab.id" [attr.aria-selected]="gdConfigTab===tab.id"
              (click)="gdSeleccionarConfigTab(tab.id)">{{tab.nombre}}</button>
          </nav>
          <div class="config-hero">
            <div>
              <span class="config-eyebrow">CONFIGURACIÓN GENERAL</span>
              <h2>Administra Mallqui Gym desde un solo lugar</h2>
              <p>Datos reales del gimnasio, mensualidades, horarios, contacto, reglas operativas y estado del sistema.</p>
            </div>

          </div>

          <!-- Mantenimiento no ocupa una tarjeta enorme al abrir Configuración.
               El estado queda visible sin duplicados. Abrir para revisar o reparar.
               Solo se declara completo cuando Laravel verifica la base REAL. -->
          <article *ngIf="gdConfigTab==='avanzado'" class="config-card gd-advanced-figma">
            <div class="gd-settings-heading">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>
              <h3>Configuración Avanzada</h3>
              <button type="button" class="gd-advanced-expand gd-advanced-heading-more"
                [attr.aria-expanded]="gdMostrarHerramientasAvanzadas"
                [attr.aria-label]="gdMostrarHerramientasAvanzadas ? 'Ocultar herramientas adicionales' : 'Mostrar herramientas adicionales'"
                [title]="gdMostrarHerramientasAvanzadas ? 'Ocultar herramientas adicionales' : 'Mostrar herramientas adicionales'"
                (click)="gdMostrarHerramientasAvanzadas=!gdMostrarHerramientasAvanzadas">
                <span aria-hidden="true">•••</span>
              </button>
            </div>
            <div class="gd-advanced-group">
              <h4>Base de Datos</h4>
              <button type="button" [disabled]="gdExportandoUsuarios" (click)="gdExportarUsuariosCsv()">
                {{gdExportandoUsuarios?'Exportando...':'Exportar Datos de Usuarios'}}
              </button>
              <button type="button" [disabled]="configAccion==='respaldo'" (click)="crearRespaldoConfiguracion()">
                {{configAccion==='respaldo'?'Creando respaldo...':'Respaldar Base de Datos'}}
              </button>
              <button type="button" disabled title="La eliminación de registros antiguos requiere una política de retención, una copia de seguridad y confirmación del administrador.">
                Limpiar Datos Antiguos
              </button>
            </div>
            <div class="gd-advanced-group gd-advanced-system">
              <h4>Sistema</h4>
              <div><span>Versión del Sistema</span><strong class="gd-system-version">v1.0.0</strong></div>
              <div><span>Último Backup</span><strong>{{ultimoRespaldo?.fecha?fecha(ultimoRespaldo.fecha):'No se ha registrado'}}</strong></div>
              <div><span>Estado del Sistema</span><strong class="gd-system-state" [class.gd-system-good]="configEstado?.operativo===true">{{configEstado?.operativo===true ? 'Operativo' : 'Por verificar'}}</strong></div>
            </div>
            <div class="gd-danger-zone" role="group" aria-label="Zona de peligro: acciones de alto riesgo">
              <div class="gd-danger-title">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3 2 21h20z"/><path d="M12 9v5m0 3v.01"/></svg>
                <strong>Zona de Peligro</strong>
              </div>
              <p>Estas acciones son irreversibles y pueden afectar el funcionamiento del sistema.</p>
              <div class="gd-danger-actions">
                <button type="button" disabled title="Restablecer los ajustes requiere confirmación, control de permisos y respaldo previo.">Resetear Configuración</button>
                <button type="button" disabled title="No se permite borrar todos los datos del gimnasio desde esta pantalla.">Eliminar Todos los Datos</button>
              </div>
            </div>
          </article>
          <details *ngIf="gdConfigTab==='avanzado' && gdMostrarHerramientasAvanzadas" class="config-maintenance" aria-label="Mantenimiento de la base de datos">
            <summary class="config-maintenance-summary">
              <span class="config-maintenance-icon" aria-hidden="true">BD</span>
              <span class="config-maintenance-title">
                <strong>Estado de la base de datos</strong>
                <small>Revisa las tablas y realiza mantenimiento cuando sea necesario.</small>
              </span>
              <span class="config-maintenance-state"
                    [class.is-ok]="configDisponible && configEstado?.operativo===true"
                    [class.is-warning]="configDisponible && configEstado?.operativo===false"
                    [class.is-error]="!configDisponible && !configCargando">
                {{estadoConfiguracionTexto}}
              </span>
              <span class="config-maintenance-toggle" aria-hidden="true">Ver revisión</span>
            </summary>
            <div class="config-maintenance-body">
              <p class="config-maintenance-explainer" *ngIf="soloDatosLegacyConfiguracion">
                MySQL está conectado. Hay datos históricos de caja o ventas por sincronizar.
                La configuración del gimnasio sigue disponible; esta corrección requiere un respaldo SQL.
              </p>
              <p class="config-maintenance-explainer" *ngIf="!soloDatosLegacyConfiguracion">
                Comprueba que las tablas, columnas y vistas de administrador y socios estén completas.
                La reparación solo puede ejecutarse tras confirmar un respaldo de la base.
              </p>
              <div class="config-maintenance-report" *ngIf="diagnosticoMysql" role="status">
                <span>Base: <strong>{{diagnosticoMysql.base_datos}}</strong></span>
                <span>Tablas revisadas: <strong>{{diagnosticoMysql.total_tablas}}</strong></span>
                <span>{{diagnosticoMysql.operativo ? 'Estructura verificada' : 'Pendientes: '+(diagnosticoMysql.faltantes?.length || 0)}}</span>
              </div>
              <div class="config-maintenance-items" *ngIf="diagnosticoMysql && !diagnosticoMysql.operativo && diagnosticoMysql.faltantes?.length">
                <strong>Elementos pendientes:</strong>
                <span>{{diagnosticoMysql.faltantes.join(', ')}}</span>
              </div>
              <div class="config-recovery-actions">
                <button type="button" class="admin-secondary" [disabled]="reparandoMysql" (click)="consultarEsquemaMysql()">
                  Comprobar tablas
                </button>
                <button type="button" class="admin-primary"
                        [disabled]="reparandoMysql || diagnosticoMysql?.operativo===true"
                        (click)="repararEsquemaMysql()">
                  {{reparandoMysql ? 'Respaldando y verificando...' : 'Respaldar y reparar'}}
                </button>
              </div>
            </div>
          </details>
          <p class="config-maintenance-result" *ngIf="reparacionMysqlMensaje" role="status">{{reparacionMysqlMensaje}}</p>
          <p class="config-maintenance-error" *ngIf="reparacionMysqlError" role="alert">{{reparacionMysqlError}}</p>

          <section *ngIf="configCargando" class="gd-config-loading" role="status"
                   aria-live="polite" aria-label="Cargando datos de configuración">
            <div class="gd-config-loading-card" aria-hidden="true">
              <span class="gd-config-loading-title"></span>
              <div class="gd-config-loading-grid">
                <span></span><span></span><span class="gd-config-loading-wide"></span>
                <span></span><span></span><span class="gd-config-loading-wide"></span>
              </div>
            </div>
            <div class="gd-config-loading-card" aria-hidden="true">
              <span class="gd-config-loading-title"></span>
              <div class="gd-config-loading-grid">
                <span></span><span></span><span class="gd-config-loading-wide"></span>
              </div>
            </div>
            <p class="gd-config-loading-label">Cargando la configuración del gimnasio…</p>
          </section>
          <div class="config-fetch-status warning" *ngIf="!configCargando && !configDisponible" role="alert">
            <strong>No se pudo conectar con la configuración de MySQL</strong>
            <span>{{configError || 'El servidor todavía no entregó datos confirmados.'}}</span>
            <span>Las opciones siguen visibles para revisión, pero no se guardarán cambios hasta recuperar el servidor y su tabla de configuración.</span>
            <div class="config-recovery-actions">
              <button type="button" class="admin-secondary" (click)="cargarConfiguracion()">Reintentar conexión</button>
              <button type="button" class="admin-secondary" (click)="cambiarSegcion('verificacion-efsrt')">Revisar tablas del sistema</button>
            </div>
          </div>
          <ng-container *ngIf="!configCargando">
            <p class="config-source-info" *ngIf="configDisponible">
              Datos consultados desde MySQL. Comprueba que el contacto, los horarios y las tarifas correspondan al gimnasio.
              <span *ngIf="configUltimoGuardado">Última modificación: {{fecha(configUltimoGuardado)}}</span>
            </p>
            <p class="config-source-info warning" *ngIf="!configDisponible">
              Los campos están disponibles para inspección. No se presenta ninguna información como guardada ni se permiten cambios hasta recuperar MySQL.
            </p>
          <div class="config-main-grid" *ngIf="gdConfigTab==='general'">
            <article class="config-card config-business">
              <div class="config-card-head gd-config-main-heading">
                <svg class="gd-config-heading-symbol gd-config-building" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="1"/><path d="M9 6h2M15 6h.1M9 10h2M15 10h.1M9 14h2M15 14h.1M10 22v-4h4v4"/></svg>
                <h3>Información del Gimnasio</h3>
              </div>

              <div class="config-form-grid gd-config-fields">
                <label>Nombre del Gimnasio
                  <input [(ngModel)]="configuracionForm.nombre_gimnasio" name="cfg_nombre" maxlength="120" [disabled]="!configDisponible">
                </label>
                <label>Teléfono
                  <input [(ngModel)]="configuracionForm.telefono" name="cfg_telefono" maxlength="30" inputmode="tel" [disabled]="!configDisponible">
                </label>
                <label class="span-2">Dirección
                  <input [(ngModel)]="configuracionForm.direccion" name="cfg_direccion" maxlength="255" [disabled]="!configDisponible">
                </label>
                <label>Email
                  <input type="email" [(ngModel)]="configuracionForm.correo" name="cfg_correo" maxlength="150" placeholder="Correo del gimnasio" [disabled]="!configDisponible">
                </label>
                <label>Sitio Web
                  <input readonly [value]="sitioDelGimnasio" aria-label="Sitio web del sistema, solo lectura" title="El dominio se configura en Render, no en MySQL">
                </label>
                <label class="span-2">Descripción
                  <textarea [(ngModel)]="configuracionForm.frase_publicitaria" name="cfg_frase" rows="3" maxlength="255" [disabled]="!configDisponible"></textarea>
                </label>
              </div>
              <button type="button" class="gd-config-save-button" (click)="guardarConfiguracion()" [disabled]="configGuardando || !configDisponible"><svg class="gd-save-disk" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3h13l4 4v14H3V3h1z"/><path d="M7 3v6h9V3M7 21v-9h10v9M10 15h4"/></svg><span>{{configGuardando ? 'Guardando...' : 'Guardar Cambios'}}</span></button>
            </article>

            <article class="config-card gd-hours-card">
              <div class="gd-settings-heading">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>
                <h3>Horarios de Funcionamiento</h3>
              </div>
              <div class="gd-hours-grid">
                <fieldset class="gd-hours-period">
                  <legend>Lunes a Viernes</legend>
                  <div class="gd-hours-fields">
                    <label><span>Desde</span><input type="time" [(ngModel)]="configuracionForm.hora_apertura" name="cfg_apertura" [disabled]="!configDisponible" required></label>
                    <span aria-hidden="true">–</span>
                    <label><span>Hasta</span><input type="time" [(ngModel)]="configuracionForm.hora_cierre" name="cfg_cierre" [disabled]="!configDisponible" required></label>
                  </div>
                </fieldset>
                <fieldset class="gd-hours-period">
                  <legend>Sábados y Domingos</legend>
                  <div class="gd-hours-fields">
                    <label><span>Desde</span><input type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="08:00" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" [(ngModel)]="gdFinSemanaInicio" name="cfg_finde_inicio" [disabled]="!configDisponible" aria-label="Hora de apertura el fin de semana; 08:00 solo es un ejemplo" title="Si está vacío, 08:00 es ejemplo y no horario guardado"></label>
                    <span aria-hidden="true">–</span>
                    <label><span>Hasta</span><input type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="20:00" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" [(ngModel)]="gdFinSemanaCierre" name="cfg_finde_cierre" [disabled]="!configDisponible" aria-label="Hora de cierre el fin de semana; 20:00 solo es un ejemplo" title="Si está vacío, 20:00 es ejemplo y no horario guardado"></label>
                  </div>
                </fieldset>
              </div>
            </article>
          </div>

          <article *ngIf="gdConfigTab==='avanzado' && gdMostrarHerramientasAvanzadas"
                   class="config-card gd-config-additional" aria-label="Opciones adicionales del gimnasio">
            <div class="gd-settings-heading">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="white"/><circle cx="16" cy="12" r="2" fill="white"/></svg>
              <h3>Datos y horarios adicionales</h3>
            </div>
            <p class="gd-config-additional-note">Estos ajustes conservan sus valores de Mallqui Gym. La pestaña General muestra solo los campos de la referencia.</p>
              <details class="gd-config-extra" open>
                <summary>Otros datos del gimnasio</summary>
                <div class="config-form-grid gd-config-fields">
                  <label>RUC (opcional)<input [(ngModel)]="configuracionForm.ruc" name="cfg_ruc" maxlength="11" inputmode="numeric" placeholder="11 dígitos" [disabled]="!configDisponible"></label>
                  <label>Referencia del local<input [(ngModel)]="configuracionForm.referencia" name="cfg_referencia" maxlength="255" [disabled]="!configDisponible"></label>
                  <label>Tarifa diaria (S/)<input type="number" min="0" step="0.50" [(ngModel)]="configuracionForm.tarifa_diaria" name="cfg_tarifa_diaria" [disabled]="!configDisponible"></label>
                  <label class="span-2">Información de productos<textarea [(ngModel)]="configuracionForm.mensaje_productos" name="cfg_productos" rows="3" [disabled]="!configDisponible"></textarea></label>
                </div>
              </details>

              <details class="gd-hours-extras" open>
                <summary>Horario por día, descansos y excepciones</summary>
                <p>Si sábado y domingo tienen horarios diferentes, consérvalos aquí. El horario común de fin de semana es opcional.</p>
                <div class="config-days">
                  <button type="button" *ngFor="let dia of diasSemana"
                    [class.active]="configuracionForm.dias_atencion?.includes(dia)"
                    (click)="toggleDiaConfiguracion(dia)" [attr.aria-pressed]="configuracionForm.dias_atencion?.includes(dia)">
                    {{dia.substring(0,3)}}
                  </button>
                </div>
                <label class="config-schedule-detail">Horario detallado y descansos
                  <textarea [(ngModel)]="configuracionForm.horario_detalle" name="cfg_horario_detalle" rows="5" [disabled]="!configDisponible"></textarea>
                </label>
              </details>

            <button type="button" class="gd-config-save-button" (click)="guardarConfiguracion()"
              [disabled]="configGuardando || !configDisponible">{{configGuardando ? 'Guardando...' : 'Guardar datos adicionales'}}</button>
          </article>
          <div class="config-secondary-grid" *ngIf="(gdConfigTab==='avanzado' && gdMostrarHerramientasAvanzadas) || gdConfigTab==='notificaciones'">
            <article class="config-card" *ngIf="gdConfigTab==='avanzado'">
              <div class="config-card-head simple">
                <div><span>03</span><div><h3>Reglas operativas</h3><p>Automatiza controles que el personal usa todos los días.</p></div></div>
              </div>
              <div class="config-rules">
                <label><div><b>Aviso de vencimiento</b><small>Días antes de vencer una membresía</small></div><input type="number" min="1" max="60" [(ngModel)]="configuracionForm.dias_aviso_vencimiento" name="cfg_aviso"></label>
                <label><div><b>Cancelación de reserva</b><small>Minutos mínimos de anticipación</small></div><input type="number" min="0" max="1440" [(ngModel)]="configuracionForm.minutos_cancelacion_reserva" name="cfg_cancelacion"></label>
                <label><div><b>Reserva anticipada</b><small>Días máximos para reservar una clase</small></div><input type="number" min="0" max="60" [(ngModel)]="configuracionForm.dias_anticipacion_reserva" name="cfg_anticipacion"></label>
                <label><div><b>Alerta de inventario</b><small>Stock mínimo por defecto</small></div><input type="number" min="0" max="9999" [(ngModel)]="configuracionForm.stock_minimo_default" name="cfg_stock"></label>
              </div>
            </article>

            <article class="config-card gd-settings-card" *ngIf="gdConfigTab==='notificaciones'">
              <div class="gd-settings-heading">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
                <h3>Preferencias de Notificaciones</h3>
              </div>
              <div class="gd-settings-group">
                <h4>Canales de Notificación</h4>
                <label class="gd-settings-row gd-settings-unavailable">
                  <span><b>Notificaciones por Email</b><small>Recibir notificaciones importantes por correo</small></span>
                  <input type="checkbox" disabled aria-label="Correo externo no configurado"><i></i>
                </label>
                <label class="gd-settings-row gd-settings-unavailable">
                  <span><b>Notificaciones SMS</b><small>Recibir alertas críticas por mensaje de texto</small></span>
                  <input type="checkbox" disabled aria-label="SMS no configurado"><i></i>
                </label>
                <label class="gd-settings-row gd-settings-unavailable">
                  <span><b>Notificaciones Push</b><small>Alertas en tiempo real desde la aplicación</small></span>
                  <input type="checkbox" disabled aria-label="Push externo no configurado"><i></i>
                </label>
                <p class="gd-settings-footnote">Los canales externos no están configurados; activarlos aquí no enviaría mensajes. Los avisos internos sí se guardan en MySQL.</p>
              </div>
              <div class="gd-settings-group gd-settings-group-bordered">
                <h4>Tipos de Notificación</h4>
                <label class="gd-settings-row">
                  <span><b>Recordatorios de Membresía</b><small>Avisos de vencimiento y renovación</small></span>
                  <input type="checkbox" [(ngModel)]="configuracionForm.notificar_vencimientos" name="cfg_not_venc" [disabled]="!configDisponible"><i></i>
                </label>
                <label class="gd-settings-row gd-settings-unavailable">
                  <span><b>Recordatorios de Clases</b><small>Requiere configurar el envío automático de clases</small></span>
                  <input type="checkbox" disabled aria-label="Avisos automáticos de clases no configurados"><i></i>
                </label>
                <label class="gd-settings-row">
                  <span><b>Alertas de Pago</b><small>Avisos internos sobre compras de membresía</small></span>
                  <input type="checkbox" [(ngModel)]="configuracionForm.notificar_pagos_pendientes" name="cfg_not_pagos" [disabled]="!configDisponible"><i></i>
                </label>
                <label class="gd-settings-row">
                  <span><b>Stock bajo</b><small>Alertar al personal cuando falten productos</small></span>
                  <input type="checkbox" [(ngModel)]="configuracionForm.notificar_stock_bajo" name="cfg_not_stock" [disabled]="!configDisponible"><i></i>
                </label>
              </div>
              <button class="gd-config-save-button" type="button" [disabled]="!configDisponible || configGuardando" (click)="guardarConfiguracion()">
                {{configGuardando?'Guardando...':'Guardar Cambios'}}
              </button>
            </article>
          </div>

          <div class="config-secondary-grid" *ngIf="gdConfigTab==='seguridad' || (gdConfigTab==='avanzado' && gdMostrarHerramientasAvanzadas)">
            <article class="config-card gd-settings-card" *ngIf="gdConfigTab==='seguridad'">
              <div class="gd-settings-heading">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2 4 5v6c0 5.1 3.1 8.6 8 11 4.9-2.4 8-5.9 8-11V5z"/></svg>
                <h3>Configuración de Seguridad</h3>
              </div>
              <div class="gd-settings-group">
                <label class="gd-settings-row gd-settings-unavailable">
                  <span><b>Autenticación de Dos Factores</b><small>Añade una capa extra de seguridad a tu cuenta (aún no configurada)</small></span>
                  <input type="checkbox" disabled aria-label="Doble factor no implementado"><i></i>
                </label>
                <label class="gd-settings-select">Tiempo de Sesión (minutos)
                  <select disabled aria-label="Tiempo de sesión determinado por la configuración del servidor">
                    <option>Configurado por el servidor</option>
                  </select>
                </label>
                <label class="gd-settings-select">Política de Contraseñas
                  <select disabled aria-label="Política mínima actualmente verificada">
                    <option>Mínimo 8 caracteres</option>
                  </select>
                </label>
                <label class="gd-settings-row gd-settings-unavailable">
                  <span><b>Acceso API</b><small>Permitir acceso a través de API externa (no habilitado)</small></span>
                  <input type="checkbox" disabled aria-label="Acceso público mediante API no habilitado"><i></i>
                </label>
              </div>
              <details *ngIf="gdSeguridadCuentaAbierta" class="gd-security-password" open>
                <summary>Cambiar mi contraseña</summary>
                <div class="config-password">
                  <label>Contraseña actual<input type="password" [(ngModel)]="configPassword.actual" name="cfg_pass_actual" autocomplete="current-password"></label>
                  <label>Nueva contraseña<input type="password" [(ngModel)]="configPassword.nueva" name="cfg_pass_nueva" autocomplete="new-password"></label>
                  <label>Confirmar nueva<input type="password" [(ngModel)]="configPassword.confirmacion" name="cfg_pass_confirmar" autocomplete="new-password"></label>
                  <button type="button" class="config-secondary-button" (click)="cambiarContrasenaConfiguracion()">Actualizar contraseña</button>
                </div>
              </details>
            </article>

            <article class="config-card" *ngIf="gdConfigTab==='avanzado'">
              <div class="config-card-head simple">
                <div><span>06</span><div><h3>Respaldo y mantenimiento</h3><p>Herramientas para cuidar la información del sistema.</p></div></div>
              </div>
              <div class="config-backup-status">
                <span>▣</span>
                <div>
                  <b>{{ultimoRespaldo ? 'Último respaldo' : 'Sin respaldos registrados'}}</b>
                  <small *ngIf="ultimoRespaldo">{{fecha(ultimoRespaldo.fecha)}} · {{ultimoRespaldo.tamano_kb}} KB</small>
                  <small *ngIf="!ultimoRespaldo">Crea la primera copia de seguridad de MySQL.</small>
                </div>
              </div>
              <div class="config-action-grid">
                <button type="button" (click)="crearRespaldoConfiguracion()" [disabled]="configAccion==='respaldo'">▣ {{configAccion==='respaldo' ? 'Generando...' : 'Crear respaldo'}}</button>
                <button type="button" (click)="verificarSistemaConfiguracion()" [disabled]="configAccion==='estado'">✓ Verificar sistema</button>
                <button type="button" (click)="limpiarCacheConfiguracion()" [disabled]="configAccion==='cache'">↻ Limpiar caché</button>
                <button type="button" (click)="cambiarSegcion('mantenimiento-sistema')">Gestionar respaldos</button>
              </div>
            </article>
          </div>

          <article class="config-card gd-billing-figma" *ngIf="gdConfigTab==='facturacion'">
            <div class="gd-settings-heading">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>
              <h3>Información de Facturación</h3>
            </div>
            <div class="gd-billing-summary">
              <div><b>Cobros de Mallqui Gym</b><small>{{pagosCargando?'Consultando pagos reales...':pagosError||'Pagos registrados en el sistema'}}</small></div>
              <strong *ngIf="!pagosCargando && !pagosError">{{pagos.length}} registrados</strong>
            </div>
            <div class="gd-billing-details">
              <div><h4>Método de Pago</h4>
                <div class="gd-billing-value">{{gdMetodoPagoReciente}}</div>
              </div>
              <div><h4>Facturación</h4><p>Administración de mensualidades y comprobantes del gimnasio.</p></div>
            </div>
            <div class="gd-config-invoice-links gd-billing-actions">
              <button type="button" (click)="cambiarSegcion('membresias')">Membresías</button>
              <button type="button" (click)="cambiarSegcion('pagos')">Pagos y SUNAT</button>
              <button type="button" (click)="cambiarSegcion('facturas')">Ver Historial</button>
            </div>
            <details class="gd-config-extra">
              <summary>Editar tarifa diaria del gimnasio</summary>
              <label class="gd-billing-price">Tarifa diaria (S/)
                <input type="number" min="0" step="0.50" [(ngModel)]="configuracionForm.tarifa_diaria" name="cfg_tarifa_facturacion" [disabled]="!configDisponible">
              </label>
            </details>
          </article>
          <article class="config-card config-system-info" *ngIf="gdConfigTab==='avanzado' && gdMostrarHerramientasAvanzadas">
            <div class="config-card-head simple">
              <div><span>07</span><div><h3>Información del sistema</h3><p>Datos técnicos para soporte y diagnóstico.</p></div></div>
              <small *ngIf="configEstado?.fecha_revision">Revisado: {{fecha(configEstado.fecha_revision)}}</small>
            </div>
            <div class="config-tech-grid">
              <div><span class="tech-dot ok"></span><p><b>Frontend</b><small>Angular</small></p><em>ACTIVO</em></div>
              <div><span class="tech-dot" [class.ok]="configEstado?.api"></span><p><b>API</b><small>Laravel {{configEstado?.laravel || ''}}</small></p><em>{{configEstado?.api ? 'CONECTADA' : 'ERROR'}}</em></div>
              <div><span class="tech-dot" [class.ok]="configEstado?.mysql"></span><p><b>Base de datos</b><small>MySQL</small></p><em>{{configEstado?.mysql ? 'CONECTADA' : 'ERROR'}}</em></div>
              <div><span class="tech-dot" [class.ok]="configEstado?.sanctum"></span><p><b>Seguridad</b><small>Laravel Sanctum</small></p><em>{{configEstado?.sanctum ? 'ACTIVA' : 'REVISAR'}}</em></div>
            </div>
            <div class="config-action-grid" aria-label="Diagnóstico técnico">
              <button type="button" (click)="cambiarSegcion('verificacion-efsrt')">Diagnóstico avanzado</button>
            </div>
          </article>

          <section class="mg-advanced-tools-shell" *ngIf="gdConfigTab==='avanzado' && gdMostrarHerramientasAvanzadas">
            <div class="mg-advanced-tools-head">
              <div>
                <small>DATOS OPERATIVOS</small>
                <h3>Análisis avanzado</h3>
                <p>Consulta y exporta datos cuando necesites un reporte más completo.</p>
              </div>
              <button type="button" class="admin-secondary"
                [attr.aria-expanded]="herramientasAvanzadasAbiertas"
                (click)="herramientasAvanzadasAbiertas=!herramientasAvanzadasAbiertas">
                {{herramientasAvanzadasAbiertas ? 'Cerrar detalle' : 'Abrir detalle'}}
              </button>
            </div>
            <app-admin-dashboard-tools
              *ngIf="herramientasAvanzadasAbiertas"
              [dashboard]="dashboard"
              (irSeccion)="cambiarSeccion($event)">
            </app-admin-dashboard-tools>
          </section>
          <div class="config-save-bar" *ngIf="gdConfigTab==='avanzado' && gdMostrarHerramientasAvanzadas">
            <div><b>Configuración del negocio</b><small>Los cambios se guardan cuando confirmas.</small></div>
            <button type="button" (click)="guardarConfiguracion()" [disabled]="configGuardando || !configDisponible">{{configGuardando ? 'Guardando...' : 'Guardar configuración en MySQL'}}</button>
          </div>
          </ng-container>
          <!-- Parte real del contenido desplazable: evita que el borde inferior
               de Horarios y Zona de Peligro quede detrás del límite visible. -->
          <div class="gd-config-bottom-scroll-space" aria-hidden="true"></div>
        </section>
      </ng-container>
      <ng-container *ngIf="seccion==='renovaciones'">
        <section class="mg-business-page">
          <header class="mg-business-head">
            <div><span>RENOVACIONES Y AVISOS</span><h2>Membresías próximas a vencer</h2><p>Controla renovaciones y comunica al socio antes de que pierda acceso al gimnasio.</p></div>
            <div class="mg-business-actions">
              <select [(ngModel)]="renovacionesDias" (ngModelChange)="cargarRenovaciones()"><option [ngValue]="7">7 días</option><option [ngValue]="15">15 días</option><option [ngValue]="30">30 días</option></select>
              <button type="button" class="admin-primary"
                [disabled]="renovacionesConWhatsapp===0 || enviandoAvisos"
                [attr.title]="renovacionesConWhatsapp===0 ? 'No hay socios con teléfono y WhatsApp configurado' : 'Requiere Internet y enviará avisos a los socios preparados'"
                (click)="enviarAvisosTodos()">
                {{enviandoAvisos ? 'Enviando avisos...' : 'Enviar avisos ('+renovacionesConWhatsapp+')'}}
              </button>
            </div>
          </header>

          <section class="mg-renewal-summary">
            <article><small>Por vencer</small><b>{{renovacionesLista.length}}</b><span>socios requieren seguimiento</span></article>
            <article><small>Con teléfono</small><b>{{renovacionesConTelefono}}</b><span>contactos disponibles</span></article>
            <article><small>Listos para aviso</small><b>{{renovacionesConWhatsapp}}</b><span>teléfono y WhatsApp configurados · requiere Internet</span></article>
          </section>

          <article class="mg-business-card">
            <div class="table-wrap">
              <table class="management-table">
                <thead><tr><th>Socio</th><th>Plan</th><th>Vence</th><th>Teléfono</th><th>WhatsApp</th><th>Acciones</th></tr></thead>
                <tbody>
                  <tr *ngFor="let v of renovacionesLista">
                    <td><b>{{v.nombre}}</b></td><td>{{v.nombre_plan}}</td><td>{{v.fecha_fin}}</td><td>{{v.telefono || 'Sin teléfono'}}</td>
                    <td><span class="mg-follow-status" [class.warning]="!v.whatsapp_api_key">{{v.whatsapp_api_key ? 'Configurado' : 'Sin API Key'}}</span></td>
                    <td>
                      <div class="mg-renewal-row-actions">
                        <button type="button" class="admin-primary" (click)="abrirRenovacionSocio(v)"
                          [attr.aria-label]="'Renovar membresía de '+v.nombre">Renovar membresía</button>
                        <button *ngIf="v.telefono && v.whatsapp_api_key" type="button" class="admin-secondary"
                          (click)="enviarAvisoWhatsapp(v)" [attr.aria-label]="'Enviar aviso a '+v.nombre">Enviar aviso</button>
                        <button *ngIf="!v.whatsapp_api_key && v.telefono" type="button" class="admin-secondary"
                          (click)="configurarWhatsapp(v)" [attr.aria-label]="'Configurar WhatsApp de '+v.nombre">Configurar WhatsApp</button>
                        <span *ngIf="!v.telefono" class="mg-renewal-contact-hint">Socio sin teléfono. Actualízalo en Socios.</span>
                      </div>
                    </td>
                  </tr>
                  <tr *ngIf="!renovacionesLista.length"><td colspan="6">No hay membresías próximas a vencer en este rango.</td></tr>
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='seguimiento'">
        <section class="mg-follow-page">
          <header class="mg-follow-head">
            <div>
              <span>SEGUIMIENTO DE SOCIOS</span>
              <h2>Estado general de cada socio</h2>
              <p>Consulta membresía, asistencias y rutinas usando los datos reales registrados en el sistema.</p>
            </div>

          </header>

          <section class="mg-follow-kpis">
            <article><i>♚</i><div><small>Socios activos</small><b>{{clientesActivos}}</b></div></article>
            <article><i>✦</i><div><small>Membresías activas</small><b>{{dashboard?.membresias?.activas ?? 0}}</b></div></article>
            <article class="warning"><i>!</i><div><small>Por vencer</small><b>{{totalMembresiasPorVencerDashboard}}</b></div></article>
            <article><i>🏋</i><div><small>Rutinas activas</small><b>{{dashboard?.operacion?.rutinas_activas ?? rutinas.length}}</b></div></article>
          </section>

          <article class="mg-follow-table-card">
            <div class="mg-follow-table-head">
              <div><h3>Seguimiento individual</h3><p>{{clientes.length}} socios registrados</p></div>
              <button type="button" (click)="abrirNuevoSocioDesdeDashboard()">＋ Matricular socio</button>
            </div>
            <div class="table-wrap">
              <table class="management-table mg-follow-table">
                <thead>
                  <tr><th>Socio</th><th>Membresía</th><th>Vencimiento</th><th>Asistencias</th><th>Rutinas</th><th>Estado</th><th>Acción</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let c of clientes">
                    <td><b>{{nombreCliente(c)}}</b><small>{{c.dni || 'Sin DNI'}}</small></td>
                    <td>{{membresiaSeguimiento(c)?.membresia?.nombre || 'Sin membresía'}}</td>
                    <td>
                      <span [class.mg-expiring]="esMembresiaPorVencer(c)">
                        {{membresiaSeguimiento(c)?.fecha_fin || '-'}}
                      </span>
                    </td>
                    <td><b>{{asistenciasClienteSeguimiento(c)}}</b></td>
                    <td><b>{{rutinasClienteSeguimiento(c)}}</b></td>
                    <td>
                      <span class="mg-follow-status" [class.warning]="esMembresiaPorVencer(c)" [class.danger]="!membresiaSeguimiento(c)">
                        {{estadoSeguimiento(c)}}
                      </span>
                    </td>
                    <td>
                      <button type="button" class="table-action" (click)="abrirFichaCliente(c.id_cliente)">Ver ficha</button>
                      <button type="button" class="admin-secondary" (click)="renovarDesdeSeguimiento(c)">Renovar</button>
                    </td>
                  </tr>
                  <tr *ngIf="!clientes.length"><td colspan="7">No hay socios registrados para seguimiento.</td></tr>
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='usuarios'">
        <section class="management-grid">
          <article class="admin-form-card">
            <div class="management-heading"><div><h2>{{usuarioEditandoId ? 'Editar usuario' : 'Nuevo usuario interno'}}</h2><p>{{usuarioEditandoId ? 'Modifica la cuenta y guarda los cambios.' : 'Crea cuentas para administración o entrenadores.'}}</p></div><span>♙</span></div>
            <form (ngSubmit)="guardarUsuario()" autocomplete="off">
              <div class="form-row"><label>Usuario<input [(ngModel)]="usuarioForm.nombre_usuario" name="usunombre" autocomplete="off" required></label><label>Rol<select [(ngModel)]="usuarioForm.rol" name="usurol"><option>Administrador</option><option>Entrenador</option><option>Cliente</option></select></label></div>
              <div class="form-row"><label>Nombres<input [(ngModel)]="usuarioForm.nombres" name="usunombres" required></label><label>Apellidos<input [(ngModel)]="usuarioForm.apellidos" name="usuapellidos" required></label></div>
              <div class="form-row"><label>DNI<input [(ngModel)]="usuarioForm.dni" name="usudni" required></label><label>Teléfono<input [(ngModel)]="usuarioForm.telefono" name="usutelefono"></label></div>
              <label>Correo<input type="email" [(ngModel)]="usuarioForm.correo" name="usucorreo" required></label>
              <label>{{usuarioEditandoId ? 'Nueva contraseña (opcional)' : 'Contraseña'}}<input type="password" minlength="8" [(ngModel)]="usuarioForm.contrasena" name="usuclave" autocomplete="new-password" [required]="!usuarioEditandoId"></label>
              <label>Estado<select [(ngModel)]="usuarioForm.estado" name="usuestado"><option>Activo</option><option>Inactivo</option></select></label>
              <div class="form-row">
                <button class="admin-primary" type="submit">{{usuarioEditandoId ? 'Guardar cambios' : 'Crear usuario'}}</button>
                <button *ngIf="usuarioEditandoId" class="admin-secondary" type="button" (click)="cancelarEdicionUsuario()">Cancelar</button>
              </div>
            </form>
          </article>
          <article class="admin-list-card wide-card">
            <div class="management-heading"><div><h2>Usuarios</h2><p>{{usuarios.length}} cuentas registradas.</p></div></div>

            <div class="mg-membership-search mg-context-search" role="search" aria-label="Buscar usuarios registrados">
              <label class="mg-membership-search-input" for="mg-buscar-usuarios">
                <span aria-hidden="true">⌕</span>
                <input id="mg-buscar-usuarios" type="search" [(ngModel)]="busquedasTablas['usuarios']"
                  placeholder="Usuario, nombre, correo, rol o estado" aria-label="Buscar usuarios: Usuario, nombre, correo, rol o estado"
                  autocomplete="off" spellcheck="false">
              </label>
              <button type="button" *ngIf="busquedasTablas['usuarios']" class="mg-membership-search-clear"
                (click)="busquedasTablas['usuarios']=''" aria-label="Limpiar búsqueda de usuarios">Limpiar</button>
              <span class="mg-membership-search-count" role="status" aria-live="polite">
                {{usuariosBuscados.length}} de {{usuarios.length}} usuarios
              </span>
            </div>
            <p class="mg-context-empty" *ngIf="usuarios.length && !usuariosBuscados.length">
              No se encontraron usuarios con ese criterio.
              <button type="button" (click)="busquedasTablas['usuarios']=''">Ver todos</button>
            </p>
            <div class="table-wrap"><table class="management-table"><thead><tr><th>ID</th><th>Usuario</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
              <tr *ngFor="let u of usuariosBuscados"><td>{{u.id_usuario}}</td><td>{{u.nombre_usuario}}</td><td>{{u.nombres}} {{u.apellidos}}</td><td>{{u.correo}}</td><td>{{u.rol}}</td><td>{{u.estado}}</td><td><button class="table-action" type="button" (click)="editarUsuario(u)">Editar</button> <button *ngIf="u.estado==='Activo'" class="table-danger" type="button" (click)="desactivarUsuario(u.id_usuario)">Desactivar</button></td></tr>
              <tr *ngIf="!usuarios.length"><td colspan="7">No hay usuarios registrados.</td></tr>
            </tbody></table></div>
          </article>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='auditoria'">
        <section class="audit-page">
          <header class="audit-hero">
            <div>
              <span class="audit-eyebrow">HISTORIAL DEL GIMNASIO</span>
              <h2>Historial de actividad</h2>
              <p>Consulta quién utilizó el sistema, qué acción realizó y cuándo ocurrió. Este historial sirve para revisar actividades, no para cambiar registros.</p>
            </div>
            <div class="audit-hero-actions"><button type="button" class="audit-refresh" (click)="cargarAuditoria()" [disabled]="auditoriaCargando">{{auditoriaCargando ? 'Consultando…' : '↻ Actualizar registros'}}</button><button type="button" class="audit-export" (click)="exportarAuditoria()" [disabled]="!auditoriasFiltradas.length">⇩ Exportar historial</button></div>
          </header>

          <p class="audit-guide"><strong>¿Cómo usar esta pantalla?</strong> Busca una persona o acción, pulsa «Buscar» y después «Ver detalles». Si quieres ver solo modificaciones y fallos, selecciona «Mostrar cambios y errores».</p>
          <div *ngIf="auditoriaError" role="alert" class="audit-fetch-error">{{auditoriaError}} <button type="button" (click)="cargarAuditoria()">Volver a intentar</button></div>
          <p class="audit-data-source" role="status">Registros reales de la tabla <code>auditorias</code> · Se consultan hasta los 1000 más recientes del rango seleccionado · No se guardan aquí contraseñas ni valores anteriores.</p>
          <section class="audit-kpis">
            <article><span class="audit-kpi-icon blue">◎</span><div><small>EVENTOS HOY</small><b>{{auditoriaEventosHoy}}</b><p>acciones registradas</p></div></article>
            <article><span class="audit-kpi-icon violet">♙</span><div><small>USUARIOS</small><b>{{auditoriaUsuariosUnicos}}</b><p>usuarios identificados</p></div></article>
            <article><span class="audit-kpi-icon amber">!</span><div><small>CAMBIOS</small><b>{{auditoriaAccionesCriticas}}</b><p>POST, PUT, PATCH o DELETE</p></div></article>
            <article><span class="audit-kpi-icon red">×</span><div><small>ERRORES</small><b>{{auditoriaErrores}}</b><p>respuestas HTTP 4xx/5xx</p></div></article>
          </section>

          <article class="audit-filter-card">
            <div class="audit-filter-head">
              <div><h3>Buscar en el historial</h3><p>Escribe un nombre o una acción. Los filtros técnicos son opcionales.</p></div>
              <button type="button" class="audit-mode" [class.active]="auditoriaSoloImportantes" [attr.aria-pressed]="auditoriaSoloImportantes" (click)="auditoriaSoloImportantes=!auditoriaSoloImportantes;cargarAuditoria()">{{auditoriaSoloImportantes ? '✓ Cambios y errores' : 'Mostrar cambios y errores'}}</button>
            </div>
            <div class="audit-filters mg-historial-filtros-simples">
              <label class="audit-search-field">
                <span>BUSCAR PERSONA O ACCIÓN</span>
                <input [(ngModel)]="auditoriaBusqueda" (ngModelChange)="auditoriaPagina=1"
                  placeholder="Nombre, acción o resultado" aria-label="Buscar en el historial">
              </label>
              <label><span>RESULTADO</span>
                <select [(ngModel)]="auditoriaEstado" (ngModelChange)="auditoriaPagina=1">
                  <option value="">Todos</option>
                  <option value="ok">Correctos</option>
                  <option value="error">Con error</option>
                </select>
              </label>
              <label><span>DESDE</span><input type="date" [(ngModel)]="auditoriaFiltros.desde"></label>
              <label><span>HASTA</span><input type="date" [(ngModel)]="auditoriaFiltros.hasta"></label>
              <div class="audit-filter-actions">
                <button type="button" class="audit-clear" (click)="limpiarFiltrosAuditoria()">Quitar filtros</button>
                <button type="button" class="audit-apply" (click)="aplicarFiltrosAuditoria()">Buscar</button>
              </div>
              <details class="mg-historial-filtros-avanzados">
                <summary>Filtros avanzados (opcional)</summary>
                <div class="mg-historial-filtros-avanzados-campos">
                  <label><span>TIPO TÉCNICO DE OPERACIÓN</span>
                    <select [(ngModel)]="auditoriaMetodo" (ngModelChange)="auditoriaPagina=1">
                      <option value="">Todos</option>
                      <option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option>
                    </select>
                  </label>
                  <label><span>RUTA DE LA API</span>
                    <input [(ngModel)]="auditoriaFiltros.ruta" placeholder="Ejemplo: /api/clientes">
                  </label>
                </div>
              </details>
            </div>
          </article>

          <article class="audit-table-card">
            <div class="audit-table-head">
              <div><h3>¿Qué ocurrió en el sistema?</h3><p>{{auditoriaSoloImportantes ? 'Cambios solicitados y operaciones con error. Pulsa el filtro para mostrar también las consultas.' : 'Todas las operaciones HTTP guardadas por el sistema, incluidas las consultas.'}}</p></div>
              <span class="audit-page-info">{{auditoriasFiltradas.length}} eventos · Página {{auditoriaPagina}} de {{auditoriaTotalPaginas}}</span>
            </div>
            <div class="table-wrap" *ngIf="auditoriasPaginadas.length; else auditEmpty">
              <table class="audit-table">
                <thead><tr><th>Cuándo</th><th>Quién</th><th>Qué hizo</th><th>Resultado</th><th>Revisar</th></tr></thead>
                <tbody>
                  <tr *ngFor="let a of auditoriasPaginadas">
                    <td><div class="audit-date"><b>{{fechaCortaAuditoria(a.fecha)}}</b><small>{{horaAuditoria(a.fecha)}}</small></div></td>
                    <td><div class="audit-user"><span>{{inicialAuditoria(a)}}</span><div><b>{{a.usuario || ('Usuario #'+(a.id_usuario||'-'))}}</b><small>{{a.rol || 'Sistema'}}</small></div></div></td>
                    <td><div class="audit-event-context"><b>{{descripcionAuditoria(a)}}</b><small>{{areaAuditoria(a.ruta)}} · <code>{{a.metodo || '—'}}</code></small></div></td>
                    <td><span class="audit-status" [class.error]="esErrorAuditoria(a.status)"><i></i>{{estadoAuditoria(a.status)}}</span></td>
                    <td><button type="button" class="audit-detail-btn" (click)="auditoriaDetalle=a">Ver detalles</button></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #auditEmpty>
              <div class="audit-empty"><span>◎</span><b>{{auditoriaCargando ? 'Consultando actividad...' : (auditoriaError ? 'No se pudo consultar el historial' : 'No hay eventos con estos filtros')}}</b><p>{{auditoriaSoloImportantes ? 'Prueba «Mostrar todas las consultas» para ver también los registros GET.' : 'Cambia las fechas o limpia los filtros. No se crean datos de ejemplo.'}}</p><button type="button" *ngIf="!auditoriaCargando && !auditoriaError" (click)="auditoriaSoloImportantes=false;limpiarFiltrosAuditoria()">Ver todos los registros</button></div>
            </ng-template>
            <div class="audit-pagination" *ngIf="auditoriasFiltradas.length>auditoriaPorPagina">
              <button type="button" [disabled]="auditoriaPagina<=1" (click)="auditoriaPaginaAnterior()">← Anterior</button>
              <div><button type="button" *ngFor="let p of auditoriaPaginasVisibles" [class.active]="p===auditoriaPagina" (click)="auditoriaPagina=p">{{p}}</button></div>
              <button type="button" [disabled]="auditoriaPagina>=auditoriaTotalPaginas" (click)="auditoriaPaginaSiguiente()">Siguiente →</button>
            </div>
          </article>

        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='opiniones'">
        <section class="feedback-admin-shell">
          <header class="feedback-admin-head">
            <div>
              <span>VOZ DEL CLIENTE</span>
              <h2>Opiniones recibidas desde el portal</h2>
              <p>Lo que el cliente envía desde “Tu opinión” aparece aquí. Al marcarlo como revisado, el cliente recibe un aviso.</p>
            </div>

          </header>

          <section class="feedback-admin-kpis">
            <article><small>TOTAL</small><b>{{opiniones.length}}</b><span>opiniones registradas</span></article>
            <article><small>PENDIENTES</small><b>{{opinionesPendientesCount}}</b><span>por revisar</span></article>
            <article><small>PROMEDIO</small><b>{{promedioOpiniones | number:'1.1-1'}} / 5</b><span>calificación general</span></article>
          </section>

          <section class="feedback-admin-list">
            <article *ngFor="let o of opiniones" [class.reviewed]="o.estado==='Revisada'">
              <div class="feedback-admin-rating">
                <span>{{estrellasOpinion(o.calificacion)}}</span>
                <small>{{o.calificacion}} / 5</small>
              </div>
              <div class="feedback-admin-copy">
                <small>{{o.categoria}} · {{fecha(o.fecha)}}</small>
                <h3>{{nombreCliente(o.cliente)}}</h3>
                <p>{{o.comentario}}</p>
              </div>
              <div class="feedback-admin-actions">
                <span [class.done]="o.estado==='Revisada'">{{o.estado}}</span>
                <button *ngIf="o.estado!=='Revisada'" type="button" class="admin-primary" (click)="cambiarEstadoOpinion(o,'Revisada')">Marcar revisada</button>
                <button *ngIf="o.estado==='Revisada'" type="button" class="admin-secondary" (click)="cambiarEstadoOpinion(o,'Enviada')">Volver a pendiente</button>
              </div>
            </article>

            <div *ngIf="!opiniones.length" class="feedback-admin-empty">
              <span>★</span><b>Aún no hay opiniones</b><p>Cuando un cliente califique el servicio desde su portal, aparecerá aquí.</p>
            </div>
          </section>
        </section>
      </ng-container>

      <ng-container *ngIf="seccion==='comunicacion' || seccion==='soporte'">
        <app-admin-comunicacion
          [modo]="seccion==='soporte' ? 'soporte' : 'comunicacion'"
          (atenderRutina)="atenderSolicitudRutina($event)"
          (atenderPedido)="atenderPedidoProducto($event)">
        </app-admin-comunicacion>
      </ng-container>



      </div>
      <footer class="cf-global-footer">© Mallqui Gym 2026</footer>
    </main>

    <!-- Ventanas globales fuera de la zona con desplazamiento del dashboard. -->
      <!-- Las acciones se eligen en un diálogo propio: nunca se superponen a las filas de reservas. -->
      <div *ngIf="menuReservaActual as reservaMenu" class="mg-reserva-action-overlay"
        (click)="cerrarMenuReserva()">
        <section class="mg-reserva-action-dialog" role="dialog" aria-modal="true"
          aria-labelledby="mg-reserva-action-title" aria-describedby="mg-reserva-action-context"
          (click)="$event.stopPropagation()">
          <header class="mg-reserva-action-head">
            <div>
              <small>RESERVA #{{reservaMenu.id_reserva}}</small>
              <h2 id="mg-reserva-action-title">{{menuReservaTipo==='asistencia' ? 'Registrar asistencia' : 'Opciones de reserva'}}</h2>
            </div>
            <button type="button" class="mg-reserva-action-close" aria-label="Cerrar opciones"
              (click)="cerrarMenuReserva()">×</button>
          </header>
          <p id="mg-reserva-action-context" class="mg-reserva-action-context">
            <strong>{{nombreCliente(reservaMenu.cliente)}}</strong>
            <span>{{reservaMenu.clase?.nombre || 'Clase'}} · {{reservaMenu.fecha_clase | date:'dd/MM/yyyy'}}</span>
          </p>
          <ng-container *ngIf="!menuReservaDecision; else revisarAccionReserva">
            <div class="mg-reserva-action-options" *ngIf="menuReservaTipo==='asistencia'; else menuMasReserva">
              <button type="button" class="mg-reserva-action-attended" autofocus
                (click)="prepararAccionReserva('Asistio')">Marcar como asistió</button>
              <button type="button" class="mg-reserva-action-absent"
                (click)="prepararAccionReserva('NoAsistio')">Marcar como no asistió</button>
            </div>
            <ng-template #menuMasReserva>
              <div class="mg-reserva-action-options">
                <button type="button" class="mg-reserva-cancel-btn"
                  (click)="prepararAccionReserva('Cancelar')">Cancelar esta reserva</button>
              </div>
            </ng-template>
          </ng-container>
          <ng-template #revisarAccionReserva>
            <div class="mg-reserva-action-review" [class.mg-reserva-action-danger]="menuReservaDecision==='Cancelar'">
              <strong>{{menuReservaDecision==='Cancelar'
                ? '¿Cancelar esta reserva?'
                : menuReservaDecision==='Asistio' ? '¿Confirmar que asistió?' : '¿Confirmar que no asistió?'}}</strong>
              <p>{{menuReservaDecision==='Cancelar'
                ? 'La reserva quedará cancelada y se conservará en el historial.'
                : 'Esta asistencia quedará registrada para el socio y la clase seleccionados.'}}</p>
            </div>
            <div class="mg-reserva-action-confirm-buttons">
              <button type="button" class="mg-reserva-action-confirm"
                [class.mg-reserva-action-confirm-danger]="menuReservaDecision==='Cancelar'"
                [disabled]="menuReservaEnviando" (click)="ejecutarAccionReserva(reservaMenu)">
                {{menuReservaEnviando ? 'Guardando...' : menuReservaDecision==='Cancelar'
                ? 'Sí, cancelar reserva' : 'Sí, confirmar asistencia'}}
              </button>
              <button type="button" class="mg-reserva-action-back"
                [disabled]="menuReservaEnviando" (click)="menuReservaDecision=null">Volver</button>
            </div>
          </ng-template>
          <footer class="mg-reserva-action-footer">
            <button type="button" [disabled]="menuReservaEnviando" (click)="cerrarMenuReserva()">Cerrar</button>
          </footer>
        </section>
      </div>

      <app-admin-cliente-ficha
        *ngIf="clienteFichaId"
        [clienteId]="clienteFichaId"
        (cerrar)="clienteFichaId=0">
      </app-admin-cliente-ficha>
  </div>
  `,
  styles: [`
    .embedded-productos .productos-topbar .sesion-productos{display:none!important}
    .embedded-productos .productos-page{padding:0!important;background:transparent!important;min-height:auto!important}
    .admin-logout{width:calc(100% - 28px);margin:14px;background:none;border:0;text-align:left;cursor:pointer}
    .access-scan-result{display:flex;gap:12px;align-items:center;margin-top:14px;padding:13px;border:1px solid #dbdee3;border-radius:12px;background:#eef1f7}
    .access-scan-result>span{padding:6px 9px;border-radius:999px;background:#67696b;color:#fff;font-size:10px;font-weight:900;letter-spacing:.5px}
    .access-scan-result>span.exit{background:#35536b}
    .access-scan-result div{display:grid;gap:2px}.access-scan-result small{color:#6a7d8d}
    .admin-request-context{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;margin:0 0 18px;padding:18px 20px;border:1px solid #d9dce1;border-left:5px solid #6b6c6f;border-radius:16px;background:#eff2f7;box-shadow:0 10px 28px rgba(71,21,28,.06)}
    .admin-request-context>div{display:grid;gap:5px}.admin-request-context span{font-size:11px;font-weight:900;letter-spacing:.9px;color:#6b6c6f}.admin-request-context b{font-size:18px;color:#252a24}.admin-request-context p{margin:0;color:#696a6c}.admin-request-context small{color:#888a8d}
    .admin-request-context>button{border:0;background:#fff;color:#7e8992;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:22px;box-shadow:0 2px 10px rgba(0,0,0,.08)}
    .routine-management{grid-template-columns:minmax(0,1fr)!important;gap:18px!important}
    .routine-management>.routine-editor-card,.routine-management>.wide-card{grid-column:1/-1;width:100%;max-width:none;box-sizing:border-box}
    .routine-editor-card{overflow:visible!important;padding:24px!important}
    .routine-editor-card form{max-width:none!important}
    .routine-exercises-editor{display:grid;gap:14px;margin:18px 0;padding-top:18px;border-top:1px solid #dde0e5;min-width:0}.routine-exercises-editor>header{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;flex-wrap:wrap}.routine-exercises-editor>header>div{min-width:0;flex:1 1 420px}.routine-exercises-editor>header span{font-size:10px;font-weight:900;letter-spacing:.8px;color:#6b6c6f}.routine-exercises-editor>header h3{margin:3px 0}.routine-exercises-editor>header p{margin:0;color:#888a8d;font-size:12px}
    .routine-exercise-row{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:12px;align-items:start;padding:16px;border:1px solid #e2e8ec;border-radius:14px;background:#fbfcfd;min-width:0}.routine-exercise-number{display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:#1f2a33;color:#fff;font-weight:900}.routine-exercise-fields{display:grid;gap:10px;min-width:0}.routine-exercise-grid{display:grid;grid-template-columns:repeat(4,minmax(120px,1fr));gap:12px;min-width:0}.routine-exercise-grid label{min-width:0}.routine-exercise-grid input{width:100%!important;min-width:0!important}.routine-remove{align-self:center}
    @media(max-width:1100px){.routine-exercise-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:650px){.routine-editor-card{padding:16px!important}.routine-exercise-row{grid-template-columns:30px minmax(0,1fr)}.routine-remove{grid-column:2;justify-self:start}.routine-exercise-grid{grid-template-columns:1fr}.routine-exercises-editor>header .admin-secondary{width:100%}}
    .feedback-admin-shell{display:grid;gap:18px}.feedback-admin-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding:22px;border:1px solid #dde0e5;border-radius:18px;background:#fff}.feedback-admin-head span{font-size:10px;font-weight:900;letter-spacing:.9px;color:#6b6c6f}.feedback-admin-head h2{margin:5px 0}.feedback-admin-head p{margin:0;color:#888a8d}.feedback-admin-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.feedback-admin-kpis article{display:grid;gap:4px;padding:18px;border:1px solid #dde0e5;border-radius:16px;background:#fff}.feedback-admin-kpis small{font-weight:900;color:#7a8791}.feedback-admin-kpis b{font-size:28px}.feedback-admin-kpis span{font-size:12px;color:#888a8d}
    .feedback-admin-list{display:grid;gap:12px}.feedback-admin-list>article{display:grid;grid-template-columns:150px 1fr auto;gap:18px;align-items:center;padding:18px;border:1px solid #dde0e5;border-left:4px solid #6b6c6f;border-radius:16px;background:#fff}.feedback-admin-list>article.reviewed{border-left-color:#67696b}.feedback-admin-rating{display:grid;gap:4px}.feedback-admin-rating span{font-size:18px;letter-spacing:1px;color:#d99800}.feedback-admin-rating small{color:#888a8d}.feedback-admin-copy small{color:#7a8791}.feedback-admin-copy h3{margin:4px 0}.feedback-admin-copy p{margin:0;color:#696a6c}.feedback-admin-actions{display:grid;justify-items:end;gap:9px}.feedback-admin-actions>span{padding:5px 9px;border-radius:999px;background:#f7f8f5;color:#696a6c;font-size:10px;font-weight:900}.feedback-admin-actions>span.done{background:#eaeef3;color:#5b5c5e}.feedback-admin-empty{display:grid;place-items:center;gap:5px;padding:40px;border:1px dashed #d4dce2;border-radius:16px;background:#fff;color:#888a8d}.feedback-admin-empty>span{font-size:28px}
    .trainer-single-layout{display:grid;grid-template-columns:minmax(360px,520px) minmax(0,1fr);gap:18px;margin-top:22px;align-items:start}
    .trainer-main-card{padding:24px;border:1px solid #e3e8ef;border-radius:16px;background:#fff;box-shadow:0 7px 24px rgba(12,32,60,.045)}
    .trainer-main-top{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:14px;align-items:center}
    .trainer-main-avatar{width:58px;height:58px;border-radius:16px;display:grid;place-items:center;background:#111311;color:#fff;font-size:20px;font-weight:900}
    .trainer-main-top>div:nth-child(2)>span{font-size:9px;font-weight:900;letter-spacing:1px;color:#6b6c6f}.trainer-main-top h2{margin:3px 0;font-size:22px}.trainer-main-top p{margin:0;color:#6d7984}
    .trainer-main-status{padding:6px 10px;border-radius:999px;background:#e9ecf1;color:#616265;font-size:9px;font-weight:900}.trainer-main-status.inactive{background:#fff0f1;color:#ba2433}
    .trainer-main-data{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:20px 0}.trainer-main-data article{display:grid;gap:4px;padding:13px;border:1px solid #e7ecf0;border-radius:12px;background:#fafcfd}.trainer-main-data small{font-size:8px;font-weight:900;color:#7d8994}.trainer-main-data b{font-size:11px;color:#2b2c2d;overflow-wrap:anywhere}
    .trainer-main-note{display:flex;gap:10px;padding:14px;border-radius:12px;background:#f2f7fb}.trainer-main-note>span{display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:#e5e8ed;color:#616265;font-weight:900}.trainer-main-note div{display:grid;gap:3px}.trainer-main-note b{font-size:10px}.trainer-main-note small{font-size:9px;color:#6f7d88}
    .trainer-edit-button{margin-top:16px;width:100%}.trainer-empty-card{min-height:260px;display:grid;place-items:center;align-content:center;text-align:center;color:#72808d}.trainer-empty-card>span{font-size:34px}.trainer-empty-card h2{margin:8px 0 4px;color:#252a24}.trainer-empty-card p{margin:0;max-width:420px}
    .trainer-access-check{display:grid!important;grid-template-columns:22px 1fr!important;align-items:center!important}.trainer-access-check input{width:18px!important;height:18px!important}
    .trainer-required-note{display:flex;gap:9px;align-items:center;padding:12px;border:1px solid #ffd8dc;border-radius:10px;background:#fff7f7;color:#8b2630}.trainer-required-note>span{font-weight:900}.trainer-required-note div{display:grid;gap:2px}.trainer-required-note b{font-size:10px}.trainer-required-note small{font-size:8px}.trainer-required-note.compact{min-height:42px;box-sizing:border-box}
    @media(max-width:900px){
      .trainer-single-layout{grid-template-columns:1fr}
      .trainer-main-data{grid-template-columns:repeat(2,minmax(0,1fr))}
      .routine-exercise-grid{grid-template-columns:repeat(2,1fr)}
      .feedback-admin-kpis{grid-template-columns:1fr}
      .feedback-admin-list>article{grid-template-columns:1fr}
      .feedback-admin-actions{justify-items:start}
    }
    @media(max-width:560px){
      .trainer-main-top{grid-template-columns:52px minmax(0,1fr)}
      .trainer-main-status{grid-column:1/-1;justify-self:start}
      .trainer-main-data{grid-template-columns:1fr}
    }

    /* SIDEBAR_REFERENCIA_569574_2026_10_23 */
    .admin-home-redesign .cf-nav-section-label{
      padding:14px 10px 7px!important;
      color:#8f91a8!important;
      font-size:10px!important;
      font-weight:800!important;
      letter-spacing:.45px!important;
      text-transform:uppercase!important;
    }
    .admin-home-redesign .cf-nav-section-label-secondary{
      margin-top:8px!important;
      padding-top:16px!important;
      border-top:1px solid rgba(255,255,255,.055)!important;
    }
    .admin-home-redesign .crossfit-sidebar-nav>button{
      min-height:44px!important;
      border-radius:5px!important;
    }
    .admin-home-redesign .crossfit-sidebar-nav>button>span:nth-child(2){
      font-size:12.5px!important;
      font-weight:600!important;
    }
    .admin-home-redesign .cf-nav-group-head>i{
      margin-left:auto!important;
      font-size:14px!important;
      opacity:.8!important;
    }
    .admin-home-redesign .cf-nav-ui-list{
      padding-top:4px!important;
      padding-bottom:8px!important;
    }
    .admin-home-redesign .cf-nav-ui-list button{
      min-height:36px!important;
    }
    .admin-home-redesign .cf-nav-ui-list button>span:nth-child(2){
      font-size:11.5px!important;
    }


    /* NEW_UI_FINAL_PRIORITY_2026_11_07 */
    :host{display:block!important;background:#f5f6f2!important;color:#1b1e19!important}
    .admin-shell.admin-home-redesign{background:#f5f6f2!important;color:#1b1e19!important}
    .admin-shell.admin-home-redesign>.admin-content{background:#f5f6f2!important}

    .admin-shell.admin-home-redesign .admin-form-card,
    .admin-shell.admin-home-redesign .admin-list-card,
    .admin-shell.admin-home-redesign .trainer-main-card,
    .admin-shell.admin-home-redesign .report-panel,
    .admin-shell.admin-home-redesign .feedback-admin-head,
    .admin-shell.admin-home-redesign .feedback-admin-kpis article,
    .admin-shell.admin-home-redesign .feedback-admin-list>article,
    .admin-shell.admin-home-redesign .config-card,
    .admin-shell.admin-home-redesign .mg-business-card,
    .admin-shell.admin-home-redesign .mg-maintenance-card{
      border:1px solid #dde0e5!important;
      border-radius:10px!important;
      background:#fff!important;
      box-shadow:0 4px 16px rgba(26,26,27,.035)!important;
    }

    .admin-shell.admin-home-redesign .management-heading{
      margin-bottom:12px!important;padding-bottom:10px!important;border-bottom:1px solid #e5e8ed!important;
    }
    .admin-shell.admin-home-redesign .management-heading h2,
    .admin-shell.admin-home-redesign .trainer-main-card h2,
    .admin-shell.admin-home-redesign .mg-business-card h3,
    .admin-shell.admin-home-redesign .config-card h3{
      color:#1d211c!important;font-size:13px!important;font-weight:800!important;
    }
    .admin-shell.admin-home-redesign .management-heading p,
    .admin-shell.admin-home-redesign .mg-business-card p,
    .admin-shell.admin-home-redesign .config-card p{
      color:#888a8d!important;font-size:12px!important;
    }
    .admin-shell.admin-home-redesign .management-heading>span,
    .admin-shell.admin-home-redesign .management-heading .big-number{
      min-width:32px!important;height:32px!important;display:grid!important;place-items:center!important;
      border-radius:8px!important;background:#eaeef3!important;color:#66676a!important;font-size:10px!important;font-weight:900!important;
    }

    .admin-shell.admin-home-redesign .admin-form-card input,
    .admin-shell.admin-home-redesign .admin-form-card select,
    .admin-shell.admin-home-redesign .admin-form-card textarea,
    .admin-shell.admin-home-redesign .mg-business-card input,
    .admin-shell.admin-home-redesign .mg-business-card select,
    .admin-shell.admin-home-redesign .mg-business-card textarea,
    .admin-shell.admin-home-redesign .config-card input,
    .admin-shell.admin-home-redesign .config-card select,
    .admin-shell.admin-home-redesign .config-card textarea{
      border:1px solid #d8dbe0!important;border-radius:7px!important;background:#fbfcfa!important;color:#272b26!important;
      box-shadow:none!important;outline:none!important;
    }
    .admin-shell.admin-home-redesign .admin-form-card input,
    .admin-shell.admin-home-redesign .admin-form-card select,
    .admin-shell.admin-home-redesign .mg-business-card input,
    .admin-shell.admin-home-redesign .mg-business-card select,
    .admin-shell.admin-home-redesign .config-card input,
    .admin-shell.admin-home-redesign .config-card select{min-height:36px!important}
    .admin-shell.admin-home-redesign .admin-form-card input:focus,
    .admin-shell.admin-home-redesign .admin-form-card select:focus,
    .admin-shell.admin-home-redesign .admin-form-card textarea:focus,
    .admin-shell.admin-home-redesign .mg-business-card input:focus,
    .admin-shell.admin-home-redesign .mg-business-card select:focus,
    .admin-shell.admin-home-redesign .mg-business-card textarea:focus{
      border-color:#b0b3b7!important;box-shadow:0 0 0 3px rgba(214,217,222,.16)!important;
    }

    .admin-shell.admin-home-redesign .admin-primary,
    .admin-shell.admin-home-redesign .config-save-bar button{
      border:1px solid #111311!important;border-radius:7px!important;background:#111311!important;color:#d6d9de!important;
      box-shadow:none!important;font-weight:800!important;
    }
    .admin-shell.admin-home-redesign .admin-secondary,
    .admin-shell.admin-home-redesign .table-action,
    .admin-shell.admin-home-redesign .config-secondary-button{
      border:1px solid #d6d9de!important;border-radius:7px!important;background:#fff!important;color:#414243!important;
      box-shadow:none!important;font-weight:800!important;
    }
    .admin-shell.admin-home-redesign .table-danger{
      border:1px solid #efd8d3!important;border-radius:7px!important;background:#fff8f7!important;color:#a84a3b!important;
    }

    .admin-shell.admin-home-redesign .table-wrap{
      border:1px solid #e0e3e8!important;border-radius:8px!important;background:#fff!important;overflow:auto!important;
    }
    .admin-shell.admin-home-redesign .management-table th{
      background:#f7f8f5!important;color:#797b7e!important;border-color:#dcdfe4!important;
      font-size:11.5px!important;text-transform:uppercase!important;
    }
    .admin-shell.admin-home-redesign .management-table td{
      background:#fff!important;color:#454647!important;border-color:#eef0eb!important;font-size:12px!important;
    }
    .admin-shell.admin-home-redesign .management-table tbody tr:hover td{background:#fbfdf7!important}
    .admin-shell.admin-home-redesign .management-table td b{color:#20241f!important}

    .admin-shell.admin-home-redesign .trainer-main-avatar,
    .admin-shell.admin-home-redesign .routine-exercise-number{
      background:#111311!important;color:#d6d9de!important;
    }
    .admin-shell.admin-home-redesign .trainer-main-top>div:nth-child(2)>span,
    .admin-shell.admin-home-redesign .routine-exercises-editor>header span,
    .admin-shell.admin-home-redesign .admin-request-context span,
    .admin-shell.admin-home-redesign .feedback-admin-head span{
      color:#6b6c6f!important;
    }
    .admin-shell.admin-home-redesign .trainer-main-status,
    .admin-shell.admin-home-redesign .feedback-admin-actions>span.done{
      background:#eaeef3!important;color:#626366!important;
    }
    .admin-shell.admin-home-redesign .trainer-main-note,
    .admin-shell.admin-home-redesign .admin-request-context{
      background:#eff2f7!important;border-color:#d9dce1!important;box-shadow:none!important;
    }
    .admin-shell.admin-home-redesign .admin-request-context{border-left:4px solid #d6d9de!important}

    .admin-shell.admin-home-redesign .feedback-admin-list>article{
      border-left:4px solid #d6d9de!important;border-radius:9px!important;
    }
    .admin-shell.admin-home-redesign .feedback-admin-list>article.reviewed{border-left-color:#989a9d!important}

    .admin-shell.admin-home-redesign .config-hero,
    .admin-shell.admin-home-redesign .mg-business-head{
      border:1px solid #dde0e5!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important;
    }
    .admin-shell.admin-home-redesign .config-eyebrow,
    .admin-shell.admin-home-redesign .mg-business-head>div>span{
      color:#6b6c6f!important;
    }

    .admin-shell.admin-home-redesign .status-active,
    .admin-shell.admin-home-redesign .status-paid,
    .admin-shell.admin-home-redesign .plan-pill{
      background:#eaeef3!important;color:#626366!important;border-color:#d9dce1!important;
    }

    @media(max-width:800px){
      .admin-shell.admin-home-redesign .management-grid,
      .admin-shell.admin-home-redesign .trainer-single-layout{grid-template-columns:1fr!important}
    }

    /* CURRENT_WORKSPACE_HARD_RESET_2026_11_07 */
    .admin-shell.admin-home-redesign .mg-current-workspace{
      min-width:0!important;
      display:block!important;
      color:#1d211c!important;
      background:transparent!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace>*{
      max-width:100%!important;
      box-sizing:border-box!important;
    }

    /* Socios: reemplaza por completo el hero azul/rojo antiguo. */
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-shell{gap:12px!important;padding-bottom:20px!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-hero{
      min-height:auto!important;padding:16px 18px!important;border:1px solid #dde0e5!important;border-radius:10px!important;
      background:#fff!important;color:#1d211c!important;box-shadow:0 4px 16px rgba(26,26,27,.035)!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-hero:after{display:none!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-hero-copy>span{
      color:#6b6c6f!important;font-size:7px!important;letter-spacing:1px!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-hero-copy h2{
      margin:4px 0!important;color:#1d211c!important;font-size:18px!important;letter-spacing:0!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-hero-copy p{
      color:#87898c!important;font-size:12px!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-new{
      min-height:36px!important;padding:0 12px!important;border:1px solid #111311!important;border-radius:7px!important;
      background:#111311!important;color:#d6d9de!important;font-size:12px!important;box-shadow:none!important;transform:none!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-stats{gap:9px!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-stats article{
      min-height:74px!important;padding:12px!important;border:1px solid #dde0e5!important;border-radius:9px!important;background:#fff!important;box-shadow:none!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-stat-icon,
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-stat-icon.success,
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-stat-icon.muted{
      width:36px!important;height:36px!important;flex:0 0 36px!important;border-radius:8px!important;background:#eaeef3!important;color:#66676a!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-stats small{color:#87898c!important;font-size:7px!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-stats b{color:#1d211c!important;font-size:17px!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-stats p{color:#8f9195!important;font-size:11.5px!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-card{
      border:1px solid #dde0e5!important;border-radius:10px!important;background:#fff!important;box-shadow:0 4px 16px rgba(26,26,27,.035)!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-toolbar{
      padding:11px 12px!important;border-bottom:1px solid #e5e8ed!important;background:#fff!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-search,
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-filter,
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-refresh{
      min-height:36px!important;border:1px solid #d8dbe0!important;border-radius:7px!important;background:#fbfcfa!important;color:#505253!important;box-shadow:none!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-search:focus-within{
      border-color:#b0b3b7!important;box-shadow:0 0 0 3px rgba(214,217,222,.16)!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-table th{
      background:#f7f8f5!important;color:#797b7e!important;border-color:#dcdfe4!important;font-size:11.5px!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-table td{
      color:#454647!important;border-color:#eef0eb!important;font-size:12px!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-table tbody tr:hover{background:#fbfdf7!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-person>span{
      border-radius:8px!important;background:#111311!important;color:#d6d9de!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-person b,
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-contact b,
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-dni{color:#282d27!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-status{
      background:#eaeef3!important;color:#626366!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-status i{background:#a1a3a7!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-actions .view,
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-actions .edit{
      border-color:#d6d9de!important;background:#fff!important;color:#424344!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-actions .danger{
      border-color:#efd8d3!important;background:#fff8f7!important;color:#a84a3b!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .clients-v3-footer{
      background:#fafbf8!important;border-top:1px solid #e5e8ed!important;
    }

    /* Editor de socio: mismo panel nuevo, sin cabecera azul. */
    .admin-shell.admin-home-redesign .mg-current-workspace .client-editor-backdrop,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-backdrop,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-detail-overlay{
      background:rgba(10,12,9,.42)!important;backdrop-filter:blur(3px)!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client-editor-panel,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-panel,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-detail-panel{
      background:#f5f6f2!important;box-shadow:-18px 0 48px rgba(20,24,18,.18)!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client-editor-head,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-head{
      padding:17px 18px!important;border:1px solid #dde0e5!important;border-radius:10px!important;
      background:#fff!important;color:#1d211c!important;box-shadow:none!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client-editor-head>div>span,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-head span{
      color:#6b6c6f!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client-editor-head h2,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-head h2{
      color:#1d211c!important;font-size:18px!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client-editor-head p,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-head p{
      color:#87898c!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client-editor-head>button,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-head>button{
      background:#f1f3ee!important;color:#5c5e60!important;border:1px solid #dadde2!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client-editor-section,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-kpis article,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-profile>article,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-history{
      border:1px solid #dde0e5!important;border-radius:9px!important;background:#fff!important;box-shadow:none!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-kpis article>span{
      background:#eaeef3!important;color:#66676a!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-kpis b,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-profile b,
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-history b{color:#2b2c2d!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-tabs button{
      border:1px solid #d6d9de!important;border-radius:7px!important;background:#fff!important;color:#565759!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-tabs button.active{
      border-color:#111311!important;background:#111311!important;color:#d6d9de!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .client360-history em{
      background:#eaeef3!important;color:#626366!important;
    }

    /* Auditoría: elimina por completo la cabecera azul y botones rojos. */
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-page{gap:12px!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-hero{
      min-height:auto!important;padding:16px 18px!important;border:1px solid #dde0e5!important;border-radius:10px!important;
      background:#fff!important;color:#1d211c!important;box-shadow:0 4px 16px rgba(26,26,27,.035)!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-hero:after{display:none!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-eyebrow{color:#6b6c6f!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-hero h2{color:#1d211c!important;font-size:18px!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-hero p{color:#87898c!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-export,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-apply{
      border:1px solid #111311!important;border-radius:7px!important;background:#111311!important;color:#d6d9de!important;box-shadow:none!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-kpis article,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-filter-card,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-table-card{
      border:1px solid #dde0e5!important;border-radius:9px!important;background:#fff!important;box-shadow:none!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-kpi-icon.blue,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-kpi-icon.violet,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-kpi-icon.amber,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-kpi-icon.red{
      background:#eaeef3!important;color:#66676a!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-kpis b,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-filter-head h3,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-table-head h3{color:#252a24!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-filters input,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-filters select{
      border-color:#d8dbe0!important;border-radius:7px!important;background:#fbfcfa!important;color:#2c312b!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-filters input:focus,
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-filters select:focus{
      border-color:#b0b3b7!important;box-shadow:0 0 0 3px rgba(214,217,222,.16)!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-table th{background:#f7f8f5!important;color:#797b7e!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-table td{color:#454647!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-user>span{
      background:#111311!important;color:#d6d9de!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-detail-btn{
      background:#f1f3ee!important;color:#515254!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .audit-pagination div button.active{
      background:#111311!important;border-color:#111311!important;color:#d6d9de!important;
    }

    /* Caja/gastos bloqueados y ventas: mismo lenguaje visual actual. */
    .admin-shell.admin-home-redesign .mg-current-workspace .operation-locked-main,
    .admin-shell.admin-home-redesign .mg-current-workspace .operation-locked-side,
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-entry-help,
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-cart-empty,
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-totals>article{
      border:1px solid #dde0e5!important;border-radius:9px!important;background:#fff!important;box-shadow:none!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .operation-locked-icon,
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-entry-help>span{
      background:#eaeef3!important;color:#66676a!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .operation-locked-main>small{color:#6b6c6f!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .operation-locked-main h2,
    .admin-shell.admin-home-redesign .mg-current-workspace .operation-locked-side h3,
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-cart-empty b,
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-totals>article h2{color:#252a24!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .operation-locked-main p,
    .admin-shell.admin-home-redesign .mg-current-workspace .operation-locked-side>p,
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-cart-empty p{color:#86888b!important}
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-totals>article.sales-total-main{
      border-color:#d9dce1!important;background:#eff2f7!important;
    }
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-totals>article.sales-total-main p,
    .admin-shell.admin-home-redesign .mg-current-workspace .sales-totals>article.sales-total-main h2{color:#626366!important}

    /* Navegación móvil también deja el azul/rojo viejo. */
    @media(max-width:850px){
      .admin-shell.admin-home-redesign .admin-mobile-modules{
        border-color:#dde0e5!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important;
      }
      .admin-shell.admin-home-redesign .admin-mobile-modules button{
        border-radius:7px!important;background:#f7f8f5!important;color:#696a6c!important;
      }
      .admin-shell.admin-home-redesign .admin-mobile-modules button.active{
        border-color:#111311!important;background:#111311!important;color:#d6d9de!important;
      }
      .admin-shell.admin-home-redesign .admin-mobile-modules button>i{
        background:#d6d9de!important;color:#111311!important;
      }
    }
  `]
})
export class AdminIntegradoComponent implements OnInit, OnDestroy {
  @ViewChild(AdminApplicationsComponent) panelAplicaciones?: AdminApplicationsComponent;
  @ViewChild(ProductosComponent) panelProductos?: ProductosComponent;
  @Input() seccionInicial = 'dashboard';
  private navegacionRuta?: Subscription;
  seccion = 'dashboard';
  toast = '';
  error = '';
  clienteRegistroError = '';
  clienteRegistroFalloServidor = false;
  ultimoAccesoCliente = '';
  dashboard: any = null;
  indicadoresRapidos: any = null;
  actividadRapida: Array<{fecha:string;titulo:string;descripcion:string;tipo:string;destino:string}> | null = null;
  eventosRapidos: Array<{fecha:string;titulo:string;descripcion:string;destino:string}> | null = null;
  dashboardRapidoCargando = false;
  dashboardRapidoError = '';
  productosCargando = false;
  productosError = '';
  clienteFichaId = 0;
  abrirFichaCliente(id:number){this.clienteFichaId=id;}
  herramientasAvanzadasAbiertas = false;
  estadisticasDetalleAbierto = false;
  reporteIngresos: any = null;
  reporteAsistencias: any = null;
  reporteVencimientos: any[] = [];

  clientes: any[] = [];
  membresiasDisponibles: any[] = [];
  /** Las mismas tres tarifas de la portada; los contratos antiguos permanecen intactos. */
  get planesOfertaPrincipal(): any[] {
    const oferta: Array<[string, number]> = [
      ['mensualidad 1 mes', 1],
      ['promocion 2 meses', 2],
      ['promocion 3 meses', 3]
    ];
    const normalizar = (nombre: unknown) => String(nombre ?? '').trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return oferta
      .map(([nombre, duracion]) => this.membresiasDisponibles.find((plan: any) =>
        normalizar(plan?.nombre) === nombre &&
        Number(plan?.duracion_meses) === duracion &&
        Number(plan?.id_membresia) > 0 &&
        Number(plan?.precio) > 0
      ))
      .filter((plan: any) => !!plan);
  }

  get entrenadorPrincipalActivo(): any|null {
    return this.entrenadores.find((e:any)=>String(e?.estado||'').toLowerCase()==='activo')||null;
  }
  horaCorta(v:unknown):string { return String(v||'').slice(0,5)||'--:--'; }
  mostrarOtrosPlanes = false;
  get planesOtrosAdmin(): any[] {
    const idsPublicados = new Set(this.planesOfertaPrincipal.map((p:any)=>Number(p.id_membresia)));
    return this.planesMembresia.filter((p:any)=>!idsPublicados.has(Number(p.id_membresia)));
  }
  planesMembresia: any[] = [];
  planesCargando = false;
  planesError = '';
  guardandoPlan = false;
  membresiasCliente: any[] = [];
  membresiasBusqueda = '';
  gdMembresiasBusqueda = '';

  gdMembresiaFormularioAbierto=false;
  gdBuscarSocioMembresia='';

  get gdSociosEncontradosMembresia():any[]{
    const q=this.gdBuscarSocioMembresia.trim().toLocaleLowerCase('es');
    if(!q)return [];
    return this.clientes.filter((c:any)=>
      [this.nombreCliente(c),c?.dni,c?.correo]
        .some(v=>String(v||'').toLocaleLowerCase('es').includes(q))
    ).slice(0,6);
  }
  gdActualizarBusquedaSocioMembresia(valor:string):void{
    const texto=String(valor||'');
    this.gdBuscarSocioMembresia=texto;
    if(this.membresiaForm.id_cliente){
      const seleccionado=this.clientes.find((c:any)=>Number(c.id_cliente)===Number(this.membresiaForm.id_cliente));
      if(!seleccionado || texto!==this.nombreCliente(seleccionado)){
        this.membresiaForm.id_cliente=0;
        this.membresiaForm.id_membresia=0;
        this.membresiaVigente=null;
        this.membresiaEstadoError='';
        this.membresiaEstadoCargando=false;
      }
    }
  }
  gdSeleccionarSocioMembresia(c:any):void{
    const id=Number(c?.id_cliente||0);
    if(!id)return;
    this.gdBuscarSocioMembresia=this.nombreCliente(c);
    this.membresiaForm.id_cliente=id;
    this.consultarEstadoMembresiaSocio();
  }
  gdCambiarSocioMembresia():void{
    this.gdBuscarSocioMembresia='';
    this.membresiaForm.id_cliente=0;
    this.membresiaForm.id_membresia=0;
    this.membresiaVigente=null;
    this.membresiaEstadoError='';
    this.membresiaEstadoCargando=false;
  }
  get gdFechaInicioMembresiaVista():string{
    const hoy=this.fechaLocalHoy();
    const actual=String(this.membresiaVigente?.fecha_fin||'').slice(0,10);
    return this.membresiaVigente && /^\d{4}-\d{2}-\d{2}$/.test(actual) && actual>hoy ? actual : hoy;
  }
  get gdFechaFinMembresiaVista():string{
    const duracion=Math.max(0,Number(this.planEnMembresia?.duracion_meses||0));
    if(!duracion)return '';
    const inicio=this.gdFechaInicioMembresiaVista;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(inicio))return '';
    const [year,month,day]=inicio.split('-').map(Number);
    const primerDia=new Date(Date.UTC(year,month-1+duracion,1));
    const ultimoDia=new Date(Date.UTC(primerDia.getUTCFullYear(),primerDia.getUTCMonth()+1,0)).getUTCDate();
    primerDia.setUTCDate(Math.min(day,ultimoDia));
    return primerDia.toISOString().slice(0,10);
  }

  gdEdicionMembresia:{cliente:any;membresia:any|null;estado:string}|null=null;
  gdCancelacionMembresia:{cliente:any;membresia:any|null;estado:string}|null=null;
  gdEditarContratoForm:{fecha_inicio:string;fecha_fin:string;estado:'Activo'|'Suspendido'|'Vencido'}={
    fecha_inicio:'',fecha_fin:'',estado:'Activo'
  };
  gdAccionMembresiaGuardando=false;
  gdMembresiaAccionError='';

  gdAbrirEdicionMembresia(r:{cliente:any;membresia:any|null;estado:string}):void{
    if(!Number(r.membresia?.id_cliente_membresia||0)||r.estado==='Cancelada')return;
    this.gdEdicionMembresia=r;
    this.gdCancelacionMembresia=null;
    this.gdDetalleMembresia=null;
    this.gdMembresiaAccionError='';
    const estado=String(r.membresia?.estado||'');
    this.gdEditarContratoForm={
      fecha_inicio:String(r.membresia?.fecha_inicio||'').slice(0,10),
      fecha_fin:String(r.membresia?.fecha_fin||'').slice(0,10),
      estado:estado==='Suspendido'?'Suspendido':estado==='Vencido'?'Vencido':'Activo'
    };
  }

  gdAbrirCancelacionMembresia(r:{cliente:any;membresia:any|null;estado:string}):void{
    if(!Number(r.membresia?.id_cliente_membresia||0)||r.estado==='Cancelada')return;
    this.gdCancelacionMembresia=r;
    this.gdEdicionMembresia=null;
    this.gdDetalleMembresia=null;
    this.gdMembresiaAccionError='';
  }

  gdCerrarAccionesMembresia():void{
    if(this.gdAccionMembresiaGuardando)return;
    this.gdEdicionMembresia=null;
    this.gdCancelacionMembresia=null;
    this.gdMembresiaAccionError='';
  }

  gdGuardarEdicionMembresia():void{
    if(this.gdAccionMembresiaGuardando||!this.gdEdicionMembresia)return;
    const id=Number(this.gdEdicionMembresia.membresia?.id_cliente_membresia||0);
    const datos={...this.gdEditarContratoForm};
    if(!id||!datos.fecha_inicio||!datos.fecha_fin||datos.fecha_fin<datos.fecha_inicio){
      this.gdMembresiaAccionError='El vencimiento no puede ser anterior al inicio.';
      return;
    }
    this.gdAccionMembresiaGuardando=true;
    this.gdMembresiaAccionError='';
    this.api.actualizarContratoClienteAdmin(id,datos).pipe(timeout(12000)).subscribe({
      next:(resp:any)=>{
        this.gdAccionMembresiaGuardando=false;
        if(Number(resp?.membresia_cliente?.id_cliente_membresia||0)!==id){
          this.gdMembresiaAccionError='No se confirmó el cambio en MySQL. Consulta el estado antes de repetir.';
          return;
        }
        this.gdCerrarAccionesMembresia();
        this.ok('Membresía actualizada y guardada en MySQL.');
        this.cargarMembresias();
        this.cargarDashboard();
      },
      error:(e:any)=>{
        this.gdAccionMembresiaGuardando=false;
        const res=e?.error;
        this.gdMembresiaAccionError=String(res?.message||res?.mensaje||Object.values(res?.errors||{}).flat().join(' ')||'No se pudo guardar. Comprueba la conexión y vuelve a intentarlo.');
      }
    });
  }

  gdConfirmarCancelacionMembresia():void{
    if(this.gdAccionMembresiaGuardando||!this.gdCancelacionMembresia)return;
    const id=Number(this.gdCancelacionMembresia.membresia?.id_cliente_membresia||0);
    if(!id)return;
    this.gdAccionMembresiaGuardando=true;
    this.gdMembresiaAccionError='';
    this.api.cancelarContratoClienteAdmin(id).pipe(timeout(12000)).subscribe({
      next:(resp:any)=>{
        this.gdAccionMembresiaGuardando=false;
        if(String(resp?.membresia_cliente?.estado||'')!=='Cancelado'){
          this.gdMembresiaAccionError='No se pudo verificar la cancelación. Actualiza la lista antes de repetir.';
          return;
        }
        this.gdCerrarAccionesMembresia();
        this.ok('Membresía cancelada. Se conservaron pagos y boletas.');
        this.cargarMembresias();
        this.cargarDashboard();
      },
      error:(e:any)=>{
        this.gdAccionMembresiaGuardando=false;
        const res=e?.error;
        this.gdMembresiaAccionError=String(res?.message||res?.mensaje||Object.values(res?.errors||{}).flat().join(' ')||'No se pudo cancelar la membresía.');
      }
    });
  }

  gdDetalleMembresia:{cliente:any;membresia:any|null;estado:string}|null=null;
  gdVerDetalleMembresia(registro:{cliente:any;membresia:any|null;estado:string}):void{
    this.gdDetalleMembresia=registro;
    this.gdMembresiaFormularioAbierto=false;
  }
  gdAbrirRegistrarMembresia():void{
    this.gdDetalleMembresia=null;
    this.error='';
    this.pasoMembresia=1;
    this.gdBuscarSocioMembresia='';
    this.membresiaForm={id_cliente:0,id_membresia:0,metodo_pago:'Efectivo',numero_operacion:''};
    this.membresiaVigente=null;
    this.membresiaEstadoError='';
    this.gdMembresiaFormularioAbierto=true;
    this.cargarClientes();
    this.cargarMembresias();
    this.cargarCaja();
  }
  gdCerrarRegistrarMembresia():void{
    if(this.membresiaGuardando)return;
    this.gdMembresiaFormularioAbierto=false;
    this.membresiaEstadoError='';
    this.error='';
  }


  /** Una fila por socio. Los contratos se consultan de la API existente de MySQL. */
  get gdFilasMembresia(): Array<{cliente:any; membresia:any|null; estado:string}> {
    const socios=new Map<number,any>();
    for (const c of this.clientes) {
      if(Number(c?.id_cliente)>0)socios.set(Number(c.id_cliente),c);
    }
    for (const m of this.membresiasCliente) {
      const id=Number(m?.id_cliente||m?.cliente?.id_cliente);
      if(id>0 && !socios.has(id) && m.cliente)socios.set(id,m.cliente);
    }
    return Array.from(socios.values()).map(cliente=>{
      const contratos=this.membresiasCliente
        .filter(m=>Number(m?.id_cliente||m?.cliente?.id_cliente)===Number(cliente.id_cliente))
        .sort((a,b)=>String(b.fecha_fin||b.fecha_inicio||'').localeCompare(String(a.fecha_fin||a.fecha_inicio||'')));
      const membresia=contratos.find(m=>this.gdEstadoContrato(m)==='Activa')||contratos[0]||null;
      return {cliente,membresia,estado:this.gdEstadoContrato(membresia)};
    });
  }

  gdEstadoContrato(m:any):string{
    if(!m)return 'Sin membresía';
    const estado=String(m.estado||'').trim().toLocaleLowerCase('es');
    if(['suspendida','suspendido','pausada','pausado'].includes(estado))return 'Suspendida';
    if(['cancelada','cancelado','rechazada','rechazado'].includes(estado))return 'Cancelada';
    if(['vencida','vencido','expirada','expirado'].includes(estado))return 'Vencida';
    const fin=String(m.fecha_fin||'').slice(0,10);
    const hoy=new Date();
    const local=[hoy.getFullYear(),String(hoy.getMonth()+1).padStart(2,'0'),String(hoy.getDate()).padStart(2,'0')].join('-');
    if(fin && /^\d{4}-\d{2}-\d{2}$/.test(fin) && fin<local)return 'Vencida';
    if(['activo','activa','vigente'].includes(estado))return 'Activa';
    if(['pendiente','por validar'].includes(estado))return 'Pendiente';
    return m.estado||'Sin estado';
  }

  get gdMembresiasActivas():number{return this.gdFilasMembresia.filter(r=>r.estado==='Activa').length;}
  get gdMembresiasVencidas():number{return this.gdFilasMembresia.filter(r=>r.estado==='Vencida').length;}
  get gdMembresiasSuspendidas():number{return this.gdFilasMembresia.filter(r=>r.estado==='Suspendida').length;}
  get gdMembresiasFiltradas():Array<{cliente:any;membresia:any|null;estado:string}>{
    const q=this.gdMembresiasBusqueda.trim().toLocaleLowerCase('es');
    if(!q)return this.gdFilasMembresia;
    return this.gdFilasMembresia.filter(r=>[
      this.nombreCliente(r.cliente),r.cliente?.correo,r.cliente?.dni,r.membresia?.membresia?.nombre,r.estado
    ].some(v=>String(v||'').toLocaleLowerCase('es').includes(q)));
  }

  busquedasTablas: Record<string, string> = {};

  /** Búsqueda local sobre los registros reales ya cargados: no modifica contratos ni pagos. */
  get membresiasFiltradas(): any[] {
    const termino = this.textoBusqueda(this.membresiasBusqueda);
    if (!termino) return this.membresiasCliente;
    return this.membresiasCliente.filter((m: any) => {
      const campos = [
        m?.id_cliente_membresia,
        m?.id_cliente,
        this.nombreCliente(m?.cliente),
        m?.cliente?.dni,
        m?.cliente?.numero_documento,
        m?.cliente?.correo,
        m?.membresia?.nombre,
        m?.estado
      ];
      return this.textoBusqueda(campos.filter((v: unknown) => v != null).join(' ')).includes(termino);
    });
  }


  /** Solo consulta y filtra filas ya cargadas. Nunca modifica datos ni solicita cambios a la API. */
  private buscarEnTabla(registros: any[], clave: string, campos: (item: any) => unknown[]): any[] {
    const buscar = this.textoBusqueda(this.busquedasTablas[clave] || '');
    if (!buscar) return registros;
    return registros.filter((item: any) =>
      this.textoBusqueda(campos(item).filter(c => c != null).join(' ')).includes(buscar)
    );
  }
  private fechasDeBusqueda(fechaValor: unknown): string[] {
    if (!fechaValor) return [];
    const original = String(fechaValor);
    const fechaIso = original.match(/(\d{4})-(\d{2})-(\d{2})/);
    return fechaIso ? [original, fechaIso[3]+'/'+fechaIso[2]+'/'+fechaIso[1]] : [original];
  }

  get pagosBuscados(): any[] {
    return this.buscarEnTabla(this.pagos, 'pagos', p => [
      p?.id_pago, this.clientePago(p), this.planPago(p), p?.monto,
      p?.metodo_pago, p?.numero_operacion, p?.estado_pago, ...this.fechasDeBusqueda(p?.fecha_pago)
    ]);
  }
  get clasesBuscadas(): any[] {
    return this.buscarEnTabla(this.clases, 'clases', c => [
      c?.nombre, c?.descripcion, c?.dia_semana, c?.hora_inicio, c?.hora_fin,
      c?.estado, this.nombreEntrenador(c?.entrenador)
    ]);
  }
  get asistenciasBuscadas(): any[] {
    return this.buscarEnTabla(this.asistencias, 'asistencias', a => [
      this.nombreCliente(a?.cliente), a?.cliente?.dni, a?.estado,
      ...this.fechasDeBusqueda(a?.fecha_hora_entrada),
      ...this.fechasDeBusqueda(a?.fecha_hora_salida)
    ]);
  }
  get proveedoresBuscados(): any[] {
    return this.buscarEnTabla(this.proveedores, 'proveedores', p => [
      p?.ruc, p?.razon_social, p?.contacto, p?.telefono, p?.correo, p?.estado
    ]);
  }
  get comprasBuscadas(): any[] {
    return this.buscarEnTabla(this.compras, 'compras', c => [
      c?.id_compra, c?.proveedor?.razon_social, c?.tipo_comprobante,
      c?.numero_comprobante, c?.estado, ...this.fechasDeBusqueda(c?.fecha_compra)
    ]);
  }
  get ventasBuscadas(): any[] {
    return this.buscarEnTabla(this.ventas, 'historialVentas', v => [
      v?.id_venta || v?.id, this.nombreClienteVenta(v?.cliente), v?.tipo_comprobante,
      v?.numero_comprobante, v?.metodo_pago, v?.estado,
      ...this.fechasDeBusqueda(v?.fecha_venta || v?.fecha)
    ]);
  }
  get kardexBuscado(): any[] {
    return this.buscarEnTabla(this.kardex, 'kardex', k => [
      k?.producto?.nombre_producto, k?.nombre_producto, this.nombreProducto(k?.id_producto),
      k?.tipo, k?.tipo_movimiento, k?.motivo, k?.origen, k?.descripcion,
      ...this.fechasDeBusqueda(k?.fecha || k?.created_at)
    ]);
  }
  get categoriasBuscadas(): any[] {
    return this.buscarEnTabla(this.categorias, 'categorias', c => [
      c?.id_categoria, c?.nombre_categoria, c?.descripcion, c?.estado
    ]);
  }
  get rutinasBuscadas(): any[] {
    return this.buscarEnTabla(this.rutinas, 'rutinas', r => [
      this.nombreCliente(r?.cliente), this.nombreEntrenador(r?.entrenador),
      r?.nombre_rutina, r?.objetivo, r?.estado,
      ...this.fechasDeBusqueda(r?.fecha_inicio)
    ]);
  }
  get usuariosBuscados(): any[] {
    return this.buscarEnTabla(this.usuarios, 'usuarios', u => [
      u?.id_usuario, u?.nombre_usuario, u?.nombres, u?.apellidos, u?.correo,
      u?.rol, u?.estado
    ]);
  }

  membresiasCargando = false;
  membresiasError = '';
  pagos: any[] = [];
  pagosCargando = false;
  pagosError = '';
  diagnosticoMysql: any = null;
  reparandoMysql = false;
  reparacionMysqlError = '';
  reparacionMysqlMensaje = '';
  reparacionMysqlCodigo = '';
  reparacionMysqlEtapa = '';
  reparacionMysqlProblemas: string[] = [];

  entrenadores: any[] = [];
  clases: any[] = [];
  asistencias: any[] = [];
  categorias: any[] = [];
  rutinas: any[] = [];
  reservas: any[] = [];
  reservasBusqueda = '';
  reservasSocioId: number | null = null;
  reservasSocioNombre = '';
  menuReservaActual: any | null = null;
  menuReservaTipo: 'asistencia' | 'mas' | null = null;
  menuReservaDecision: 'Asistio' | 'NoAsistio' | 'Cancelar' | null = null;
  menuReservaEnviando = false;

  alternarMenuReserva(reserva: any, tipo: 'asistencia' | 'mas', evento: MouseEvent): void {
    evento.stopPropagation();
    if (this.menuReservaEnviando) return;
    if (this.menuReservaActual?.id_reserva===reserva.id_reserva && this.menuReservaTipo===tipo) {
      this.cerrarMenuReserva();
      return;
    }
    this.menuReservaActual=reserva;
    this.menuReservaTipo=tipo;
    this.menuReservaDecision=null;
  }

  prepararAccionReserva(decision: 'Asistio' | 'NoAsistio' | 'Cancelar'): void {
    if (this.menuReservaEnviando || !this.menuReservaActual || !this.reservaAdmiteCambioEstado(this.menuReservaActual)) return;
    this.menuReservaDecision=decision;
  }

  ejecutarAccionReserva(reserva: any): void {
    if (!this.menuReservaDecision || this.menuReservaEnviando ||
        Number(this.menuReservaActual?.id_reserva)!==Number(reserva?.id_reserva)) return;
    if (!this.reservaAdmiteCambioEstado(reserva)) {
      this.error='Esta reserva ya está finalizada o cancelada. Actualiza el listado.';
      this.cerrarMenuReserva();
      return;
    }
    if (this.menuReservaDecision==='Cancelar') this.cancelarReservaAdmin(reserva);
    else this.confirmarAsistenciaReserva(reserva,this.menuReservaDecision);
  }

  cerrarMenuReserva(): void {
    if (this.menuReservaEnviando) return;
    this.menuReservaActual=null;
    this.menuReservaTipo=null;
    this.menuReservaDecision=null;
  }

  @HostListener('document:click', ['$event'])
  cerrarMenuReservaFuera(evento: MouseEvent): void {
    const destino=evento.target;
    if (destino instanceof Element
      && destino.closest('.mg-reserva-menu-trigger, .mg-reserva-action-dialog')) return;
    this.cerrarMenuReserva();
  }



  /** Filtra únicamente reservas consultadas; no altera estados, pagos ni operaciones. */
  get reservasFiltradas(): any[] {
    const termino = this.textoBusqueda(this.reservasBusqueda);
    const delSocio=this.reservasSocioId
      ? this.reservas.filter((reserva:any)=>Number(reserva?.id_cliente||reserva?.cliente?.id_cliente)===this.reservasSocioId)
      : this.reservas;
    if (!termino) return delSocio;
    return delSocio.filter((reserva: any) => {
      const fechaIso = String(reserva?.fecha_clase ?? '').split('T')[0];
      const fechaPartes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaIso);
      const fechaMostrada = fechaPartes
        ? fechaPartes[3] + '/' + fechaPartes[2] + '/' + fechaPartes[1] : fechaIso;
      const campos = [
        reserva?.id_reserva,
        reserva?.id_cliente,
        this.nombreCliente(reserva?.cliente),
        reserva?.cliente?.dni,
        reserva?.cliente?.numero_documento,
        reserva?.clase?.nombre,
        this.nombreEntrenador(reserva?.clase?.entrenador),
        fechaIso, fechaMostrada,
        reserva?.estado
      ];
      return this.textoBusqueda(campos.filter((v: unknown) => v != null).join(' ')).includes(termino);
    });
  }

  reservasCargando = false;
  reservasError = '';
  reservaEditandoId = 0;
  reservaGuardando = false;
  reservaError = '';
  reservaForm: any = {id_cliente:0,id_clase:0,fecha_clase:''};
  usuarios: any[] = [];
  opiniones: any[] = [];
  auditorias: any[] = [];
  auditoriaBusqueda = '';
  auditoriaMetodo = '';
  auditoriaEstado = '';
  auditoriaSoloImportantes = true;
  auditoriaCargando = false;
  auditoriaError = '';
  auditoriaPagina = 1;
  auditoriaPorPagina = 12;
  auditoriaDetalle: any = null;
  productos: any[] = [];
  // El inventario es una consulta separada del catálogo (sin datos de demostración).
  stockBusqueda = '';
  stockFiltro: 'todos' | 'bajo' | 'agotado' = 'todos';
  stockConsultando = false;
  stockError = '';
  get stockUnidadesTotales(): number {
    return this.productos.reduce((s:number,p:any)=>s+Math.max(0,Number(p?.stock)||0),0);
  }
  stockEstadoProducto(p:any): 'Agotado' | 'Stock bajo' | 'Disponible' {
    const cantidad=Number(p?.stock)||0;
    const minimo=Number(p?.stock_minimo)||0;
    if(cantidad<=0) return 'Agotado';
    if(minimo>0 && cantidad<=minimo) return 'Stock bajo';
    return 'Disponible';
  }
  get stockProductosAgotados(): number {
    return this.productos.filter((p:any)=>this.stockEstadoProducto(p)==='Agotado').length;
  }
  get stockProductosBajos(): number {
    return this.productos.filter((p:any)=>this.stockEstadoProducto(p)==='Stock bajo').length;
  }
  get stockProductosFiltrados(): any[] {
    const q=this.stockBusqueda.trim().toLocaleLowerCase();
    return this.productos.filter((p:any)=>{
      const texto=String(p?.nombre_producto||'')+' '+String(p?.codigo_producto||'');
      const estado=this.stockEstadoProducto(p);
      return (!q || texto.toLocaleLowerCase().includes(q))
        && (this.stockFiltro==='todos' ||
          (this.stockFiltro==='bajo' && estado==='Stock bajo') ||
          (this.stockFiltro==='agotado' && estado==='Agotado'));
    });
  }
  proveedores: any[] = [];
  compras: any[] = [];
  ventas: any[] = [];
  kardex: any[] = [];
  caja: any = null;
  cajaCargando = false;
  cajaError = '';
  historialCaja: any[] = [];
  progresoClienteId = 0;
  progresoDatos: any = null;
  progresoCargando = false;
  progresoError = '';
  medidaForm:any = {peso:null,grasa:null,cintura:null,brazo:null,fecha:this.fechaLocalHoy()};
  renovacionesDias = 7;
  renovacionesLista:any[] = [];
  documentoClienteId = 0;
  documentoPagoId = 0;
  carnetDatos:any = null;
  comprobanteDatos:any = null;
  backupRestaurarArchivo:File|null = null;
  verificacionEfsrt:any = null;
  semanaEfsrtSeleccionada = 11;
  get semanaEfsrtActual(): any {
    return this.verificacionEfsrt?.semanas?.find(
      (semana:any)=>Number(semana.semana)===Number(this.semanaEfsrtSeleccionada)
    ) || this.verificacionEfsrt?.semanas?.[0] || null;
  }
  verificacionEfsrtCargando = false;
  verificacionEfsrtError = '';

  dias = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  titulos: Record<string,[string,string]> = {
    'verificacion-efsrt':['Comprobación EFSRT','Estructura y coherencia de datos reales'],
    dashboard:['Panel Administrador','Datos reales del gimnasio'],
    aplicaciones:['Aplicaciones','Accesos y módulos del gimnasio'],
    'calendario-admin':['Calendario operativo','Eventos y reservas reales'],
    'tareas-admin':['Tablero de tareas','Tareas y pendientes del equipo'],
    'tablas-admin':['Tablas avanzadas','Búsqueda, filtros y exportación de datos'],
    'componentes-ui':['Componentes UI','Ejemplos interactivos de formularios y controles'],
    clientes:['Socios','Registro y administración de socios'],
    membresias:['Membresías','Asignación, renovación y vigencia de socios'], pagos:['Pagos','Pagos de membresías y compras de socios'],
    planes:['Planes y Precios','Precios, duración y beneficios de membresía'],
    gastos:['Gastos','Registro de egresos de la caja activa'],
    inventario:['Stock','Existencias disponibles, mínimos y ajustes registrados'],
    kardex:['Movimientos de inventario','Entradas, salidas y ajustes realizados al stock'],
    'historial-ventas':['Historial de Ventas','Consulta de todas las ventas registradas'],
    'reporte-asistencias':['Reporte de Asistencias','Resumen y detalle de asistencias registradas'],
    entrenador:['Entrenadores','Administración del entrenador principal'], clases:['Clases','Programación, horarios y cupos'],
    asistencias:['Asistencias','Control de entradas y salidas'], rutinas:['Rutinas de Entrenamiento','Asignación, ejercicios y seguimiento de rutinas de los socios'], seguimiento:['Seguimiento de Socios','Membresía, asistencia y rutinas por socio'], 'progreso-fisico':['Progreso Físico','Medidas y evolución del socio'], renovaciones:['Renovaciones y Avisos','Vencimientos y comunicación con socios'], 'documentos-socio':['Documentos del Socio','Carnet y comprobantes'], 'mantenimiento-sistema':['Mantenimiento del Sistema','Backups y tareas técnicas'],
    reservas:['Reservas','Reservas creadas desde el portal y control de asistencia'], categorias:['Categorías','Clasificación de productos'],
    productos:['Productos','Catálogo: nombre, categoría, fotografía y precios'], proveedores:['Proveedores','Proveedores de productos'],
    compras:['Compras','Ingreso de productos e inventario'], ventas:['Ventas','Ventas de productos y stock'],
    caja:['Caja','Apertura, movimientos y cierre'],
    reportes:['Reportes','Indicadores de rendimiento del gimnasio'], 'reportes-admin':['Reportes Administrativos','Indicadores generales de operación, ventas, socios y asistencia'], usuarios:['Usuarios','Cuentas internas y permisos'],
    comunicacion:['Notificaciones','Avisos que reciben los clientes en su portal'], soporte:['Consultas','Mensajes y solicitudes de los socios'],
    opiniones:['Comentarios','Opiniones y calificaciones de los socios'],
    auditoria:['Historial de actividad','Consulta quién realizó cada operación y cuándo ocurrió'],
    configuracion:['Ajustes','Configuración y mantenimiento del gimnasio'],
    nutricion:['Nutrición','Planes de alimentación y seguimiento nutricional de los socios'],
    equipos:['Equipos','Máquinas, mantenimiento y estado operativo'],
    eventos:['Eventos del Gimnasio','Actividades, campañas y eventos internos'],
    galeria:['Galería','Contenido visual y fotografías del gimnasio'],
    noticias:['Noticias y Novedades','Anuncios, promociones y novedades del gimnasio'],
    salarios:['Salarios','Remuneraciones y pagos del personal'],
    ingresos:['Ingresos','Ingresos adicionales y conceptos financieros'],
    facturas:['Facturas','Comprobantes, montos y estados de pago']
  };

  sidebarCerrado = false;
  private vistaMovilAdmin = false;
  actualizandoDatos = false;
  ultimaActualizacion = '';
  ultimaActualizacionTs = 0;
  dashboardCargando = false;
  dashboardError = '';
  estadoOperativoDashboard: any = null;
  erroresSincronizacion: string[] = [];
  autoRefreshActivo = true;
  notificacionesPagosRealizados:Array<{id:string;cliente:string;concepto:string;monto:number;fecha:string;destino:string}>=[];
  pagosNotificadosVistos=new Set<string>();
  private pagosAvisosCargando=false;
  private readonly pagosAvisosClave='mallqui_admin_pagos_confirmados_v1';
  busquedaAdmin = '';
  nutricionPreview: any[] = [];
  suiteModules = ['nutricion','equipos','eventos','galeria','noticias','salarios','ingresos','facturas'];
  modulosConVistaPropia = [
    'dashboard','aplicaciones','calendario-admin','tareas-admin','tablas-admin','componentes-ui','clientes','membresias','pagos','entrenador','clases','asistencias','seguimiento','progreso-fisico','renovaciones','documentos-socio','mantenimiento-sistema',
    'rutinas','reservas','caja','ventas','historial-ventas','gastos','inventario','productos','kardex',
    'proveedores','compras','categorias','reportes-admin','reporte-asistencias','usuarios',
    'auditoria','configuracion','opiniones'
  ];
  /** Seis operaciones cotidianas y dos herramientas de administración a la vista.
   * El resto permanece en un selector único, sin duplicar accesos. */
  readonly accesosPrincipalesAdmin: Array<{id:string;nombre:string;icono:string;ayuda:string}> = [
    {id:'clientes',nombre:'Socios',icono:'♙',ayuda:'Registrar y administrar socios'},
    {id:'reservas',nombre:'Reservas',icono:'◫',ayuda:'Programar y controlar sesiones'},
    {id:'productos',nombre:'Productos',icono:'▦',ayuda:'Fotos, precios y existencias'},
    {id:'ventas',nombre:'Ventas',icono:'▤',ayuda:'Registrar ventas y descontar stock'},
    {id:'pagos',nombre:'Pagos',icono:'S/',ayuda:'Membresías y cobros'}
  ];
  readonly accesosAdministracionAdmin: Array<{id:string;nombre:string;icono:string;ayuda:string}> = [
    {id:'reportes-admin',nombre:'Reportes',icono:'▥',ayuda:'Indicadores y análisis'},
    {id:'configuracion',nombre:'Configuración',icono:'⚙',ayuda:'Usuarios, respaldo y diagnóstico'}
  ];
  // Reportes y Configuración están agrupados en Administración.
  readonly accesosDirectosAdmin=[...this.accesosPrincipalesAdmin];
  /** Navegación por tareas: un área abre su pantalla real sin menús secundarios. */
  /** Íconos lineales uniformes para el menú administrativo (sin caracteres de fuente inconsistentes). */
  /** Menú visible idéntico a GymDash; todos los destinos usan datos y acciones existentes. */
  readonly gdMenuPrincipal = [
    {nombre:'Dashboard',destino:'dashboard',ayuda:'Resumen y actividad real',icono:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'},
    {nombre:'Usuarios',destino:'clientes',ayuda:'Socios, ficha, filtros y registro',icono:'M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8M17 11a3 3 0 1 0 0-6M19 15a4 4 0 0 1 3 4v1'},
    {nombre:'Productos',destino:'productos',ayuda:'Catálogo, fotografías, precios y stock',icono:'M3 5h18v14H3zM3 10h18M9 10v9M14 10v9'},
    {nombre:'Membresías',destino:'membresias',ayuda:'Estado de membresías de los socios',icono:'M3 7h18v13H3zM3 10h18M7 15h4'},
    {nombre:'Rutinas',destino:'rutinas-gymdash',ayuda:'Rutinas publicadas y asignadas por entrenadores',icono:'M6.5 6.5 4 9l2.5 2.5m11-5L20 9l-2.5 2.5M4 9l6 6m4-6 6 6M9 18l9-9M6 15l3 3M15 6l3 3'},
    {nombre:'Estadísticas',destino:'reportes-admin',ayuda:'Gráficos y reportes con cifras reales',icono:'M4 20V9m5 11V4m5 16v-8m5 8V7M2 21h20'},
    {nombre:'Notificaciones',destino:'comunicacion',ayuda:'Avisos y mensajes del gimnasio',icono:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4'},
    {nombre:'Configuración',destino:'configuracion',ayuda:'Ajustes del gimnasio y cuenta',icono:'M10 2h4l.6 2.3 1.9.8 2.1-1.2 2.8 2.8-1.2 2.1.8 1.9L22 10v4l-2.3.6-.8 1.9 1.2 2.1-2.8 2.8-2.1-1.2-1.9.8L14 22h-4l-.6-2.3-1.9-.8-2.1 1.2-2.8-2.8 1.2-2.1-.8-1.9L2 14v-4l2.3-.6.8-1.9-1.2-2.1 2.8-2.8 2.1 1.2 1.9-.8z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6'}
  ];

  readonly iconoSeccionAdmin: Record<string,string> = {
    socios:'M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8M17 11a3 3 0 1 0 0-6M19 15a4 4 0 0 1 3 4v1',
    entrenamiento:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 15h3M14 15h3M8 18h3',
    inventario:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
    ventas:'M3 5h2l2 11h12l2-8H6M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2M18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2',
    atencion:'M3 5h18v14H3zM3 7l9 7 9-7',
    administracion:'M4 5h16v14H4zM4 10h16M8 15h8M8 18h5'
  };
  readonly areasPanelAdmin: Array<{
    id:string; nombre:string; icono:string; principal:string; ayuda:string;
    opciones:Array<{id:string;nombre:string}>
  }> = [
    {id:'socios',nombre:'Socios',icono:'♙',principal:'clientes',
      ayuda:'Registra socios, asigna membresías y revisa vencimientos.',
      opciones:[
        {id:'clientes',nombre:'Socios'},
        {id:'membresias',nombre:'Membresías'},
        {id:'pagos',nombre:'Pagos'},
        {id:'renovaciones',nombre:'Por vencer'}
      ]},
    {id:'entrenamiento',nombre:'Clases y reservas',icono:'◫',principal:'reservas',
      ayuda:'Organiza horarios y reservas. El entrenador dirige las rutinas y controla sus clases.',
      opciones:[
        {id:'reservas',nombre:'Reservas'},
        {id:'clases',nombre:'Clases'},
      ]},
    {id:'inventario',nombre:'Productos',icono:'▦',principal:'productos',
      ayuda:'Registra productos, consulta el stock y administra compras.',
      opciones:[
        {id:'productos',nombre:'Productos'},
        {id:'inventario',nombre:'Stock'},
        {id:'compras',nombre:'Compras'},
        {id:'proveedores',nombre:'Proveedores'}
      ]},
    {id:'ventas',nombre:'Ventas y caja',icono:'▤',principal:'ventas',
      ayuda:'Registra ventas, consulta movimientos y controla la caja.',
      opciones:[
        {id:'ventas',nombre:'Vender'},
        {id:'historial-ventas',nombre:'Historial'},
        {id:'caja',nombre:'Caja'},
        {id:'gastos',nombre:'Gastos'}
      ]},
    {id:'atencion',nombre:'Atención al socio',icono:'✉',principal:'soporte',
      ayuda:'Responde consultas, envía avisos y revisa opiniones.',
      opciones:[
        {id:'soporte',nombre:'Consultas'},
        {id:'comunicacion',nombre:'Avisos'},
        {id:'opiniones',nombre:'Comentarios'}
      ]},
    {id:'administracion',nombre:'Administración',icono:'⚙',principal:'reportes-admin',
      ayuda:'Consulta los reportes y gestiona usuarios y configuración.',
      opciones:[
        {id:'reportes-admin',nombre:'Reportes'},
        {id:'usuarios',nombre:'Usuarios'},
        {id:'configuracion',nombre:'Ajustes'},
        {id:'auditoria',nombre:'Historial del sistema'}
      ]}
  ];

  /** Orientación breve y específica para cada tarea, sin agregar menús ni modificar registros. */
  /** Guía de tres pasos, siempre visible y específica según la función. */
  readonly pasosAdminFaciles: Record<string, string[]> = {
    auditoria:['Consulta las operaciones registradas por el sistema.','Filtra por fecha, usuario o acción para encontrar un evento.','Pulsa Ver detalles para revisar qué ocurrió, sin modificar los datos.'],
    kardex:['Busca el producto o el movimiento que necesitas.','Revisa entradas, salidas y cantidades registradas.','Consulta el detalle para comprender por qué cambió el inventario.'],
    opiniones:['Abre el comentario que necesitas atender.','Lee la opinión y comprueba su estado.','Registra su revisión con la opción disponible.'],
    clientes:['Busca al socio por nombre o DNI.','Si no existe, pulsa Agregar socio y escribe sus datos.','Guarda y verifica el registro antes de asignar la membresía.'],
    membresias:['Selecciona al socio.','Elige una membresía vigente del gimnasio.','Revisa los datos y confirma la membresía y el pago.'],
    planes:['Consulta los planes publicados.','Elige la tarifa que deseas administrar.','Guarda los cambios y revisa los resultados.'],
    pagos:['Busca el pago y revisa su estado.','Verifica el socio y el importe.','Confirma el pago pendiente desde la acción disponible, si corresponde.'],
    renovaciones:['Consulta las membresías por vencer.','Identifica al socio que necesita renovar.','Abre Membresías y gestiona la renovación.'],
    reservas:['Selecciona un socio activo.','Elige una clase y una fecha válida.','Registra y comprueba la reserva en la lista.'],
    clases:['Selecciona o crea la clase.','Define su entrenador, día, horario y cupos.','Guarda y verifica la disponibilidad.'],
    asistencias:['Busca el socio o su código.','Registra la entrada o salida correspondiente.','Comprueba el movimiento en el historial.'],
    rutinas:['Busca la rutina del socio que necesitas revisar.','Comprueba qué ejercicios están publicados.','El entrenador prepara y publica las rutinas desde su propia pantalla.'],
    productos:['Busca el producto antes de registrar otro.','Completa nombre, categoría, fotografía y precio.','Guarda y comprueba el catálogo; ajusta cantidades desde Stock.'],
    inventario:['Busca el producto y comprueba su cantidad disponible.','Si ingresan artículos por compra, utiliza Compras.','Si hay una corrección, abre Registrar ajuste de stock e indica el motivo.'],
    proveedores:['Busca al proveedor.','Registra o modifica sus datos de contacto.','Guarda y comprueba el resultado.'],
    compras:['Selecciona proveedor y productos.','Agrega cada cantidad a la compra.','Revisa el total y registra la compra.'],
    ventas:['Selecciona el socio y los productos.','Agrega los artículos al carrito y comprueba las cantidades.','Confirma la venta y revisa su registro.'],
    caja:['Comprueba si la caja está abierta.','Registra los movimientos de tu turno.','Verifica los importes antes de cerrar Caja.'],
    gastos:['Indica el motivo.','Escribe el monto y revisa los datos.','Registra el gasto y comprueba el movimiento.'],
    'reportes-admin':['Selecciona el reporte que necesitas.','Revisa el período y los resultados.','Exporta únicamente si necesitas el archivo.'],
    usuarios:['Busca el usuario existente.','Crea o edita su cuenta y rol.','Guarda y verifica los permisos.'],
    configuracion:['Encuentra el ajuste que vas a cambiar.','Modifica solo los campos necesarios.','Guarda y verifica que el cambio se mantenga.'],
    soporte:['Abre la consulta recibida.','Lee el mensaje del socio.','Responde o registra la atención según el módulo.'],
    comunicacion:['Selecciona destinatarios.','Revisa el mensaje antes de enviarlo.','Comprueba el resultado del envío.'],
    'historial-ventas':['Busca la venta por fecha o cliente.','Revisa productos e importe.','Consulta el comprobante o los detalles.']
  };

  get pasosFacilesActuales(): string[] {
    return this.pasosAdminFaciles[this.seccion] || [
      this.guiaTareaAdmin,
      'Consulta o selecciona el registro que necesitas.',
      'Verifica el resultado antes de salir.'
    ];
  }

  pasoMembresia = 1;
  membresiaGuardando = false;
  membresiaVigente: any = null;
  membresiaEstadoCargando = false;
  membresiaEstadoError = '';

  /** Consulta el contrato vigente antes de registrar el pago. */
  consultarEstadoMembresiaSocio(): void {
    const id = Number(this.membresiaForm.id_cliente || 0);
    this.membresiaVigente = null;
    this.membresiaEstadoError = '';
    this.pasoMembresia = 1;
    this.membresiaForm.id_membresia = 0;
    if (!id) { this.membresiaEstadoCargando = false; return; }
    this.membresiaEstadoCargando = true;
    this.api.estadoMembresiaCliente(id).subscribe({
      next:(estado:any)=>{
        if(Number(this.membresiaForm.id_cliente) !== id) return;
        this.membresiaEstadoCargando = false;
        const vigente=estado?.tiene_membresia_vigente ? estado.membresia_actual : null;
        if(estado?.tiene_membresia_vigente && !Number(vigente?.id_cliente_membresia||0)){
          this.membresiaEstadoError='No fue posible identificar el contrato vigente. Reintenta antes de cobrar.';
          return;
        }
        if(vigente){
          this.membresiaVigente=vigente;
          this.membresiaForm.id_membresia=Number(vigente.id_membresia || vigente.membresia?.id_membresia || 0);
        }
      },
      error:()=>{
        if(Number(this.membresiaForm.id_cliente) !== id) return;
        this.membresiaEstadoCargando=false;
        this.membresiaEstadoError='No se pudo comprobar la membresía del socio. Reintenta; no se ha registrado ningún cobro.';
      }
    });
  }

  get nombreSocioEnMembresia(): string {
    const socio=this.clientes.find((c:any)=>Number(c.id_cliente)===Number(this.membresiaForm.id_cliente));
    return socio ? this.nombreCliente(socio) : 'Sin socio seleccionado';
  }

  get planEnMembresia(): any | null {
    if(this.membresiaVigente) return this.membresiaVigente.membresia || null;
    return this.planesOfertaPrincipal.find((m:any)=>
      Number(m.id_membresia)===Number(this.membresiaForm.id_membresia)) || null;
  }

  readonly guiasTareasAdmin: Record<string, string> = {
    clientes: 'Busca al socio por nombre o DNI. Si no existe, pulsa «Agregar Socio» y completa sus datos.',
    membresias: 'Selecciona al socio. Si tiene un plan activo, pulsa «Confirmar renovación y pago»; de lo contrario, elige un plan y pulsa «Confirmar membresía y pago». Comprueba el importe antes.',
    planes: 'Consulta los planes disponibles y administra sus precios y duración. Después podrás asignarlos en Membresías.',
    pagos: 'Consulta el historial de pagos. Para asignar o renovar la membresía de un socio, entra a Membresías.',
    renovaciones: 'Consulta los socios con membresías próximas a vencer y utiliza su ficha para gestionar la renovación.',
    reservas: 'Para registrar una reserva, selecciona primero el socio, después la clase y finalmente una fecha válida.',
    clases: 'Programa las clases con sus horarios y entrenador; después estarán disponibles para las reservas.',
    asistencias: 'Consulta el registro de entrada y salida de los socios y revisa las asistencias del gimnasio.',
    rutinas: 'Revisa rutinas y asignaciones; el entrenador prepara los ejercicios y publica los cambios desde su propia pantalla.',
    productos: 'Registra productos, categorías, precios y fotografías. Para existencias, entra a Stock.',
    inventario: 'Consulta existencias. Compras agrega unidades; Movimientos registra ajustes justificados.',
    compras: 'Registra compras a proveedores para llevar el control de las entradas de productos.',
    proveedores: 'Registra y consulta los proveedores del gimnasio.',
    ventas: 'Selecciona los productos y completa la venta; consulta las operaciones anteriores en Historial.',
    'historial-ventas': 'Busca las ventas por cliente, fecha o comprobante sin alterar su registro.',
    caja: 'Consulta el estado de caja y sus movimientos antes de iniciar o cerrar una jornada.',
    gastos: 'Registra los gastos del gimnasio y revisa los movimientos asociados a caja.',
    soporte: 'Consulta las solicitudes enviadas por los socios y responde desde este módulo.',
    comunicacion: 'Redacta y consulta los avisos dirigidos a los socios.',
    opiniones: 'Revisa los comentarios y opiniones recibidos por el gimnasio.',
    'reportes-admin': 'Consulta los resultados y reportes basados en los registros del gimnasio.',
    usuarios: 'Administra los usuarios y los permisos de acceso a las funciones del sistema.',
    configuracion: 'Consulta los ajustes generales del gimnasio antes de modificar cualquier configuración.',
    auditoria: 'Revisa el historial del sistema: escribe una persona o acción, pulsa «Buscar» y utiliza «Ver detalles».',
  };


  /** Las ayudas describen los botones que realmente aparecen; no realizan operaciones. */
  readonly explicacionBotonesAdmin: Record<string, Array<{nombre:string;descripcion:string}>> = {
    clientes: [
      {nombre:'Agregar Socio', descripcion:'Abre el formulario para registrar a una persona.'},
      {nombre:'Ver ficha', descripcion:'Abre la información y el historial del socio.'},
      {nombre:'Editar', descripcion:'Permite modificar los datos del socio seleccionado.'},
      {nombre:'Desactivar', descripcion:'Cambia el estado del socio. No es lo mismo que eliminar su historial.'}
    ],
    membresias: [
      {nombre:'Confirmar membresía y pago', descripcion:'Completa los tres pasos y registra la membresía después de revisar el importe.'},
      {nombre:'Administrar tarifas', descripcion:'Abre Planes para consultar o cambiar precios y duraciones.'},
      {nombre:'Limpiar', descripcion:'Quita el texto de búsqueda, sin borrar ninguna membresía.'}
    ],
    planes: [
      {nombre:'Guardar tarifa', descripcion:'Registra un plan nuevo con precio, duración y estado.'},
      {nombre:'Editar / Guardar cambios', descripcion:'Abre una tarifa existente para cambiar sus datos y guardarlos.'},
      {nombre:'Desactivar', descripcion:'Deja de ofrecer esa tarifa sin borrarla de la lista.'}
    ],
    pagos: [
      {nombre:'Confirmar abono', descripcion:'Marca como completado un pago pendiente tras su comprobación.'},
      {nombre:'Rechazar', descripcion:'Rechaza el pago pendiente seleccionado; no es una búsqueda.'},
      {nombre:'Ver comprobante', descripcion:'Consulta el documento correspondiente a un pago completado.'}
    ],
    renovaciones: [
      {nombre:'Renovar membresía', descripcion:'Abre el flujo de renovación para ese socio.'},
      {nombre:'Enviar aviso', descripcion:'Intenta enviar un aviso al socio con el canal configurado.'}
    ],
    reservas: [
      {nombre:'Registrar reserva', descripcion:'Guarda la clase y la fecha elegidas para el socio.'},
      {nombre:'Gestionar / Acciones', descripcion:'Abre las opciones de la reserva seleccionada.'},
      {nombre:'Marcar asistencia / inasistencia', descripcion:'Actualiza el estado de la reserva según si el socio asistió.'},
      {nombre:'Cancelar reserva', descripcion:'Cancela la reserva sin eliminar su historial.'}
    ],
    clases: [
      {nombre:'Guardar clase', descripcion:'Registra el horario, entrenador y cupo de la clase.'},
      {nombre:'Editar', descripcion:'Carga la clase seleccionada para modificarla.'},
      {nombre:'Desactivar', descripcion:'Deja la clase inactiva sin borrar sus datos.'}
    ],
    rutinas: [
      {nombre:'Sugerir ejercicios', descripcion:'Prepara propuestas según el perfil indicado; revisa los ejercicios antes de guardar.'},
      {nombre:'Agregar ejercicio', descripcion:'Añade otra fila de ejercicio al formulario, aún sin guardar la rutina.'},
      {nombre:'Asignar rutina al socio', descripcion:'Guarda la rutina y los ejercicios del socio.'},
      {nombre:'Editar / Desactivar', descripcion:'Permite modificar una rutina existente o dejarla inactiva.'}
    ],
    asistencias: [
      {nombre:'Registrar entrada', descripcion:'Anota el ingreso del socio seleccionado.'},
      {nombre:'Registrar salida', descripcion:'Anota la salida del socio seleccionado.'},
      {nombre:'Escanear / registrar acceso', descripcion:'Usa el código introducido para registrar el acceso.'}
    ],
    productos: [
      {nombre:'Agregar / Guardar producto', descripcion:'Registra datos y fotografía de un producto.'},
      {nombre:'Editar producto', descripcion:'Actualiza nombre, categoría, precio o fotografía; las cantidades se gestionan en Stock.'},
      {nombre:'Buscar', descripcion:'Filtra los productos mostrados sin cambiar su información.'}
    ],
    inventario: [
      {nombre:'Actualizar existencias', descripcion:'Consulta las cantidades reales guardadas en MySQL, sin modificarlas.'},
      {nombre:'Registrar ajuste de stock', descripcion:'Abre Movimientos para registrar una entrada o salida con motivo. No edita el catálogo.'},
      {nombre:'Ver historial de movimientos', descripcion:'Permite revisar las entradas, salidas y ajustes registrados.'}
    ],
    compras: [
      {nombre:'Agregar producto', descripcion:'Añade un artículo a la compra antes de registrarla.'},
      {nombre:'Quitar', descripcion:'Retira un artículo de la compra en preparación, no del catálogo.'},
      {nombre:'Registrar compra', descripcion:'Guarda la compra y sus productos en el sistema.'}
    ],
    proveedores: [
      {nombre:'Guardar proveedor', descripcion:'Registra los datos del proveedor.'},
      {nombre:'Editar / Guardar cambios', descripcion:'Actualiza la información del proveedor seleccionado.'},
      {nombre:'Limpiar', descripcion:'Solo borra el texto usado para buscar proveedores.'}
    ],
    ventas: [
      {nombre:'Agregar al carrito', descripcion:'Añade el producto y cantidad elegidos a la venta en preparación.'},
      {nombre:'Quitar', descripcion:'Retira un producto del carrito; no lo elimina del inventario.'},
      {nombre:'Cobrar / Registrar venta', descripcion:'Confirma la venta con la caja abierta y los datos requeridos.'}
    ],
    'historial-ventas': [
      {nombre:'Limpiar / Ver todos', descripcion:'Quita filtros de la tabla de ventas; no borra operaciones.'}
    ],
    caja: [
      {nombre:'Abrir caja', descripcion:'Inicia la jornada de caja con el monto que indiques.'},
      {nombre:'Cerrar caja', descripcion:'Registra el cierre de la caja abierta.'}
    ],
    gastos: [
      {nombre:'Registrar gasto', descripcion:'Guarda un gasto con descripción y monto.'},
      {nombre:'Ver caja y movimientos', descripcion:'Abre la información de caja sin crear un gasto.'}
    ],
    categorias: [
      {nombre:'Guardar categoría', descripcion:'Crea una categoría para organizar los productos.'},
      {nombre:'Editar / Desactivar', descripcion:'Permite modificar una categoría o dejarla inactiva.'}
    ],
    usuarios: [
      {nombre:'Crear usuario', descripcion:'Registra una cuenta y su rol de acceso.'},
      {nombre:'Editar / Guardar cambios', descripcion:'Modifica la cuenta seleccionada.'}
    ],
    soporte: [
      {nombre:'Responder', descripcion:'Permite atender una consulta enviada por un socio.'}
    ],
    comunicacion: [
      {nombre:'Enviar aviso', descripcion:'Prepara y envía información a los destinatarios seleccionados.'}
    ],
    opiniones: [
      {nombre:'Marcar revisada', descripcion:'Cambia la opinión a estado revisado.'},
      {nombre:'Volver a pendiente', descripcion:'Devuelve la opinión al estado pendiente.'}
    ],
    'reportes-admin': [
      {nombre:'Exportar CSV', descripcion:'Descarga los indicadores del reporte en un archivo para Excel.'}
    ],
    auditoria: [
      {nombre:'Buscar', descripcion:'Busca movimientos y acciones realizadas en el historial.'},
      {nombre:'Quitar filtros', descripcion:'Vuelve a mostrar todos los movimientos, sin borrar ningún dato.'},
      {nombre:'Ver detalles', descripcion:'Abre la información de una acción registrada, sin modificarla.'}
    ],
    configuracion: [
      {nombre:'Guardar configuración', descripcion:'Guarda los ajustes generales modificados.'},
      {nombre:'Crear respaldo', descripcion:'Solicita una copia de respaldo de los datos.'},
      {nombre:'Comprobar tablas', descripcion:'Consulta el estado de la estructura de la base de datos.'}
    ]
  };

  get ayudasBotonesActuales(): Array<{nombre:string;descripcion:string}> {
    return this.explicacionBotonesAdmin[this.seccion] || [];
  }

  get guiaTareaAdmin(): string {
    return this.guiasTareasAdmin[this.seccion] ||
      this.areaActualAdmin?.ayuda ||
      'Consulta la información de este módulo y utiliza sus opciones para realizar la tarea.';
  }

  get areaActualAdmin(): (typeof this.areasPanelAdmin)[number] | undefined {
    if(this.seccion==='dashboard')return undefined;
    const directa=this.areasPanelAdmin.find(area=>area.opciones.some(opcion=>opcion.id===this.seccion));
    if(directa)return directa;
    const grupo=this.menuPrincipal.find(area=>area.items.some(item=>item.id===this.seccion))?.id;
    const equivalencias:Record<string,string>={
      members:'socios', training:'entrenamiento', operations:'inventario',
      finance:'ventas', communication:'atencion', menu:'administracion', tools:'administracion'
    };
    return this.areasPanelAdmin.find(area=>area.id===equivalencias[grupo||'']);
  }

  abrirAreaPrincipalAdmin(id:string):void {
    const area=this.areasPanelAdmin.find(item=>item.id===id);
    if(!area)return;
    this.cambiarSegcion(area.principal);
  }

  gestionProveedoresComprasVisible = false;
  mostrarGestionAvanzada = false;
  grupoComplementarioSeleccionado = '';

  /** Menu único: cada módulo aparece en su área de trabajo, sin enlaces genéricos. */
  readonly menuPrincipal: Array<{
    id:string; titulo:string; icono:string;
    items:Array<{id:string;nombre:string;accion?:'nuevoSocio'}>
  }> = [
    {id:'members',titulo:'Socios y membresías',icono:'♙',items:[
      {id:'clientes',nombre:'Socios'},
      {id:'membresias',nombre:'Membresías'},
      {id:'pagos',nombre:'Pagos'},
      {id:'renovaciones',nombre:'Por vencer'},
      {id:'documentos-socio',nombre:'Carnets y constancias'},
      {id:'progreso-fisico',nombre:'Progreso físico'}
    ]},
    {id:'training',titulo:'Clases y entrenamiento',icono:'✦',items:[
      {id:'reservas',nombre:'Reservas'},
      {id:'clases',nombre:'Clases y horarios'},
      {id:'seguimiento',nombre:'Seguimiento'},
      {id:'entrenador',nombre:'Entrenador'},
      {id:'nutricion',nombre:'Nutrición'}
    ]},
    {id:'operations',titulo:'Productos e inventario',icono:'▦',items:[
      {id:'productos',nombre:'Productos y fotos'},
      {id:'categorias',nombre:'Categorías'},
      {id:'proveedores',nombre:'Proveedores'},
      {id:'compras',nombre:'Compras'},
      {id:'inventario',nombre:'Control de inventario'},
      {id:'kardex',nombre:'Movimientos de stock'},
      {id:'equipos',nombre:'Equipos'}
    ]},
    {id:'finance',titulo:'Ventas y caja',icono:'S/',items:[
      {id:'ventas',nombre:'Registrar venta'},
      {id:'historial-ventas',nombre:'Historial de ventas'},
      {id:'caja',nombre:'Apertura y cierre de caja'},
      {id:'gastos',nombre:'Gastos'},
      {id:'ingresos',nombre:'Otros ingresos'},
      {id:'facturas',nombre:'Comprobantes internos'},
      {id:'salarios',nombre:'Salarios'}
    ]},
    {id:'communication',titulo:'Atención al socio',icono:'✉',items:[
      {id:'soporte',nombre:'Consultas y soporte'},
      {id:'comunicacion',nombre:'Notificaciones'},
      {id:'opiniones',nombre:'Comentarios'},
      {id:'eventos',nombre:'Eventos'},
      {id:'galeria',nombre:'Galería'},
      {id:'noticias',nombre:'Novedades'}
    ]},
    {id:'menu',titulo:'Administración',icono:'⚙',items:[
      {id:'reportes-admin',nombre:'Reportes generales'},
      {id:'reporte-asistencias',nombre:'Reporte de asistencia'},
      {id:'usuarios',nombre:'Usuarios y permisos'},
      {id:'auditoria',nombre:'Historial del sistema'},
      {id:'configuracion',nombre:'Ajustes'},
      {id:'mantenimiento-sistema',nombre:'Respaldo y mantenimiento'},
      {id:'verificacion-efsrt',nombre:'Verificación del sistema'}
    ]},
    {id:'tools',titulo:'Organización interna',icono:'▤',items:[
      {id:'calendario-admin',nombre:'Calendario'},
      {id:'tareas-admin',nombre:'Tareas'},
      {id:'tablas-admin',nombre:'Tablas avanzadas'},
      {id:'aplicaciones',nombre:'Aplicaciones'},
      {id:'componentes-ui',nombre:'Componentes UI'}
    ]}
  ];


  /** Funciones frecuentes visibles al entrar a cada área; el resto sigue disponible sin duplicarse. */
  readonly opcionesFrecuentesMenu: Record<string,string[]> = {
    members:['membresias','renovaciones'],
    training:['clases','entrenador'],
    operations:['inventario','compras'],
    finance:['caja','gastos'],
    communication:['soporte','comunicacion'],
    menu:['usuarios','auditoria'],
    tools:['calendario-admin','tareas-admin']
  };
  masOpcionesMenu: Record<string,boolean> = {
    members:false,training:false,operations:false,finance:false,
    communication:false,menu:false,tools:false
  };

  /** Las funciones secundarias se mantienen disponibles en un solo selector, no en decenas de botones. */
  opcionesSelectorGrupo(grupo:{id:string;items:Array<{id:string;nombre:string;accion?:'nuevoSocio'}>}):
      Array<{id:string;nombre:string;accion?:'nuevoSocio'}> {
    return grupo.items.filter(item=>!this.accesosDirectosAdmin.some(directo=>directo.id===item.id));
  }

  get moduloComplementarioActivo():boolean {
    return this.seccion!=='dashboard'
      && !this.accesosDirectosAdmin.some(item=>item.id===this.seccion);
  }

  get moduloSecundarioSeleccionado():string {
    const esDirecto=this.accesosDirectosAdmin.some(item=>item.id===this.seccion);
    if(esDirecto) return '';
    return this.menuPrincipal.some(grupo=>grupo.items.some(item=>item.id===this.seccion))
      ? this.seccion : '';
  }

  /** Nunca desplegar los 40 módulos a la vez: mostrar solo los del área elegida. */
  abrirAreaAdmin(destino:string):void {
    const existe=this.menuPrincipal.some(grupo=>grupo.items.some(item=>item.id===destino));
    if(!existe)return;
    this.grupoComplementarioSeleccionado='';
    this.cambiarSegcion(destino);
  }

  opcionesSelectorArea():Array<{id:string;nombre:string;accion?:'nuevoSocio'}> {
    const grupo=this.menuPrincipal.find(item=>item.id===this.grupoComplementarioSeleccionado);
    return grupo ? this.opcionesSelectorGrupo(grupo) : [];
  }

  get moduloSeleccionadoEnArea():string {
    const actual=this.moduloSecundarioSeleccionado;
    return this.opcionesSelectorArea().some(item=>item.id===actual) ? actual : '';
  }

  seleccionarModuloSecundario(event:Event):void {
    this.seleccionarModuloSecundarioId((event.target as HTMLSelectElement | null)?.value ?? '');
  }

  seleccionarModuloSecundarioId(destino:string):void {
    const encontrado=this.menuPrincipal.some(grupo=>this.opcionesSelectorGrupo(grupo).some(item=>item.id===destino));
    if(!encontrado) return;
    this.cambiarSegcion(destino);
    // Mantener visible el grupo de navegación después de elegir un módulo.
    const grupo=this.menuPrincipal.find(g=>g.items.some(item=>item.id===destino));
    if(grupo)this.grupoComplementarioSeleccionado=grupo.id;
    this.mostrarGestionAvanzada=false;
  }

  opcionesVisiblesGrupo(grupo:{id:string;items:Array<{id:string;nombre:string;accion?:'nuevoSocio'}>}):
      Array<{id:string;nombre:string;accion?:'nuevoSocio'}> {
    const frecuentes=this.opcionesFrecuentesMenu[grupo.id] ?? [];
    const restantes=grupo.items.filter(item=>!this.accesosDirectosAdmin.some(directo=>directo.id===item.id));
    const principales=restantes.filter(item=>frecuentes.includes(item.id));
    return this.masOpcionesMenu[grupo.id]
      ? [...principales,...restantes.filter(item=>!frecuentes.includes(item.id))]
      : principales;
  }

  cantidadOpcionesSecundarias(grupo:{id:string;items:Array<{id:string}>}):number {
    const frecuentes=this.opcionesFrecuentesMenu[grupo.id] ?? [];
    return grupo.items.filter(item=>!frecuentes.includes(item.id)
      && !this.accesosDirectosAdmin.some(directo=>directo.id===item.id)).length;
  }

  alternarOpcionesMenu(grupoId:string):void {
    if(!Object.prototype.hasOwnProperty.call(this.masOpcionesMenu,grupoId))return;
    this.masOpcionesMenu[grupoId]=!this.masOpcionesMenu[grupoId];
  }

  descripcionOpcionMenu(id:string):string {
    const acciones:Record<string,string>={
      clientes:'Registrar, buscar y editar socios',
      membresias:'Asignar planes y revisar vigencias',
      pagos:'Registrar y confirmar cobros',
      renovaciones:'Revisar próximos vencimientos',
      reservas:'Crear, editar y cancelar reservas',
      asistencias:'Registrar entradas y salidas',
      clases:'Horarios, entrenadores y cupos',
      rutinas:'Asignar ejercicios y entrenamientos',
      productos:'Registrar productos y fotografías',
      inventario:'Consultar existencias reales',
      compras:'Ingresar compras y actualizar stock',
      kardex:'Revisar movimientos de almacén',
      ventas:'Registrar venta y descontar stock',
      'historial-ventas':'Consultar las ventas registradas',
      caja:'Abrir, registrar y cerrar caja',
      gastos:'Registrar egresos de caja',
      soporte:'Responder consultas de socios',
      comunicacion:'Gestionar avisos y mensajes',
      opiniones:'Revisar comentarios de socios',
      'reportes-admin':'Consultar indicadores y reportes',
      usuarios:'Administrar cuentas y permisos',
      configuracion:'Guardar ajustes del gimnasio',
      'verificacion-efsrt':'Revisar requisitos y pendientes',
      'calendario-admin':'Ver eventos y reservas del día',
      'tareas-admin':'Organizar pendientes del equipo'
    };
    return acciones[id] || this.titulos[id]?.[1] || 'Abrir gestión';
  }

  // El panel muestra tendencias reales sin obligar a abrir opciones ocultas.
  mostrarGraficosDashboard = true;
  navGroups: Record<string, boolean> = {members:false,training:false,operations:false,finance:false,communication:false,menu:false,tools:false};
  private autoRefreshId: any = null;

  diasSemana = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  gdConfigTab: 'general' | 'notificaciones' | 'seguridad' | 'facturacion' | 'avanzado' = 'general';
  readonly sitioDelGimnasio = typeof location === 'undefined' ? '' : location.host;
  readonly gdConfigTabs = [
    {id:'general',nombre:'General'},{id:'notificaciones',nombre:'Notificaciones'},
    {id:'seguridad',nombre:'Seguridad'},{id:'facturacion',nombre:'Facturación'},
    {id:'avanzado',nombre:'Avanzado'}
  ] as const;
  get gdNombreCuenta():string{
    const u:any=this.auth.usuario;
    const nombre=[u?.nombres,u?.apellidos].map(v=>String(v||'').trim()).filter(Boolean).join(' ');
    return nombre || String(u?.nombre_usuario||'Administrador');
  }
  get gdInicialesCuenta():string{
    const nombre=this.gdNombreCuenta,partes=nombre.trim().split(/\s+/).filter(Boolean);
    return (partes.length>1 ? partes.slice(0,2).map(p=>p.charAt(0)).join('') : nombre.slice(0,2)).toUpperCase();
  }
  gdFinSemanaInicio='';
  gdFinSemanaCierre='';
  gdMostrarHerramientasAvanzadas=false;
  gdSeguridadCuentaAbierta=false;
  gdExportandoUsuarios=false;
  gdAbrirSeguridadCuenta():void {
    this.cerrarMenusMantis();
    this.cambiarSegcion('configuracion');
    this.gdConfigTab='seguridad';
    this.gdSeguridadCuentaAbierta=true;
  }
  gdAbrirHerramientasAvanzadas():void {
    this.cerrarMenusMantis();
    this.cambiarSegcion('configuracion');
    this.gdConfigTab='avanzado';
    this.gdMostrarHerramientasAvanzadas=true;
    this.verificarSistemaConfiguracion();
  }
  gdSeleccionarConfigTab(tab:'general'|'notificaciones'|'seguridad'|'facturacion'|'avanzado'):void {
    this.gdConfigTab=tab;
    this.gdSeguridadCuentaAbierta=false;
    if(tab==='facturacion')this.cargarPagos();
    if(tab==='avanzado')this.verificarSistemaConfiguracion();
  }
  get gdMetodoPagoReciente():string {
    if(this.pagosCargando)return 'Consultando...';
    if(this.pagosError)return 'Sin información verificada';
    const ultimo=[...this.pagos].sort((a,b)=>String(b?.fecha_pago||b?.created_at||'').localeCompare(String(a?.fecha_pago||a?.created_at||'')))[0];
    return ultimo?.metodo_pago?String(ultimo.metodo_pago):'Sin pagos registrados';
  }
  private gdLeerHorarioFinSemana(detalle:string):void {
    const m=String(detalle||'').match(/(?:^|\s*\|\s*)Sábados y domingos: (\d{2}:\d{2})-(\d{2}:\d{2})(?=\s*\||$)/);
    this.gdFinSemanaInicio=m?.[1]||'';
    this.gdFinSemanaCierre=m?.[2]||'';
  }
  private gdDetalleConFinSemana():string|null {
    const actual=String(this.configuracionForm.horario_detalle||'')
      .replace(/(?:^|\s*\|\s*)Sábados y domingos: \d{2}:\d{2}-\d{2}:\d{2}(?=\s*\||$)/g,'')
      .replace(/\s*\|\s*\|/g,' | ').replace(/^\s*\|\s*|\s*\|\s*$/g,'').trim();
    const inicio=String(this.gdFinSemanaInicio||'').trim();
    const final=String(this.gdFinSemanaCierre||'').trim();
    const horaValida=(v:string):boolean=>/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);
    if(Boolean(inicio)!==Boolean(final)
      ||Boolean(inicio && final && (!horaValida(inicio)||!horaValida(final)||final<=inicio))){
      this.error='El horario de fin de semana debe tener dos horas válidas (HH:mm) y el cierre posterior a la apertura.';
      return null;
    }
    return inicio&&final?[actual,'Sábados y domingos: '+inicio+'-'+final].filter(Boolean).join(' | '):actual;
  }
  gdExportarUsuariosCsv():void {
    if(this.gdExportandoUsuarios)return;
    this.gdExportandoUsuarios=true;
    this.api.usuarios().subscribe({
      next:(respuesta:any)=>{
        this.gdExportandoUsuarios=false;
        const usuarios=Array.isArray(respuesta)?respuesta:(Array.isArray(respuesta?.usuarios)?respuesta.usuarios:[]);
        const csvCell=(valor:any)=>{
          let v=String(valor??'').replace(/\r?\n/g,' ').trim();
          if(/^[=+@\-\t]/.test(v))v="'"+v;
          return '"'+v.replace(/"/g,'""')+'"';
        };
        const filas=[['ID','Usuario','Nombres','Apellidos','Correo','Rol','Estado'],
          ...usuarios.map((u:any)=>[u.id_usuario,u.nombre_usuario,u.nombres,u.apellidos,u.correo,u.rol,u.estado])];
        const csv='\ufeff'+filas.map(row=>row.map(csvCell).join(';')).join('\r\n');
        const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
        const a=document.createElement('a');a.href=url;a.download='mallqui-gym-usuarios.csv';a.click();
        URL.revokeObjectURL(url);this.ok('Usuarios exportados desde el servidor.');
      },
      error:(e:any)=>{this.gdExportandoUsuarios=false;this.mostrarError(e);}
    });
  }
  configuracionForm: any = {
    nombre_gimnasio:'Mallqui Gym', ruc:'', telefono:'939398148', correo:'',
    direccion:'Jr. Los Laureles Mz 17 Lt 18', referencia:'Referencia: Plaza de Laura Bosso',
    frase_publicitaria:'Ven, entrena con Mallqui Gym con el propósito de tener una vida saludable.',
    horario_detalle:'Lunes a viernes: 6:00 a. m. - 12:00 p. m. y 2:00 p. m. - 9:30 p. m. | Sábado: 6:00 a. m. - 12:00 p. m. y 2:00 p. m. - 8:30 p. m. | Domingo: atención hasta el mediodía.',
    tarifa_diaria:6, mensaje_productos:'Energizantes, bebidas y productos para consumo disponibles en recepción.',
    hora_apertura:'06:00', hora_cierre:'21:30',
    dias_atencion:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'],
    dias_aviso_vencimiento:7, minutos_cancelacion_reserva:120,
    dias_anticipacion_reserva:7, stock_minimo_default:5,
    notificar_vencimientos:true, notificar_stock_bajo:true, notificar_pagos_pendientes:true
  };
  configEstado: any = null;
  configCargando = false;
  configDisponible = false;
  configError = '';
  configUltimoGuardado = '';
  ultimoRespaldo: any = null;
  configPassword: any = {actual:'',nueva:'',confirmacion:''};
  configGuardando = false;
  configAccion = '';

  clienteEditandoId = 0;
  clienteFormularioAbierto = false;
  guardandoCliente = false;
  clientesBusqueda = '';
  clientesEstadoFiltro = '';
  clientesPagina = 1;
  clientesPorPagina = 6;
  guNombreCompleto = '';
  guPlanElegidoId = 0;
  clienteForm: any = {dni:'',nombres:'',apellidos:'',telefono:'',correo:'',direccion:'',estado:'Activo',crear_acceso:true,nombre_usuario:'',contrasena:''};
  membresiaForm: any = {id_cliente:0,id_membresia:0,metodo_pago:'Efectivo',numero_operacion:''};
  entrenadorEditandoId = 0;
  entrenadorForm: any = {dni:'',nombres:'',apellidos:'',telefono:'',correo:'',especialidad:'',fecha_contratacion:this.fechaLocalHoy(),salario:0,estado:'Activo',crear_acceso:true,nombre_usuario:'',contrasena:''};
  claseEditandoId = 0;
  claseForm: any = {id_entrenador:null,nombre:'',descripcion:'',dia_semana:'Lunes',hora_inicio:'08:00',hora_fin:'09:00',cupo_maximo:15,estado:'Activo'};
  asistenciaCliente = 0;
  asistenciaCodigo = '';
  ultimoAccesoCodigo: any = null;
  procesandoAccesoCodigo = false;
  categoriaEditandoId = 0;
  categoriaForm: any = {nombre_categoria:'',descripcion:'',estado:'Activo'};
  rutinaEditandoId = 0;
  rutinaForm: any = {id_cliente:0,id_entrenador:0,nombre_rutina:'',objetivo:'',descripcion:'',fecha_inicio:this.fechaLocalHoy(),fecha_fin:'',estado:'Activo'};
  rutinaDetallesForm: any[] = [{ejercicio:'',series:3,repeticiones:12,peso_recomendado:null,descanso_segundos:60,observaciones:''}];
  solicitudRutinaContexto: any = null;
  solicitudRutinaIdPendiente = 0;
  usuarioEditandoId = 0;
  usuarioForm: any = {nombre_usuario:'',contrasena:'',nombres:'',apellidos:'',dni:'',telefono:'',correo:'',rol:'Entrenador',estado:'Activo'};
  auditoriaFiltros: any = {ruta:'',desde:'',hasta:''};
  proveedorEditandoId = 0;
  proveedorForm: any = {ruc:'',razon_social:'',contacto:'',telefono:'',correo:'',direccion:'',estado:'Activo'};
  compraForm: any = {id_proveedor:0,id_producto:0,cantidad:1,precio_compra:0,tipo_comprobante:'Factura',numero_comprobante:''};
  compraItems: any[] = [];
  ventaBoletaSeleccionada:any = null;
  guardandoBoletaSunat=false;
  boletaSunatForm:any={};
  ventaForm: any = {id_cliente:0,id_producto:0,cantidad:1,tipo_comprobante:'Boleta',numero_comprobante:'',metodo_pago:'Efectivo',numero_operacion:'',igv_porcentaje:18};
  ventaItems: any[] = [];
  confirmandoSalida=false;
  saliendo=false;
  planEditandoId = 0;
  planError = '';
  planGratisConfirmado = false;
  planForm: any = {nombre:'',duracion_meses:1,precio:null,descripcion:'',beneficios_texto:'',permite_reservas:true,estado:'Activo'};
  ajusteForm: any = {id_producto:0,tipo:'Entrada',cantidad:1,motivo:''};
  cajaAbrirForm: any = {monto_inicial:0,observacion:''};
  movCajaForm: any = {tipo:'Ingreso',monto:0,descripcion:'',origen:'Manual'};
  gastoForm: any = {descripcion:'',monto:0};
  cajaCerrarForm: any = {monto_real:0,observacion:''};

  fechaCortaLegible(valor:unknown):string {
    const iso=String(valor||'').slice(0,10);
    const partes=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return partes ? partes[3]+'/'+partes[2]+'/'+partes[1] : (iso||'—');
  }

  /** Fecha de calendario local (no UTC): evita mostrar mañana al registrar algo de noche en Perú. */
  fechaLocalHoy(fecha: Date = new Date()): string {
    return [fecha.getFullYear(), String(fecha.getMonth()+1).padStart(2,'0'),
      String(fecha.getDate()).padStart(2,'0')].join('-');
  }

  constructor(public auth: AuthService, private api: AdminApiService, private router: Router, @Optional() private route?: ActivatedRoute) {}

  ngOnInit(): void {
    this.vistaMovilAdmin = typeof window !== 'undefined' && window.innerWidth <= 900;
    this.sidebarCerrado = this.vistaMovilAdmin;
    // Las rutas directas /productos, /pagos, /reservas, etc. deben abrir su módulo,
    // no volver al resumen por defecto.
    // Mantener la ubicación después de F5 sin usar rutas ocultas ni guardar datos privados.
    const moduloEnUrl=this.route?.snapshot?.queryParamMap?.get('modulo');
    this.seccion = this.normalizarSegcion(this.route?.snapshot?.data?.['seccion'] || moduloEnUrl || this.seccionInicial || 'dashboard');
    // Las rutinas se gestionan desde el panel del entrenador.
    if (['rutinas','rutinas-admin','rutinas-legacy'].includes(String(moduloEnUrl || '')) && this.route?.snapshot?.routeConfig?.path === 'admin') {
      void this.router.navigate([], {relativeTo:this.route, queryParams:{modulo:'reservas'}, queryParamsHandling:'merge', replaceUrl:true});
    }
    // El control de asistencia a clases corresponde al entrenador, no al acceso del administrador.
    if (['asistencias','attendance-tools','asistencias-legacy'].includes(String(moduloEnUrl || '')) && this.route?.snapshot?.routeConfig?.path === 'admin') {
      void this.router.navigate([], {relativeTo:this.route, queryParams:{modulo:'reservas'}, queryParamsHandling:'merge', replaceUrl:true});
    }
    // Enlaces antiguos a Planes van a Membresías, sin conservar una pantalla duplicada.
    if (moduloEnUrl === 'planes' && this.route?.snapshot?.routeConfig?.path === 'admin') {
      void this.router.navigate([], {relativeTo:this.route, queryParams:{modulo:'membresias'}, queryParamsHandling:'merge', replaceUrl:true});
    }
    // Recuperar el socio recién registrado después de cambiar desde /clientes
    // a /admin?modulo=membresias, donde Angular crea otra instancia.
    // getCurrentNavigation() puede ser null en ngOnInit cuando Angular ya
    // completó el cambio de ruta. history.state conserva los datos del traslado.
    const traslado = (this.router.getCurrentNavigation?.()?.extras.state || history.state) as
      {mallquiAltaSocio?:{idCliente:number;nombreUsuario:string;idMembresia?:number};mallquiAbrirNuevoSocio?:boolean}|undefined;
    if (this.seccion === 'membresias' && Number(traslado?.mallquiAltaSocio?.idCliente)>0) {
      this.gdMembresiaFormularioAbierto=true;
      this.membresiaForm={...this.membresiaForm,id_cliente:Number(traslado?.mallquiAltaSocio?.idCliente),id_membresia:Number(traslado?.mallquiAltaSocio?.idMembresia||0)};
      this.consultarEstadoMembresiaSocio();
      this.ultimoAccesoCliente=String(traslado?.mallquiAltaSocio?.nombreUsuario||'');
    }
    if (this.seccion === 'clientes' && traslado?.mallquiAbrirNuevoSocio) this.nuevoCliente();
    this.activarGrupoDeSeccion(this.seccion);
    try{
      // En escritorio se muestra la barra; en celular debe comenzar CERRADA.
      this.sidebarCerrado = this.vistaMovilAdmin;
      localStorage.setItem('mallqui_admin_sidebar_closed',this.sidebarCerrado ? '1' : '0');
      this.autoRefreshActivo = localStorage.getItem('mallqui_admin_auto_refresh') !== '0';
      const tema=localStorage.getItem('mallqui_mantis_tema');
      const color=localStorage.getItem('mallqui_mantis_color');
      const densidad=localStorage.getItem('mallqui_mantis_densidad');
      if(tema==='claro'||tema==='oscuro') this.modoDashboard=tema;
      // Mantener la identidad carbono incluso si el navegador guardó una paleta antigua.
      this.acentoDashboard='plomo';
      if(color!=='plomo')localStorage.setItem('mallqui_mantis_color','plomo');
      if(densidad==='normal'||densidad==='compacta') this.densidadDashboard=densidad;
    }catch{
      this.sidebarCerrado = this.vistaMovilAdmin;
      this.autoRefreshActivo = true;
    }
    // Cada pantalla carga solo sus datos. No consultar todos los módulos
    // al abrir Socios, Planes o Productos: una tabla ajena no debe impedir
    // el funcionamiento de la pantalla actual.
    if (this.seccion === 'dashboard') this.actualizarDashboardCompleto();
    else this.cargarSegcion(this.seccion);

    try {
      const guardados=JSON.parse(localStorage.getItem(this.pagosAvisosClave)||'[]');
      if(Array.isArray(guardados))this.pagosNotificadosVistos=new Set(
        guardados.filter((x:any)=>typeof x==='string').slice(-150));
    }catch{this.pagosNotificadosVistos=new Set<string>();}
    this.cargarNotificacionesPagosConfirmados();

    // Atrás/Adelante vuelve al módulo seleccionado, sin perder la URL.
    // La suscripción no repite consultas después de un clic normal.
    if (this.route?.snapshot?.routeConfig?.path === 'admin') {
      this.navegacionRuta = this.route.queryParamMap?.subscribe(parametros => {
        const modulo = this.normalizarSegcion(parametros.get('modulo') || this.seccionInicial || 'dashboard');
        if (modulo === this.seccion) return;
        if (modulo !== 'clientes' && this.clienteFormularioAbierto) this.cancelarEdicionCliente();
        this.seccion = modulo;
        this.error = '';
        this.cerrarMenusMantis();
        this.activarGrupoDeSeccion(modulo);
        this.cargarSegcion(modulo);
      });
    }

    // Refresco inteligente: no interrumpe formularios ni trabaja cuando la pestaña está oculta.
    this.autoRefreshId = setInterval(() => {
      if(this.autoRefreshActivo && !document.hidden){
        this.cargarNotificacionesPagosConfirmados();
        if(!this.actualizandoDatos && this.puedeAutoActualizar)this.actualizarSegcionActual(true);
      }
    }, 15000);
  }

  ngOnDestroy(): void {
    this.navegacionRuta?.unsubscribe();
    if (this.autoRefreshId) {
      clearInterval(this.autoRefreshId);
      this.autoRefreshId = null;
    }
  }


  buscarEnPanel(): void {
    const primerResultado=this.accesosRapidosDashboard[0];
    if(primerResultado){
      this.irAAccesoRapido(primerResultado.id);
      return;
    }
    const q=String(this.busquedaAdmin||'')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g,'');

    if(!q){
      this.ok('Escribe qué módulo necesitas abrir');
      return;
    }

    const destinos:Array<{claves:string[],seccion:string}>=[
      {claves:['historial venta','historial ventas'],seccion:'historial-ventas'},
      {claves:['reporte asistencia','reporte asistencias'],seccion:'reporte-asistencias'},
      {claves:['matricular','matricula','nuevo socio','registrar socio'],seccion:'clientes'},
      {claves:['seguimiento','seguimiento socio','seguimiento socios'],seccion:'seguimiento'},
      {claves:['socio','socios','cliente','clientes','miembro','miembros'],seccion:'clientes'},
      {claves:['membresia','membresias'],seccion:'membresias'},
      {claves:['pago','pagos','sunat','boleta'],seccion:'pagos'},
      {claves:['asistencia','asistencias','entrada','salida','control de acceso'],seccion:'reservas'},
      {claves:['tarifa','tarifas','plan','planes'],seccion:'membresias'},
      {claves:['clase','clases'],seccion:'clases'},
      {claves:['reserva','reservas','agenda'],seccion:'reservas'},
      {claves:['rutina','rutinas'],seccion:'rutinas'},
      {claves:['nutricion','alimentacion','alimentación'],seccion:'nutricion'},
      {claves:['entrenador','entrenadores'],seccion:'entrenador'},
      {claves:['trainer profile','perfil entrenador'],seccion:'entrenador'},
      {claves:['sports components','componentes deportivos','fitness widgets'],seccion:'seguimiento'},
      {claves:['caja','apertura','cierre'],seccion:'caja'},
      {claves:['venta','ventas','punto de venta'],seccion:'ventas'},
      {claves:['gasto','gastos','egreso','egresos'],seccion:'gastos'},
      {claves:['compra','compras'],seccion:'compras'},
      {claves:['proveedor','proveedores'],seccion:'proveedores'},
      {claves:['kardex','movimiento inventario'],seccion:'kardex'},
      {claves:['categoria','categorias'],seccion:'categorias'},
      {claves:['inventario','stock','existencias'],seccion:'inventario'},
      {claves:['producto','productos','fotos de productos','foto de producto'],seccion:'productos'},
      {claves:['soporte','consulta','consultas'],seccion:'soporte'},
      {claves:['opinion','opiniones','comentario'],seccion:'opiniones'},
      {claves:['notificacion','notificaciones','comunicacion','avisos'],seccion:'comunicacion'},
      {claves:['reporte','reportes','indicadores'],seccion:'reportes'},
      {claves:['usuario','usuarios','cuenta interna'],seccion:'usuarios'},
      {claves:['auditoria','auditoria','logs','registro actividad'],seccion:'auditoria'},
      {claves:['nutricion','dieta','alimentacion','plan alimentacion'],seccion:'nutricion'},
      {claves:['equipo','equipos','maquina','maquinas','mantenimiento'],seccion:'equipos'},
      {claves:['evento','eventos','actividad'],seccion:'eventos'},
      {claves:['galeria','foto','fotos','imagen'],seccion:'galeria'},
      {claves:['noticia','noticias','novedad','novedades','promocion'],seccion:'noticias'},
      {claves:['salario','salarios','sueldo','sueldos'],seccion:'salarios'},
      {claves:['ingreso','ingresos'],seccion:'ingresos'},
      {claves:['factura','facturas','comprobante'],seccion:'facturas'},
      {claves:['members list','lista socios','lista miembros'],seccion:'clientes'},
      {claves:['add member','agregar socio','nuevo socio'],seccion:'clientes'},
      {claves:['edit member','editar socio','editar miembro'],seccion:'clientes'},
      {claves:['invoices list','lista facturas'],seccion:'facturas'},
      {claves:['add invoice','agregar factura','nueva factura'],seccion:'facturas'},
      {claves:['edit invoice','editar factura'],seccion:'facturas'},
      {claves:['tables','tabla','tablas'],seccion:'tablas-admin'},
      {claves:['data table','datatable','filtros tabla'],seccion:'tablas-admin'},
      {claves:['graph','graphs','graficos','gráficos'],seccion:'reportes-admin'},
      {claves:['apex','apex charts'],seccion:'reportes-admin'},
      {claves:['morris','morris charts'],seccion:'reportes-admin'},
      {claves:['mapa','maps','vector maps'],seccion:'dashboard'},
      {claves:['accordion','accordions'],seccion:'dashboard'},
      {claves:['carousel','carrusel'],seccion:'dashboard'},
      {claves:['modal','modals'],seccion:'dashboard'},
      {claves:['popover','popovers'],seccion:'dashboard'},
      {claves:['tabs','pestañas'],seccion:'dashboard'},
      {claves:['tooltip','tooltips'],seccion:'dashboard'},
      {claves:['forms','formularios'],seccion:'configuracion'},
      {claves:['inputs','form inputs'],seccion:'configuracion'},
      {claves:['checkbox','radio'],seccion:'configuracion'},
      {claves:['archivo','file input','upload'],seccion:'mantenimiento-sistema'},
      {claves:['validacion','validaciones'],seccion:'configuracion'},
      {claves:['fecha hora','date time'],seccion:'configuracion'},
      {claves:['input mask','mascaras'],seccion:'configuracion'},
      {claves:['tags','etiquetas'],seccion:'configuracion'},
      {claves:['alerts','alertas'],seccion:'comunicacion'},
      {claves:['avatars','avatares'],seccion:'usuarios'},
      {claves:['badges','insignias'],seccion:'usuarios'},
      {claves:['buttons','botones'],seccion:'configuracion'},
      {claves:['cards','tarjetas'],seccion:'dashboard'},
      {claves:['dropdown','desplegable'],seccion:'configuracion'},
      {claves:['progress','progreso'],seccion:'seguimiento'},
      {claves:['icons','iconos'],seccion:'configuracion'},
      {claves:['account settings','cuenta'],seccion:'configuracion'},
      {claves:['my profile','perfil'],seccion:'configuracion'},
      {claves:['contact','contacto'],seccion:'soporte'},
      {claves:['typography','tipografia'],seccion:'configuracion'},
      {claves:['login signup','autenticacion'],seccion:'configuracion'},
      {claves:['404','page not found'],seccion:'dashboard'},
      {claves:['maintenance','mantenimiento'],seccion:'mantenimiento-sistema'},
      {claves:['configuracion','sistema','ajustes'],seccion:'configuracion'},
      {claves:['dashboard','inicio','panel'],seccion:'dashboard'}
    ];

    // Coincidencia por palabras completas: "inventario" contiene "venta" como
    // fragmento, pero no debe llevar al módulo de Ventas.
    const encontrado=destinos.find(x=>x.claves.some(clave=>{
      const normalizada=clave.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
      return (' '+q+' ').includes(' '+normalizada+' ');
    }));
    if(encontrado){
      this.cambiarSegcion(encontrado.seccion);
      this.busquedaAdmin='';
      return;
    }

    this.error='No encontré esa función. Prueba con socios, reservas, caja, ventas, inventario, reportes o sistema.';
  }

  navegarMenu(item:{id:string;nombre:string;accion?:'nuevoSocio'}):void{
    if(item.accion==='nuevoSocio'){
      this.abrirNuevoSocioDesdeDashboard();
      return;
    }
    this.cambiarSegcion(item.id);
  }

  /** La pantalla elegida se identifica en la cabecera; el selector nunca queda abierto encima del trabajo. */
  private activarGrupoDeSeccion(_seccion:string):void{
    const grupoActivo=this.menuPrincipal.find(grupo=>grupo.items.some(item=>item.id===_seccion));
    this.mostrarGestionAvanzada=false;
    Object.keys(this.navGroups).forEach(id=>this.navGroups[id]=false);
    Object.keys(this.masOpcionesMenu).forEach(id=>this.masOpcionesMenu[id]=false);
  }

  alternarGestionAvanzada():void{
    this.mostrarGestionAvanzada=!this.mostrarGestionAvanzada;
    if(this.mostrarGestionAvanzada){
      const grupoActivo=this.menuPrincipal.find(grupo=>this.opcionesSelectorGrupo(grupo).some(item=>item.id===this.seccion));
      if(grupoActivo)this.grupoComplementarioSeleccionado=grupoActivo.id;
    }else{
      Object.keys(this.navGroups).forEach(id=>this.navGroups[id]=false);
    }
  }

  toggleNavGroup(group:string):void{
    if(!Object.prototype.hasOwnProperty.call(this.navGroups,group))return;
    if(this.sidebarCerrado){
      this.sidebarCerrado=false;
      try{localStorage.setItem('mallqui_admin_sidebar_closed','0');}catch{}
    }
    this.mostrarGestionAvanzada=true;
    const abrir=!this.navGroups[group];
    Object.keys(this.navGroups).forEach(id=>this.navGroups[id]=false);
    this.navGroups[group]=abrir;
    if(abrir){
      const activa=this.menuPrincipal.find(g=>g.id===group)?.items.some(i=>i.id===this.seccion);
      this.masOpcionesMenu[group]=Boolean(activa && !this.opcionesFrecuentesMenu[group]?.includes(this.seccion));
    }
  }

  toggleSidebar(): void {
    this.sidebarCerrado = !this.sidebarCerrado;
    if(!this.vistaMovilAdmin) {
      try{localStorage.setItem('mallqui_admin_sidebar_closed', this.sidebarCerrado ? '1' : '0');}catch{}
    }
    if(this.vistaMovilAdmin && typeof window !== 'undefined') window.scrollTo(0, window.scrollY);
  }

  @HostListener('window:resize')
  ajustarVistaAdminCelular():void {
    const ahoraMovil = typeof window !== 'undefined' && window.innerWidth <= 900;
    if(ahoraMovil === this.vistaMovilAdmin) return;
    this.vistaMovilAdmin = ahoraMovil;
    this.sidebarCerrado = ahoraMovil;
  }

  get etiquetaModuloActual():string{
    const mapa:any={
      clientes:'GESTIÓN DE SOCIOS',membresias:'MEMBRESÍAS',renovaciones:'RENOVACIONES Y AVISOS',pagos:'PAGOS Y COBROS',
      asistencias:'CONTROL DE ASISTENCIA','reporte-asistencias':'REPORTE DE ASISTENCIA',
      entrenador:'EQUIPO DE ENTRENADORES',clases:'CLASES DEL GIMNASIO',reservas:'RESERVAS',rutinas:'RUTINAS',seguimiento:'SEGUIMIENTO', 'progreso-fisico':'PROGRESO FÍSICO',nutricion:'NUTRICIÓN',
      planes:'PLANES Y PRECIOS',ventas:'VENTAS', 'historial-ventas':'HISTORIAL DE VENTAS',
      caja:'CONTROL DE CAJA',gastos:'GASTOS',inventario:'INVENTARIO',productos:'PRODUCTOS',
      kardex:'MOVIMIENTOS DE STOCK',categorias:'CATEGORÍAS',proveedores:'PROVEEDORES',
      compras:'COMPRAS',equipos:'EQUIPOS DEL GIMNASIO',eventos:'EVENTOS',galeria:'GALERÍA',
      noticias:'NOTICIAS',salarios:'SALARIOS',ingresos:'INGRESOS',facturas:'FACTURACIÓN',
      soporte:'ATENCIÓN AL CLIENTE',opiniones:'OPINIONES',comunicacion:'COMUNICACIÓN',
      usuarios:'USUARIOS',auditoria:'AUDITORÍA',configuracion:'CONFIGURACIÓN','documentos-socio':'DOCUMENTOS DEL SOCIO','mantenimiento-sistema':'MANTENIMIENTO DEL SISTEMA','reportes-admin':'REPORTES ADMINISTRATIVOS'
    };
    return mapa[this.seccion]||'MALLQUI GYM';
  }

  get estadoModuloActual():string{
    if(this.seccion==='verificacion-efsrt'){
      if(this.verificacionEfsrtCargando)return 'Comprobando requisitos';
      if(this.verificacionEfsrtError)return 'Conexión sin verificar';
      if(this.verificacionEfsrt?.semanas_pendientes>0)
        return this.verificacionEfsrt.semanas_pendientes+' semanas con observaciones';
      return this.verificacionEfsrt
        ? 'Validación de evidencias pendiente'
        : 'Revisión pendiente';
    }
    if(this.seccion==='configuracion')return this.estadoConfiguracionTexto;
    if(['caja','gastos'].includes(this.seccion))return this.cajaCargando?'Consultando caja':this.cajaError?'Caja sin verificar':this.caja?.caja_abierta?'Caja abierta':'Caja sin apertura activa';
    if(['inventario','productos','kardex'].includes(this.seccion)) {
      const cantidad=this.dashboard?.inventario?.productos_stock_bajo;
      return typeof cantidad==='number' ? cantidad+' alertas de stock' : 'Stock sin verificar';
    }
    if(['pagos','ventas','ingresos','facturas','salarios','gastos'].includes(this.seccion)) return 'Control financiero';
    if(['clientes','membresias','asistencias','entrenador','clases','reservas','planes'].includes(this.seccion)) return 'Gestión activa';
    return this.estadoOperativoDashboard?.operativo===true?'Sistema verificado'
      :this.estadoOperativoDashboard?.database===true?'MySQL conectado · esquema pendiente':'Estado sin verificar';
  }

  get tituloActual(): string {
    const nombres:Record<string,string>={
      clientes:'Usuarios','ejercicios-gymdash':'Membresías','biblioteca-ejercicios':'Biblioteca de Ejercicios',
      'rutinas-gymdash':'Rutinas','reportes-admin':'Estadísticas',
      comunicacion:'Notificaciones',configuracion:'Configuración'
    };
    return nombres[this.seccion] || this.titulos[this.seccion]?.[0] || 'Administrador';
  }
  get gdVistaFigmaPrincipal():boolean{
    return ['dashboard','clientes','membresias','ejercicios-gymdash','biblioteca-ejercicios','rutinas-gymdash','reportes-admin','comunicacion','configuracion'].includes(this.seccion);
  }
  gdOtrasAreasAbiertas=false;
  get subtituloActual(): string { return this.titulos[this.seccion]?.[1] ?? ''; }
  get esSegcionSociosSegundaria(): boolean {
    return ['clientes','membresias','asistencias','pagos'].includes(this.seccion);
  }
  get esSegcionServiciosSegundaria(): boolean {
    return ['reservas','rutinas','clases'].includes(this.seccion);
  }
  get esSegcionAtencionSegundaria(): boolean {
    return ['soporte','opiniones','comunicacion'].includes(this.seccion);
  }
  get esSegcionGestionSegundaria(): boolean {
    return ['entrenador','planes','gastos','reportes','reporte-asistencias','usuarios','auditoria','configuracion','caja','ventas','historial-ventas','inventario','kardex','proveedores','compras','categorias','productos','nutricion','equipos','eventos','galeria','noticias','salarios','ingresos','facturas'].includes(this.seccion);
  }

  get puedeAutoActualizar(): boolean {
    return this.seccion === 'dashboard';
  }

  get datosDesactualizados(): boolean {
    return Boolean(this.ultimaActualizacionTs) && (Date.now()-this.ultimaActualizacionTs)>60000;
  }

  private normalizarSegcion(id:string):string{
    if(id==='catalogo') return 'dashboard';
    if(id==='reportes' || id==='reportes-legacy') return 'reportes-admin';
    if(id==='pagos-admin' || id==='pagos-legacy') return 'pagos';
    if(id==='entrenador-admin' || id==='entrenador-legacy') return 'entrenador';
    if(id==='planes' || id==='planes-admin' || id==='planes-legacy') return 'membresias';
    if(id==='rutinas' || id==='rutinas-admin' || id==='rutinas-legacy') return 'reservas';
    if(id==='asistencias' || id==='attendance-tools' || id==='asistencias-legacy') return 'reservas';
    if(id==='nutricion-legacy') return 'nutricion';
    if(['members-list','members-cards','add-member','edit-member','edit-member-details'].includes(id)) return 'clientes';
    if(id==='trainer-profile') return 'entrenador';
    if(id==='sports-components') return 'seguimiento';
    if(['invoices-list','invoice-details','add-invoice','create-invoice','edit-invoice'].includes(id)) return 'facturas';
    if(id==='expenses') return 'gastos';
    if(id==='payslip') return 'salarios';
    if(['account-settings','my-profile'].includes(id)) return 'configuracion';
    if(id==='socios-hub') return 'clientes';
    if(id==='servicios') return 'clases';
    if(id==='atencion') return 'soporte';
    if(id==='gestion') return 'caja';
    const validas=[
      'dashboard','ejercicios-gymdash','biblioteca-ejercicios','rutinas-gymdash','aplicaciones','calendario-admin','tareas-admin','tablas-admin','componentes-ui','clientes','membresias','renovaciones','pagos','planes','documentos-socio',
      'clases','reservas','rutinas','seguimiento','progreso-fisico','nutricion','asistencias','reporte-asistencias','entrenador',
      'caja','ventas','historial-ventas','gastos','compras',
      'inventario','productos','categorias','proveedores','kardex','equipos',
      'eventos','galeria','noticias','soporte','opiniones','comunicacion',
      'ingresos','facturas','salarios','reportes-admin','usuarios','auditoria','configuracion','mantenimiento-sistema','verificacion-efsrt'
    ];
    return validas.includes(id) ? id : 'dashboard';
  }

  get moduloActivo():string{
    const s=this.seccion;
    if(s==='dashboard') return 'dashboard';
    if(['aplicaciones','calendario-admin','tareas-admin','tablas-admin','componentes-ui'].includes(s)) return 'aplicaciones';
    if(['clientes','membresias','pagos','planes','renovaciones','documentos-socio'].includes(s)) return 'socios';
    if(['clases','reservas','rutinas','entrenador','seguimiento','progreso-fisico','nutricion','asistencias','reporte-asistencias'].includes(s)) return 'servicios';
    if(['caja','ventas','historial-ventas','gastos','compras'].includes(s)) return 'operacion';
    if(['inventario','productos','kardex','proveedores','categorias','equipos'].includes(s)) return 'inventario';
    if(['eventos','galeria','noticias'].includes(s)) return 'contenido';
    if(['salarios','ingresos','facturas'].includes(s)) return 'finanzas';
    if(['soporte','opiniones','comunicacion'].includes(s)) return 'atencion';
    if(['reportes','reportes-admin'].includes(s)) return 'reportes';
    if(['usuarios','auditoria','configuracion','mantenimiento-sistema'].includes(s)) return 'sistema';
    return 'herramientas';
  }

  get nombreModuloActual():string{
    const nombres:any={
      dashboard:'Panel Principal',
      aplicaciones:'Centro de aplicaciones',
      socios:'Socios y membresías',
      servicios:'Fitness y servicios',
      operacion:'Operación',
      inventario:'Inventario y equipos',
      contenido:'Contenido',
      finanzas:'Finanzas',
      atencion:'Atención al cliente',
      reportes:'Reportes',
      sistema:'Sistema',
      herramientas:'Herramientas'
    };
    return nombres[this.moduloActivo]||'Administración';
  }

  get tabsModuloActual():Array<{id:string,nombre:string}>{
    switch(this.moduloActivo){
      case 'aplicaciones':
        return [
          {id:'aplicaciones',nombre:'Aplicaciones'},
          {id:'calendario-admin',nombre:'Calendario'},
          {id:'tareas-admin',nombre:'Tareas'},
          {id:'tablas-admin',nombre:'Tablas'},
          {id:'componentes-ui',nombre:'Componentes'}
        ];
      case 'socios':
        return [
          {id:'clientes',nombre:'Socios'},
          {id:'membresias',nombre:'Membresías'},
          {id:'renovaciones',nombre:'Renovaciones'},
          {id:'pagos',nombre:'Pagos'},
            {id:'documentos-socio',nombre:'Documentos'}
        ];
      case 'servicios':
        return [
          {id:'clases',nombre:'Clases'},
          {id:'reservas',nombre:'Agenda'},
          {id:'seguimiento',nombre:'Seguimiento'},
          {id:'progreso-fisico',nombre:'Progreso'},
          {id:'nutricion',nombre:'Nutrición'},
          {id:'entrenador',nombre:'Entrenador'}
        ];
      case 'operacion':
        return [
          {id:'caja',nombre:'Caja'},
          {id:'ventas',nombre:'Ventas'},
          {id:'historial-ventas',nombre:'Historial de ventas'},
          {id:'gastos',nombre:'Gastos'},
          {id:'compras',nombre:'Compras'}
        ];
      case 'inventario':
        return [
          {id:'inventario',nombre:'Inventario'},
          {id:'productos',nombre:'Productos'},
          {id:'categorias',nombre:'Categorías'},
          {id:'proveedores',nombre:'Proveedores'},
          {id:'kardex',nombre:'Movimientos'},
          {id:'equipos',nombre:'Equipos'}
        ];
      case 'contenido':
        return [
          {id:'eventos',nombre:'Eventos'},
          {id:'galeria',nombre:'Galería'},
          {id:'noticias',nombre:'Noticias'}
        ];
      case 'finanzas':
        return [
          {id:'ingresos',nombre:'Ingresos'},
          {id:'facturas',nombre:'Facturas'},
          {id:'salarios',nombre:'Salarios'}
        ];
      case 'atencion':
        return [
          {id:'soporte',nombre:'Consultas'},
          {id:'opiniones',nombre:'Comentarios'},
          {id:'comunicacion',nombre:'Notificaciones'}
        ];
      case 'reportes':
        return [
          {id:'reportes-admin',nombre:'Resumen Administrativo'},
          {id:'reporte-asistencias',nombre:'Asistencias'}
        ];
      case 'sistema':
        return [
          {id:'usuarios',nombre:'Usuarios'},
          {id:'auditoria',nombre:'Historial del sistema'},
          {id:'configuracion',nombre:'Ajustes'},
          {id:'mantenimiento-sistema',nombre:'Mantenimiento'}
        ];
      default:
        return [];
    }
  }

  abrirModuloAdmin(modulo:string):void{
    const destino:any={
      dashboard:'dashboard',
      socios:'clientes',
      servicios:'clases',
      fitness:'rutinas',
      operacion:'caja',
      inventario:'inventario',
      contenido:'eventos',
      finanzas:'ingresos',
      atencion:'soporte',
      reportes:'reportes-admin',
      sistema:'configuracion',
      herramientas:'tablas-admin'
    };
    this.cambiarSegcion(destino[modulo]||'dashboard');
  }

  badgeModulo(modulo:string):number{
    if(modulo==='socios') {
      return Number(this.dashboard?.membresias?.por_vencer_7_dias||0)
        + Number(this.dashboard?.membresias?.pagos_pendientes||0);
    }
    if(modulo==='servicios') return Number(this.dashboard?.alertas?.rutinas_pendientes||0);
    if(modulo==='inventario') return Number(this.dashboard?.inventario?.productos_stock_bajo||0);
    if(modulo==='atencion') return Number(this.dashboard?.alertas?.soporte_pendiente||0)+Number(this.dashboard?.alertas?.opiniones_pendientes||0);
    return 0;
  }

  badgeTab(id:string):number{
    if(id==='membresias' || id==='renovaciones') return Number(this.dashboard?.membresias?.por_vencer_7_dias||0);
    if(id==='pagos') return Number(this.dashboard?.membresias?.pagos_pendientes||0);
    if(id==='rutinas') return Number(this.dashboard?.alertas?.rutinas_pendientes||0);
    if(id==='inventario') return Number(this.dashboard?.inventario?.productos_stock_bajo||0);
    if(id==='soporte') return Number(this.dashboard?.alertas?.soporte_pendiente||0);
    if(id==='opiniones') return Number(this.dashboard?.alertas?.opiniones_pendientes||0);
    return 0;
  }

  toggleAutoRefresh(): void {
    this.autoRefreshActivo=!this.autoRefreshActivo;
    try{localStorage.setItem('mallqui_admin_auto_refresh',this.autoRefreshActivo?'1':'0');}catch{}
    this.ok(this.autoRefreshActivo?'Actualización automática activada':'Actualización automática pausada');
  }

  abrirPrioridad(p:any):void{
    const tipo=String(p?.tipo||'').toLowerCase();
    if(tipo==='rutinas'){ this.cambiarSegcion('soporte'); return; }
    if(tipo==='soporte'){ this.cambiarSegcion('soporte'); return; }
    if(tipo==='opiniones'){ this.cambiarSegcion('opiniones'); return; }
    if(tipo==='inventario'){ this.cambiarSegcion('inventario'); return; }
    if(tipo==='membresias'){ this.cambiarSegcion('membresias'); return; }
    if(tipo==='pagos'){ this.cambiarSegcion('pagos'); return; }
    this.cambiarSegcion('dashboard');
  }

  iconoPrioridad(tipo:any):string{
    const t=String(tipo||'');
    if(t==='rutinas')return '🏋';
    if(t==='soporte')return '?';
    if(t==='opiniones')return '★';
    if(t==='inventario')return '!';
    if(t==='membresias')return '✦';
    return '●';
  }

  totalActividadOperativa():number{
    return Number(this.dashboard?.asistencias?.hoy||0)
      + Number(this.dashboard?.reservas?.hoy||0)
      + Number(this.dashboard?.ventas?.hoy_cantidad||0);
  }

  porcentajeActividadOperativa(tipo:'asistencias'|'reservas'|'ventas'):number{
    const total=this.totalActividadOperativa();
    // Sin movimientos no se dibujan porcentajes ficticios.
    if(total<=0) return 0;
    const valor=tipo==='asistencias'
      ? Number(this.dashboard?.asistencias?.hoy||0)
      : tipo==='reservas'
        ? Number(this.dashboard?.reservas?.hoy||0)
        : Number(this.dashboard?.ventas?.hoy_cantidad||0);
    return Math.max(0,Math.min(100,Math.round((valor/total)*1000)/10));
  }

  ingresoEnfocado: number|null = null;
  asistenciaEnfocada: number|null = null;
  operacionEnfocada: 'asistencias'|'reservas'|'ventas'|null = null;

  /** No deja índices nulos en la plantilla estricta de Angular. */
  get ingresoHoverDato(): {mes:string,total:number}|null {
    if(this.ingresoEnfocado===null)return null;
    return this.ingresosMensualesDashboard()[this.ingresoEnfocado]||null;
  }

  get puntoIngresoHover(): {x:number,y:number}|null {
    if(this.ingresoEnfocado===null)return null;
    return this.puntosIngresosDashboard()[this.ingresoEnfocado]||null;
  }

  /** Cada punto procede de Laravel; jamás genera números de ejemplo. */
  resaltarIngresoConMouse(event: MouseEvent): void {
    const svg=event.currentTarget as SVGSVGElement|null;
    const rect=svg?.getBoundingClientRect();
    const largo=this.ingresosMensualesDashboard().length;
    if(!rect?.width || !largo) return;
    const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
    const indice=Math.round(((x*720-50)/637)*Math.max(0,largo-1));
    this.ingresoEnfocado=Math.max(0,Math.min(largo-1,indice));
  }

  posicionTooltipIngresoX(): number {
    if(this.ingresoEnfocado===null) return 50;
    const p=this.puntosIngresosDashboard()[this.ingresoEnfocado];
    return p ? Math.max(17,Math.min(83,p.x/720*100)) : 50;
  }

  posicionTooltipIngresoY(): number {
    if(this.ingresoEnfocado===null) return 35;
    const p=this.puntosIngresosDashboard()[this.ingresoEnfocado];
    return p ? Math.max(34,Math.min(88,p.y/245*100)) : 35;
  }

  cantidadActividadOperativa(tipo:'asistencias'|'reservas'|'ventas'):number{
    const valor=tipo==='asistencias' ? this.dashboard?.asistencias?.hoy :
      tipo==='reservas' ? this.dashboard?.reservas?.hoy :
      this.dashboard?.ventas?.hoy_cantidad;
    return Number.isFinite(Number(valor)) ? Math.max(0,Number(valor)) : 0;
  }

  etiquetaActividadOperativa(tipo:'asistencias'|'reservas'|'ventas'):string{
    return tipo==='asistencias' ? 'asistencias' : tipo==='reservas' ? 'reservas' : 'ventas';
  }

  tipoIngresoDashboard: 'total'|'membresias'|'ventas' = 'total';
  modoDashboard: 'claro'|'oscuro' = 'claro';
  densidadDashboard: 'normal'|'compacta' = 'normal';
  acentoDashboard: 'plomo' = 'plomo';
  personalizadorAbierto = false;
  avisosAbiertos = false;
  perfilAbiertoMantis = false;
  busquedaAbierta = false;

  get nombreIngresoSeleccionado():string{
    return this.tipoIngresoDashboard==='ventas' ? 'Ventas' : this.tipoIngresoDashboard==='membresias' ? 'Membresías' : 'Total';
  }

  totalIngresoMesSeleccionado():number{
    const ingreso=this.dashboard?.ingresos || {};
    const valor=this.tipoIngresoDashboard==='ventas'
      ? ingreso.ventas_mes : this.tipoIngresoDashboard==='membresias'
        ? ingreso.membresias_mes : ingreso.total_mes;
    return Number.isFinite(Number(valor)) ? Number(valor) : 0;
  }

  ingresosMensualesDashboard(): {mes:string,total:number}[]{
    const datos=this.dashboard?.tendencias?.ingresos_6_meses;
    if(!Array.isArray(datos)) return [];
    return datos.slice(-6).map((item:any)=>({
      mes:String(item?.mes||'Mes'),
      total:Math.max(0,Number(item?.[this.tipoIngresoDashboard])||0)
    }));
  }

  /** El buscador y la tecla Enter comparten una misma lista de destinos reales. */
  private textoBusqueda(texto:string):string{
    return String(texto||'').toLocaleLowerCase('es-PE')
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ');
  }

  get accesosRapidosDashboard():Array<{id:string,nombre:string}>{
    const q=this.textoBusqueda(this.busquedaAdmin);
    if(!q) return [];
    const alias:Record<string,string[]> = {
      clientes:['socio','socios','cliente','matricular','nuevo socio','registrar socio'],
      asistencias:['asistencia','entrada','salida','control de acceso'],
      reservas:['reservar','agenda','sesion','sesiones'],
      pagos:['cobrar','cobro','mensualidad','pago'],
      productos:['fotografia producto','foto producto'],
      inventario:['stock','existencias','almacen'],
      ventas:['vender','venta','punto de venta'],
      'reportes-admin':['reporte','reportes','estadistica','graficos'],
      configuracion:['ajustes','sistema'],
      membresias:['membresia','membresias','planes contratados'],
      renovaciones:['vencimientos','renovar'],
      rutinas:['entrenamiento','ejercicios']
    };
    const modulos=[...this.accesosDirectosAdmin,
      ...this.menuPrincipal.flatMap(grupo=>grupo.items)];
    const vistos=new Set<string>();
    return modulos
      .filter(item=>{if(vistos.has(item.id))return false; vistos.add(item.id);return true;})
      .map(item=>{
        const nombre=this.textoBusqueda(item.nombre);
        const id=this.textoBusqueda(item.id.replace(/-/g,' '));
        const claves=(alias[item.id]||[]).map(x=>this.textoBusqueda(x));
        let nivel=99;
        if(id===q || nombre===q || claves.some(x=>x===q))nivel=0;
        else if(nombre.startsWith(q)||id.startsWith(q))nivel=1;
        else if(nombre.split(' ').some(x=>x.startsWith(q)))nivel=2;
        else if(claves.some(x=>x.startsWith(q)))nivel=3;
        else if(nombre.includes(q)||id.includes(q))nivel=4;
        else if(claves.some(x=>x.includes(q)))nivel=5;
        return {id:item.id,nombre:item.nombre,nivel};
      })
      .filter(item=>item.nivel<99)
      .sort((a,b)=>a.nivel-b.nivel || a.nombre.localeCompare(b.nombre,'es'))
      .slice(0,6)
      .map(({id,nombre})=>({id,nombre}));
  }

  get alertasRapidasDashboard():Array<{id:string,nombre:string,cantidad:number,icono:string}>{
    const d=this.dashboard || {};
    return [
      {id:'renovaciones',nombre:'Membresías por vencer',cantidad:Number(d?.membresias?.por_vencer_7_dias||0),icono:'◷'},
      {id:'pagos',nombre:'Pagos pendientes',cantidad:Number(d?.membresias?.pagos_pendientes||0),icono:'S/'},
      {id:'inventario',nombre:'Stock bajo',cantidad:Number(d?.inventario?.productos_stock_bajo||0),icono:'▣'},
      {id:'comunicacion',nombre:'Comentarios pendientes',cantidad:Number(d?.alertas?.opiniones_pendientes||0),icono:'★'}
    ].filter(aviso=>aviso.cantidad>0);
  }

  cerrarMenusMantis():void{
    this.busquedaAbierta=false;
    this.avisosAbiertos=false;
    this.perfilAbiertoMantis=false;
  }

  abrirBuscadorMantis():void{
    this.cerrarMenusMantis();
    this.busquedaAbierta=true;
  }

  /** Consulta confirmaciones reales de MySQL, no solicitudes ni checkouts iniciados. */
  cargarNotificacionesPagosConfirmados():void {
    if(this.pagosAvisosCargando)return;
    this.pagosAvisosCargando=true;
    forkJoin({
      membresias:this.api.pagos().pipe(timeout(20000),catchError(()=>of(null))),
      ventas:this.api.ventas().pipe(timeout(20000),catchError(()=>of(null)))
    }).subscribe({
      next:({membresias,ventas}:any)=>{
        this.pagosAvisosCargando=false;
        const anteriores=this.notificacionesPagosRealizados;
        const membresiasPagadas=Array.isArray(membresias)
          ? membresias.filter((p:any)=>p?.estado_pago==='Completado' && Number(p?.id_pago)>0)
            .map((p:any)=>({
              id:'m-'+p.id_pago,
              cliente:this.clientePago(p)==='-' ? 'Cliente' : this.clientePago(p),
              concepto:'Membresía · '+this.planPago(p),
              monto:Number(p.monto)||0,
              fecha:String(p.fecha_pago||''),
              destino:'pagos'
            }))
          : anteriores.filter(x=>x.id.startsWith('m-'));
        const ventasRegistradas=Array.isArray(ventas)
          ? ventas.filter((v:any)=>v?.estado==='Registrado' && Number(v?.id_venta)>0)
            .map((v:any)=>({
              id:'v-'+v.id_venta,
              cliente:this.nombreCliente(v.cliente)==='-' ? 'Cliente' : this.nombreCliente(v.cliente),
              concepto:'Compra de productos',
              monto:Number(v.total)||0,
              fecha:String(v.fecha_venta||''),
              destino:'comunicacion'
            }))
          : anteriores.filter(x=>x.id.startsWith('v-'));
        this.notificacionesPagosRealizados=[...membresiasPagadas,...ventasRegistradas]
          .filter(x=>x.monto>0 && x.fecha)
          .sort((a,b)=>new Date(b.fecha).getTime()-new Date(a.fecha).getTime())
          .slice(0,12);
      },
      error:()=>{this.pagosAvisosCargando=false;}
    });
  }

  get pagosConfirmadosSinLeer():number {
    return this.notificacionesPagosRealizados.filter(x=>!this.pagosNotificadosVistos.has(x.id)).length;
  }

  marcarPagosConfirmadosVistos():void {
    this.notificacionesPagosRealizados.forEach(x=>this.pagosNotificadosVistos.add(x.id));
    try{localStorage.setItem(this.pagosAvisosClave,JSON.stringify([...this.pagosNotificadosVistos].slice(-150)));}
    catch{/* La lista de avisos sigue visible en esta sesión. */}
  }

  alternarAlertasMantis():void{
    const abierto=!this.avisosAbiertos;
    this.cerrarMenusMantis();
    this.avisosAbiertos=abierto;
    if(abierto)this.marcarPagosConfirmadosVistos();
  }

  alternarPerfilMantis():void{
    const abierto=!this.perfilAbiertoMantis;
    this.cerrarMenusMantis();
    this.perfilAbiertoMantis=abierto;
  }

  abrirPersonalizadorMantis():void{
    this.cerrarMenusMantis();
    this.personalizadorAbierto=true;
  }

  irAAccesoRapido(id:string):void{
    this.cerrarMenusMantis();
    this.cambiarSegcion(id);
    this.busquedaAdmin='';
  }

  guardarAparienciaMantis(tipo:'tema'|'color'|'densidad',valor:string):void{
    if(tipo==='tema' && (valor==='claro'||valor==='oscuro')) this.modoDashboard=valor;
    if(tipo==='color' && valor==='plomo') this.acentoDashboard='plomo';
    if(tipo==='densidad' && (valor==='normal'||valor==='compacta')) this.densidadDashboard=valor;
    try{
      localStorage.setItem('mallqui_mantis_tema',this.modoDashboard);
      localStorage.setItem('mallqui_mantis_color',this.acentoDashboard);
      localStorage.setItem('mallqui_mantis_densidad',this.densidadDashboard);
    }catch{}
  }

  @HostListener('document:keydown.escape')
  cerrarControlesConEscape():void{
    if(this.vistaMovilAdmin) this.sidebarCerrado = true;
    this.cerrarMenuReserva();
    this.cerrarMenusMantis();
    this.personalizadorAbierto=false;
    this.auditoriaDetalle=null;
  }

  restablecerAparienciaMantis():void{
    this.guardarAparienciaMantis('tema','claro');
    this.guardarAparienciaMantis('color','plomo');
    this.guardarAparienciaMantis('densidad','normal');
    this.sidebarCerrado=this.vistaMovilAdmin;
    try{localStorage.setItem('mallqui_admin_sidebar_closed',this.sidebarCerrado?'1':'0');}catch{}
  }

  maxIngresoGrafico():number{
    const valores=this.ingresosMensualesDashboard().map(m=>m.total);
    return Math.max(0,...valores);
  }

  puntosIngresosDashboard(): {x:number,y:number}[]{
    const datos=this.ingresosMensualesDashboard();
    const max=Math.max(1,...datos.map(m=>m.total));
    return datos.map((m,i)=>({
      x:50+(datos.length>1 ? 637*i/(datos.length-1) : 0),
      y:207-(m.total/max)*150
    }));
  }

  lineaIngresosDashboard():string{
    return this.puntosIngresosDashboard()
      .map(p=>p.x.toFixed(2)+','+p.y.toFixed(2))
      .join(' ');
  }

  areaIngresosDashboard():string{
    const puntos=this.puntosIngresosDashboard();
    if(!puntos.length) return '';
    return 'M'+puntos[0].x.toFixed(2)+' 207 L'
      +puntos.map(p=>p.x.toFixed(2)+' '+p.y.toFixed(2)).join(' L')
      +' L'+puntos[puntos.length-1].x.toFixed(2)+' 207 Z';
  }

  progresoSemanal():number{
    const total=(this.dashboard?.tendencias?.asistencias_7_dias||[])
      .reduce((sum:number,x:any)=>sum+Number(x?.total||0),0);
    const objetivo=35;
    return Math.max(0,Math.min(100,Math.round((total/objetivo)*100)));
  }

  /** Altura relativa basada exclusivamente en el histórico devuelto por Laravel. */
  alturaIngresoKpi(valor:any):number{
    const valores=this.ingresosMensualesDashboard().map(item=>Number(item.total)||0);
    if(!valores.length) return 0;
    const max=Math.max(1,...valores);
    const dato=Math.max(0,Number(valor)||0);
    return Math.min(100,(dato/max)*100);
  }

  destinoActividadDashboard(tipo:any):string{
    const valor=String(tipo||'').toLowerCase();
    if(valor.includes('reserva')) return 'reservas';
    if(valor.includes('pago')) return 'pagos';
    if(valor.includes('venta')||valor.includes('producto')) return 'ventas';
    if(valor.includes('rutina')) return 'rutinas';
    if(valor.includes('asistencia')) return 'asistencias';
    if(valor.includes('soporte')||valor.includes('consulta')) return 'soporte';
    if(valor.includes('membresia')||valor.includes('membresía')) return 'membresias';
    return 'reportes-admin';
  }

  iconoActividadDashboard(tipo:any):string{
    const ruta=this.destinoActividadDashboard(tipo);
    if(ruta==='reservas') return '◫';
    if(ruta==='pagos'||ruta==='ventas') return 'S/';
    if(ruta==='rutinas') return '✦';
    if(ruta==='asistencias') return '✓';
    if(ruta==='soporte') return '✉';
    if(ruta==='membresias') return '♙';
    return '▥';
  }

  alturaAsistenciaSemana(total:any):number{
    const datos=this.diasActividadDashboard().map((x:any)=>Number(x?.total||0));
    const max=Math.max(1,...datos);
    const valor=Math.max(0,Number(total||0));
    return valor<=0 ? 0 : Math.max(0,Math.min(100,(valor/max)*100));
  }

  exportarDashboardCsv():void{
    if(!this.dashboard){
      this.error='Primero carga el resumen del dashboard. No se exportarán indicadores sin datos.';
      return;
    }
    const d=this.dashboard;
    const filas:any[][]=[
      ['MALLQUI GYM','RESUMEN DEL DASHBOARD'],
      ['Fecha',d?.periodo?.fecha||new Date().toLocaleDateString('es-PE')],
      ['Indicador','Valor'],
      ['Socios registrados',d?.clientes?.total??0],
      ['Socios activos',d?.clientes?.activos??0],
      ['Socios nuevos del mes',d?.clientes?.nuevos_mes??0],
      ['Membresías activas',d?.membresias?.activas??0],
      ['Membresías por vencer',d?.membresias?.por_vencer_7_dias??0],
      ['Personas dentro del gym',d?.asistencias?.dentro_ahora??0],
      ['Asistencias de hoy',d?.asistencias?.hoy??0],
      ['Reservas de hoy',d?.reservas?.hoy??0],
      ['Ventas de hoy',d?.ventas?.hoy_cantidad??0],
      ['Total vendido hoy',d?.ventas?.hoy_total??0],
      ['Ingresos del mes',d?.ingresos?.total_mes??0],
      ['Gastos del mes',d?.gastos?.total_mes??0],
      ['Utilidad neta',d?.utilidad?.total_mes??0],
      ['Clases activas',d?.operacion?.clases_activas??0],
      ['Rutinas activas',d?.operacion?.rutinas_activas??0],
      ['Entrenadores activos',d?.operacion?.entrenadores_activos??0],
      ['Stock bajo',d?.inventario?.productos_stock_bajo??0],
      ['Pendientes totales',d?.alertas?.total??0]
    ];
    const csv=filas.map(f=>f.map((v:any)=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');
    const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;
    a.download='dashboard-mallqui-gym-'+this.fechaLocalHoy()+'.csv';
    a.style.display='none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),0);
    this.ok('Resumen del dashboard exportado');
  }

  imprimirDashboard():void{
    window.print();
  }

  reintentarDashboard():void{
    this.dashboardError='';
    this.actualizarDashboardCompleto();
  }

  /**
   * Un 0 significa "sin movimientos" solamente cuando existe la fuente.
   * Si falta la tabla en el MySQL local, se muestra "—" en lugar de inventar
   * que las reservas, asistencias o cobros están funcionando.
   */
  fuenteKpiDisponible(tipo:'socios'|'reservas'|'asistencias'|'ingresos'):boolean {
    if(!this.dashboard) return false;
    const tablas=this.dashboard?.fuente?.tablas_detectadas;
    if(!Array.isArray(tablas)) return true; // Compatibilidad con API de versiones anteriores.
    const disponibles=new Set(tablas.map((tabla:any)=>String(tabla).toLowerCase()));
    const candidatos:Record<string,string[]>={
      socios:['clientes','socios','app_clientes','app_socios'],
      reservas:['reservas','app_reservas'],
      asistencias:['asistencias','app_asistencias'],
      ingresos:['pagos_membresia','pagos','app_pagos_membresia','app_pagos','ventas','app_ventas']
    };
    return candidatos[tipo].some(nombre=>disponibles.has(nombre));
  }

  get clientesActivos(): number {
    return this.clientes.filter((c:any)=>c.estado==='Activo').length;
  }

  get clientesInactivos(): number {
    return this.clientes.filter((c:any)=>c.estado!=='Activo').length;
  }

  /** Tarjetas de Usuarios: todos los campos se calculan a partir de datos reales. */
  get guUsuariosInactivos():number {
    return this.clientes.filter((c:any)=>String(c?.estado||'').toLowerCase()==='inactivo').length;
  }
  get guUsuariosSuspendidos():number {
    return this.clientes.filter((c:any)=>this.guUsuarioSuspendido(c)).length;
  }
  guUsuarioSuspendido(c:any):boolean {
    return String(c?.estado||'').toLowerCase()==='suspendido';
  }
  guFechaMiembro(c:any):string {
    const d=String(c?.fecha_registro||'').slice(0,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return 'fecha no registrada';
    const [year,month,day]=d.split('-').map(Number);
    const result=new Date(year,month-1,day);
    return Number.isNaN(result.getTime())?'fecha no registrada':
      new Intl.DateTimeFormat('es-PE',{day:'2-digit',month:'short',year:'numeric'}).format(result);
  }
  guUltimaActividad(c:any):string {
    const value=String(c?.ultima_actividad||c?.ultimo_acceso||'').trim();
    if(!value)return 'Última actividad: No registrada';
    return 'Última actividad: '+this.fechaCortaLegible(value);
  }
  guMembresiaSocio(c:any):string {
    const id=Number(c?.id_cliente||0);
    const rows=this.membresiasCliente.filter((m:any)=>Number(m?.id_cliente)===id);
    if(!rows.length)return '';
    const activo=(m:any)=>['activo','activa','vigente'].includes(String(m?.estado||'').toLowerCase());
    const ordenadas=[...rows].sort((a:any,b:any)=>String(b?.fecha_fin||b?.fecha_inicio||'').localeCompare(String(a?.fecha_fin||a?.fecha_inicio||'')));
    const m=ordenadas.find(activo)||ordenadas[0];
    const plan=m?.membresia?.nombre||this.membresiasDisponibles.find((p:any)=>Number(p?.id_membresia)===Number(m?.id_membresia))?.nombre;
    return plan ? String(plan) : '';
  }
  guTipoMembresia(nombre:string):'premium'|'vip'|'normal' {
    const value=nombre.toLowerCase();
    return value.includes('vip') ? 'vip' : value.includes('premium')?'premium':'normal';
  }
  guActualizarNombreCompleto():void {
    const partes=this.guNombreCompleto.trim().split(/\s+/).filter(Boolean);
    const apellidos=partes.length>=4?2:partes.length>=2?1:0;
    const corte=Math.max(1,partes.length-apellidos);
    this.clienteForm.nombres=partes.slice(0,corte).join(' ');
    this.clienteForm.apellidos=partes.slice(corte).join(' ');
  }

  inicialesCliente(c:any): string {
    const nombres=String(c?.nombres||'').trim();
    const apellidos=String(c?.apellidos||'').trim();
    return ((nombres.charAt(0)||'C')+(apellidos.charAt(0)||'')).toUpperCase();
  }

  clientesFiltrosAbiertos = false;
  clienteMenuAbiertoId: number | null = null;
  clienteDesactivarId: number | null = null;
  clienteDesactivando = false;


  /** Catálogo GymDash derivado exclusivamente de los ejercicios guardados en MySQL. */
  gdEjerciciosBusqueda='';
  gdEjerciciosRutinaSeleccionadaId=0;
  gdRutinasBusqueda='';

  gdEjercicioMenuId:number|null=null;
  gdRutinaMenuId:number|null=null;
  gdEjercicioFormularioAbierto=false;
  gdEjercicioEditandoId=0;
  gdEjercicioGuardando=false;
  gdEjercicioError='';
  gdEjercicioArchivoVideo:File|null=null;
  gdEjercicioArchivoImagen:File|null=null;
  gdEjercicioForm:any=this.gdEjercicioVacio();
  gdRutinaFormularioAbierto=false;
  gdRutinaGuardando=false;
  gdRutinaForm:any=this.gdRutinaVacia();

  private gdEjercicioVacio():any {
    return {id_rutina:0,ejercicio:'',descripcion:'',categoria:'Cardio',dificultad:'Principiante',
      grupos_musculares:'',duracion_min:3,series:3,repeticiones:12,video_url:'',imagen_url:'',
      descanso_segundos:60,peso_recomendado:null,observaciones:'',zona:'',equipo:''};
  }
  private gdRutinaVacia():any {
    return {id_cliente:0,id_entrenador:0,nombre_rutina:'',objetivo:'',
      descripcion:'',fecha_inicio:'',estado:'Inactivo',
      duracion_min:null,ejercicios_previstos:null,categoria:'',
      dificultad:'',video_url:''};
  }
  get gdEjercicios():any[] {
    return (this.rutinas||[]).flatMap((r:any)=>
      (Array.isArray(r?.detalles)?r.detalles:[]).map((d:any)=>({
        ...d, id_rutina:Number(r.id_rutina),nombre_rutina:String(r.nombre_rutina||''),
        nombre_socio:this.nombreCliente(r.cliente),estado_rutina:String(r.estado||''),
        completado:Array.isArray(r.ejercicios_completados_ids) &&
          r.ejercicios_completados_ids.some((id:any)=>Number(id)===Number(d.id_detalle_rutina))
      })));
  }
  get gdEjerciciosConEquipo():number {
    return this.gdEjercicios.filter(e=>String(e.equipo||'').trim()).length;
  }
  get gdTiposEjercicios():number {
    return new Set(this.gdEjercicios.map(e=>String(e.ejercicio||'').trim().toLowerCase())
      .filter(Boolean)).size;
  }
  get gdRutinasActivas():number {
    return this.rutinas.filter((r:any)=>r.estado==='Activo').length;
  }
  get gdRutinasBorradores():number {
    return this.rutinas.filter((r:any)=>r.estado==='Inactivo').length;
  }
  get gdRutinasFinalizadas():number {
    return this.rutinas.filter((r:any)=>r.estado==='Finalizado').length;
  }
  get gdEjerciciosVisibles():any[] {
    const q=this.gdEjerciciosBusqueda.trim().toLocaleLowerCase('es');
    return this.gdEjercicios.filter(e=>
      (!this.gdEjerciciosRutinaSeleccionadaId ||
        Number(e.id_rutina)===this.gdEjerciciosRutinaSeleccionadaId)
      && (!q || [e.ejercicio,e.nombre_rutina,e.zona,e.equipo,e.observaciones,e.nombre_socio]
        .map(v=>String(v||'')).join(' ').toLocaleLowerCase('es').includes(q)));
  }
  get gdRutinasVisibles():any[] {
    const q=this.gdRutinasBusqueda.trim().toLocaleLowerCase('es');
    return this.rutinas.filter((r:any)=>!q ||
      [r.nombre_rutina,r.objetivo,r.estado,this.nombreCliente(r.cliente),
        r.entrenador?.nombres,r.entrenador?.apellidos].map(v=>String(v||''))
       .join(' ').toLocaleLowerCase('es').includes(q));
  }
  /** Diseño GymDash: clasificación sólo a partir de datos que constan en una rutina. */
  gdRutinaCategoria(r:any):string {
    const base=String(r?.categoria||'').trim();
    if(['Cardio','Fuerza','Flexibilidad','Funcional','Mixto'].includes(base))return base;
    const t=[r?.objetivo,r?.nombre_rutina,r?.descripcion].map(x=>String(x||'').toLowerCase()).join(' ');
    if(/cardio|aer[oó]bico|p[eé]rdida de peso|hiit|correr/.test(t))return 'Cardio';
    if(/fuerza|muscula|pesas|hipertrofia|masa muscular/.test(t))return 'Fuerza';
    if(/flexib|yoga|estiramiento|movilidad/.test(t))return 'Flexibilidad';
    if(/funcional|circuito/.test(t))return 'Funcional';
    return 'General';
  }
  gdColorCategoria(r:any):string {
    const c=this.gdRutinaCategoria(r);
    return 'gf-tag gf-category-'+(c==='Cardio'?'cardio':c==='Fuerza'?'fuerza':c==='Flexibilidad'?'flexibilidad':c==='Funcional'?'funcional':'general');
  }
  gdColorDificultad(r:any):string {
    const c=String(r?.dificultad||'');
    return 'gf-tag gf-level-'+(c==='Principiante'?'beginner':c==='Intermedio'?'intermediate':c==='Avanzado'?'advanced':'unknown');
  }
  gdRutinaVideoDirecto(r:any):boolean {
    const u=String(r?.video_url||'').trim().toLowerCase();
    const esHttp=u.startsWith('https://')||u.startsWith('http://');
    const ruta=u.split(/[?#]/)[0];
    return esHttp && ['.mp4','.webm','.ogg'].some(ext=>ruta.endsWith(ext));
  }
  get gdResumenRutinasPorCategoria():{nombre:string;clase:string;total:number}[] {
    return [
      {nombre:'Cardio',clase:'cardio',total:this.rutinas.filter((r:any)=>this.gdRutinaCategoria(r)==='Cardio').length},
      {nombre:'Fuerza',clase:'fuerza',total:this.rutinas.filter((r:any)=>this.gdRutinaCategoria(r)==='Fuerza').length},
      {nombre:'Flexibilidad',clase:'flexibilidad',total:this.rutinas.filter((r:any)=>this.gdRutinaCategoria(r)==='Flexibilidad').length},
      {nombre:'Funcional',clase:'funcional',total:this.rutinas.filter((r:any)=>this.gdRutinaCategoria(r)==='Funcional').length}
    ];
  }

  gdNuevoEjercicio():void {
    this.gdEjercicioEditandoId=0;
    this.gdEjercicioForm=this.gdEjercicioVacio();
    this.gdEjercicioError='';
    this.gdEjercicioArchivoVideo=null;
    this.gdEjercicioArchivoImagen=null;
    const seleccionada=this.rutinas.find((r:any)=>
      Number(r.id_rutina)===this.gdEjerciciosRutinaSeleccionadaId &&
      r.estado!=='Finalizado');
    if(seleccionada)this.gdEjercicioForm.id_rutina=Number(seleccionada.id_rutina);
    this.gdEjercicioFormularioAbierto=true;
    this.gdEjercicioMenuId=null;
  }
  gdEditarEjercicio(e:any):void {
    if(e.estado_rutina==='Finalizado'){
      this.error='Una rutina finalizada conserva su historial. No es posible editar sus ejercicios.';
      return;
    }
    this.gdEjercicioEditandoId=Number(e.id_detalle_rutina||0);
    this.gdEjercicioForm={id_rutina:Number(e.id_rutina),
      ejercicio:String(e.ejercicio||''),series:Number(e.series||3),
      repeticiones:Number(e.repeticiones||12),
      descanso_segundos:e.descanso_segundos??60,peso_recomendado:e.peso_recomendado,
      observaciones:e.observaciones||'',zona:e.zona||'',equipo:e.equipo||'',
      descripcion:e.descripcion||e.observaciones||'',categoria:e.categoria||'Cardio',
      dificultad:e.dificultad||'Principiante',grupos_musculares:e.grupos_musculares||e.zona||'',
      duracion_min:Number(e.duracion_min||3),video_url:e.video_url||'',imagen_url:e.imagen_url||''};
    this.gdEjercicioError='';
    this.gdEjercicioArchivoVideo=null;
    this.gdEjercicioArchivoImagen=null;
    this.gdEjercicioFormularioAbierto=true;
    this.gdEjercicioMenuId=null;
  }
  gdCerrarEjercicio():void {
    if(this.gdEjercicioGuardando)return;
    this.gdEjercicioFormularioAbierto=false;
    this.gdEjercicioError='';
    this.gdEjercicioArchivoVideo=null;
    this.gdEjercicioArchivoImagen=null;
  }
  gdSeleccionarArchivoEjercicio(event:Event,tipo:'video'|'imagen'):void {
    const input=event.target as HTMLInputElement;
    const archivo=input.files?.[0]||null;
    if(!archivo)return;
    const esVideo=tipo==='video';
    const extension=(archivo.name.split('.').pop()||'').toLowerCase();
    const permitidas=esVideo?['mp4','mov','avi','webm']:['jpg','jpeg','png','webp'];
    const max=esVideo?50*1024*1024:5*1024*1024;
    if(!permitidas.includes(extension)||archivo.size>max||archivo.size===0){
      this.gdEjercicioError=esVideo
        ? 'El video debe ser MP4, MOV, AVI o WEBM y no superar 50 MB.'
        : 'La imagen debe ser JPG, PNG o WEBP y no superar 5 MB.';
      input.value='';
      return;
    }
    this.gdEjercicioError='';
    if(esVideo)this.gdEjercicioArchivoVideo=archivo;
    else this.gdEjercicioArchivoImagen=archivo;
  }
  /** Notificar a las pestañas Entrenador que hay datos nuevos en MySQL. */
  private gdNotificarRutinasActualizadas():void {
    if(typeof window==='undefined')return;
    try { window.localStorage.setItem('mallqui-gym-rutinas-sync',String(Date.now())); }
    catch { /* La actualización por consulta periódica sigue disponible. */ }
  }
  gdGuardarEjercicio():void {
    if(this.gdEjercicioGuardando)return;
    this.gdEjercicioError='';
    const d={...this.gdEjercicioForm,
      id_rutina:Number(this.gdEjercicioForm.id_rutina),
      ejercicio:String(this.gdEjercicioForm.ejercicio||'').trim(),
      descripcion:String(this.gdEjercicioForm.descripcion||'').trim(),
      categoria:String(this.gdEjercicioForm.categoria||'').trim(),
      dificultad:String(this.gdEjercicioForm.dificultad||'').trim(),
      grupos_musculares:String(this.gdEjercicioForm.grupos_musculares||'').trim(),
      equipo:String(this.gdEjercicioForm.equipo||'').trim(),
      duracion_min:Number(this.gdEjercicioForm.duracion_min),
      series:Number(this.gdEjercicioForm.series),
      repeticiones:Number(this.gdEjercicioForm.repeticiones)};
    d.zona=d.grupos_musculares.split(',')[0].trim().slice(0,30)||d.categoria;
    const rutina=this.rutinas.find((r:any)=>Number(r.id_rutina)===d.id_rutina);
    const ejercicioOriginal=this.gdEjercicioEditandoId
      ?this.gdEjercicios.find((e:any)=>Number(e.id_detalle_rutina)===this.gdEjercicioEditandoId)
      :null;
    if(!rutina||rutina.estado==='Finalizado'
       ||(this.gdEjercicioEditandoId&&(!ejercicioOriginal||
           Number(ejercicioOriginal.id_rutina)!==d.id_rutina))
       ||!d.ejercicio||!d.descripcion||!d.equipo
       ||!['Cardio','Fuerza','Flexibilidad','Funcional','Mixto'].includes(d.categoria)
       ||!['Principiante','Intermedio','Avanzado'].includes(d.dificultad)
       ||d.ejercicio.length>150||d.descripcion.length>1000||d.equipo.length>120
       ||d.grupos_musculares.length>200||!Number.isInteger(d.duracion_min)
       ||d.duracion_min<1||d.duracion_min>240
       ||!Number.isInteger(d.series)||d.series<1||d.series>20
       ||!Number.isInteger(d.repeticiones)||d.repeticiones<1||d.repeticiones>200){
      this.gdEjercicioError='Completa los campos obligatorios y selecciona una rutina editable. Revisa duración, series y repeticiones.';
      return;
    }
    this.gdEjercicioGuardando=true;
    const video$=this.gdEjercicioArchivoVideo
      ?this.api.subirMediaEjercicio('video',this.gdEjercicioArchivoVideo)
      :of(null);
    const imagen$=this.gdEjercicioArchivoImagen
      ?this.api.subirMediaEjercicio('imagen',this.gdEjercicioArchivoImagen)
      :of(null);
    forkJoin({video:video$,imagen:imagen$}).pipe(switchMap((medios:any)=>{
      d.video_url=String(medios.video?.url||d.video_url||'');
      d.imagen_url=String(medios.imagen?.url||d.imagen_url||'');
      return this.gdEjercicioEditandoId
        ?this.api.actualizarDetalleRutina(this.gdEjercicioEditandoId,d)
        :this.api.crearDetalleRutina(d);
    })).subscribe({
      next:()=>{
        this.gdEjercicioGuardando=false;
        this.gdCerrarEjercicio();
        this.gdEjercicioEditandoId=0;
        this.cargarRutinas();
        this.gdNotificarRutinasActualizadas();
        this.ok('Ejercicio guardado correctamente.');
      },
      error:(err:any)=>{
        this.gdEjercicioGuardando=false;
        this.mostrarError(err);
        this.gdEjercicioError=this.error||'No se pudo guardar el ejercicio. Verifica la API.';
        this.error='';
      }
    });
  }
  gdEliminarEjercicio(e:any):void {
    const id=Number(e.id_detalle_rutina||0);
    const rutina=this.rutinas.find((r:any)=>Number(r.id_rutina)===Number(e.id_rutina));
    if(!id||!rutina||rutina.estado==='Finalizado'){
      this.error='No puedes eliminar ejercicios de una rutina finalizada o que ya no existe.';
      return;
    }
    if(rutina.estado==='Activo' && (rutina.detalles?.length||0)<=1){
      this.error='Antes de eliminar el último ejercicio, agrega otro o finaliza la rutina.';
      return;
    }
    if(!confirm('¿Eliminar este ejercicio de la rutina?'))return;
    this.api.eliminarDetalleRutina(id).subscribe({
      next:()=>{this.gdEjercicioMenuId=null;this.cargarRutinas();this.gdNotificarRutinasActualizadas();this.ok('Ejercicio eliminado.');},
      error:(err:any)=>this.mostrarError(err)
    });
  }
  gdVolverARutinas():void {
    if(this.gdEjercicioGuardando)return;
    this.gdEjerciciosRutinaSeleccionadaId=0;
    this.gdEjerciciosBusqueda='';
    this.gdEjercicioMenuId=null;
    this.gdRutinasBusqueda='';
    this.cambiarSegcion('rutinas-gymdash');
  }
  gdAbrirEjerciciosRutina(r:any):void {
    const id=Number(r?.id_rutina||0);
    if(!this.rutinas.some((x:any)=>Number(x.id_rutina)===id)){
      this.error='La rutina no está disponible. Actualiza los datos.';
      return;
    }
    this.gdEjerciciosBusqueda='';
    this.gdEjerciciosRutinaSeleccionadaId=id;
    this.gdRutinaMenuId=null;
    this.cambiarSegcion('biblioteca-ejercicios');
  }
  gdNuevaRutina():void {
    this.error='';
    this.gdRutinaForm=this.gdRutinaVacia();
    this.gdRutinaFormularioAbierto=true;this.gdRutinaMenuId=null;
    this.cargarClientes();this.cargarEntrenadores();
  }
  gdGuardarRutina():void {
    if(this.gdRutinaGuardando)return;
    const d={...this.gdRutinaForm,
      id_cliente:Number(this.gdRutinaForm.id_cliente),
      id_entrenador:Number(this.gdRutinaForm.id_entrenador),
      nombre_rutina:String(this.gdRutinaForm.nombre_rutina||'').trim(),
      descripcion:String(this.gdRutinaForm.descripcion||'').trim(),
      duracion_min:Number(this.gdRutinaForm.duracion_min),
      ejercicios_previstos:Number(this.gdRutinaForm.ejercicios_previstos),
      categoria:String(this.gdRutinaForm.categoria||'').trim(),
      dificultad:String(this.gdRutinaForm.dificultad||'').trim(),
      video_url:String(this.gdRutinaForm.video_url||'').trim() || null,
      objetivo:String(this.gdRutinaForm.categoria||'')+' · '+String(this.gdRutinaForm.dificultad||''),
      estado:'Inactivo'};
    if(!this.clientes.some((c:any)=>Number(c.id_cliente)===d.id_cliente)||
       !this.entrenadores.some((e:any)=>Number(e.id_entrenador)===d.id_entrenador)||
       !d.nombre_rutina||!d.categoria||!d.dificultad||!/^\d{4}-\d{2}-\d{2}$/.test(String(d.fecha_inicio||'')) ||
       !Number.isInteger(d.duracion_min)||d.duracion_min<1||d.duracion_min>600||
       !Number.isInteger(d.ejercicios_previstos)||d.ejercicios_previstos<1||d.ejercicios_previstos>30){
      this.error='Completa todos los campos requeridos de la rutina antes de guardarla.';
      return;
    }
    this.gdRutinaGuardando=true;
    this.api.crearRutina(d).subscribe({next:()=>{
      this.gdRutinaGuardando=false;this.gdRutinaFormularioAbierto=false;
      this.cargarRutinas();this.gdNotificarRutinasActualizadas();
      this.ok('Borrador asignado al entrenador. Aparecerá en su pantalla de Rutinas para añadir ejercicios y publicarla.');
    },error:(err:any)=>{this.gdRutinaGuardando=false;this.mostrarError(err);}});
  }

  get clientesFiltrados(): any[] {
    const q=this.clientesBusqueda.trim().toLowerCase();
    return this.clientes.filter((c:any)=>{
      const coincideEstado=!this.clientesEstadoFiltro || c.estado===this.clientesEstadoFiltro;
      const texto=[c.dni,c.nombres,c.apellidos,c.correo,c.telefono].filter(Boolean).join(' ').toLowerCase();
      return coincideEstado && (!q || texto.includes(q));
    });
  }

  get clientesPaginasTotal(): number {
    return Math.max(1,Math.ceil(this.clientesFiltrados.length/this.clientesPorPagina));
  }

  get clientesPaginados(): any[] {
    const pagina=Math.min(Math.max(1,this.clientesPagina),this.clientesPaginasTotal);
    const inicio=(pagina-1)*this.clientesPorPagina;
    return this.clientesFiltrados.slice(inicio,inicio+this.clientesPorPagina);
  }

  get rutinasActivasDashboard(): any[] {
    return this.rutinas.filter((r:any)=>String(r?.estado||'Activo').toLowerCase()==='activo').slice(0,3);
  }

  get fechaDashboard(): string {
    return new Intl.DateTimeFormat('es-PE',{
      weekday:'long',day:'2-digit',month:'long',year:'numeric'
    }).format(new Date());
  }

  totalAlertasDashboard(): number {
    return this.alertasRapidasDashboard.reduce(
      (total, aviso) => total + aviso.cantidad, 0
    ) + this.pagosConfirmadosSinLeer;
  }

  get sistemaSincronizado(): boolean {
    return Boolean(this.estadoOperativoDashboard?.api)
      && Boolean(this.estadoOperativoDashboard?.database)
      && Boolean(this.estadoOperativoDashboard?.operativo)
      && !this.dashboardError
      && !!this.dashboard
      && this.erroresSincronizacion.length===0
      && this.ultimaActualizacionTs>0;
  }

  /** Los indicadores del inicio no deben quedar tapados por mantenimiento
   *  no bloqueante de columnas históricas. La incidencia permanece en
   *  Administración > Configuración y no se declara la BD verificada.
   */
  get mostrarAvisoOperativoInicio(): boolean {
    const soloMantenimiento = this.soloDatosLegacyPendientes
      && !!this.dashboard
      && !this.dashboardError
      && this.erroresSincronizacion.length === 0;
    return !!this.estadoOperativoDashboard
      && !this.sistemaSincronizado
      && !soloMantenimiento;
  }

  /** Distinguir alias antiguos de tablas realmente ausentes. */
  get soloDatosLegacyPendientes():boolean {
    const faltantes=this.estadoOperativoDashboard?.faltantes;
    return Array.isArray(faltantes) && faltantes.length>0
      && faltantes.every((item:string)=>String(item).startsWith('integridad:'));
  }

  /** Estado verdadero de la instalación; no confunde fallos de módulos con MySQL desconectado. */
  get estadoConexionDashboard(): string {
    if (this.actualizandoDatos && !this.estadoOperativoDashboard) return 'Comprobando conexión';
    if (!this.estadoOperativoDashboard?.api) return 'Estado del servicio pendiente';
    if (!this.estadoOperativoDashboard?.database) return 'MySQL sin conexión';
    if (!this.estadoOperativoDashboard?.operativo) return this.soloDatosLegacyPendientes ? 'Datos por sincronizar' : 'Esquema MySQL incompleto';
    if (this.dashboardError || !this.dashboard) return 'Indicadores no disponibles';
    if (this.erroresSincronizacion.length) return 'Módulos con errores';
    return 'Sistema conectado';
  }

  get mensajeSincronizacion(): string {
    const estado=this.estadoOperativoDashboard;
    const faltantes=Array.isArray(estado?.faltantes) ? estado.faltantes : [];
    if (this.actualizandoDatos && !estado) return 'Consultando Laravel y MySQL. No se muestran cifras hasta recibir respuesta.';
    if (!estado?.api) return 'No se recibió el estado del servicio a tiempo. Pulsa Actualizar para volver a consultar.';
    if (!estado?.database) return 'El servicio responde, pero no pudo acceder a la base de datos. Pulsa Actualizar para volver a consultar.';
    if (!estado?.operativo) {
      if(this.soloDatosLegacyPendientes){
        return 'MySQL funciona; hay identificadores o fechas antiguos de caja y ventas pendientes de sincronizar. Puedes corregirlos con respaldo previo.';
      }
      const muestra=faltantes.slice(0,2).join(', ');
      return 'MySQL responde, pero hay '+faltantes.length
        +' requisitos pendientes'+(muestra ? ': '+muestra : '')
        +'. Respalda la base y pulsa «Corregir y verificar» para revisarlos.';
    }
    if (this.dashboardError || !this.dashboard) return 'Laravel y MySQL responden, pero falló el resumen: '
      +(this.dashboardError || 'revisa el registro de errores de Laravel en BACKEND/storage/logs.');
    if (this.erroresSincronizacion.length) return 'Los datos principales responden. Fallaron estos módulos: '
      +this.erroresSincronizacion.join(', ')+'. Revisa sus rutas y permisos; no se han eliminado registros.';
    return 'Datos reales disponibles desde Laravel y MySQL. Los datos del instituto solo estarán aquí si se importó su base.';
  }

  actualizarDashboardCompleto(): void {
    if(this.actualizandoDatos) return;
    this.actualizandoDatos=true;
    this.dashboardCargando=!this.dashboard;
    this.dashboardRapidoCargando=!this.dashboard;
    this.dashboardRapidoError='';
    this.productosCargando=!this.productos.length;
    this.productosError='';
    this.error='';
    this.dashboardError='';
    const errores:string[]=[];

    // El resumen completo reúne gráficos, inventario y otras consultas
    // y puede tardar más de 20 s. Esta consulta independiente devuelve
    // indicadores y agenda reales en una sola consulta SQL principal.
    // No bloquea las otras operaciones ni muestra cifras ficticias.
    if (!this.dashboard) {
      this.api.dashboardRapido().pipe(timeout(35000)).subscribe({
        next: (rapido:any) => {
          this.dashboardRapidoCargando=false;
          if (this.dashboard) return; // Ya llegó el resumen completo.
          if (rapido?.clientes && rapido?.reservas && rapido?.membresias && rapido?.ingresos) {
            this.indicadoresRapidos=rapido;
            this.actividadRapida=Array.isArray(rapido.actividad)?rapido.actividad:null;
            this.eventosRapidos=Array.isArray(rapido.eventos)?rapido.eventos:null;
          }
        },
        error: () => {
          this.dashboardRapidoCargando=false;
          this.dashboardRapidoError='El resumen rápido no respondió; comprobando datos completos.';
        }
      });
    }

    // Mostrar cada dato al llegar, sin bloquear los gráficos hasta que respondan
    // otros doce módulos independientes. forkJoin conserva la validación global
    // una vez que se completan todas las consultas.
    const seguro=(nombre:string, observable:any, fallback:any)=>
      observable.pipe(
        timeout(90000),
        tap((valor:any)=>{
          if(nombre==='dashboard'){
            this.dashboard=valor || null;
            this.dashboardCargando=false;
            if (this.dashboard) {
              this.indicadoresRapidos=null;
              this.actividadRapida=null;
              this.eventosRapidos=null;
              this.dashboardRapidoCargando=false;
            }
          }
          if(nombre==='productos'){
            this.productos=Array.isArray(valor) ? valor : [];
            this.productosCargando=false;
          }
          // Mostrar actividad y próximas clases conforme llegan las respuestas,
          // sin bloquear los indicadores mientras terminan otros módulos.
          if(nombre==='reservas') this.reservas=Array.isArray(valor)?valor:[];
          if(nombre==='pagos') this.pagos=Array.isArray(valor)?valor:[];
          if(nombre==='clases') this.clases=Array.isArray(valor)?valor:[];
        }),
        catchError((e:any)=>{
          errores.push(nombre);
          if(nombre==='dashboard'){
            this.dashboard=null;
            this.dashboardCargando=false;
            this.dashboardError=e?.error?.mensaje ?? e?.error?.message ?? 'No se pudo cargar el resumen administrativo.';
          }
          if(nombre==='productos'){
            this.productosCargando=false;
            this.productosError='No se pudo consultar el catálogo de MySQL. Comprueba la conexión con Laravel.';
          }
          return of(fallback);
        })
      );

    // Dar prioridad al resumen. En Render gratuito, trece consultas
    // simultáneas retrasaban el KPI; cargar primero el único
    // endpoint imprescindible muestra resultados antes, sin cifras falsas.
    seguro('dashboard',this.api.dashboard(),null).pipe(
      switchMap((resumen:any)=>forkJoin({
      estado: seguro('estado del sistema',this.api.estadoOperativo(),{api:false,database:false,operativo:false,faltantes:[]}),
      dashboard: of(resumen),
      clientes: seguro('socios',this.api.clientes(),[]),
      planes: seguro('planes',this.api.membresiasDisponibles(),[]),
      membresias: seguro('membresías',this.api.clienteMembresias(),[]),
      pagos: seguro('pagos',this.api.pagos(),[]),
      productos: seguro('productos',this.api.productos(),[]),
      reservas: seguro('reservas',this.api.reservas(),[]),
      rutinas: seguro('rutinas',this.api.rutinas(),[]),
      asistencias: seguro('asistencias',this.api.asistencias(),[]),
      entrenadores: seguro('entrenador',this.api.entrenadores(),[]),
      clases: seguro('clases',this.api.clases(),[]),
      caja: seguro('caja',this.api.cajaActual(),{caja_abierta:false,caja:null})
      }))
    ).subscribe({
      next:(r:any)=>{
        this.estadoOperativoDashboard=r.estado;
        // Nunca conservar cifras antiguas tras una respuesta fallida del resumen.
        this.dashboard=r.dashboard || null;
        if (this.dashboard) {
          this.indicadoresRapidos=null;
          this.actividadRapida=null;
          this.eventosRapidos=null;
          this.dashboardRapidoCargando=false;
        }
        this.clientes=Array.isArray(r.clientes)?r.clientes:[];
        if (!['planes','membresias'].includes(this.seccion)) {
          this.planesMembresia=Array.isArray(r.planes)?r.planes:[];
          this.membresiasDisponibles=this.planesMembresia.filter((x:any)=>String(x?.estado||'').toLowerCase()==='activo');
        }
        if (this.seccion !== 'membresias') this.membresiasCliente=Array.isArray(r.membresias)?r.membresias:[];
        this.pagos=Array.isArray(r.pagos)?r.pagos:[];
        this.productos=Array.isArray(r.productos)?r.productos:[];
        this.reservas=Array.isArray(r.reservas)?r.reservas:[];
        this.rutinas=Array.isArray(r.rutinas)?r.rutinas:[];
        this.asistencias=Array.isArray(r.asistencias)?r.asistencias:[];
        this.entrenadores=Array.isArray(r.entrenadores)?r.entrenadores:[];
        this.clases=Array.isArray(r.clases)?r.clases:[];
        this.caja=r.caja;

        const principal=this.entrenadorPrincipalActivo;
        this.claseForm.id_entrenador=principal?.id_entrenador??null;
        this.rutinaForm.id_entrenador=principal?.id_entrenador??null;

        this.erroresSincronizacion=errores;
        this.dashboardCargando=false;
        this.productosCargando=false;
        this.actualizandoDatos=false;
        this.ultimaActualizacionTs=Date.now();
        this.ultimaActualizacion=new Date(this.ultimaActualizacionTs).toLocaleTimeString('es-PE');

        if(errores.length && !['planes','membresias'].includes(this.seccion)){
          this.error='No se pudieron sincronizar: '+errores.join(', ')+'.';
        }
        // Inicio muestra datos de MySQL sin iniciar reparaciones automáticas
        // de nombres, fotos o categorías de productos.
      },
      error:(e:any)=>{
        this.dashboardCargando=false;
        this.productosCargando=false;
        this.actualizandoDatos=false;
        this.erroresSincronizacion=['sincronización general'];
        this.dashboardError=e?.error?.mensaje ?? e?.error?.message ?? 'No se pudo sincronizar el dashboard.';
        this.mostrarError(e);
      }
    });
  }

  get membresiasPorVencerDashboard(): any[] {
    const datos=this.dashboard?.membresias?.detalle_por_vencer;
    return Array.isArray(datos) ? datos : [];
  }

  /** El API devuelve hasta ocho detalles, pero puede haber más vencimientos. */
  get totalMembresiasPorVencerDashboard(): number {
    const total=Number(this.dashboard?.membresias?.por_vencer_7_dias);
    const listado=this.membresiasPorVencerDashboard.length;
    return Number.isFinite(total) ? Math.max(0, listado, total) : listado;
  }

  abrirAlertasDashboard(): void {
    if(this.membresiasPorVencerDashboard.length || Number(this.dashboard?.membresias?.por_vencer_7_dias||0)>0){
      this.cambiarSegcion('comunicacion');
      return;
    }
    if(Number(this.dashboard?.alertas?.rutinas_pendientes||0)>0){
      this.cambiarSegcion('comunicacion');
      return;
    }
    if(Number(this.dashboard?.inventario?.productos_stock_bajo||0)>0){
      this.cambiarSegcion('inventario');
      return;
    }
    if(Number(this.dashboard?.alertas?.soporte_pendiente||0)>0){
      this.cambiarSegcion('comunicacion');
      return;
    }
    if(Number(this.dashboard?.alertas?.opiniones_pendientes||0)>0){
      this.cambiarSegcion('comunicacion');
      return;
    }
    if(Number(this.dashboard?.membresias?.pagos_pendientes||0)>0){
      this.cambiarSegcion('membresias');
      return;
    }
    this.cambiarSegcion('comunicacion');
  }

  cargarSeguimiento(): void {
    this.cargarClientes();
    this.cargarMembresias();
    this.cargarAsistencias();
    this.cargarRutinas();
    this.cargarDashboard();
  }

  private idClienteSeguimiento(valor:any): number {
    return Number(valor?.id_cliente ?? valor?.cliente?.id_cliente ?? valor?.cliente_id ?? 0);
  }

  membresiaSeguimiento(cliente:any): any {
    const id=Number(cliente?.id_cliente||0);
    const candidatas=this.membresiasCliente
      .filter((m:any)=>this.idClienteSeguimiento(m)===id)
      .sort((a:any,b:any)=>String(b?.fecha_fin||'').localeCompare(String(a?.fecha_fin||'')));
    return candidatas.find((m:any)=>String(m?.estado||'Activo').toLowerCase()==='activo') || candidatas[0] || null;
  }

  diasMembresiaSeguimiento(cliente:any): number|null {
    const fechaFin=this.membresiaSeguimiento(cliente)?.fecha_fin;
    if(!fechaFin) return null;
    const fin=new Date(String(fechaFin)+'T23:59:59');
    if(Number.isNaN(fin.getTime())) return null;
    const hoy=new Date();
    hoy.setHours(0,0,0,0);
    return Math.ceil((fin.getTime()-hoy.getTime())/86400000);
  }

  asistenciasClienteSeguimiento(cliente:any): number {
    const id=Number(cliente?.id_cliente||0);
    return this.asistencias.filter((a:any)=>this.idClienteSeguimiento(a)===id).length;
  }

  rutinasClienteSeguimiento(cliente:any): number {
    const id=Number(cliente?.id_cliente||0);
    return this.rutinas.filter((r:any)=>this.idClienteSeguimiento(r)===id && String(r?.estado||'Activo').toLowerCase()!=='inactivo').length;
  }

  esMembresiaPorVencer(cliente:any): boolean {
    const dias=this.diasMembresiaSeguimiento(cliente);
    return dias !== null && dias >= 0 && dias <= 7;
  }

  estadoSeguimiento(cliente:any): string {
    const m=this.membresiaSeguimiento(cliente);
    if(!m) return 'Sin membresía';
    const dias=this.diasMembresiaSeguimiento(cliente);
    if(dias!==null && dias<0) return 'Vencida';
    if(dias!==null && dias<=7) return 'Por vencer';
    return 'Al día';
  }

  renovarDesdeSeguimiento(cliente:any): void {
    this.cambiarSegcion('membresias');
    setTimeout(()=>{ this.membresiaForm.id_cliente=Number(cliente?.id_cliente||0); this.consultarEstadoMembresiaSocio(); },0);
  }

  get rutinasProgresoIncompletas(): boolean {
    const pendientes=this.progresoDatos?.faltantes;
    return Array.isArray(pendientes) && pendientes.some((item:any)=>
      String(item).startsWith('rutinas.') || String(item)==='tabla:rutinas'
    );
  }

  get medicionesProgresoIncompletas(): boolean {
    const pendientes=this.progresoDatos?.faltantes;
    return Array.isArray(pendientes) && pendientes.some((item:any)=>
      String(item).startsWith('progreso_medidas.') || String(item)==='tabla:progreso_medidas'
    );
  }

  cargarProgresoFisico(): void {
    this.progresoError='';
    this.progresoDatos=null;
    if(!this.progresoClienteId){ this.progresoCargando=false; return; }
    this.progresoCargando=true;
    this.api.progresoGym(Number(this.progresoClienteId)).pipe(timeout(12000)).subscribe({
      next:(r:any)=>{
        this.progresoCargando=false;
        this.progresoDatos=r;
      },
      error:e=>{
        this.progresoCargando=false;
        this.progresoError=e?.status===0
          ? 'Laravel no responde. Verifica que el servidor del puerto 8000 esté encendido.'
          : e?.error?.mensaje || 'No se pudo consultar el progreso real del socio en MySQL.';
        this.mostrarError(e);
      }
    });
  }

  guardarMedidaProgreso(): void {
    if(!this.progresoClienteId){ this.error='Selecciona un socio.'; return; }
    const payload={...this.medidaForm,socio_id:Number(this.progresoClienteId)};
    this.api.guardarMedidaGym(payload).subscribe({
      next:(r:any)=>{
        this.ok(r?.mensaje||'Medición registrada.');
        this.medidaForm={peso:null,grasa:null,cintura:null,brazo:null,fecha:this.fechaLocalHoy()};
        this.cargarProgresoFisico();
      },
      error:e=>this.mostrarError(e)
    });
  }

  eliminarMedidaProgreso(id:number): void {
    if(!id || !confirm('¿Eliminar esta medición?')) return;
    this.api.eliminarMedidaGym(id).subscribe({
      next:()=>{this.ok('Medición eliminada.');this.cargarProgresoFisico();},
      error:e=>this.mostrarError(e)
    });
  }

  cargarRenovaciones(): void {
    this.api.vencimientosWhatsappGym(Number(this.renovacionesDias||7)).subscribe({
      next:(r:any[])=>this.renovacionesLista=Array.isArray(r)?r:[],
      error:e=>{this.renovacionesLista=[];this.mostrarError(e);}
    });
  }

  get renovacionesConTelefono(): number {
    return this.renovacionesLista.filter((v:any)=>!!String(v?.telefono||'').trim()).length;
  }

  get renovacionesConWhatsapp(): number {
    // Solo contar personas a quienes realmente puede enviarse un aviso.
    return this.renovacionesLista.filter((v:any)=>
      !!String(v?.telefono||'').trim() && !!String(v?.whatsapp_api_key||'').trim()).length;
  }

  configurarWhatsapp(v:any): void {
    const key=prompt('Ingresa la API Key de WhatsApp para '+String(v?.nombre||'este socio')+':',String(v?.whatsapp_api_key||''));
    if(key===null) return;
    const limpia=key.trim();
    if(!limpia){this.error='La API Key no puede estar vacía.';return;}
    this.api.guardarWhatsappKeyGym(Number(v.id),limpia).subscribe({
      next:()=>{this.ok('WhatsApp configurado.');this.cargarRenovaciones();},
      error:e=>this.mostrarError(e)
    });
  }

  enviarAvisoWhatsapp(v:any): void {
    if(!String(v?.telefono||'').trim() || !String(v?.whatsapp_api_key||'').trim()){
      this.error='Para enviar un aviso, el socio necesita teléfono y WhatsApp configurado.';
      return;
    }
    if(!confirm('¿Enviar un aviso de vencimiento a '+String(v?.nombre||'este socio')+' por WhatsApp?'))return;
    this.api.enviarWhatsappGym(Number(v.id)).subscribe({
      next:(r:any)=>this.ok(r?.mensaje||'Aviso enviado.'),
      error:e=>this.mostrarError(e)
    });
  }

  enviandoAvisos = false;

  enviarAvisosTodos(): void {
    if(this.enviandoAvisos)return;
    const listos=this.renovacionesConWhatsapp;
    if(!listos){
      this.error='No hay socios con teléfono y WhatsApp configurado para avisar.';
      return;
    }
    if(!confirm('¿Enviar '+listos+' aviso(s) de vencimiento por WhatsApp? Esta acción requiere Internet.'))return;
    this.enviandoAvisos=true;
    this.api.enviarWhatsappTodosGym(Number(this.renovacionesDias||7)).subscribe({
      next:(r:any)=>{
        this.enviandoAvisos=false;
        this.ok('Avisos enviados: '+Number(r?.enviados||0)+'. Omitidos: '+Number(r?.omitidos||0)+'.');
      },
      error:e=>{this.enviandoAvisos=false;this.mostrarError(e);}
    });
  }

  abrirRenovacionSocio(v:any): void {
    if(!Number(v?.id)){this.error='No se encontró el socio que se quiere renovar.';return;}
    this.cambiarSegcion('membresias');
    const socio=this.clientes.find((c:any)=>Number(c?.id_cliente)===Number(v?.id));
    setTimeout(()=>{this.membresiaForm.id_cliente=Number(socio?.id_cliente||v?.id||0);this.consultarEstadoMembresiaSocio();},0);
  }

  generarCarnetSocio(): void {
    if(!this.documentoClienteId) return;
    this.api.carnetGym(Number(this.documentoClienteId)).subscribe({
      next:(r:any)=>this.carnetDatos=r,
      error:e=>this.mostrarError(e)
    });
  }

  generarComprobanteMembresia(): void {
    if(!this.documentoPagoId) return;
    const registro=this.pagos.find((p:any)=>Number(p.id_pago)===Number(this.documentoPagoId));
    if(!registro || registro.estado_pago!=='Completado'){
      this.comprobanteDatos=null;
      this.error='Selecciona un pago confirmado para consultar la constancia.';
      return;
    }
    this.verComprobantePago(registro);
  }

  verComprobantePago(pago:any):void {
    if(!pago?.id_pago || pago.estado_pago!=='Completado'){
      this.error='Todavía no existe un pago confirmado para generar la constancia.';
      this.comprobanteDatos=null;
      return;
    }
    this.comprobanteDatos=null;
    this.api.comprobantePago(Number(pago.id_pago)).subscribe({
      next:(r:any)=>{
        if(r?.estado_pago!=='Completado'){
          this.error='El pago no está confirmado.';
          return;
        }
        this.comprobanteDatos=r;
        this.error='';
      },
      error:e=>this.mostrarError(e)
    });
  }

  /** Crea una hoja imprimible con el pago comprobado por Laravel, sin servicios web externos. */
  imprimirComprobantePago():void {
    const pago=this.comprobanteDatos;
    if(!pago || pago.estado_pago!=='Completado'){
      this.error='Primero consulta un pago confirmado.';
      return;
    }
    const escapar=(valor:any):string=>String(valor??'').replace(/[&<>"']/g, (car:string)=>{
      const mapa:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
      return mapa[car]||car;
    });
    const total=Number(pago.monto||0);
    const empresa=pago.empresa||{};
    const ventana=window.open('','_blank','width=620,height=760');
    if(!ventana){
      this.error='El navegador bloqueó la ventana de impresión. Permite ventanas emergentes para esta página.';
      return;
    }
    const html=[
      '<!doctype html><html lang="es"><head><meta charset="utf-8">',
      '<title>'+escapar(pago.tipo_comprobante)+' '+escapar(pago.numero_comprobante)+'</title>',
      '<style>@page{size:A4;margin:15mm}body{font:14px Arial,sans-serif;max-width:680px;margin:24px auto;color:#1d2837}',
      'header{text-align:center;border-bottom:2px solid #1677ff;padding-bottom:18px}h1{font-size:20px}h2{font-size:16px}',
      'dl{display:grid;grid-template-columns:170px 1fr;gap:9px;border-bottom:1px solid #ccc;padding-bottom:20px}',
      'dt{font-weight:bold}dd{margin:0;overflow-wrap:anywhere}.total{font-size:22px;font-weight:bold;text-align:right}',
      '.nota{background:#f1f4f8;padding:12px;font-size:12px}button{padding:10px 18px;margin:20px 0;background:#1677ff;color:#fff;border:0;border-radius:5px}',
      '@media print{button{display:none}body{margin:0}}</style></head><body>',
      '<header><h1>'+escapar(empresa.nombre||'Mallqui Gym')+'</h1>',
      '<p>'+escapar(pago.tipo_comprobante)+' · '+escapar(pago.numero_comprobante)+'</p>',
      '<p>'+escapar(empresa.direccion||'')+'</p></header>',
      '<h2>Datos registrados</h2><dl>',
      '<dt>Cliente</dt><dd>'+escapar(pago.cliente||'-')+'</dd>',
      '<dt>'+(pago.tipo_documento==='01'?'RUC':'DNI')+'</dt><dd>'+escapar(pago.dni||'-')+'</dd>',
      '<dt>Plan</dt><dd>'+escapar(pago.membresia||'-')+'</dd>',
      '<dt>Fecha</dt><dd>'+escapar(pago.fecha_emision||pago.fecha_pago||pago.fecha||'-')+'</dd>',
      '<dt>Método de pago</dt><dd>'+escapar(pago.metodo_pago||'-')+'</dd>',
      '<dt>Operación</dt><dd>'+escapar(pago.numero_operacion||'-')+'</dd>',
      '<dt>Estado</dt><dd>'+escapar(pago.estado_pago)+'</dd></dl>',
      '<p class="total">TOTAL: S/ '+(Number.isFinite(total)?total.toFixed(2):'0.00')+'</p>',
      pago.comprobante_electronico ? '<p>RUC emisor '+escapar(empresa.ruc)+' · IGV S/ '+escapar(pago.igv)+'</p>'+imprimirQrFiscal(pago.qr_texto) : '',
      '<p class="nota">'+escapar(pago.nota_tributaria||'Documento interno, no equivale a un CPE SUNAT.')+'</p>',
      '<button type="button" onclick="window.print()">Imprimir o guardar como PDF</button>',
      '</body></html>'
    ].join('');
    ventana.document.write(html);
    ventana.document.close();
    ventana.focus();
  }

  descargarBackupSistema(): void {
    this.api.backupGym().subscribe({
      next:(blob:Blob)=>{
        const url=URL.createObjectURL(blob);
        const a=document.createElement('a');
        a.href=url;
        a.download='backup-mallqui-gym-'+this.fechaLocalHoy()+'.sql';
        a.style.display='none';
        document.body.appendChild(a);a.click();document.body.removeChild(a);
        setTimeout(()=>URL.revokeObjectURL(url),0);
        this.ok('Backup descargado correctamente.');
      },
      error:e=>this.mostrarError(e)
    });
  }

  limpiarCacheSistema(): void {
    this.api.limpiarCacheGym().subscribe({
      next:(r:any)=>this.ok(r?.mensaje||'Caché limpiada correctamente.'),
      error:e=>this.mostrarError(e)
    });
  }

  seleccionarBackupRestaurar(event:any): void {
    this.backupRestaurarArchivo=event?.target?.files?.[0]||null;
  }

  restaurarBackupSistema(): void {
    if(!this.backupRestaurarArchivo) return;
    if(!confirm('Esta acción restaurará la base de datos usando el archivo seleccionado. ¿Continuar?')) return;
    this.api.restaurarGym(this.backupRestaurarArchivo).subscribe({
      next:(r:any)=>{
        this.backupRestaurarArchivo=null;
        this.ok(r?.mensaje||'Backup restaurado. Recargando socios, productos, fotos, reservas y pagos.');
        // Una copia SQL reemplaza todas las tablas, no solo los KPI del inicio.
        // Evitar mostrar los productos de la instalación anterior por caché de Angular.
        this.actualizarDashboardCompleto();
      },
      error:e=>this.mostrarError(e)
    });
  }

  /** Actividad reciente con registros reales; no usa cifras ni personas de ejemplo. */
  actividadRecienteGymDash(): Array<{fecha:string;titulo:string;descripcion:string;tipo:string;destino:string}> {
    if (this.actividadRapida !== null) return this.actividadRapida;
    const pagos = (Array.isArray(this.pagos) ? this.pagos : []).map((p:any) => ({
      fecha: String(p?.fecha_pago || p?.created_at || p?.fecha || ''),
      titulo: 'Pago registrado',
      descripcion: this.nombreCliente(p?.cliente) || 'Pago de membresía o compra',
      tipo: 'pago',
      destino: 'pagos'
    }));
    const reservas = (Array.isArray(this.reservas) ? this.reservas : []).map((r:any) => ({
      fecha: String(r?.created_at || r?.fecha_reserva || ''),
      titulo: String(r?.estado || '').toLowerCase() === 'cancelada' ? 'Reserva cancelada' : 'Reserva de clase',
      descripcion: [this.nombreCliente(r?.cliente),r?.clase?.nombre].filter(Boolean).join(' · ') || 'Reserva del gimnasio',
      tipo: 'reserva',
      destino: 'reservas'
    }));
    return [...pagos,...reservas]
      .filter(item => item.fecha && !Number.isNaN(new Date(item.fecha.replace(' ','T')).getTime()))
      .sort((a,b) => new Date(b.fecha.replace(' ','T')).getTime() - new Date(a.fecha.replace(' ','T')).getTime())
      .slice(0,6);
  }

  /** Agenda de los próximos siete días, solo con clases/fechas registradas. */
  eventosProximosGymDash(): Array<{fecha:string;titulo:string;descripcion:string;destino:string}> {
    if (this.eventosRapidos !== null) return this.eventosRapidos;
    const inicio = new Date();
    inicio.setHours(0,0,0,0);
    const limite = new Date(inicio);
    limite.setDate(limite.getDate()+7);
    const reservas = (Array.isArray(this.reservas) ? this.reservas : [])
      .filter((r:any) => String(r?.estado || '').toLowerCase()!=='cancelada')
      .map((r:any) => ({
        fecha: String(r?.fecha_clase || '').slice(0,10)+'T'+String(r?.clase?.hora_inicio || '').slice(0,5)+':00',
        titulo: String(r?.clase?.nombre || 'Clase reservada'),
        descripcion: this.nombreCliente(r?.cliente) || 'Socio con reserva',
        destino: 'reservas'
      }))
      .filter((r:any) => {
        const fecha = new Date(r.fecha);
        return !Number.isNaN(fecha.getTime()) && fecha>=inicio && fecha<limite;
      });
    if (reservas.length) {
      return reservas.sort((a,b)=>a.fecha.localeCompare(b.fecha)).slice(0,5);
    }

    const nombres = ['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
    const eventos: Array<{fecha:string;titulo:string;descripcion:string;destino:string}> = [];
    for (let i=0;i<7;i++) {
      const dia = new Date(inicio);
      dia.setDate(inicio.getDate()+i);
      const clave = nombres[dia.getDay()];
      for (const clase of Array.isArray(this.clases)?this.clases:[]) {
        if (String(clase?.estado || 'Activo').toLowerCase()!=='activo') continue;
        const diaClase = String(clase?.dia_semana || '').normalize('NFD')
          .replace(/[\u0300-\u036f]/g,'').toLowerCase();
        if (!diaClase.includes(clave)) continue;
        const hora = String(clase?.hora_inicio || '').slice(0,5);
        if (!/^\d{2}:\d{2}$/.test(hora)) continue;
        eventos.push({
          fecha: [dia.getFullYear(),String(dia.getMonth()+1).padStart(2,'0'),String(dia.getDate()).padStart(2,'0')].join('-')+'T'+hora+':00',
          titulo: String(clase?.nombre || 'Clase programada'),
          descripcion: 'Horario registrado · '+hora,
          destino: 'clases'
        });
      }
    }
    return eventos.sort((a,b)=>a.fecha.localeCompare(b.fecha)).slice(0,5);
  }

  /** Agenda real del día: no mezcla reservas antiguas ni futuras. */
  reservasHoyDashboard(): any[] {
    const hoy = new Date();
    const fechaHoy = [
      hoy.getFullYear(),
      String(hoy.getMonth() + 1).padStart(2, '0'),
      String(hoy.getDate()).padStart(2, '0')
    ].join('-');
    return (this.reservas || [])
      .filter((reserva: any) =>
        String(reserva?.fecha_clase || '').slice(0, 10) === fechaHoy &&
        String(reserva?.estado || '').toLowerCase() !== 'cancelada')
      .sort((a: any, b: any) =>
        String(a?.clase?.hora_inicio || '').localeCompare(String(b?.clase?.hora_inicio || '')));
  }

  diasActividadDashboard(): any[] {
    const dias = this.dashboard?.tendencias?.asistencias_7_dias;
    if (Array.isArray(dias) && dias.length) return dias.slice(-7);
    return ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(dia=>({dia,total:0}));
  }

  totalActividadSemanal(): number {
    return this.diasActividadDashboard().reduce((total:number, d:any) => total + Number(d?.total || 0), 0);
  }

  /** Conecta los accesos del panel analítico con los módulos reales existentes. */
  cambiarSeccion(id: string): void {
    this.cambiarSegcion(id);
  }

  cambiarSegcion(id: string): void {
    if(this.vistaMovilAdmin) this.sidebarCerrado = true;
    this.cerrarMenuReserva();
    const destino=this.normalizarSegcion(id);
    if(destino!=='reservas')this.reservaError='';
    if(destino!=='clientes' && this.clienteFormularioAbierto){
      this.cancelarEdicionCliente();
    }
    // Si entró por /productos, /clientes o /pagos, no dejar una URL de otro
    // módulo al pulsar un botón: pasar al panel con la sección correcta.
    const rutaActual = this.route?.snapshot?.routeConfig?.path;
    if (rutaActual && rutaActual !== 'admin') {
      this.cerrarMenusMantis();
      void this.router.navigate(['/admin'], {
        queryParams: destino === 'dashboard' ? {} : {modulo: destino}
      });
      return;
    }
    this.seccion = destino;
    // La URL del panel refleja siempre la sección seleccionada.
    if(rutaActual==='admin'){
      void this.router.navigate([],{
        relativeTo:this.route,
        queryParams:{modulo:destino==='dashboard'?null:destino},
        queryParamsHandling:'merge',
        replaceUrl:false
      });
    }
    this.error = '';
    this.busquedaAdmin = '';
    this.busquedaAbierta = false;
    this.cerrarMenusMantis();
    this.activarGrupoDeSeccion(destino);
    this.cargarSegcion(destino);
    window.scrollTo({top:0, behavior:'smooth'});
  }

  abrirNuevoSocioDesdeDashboard(): void {
    const rutaActual=this.route?.snapshot?.routeConfig?.path;
    if(rutaActual && rutaActual!=='admin'){
      void this.router.navigate(['/admin'],{
        queryParams:{modulo:'clientes'},state:{mallquiAbrirNuevoSocio:true}
      });
      return;
    }
    this.cambiarSegcion('clientes');
    setTimeout(() => this.nuevoCliente(), 0);
  }

  actualizarSegcionActual(silencioso = false): void {
    if (this.actualizandoDatos) return;

    // La barra superior es el único control de refresco. Nunca afirmar que
    // se actualizó solo porque transcurrieron 900 ms.
    if (this.seccion === 'dashboard') {
      this.actualizarDashboardCompleto();
      return;
    }
    // La barra superior es la única acción Actualizar. Refrescar también el
    // módulo hijo: Calendario y Tareas dependen de una segunda consulta propia.
    if (['aplicaciones','calendario-admin','tareas-admin','tablas-admin','componentes-ui'].includes(this.seccion)) {
      this.panelAplicaciones?.refrescar(false);
    }

    if (!silencioso) {
      this.actualizandoDatos = true;
      this.error = '';
    }
    this.cargarSegcion(this.seccion);
    // El panel hijo también debe recibir las actualizaciones de MySQL.
    // No interrumpir ediciones ni reemplazar formularios sin guardar.
    if (this.seccion === 'productos' && this.panelProductos &&
        !this.panelProductos.sincronizando && !this.panelProductos.guardando &&
        !this.panelProductos.procesandoImagen && this.panelProductos.fotoCargandoId === null &&
        !this.panelProductos.formularioVisible && !this.panelProductos.galeriaProducto) {
      this.panelProductos.listar(false, true);
    }
    if (this.seccion !== 'dashboard') {
      this.actualizandoDatos = false;
      return;
    }
    this.cargarDashboard(silencioso ? undefined : () => {
      this.actualizandoDatos = false;
    });
  }

  private cargarSegcion(id: string): void {
    switch (id) {
      case 'dashboard':
        // Al regresar desde socios, pagos o inventario no conservar listas
        // desactualizadas: sincronizar el resumen y los módulos relacionados.
        this.actualizarDashboardCompleto();
        break;
      case 'aplicaciones':
      case 'calendario-admin':
      case 'tareas-admin':
      case 'tablas-admin':
      case 'componentes-ui':
        // La pantalla hija consulta los datos que necesita en la API.
        break;
      case 'nutricion':
        this.api.gymRegistros('nutricion').subscribe({
          next:(r:any[])=>this.nutricionPreview=Array.isArray(r)?r:[],
          error:()=>this.nutricionPreview=[]
        });
        break;
      case 'equipos':
      case 'eventos':
      case 'galeria':
      case 'noticias':
      case 'salarios':
      case 'ingresos':
      case 'facturas':
        break;
      case 'socios-hub':
        this.cargarSegcion('clientes');
        break;
      case 'servicios':
        this.cargarSegcion('clases');
        break;
      case 'atencion':
        this.cargarSegcion('soporte');
        break;
      case 'gestion':
        this.cargarSegcion('caja');
        break;
      case 'clientes':
        this.cargarClientes();
        this.cargarMembresias();
        break;
      case 'membresias':
        this.cargarClientes();
        this.cargarMembresias();
        this.cargarCaja();
        break;
      case 'pagos':
        // Pagos independiente de tablas de caja o listas de tarifas.
        this.cargarPagos();
        this.cargarCaja();
        break;
      case 'entrenador':
        this.cargarEntrenadores();
        this.cargarUsuarios();
        this.cargarDashboard();
        break;
      case 'clases':
        this.cargarClases();
        this.cargarEntrenadores();
        break;
      case 'asistencias':
        this.cargarAsistencias();
        this.cargarClientes();
        break;
      case 'ejercicios-gymdash':
        this.cargarClientes();
        this.cargarMembresias();
        break;
      case 'biblioteca-ejercicios':
        this.cargarRutinas();
        break;
      case 'rutinas-gymdash':
        this.cargarRutinas();
        this.cargarClientes();
        this.cargarEntrenadores();
        break;
      case 'rutinas':
        this.cargarRutinas();
        this.cargarClientes();
        this.cargarEntrenadores();
        break;
      case 'seguimiento':
        this.cargarSeguimiento();
        break;
      case 'progreso-fisico':
        this.cargarClientes();
        break;
      case 'renovaciones':
        this.cargarClientes();
        this.cargarMembresias();
        this.cargarRenovaciones();
        break;
      case 'documentos-socio':
        this.cargarClientes();
        this.cargarMembresias();
        this.cargarPagos();
        break;
      case 'mantenimiento-sistema':
        break;
      case 'verificacion-efsrt':
        this.cargarVerificacionEfsrt();
        break;
      case 'reservas':
        this.cargarReservas();
        this.cargarClases();
        this.cargarClientes();
        break;
      case 'historial-ventas':
        this.cargarVentas();
        break;
      case 'planes':
        this.cargarMembresias(false);
        break;
      case 'gastos':
        this.cargarCaja();
        break;
      case 'inventario':
        this.cargarStockPanel();
        break;
      case 'kardex':
        this.cargarProductos();
        this.cargarKardex();
        break;
      case 'reporte-asistencias':
        this.cargarReportes();
        break;
      case 'categorias':
        this.cargarCategorias();
        break;
      case 'productos':
        this.cargarProductos();
        this.cargarCategorias();
        break;
      case 'proveedores':
        this.cargarProveedores();
        break;
      case 'compras':
        this.cargarCompras();
        this.cargarProveedores();
        this.cargarProductos();
        break;
      case 'ventas':
        this.cargarVentas();
        this.cargarClientes();
        this.cargarProductos();
        this.cargarCaja();
        break;
      case 'caja':
        this.cargarCaja();
        break;
      case 'reportes':
      case 'reportes-admin':
        this.cargarReportes();
        break;
      case 'usuarios':
        this.cargarUsuarios();
        break;
      case 'opiniones':
        this.cargarOpiniones();
        break;
      case 'auditoria':
        this.cargarAuditoria();
        break;
      case 'comunicacion':
      case 'soporte':
        break;
      case 'configuracion':
        this.cargarConfiguracion();
        break;
    }
  }

  /** El inventario solo muestra las imágenes locales del catálogo. */
  fotoProductoDisponibleDashboard(foto:any):boolean {
    const valor=String(foto||'').trim();
    return /^data:image\/(?:png|jpe?g|webp);base64,/i.test(valor) ||
      /^\/?assets\/mallqui\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp|svg)$/i.test(valor);
  }

  get productosConImagenDashboard():number {
    return this.productos.filter(p=>this.fotoProductoDisponibleDashboard(p?.foto)).length;
  }

  /** El dashboard muestra los últimos productos publicados en MySQL.
   *  La misma regla de activos se usa en la tienda del socio. */
  get productosDestacadosDashboard():any[] {
    return this.productos
      .filter((p:any)=>!p?.estado || String(p.estado).trim().toLowerCase()==='activo')
      .filter((p:any)=>!/^producto\s+prueba(?:\s+\d+)?$/i.test(String(p?.nombre_producto||'').trim()))
      .sort((a:any,b:any)=>Number(b?.id_producto||0)-Number(a?.id_producto||0))
      .slice(0,6);
  }

  get cajaInconsistente():boolean {
    return this.caja?.caja_abierta===false
      && this.historialCaja.some((registro:any)=>
        String(registro?.estado||'').toLowerCase()==='abierta');
  }

  etiquetaCaja(c:any):string {
    const id=Number(c?.id_caja ?? c?.id ?? 0);
    return Number.isInteger(id) && id>0 ? 'Caja #'+id : 'Caja sin número registrado';
  }

  get gastosActuales(): any[] {
    const movimientos = this.caja?.caja?.movimientos;
    return Array.isArray(movimientos)
      ? movimientos.filter((m:any)=>String(m?.tipo||'').toLowerCase()==='egreso')
      : [];
  }

  get totalGastosCajaActual(): number {
    return this.gastosActuales.reduce((total:number,g:any)=>total+Number(g?.monto||0),0);
  }

  registrarGasto(): void {
    const descripcion=String(this.gastoForm.descripcion||'').trim();
    const monto=Number(this.gastoForm.monto||0);
    if(!descripcion || !Number.isFinite(monto) || monto<=0){
      this.error='Completa la descripción y un monto válido.';
      return;
    }
    if(this.cajaCargando || this.cajaError || !this.caja?.caja_abierta){
      this.error='Debes comprobar y abrir una caja antes de registrar un gasto.';
      return;
    }
    if(monto>Number(this.caja?.resumen?.monto_esperado||0)){
      this.error='El gasto supera el saldo disponible de la caja.';
      return;
    }
    this.api.movimientoCaja('Egreso','Gasto',descripcion,monto).subscribe({
      next:(r:any)=>{
        this.gastoForm={descripcion:'',monto:0};
        this.ok(r?.mensaje || 'Gasto registrado correctamente');
        this.cargarCaja();
        this.cargarDashboard();
      },
      error:e=>this.mostrarError(e)
    });
  }

  recargarTodo(): void {
    if(this.seccion==='dashboard'){
      this.actualizarDashboardCompleto();
      return;
    }
    this.cargarDashboard();
    this.cargarSegcion(this.seccion);
  }

  /** Informe basado exclusivamente en la respuesta actual de MySQL.
   *  No marca semanas como completadas ni reemplaza evidencia del instituto.
   */
  construirInformeEfsrtCsv():string {
    const revision=this.verificacionEfsrt;
    if(!revision || !Array.isArray(revision.semanas) || revision.semanas.length!==11) return '';

    const celda=(valor:any):string=>{
      let texto=String(valor??'').replace(/[\r\n]+/g,' ').trim();
      // Evitar fórmulas de hoja de cálculo cuando se incluyen datos de MySQL.
      if(/^[=+@\-\t]/.test(texto)) texto="'"+texto;
      return '"'+texto.replace(/"/g,'""')+'"';
    };
    const filas:any[][]=[
      ['MALLQUI GYM','REVISIÓN FUNCIONAL DE 11 SEMANAS'],
      ['Fecha de consulta',revision.fecha_revision||''],
      ['Base de datos',revision.base_datos||''],
      ['Alcance','Estructura y alertas verificadas por API; pruebas presenciales pendientes'],
      [],
      ['Semana','Actividad','Estado','Pendientes u observaciones','Módulo'],
      ...revision.semanas.map((semana:any)=>[
        semana.semana,semana.titulo,
        semana.estado==='pendiente'?'Pendiente':'Verificación manual',
        Array.isArray(semana.observaciones)?semana.observaciones.join(' | '):'',
        semana.destino
      ]),
      [],
      ['Módulo','Estado de estructura','Registros','Tablas pendientes']
    ];
    for(const modulo of Array.isArray(revision.modulos)?revision.modulos:[]){
      filas.push([
        modulo.nombre,modulo.estado==='estructura_disponible'?'Disponible':'Incompleta',
        modulo.registros??'Sin tabla',
        Array.isArray(modulo.faltantes)?modulo.faltantes.join(' | '):''
      ]);
    }
    filas.push([],['ACTIVIDADES DE BITÁCORA','Semana','N°','Descripción','Evidencia exigida','Validación']);
    for(const semana of revision.semanas){
      for(const item of Array.isArray(semana.actividades)?semana.actividades:[]){
        filas.push([
          'Bitácora',semana.semana,item.numero,item.actividad,item.evidencia,
          item.estado==='programada_por_validar'?'Programada / no validada':'Requiere comprobación'
        ]);
      }
    }
    if(revision.funciones_portal){
      filas.push([],['CATÁLOGO DEL PORTAL','Definidas','Estructura verificada','Estructura pendiente','Alcance']);
      filas.push(['Funciones',revision.funciones_portal.definidas,
        revision.funciones_portal.estructura_verificada,revision.funciones_portal.estructura_pendiente,
        revision.funciones_portal.alcance]);
      filas.push(['Contratos de rutas API',revision.funciones_portal.rutas_api],
        ['Referencias de interfaz',revision.funciones_portal.referencias_interfaz]);
    }
    filas.push([],['Alertas de datos','Cantidad','Detalle']);
    for(const alerta of Array.isArray(revision.alertas)?revision.alertas:[]){
      filas.push([alerta.tipo,alerta.cantidad,alerta.mensaje]);
    }
    filas.push([],['NOTA','Los resultados no certifican SUNAT, uso sin servidor, pruebas del equipo ni firmas.']);
    return filas.map(fila=>fila.map(celda).join(';')).join('\r\n');
  }

  descargarInformeEfsrt():void {
    const csv=this.construirInformeEfsrtCsv();
    if(!csv){
      this.error='Primero comprueba las 11 semanas con la base de datos conectada.';
      return;
    }
    const enlace=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    try {
      const elemento=document.createElement('a');
      elemento.href=enlace;
      elemento.download='mallqui-gym-revision-11-semanas-'+this.fechaLocalHoy()+'.csv';
      elemento.style.display='none';
      document.body.appendChild(elemento);
      elemento.click();
      document.body.removeChild(elemento);
      this.ok('Revisión de las 11 semanas exportada con datos reales.');
    } finally {
      setTimeout(()=>URL.revokeObjectURL(enlace),0);
    }
  }

  cargarVerificacionEfsrt():void {
    if(this.verificacionEfsrtCargando)return;
    this.verificacionEfsrtCargando=true;
    this.verificacionEfsrtError='';
    this.verificacionEfsrt=null;
    this.api.verificacionEfsrt().subscribe({
      next:(resultado:any)=>{
        this.verificacionEfsrtCargando=false;
        this.verificacionEfsrt=resultado;
        // La exposición comienza en la última semana pendiente, sin ocultar ninguna otra.
        const semanas=Array.isArray(resultado?.semanas) ? resultado.semanas : [];
        this.semanaEfsrtSeleccionada=Number(
          semanas.slice().reverse().find((semana:any)=>semana.estado==='pendiente')?.semana
            ?? semanas[semanas.length-1]?.semana ?? 11
        );
      },
      error:(e:any)=>{
        this.verificacionEfsrtCargando=false;
        this.verificacionEfsrt=null;
        this.verificacionEfsrtError=e?.error?.mensaje || 'No se pudo comprobar la base de datos. Revisa Laravel y MySQL.';
      }
    });
  }

  cargarDashboard(alFinalizar?: () => void):void {
    if(!this.dashboard)this.dashboardCargando=true;
    this.api.dashboard().pipe(timeout(90000)).subscribe({
      next:r=>{
        this.dashboard=r;
        this.dashboardCargando=false;
        this.dashboardError='';
        this.ultimaActualizacionTs=Date.now();
        this.ultimaActualizacion=new Date(this.ultimaActualizacionTs).toLocaleTimeString('es-PE');
        alFinalizar?.();
      },
      error:e=>{
        this.dashboardCargando=false;
        this.dashboardError=e?.error?.mensaje ?? e?.error?.message ?? 'No se pudo conectar con el resumen administrativo.';
        this.dashboard=null;
        this.mostrarError(e);
        alFinalizar?.();
      }
    });
  }
  cargarClientes(){ this.api.clientes().subscribe({next:r=>this.clientes=r,error:e=>this.mostrarError(e)}); }
  cargarMembresias(incluirContrataciones = true){
    this.planesCargando = true;
    this.planesError = '';
    if(incluirContrataciones){
      this.membresiasCargando = true;
      this.membresiasError = '';
    }
    this.api.membresiasDisponibles().subscribe({
      next: r => {
        this.planesCargando = false;
        if (!Array.isArray(r)) {
          this.planesError = 'Laravel no devolvió una lista de planes válida.';
          this.planesMembresia = [];
          this.membresiasDisponibles = [];
          return;
        }
        this.planesMembresia = r;
        this.membresiasDisponibles = r.filter(x => String(x.estado||'').toLowerCase() === 'activo');
      },
      error: e => {
        this.planesCargando = false;
        this.mostrarError(e);
        this.planesError = this.error || 'No fue posible consultar los planes en MySQL.';
      }
    });
    if (incluirContrataciones) {
      this.api.clienteMembresias().subscribe({
        next: r => {
          this.membresiasCargando = false;
          if (!Array.isArray(r)) {
            this.membresiasError = 'Laravel no devolvió una lista válida de membresías.';
            this.membresiasCliente = [];
            return;
          }
          this.membresiasCliente = r;
          this.membresiasError = '';
        },
        error: e => {
          this.membresiasCargando = false;
          this.mostrarError(e);
          this.membresiasError = this.error || 'No fue posible consultar las membresías en MySQL.';
        }
      });
    }
  }
  cargarPagos(){
    this.pagosCargando=true;
    this.pagosError='';
    this.api.pagos().pipe(timeout(60000)).subscribe({
      next:r=>{
        this.pagosCargando=false;
        if(!Array.isArray(r)){
          this.pagosError='El servidor no devolvió un historial de pagos válido.';
          return;
        }
        this.pagos=r;
      },
      error:e=>{
        this.pagosCargando=false;
        const faltantes=Array.isArray(e?.error?.faltantes)?e.error.faltantes:[];
        this.pagosError=Number(e?.status)===0
          ? 'Laravel no responde. Comprueba el servidor PHP.'
          : faltantes.length
            ? 'La base MySQL tiene tablas o columnas de pagos pendientes de reparar.'
            : 'No se pudo consultar el historial de pagos en MySQL.';
      }
    });
  }

  confirmarPagoPendiente(p:any){
    if(!p?.id_pago || p?.estado_pago!=='Pendiente')return;
    const esEfectivo=String(p.metodo_pago)==='Efectivo';
    if(esEfectivo && !this.caja?.caja_abierta){
      this.error='Abre Caja antes de confirmar un pago en efectivo.';
      return;
    }
    const referencia=p.numero_operacion ? ' · Operación '+String(p.numero_operacion) : '';
    const detalle=String(p.metodo_pago)+' · S/ '+Number(p.monto||0).toFixed(2)+referencia;
    if(!confirm('¿Verificaste que el gimnasio RECIBIÓ este dinero?\n'+detalle+'\n\nConfirmar activa la membresía. No basta con que el socio escriba un número de operación.'))return;
    this.api.confirmarPagoPendiente(Number(p.id_pago)).subscribe({
      next:r=>{this.ok(r?.mensaje||'Pago confirmado');this.cargarPagos();this.cargarMembresias();this.cargarCaja();this.cargarDashboard();},
      error:e=>this.mostrarError(e)
    });
  }

  rechazarPagoPendiente(p:any){
    if(!p?.id_pago || p?.estado_pago!=='Pendiente')return;
    const motivo=String(prompt('Motivo del rechazo del pago '+String(p.metodo_pago||'')+':')||'').trim();
    if(!motivo)return;
    this.api.rechazarPagoPendiente(Number(p.id_pago),motivo).subscribe({
      next:r=>{this.ok(r?.mensaje||'Pago rechazado');this.cargarPagos();this.cargarMembresias();this.cargarDashboard();},
      error:e=>this.mostrarError(e)
    });
  }
  /** Alias para pruebas y código existente del pago en efectivo. */
  confirmarPagoEfectivo(p:any):void { this.confirmarPagoPendiente(p); }
  rechazarPagoEfectivo(p:any):void { this.rechazarPagoPendiente(p); }

  cargarEntrenadores(){
    this.api.entrenadores().subscribe({
      next:r=>{
        this.entrenadores=r||[];
        const principal=this.entrenadorPrincipalActivo;
        this.claseForm.id_entrenador=principal?.id_entrenador??null;
        this.rutinaForm.id_entrenador=principal?.id_entrenador??null;
      },
      error:e=>this.mostrarError(e)
    });
  }
  cargarClases(){ this.api.clases().subscribe({next:r=>this.clases=r,error:e=>this.mostrarError(e)}); }
  cargarAsistencias(){ this.api.asistencias().subscribe({next:r=>this.asistencias=r,error:e=>this.mostrarError(e)}); }
  cargarCategorias(){ this.api.categorias().subscribe({next:r=>this.categorias=r,error:e=>this.mostrarError(e)}); }
  cargarRutinas(){ this.api.rutinas().subscribe({next:r=>this.rutinas=r,error:e=>this.mostrarError(e)}); }
  cargarReservas(){
    this.reservasCargando=true;
    this.reservasError='';
    this.api.reservas().pipe(timeout(60000)).subscribe({
      next:r=>{
        this.reservas=Array.isArray(r)?r:[];
        this.reservasCargando=false;
        this.reservasError='';
      },
      error:e=>{
        this.reservasCargando=false;
        // Un fallo de MySQL no equivale a tener una lista vacía.
        this.reservasError=String(e?.error?.mensaje || e?.message || 'Error de conexión con el servidor');
        this.mostrarError(e);
      }
    });
  }
  cargarUsuarios(){ this.api.usuarios().subscribe({next:r=>this.usuarios=r,error:e=>this.mostrarError(e)}); }
  cargarOpiniones(){ this.api.opinionesClientes().subscribe({next:r=>this.opiniones=r||[],error:e=>this.mostrarError(e)}); }
  cargarAuditoria(){
    const f:any={};
    if(this.auditoriaFiltros.ruta)f.ruta=this.auditoriaFiltros.ruta;
    if(this.auditoriaFiltros.desde)f.desde=this.auditoriaFiltros.desde;
    if(this.auditoriaFiltros.hasta)f.hasta=this.auditoriaFiltros.hasta;
    if(this.auditoriaSoloImportantes)f.solo_importantes=true;
    this.auditoriaCargando=true;
    this.auditoriaError='';
    this.api.auditorias(f).subscribe({
      next:r=>{this.auditorias=Array.isArray(r)?r:[];this.auditoriaPagina=1;this.auditoriaCargando=false;},
      error:()=>{this.auditoriaCargando=false;this.auditoriaError='No se pudo recuperar el historial de Laravel/MySQL. Se conservan los registros de la última consulta correcta.';}
    });
  }
  sincronizarCatalogoProductos():void {
    // Al confirmar MySQL, actualizar el catálogo del dashboard y sus indicadores.
    // El evento de almacenamiento avisa a otras pestañas del mismo sitio para
    // que el portal del socio consulte su propio catálogo publicado desde la API.
    this.cargarProductos();
    this.cargarCategorias();
    this.cargarDashboard();
    try{localStorage.setItem('mallqui_gym_productos_version',String(Date.now()));}catch{}
  }
  cargarProductos(){ this.api.productos().subscribe({next:r=>this.productos=Array.isArray(r)?r:[],error:e=>this.mostrarError(e)}); }
  cargarStockPanel():void {
    if(this.stockConsultando)return;
    this.stockConsultando=true;
    this.stockError='';
    this.api.productos().subscribe({
      next:(r:any)=>{
        this.stockConsultando=false;
        if(!Array.isArray(r)){
          this.stockError='El servidor devolvió un formato de productos no válido.';
          return;
        }
        this.productos=r;
      },
      error:()=>{
        this.stockConsultando=false;
        this.stockError='No fue posible recuperar los productos desde Laravel/MySQL.';
      }
    });
  }
  cargarProveedores(){ this.api.proveedores().subscribe({next:r=>this.proveedores=r,error:e=>this.mostrarError(e)}); }
  cargarCompras(){ this.api.compras().subscribe({next:r=>this.compras=r,error:e=>this.mostrarError(e)}); }
  cargarVentas(){ this.api.ventas().subscribe({next:r=>this.ventas=r,error:e=>this.mostrarError(e)}); }
  cargarKardex(){ this.api.kardex().subscribe({next:r=>this.kardex=r,error:e=>this.mostrarError(e)}); }
  cargarCaja(){
    this.cajaCargando=true;
    this.cajaError='';
    // Un error al cargar el historial NO debe borrar el estado real de la caja.
    // Conservar los datos exitosos y distinguir error de una caja sin abrir.
    const fallos:string[]=[];
    forkJoin({
      actual:this.api.cajaActual().pipe(
        timeout(12000),
        catchError((_e:any)=>{fallos.push('caja actual');return of(null);})
      ),
      historial:this.api.historialCaja().pipe(
        timeout(12000),
        catchError((_e:any)=>{fallos.push('historial');return of(null);})
      )
    }).subscribe({
      next:({actual,historial})=>{
        if(!fallos.includes('caja actual'))this.caja=actual;
        if(!fallos.includes('historial'))this.historialCaja=Array.isArray(historial)?historial:[];
        this.cajaCargando=false;
        if(fallos.length){
          this.cajaError='No se pudo consultar '+fallos.join(' y ')+' en MySQL. Los datos anteriores se conservan hasta volver a consultar.';
          if(['caja','gastos'].includes(this.seccion)) this.error=this.cajaError;
        }
      },
      error:e=>{
        this.cajaCargando=false;
        this.cajaError='No se pudo comprobar la caja en Laravel y MySQL.';
        if(['caja','gastos'].includes(this.seccion)) this.mostrarError(e);
      }
    });
  }
  cargarReportes(){
    this.api.reporteIngresos().subscribe({next:r=>this.reporteIngresos=r,error:e=>this.mostrarError(e)});
    this.api.reporteAsistencias().subscribe({next:r=>this.reporteAsistencias=r,error:e=>this.mostrarError(e)});
    this.api.reporteVencimientos().subscribe({next:r=>this.reporteVencimientos=Array.isArray(r)?r:[],error:e=>this.mostrarError(e)});
  }

  exportarReporteCsv(){
    const filas=[
      ['Indicador','Valor'],
      ['Clientes registrados',this.dashboard?.clientes?.total ?? this.clientes.length],
      ['Clientes activos',this.dashboard?.clientes?.activos ?? 0],
      ['Membresías activas',this.dashboard?.membresias?.activas ?? 0],
      ['Pagos de membresía registrados',this.pagos.length],
      ['Ingresos membresías',this.reporteIngresos?.membresias ?? 0],
      ['Ingresos ventas',this.reporteIngresos?.ventas_productos ?? 0],
      ['Ingresos totales',this.reporteIngresos?.total_ingresos ?? this.dashboard?.ingresos?.total_mes ?? 0],
      ['Asistencias',this.reporteAsistencias?.total ?? 0],
      ['Membresías por vencer',this.reporteVencimientos.length || this.dashboard?.membresias?.por_vencer_7_dias || 0],
      ['Soporte pendiente',this.dashboard?.alertas?.soporte_pendiente ?? 0]
    ];
    const csv=filas.map(f=>f.map((v:any)=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');
    const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;
    a.download='reporte-mallqui-gym.csv';
    a.click();
    URL.revokeObjectURL(url);
    this.ok('Reporte CSV generado');
  }

  get validacionesPendientesCliente():string[] {
    const f=this.clienteForm||{};
    const pendientes:string[]=[];
    const dni=String(f.dni||'').trim();
    const nombres=String(f.nombres||'').trim();
    const apellidos=String(f.apellidos||'').trim();
    const correo=String(f.correo||'').trim();
    if(!/^[0-9]{8}$/.test(dni))pendientes.push('DNI: exactamente 8 números.');
    if(!nombres || nombres.length>100)pendientes.push('Nombres: completa el nombre (máximo 100 caracteres).');
    if(!apellidos || apellidos.length>100)pendientes.push('Apellidos: completa el apellido (máximo 100 caracteres).');
    if(correo || (!this.clienteEditandoId && f.crear_acceso)){
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length>150)
        pendientes.push('Correo: escribe una dirección válida (por ejemplo, cliente@gmail.com).');
    }
    if(!this.clienteEditandoId && f.crear_acceso){
      const usuario=String(f.nombre_usuario||'').trim();
      if(!usuario || usuario.length>80)pendientes.push('Usuario de acceso: escribe un nombre (máximo 80 caracteres).');
      const clave=String(f.contrasena||'');
      if(clave.length<8 || clave.length>100)pendientes.push('Contraseña temporal: entre 8 y 100 caracteres.');
    }
    return pendientes;
  }

  limpiarDniSocio(valor:any):string{
    return String(valor||'').replace(/[^0-9]/g,'').slice(0,8);
  }

  nuevoCliente(){
    this.guNombreCompleto='';
    this.guPlanElegidoId=0;
    this.clienteEditandoId=0;
    // Al registrar un socio nuevo se ofrece su acceso al portal desde el inicio.
    // El administrador puede desmarcarlo cuando solo requiere la ficha del socio.
    this.clienteForm={dni:'',nombres:'',apellidos:'',telefono:'',correo:'',direccion:'',estado:'Activo',crear_acceso:true,nombre_usuario:'',contrasena:''};
    this.error='';
    this.clienteRegistroError='';
    this.clienteRegistroFalloServidor=false;
    this.ultimoAccesoCliente='';
    this.clienteFormularioAbierto=true;
  }

  guardarCliente(){
    if(this.guardandoCliente)return;
    const pendientes=this.validacionesPendientesCliente;
    if(pendientes.length){
      this.clienteRegistroError='Revisa los datos: '+pendientes.join(' ');
      return;
    }

    const datos={...this.clienteForm};
    datos.dni=String(datos.dni||'').trim();
    datos.nombres=String(datos.nombres||'').trim();
    datos.apellidos=String(datos.apellidos||'').trim();
    datos.correo=String(datos.correo||'').trim().toLowerCase();
    datos.nombre_usuario=String(datos.nombre_usuario||'').trim();
    const crearAccesoSolicitado=!this.clienteEditandoId && Boolean(datos.crear_acceso);
    this.clienteRegistroError='';
    this.clienteRegistroFalloServidor=false;
    if(this.clienteEditandoId){
      delete datos.crear_acceso;
      delete datos.nombre_usuario;
      delete datos.contrasena;
    }

    this.guardandoCliente=true;
    this.error='';

    const eraEdicion=Boolean(this.clienteEditandoId);
    const planElegido=Number(this.guPlanElegidoId||0);
    const req=eraEdicion
      ? this.api.actualizarCliente(this.clienteEditandoId,datos)
      : this.api.crearCliente(datos);

    req.subscribe({
      next:(r:any)=>{
        this.guardandoCliente=false;
        const nuevoId=Number(r?.cliente?.id_cliente||0);
        this.ultimoAccesoCliente=!eraEdicion && crearAccesoSolicitado ? datos.nombre_usuario : '';
        this.cancelarEdicionCliente();
        this.cargarClientes();
        this.cargarDashboard();

        if(!eraEdicion && nuevoId){
          // La ruta directa /clientes crea un componente nuevo al ir a
          // Membresías. Transferir ID y usuario sin exponerlos en la URL.
          const rutaActual=this.route?.snapshot?.routeConfig?.path;
          if(rutaActual && rutaActual!=='admin'){
            void this.router.navigate(['/admin'],{
              queryParams:{modulo:'membresias'},
              state:{mallquiAltaSocio:{
                idCliente:nuevoId,nombreUsuario:this.ultimoAccesoCliente,...(planElegido ? {idMembresia:planElegido} : {})
              }}
            });
            return;
          }
          this.cambiarSegcion('membresias');
          this.gdMembresiaFormularioAbierto=true;
          setTimeout(()=>{
            this.membresiaForm={...this.membresiaForm,id_cliente:nuevoId,id_membresia:planElegido};
             this.consultarEstadoMembresiaSocio();
            this.ok(crearAccesoSolicitado
              ? 'Socio y cuenta de acceso guardados. Puedes probar el portal desde una ventana privada.'
              : 'Socio registrado correctamente. Ahora asigna su plan o membresía.');
          },0);
          return;
        }

        this.ok(r?.mensaje || 'Cliente actualizado correctamente');
      },
      error:e=>{
        this.guardandoCliente=false;
        this.mostrarError(e);
        this.clienteRegistroFalloServidor=Number(e?.status)===0 || Number(e?.status)>=500;
        this.clienteRegistroError = this.error || 'No se pudo registrar el socio. Revisa la conexión con Laravel.';
      }
    });
  }

  /**
   * Enlaza cada tarjeta GymDash con los módulos existentes; no inventa
   * otra ficha, pago o membresía. El paso de comprobación consulta MySQL.
   */
  abrirMembresiaDeSocio(c:any): void {
    const id=Number(c?.id_cliente||0);
    if(!id) { this.error='No se pudo identificar al socio seleccionado.'; return; }
    this.clienteMenuAbiertoId=null;
    this.cambiarSegcion('membresias');
    this.gdDetalleMembresia=null;
    this.gdMembresiaFormularioAbierto=true;
    this.pasoMembresia=1;
    this.membresiaForm={...this.membresiaForm,id_cliente:id,id_membresia:0};
    this.gdBuscarSocioMembresia=this.nombreCliente(c);
    this.cargarCaja();
    this.consultarEstadoMembresiaSocio();
  }

  /** Abre las reservas reales ya existentes y filtra por el ID del socio. */
  abrirReservasDeSocio(c:any): void {
    const id=Number(c?.id_cliente||0);
    if(!id) { this.error='No se pudo identificar al socio seleccionado.'; return; }
    this.clienteMenuAbiertoId=null;
    this.cambiarSegcion('reservas');
    this.reservasSocioId=id;
    this.reservasSocioNombre=this.nombreCliente(c);
    this.reservasBusqueda='';
  }

  editarCliente(c:any){
    this.clienteEditandoId=c.id_cliente;
    this.clienteForm={
      dni:c.dni||'',nombres:c.nombres||'',apellidos:c.apellidos||'',telefono:c.telefono||'',
      correo:c.correo||'',direccion:c.direccion||'',estado:c.estado||'Activo',
      crear_acceso:false,nombre_usuario:'',contrasena:''
    };
    this.error='';
    this.clienteFormularioAbierto=true;
  }

  cerrarFormularioCliente(){
    this.cancelarEdicionCliente();
  }

  cancelarEdicionCliente(){
    this.clienteEditandoId=0;
    this.clienteFormularioAbierto=false;
    this.clienteRegistroError='';
    this.clienteRegistroFalloServidor=false;
    this.guardandoCliente=false;
    this.clienteForm={dni:'',nombres:'',apellidos:'',telefono:'',correo:'',direccion:'',estado:'Activo',crear_acceso:false,nombre_usuario:'',contrasena:''};
  }
  desactivarCliente(id:number): void {
    this.clienteDesactivarId=id;
  }
  cerrarConfirmacionDesactivarCliente(): void {
    if(this.clienteDesactivando) return;
    this.clienteDesactivarId=null;
  }
  confirmarDesactivarCliente(): void {
    const id=this.clienteDesactivarId;
    if(id===null || this.clienteDesactivando) return;
    this.clienteDesactivando=true;
    this.api.desactivarCliente(id).subscribe({
      next:()=>{
        this.clienteDesactivando=false;
        this.clienteDesactivarId=null;
        this.ok('Usuario desactivado');
        this.cancelarEdicionCliente();
        this.cargarClientes();
        this.cargarDashboard();
      },
      error:e=>{
        this.clienteDesactivando=false;
        this.clienteDesactivarId=null;
        this.mostrarError(e);
      }
    });
  }

  contratarMembresia(){
    if(this.membresiaGuardando)return;
    if(this.membresiaEstadoCargando || this.membresiaEstadoError){
      this.error='Comprueba el estado del socio antes de confirmar.';
      return;
    }
    if(!this.membresiaForm.id_cliente || !this.membresiaForm.id_membresia){
      this.error='Primero selecciona un socio y uno de los planes.';
      return;
    }
    if(this.membresiaForm.metodo_pago!=='Efectivo' && !String(this.membresiaForm.numero_operacion||'').trim()){
      this.error='Ingresa el número de operación antes de confirmar el pago.';
      return;
    }
    if(!this.membresiaVigente && !this.planesOfertaPrincipal.some((p:any) =>
        Number(p.id_membresia) === Number(this.membresiaForm.id_membresia))) {
      this.error='La tarifa seleccionada no pertenece a los tres planes publicados. Selecciona una tarifa de la portada.';
      return;
    }
    if(this.membresiaForm.metodo_pago==='Efectivo' && !this.caja?.caja_abierta){
      this.error='Abre Caja antes de cobrar una membresía en efectivo. Los pagos digitales no requieren Caja abierta.';
      return;
    }
    const datos={...this.membresiaForm};
    if(datos.metodo_pago==='Efectivo') datos.numero_operacion=null;
    const renovando=!!this.membresiaVigente;
    const idContrato=Number(this.membresiaVigente?.id_cliente_membresia||0);
    if(renovando && (!idContrato || String(this.membresiaVigente?.membresia?.estado||'').toLowerCase()!=='activo')){
      this.error='No se puede renovar este plan. Comprueba la membresía activa del socio.';
      return;
    }
    const solicitud=renovando ? this.api.renovarMembresia({
      id_cliente_membresia:idContrato,metodo_pago:datos.metodo_pago,
      numero_operacion:datos.numero_operacion
    }) : this.api.contratarMembresia(datos);
    this.membresiaGuardando=true;
    this.error='';
    solicitud.subscribe({
      next:(respuesta:any)=>{
        this.membresiaGuardando=false;
        const fin=String(respuesta?.membresia_cliente?.fecha_fin||'').slice(0,10);
        this.ok(renovando ? ('Renovación y pago guardados. '+(fin ? 'Nueva fecha de vencimiento: '+fin : 'Revisa la nueva fecha en la lista.')) : 'Membresía y pago registrados correctamente. Ya puedes revisar la lista.');
        this.membresiaForm={id_cliente:0,id_membresia:0,metodo_pago:'Efectivo',numero_operacion:''};
        this.gdBuscarSocioMembresia='';
        this.membresiaVigente=null;
        this.membresiaEstadoError='';
        this.pasoMembresia=1;
        this.gdMembresiaFormularioAbierto=false;
        this.cargarMembresias();
        this.cargarPagos();
        this.cargarDashboard();
        this.cargarCaja();
      },
      error:e=>{
        this.membresiaGuardando=false;
        if(!renovando && /membresía vigente|proceso de renovación/i.test(JSON.stringify(e?.error||{}))){
          this.pasoMembresia=1;
          this.consultarEstadoMembresiaSocio();
          this.error='El socio tiene una membresía vigente. Revisa el plan y confirma su renovación; no se registró un segundo cobro.';
          return;
        }
        this.mostrarError(e);
      }
    });
  }

  /** Evita precios gratuitos accidentales y nombres con meses contradictorios. */
  get planMesesEnNombre():number {
    const match=String(this.planForm?.nombre||'').match(/\b(\d{1,2})\s*mes(?:es)?\b/i);
    return match ? Number(match[1]) : 0;
  }

  guardarPlan(){
    if(this.guardandoPlan)return;
    this.planError='';
    const datos:any={...this.planForm};
    datos.nombre=String(datos.nombre||'').trim();
    const duracion=Number(datos.duracion_meses);
    const precio=Number(datos.precio);
    if(!datos.nombre || datos.nombre.length>100){
      this.planError='Escribe el nombre del plan (máximo 100 caracteres).';return;
    }
    if(!Number.isInteger(duracion)||duracion<1||duracion>36){
      this.planError='La duración debe ser de 1 a 36 meses.';return;
    }
    if(datos.precio===null || datos.precio==='' || !Number.isFinite(precio)||precio<0 || Math.abs(Math.round(precio*100)-precio*100)>0.000001){
      this.planError='Ingresa un precio válido en soles, con máximo dos decimales.';return;
    }
    if(precio===0 && !this.planGratisConfirmado){
      this.planError='El precio S/ 0.00 crea una tarifa gratuita. Confírmalo o escribe el precio correcto.';return;
    }
    if(this.planMesesEnNombre && this.planMesesEnNombre!==duracion){
      this.planError='El nombre dice '+this.planMesesEnNombre+' meses, pero la duración configurada es '+duracion+'. Corrige uno de los dos antes de guardar.';return;
    }
    const mismoNombre=(v:any)=>String(v||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
    const duplicado=this.planesMembresia.find((p:any)=>
      mismoNombre(p.nombre)===mismoNombre(datos.nombre)
      && Number(p.id_membresia)!==Number(this.planEditandoId)
    );
    if(duplicado){
      this.planError='Ya existe un plan con ese nombre. Escribe uno diferente o utiliza «Editar» en el plan existente.';
      return;
    }
    datos.duracion_meses=duracion;
    datos.precio=precio;
    datos.beneficios=String(datos.beneficios_texto||'')
      .split('\n').map((x:string)=>x.trim()).filter((x:string)=>Boolean(x));
    delete datos.beneficios_texto;
    if(datos.beneficios.length>12 || datos.beneficios.some((x:string)=>x.length>150)){
      this.planError='Agrega máximo 12 beneficios de 150 caracteres cada uno.';return;
    }
    if(String(datos.descripcion||'').length>500){
      this.planError='La descripción permite máximo 500 caracteres.';return;
    }

    const eraEdicion=Number(this.planEditandoId)>0;
    const req=eraEdicion
      ? this.api.actualizarMembresia(this.planEditandoId,datos)
      : this.api.crearMembresia(datos);

    this.guardandoPlan=true;
    req.pipe(timeout(12000)).subscribe({
      next:r=>{
        const id=Number(r?.id_membresia ?? this.planEditandoId ?? 0);
        if(!id){
          this.guardandoPlan=false;
          this.planError='Laravel respondió, pero no devolvió el ID del plan. Revisa la lista antes de volver a guardar.';
          return;
        }
        // La respuesta al POST/PUT no basta: confirmar consulta posterior en MySQL.
        this.api.membresiasDisponibles().pipe(timeout(12000)).subscribe({
          next:lista=>{
            this.guardandoPlan=false;
            if(!Array.isArray(lista)){
              this.planError='Laravel confirmó el guardado, pero la consulta de planes no devolvió una lista válida. No repitas el registro hasta verificar MySQL.';
              return;
            }
            this.planesMembresia=lista;
            this.membresiasDisponibles=lista.filter((x:any)=>String(x.estado||'').toLowerCase()==='activo');
            this.planesError='';
            this.planesCargando=false;
            const comprobado=lista.find((x:any)=>Number(x.id_membresia)===id);
            if(!comprobado || String(comprobado.nombre).trim()!==datos.nombre
                || Number(comprobado.duracion_meses)!==duracion
                || Number(comprobado.precio)!==precio){
              this.planError='Laravel respondió al guardado, pero la lista de MySQL no coincide. Comprueba el registro antes de volver a intentarlo.';
              return;
            }
            this.cancelarEdicionPlan();
            this.mostrarOtrosPlanes=true;
            this.ok(eraEdicion?'Cambios de tarifa guardados y verificados en MySQL':'Tarifa creada y verificada en MySQL');
            this.cargarDashboard();
          },
          error:e=>{
            this.guardandoPlan=false;
            this.planError='Laravel aceptó el guardado, pero no se pudo comprobar la lectura en MySQL. Consulta los planes antes de volver a enviarlo.';
            this.mostrarError(e);
          }
        });
      },
      error:e=>{
        this.guardandoPlan=false;
        const respuesta=String(e?.error?.errors?.nombre?.[0]||e?.error?.message||e?.error?.mensaje||'');
        if((Number(e?.status)===422 || Number(e?.status)===409)
           && /already been taken|ya existe|duplicad|unique/i.test(respuesta)){
          this.error='';
          this.planError='Ya existe un plan con ese nombre. Cambia el nombre o edita el plan registrado.';
        }else{
          this.mostrarError(e);
          this.planError=this.error||'No se pudo guardar la tarifa. Verifica los datos y la conexión.';
        }
      }
    });
  }
  editarPlan(p:any){
    this.planEditandoId=Number(p.id_membresia||0);
    this.planError='';
    this.planGratisConfirmado=Number(p.precio)===0;
    this.planForm={
      nombre:p.nombre,
      duracion_meses:p.duracion_meses,
      precio:p.precio,
      descripcion:p.descripcion||'',
      beneficios_texto:Array.isArray(p.beneficios)?p.beneficios.join('\n'):'',
      permite_reservas:p.permite_reservas!==false,
      estado:p.estado
    };
    window.scrollTo({top:0,behavior:'smooth'});
  }
  cancelarEdicionPlan(){
    this.planEditandoId=0;
    this.planError='';
    this.planGratisConfirmado=false;
    this.planForm={nombre:'',duracion_meses:1,precio:null,descripcion:'',beneficios_texto:'',permite_reservas:true,estado:'Activo'};
  }
  desactivarPlan(id:number){
    if(!confirm('¿Desactivar esta tarifa? Se conservarán las membresías y los pagos de los socios.'))return;
    this.api.eliminarMembresia(id).pipe(timeout(12000)).subscribe({
      next:()=>{
        this.api.membresiasDisponibles().pipe(timeout(12000)).subscribe({
          next:lista=>{
            if(!Array.isArray(lista)){this.planesError='No se pudo comprobar la baja de la tarifa en MySQL.';return;}
            this.planesMembresia=lista;
            this.membresiasDisponibles=lista.filter((x:any)=>String(x.estado||'').toLowerCase()==='activo');
            if(String(lista.find((p:any)=>Number(p.id_membresia)===Number(id))?.estado||'').toLowerCase()!=='inactivo'){
              this.planError='La tarifa no aparece desactivada en MySQL. Comprueba el estado antes de repetir.';return;
            }
            this.ok('Tarifa desactivada y verificada en MySQL');
            this.cargarDashboard();
          },
          error:e=>{this.mostrarError(e);this.planesError='La tarifa se procesó, pero no se pudo confirmar su estado en MySQL.';}
        });
      },
      error:e=>{this.mostrarError(e);this.planError=this.error;}
    });
  }

  guardarEntrenador(){
    const datos={...this.entrenadorForm};
    if(this.entrenadorEditandoId){
      delete datos.crear_acceso;
      delete datos.nombre_usuario;
      delete datos.contrasena;
    }

    const req=this.entrenadorEditandoId
      ? this.api.actualizarEntrenador(this.entrenadorEditandoId,datos)
      : this.api.crearEntrenador(datos);

    req.subscribe({
      next:r=>{
        this.ok(r?.mensaje || (this.entrenadorEditandoId ? 'Entrenador actualizado' : 'Entrenador principal registrado'));
        this.cancelarEdicionEntrenador();
        this.cargarEntrenadores();
        this.cargarUsuarios();
      },
      error:e=>this.mostrarError(e)
    });
  }

  editarEntrenador(e:any){
    this.entrenadorEditandoId=Number(e.id_entrenador||0);
    this.entrenadorForm={
      dni:e.dni||'',
      nombres:e.nombres||'',
      apellidos:e.apellidos||'',
      telefono:e.telefono||'',
      correo:e.correo||'',
      especialidad:e.especialidad||'',
      fecha_contratacion:String(e.fecha_contratacion||this.fechaLocalHoy()).slice(0,10),
      salario:Number(e.salario||0),
      estado:e.estado||'Activo',
      crear_acceso:false,
      nombre_usuario:'',
      contrasena:''
    };
    window.scrollTo({top:0,behavior:'smooth'});
  }

  cancelarEdicionEntrenador(){
    this.entrenadorEditandoId=0;
    this.entrenadorForm={dni:'',nombres:'',apellidos:'',telefono:'',correo:'',especialidad:'',fecha_contratacion:this.fechaLocalHoy(),salario:0,estado:'Activo',crear_acceso:true,nombre_usuario:'',contrasena:''};
  }

  guardarClase(){
    const entrenadorPrincipal=this.entrenadores.find((e:any)=>String(e?.estado||'').toLowerCase()==='activo');
    if(!entrenadorPrincipal){
      this.error='Primero registra el entrenador principal antes de programar una clase.';
      return;
    }
    this.claseForm.id_entrenador=Number(entrenadorPrincipal.id_entrenador);
    const datos={...this.claseForm,hora_inicio:String(this.claseForm.hora_inicio||'').slice(0,5),hora_fin:String(this.claseForm.hora_fin||'').slice(0,5)};
    const req=this.claseEditandoId
      ? this.api.actualizarClase(this.claseEditandoId,datos)
      : this.api.crearClase(datos);
    req.subscribe({
      next:()=>{
        this.ok(this.claseEditandoId?'Clase actualizada correctamente':'Clase registrada');
        this.cancelarEdicionClase();
        this.cargarClases();
        this.cargarDashboard();
      },
      error:e=>this.mostrarError(e)
    });
  }
  editarClase(c:any){
    this.claseEditandoId=c.id_clase;
    this.claseForm={
      id_entrenador:c.id_entrenador??null,
      nombre:c.nombre||'',
      descripcion:c.descripcion||'',
      dia_semana:c.dia_semana||'Lunes',
      hora_inicio:String(c.hora_inicio||'08:00').slice(0,5),
      hora_fin:String(c.hora_fin||'09:00').slice(0,5),
      cupo_maximo:Number(c.cupo_maximo||15),
      estado:c.estado||'Activo'
    };
    window.scrollTo({top:0,behavior:'smooth'});
  }
  cancelarEdicionClase(){
    this.claseEditandoId=0;
    this.claseForm={id_entrenador:this.entrenadores[0]?.id_entrenador??null,nombre:'',descripcion:'',dia_semana:'Lunes',hora_inicio:'08:00',hora_fin:'09:00',cupo_maximo:15,estado:'Activo'};
  }
  desactivarClase(id:number){ if(!confirm('¿Desactivar esta clase?')) return; this.api.desactivarClase(id).subscribe({next:()=>{this.ok('Clase desactivada');this.cancelarEdicionClase();this.cargarClases();this.cargarReservas();this.cargarDashboard();},error:e=>this.mostrarError(e)}); }

  registrarAccesoPorCodigo(){
    const codigo=String(this.asistenciaCodigo||'').trim();
    if(!codigo){this.error='Escanea o escribe el código del socio.';return;}
    if(this.procesandoAccesoCodigo)return;

    this.procesandoAccesoCodigo=true;
    this.error='';
    this.api.registrarAccesoCodigo(codigo).subscribe({
      next:r=>{
        this.procesandoAccesoCodigo=false;
        this.ultimoAccesoCodigo=r;
        this.asistenciaCodigo='';
        this.ok(r?.mensaje||'Acceso registrado');
        this.cargarAsistencias();
        this.cargarDashboard();
      },
      error:e=>{
        this.procesandoAccesoCodigo=false;
        this.ultimoAccesoCodigo=null;
        this.mostrarError(e);
      }
    });
  }
  registrarEntrada(){
    if(this.asistenciaGuardando)return;
    if(!this.asistenciaCliente){this.error='Selecciona un socio para registrar su entrada.';return;}
    this.asistenciaGuardando=true;
    this.api.registrarEntrada(this.asistenciaCliente).subscribe({
      next:r=>{this.asistenciaGuardando=false;this.ok(r?.mensaje||'Entrada registrada');this.cargarAsistencias();this.cargarDashboard();},
      error:e=>{this.asistenciaGuardando=false;this.mostrarError(e);}
    });
  }
  registrarSalida(){
    if(this.asistenciaGuardando)return;
    if(!this.asistenciaCliente){this.error='Selecciona un socio para registrar su salida.';return;}
    this.asistenciaGuardando=true;
    this.api.registrarSalida(this.asistenciaCliente).subscribe({
      next:r=>{this.asistenciaGuardando=false;this.ok(r?.mensaje||'Salida registrada');this.cargarAsistencias();this.cargarDashboard();},
      error:e=>{this.asistenciaGuardando=false;this.mostrarError(e);}
    });
  }

  guardarProveedor(){
    const datos={...this.proveedorForm};
    const req=this.proveedorEditandoId
      ? this.api.actualizarProveedor(this.proveedorEditandoId,datos)
      : this.api.crearProveedor(datos);
    req.subscribe({
      next:()=>{
        this.ok(this.proveedorEditandoId?'Proveedor actualizado correctamente':'Proveedor registrado');
        this.cancelarEdicionProveedor();
        this.cargarProveedores();
      },
      error:e=>this.mostrarError(e)
    });
  }
  editarProveedor(p:any){
    this.proveedorEditandoId=p.id_proveedor;
    this.proveedorForm={
      ruc:p.ruc||'',razon_social:p.razon_social||'',contacto:p.contacto||'',
      telefono:p.telefono||'',correo:p.correo||'',direccion:p.direccion||'',estado:p.estado||'Activo'
    };
    window.scrollTo({top:0,behavior:'smooth'});
  }
  cancelarEdicionProveedor(){
    this.proveedorEditandoId=0;
    this.proveedorForm={ruc:'',razon_social:'',contacto:'',telefono:'',correo:'',direccion:'',estado:'Activo'};
  }
  desactivarProveedor(id:number){
    if(!confirm('¿Desactivar este proveedor?'))return;
    this.api.desactivarProveedor(id).subscribe({
      next:r=>{this.ok(r.mensaje||'Proveedor desactivado');this.cancelarEdicionProveedor();this.cargarProveedores();},
      error:e=>this.mostrarError(e)
    });
  }

  agregarItemCompra(){ if(!this.compraForm.id_producto || Number(this.compraForm.cantidad)<1 || Number(this.compraForm.precio_compra)<=0){this.error='Selecciona producto, cantidad y precio de compra.';return;} if(this.compraItems.some(i=>i.id_producto===this.compraForm.id_producto)){this.error='Ese producto ya está en la compra.';return;} this.compraItems.push({id_producto:this.compraForm.id_producto,cantidad:Number(this.compraForm.cantidad),precio_compra:Number(this.compraForm.precio_compra)});this.compraForm.id_producto=0;this.compraForm.cantidad=1;this.compraForm.precio_compra=0; }
  quitarItemCompra(i:number){this.compraItems.splice(i,1);}
  registrarCompra(){
    if(this.compraGuardando)return;
    if(!this.compraForm.id_proveedor || !this.compraItems.length){this.error='Selecciona el proveedor y agrega productos antes de guardar.';return;}
    const numero=String(this.compraForm.numero_comprobante||'').trim();
    if(!numero){this.error='Escribe el número de comprobante para guardar la compra.';return;}
    const datos={id_proveedor:this.compraForm.id_proveedor,tipo_comprobante:this.compraForm.tipo_comprobante,numero_comprobante:numero,items:this.compraItems};
    this.compraGuardando=true;
    this.error='';
    this.api.registrarCompra(datos).subscribe({
      next:r=>{
        this.compraGuardando=false;
        this.ok(r?.mensaje||'Compra registrada');
        this.compraForm={id_proveedor:0,id_producto:0,cantidad:1,precio_compra:0,tipo_comprobante:'Factura',numero_comprobante:''};
        this.compraItems=[];
        this.cargarCompras();this.cargarProductos();this.cargarKardex();this.cargarDashboard();
      },
      error:e=>{this.compraGuardando=false;this.mostrarError(e);}
    });
  }
  anularCompra(id:number){ if(!confirm('¿Anular esta compra?')) return; this.api.anularCompra(id).subscribe({next:r=>{this.ok(r.mensaje||'Compra anulada');this.cargarCompras();this.cargarProductos();this.cargarKardex();this.cargarDashboard();},error:e=>this.mostrarError(e)}); }

  ventaGuardando = false;
  compraGuardando = false;
  asistenciaGuardando = false;
  revisarMembresiaDesdeReserva():void {
    const socio=Number(this.reservaForm?.id_cliente||0);
    this.cambiarSegcion('membresias');
    if(!socio)return;
    setTimeout(()=>{
      this.membresiaForm.id_cliente=socio;
      this.consultarEstadoMembresiaSocio();
    },0);
  }
  moduloPendienteTrasCaja: 'membresias' | 'ventas' | null = null;
  irACajaParaContinuar(modulo: 'membresias' | 'ventas'):void {
    this.moduloPendienteTrasCaja=modulo;
    this.cambiarSegcion('caja');
  }
  volverAlCobroPendiente():void {
    const pendiente=this.moduloPendienteTrasCaja;
    if(!pendiente)return;
    this.moduloPendienteTrasCaja=null;
    this.cambiarSegcion(pendiente);
  }
  agregarItemVenta(){ if(!this.ventaForm.id_producto || Number(this.ventaForm.cantidad)<1){this.error='Selecciona producto y cantidad.';return;} const p=this.productos.find(x=>x.id_producto===this.ventaForm.id_producto); if(!p || Number(p.stock)<Number(this.ventaForm.cantidad)){this.error='Stock insuficiente para agregar ese producto.';return;} if(this.ventaItems.some(i=>i.id_producto===this.ventaForm.id_producto)){this.error='Ese producto ya está en el carrito.';return;} this.error='';this.ventaItems.push({id_producto:this.ventaForm.id_producto,cantidad:Number(this.ventaForm.cantidad)});this.ventaForm.id_producto=0;this.ventaForm.cantidad=1; }
  quitarItemVenta(i:number){this.ventaItems.splice(i,1);}
  get totalVentaPreview():number{return this.ventaItems.reduce((s,i)=>s+(Number(i.cantidad)*this.precioProducto(i.id_producto)),0);}
  get subtotalVentaPreview():number{const f=1+(Number(this.ventaForm.igv_porcentaje||0)/100);return f>0?this.totalVentaPreview/f:this.totalVentaPreview;}
  get igvVentaPreview():number{return this.totalVentaPreview-this.subtotalVentaPreview;}
  registrarVenta(){
    if(this.ventaGuardando)return;
    if(!this.caja?.caja_abierta){this.error='Abre Caja antes de registrar una venta.';return;}
    if(!this.ventaForm.id_cliente){this.error='Selecciona el socio que realiza la compra.';return;}
    if(!this.ventaItems.length){this.error='Agrega al menos un producto al carrito.';return;}
    if(this.ventaForm.metodo_pago!=='Efectivo' && !String(this.ventaForm.numero_operacion||'').trim()){
      this.error='Ingresa el número de operación para el método de pago seleccionado.';
      return;
    }
    const datos={
      id_cliente:this.ventaForm.id_cliente||null,
      tipo_comprobante:this.ventaForm.tipo_comprobante,
      metodo_pago:this.ventaForm.metodo_pago,
      numero_operacion:this.ventaForm.metodo_pago==='Efectivo'?null:String(this.ventaForm.numero_operacion||'').trim(),
      igv_porcentaje:this.ventaForm.igv_porcentaje,
      items:this.ventaItems
    };
    this.ventaGuardando=true;
    this.api.registrarVenta(datos).subscribe({
      next:r=>{
        this.ventaGuardando=false;
        const numero=r?.numero_venta ? ` · Referencia interna ${r.numero_venta}` : '';
        this.ok((r.mensaje||'Venta registrada')+numero);
        this.ventaForm={id_cliente:0,id_producto:0,cantidad:1,tipo_comprobante:'Boleta',numero_comprobante:'',metodo_pago:'Efectivo',numero_operacion:'',igv_porcentaje:18};
        this.ventaItems=[];
        this.cargarVentas();this.cargarProductos();this.cargarKardex();this.cargarCaja();this.cargarDashboard();
      },
      error:e=>{this.ventaGuardando=false;this.mostrarError(e);}
    });
  }
  abrirRegistroBoletaVenta(venta:any):void{
    if(!venta || String(venta.estado||'').toLowerCase()==='anulado')return;
    const id=Number(venta.id_venta || venta.id || 0);
    if(!id)return;
    this.ventaBoletaSeleccionada=venta;
    this.boletaSunatForm={
      tipo_documento:'03',
      serie:'',
      correlativo:null,
      fecha_emision:this.fechaLocalHoy(),
      ruc_emisor:'',
      razon_social_emisor:'',
      direccion_emisor:'',
      tipo_documento_cliente:venta.cliente?.dni?'1':'',
      numero_documento_cliente:String(venta.cliente?.dni||''),
      nombre_cliente:this.nombreClienteVenta(venta.cliente),
      total:Number(venta.total||0),
      operaciones_gravadas:Number(venta.subtotal||0),
      igv:Number(venta.igv||0),
      operaciones_inafectas:0,
      operaciones_exoneradas:0,
      moneda:'PEN',
      estado_sunat:'INFORMADA',
      cdr_codigo:'',
      valor_resumen:'',
      qr_texto:'',
      proveedor_emision:'SUNAT SEE-SOL',
      referencia_proveedor:''
    };
    this.error='';
  }
  cerrarRegistroBoletaVenta():void{
    if(this.guardandoBoletaSunat)return;
    this.ventaBoletaSeleccionada=null;
    this.boletaSunatForm={};
  }
  vincularBoletaElectronicaVenta():void{
    if(this.guardandoBoletaSunat || !this.ventaBoletaSeleccionada)return;
    const id=Number(this.ventaBoletaSeleccionada.id_venta||this.ventaBoletaSeleccionada.id);
    if(!id)return;
    this.guardandoBoletaSunat=true;
    this.error='';
    this.api.registrarBoletaElectronicaVenta(id,{...this.boletaSunatForm}).subscribe({
      next:r=>{
        this.guardandoBoletaSunat=false;
        this.ventaBoletaSeleccionada=null;
        this.boletaSunatForm={};
        this.ok(r?.mensaje||'Boleta electrónica vinculada. Verifica su validez en SUNAT.');
        this.cargarVentas();
      },
      error:e=>{this.guardandoBoletaSunat=false;this.mostrarError(e);}
    });
  }
  anularVenta(id:number){const motivo=prompt('Motivo de la anulación (mínimo 5 caracteres):');if(!motivo||motivo.trim().length<5)return;this.api.anularVenta(id,motivo.trim()).subscribe({next:r=>{this.ok(r.mensaje||'Venta anulada');this.cargarVentas();this.cargarProductos();this.cargarKardex();this.cargarCaja();this.cargarDashboard();},error:e=>this.mostrarError(e)});}
  nombreProducto(id:number):string{return this.productos.find(p=>p.id_producto===id)?.nombre_producto||'Producto';}
  precioProducto(id:number):number{return Number(this.productos.find(p=>p.id_producto===id)?.precio_venta||0);}

  guardarCategoria(){
    const datos={...this.categoriaForm};
    const req=this.categoriaEditandoId
      ? this.api.actualizarCategoria(this.categoriaEditandoId,datos)
      : this.api.crearCategoria(datos);
    req.subscribe({
      next:()=>{
        this.ok(this.categoriaEditandoId?'Categoría actualizada correctamente':'Categoría registrada');
        this.cancelarEdicionCategoria();
        this.cargarCategorias();
      },
      error:e=>this.mostrarError(e)
    });
  }
  editarCategoria(cat:any){
    this.categoriaEditandoId=cat.id_categoria;
    this.categoriaForm={nombre_categoria:cat.nombre_categoria||'',descripcion:cat.descripcion||'',estado:cat.estado||'Activo'};
    window.scrollTo({top:0,behavior:'smooth'});
  }
  cancelarEdicionCategoria(){
    this.categoriaEditandoId=0;
    this.categoriaForm={nombre_categoria:'',descripcion:'',estado:'Activo'};
  }
  desactivarCategoria(id:number){ if(!confirm('¿Desactivar esta categoría?')) return; this.api.eliminarCategoria(id).subscribe({next:r=>{this.ok(r.mensaje||'Categoría desactivada');this.cancelarEdicionCategoria();this.cargarCategorias();},error:e=>this.mostrarError(e)}); }

  clienteSeleccionadoRutina():any|null {
    return this.clientes.find((c:any)=>
      Number(c.id_cliente)===Number(this.rutinaForm.id_cliente)) || null;
  }

  /** Sugerencias iniciales de la semana 06: se revisan y guardan por el
   * entrenador desde el formulario existente, nunca se almacenan solas.
   * Evitar cargas máximas o rutinas médicas calculadas automáticamente.
   */
  prepararRutinaSegunPerfil():void {
    if (this.rutinaEditandoId) return;
    const cliente=this.clienteSeleccionadoRutina();
    if (!cliente) {
      this.error='Selecciona un socio registrado para preparar su rutina.';
      return;
    }
    if (String(this.rutinaForm.nombre_rutina||'').trim() ||
        this.rutinaDetallesForm.some((d:any)=>String(d.ejercicio||'').trim())) {
      this.error='Ya hay una rutina escrita. Guarda o limpia el formulario antes de generar otra propuesta.';
      return;
    }
    const nivelOriginal=String(cliente.nivel_entrenamiento||'').toLowerCase();
    const nivel=nivelOriginal.includes('avanz')?'Avanzado'
      :nivelOriginal.includes('intermed')?'Intermedio':'Principiante';
    const enfoqueOriginal=String(cliente.enfoque_entrenamiento||'').toLowerCase();
    const tipo=enfoqueOriginal.includes('cardio') || enfoqueOriginal.includes('peso') ||
      enfoqueOriginal.includes('aerob')?'Cardiovascular'
      :enfoqueOriginal.includes('cross')?'Funcional'
      :enfoqueOriginal.includes('masa') || enfoqueOriginal.includes('fuerza')?'Fuerza'
      :enfoqueOriginal.includes('tonif')?'Tonificación':'General';
    const ejercicios:Record<string,string[]>={
      Cardiovascular:['Marcha o caminata controlada','Movilidad de cuerpo completo','Sentadilla asistida'],
      Funcional:['Sentadilla con peso corporal','Remo con banda elástica','Paso lateral controlado'],
      Fuerza:['Sentadilla con peso corporal','Remo con banda elástica','Flexión inclinada'],
      Tonificación:['Sentadilla asistida','Puente de glúteos','Remo con banda elástica'],
      General:['Movilidad articular','Sentadilla asistida','Estiramiento dinámico suave']
    };
    const series=nivel==='Principiante'?2:3;
    const repeticiones=nivel==='Avanzado'?12:10;
    this.rutinaForm.nombre_rutina=`Plan ${tipo} - ${nivel}`;
    this.rutinaForm.objetivo=tipo==='Cardiovascular'?'Mejorar resistencia y movilidad'
      :tipo==='Fuerza'?'Desarrollar fuerza progresivamente'
      :tipo==='Tonificación'?'Mejorar condición muscular'
      :'Mejorar condición física y técnica';
    this.rutinaForm.descripcion=`Propuesta inicial para nivel ${nivel.toLowerCase()}, enfoque ${tipo.toLowerCase()}. El entrenador debe revisar condiciones personales, técnica y progresión antes de asignarla.`;
    this.rutinaDetallesForm=ejercicios[tipo].map(ejercicio=>({
      ejercicio,series,repeticiones,peso_recomendado:null,
      descanso_segundos:60,observaciones:'Ajustar tiempo, carga y técnica con el entrenador.'
    }));
    this.error='';
    this.ok('Propuesta preparada. Revisa los ejercicios antes de asignarla al socio.');
  }

  guardarRutina(){
    if(!this.entrenadorPrincipalActivo){
      this.error='Registra un entrenador activo antes de guardar la rutina.';return;
    }
    this.rutinaForm.id_entrenador=Number(this.entrenadorPrincipalActivo.id_entrenador);
    if(!this.rutinaForm.id_cliente){
      this.error='Selecciona un socio antes de guardar la rutina.';return;
    }

    const detalles=(this.rutinaDetallesForm||[])
      .map((d:any)=>({
        ejercicio:String(d.ejercicio||'').trim(),
        series:Number(d.series||0),
        repeticiones:Number(d.repeticiones||0),
        peso_recomendado:d.peso_recomendado===''||d.peso_recomendado===null?null:Number(d.peso_recomendado),
        descanso_segundos:d.descanso_segundos===''||d.descanso_segundos===null?null:Number(d.descanso_segundos),
        observaciones:String(d.observaciones||'').trim()||null
      }))
      .filter((d:any)=>d.ejercicio);

    if(!detalles.length){
      this.error='Agrega al menos un ejercicio a la rutina.';
      return;
    }
    if(detalles.some((d:any)=>d.series<1 || d.repeticiones<1)){
      this.error='Cada ejercicio debe tener series y repeticiones válidas.';
      return;
    }

    const datos={...this.rutinaForm,detalles};
    if(!datos.fecha_fin) datos.fecha_fin=null;

    const eraEdicion=Boolean(this.rutinaEditandoId);
    const idSolicitud=!eraEdicion ? Number(this.solicitudRutinaIdPendiente||0) : 0;
    const req=eraEdicion
      ? this.api.actualizarRutina(this.rutinaEditandoId,datos)
      : this.api.crearRutina(datos);

    req.subscribe({
      next:()=>{
        this.cancelarEdicionRutina();
        this.cargarRutinas();

        if(idSolicitud){
          this.api.responderSoporte(
            idSolicitud,
            'Tu rutina completa ya fue asignada por Mallqui Gym. Revísala en Rutinas: allí encontrarás ejercicios, series, repeticiones, carga y descansos.',
            'Cerrado'
          ).subscribe({
            next:()=>{
              this.solicitudRutinaIdPendiente=0;
              this.solicitudRutinaContexto=null;
              this.ok('Rutina completa asignada y cliente notificado');
              this.cargarDashboard();
            },
            error:()=>{
              this.ok('Rutina guardada. La solicitud sigue pendiente de cerrar en Soporte.');
              this.cargarDashboard();
            }
          });
          return;
        }

        this.ok(eraEdicion?'Rutina y ejercicios actualizados':'Rutina completa asignada');
        this.cargarDashboard();
      },
      error:e=>this.mostrarError(e)
    });
  }

  agregarEjercicioRutina(){
    this.rutinaDetallesForm.push({ejercicio:'',series:3,repeticiones:12,peso_recomendado:null,descanso_segundos:60,observaciones:''});
  }

  quitarEjercicioRutina(index:number){
    if(this.rutinaDetallesForm.length<=1)return;
    this.rutinaDetallesForm.splice(index,1);
  }

  editarRutina(r:any){
    this.rutinaEditandoId=r.id_rutina;
    this.rutinaForm={
      id_cliente:Number(r.id_cliente||r.cliente?.id_cliente||0),
      id_entrenador:Number(r.id_entrenador||r.entrenador?.id_entrenador||0),
      nombre_rutina:r.nombre_rutina||'',
      objetivo:r.objetivo||'',
      descripcion:r.descripcion||'',
      fecha_inicio:String(r.fecha_inicio||'').slice(0,10),
      fecha_fin:r.fecha_fin?String(r.fecha_fin).slice(0,10):'',
      estado:r.estado||'Activo'
    };
    const detalles=Array.isArray(r.detalles)?r.detalles:[];
    this.rutinaDetallesForm=detalles.length
      ? detalles.map((d:any)=>({
          ejercicio:d.ejercicio||'',
          series:Number(d.series||3),
          repeticiones:Number(d.repeticiones||12),
          peso_recomendado:d.peso_recomendado===null?null:Number(d.peso_recomendado),
          descanso_segundos:d.descanso_segundos===null?60:Number(d.descanso_segundos||60),
          observaciones:d.observaciones||''
        }))
      : [{ejercicio:'',series:3,repeticiones:12,peso_recomendado:null,descanso_segundos:60,observaciones:''}];
    this.solicitudRutinaContexto=null;
    this.solicitudRutinaIdPendiente=0;
    window.scrollTo({top:0,behavior:'smooth'});
  }

  cancelarEdicionRutina(){
    this.rutinaEditandoId=0;
    this.rutinaForm={id_cliente:0,id_entrenador:Number(this.entrenadores[0]?.id_entrenador||0),nombre_rutina:'',objetivo:'',descripcion:'',fecha_inicio:this.fechaLocalHoy(),fecha_fin:'',estado:'Activo'};
    this.rutinaDetallesForm=[{ejercicio:'',series:3,repeticiones:12,peso_recomendado:null,descanso_segundos:60,observaciones:''}];
  }
  desactivarRutina(id:number){ if(!confirm('¿Desactivar esta rutina?')) return; this.api.eliminarRutina(id).subscribe({next:r=>{this.ok(r.mensaje||'Rutina desactivada');this.cancelarEdicionRutina();this.cargarRutinas();},error:e=>this.mostrarError(e)}); }

  get fechaMinimaReserva():string{
    const hoy=new Date();
    return [
      hoy.getFullYear(),
      String(hoy.getMonth()+1).padStart(2,'0'),
      String(hoy.getDate()).padStart(2,'0')
    ].join('-');
  }

  editarReservaAdmin(reserva:any):void{
    if(!this.reservaAdmiteCambioEstado(reserva)){
      this.error='No se puede editar una reserva finalizada o cancelada.';
      return;
    }
    this.reservaEditandoId=Number(reserva.id_reserva);
    this.reservaForm={
      id_cliente:Number(reserva.id_cliente||reserva.cliente?.id_cliente||0),
      id_clase:Number(reserva.id_clase||reserva.clase?.id_clase||0),
      fecha_clase:String(reserva.fecha_clase||'').slice(0,10)
    };
    this.error='';
    window.scrollTo({top:0,behavior:'smooth'});
  }

  cancelarEdicionReservaAdmin():void{
    this.reservaEditandoId=0;
    this.reservaGuardando=false;
    this.reservaError='';
    this.reservaForm={id_cliente:0,id_clase:0,fecha_clase:''};
  }

  /** Los horarios se guardan como días de semana en la base de datos. */
  get claseSeleccionadaReserva():any {
    return this.clases.find((clase:any)=>
      Number(clase?.id_clase)===Number(this.reservaForm?.id_clase||0));
  }

  get diaClaseSeleccionada():string {
    return String(this.claseSeleccionadaReserva?.dia_semana||'').trim();
  }

  private indiceDiaReserva(valor:string):number {
    const dias=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
    const normalizado=String(valor||'').trim().toLocaleLowerCase('es')
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    return dias.indexOf(normalizado);
  }

  private diaFechaReserva(fecha:string):number {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha))return -1;
    const [y,m,d]=fecha.split('-').map(Number);
    const valor=new Date(Date.UTC(y,m-1,d,12));
    if(valor.getUTCFullYear()!==y||valor.getUTCMonth()!==m-1||valor.getUTCDate()!==d)return -1;
    return valor.getUTCDay();
  }

  get fechaCoincideConClase():boolean {
    const dia=this.indiceDiaReserva(this.diaClaseSeleccionada);
    const fecha=String(this.reservaForm?.fecha_clase||'').slice(0,10);
    // Si una clase heredada carece de día, Laravel sigue validando el horario.
    return dia<0 || this.diaFechaReserva(fecha)<0 || this.diaFechaReserva(fecha)===dia;
  }

  get fechaSugeridaReserva():string {
    const clase=this.claseSeleccionadaReserva;
    const dia=this.indiceDiaReserva(String(clase?.dia_semana||''));
    if(dia<0)return '';
    const hoy=this.fechaMinimaReserva;
    const [year,month,day]=hoy.split('-').map(Number);
    const date=new Date(Date.UTC(year,month-1,day,12));
    const salto=(dia-date.getUTCDay()+7)%7;
    date.setUTCDate(date.getUTCDate()+salto);
    if(salto===0 && clase?.hora_inicio){
      const partes=String(clase.hora_inicio).split(':');
      const hora=Number(partes[0]||0),minuto=Number(partes[1]||0),ahora=new Date();
      if(ahora.getHours()>hora || (ahora.getHours()===hora && ahora.getMinutes()>=minuto)){
        date.setUTCDate(date.getUTCDate()+7);
      }
    }
    return date.toISOString().slice(0,10);
  }

  ajustarFechaAlElegirClase():void {
    this.reservaError='';
    const fecha=String(this.reservaForm?.fecha_clase||'');
    if(!fecha || fecha<this.fechaMinimaReserva || !this.fechaCoincideConClase){
      const sugerida=this.fechaSugeridaReserva;
      if(sugerida)this.reservaForm.fecha_clase=sugerida;
    }
  }

  usarFechaSugeridaReserva():void {
    if(this.fechaSugeridaReserva)this.reservaForm.fecha_clase=this.fechaSugeridaReserva;
    this.reservaError='';
  }

  /** Evita enviar una reserva en un día diferente al horario real de la clase. */
  get reservaListaParaGuardar(): boolean {
    const socio=Number(this.reservaForm?.id_cliente||0);
    const clase=Number(this.reservaForm?.id_clase||0);
    const fecha=String(this.reservaForm?.fecha_clase||'').slice(0,10);
    return !this.reservaGuardando
      && this.clientes.length>0 && this.clases.length>0
      && socio>0 && clase>0 && this.diaFechaReserva(fecha)>=0
      && fecha>=this.fechaMinimaReserva
      && this.fechaCoincideConClase;
  }

  guardarReservaAdmin():void{
    if(this.reservaGuardando)return;
    const datos={
      id_cliente:Number(this.reservaForm.id_cliente||0),
      id_clase:Number(this.reservaForm.id_clase||0),
      fecha_clase:String(this.reservaForm.fecha_clase||'').slice(0,10)
    };
    if(!datos.id_cliente||!datos.id_clase||!datos.fecha_clase){
      this.reservaError='Selecciona socio, clase y fecha para guardar la reserva.';
      this.error=this.reservaError;
      return;
    }
    if(datos.fecha_clase<this.fechaMinimaReserva){
      this.reservaError='La fecha de la reserva no puede ser anterior a hoy.';
      this.error=this.reservaError;
      return;
    }
    if(!this.fechaCoincideConClase){
      this.reservaError='Esta clase se dicta los '+this.diaClaseSeleccionada+
        '. Selecciona una fecha de ese día para registrarla.';
      this.error=this.reservaError;
      return;
    }
    const editando=this.reservaEditandoId;
    this.reservaGuardando=true;
    this.error='';
    this.reservaError='';
    const peticion=editando
      ?this.api.actualizarReservaAdmin(editando,datos)
      :this.api.crearReservaAdmin(datos);
    peticion.subscribe({
      next:(r:any)=>{
        this.reservaGuardando=false;
        this.cancelarEdicionReservaAdmin();
        this.reservaError='';
        this.ok(r?.mensaje||(editando?'Reserva actualizada':'Reserva registrada'));
        this.cargarReservas();
        this.cargarDashboard();
      },
      error:e=>{
        this.reservaGuardando=false;
        this.mostrarError(e);
        this.reservaError=this.error || 'No se pudo guardar. Comprueba la fecha, la membresía y los cupos disponibles.';
      }
    });
  }

  cancelarReservaAdmin(reserva:any):void{
    if(!this.reservaAdmiteCambioEstado(reserva) || this.menuReservaEnviando)return;
    // La confirmación se realizó dentro de la ventana de Mallqui Gym.
    this.menuReservaEnviando=true;
    this.api.eliminarReservaAdmin(Number(reserva.id_reserva)).subscribe({
      next:(r:any)=>{
        this.menuReservaEnviando=false;
        this.cerrarMenuReserva();
        this.ok(r?.mensaje||'Reserva cancelada');
        if(this.reservaEditandoId===Number(reserva.id_reserva))this.cancelarEdicionReservaAdmin();
        this.cargarReservas();
        this.cargarDashboard();
      },
      error:e=>{
        this.menuReservaEnviando=false;
        this.mostrarError(e);
      }
    });
  }

  /** Los estados finalizados no deben editarse desde los botones del dashboard. */
  reservaAdmiteCambioEstado(reserva:any):boolean{
    return ['Reservada','Confirmada'].includes(String(reserva?.estado||''));
  }

  /** La confirmación de asistencia ocurre en la ventana propia, nunca en el navegador. */
  confirmarAsistenciaReserva(reserva:any,estado:'Asistio'|'NoAsistio'):void{
    if(!this.reservaAdmiteCambioEstado(reserva) || this.menuReservaEnviando)return;
    this.menuReservaEnviando=true;
    this.cambiarEstadoReserva(Number(reserva.id_reserva),estado);
  }

  cambiarEstadoReserva(id:number,estado:string){
    const reserva=this.reservas.find((r:any)=>Number(r.id_reserva)===Number(id));
    if(reserva && !this.reservaAdmiteCambioEstado(reserva)){
      this.menuReservaEnviando=false;
      this.error='La reserva está finalizada o cancelada. Actualiza el listado antes de intentar otra acción.';
      return;
    }
    this.api.cambiarEstadoReserva(id,estado).subscribe({
      next:r=>{
        this.menuReservaEnviando=false;
        this.cerrarMenuReserva();
        this.ok(r.mensaje||'Reserva actualizada');
        this.cargarReservas();
        this.cargarDashboard();
      },
      error:e=>{
        this.menuReservaEnviando=false;
        this.mostrarError(e);
      }
    });
  }

  guardarUsuario(){
    const datos={...this.usuarioForm};
    if(this.usuarioEditandoId && !datos.contrasena) delete datos.contrasena;
    const req=this.usuarioEditandoId
      ? this.api.actualizarUsuario(this.usuarioEditandoId,datos)
      : this.api.crearUsuario(datos);
    req.subscribe({
      next:()=>{
        this.ok(this.usuarioEditandoId?'Usuario actualizado correctamente':'Usuario interno creado');
        this.cancelarEdicionUsuario();
        this.cargarUsuarios();
      },
      error:e=>this.mostrarError(e)
    });
  }
  editarUsuario(u:any){
    this.usuarioEditandoId=u.id_usuario;
    this.usuarioForm={
      nombre_usuario:u.nombre_usuario||'',
      contrasena:'',
      nombres:u.nombres||'',
      apellidos:u.apellidos||'',
      dni:u.dni||'',
      telefono:u.telefono||'',
      correo:u.correo||'',
      rol:u.rol||'Entrenador',
      estado:u.estado||'Activo'
    };
    window.scrollTo({top:0,behavior:'smooth'});
  }
  cancelarEdicionUsuario(){
    this.usuarioEditandoId=0;
    this.usuarioForm={nombre_usuario:'',contrasena:'',nombres:'',apellidos:'',dni:'',telefono:'',correo:'',rol:'Entrenador',estado:'Activo'};
  }
  desactivarUsuario(id:number){ if(!confirm('¿Desactivar este usuario?')) return; this.api.eliminarUsuario(id).subscribe({next:r=>{this.ok(r.mensaje||'Usuario desactivado');this.cancelarEdicionUsuario();this.cargarUsuarios();},error:e=>this.mostrarError(e)}); }

  get auditoriasFiltradas(): any[] {
    const texto=this.auditoriaBusqueda.trim().toLowerCase();
    const metodo=this.auditoriaMetodo.trim().toUpperCase();
    return this.auditorias.filter((a:any)=>{
      const status=Number(a.status)||0;
      const m=String(a.metodo||'').toUpperCase();
      if(metodo && m!==metodo) return false;
      if(this.auditoriaEstado==='ok' && status>=400) return false;
      if(this.auditoriaEstado==='error' && status<400) return false;
      if(this.auditoriaSoloImportantes && !['POST','PUT','PATCH','DELETE'].includes(m) && status<400) return false;
      if(texto){
        const bolsa=[a.usuario,a.id_usuario,a.rol,a.ruta,a.ip,a.metodo,a.status, this.descripcionAuditoria(a), this.areaAuditoria(a.ruta)].map(v=>String(v??'').toLowerCase()).join(' ');
        if(!bolsa.includes(texto)) return false;
      }
      return true;
    });
  }

  get auditoriasPaginadas(): any[] {
    const inicio=(this.auditoriaPagina-1)*this.auditoriaPorPagina;
    return this.auditoriasFiltradas.slice(inicio,inicio+this.auditoriaPorPagina);
  }

  get auditoriaTotalPaginas(): number { return Math.max(1,Math.ceil(this.auditoriasFiltradas.length/this.auditoriaPorPagina)); }
  get auditoriaPaginasVisibles(): number[] {
    const total=this.auditoriaTotalPaginas;
    const desde=Math.max(1,Math.min(this.auditoriaPagina-2,total-4));
    const hasta=Math.min(total,desde+4);
    const paginas:number[]=[];
    for(let i=desde;i<=hasta;i++) paginas.push(i);
    return paginas;
  }
  get auditoriaEventosHoy(): number {
    const clave=this.fechaLocalHoy();
    return this.auditorias.filter((a:any)=>{const d=new Date(a.fecha);return !isNaN(d.getTime())&&this.fechaLocalHoy(d)===clave;}).length;
  }
  get auditoriaUsuariosUnicos(): number {
    return new Set(this.auditorias.map((a:any)=>String(a.usuario||a.id_usuario||'')).filter(Boolean)).size;
  }
  get auditoriaAccionesCriticas(): number {
    return this.auditorias.filter((a:any)=>['POST','PUT','PATCH','DELETE'].includes(String(a.metodo||'').toUpperCase())).length;
  }
  get auditoriaErrores(): number { return this.auditorias.filter((a:any)=>Number(a.status)>=400).length; }

  aplicarFiltrosAuditoria(){ this.auditoriaPagina=1; this.cargarAuditoria(); }
  limpiarFiltrosAuditoria(){
    this.auditoriaFiltros={ruta:'',desde:'',hasta:''};
    this.auditoriaBusqueda=''; this.auditoriaMetodo=''; this.auditoriaEstado=''; this.auditoriaSoloImportantes=false; this.auditoriaPagina=1;
    this.cargarAuditoria();
  }
  auditoriaPaginaAnterior(){ if(this.auditoriaPagina>1)this.auditoriaPagina--; }
  auditoriaPaginaSiguiente(){ if(this.auditoriaPagina<this.auditoriaTotalPaginas)this.auditoriaPagina++; }
  accionAuditoria(metodo:any): string {
    const m=String(metodo||'').toUpperCase();
    if(m==='POST')return 'Solicitud o registro'; if(m==='PUT'||m==='PATCH')return 'Actualización solicitada'; if(m==='DELETE')return 'Eliminación solicitada'; return 'Consulta';
  }
  areaAuditoria(ruta:any):string {
    const r=String(ruta||'').toLowerCase();
    if(/configuracion|estado-sistema|diagnostico|estado-operativo/.test(r))return 'Ajustes';
    if(/auditoria|log/.test(r))return 'Historial';
    if(/soporte|solicitud/.test(r))return 'Consultas';
    if(/rutina|entrenamiento/.test(r))return 'Rutinas';
    if(/cliente|socio|usuario|registro/.test(r))return 'Socios';
    if(/reserva|clase|asistencia/.test(r))return 'Clases y reservas';
    if(/kardex|ajuste-stock/.test(r))return 'Movimientos';
    if(/producto|stock|inventario|categoria|proveedor/.test(r))return 'Productos';
    if(/pago|membresia|plan/.test(r))return 'Membresía y pagos';
    if(/venta|boleta|caja|compra/.test(r))return 'Ventas y caja';
    return 'Otras operaciones';
  }
  moduloParaAuditoria(ruta:any):string {
    const a=this.areaAuditoria(ruta);
    const destinos:Record<string,string>={
      'Ajustes':'configuracion','Historial':'auditoria','Consultas':'soporte',
      'Rutinas':'rutinas','Socios':'clientes','Clases y reservas':'reservas',
      'Productos':'productos','Movimientos':'kardex','Membresía y pagos':'pagos','Ventas y caja':'ventas'
    };
    return destinos[a]||'';
  }
  descripcionAuditoria(a:any):string {
    const status=Number(a?.status)||0;
    const metodo=String(a?.metodo||'').toUpperCase();
    const area=this.areaAuditoria(a?.ruta);
    if(status>=400)return 'Falló '+(metodo==='GET'?'la consulta':'la solicitud')+' · '+area;
    if(metodo==='GET')return 'Consultó '+area;
    if(metodo==='POST')return 'Envió una solicitud · '+area;
    if(metodo==='PUT'||metodo==='PATCH')return 'Solicitó actualizar · '+area;
    if(metodo==='DELETE')return 'Solicitó eliminar · '+area;
    return 'Operación '+metodo+' · '+area;
  }
  explicacionAuditoria(a:any):string {
    const status=Number(a?.status)||0;
    const metodo=String(a?.metodo||'').toUpperCase();
    const area=this.areaAuditoria(a?.ruta);
    if(status>=400)return 'Laravel respondió con un error al intentar esta operación en '+area+'. Comprueba el módulo y revisa el problema antes de repetirla. Este registro no demuestra que se guardaron cambios.';
    if(metodo==='GET')return 'Se consultaron datos de '+area+' y Laravel respondió correctamente. Este registro NO indica que alguien haya modificado ni guardado información.';
    if(['POST','PUT','PATCH','DELETE'].includes(metodo))return 'Se envió una operación de '+area+' y Laravel respondió correctamente. Para comprobar qué información quedó guardada, abre el módulo relacionado. La auditoría actual no almacena valores anteriores y posteriores.';
    return 'Laravel registró esta solicitud HTTP. Comprueba la información actual en el módulo relacionado.';
  }
  investigarAuditoria(a:any):void {
    // El filtro se ejecuta en Laravel/MySQL, no sobre una lista de ejemplo.
    // Agrupa rutas como api/clientes/12 y api/clientes/13 sin exponer datos del cuerpo.
    const segmentos=String(a?.ruta||'').replace(/^\/?api\//i,'').split(/[?#]/)[0].split('/').filter(Boolean);
    const recurso=segmentos[0]==='admin' && segmentos.length>1 ? segmentos[1] : segmentos[0];
    if(!recurso){
      this.auditoriaError='No se identificó una ruta para investigar.';
      return;
    }
    this.auditoriaFiltros={...this.auditoriaFiltros,ruta:recurso};
    this.auditoriaSoloImportantes=false;
    this.auditoriaBusqueda='';
    this.auditoriaMetodo='';
    this.auditoriaEstado='';
    this.auditoriaPagina=1;
    this.auditoriaDetalle=null;
    this.cargarAuditoria();
  }
  irAModuloDesdeAuditoria(ruta:any):void {
    const modulo=this.moduloParaAuditoria(ruta);
    if(!modulo)return;
    this.auditoriaDetalle=null;
    this.cambiarSegcion(modulo);
  }
  claseMetodoAuditoria(metodo:any): string { return 'method-'+String(metodo||'').toLowerCase(); }
  esErrorAuditoria(status:any): boolean { return Number(status)>=400; }
  estadoAuditoria(status:any): string {
    const s=Number(status)||0;
    if(s>=500)return 'Error servidor'; if(s===401)return 'No autorizado'; if(s===403)return 'Prohibido'; if(s===404)return 'No encontrado'; if(s>=400)return 'Error'; if(s>=200&&s<300)return 'Correcto'; return s?String(s):'Sin estado';
  }
  fechaCortaAuditoria(v:any): string {
    if(!v)return '-'; const d=new Date(v); return isNaN(d.getTime())?String(v):d.toLocaleDateString('es-PE',{day:'2-digit',month:'2-digit',year:'numeric'});
  }
  horaAuditoria(v:any): string {
    if(!v)return ''; const d=new Date(v); return isNaN(d.getTime())?'':d.toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'});
  }
  inicialAuditoria(a:any): string {
    const valor=String(a?.usuario||a?.rol||'S').trim(); return valor.charAt(0).toUpperCase()||'S';
  }

  exportarAuditoria(){
    const datos=this.auditoriasFiltradas;
    if(!datos.length){this.error='No hay movimientos registrados para exportar.';return;}
    const filas=[['Fecha','Usuario','Rol','Accion','Metodo','Ruta','IP','Estado'],...datos.map(a=>[a.fecha,a.usuario??a.id_usuario??'',a.rol??'',this.accionAuditoria(a.metodo),a.metodo,a.ruta,a.ip??'',a.status??''])];
    const csv=filas.map(f=>f.map((v:any)=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');
    const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a'); a.href=url; a.download='auditoria-mallqui-gym.csv'; a.click(); URL.revokeObjectURL(url);
  }

  ajustarStock(){ this.api.ajustarStock(this.ajusteForm).subscribe({next:r=>{this.ok(r.mensaje||'Stock ajustado');this.ajusteForm={id_producto:0,tipo:'Entrada',cantidad:1,motivo:''};this.cargarProductos();this.cargarKardex();this.cargarDashboard();},error:e=>this.mostrarError(e)}); }

  abrirCaja(){ this.api.abrirCaja(Number(this.cajaAbrirForm.monto_inicial),this.cajaAbrirForm.observacion).subscribe({next:r=>{this.ok(r.mensaje||'Caja abierta');this.cargarCaja();this.cargarDashboard();},error:e=>this.mostrarError(e)}); }
  movimientoCaja(){ this.api.movimientoCaja(this.movCajaForm.tipo,'Manual',this.movCajaForm.descripcion,Number(this.movCajaForm.monto)).subscribe({next:r=>{this.ok(r.mensaje||'Movimiento registrado');this.movCajaForm={tipo:'Ingreso',monto:0,descripcion:'',origen:'Manual'};this.cargarCaja();this.cargarDashboard();},error:e=>this.mostrarError(e)}); }
  cerrarCaja(){ if(!confirm('¿Cerrar la caja actual?')) return; this.api.cerrarCaja(Number(this.cajaCerrarForm.monto_real),this.cajaCerrarForm.observacion).subscribe({next:r=>{this.ok(r.mensaje||'Caja cerrada');this.cajaCerrarForm={monto_real:0,observacion:''};this.cargarCaja();this.cargarDashboard();},error:e=>this.mostrarError(e)}); }

  private configuracionSinDatos():any {
    // Sólo campos vacíos para el modo diagnóstico; NUNCA se envían como
    // configuración del gimnasio si la consulta MySQL falló.
    return {
      nombre_gimnasio:'',ruc:'',telefono:'',correo:'',direccion:'',
      referencia:'',frase_publicitaria:'',horario_detalle:'',
      tarifa_diaria:null,mensaje_productos:'',hora_apertura:'',
      hora_cierre:'',dias_atencion:[],dias_aviso_vencimiento:null,
      minutos_cancelacion_reserva:null,dias_anticipacion_reserva:null,
      stock_minimo_default:null,notificar_vencimientos:false,
      notificar_stock_bajo:false,notificar_pagos_pendientes:false
    };
  }

  /** No depender del dashboard para explicar la configuración: usar su diagnóstico. */
  get soloDatosLegacyConfiguracion(): boolean {
    const faltantes = this.configEstado?.faltantes;
    return Array.isArray(faltantes) && faltantes.length > 0
      && faltantes.every((f:string) => String(f).startsWith('integridad:'));
  }

  get estadoConfiguracionTexto():string {
    if(this.configCargando) return 'Consultando MySQL';
    if(!this.configDisponible || !this.configEstado) return 'Conexión sin verificar';
    if(this.configEstado?.api!==true || this.configEstado?.mysql!==true) return 'Revisar conexión';
    if(this.configEstado?.operativo===false) {
      const pendientes=this.configEstado?.faltantes;
      if(this.soloDatosLegacyConfiguracion) {
        return 'MySQL conectado · datos antiguos por revisar';
      }
      return 'MySQL conectado · esquema pendiente';
    }
    if(this.configEstado?.operativo===true) return 'Sistema verificado';
    return 'MySQL conectado · módulos sin verificar';
  }

  /** Revisa también el esquema operativo, no solo si SELECT 1 responde. */
  comprobarEsquemaConfiguracion():void {
    this.api.estadoOperativo().subscribe({
      next:diagnostico=>{
        if(this.configEstado){
          this.configEstado={
            ...this.configEstado,
            operativo:diagnostico?.operativo===true,
            faltantes:Array.isArray(diagnostico?.faltantes)?diagnostico.faltantes:[]
          };
        }
      },
      error:()=>{ if(this.configEstado)this.configEstado={...this.configEstado,operativo:null}; }
    });
  }

  cargarConfiguracion(){
    this.configCargando=true;
    this.configDisponible=false;
    this.configError='';
    this.configEstado=null;
    this.api.configuracion().subscribe({
      next:r=>{
        const cfg=r?.configuracion;
        if(!cfg || !cfg.nombre_gimnasio){
          this.configCargando=false;
          this.configDisponible=false;
          this.configuracionForm=this.configuracionSinDatos();
          this.configError='El servidor no entregó datos confirmados de configuración. Comprueba la base seleccionada por Laravel.';
          return;
        }
        this.configuracionForm={
          ...this.configuracionForm,
          ...cfg,
          hora_apertura:String(cfg.hora_apertura||'').slice(0,5),
          hora_cierre:String(cfg.hora_cierre||'').slice(0,5),
          dias_atencion:Array.isArray(cfg.dias_atencion)?cfg.dias_atencion:[]
        };
        this.gdLeerHorarioFinSemana(String(cfg.horario_detalle||''));
        this.configUltimoGuardado=String(cfg.updated_at||'');
        this.configEstado=r?.estado||null;
        this.ultimoRespaldo=r?.ultimo_respaldo||null;
        this.configDisponible=true;
        this.configCargando=false;
        this.comprobarEsquemaConfiguracion();
      },
      error:e=>{
        this.configCargando=false;
        this.configDisponible=false;
        // Evitar confundir los valores predeterminados con datos reales:
        // la pantalla sigue mostrando las secciones, pero vacías.
        this.configuracionForm=this.configuracionSinDatos();
        this.configEstado=null;
        this.configUltimoGuardado='';
        this.ultimoRespaldo=null;
        const estado=Number(e?.status||0);
        const causa=String(e?.error?.codigo||'');
        if(causa==='CONFIGURACION_TABLA_AUSENTE'){
          this.configError='Falta la tabla configuracion_sistema. Respalda MySQL y aplica las migraciones de BACKEND.';
        }else if(causa==='CONFIGURACION_COLUMNAS_AUSENTES'){
          this.configError='Faltan columnas de configuración en MySQL: '+(Array.isArray(e?.error?.faltantes)?e.error.faltantes.join(', '):'revisar las migraciones')+'.';
        }else if(estado===401||estado===403){
          this.configError='Sesión o permisos de administrador no válidos. Vuelve a iniciar sesión.';
        }else if(estado===404){
          this.configError='Laravel no reconoce /api/configuracion. Reinicia el backend actualizado y revisa sus rutas.';
        }else if(estado===0){
          this.configError='No hay conexión con Laravel. Revisa que el backend esté iniciado y que Angular tenga el proxy de API activo.';
        }else{
          this.configError='El servidor respondió HTTP '+(estado||'desconocido')+'. Comprueba conexión, tabla configuracion_sistema y registros de Laravel.';
        }
        this.error=this.configError;
      }
    });
  }

  toggleDiaConfiguracion(dia:string){
    const actuales=Array.isArray(this.configuracionForm.dias_atencion)?[...this.configuracionForm.dias_atencion]:[];
    const existe=actuales.includes(dia);
    if(existe && actuales.length===1){this.error='Debe existir al menos un día de atención.';return;}
    this.error='';
    this.configuracionForm.dias_atencion=existe?actuales.filter((d:string)=>d!==dia):[...actuales,dia];
  }

  guardarConfiguracion(){
    if(!this.configDisponible){
      this.error='Primero carga la configuración real desde MySQL.';
      return;
    }
    if(!String(this.configuracionForm.nombre_gimnasio||'').trim()){
      this.error='Ingresa el nombre del gimnasio.';
      return;
    }
    const ruc=String(this.configuracionForm.ruc||'').trim();
    if(ruc && !/^\d{11}$/.test(ruc)){
      this.error='El RUC debe contener exactamente 11 dígitos, o dejarse vacío.';
      return;
    }
    const inicio=String(this.configuracionForm.hora_apertura||'').slice(0,5);
    const fin=String(this.configuracionForm.hora_cierre||'').slice(0,5);
    if(!/^\d{2}:\d{2}$/.test(inicio) || !/^\d{2}:\d{2}$/.test(fin) || fin<=inicio){
      this.error='La hora de cierre habitual debe ser posterior a la apertura.';
      return;
    }
    if(!Array.isArray(this.configuracionForm.dias_atencion) ||
       this.configuracionForm.dias_atencion.length===0){
      this.error='Selecciona al menos un día de atención.';
      return;
    }
    if(this.configuracionForm.correo &&
       !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(this.configuracionForm.correo).trim())){
      this.error='Ingresa un correo de contacto válido o deja el campo vacío.';
      return;
    }
    const horarioFinSemana=this.gdDetalleConFinSemana();
    if(horarioFinSemana===null)return;
    this.error='';
    this.configGuardando=true;
    const datos={
      ...this.configuracionForm,
      horario_detalle:horarioFinSemana,
      ruc:ruc||null,
      hora_apertura:inicio,
      hora_cierre:fin
    };
    this.api.guardarConfiguracion(datos).subscribe({
      next:r=>{
        this.configGuardando=false;
        if(!r?.configuracion){
          this.error='El servidor respondió sin confirmar los datos guardados.';
          return;
        }
        this.configuracionForm={
          ...this.configuracionForm,
          ...r.configuracion,
          hora_apertura:String(r.configuracion.hora_apertura||datos.hora_apertura).slice(0,5),
          hora_cierre:String(r.configuracion.hora_cierre||datos.hora_cierre).slice(0,5)
        };
        this.configUltimoGuardado=String(r.configuracion.updated_at||'');
        this.ok('Configuración guardada en MySQL. Se reflejará también en el portal.');
      },
      error:e=>{this.configGuardando=false;this.mostrarError(e);}
    });
  }

  get errorEsquemaMysql(): boolean {
    return /mysql|sql|tabla|columnas|migraciones|error 50[03]|esquema/i.test(this.error||'');
  }

  consultarEsquemaMysql(): void {
    this.reparacionMysqlError='';
    this.api.diagnosticoEsquema().pipe(timeout(12000)).subscribe({
      next:r=>{
        this.diagnosticoMysql=r;
        // Este GET devuelve el estado real de la misma base que consulta Inicio.
        // No conservar un aviso anterior después de una verificación exitosa.
        if(r && typeof r?.operativo==='boolean') {
          const faltantes=Array.isArray(r.faltantes) ? r.faltantes : [];
          this.estadoOperativoDashboard={
            ...(this.estadoOperativoDashboard||{}),
            api:true,
            database:true,
            operativo:r.operativo,
            faltantes,
            base_datos:r?.base_datos||this.estadoOperativoDashboard?.base_datos
          };
          if(this.configEstado){
            this.configEstado={...this.configEstado,operativo:r.operativo,faltantes};
          }
        }
      },
      error:e=>{
        this.diagnosticoMysql=null;
        this.reparacionMysqlError=Number(e?.status)===0
          ? 'No se puede conectar con Laravel.'
          : 'No se pudo comprobar el esquema MySQL. Revisa el backend.';
      }
    });
  }

  repararEsquemaMysql(): void {
    if(this.reparandoMysql)return;
    const explicacion=this.soloDatosLegacyPendientes
      ? 'MySQL está conectado. Se hará un respaldo SQL de la base activa y después se corregirán únicamente los identificadores y fechas de cajas y ventas antiguas. No se eliminarán registros. ¿Continuar?'
      : 'Se hará primero un respaldo SQL y después se recuperarán las tablas y columnas pendientes, sin borrar socios, ventas ni pagos. ¿Continuar?';
    if(!confirm(explicacion)){
      this.reparacionMysqlMensaje='Reparación cancelada: no se modificó MySQL.';
      return;
    }
    this.reparandoMysql=true;
    this.reparacionMysqlError='';
    this.reparacionMysqlCodigo='';
    this.reparacionMysqlEtapa='';
    this.reparacionMysqlProblemas=[];
    this.reparacionMysqlMensaje=this.soloDatosLegacyPendientes
      ? 'Respaldando gym_system antes de sincronizar cajas y ventas...'
      : 'Creando respaldo SQL antes de completar las tablas...';
    this.api.repararEsquema().subscribe({
      next:r=>{
        this.reparandoMysql=false;
        this.diagnosticoMysql=r;
        this.reparacionMysqlCodigo=String(r?.codigo||'');
        this.reparacionMysqlEtapa=String(r?.etapa||'');
        this.reparacionMysqlProblemas=Array.isArray(r?.problemas_detectados) ? r.problemas_detectados : [];
        this.reparacionMysqlMensaje=String(r?.mensaje||'Revisión terminada.');
        if(r?.operativo){
          // El servidor ya ejecutó respaldo + reconciliación + db:verificar.
          // Retirar el aviso en esta misma vista, aun si un refresco paralelo
          // todavía no ha terminado. La siguiente consulta confirma el dato.
          this.estadoOperativoDashboard={
            ...(this.estadoOperativoDashboard||{}),
            api:true,database:true,operativo:true,faltantes:[],
            base_datos:r?.base_datos||this.estadoOperativoDashboard?.base_datos
          };
          this.error='';
          this.pagosError='';
          this.cajaError='';
          // Actualizar las cifras y dejar desaparecer el aviso amarillo
          // únicamente cuando MySQL confirme su estructura.
          this.actualizarDashboardCompleto();
          this.consultarEsquemaMysql();
          if(this.seccion!=='dashboard')this.cargarSegcion(this.seccion);
        } else {
          this.reparacionMysqlError='La respuesta no confirmó que MySQL está completo.';
          this.actualizarDashboardCompleto();
        }
      },
      error:e=>{
        this.reparandoMysql=false;
        const r=e?.error||{};
        this.reparacionMysqlCodigo=String(r?.codigo||('HTTP_'+(e?.status||0)));
        this.reparacionMysqlEtapa=String(r?.etapa||'desconocida');
        this.reparacionMysqlProblemas=Array.isArray(r?.problemas_detectados) ? r.problemas_detectados : [];
        if(Array.isArray(r.faltantes)){
          this.diagnosticoMysql=r;
        }
        this.reparacionMysqlMensaje='';
        this.reparacionMysqlError=String(r?.mensaje||'La reparación no pudo finalizar. No repitas cambios sin revisar el respaldo.');
        // Una reparación parcial puede haber recuperado muchas columnas:
        // actualizar el número real en vez de conservar los 64 iniciales.
        this.actualizarDashboardCompleto();
      }
    });
  }

  verificarSistemaConfiguracion(){
    this.configAccion='estado';
    this.api.estadoSistema().subscribe({
      next:r=>{
        this.configAccion='';
        this.configEstado=r;
        this.comprobarEsquemaConfiguracion();
        this.ok(r.mysql?'MySQL conectado; revisando la estructura de los módulos.':'La API responde, pero MySQL requiere revisión.');
      },
      error:e=>{this.configAccion='';this.mostrarError(e);}
    });
  }

  crearRespaldoConfiguracion(){
    if(!confirm('¿Crear una copia de seguridad de la base de datos ahora?')) return;
    this.configAccion='respaldo';
    this.api.crearRespaldo().subscribe({
      next:r=>{this.configAccion='';this.ultimoRespaldo=r.respaldo||null;this.ok(r.mensaje||'Respaldo creado');},
      error:e=>{this.configAccion='';this.mostrarError(e);}
    });
  }

  limpiarCacheConfiguracion(){
    this.configAccion='cache';
    this.api.limpiarCacheSistema().subscribe({
      next:r=>{this.configAccion='';this.ok(r.mensaje||'Caché limpiada');},
      error:e=>{this.configAccion='';this.mostrarError(e);}
    });
  }

  cambiarContrasenaConfiguracion(){
    if(!this.configPassword.actual || !this.configPassword.nueva){this.error='Completa la contraseña actual y la nueva.';return;}
    if(this.configPassword.nueva.length<8){this.error='La nueva contraseña debe tener mínimo 8 caracteres.';return;}
    if(this.configPassword.nueva!==this.configPassword.confirmacion){this.error='La confirmación de la contraseña no coincide.';return;}
    this.auth.cambiarContrasena(this.configPassword.actual,this.configPassword.nueva).subscribe({
      next:r=>{this.configPassword={actual:'',nueva:'',confirmacion:''};this.ok(r.mensaje||'Contraseña actualizada');},
      error:e=>this.mostrarError(e)
    });
  }

  cerrarSesion(){ this.cerrarMenusMantis(); this.confirmandoSalida=true; }
  confirmarCierreSesion(){
    if (!this.confirmandoSalida || this.saliendo) return;
    this.saliendo=true;
    this.auth.logout().subscribe({
      next:()=>{this.auth.limpiarSesion();this.router.navigate(['/login']);},
      error:()=>{this.auth.limpiarSesion();this.router.navigate(['/login']);}
    });
  }

  iconoActividadPortal(tipo:any):string{
    const t=String(tipo||'').toLowerCase();
    if(t==='rutina')return '🏋';
    if(t==='soporte')return '?';
    if(t==='reserva')return '◷';
    if(t==='pago')return 'S/';
    if(t==='opinion')return '★';
    return '●';
  }

  etiquetaActividadPortal(tipo:any):string{
    const t=String(tipo||'').toLowerCase();
    if(t==='rutina')return 'SOLICITUD DE RUTINA';
    if(t==='soporte')return 'SOPORTE';
    if(t==='reserva')return 'RESERVA';
    if(t==='pago')return 'PAGO';
    if(t==='opinion')return 'OPINIÓN';
    return 'ACTIVIDAD';
  }

  abrirActividadPortal(a:any):void{
    const t=String(a?.tipo||'').toLowerCase();
    if(t==='rutina'){ this.atenderSolicitudRutina(a); return; }
    if(t==='soporte'){ this.cambiarSegcion('soporte'); return; }
    if(t==='reserva'){ this.cambiarSegcion('reservas'); return; }
    if(t==='pago'){ this.cambiarSegcion('pagos'); return; }
    if(t==='opinion'){ this.cambiarSegcion('opiniones'); return; }
  }

  irAlertasPendientes():void{
    if((this.dashboard?.alertas?.rutinas_pendientes ?? 0)>0 || (this.dashboard?.alertas?.soporte_pendiente ?? 0)>0){
      this.cambiarSegcion('soporte');
      return;
    }
    if((this.dashboard?.alertas?.opiniones_pendientes ?? 0)>0){
      this.cambiarSegcion('opiniones');
      return;
    }
    if((this.dashboard?.inventario?.productos_stock_bajo ?? 0)>0){
      this.cambiarSegcion('inventario');
      return;
    }
    if((this.dashboard?.membresias?.por_vencer_7_dias ?? 0)>0){
      this.cambiarSegcion('membresias');
      return;
    }
    this.cambiarSegcion('dashboard');
  }

  atenderPedidoProducto(s:any):void{
    const idCliente=Number(s?.id_cliente ?? s?.cliente?.id_cliente ?? 0);
    const asunto=String(s?.asunto||'');
    const mensaje=String(s?.mensaje||'');
    const idProducto=Number((asunto.match(/^Pedido de producto #(\d+)\s*-/i)||[])[1]||0);
    const cantidad=Math.max(1,Math.min(10,Number((mensaje.match(/Cantidad:\s*(\d+)/i)||[])[1]||1)));
    if(!idCliente||!idProducto||!Number.isInteger(cantidad)){
      this.error='El pedido no contiene datos suficientes para preparar una venta.';
      return;
    }
    if(this.ventaItems.length && !confirm('Hay productos pendientes en el carrito. ¿Reemplazarlos con el pedido del socio?'))return;
    this.ventaItems=[];
    this.ventaForm={...this.ventaForm,id_cliente:idCliente,id_producto:idProducto,cantidad};
    this.cambiarSegcion('ventas');
    this.ok('Pedido #'+Number(s.id_soporte||0)+' preparado. Revisa stock, agrega el producto al carrito y registra el cobro.');
  }
  atenderSolicitudRutina(s:any):void{
    const idCliente=Number(s?.id_cliente ?? s?.cliente?.id_cliente ?? 0);
    if(!idCliente){
      this.error='No se pudo identificar al socio que solicitó la rutina.';
      return;
    }
    // El administrador solo consulta la solicitud; el entrenador prepara la rutina.
    this.cambiarSegcion('entrenador');
    this.ok('Solicitud recibida. El entrenador debe preparar y asignar la rutina desde su panel.');
  }

  cancelarSolicitudRutinaContexto():void{
    this.solicitudRutinaContexto=null;
    this.solicitudRutinaIdPendiente=0;
    if(!this.rutinaEditandoId){
      this.rutinaForm={id_cliente:0,id_entrenador:Number(this.entrenadores[0]?.id_entrenador||0),nombre_rutina:'',objetivo:'',descripcion:'',fecha_inicio:this.fechaLocalHoy(),fecha_fin:'',estado:'Activo'};
      this.rutinaDetallesForm=[{ejercicio:'',series:3,repeticiones:12,peso_recomendado:null,descanso_segundos:60,observaciones:''}];
    }
  }

  get opinionesPendientesCount():number{
    return this.opiniones.filter((o:any)=>String(o?.estado||'').toLowerCase()==='enviada').length;
  }

  get promedioOpiniones():number{
    if(!this.opiniones.length)return 0;
    return this.opiniones.reduce((s:number,o:any)=>s+(Number(o?.calificacion)||0),0)/this.opiniones.length;
  }

  cambiarEstadoOpinion(o:any,estado:'Enviada'|'Revisada'){
    if(!o?.id_opinion)return;
    this.api.cambiarEstadoOpinion(Number(o.id_opinion),estado).subscribe({
      next:r=>{this.ok(r?.mensaje||'Opinión actualizada');this.cargarOpiniones();this.cargarDashboard();},
      error:e=>this.mostrarError(e)
    });
  }

  estrellasOpinion(n:any):string{
    const total=Math.max(0,Math.min(5,Number(n)||0));
    return '★'.repeat(total)+'☆'.repeat(5-total);
  }

  nombreSolicitudRutina(s:any):string{
    if(typeof s?.cliente==='string' && s.cliente.trim()) return s.cliente.trim();
    const cliente=s?.cliente;
    const nombre=cliente ? `${cliente.nombres ?? ''} ${cliente.apellidos ?? ''}`.trim() : '';
    return nombre || 'Cliente';
  }

  nombreCliente(c:any): string { return c ? `${c.nombres ?? ''} ${c.apellidos ?? ''}`.trim() : '-'; }
  nombreClienteVenta(c:any): string {
    const nombre=this.nombreCliente(c);
    return nombre==='-' || !nombre ? 'Público general' : nombre;
  }
  nombreEntrenador(e:any): string { return e ? `${e.nombres ?? ''} ${e.apellidos ?? ''}`.trim() : '-'; }
  clientePago(p:any): string { return this.nombreCliente(p?.cliente_membresia?.cliente ?? p?.clienteMembresia?.cliente); }
  planPago(p:any): string { return p?.cliente_membresia?.membresia?.nombre ?? p?.clienteMembresia?.membresia?.nombre ?? '-'; }
  duracionAsistencia(a:any):string{
    if(!a?.fecha_hora_entrada || !a?.fecha_hora_salida) return '-';
    const ini=new Date(a.fecha_hora_entrada).getTime();
    const fin=new Date(a.fecha_hora_salida).getTime();
    if(!Number.isFinite(ini)||!Number.isFinite(fin)||fin<ini) return '-';
    const mins=Math.round((fin-ini)/60000);
    const h=Math.floor(mins/60), m=mins%60;
    return h>0 ? h+'h '+m+'m' : m+'m';
  }

  fecha(v:any): string { if(!v) return '-'; const d=new Date(v); return isNaN(d.getTime())?String(v):d.toLocaleString('es-PE'); }

  alturaIngreso(valor:any): number {
    const datos=this.dashboard?.tendencias?.ingresos_6_meses || [];
    const max=Math.max(...datos.map((x:any)=>Number(x.total)||0),1);
    const n=Number(valor)||0;
    return n<=0?0:Math.max(5,Math.min(100,(n/max)*100));
  }

  alturaAsistencia(valor:any): number {
    const datos=this.dashboard?.tendencias?.asistencias_7_dias || [];
    const max=Math.max(...datos.map((x:any)=>Number(x.total)||0),1);
    const n=Number(valor)||0;
    return n<=0?0:Math.max(6,Math.min(100,(n/max)*100));
  }

  porcentajePlan(valor:any): number {
    const total=Number(this.dashboard?.membresias?.activas||0);
    return total<=0?0:Math.min(100,(Number(valor)||0)*100/total);
  }

  get totalAsistenciasSemana(): number {
    return (this.dashboard?.tendencias?.asistencias_7_dias || []).reduce((s:number,d:any)=>s+(Number(d.total)||0),0);
  }

  get hayIngresosGrafica(): boolean {
    return (this.dashboard?.tendencias?.ingresos_6_meses || []).some((m:any) => Number(m.total) > 0);
  }

  get hayAsistenciasGrafica(): boolean {
    return this.totalAsistenciasSemana > 0;
  }

  ok(mensaje:string){ this.error=''; this.toast='✓ '+mensaje; setTimeout(()=>this.toast='',4500); }
  mostrarError(e:any){
    if(e?.status===401){this.auth.limpiarSesion();this.router.navigate(['/login']);return;}
    if(Number(e?.status)>=500){
      const codigo=String(e?.error?.codigo||'');
      const erroresDiagnosticados=[
        'BD_SOCIOS_PENDIENTE','BD_REGISTRO_INCOMPLETA','BD_REGISTRO_NO_DISPONIBLE',
        'TABLA_MODULO_AUSENTE','COLUMNAS_PLANES_AUSENTES',
        'MYSQL_PLANES_NO_DISPONIBLE','PLANES_CONSULTA_FALLIDA','REGISTRO_SOCIO_ERROR_INTERNO',
        'ESQUEMA_MEMBRESIAS_INCOMPLETO','MYSQL_MEMBRESIAS_NO_DISPONIBLE','CONSULTA_MEMBRESIAS_FALLIDA',
        'ESQUEMA_MODULO_INCOMPLETO','DB_OPERACION_FALLIDA',
        'CONFIGURACION_TABLA_AUSENTE','CONFIGURACION_COLUMNAS_AUSENTES',
        'CONFIGURACION_CONSULTA_FALLIDA'
      ];
      this.error=erroresDiagnosticados.includes(codigo) && typeof e?.error?.mensaje==='string'
        ? String(e.error.mensaje)
        : 'Laravel devolvió un error '+Number(e?.status)+'. Comprueba las tablas y migraciones de MySQL; el detalle del fallo está en BACKEND/storage/logs/laravel.log.';
      const faltantes=Array.isArray(e?.error?.faltantes)
        ? e.error.faltantes.filter((x:any)=>typeof x==='string').slice(0,12) : [];
      if(faltantes.length){
        this.error+=' Faltan en MySQL: '+faltantes.join(', ')+'.';
      }
      return;
    }
    if(e?.status===0){
      this.error='No hay conexión con Laravel. Verifica que el servidor PHP esté encendido.';
      return;
    }
    const errores=e?.error?.errors;
    if(errores){
      const primero=Object.values(errores)[0];
      const mensaje=Array.isArray(primero)?String(primero[0]):String(primero);
      this.error=this.traducirValidacion(mensaje);
      return;
    }
    this.error=this.traducirValidacion(e?.error?.mensaje ?? e?.error?.message ?? e?.error?.error ?? 'No se pudo completar la operación.');
  }
  traducirValidacion(mensaje:any):string{
    const texto=String(mensaje||'').trim();
    if(/has already been taken/i.test(texto)) return 'Este dato ya está registrado. Utiliza un valor diferente o edita el registro existente.';
    if(/the .* field is required/i.test(texto)) return 'Completa todos los campos obligatorios antes de guardar.';
    if(/the .* must be a valid email address/i.test(texto)) return 'Escribe un correo electrónico válido.';
    return texto||'No se pudo completar la operación.';
  }
}

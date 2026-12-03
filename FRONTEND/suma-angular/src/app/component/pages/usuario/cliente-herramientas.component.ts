import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { normalizeStatus, parseLocalDate, safeTime } from './portal-cliente-quality';

@Component({
  selector: 'app-cliente-herramientas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="client-tools" *ngIf="modulo==='clases'" data-capability-group="101-110">
      <div class="tools-head"><div><span>BUSCADOR PERSONAL</span><h2>Encuentra una clase más rápido</h2></div><b>{{contarClasesResultado()}} resultados</b></div>
      <div class="tools-controls">
        <label>Buscar<input [(ngModel)]="busquedaClase" placeholder="Nombre, entrenador o sala"></label>
        <label>Día<select [(ngModel)]="diaClase" (ngModelChange)="seleccionarDiaClase($event)"><option value="">Todos</option><option *ngFor="let d of diasSemana" [value]="d">{{d}}</option></select></label>
        <label>Orden<select [(ngModel)]="ordenClase"><option value="nombre">Nombre</option><option value="dia">Día</option><option value="hora">Hora</option></select></label>
        <button type="button" [class.active]="soloRecomendadas" (click)="alternarSoloRecomendadas()">Solo recomendadas</button>
        <button type="button" (click)="limpiarFiltrosClases()">Limpiar</button>
      </div>
      <div class="tools-list compact">
        <article *ngFor="let c of filtrarClases() | slice:0:5">
          <div><small>{{c.dia_semana}} · {{hora(c.hora_inicio)}}</small><b>{{c.nombre}}</b><span>{{nombreEntrenador(c)}}</span></div>
          <em *ngIf="esRecomendada(c)">RECOMENDADA</em>
        </article>
        <article class="empty" *ngIf="!filtrarClases().length"><b>No hay clases con esos filtros.</b></article>
      </div>
      <div class="tools-foot"><span>{{resumenProximaClase()}}</span><button type="button" (click)="copiarResumenClase()">Copiar próxima clase</button></div>
    </section>


    <section class="client-tools mg-reservations-tools" *ngIf="modulo==='reservas'" data-capability-group="111-120">
      <div class="tools-head">
        <div><span>CONSULTAS DE RESERVAS</span><h2>Encuentra una clase guardada</h2><p>Filtra por nombre o estado, o descarga tu historial cuando lo necesites.</p></div>
        <b>{{contarReservasResultado()}} resultado(s)</b>
      </div>
      <div class="tools-controls">
        <label>Nombre de clase<input [(ngModel)]="busquedaReserva" placeholder="Ej. Fuerza y masa muscular" autocomplete="off"></label>
        <label>Estado<select [(ngModel)]="estadoReserva"><option value="">Todas</option><option value="Reservada">Activas</option><option value="Asistio">Asistidas</option><option value="Cancelada">Canceladas</option></select></label>
        <label>Orden<select [(ngModel)]="ordenReserva"><option value="reciente">Más recientes</option><option value="antigua">Más antiguas</option></select></label>
      </div>
      <div class="mg-tools-filter-actions">
        <button type="button" class="mg-tools-clear" (click)="limpiarFiltrosReservas()">Limpiar filtros</button>
        <button type="button" class="mg-tools-export" [disabled]="!filtrarReservas().length" (click)="exportarReservasCsv()">Descargar CSV <span aria-hidden="true">↓</span></button>
      </div>
      <details class="mg-tools-results">
        <summary>Mostrar reservas encontradas <b>{{filtrarReservas().length}}</b><span aria-hidden="true">⌄</span></summary>
        <div class="tools-list">
          <article *ngFor="let r of filtrarReservas()"><div><small>{{fechaCorta(r.fecha_clase)}}</small><b>{{r.clase?.nombre || 'Clase'}}</b></div><em>{{r.estado}}</em></article>
          <article class="empty" *ngIf="!filtrarReservas().length"><b>No hay reservas con estos filtros.</b></article>
        </div>
      </details>
    </section>

    <section class="client-tools mg-attendance-tools" *ngIf="modulo==='asistencias'" data-capability-group="121-130">
      <div class="tools-head">
        <div><span>CONSULTAS DE ASISTENCIA</span><h2>Consulta tus visitas</h2><p>Utiliza estos filtros si buscas una fecha específica o necesitas descargar tu historial.</p></div>
        <b>{{filtrarAsistencias().length}} resultado(s)</b>
      </div>
      <div class="tools-controls">
        <label>Periodo<select [(ngModel)]="periodoAsistencia"><option value="">Todo el historial</option><option value="mes">Este mes</option></select></label>
        <label>Estado<select [(ngModel)]="estadoAsistencia"><option value="">Todas</option><option value="completada">Completadas</option><option value="abierta">En curso</option></select></label>
        <label>Orden<select [(ngModel)]="ordenAsistencia"><option value="reciente">Más recientes</option><option value="antigua">Más antiguas</option></select></label>
      </div>
      <div class="mg-tools-filter-actions">
        <button type="button" class="mg-tools-clear" (click)="limpiarFiltrosAsistencias()">Limpiar filtros</button>
        <button type="button" class="mg-tools-export" [disabled]="!filtrarAsistencias().length" (click)="exportarAsistenciasCsv()">Descargar CSV <span aria-hidden="true">↓</span></button>
      </div>
      <details class="mg-tools-results">
        <summary>Mostrar visitas encontradas <b>{{filtrarAsistencias().length}}</b><span aria-hidden="true">⌄</span></summary>
        <div class="tools-list">
          <article *ngFor="let a of filtrarAsistencias()"><div><small>{{fechaCorta(a.fecha_hora_entrada)}}</small><b>{{a.fecha_hora_salida ? 'Visita completada' : 'Ingreso abierto'}}</b></div><em>{{duracionMinutos(a)}} min</em></article>
          <article class="empty" *ngIf="!filtrarAsistencias().length"><b>No hay visitas con estos filtros.</b></article>
        </div>
      </details>
    </section>

    <section class="client-tools" *ngIf="modulo==='pagos'" data-capability-group="131-140">
      <div class="tools-head"><div><span>FINANZAS PERSONALES</span><h2>Revisa tus pagos</h2></div><b>S/ {{montoTotalPagado() | number:'1.2-2'}}</b></div>
      <div class="tools-controls">
        <label>Buscar<input [(ngModel)]="busquedaPago" placeholder="Plan u operación"></label>
        <label>Estado<select [(ngModel)]="estadoPago"><option value="">Todos</option><option value="Completado">Completados</option><option value="Pendiente">Pendientes</option><option value="Cancelado">Cancelados</option></select></label>
        <label>Orden<select [(ngModel)]="ordenPago"><option value="reciente">Más recientes</option><option value="antigua">Más antiguos</option></select></label>
        <button type="button" (click)="limpiarFiltrosPagos()">Limpiar</button>
        <button type="button" (click)="exportarPagosCsv()">Exportar CSV</button>
      </div>
      <div class="tools-kpis">
        <article><small>COMPLETADOS</small><b>{{mostrarPagosCompletados().length}}</b></article>
        <article><small>PENDIENTES</small><b>{{mostrarPagosPendientes().length}}</b></article>
        <article><small>CANCELADOS</small><b>{{mostrarPagosCancelados().length}}</b></article>
      </div>
      <div class="tools-list">
        <article *ngFor="let p of filtrarPagos() | slice:0:6"><div><small>{{fechaCorta(p.fecha_pago)}}</small><b>{{nombrePlanPago(p)}}</b><span>{{p.numero_operacion || 'Sin operación'}}</span></div><em>S/ {{p.monto | number:'1.2-2'}}</em></article>
        <article class="empty" *ngIf="!filtrarPagos().length"><b>No hay pagos con esos filtros.</b></article>
      </div>
      <div class="tools-foot"><span>Último pago: {{ultimoPagoCompletadoHerramienta() ? fechaCorta(ultimoPagoCompletadoHerramienta().fecha_pago) : 'Sin pagos completados'}}</span></div>
    </section>

    <section class="client-tools mg-profile-share-tools" *ngIf="modulo==='perfil'" data-capability-group="141-150">
      <div class="tools-head">
        <div>
          <span>OPCIONES DE TU CUENTA</span>
          <h2>Comparte tus datos cuando los necesites</h2>
          <p class="mg-tools-description">Aquí puedes copiar o descargar la información guardada en tu perfil. No se modifica ningún dato.</p>
        </div>
      </div>
      <div class="mg-profile-share-actions">
        <button type="button" class="mg-share-primary" (click)="copiarResumenCuenta()">Copiar resumen <span aria-hidden="true">↗</span></button>
        <button type="button" class="mg-share-secondary" (click)="exportarResumenCuenta()">Exportar resumen <span aria-hidden="true">↓</span></button>
      </div>
      <details class="mg-profile-share-details">
        <summary>
          <span>Copiar un dato específico</span>
          <span aria-hidden="true">⌄</span>
        </summary>
        <div class="profile-copy-grid">
          <button type="button" (click)="copiarDni()" [disabled]="!perfil?.dni"><small>DNI</small><b>{{perfil?.dni || 'No registrado'}}</b><span>Copiar DNI →</span></button>
          <button type="button" (click)="copiarCorreo()" [disabled]="!perfil?.correo"><small>CORREO</small><b>{{perfil?.correo || 'No registrado'}}</b><span>Copiar correo →</span></button>
          <button type="button" (click)="copiarTelefono()" [disabled]="!perfil?.telefono"><small>TELÉFONO</small><b>{{perfil?.telefono || 'No registrado'}}</b><span>Copiar teléfono →</span></button>
          <button type="button" (click)="copiarDireccion()" [disabled]="!perfil?.direccion"><small>DIRECCIÓN</small><b>{{perfil?.direccion || 'No registrada'}}</b><span>Copiar dirección →</span></button>
        </div>
      </details>
      <p class="mg-profile-share-hint">Para actualizar tu información, utiliza el formulario «Actualizar información» de arriba y guarda los cambios.</p>
    </section>
  `,

  styles: [`
    :host{display:block;min-width:0}
    .client-tools{box-sizing:border-box;min-width:0;margin:0;padding:21px clamp(13px,2vw,22px);border:0;background:#15221e;color:#f1f8ef;border-radius:0 0 12px 12px;font-family:Inter,system-ui,Arial,sans-serif}
    .client-tools *{box-sizing:border-box}
    .tools-head{display:flex;justify-content:space-between;gap:15px;align-items:center;margin:0 0 19px;flex-wrap:wrap}
    .tools-head span{color:#b7e75e;font-size:12px;font-weight:900;letter-spacing:.9px}
    .tools-head h2{margin:6px 0 0;color:#fff;font-size:clamp(20px,2.4vw,26px);line-height:1.2}
    .tools-head>b{background:#284332;border-radius:20px;padding:8px 12px;color:#c5efa2;font-size:13px;white-space:normal}
    .tools-controls{display:grid;grid-template-columns:minmax(160px,2fr) repeat(2,minmax(140px,1fr)) auto auto;gap:11px;margin-bottom:18px;align-items:end}
    .tools-controls label{display:grid;gap:7px;min-width:0;color:#d7e6dc;font-size:13px;font-weight:800;line-height:1.45}
    .tools-controls input,.tools-controls select,.tools-controls button{box-sizing:border-box;width:100%;min-height:45px;border:1px solid #5a7263;border-radius:10px;background:#182d25;color:#f6fbf4;padding:10px 12px;font-size:14px;line-height:1.35}
    .tools-controls button{font-weight:800;cursor:pointer;white-space:normal}
    .tools-controls button:hover:not(:disabled){background:#254b31;border-color:#9acb73}
    .tools-controls button.active{border-color:#b7e75e;background:#335630;color:#eaffd8}
    .client-tools :is(button,input,select):focus-visible{outline:3px solid #b7e75e;outline-offset:2px}
    .client-tools button:disabled{opacity:.6;cursor:not-allowed}
    .tools-list{display:grid;gap:10px}
    .tools-list article{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:13px;min-width:0;padding:15px;border:1px solid #3d5648;border-radius:11px;background:#1c3027}
    .tools-list article div{display:grid;gap:6px;min-width:0;flex:1}
    .tools-list small,.tools-list span{color:#c5d8c7;font-size:12px;line-height:1.45;overflow-wrap:anywhere}
    .tools-list b{font-size:15px;color:white;overflow-wrap:anywhere}
    .tools-list em{border-radius:16px;padding:6px 9px;background:#2d5033;color:#d3f6b0;font-size:12px;font-style:normal;font-weight:850}
    .tools-list .empty{justify-content:center;text-align:center;color:#c5d8c7;min-height:80px}
    .tools-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px;margin:12px 0 18px}
    .tools-kpis article{padding:17px;border:1px solid #3e5948;border-radius:11px;background:#1a3327;min-width:0}
    .tools-kpis small{display:block;color:#b9d2be;font-size:12px;line-height:1.45}
    .tools-kpis b{display:block;margin-top:9px;color:#fff;font-size:25px;line-height:1.05}
    .tools-foot{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:13px;margin-top:20px;color:#b9cfc0;font-size:13px;line-height:1.55}
    .tools-foot button{min-height:43px;border:1px solid #719a62;border-radius:9px;background:#2a4430;color:#ecfae4;padding:10px 15px;cursor:pointer;font-size:13px;font-weight:800}
    .tools-foot button:hover{background:#3a5a39}
    .profile-progress{height:9px;background:#2d4536;margin:10px 0 13px;border-radius:20px;overflow:hidden}
    .profile-progress i{display:block;height:100%;border-radius:inherit;background:#b7e75e}
    .missing{color:#c7d8c8;font-size:13px;line-height:1.6}
    .missing.ok{color:#d6f8bb}
    .profile-copy-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin:16px 0}
    .profile-copy-grid button{display:grid;text-align:left;gap:7px;min-height:65px;padding:15px;border:1px solid #405847;border-radius:11px;background:#1c3327;color:#fff;cursor:pointer;font-size:14px}
    .profile-copy-grid button:hover{background:#284734}
    .profile-copy-grid small,.profile-copy-grid span{color:#d0e0d1;font-size:12px;overflow-wrap:anywhere}
    .profile-copy-grid b{font-size:14px;overflow-wrap:anywhere}
    @media(max-width:1000px){.tools-controls{grid-template-columns:repeat(2,minmax(0,1fr))}.tools-controls>button{width:100%}}
    @media(max-width:650px){.tools-controls,.profile-copy-grid{grid-template-columns:1fr}.tools-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.tools-foot{align-items:stretch;flex-direction:column}.tools-foot button{width:100%}.client-tools{padding:15px}}

    /* MALLQUI GYM | Continuidad visual de la referencia Wix (diciembre 2026).
       El bloque conserva los filtros, exportaciones y acciones de Angular. */
    .client-tools{
      background:linear-gradient(160deg,#111d28 0%,#182633 100%)!important;
      color:#edf4f8!important;border-top:1px solid #334959!important;
      padding:clamp(18px,2.4vw,30px)!important;border-radius:0 0 16px 16px!important;
    }
    .client-tools .tools-head{gap:18px;margin-bottom:20px}
    .client-tools .tools-head span{color:#ff7189!important;letter-spacing:1.3px}
    .client-tools .tools-head h2{color:#fff!important;font-size:clamp(21px,2.2vw,29px)}
    .client-tools .tools-head>b{
      border:1px solid #7d4352!important;background:#402733!important;
      color:#ffd8df!important;border-radius:999px;padding:9px 14px;
    }
    .client-tools .tools-controls{gap:12px!important;margin-bottom:18px!important}
    .client-tools .tools-controls label{color:#d7e2eb!important;font-weight:700}
    .client-tools .tools-controls :is(input,select,button){
      min-height:46px!important;border:1px solid #4f6374!important;
      border-radius:10px!important;background:#0e1c29!important;
      color:#f8fbff!important;padding:11px 13px!important;
    }
    .client-tools .tools-controls :is(input,select)::placeholder{color:#9eadbb!important}
    .client-tools .tools-controls button{
      font-weight:750!important;transition:border-color .2s,background .2s,transform .2s!important;
    }
    .client-tools .tools-controls button:hover:not(:disabled){
      background:#26394a!important;border-color:#f4778a!important;
    }
    .client-tools .tools-controls button.active{
      border-color:#ff7489!important;background:#632c3d!important;color:#fff!important;
    }
    .client-tools .tools-list{gap:10px}
    .client-tools .tools-list article{
      min-height:88px;border:1px solid #3b5364!important;
      border-radius:13px!important;background:#192c39!important;
      padding:16px 18px!important;transition:background .2s,border-color .2s!important;
    }
    .client-tools .tools-list article:not(.empty):hover{
      background:#223746!important;border-color:#b26578!important;
    }
    .client-tools .tools-list :is(small,span){color:#c0d0dc!important}
    .client-tools .tools-list b{color:#fff!important;font-size:15px!important}
    .client-tools .tools-list em{
      background:#553142!important;color:#ffd6df!important;
      border:1px solid #98586c!important;border-radius:999px!important;
    }
    .client-tools .tools-kpis article{
      border:1px solid #3a5364!important;background:#1b303e!important;border-radius:13px!important;
    }
    .client-tools .tools-kpis small{color:#c9d9e2!important}
    .client-tools .tools-kpis b{color:#fff!important}
    .client-tools .tools-foot{color:#c6d2dc!important}
    .client-tools .tools-foot button{
      background:#e9435c!important;border-color:#f67083!important;color:#fff!important;
      border-radius:10px!important;min-height:45px!important;
    }
    .client-tools .tools-foot button:hover:not(:disabled){background:#cc2f4a!important}
    .client-tools .profile-progress{height:8px!important;background:#263848!important}
    .client-tools .profile-progress i{
      background:linear-gradient(90deg,#e73857,#ff7c8f)!important;
    }
    .client-tools .missing{color:#c6d3dc!important}
    .client-tools .missing.ok{color:#b2dfce!important}
    .client-tools .profile-copy-grid{gap:12px!important;margin:18px 0!important}
    .client-tools .profile-copy-grid button{
      min-height:86px!important;border:1px solid #41596a!important;
      background:#1a2c3b!important;border-radius:12px!important;
      padding:15px 17px!important;color:#fff!important;
    }
    .client-tools .profile-copy-grid button:hover{
      background:#293e50!important;border-color:#ef6b81!important;
    }
    .client-tools .profile-copy-grid :is(small,span){color:#c8d7e1!important}
    .client-tools .profile-copy-grid b{color:#fff!important;font-size:15px!important}
    .client-tools :is(button,input,select):focus-visible{
      outline:3px solid #ff94a5!important;outline-offset:2px!important;
    }
    @media(max-width:650px){
      .client-tools{padding:16px!important}
      .client-tools .tools-controls{grid-template-columns:1fr!important}
      .client-tools .tools-head{align-items:flex-start!important}
      .client-tools .profile-copy-grid{grid-template-columns:1fr!important}
      .client-tools .tools-kpis{grid-template-columns:repeat(2,minmax(0,1fr))!important}
      .client-tools .tools-foot button{width:100%!important}
    }
    @media(prefers-reduced-motion:reduce){
      .client-tools :is(button,article){transition:none!important}
    }

  `]
})
export class ClienteHerramientasComponent {
  @Input() modulo='';
  @Input() clases:any[]=[];
  @Input() reservas:any[]=[];
  @Input() asistencias:any[]=[];
  @Input() pagos:any[]=[];
  @Input() perfil:any={};
  @Input() membresiaActual:any=null;
  @Input() enfoque='';

  busquedaClase=''; diaClase=''; ordenClase='nombre'; soloRecomendadas=false;
  busquedaReserva=''; estadoReserva=''; ordenReserva='reciente';
  periodoAsistencia=''; estadoAsistencia=''; ordenAsistencia='reciente';
  busquedaPago=''; estadoPago=''; ordenPago='reciente';
  diasSemana=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

  filtrarClases():any[]{let x=[...(this.clases||[])];const q=this.busquedaClase.trim().toLowerCase();if(q)x=x.filter(c=>[c?.nombre,c?.sala,c?.entrenador?.nombres,c?.entrenador?.apellidos].some(v=>String(v||'').toLowerCase().includes(q)));if(this.diaClase)x=x.filter(c=>c?.dia_semana===this.diaClase);if(this.soloRecomendadas)x=x.filter(c=>this.esRecomendada(c));return this.ordenClase==='dia'?this.ordenarClasesPorDia(x):this.ordenClase==='hora'?this.ordenarClasesPorHora(x):this.ordenarClasesPorNombre(x);}
  alternarSoloRecomendadas():void{this.soloRecomendadas=!this.soloRecomendadas;}
  seleccionarDiaClase(dia:string):string{this.diaClase=dia||'';return this.diaClase;}
  ordenarClasesPorNombre(items:any[]=this.clases):any[]{return [...(items||[])].sort((a,b)=>String(a?.nombre||'').localeCompare(String(b?.nombre||''),'es'));}
  ordenarClasesPorDia(items:any[]=this.clases):any[]{return [...(items||[])].sort((a,b)=>{const ia=this.diasSemana.indexOf(a?.dia_semana);const ib=this.diasSemana.indexOf(b?.dia_semana);return (ia<0?99:ia)-(ib<0?99:ib);});}
  ordenarClasesPorHora(items:any[]=this.clases):any[]{return [...(items||[])].sort((a,b)=>String(a?.hora_inicio||'').localeCompare(String(b?.hora_inicio||'')));}
  contarClasesResultado():number{return this.filtrarClases().length;}
  limpiarFiltrosClases():void{this.busquedaClase='';this.diaClase='';this.ordenClase='nombre';this.soloRecomendadas=false;}
  resumenProximaClase():string{const c=this.filtrarClases()[0];return c?('Próxima opción: '+c.nombre+' · '+(c.dia_semana||'')+' '+this.hora(c.hora_inicio)):'No hay una clase disponible con estos filtros.';}
  copiarResumenClase():void{this.copiarTexto(this.resumenProximaClase());}

  filtrarReservas():any[]{let x=[...(this.reservas||[])];const q=this.busquedaReserva.trim().toLowerCase();if(q)x=x.filter(r=>String(r?.clase?.nombre||'').toLowerCase().includes(q));if(this.estadoReserva)x=x.filter(r=>this.estadoReserva==='Reservada'?['reservada','confirmada'].includes(normalizeStatus(r?.estado)):normalizeStatus(r?.estado)===normalizeStatus(this.estadoReserva));return this.ordenReserva==='antigua'?this.ordenarReservasAntiguas(x):this.ordenarReservasRecientes(x);}
  mostrarReservasActivas():any[]{return (this.reservas||[]).filter(r=>['reservada','confirmada'].includes(normalizeStatus(r?.estado)));}
  mostrarReservasAsistidas():any[]{return (this.reservas||[]).filter(r=>normalizeStatus(r?.estado)==='asistio');}
  mostrarReservasCanceladas():any[]{return (this.reservas||[]).filter(r=>normalizeStatus(r?.estado)==='cancelada');}
  ordenarReservasRecientes(items:any[]=this.reservas):any[]{return [...(items||[])].sort((a,b)=>this.time(b?.fecha_clase)-this.time(a?.fecha_clase));}
  ordenarReservasAntiguas(items:any[]=this.reservas):any[]{return [...(items||[])].sort((a,b)=>this.time(a?.fecha_clase)-this.time(b?.fecha_clase));}
  proximaReserva():any{return this.mostrarReservasActivas().filter(r=>this.time(r?.fecha_clase)>=this.inicioHoy()).sort((a,b)=>this.time(a?.fecha_clase)-this.time(b?.fecha_clase))[0]||null;}
  contarReservasResultado():number{return this.filtrarReservas().length;}
  limpiarFiltrosReservas():void{this.busquedaReserva='';this.estadoReserva='';this.ordenReserva='reciente';}
  exportarReservasCsv():void{this.descargarCsv('mis-reservas.csv',['Clase,Fecha,Estado',...this.filtrarReservas().map(r=>[r?.clase?.nombre,r?.fecha_clase,r?.estado].map(v=>this.csv(v)).join(','))]);}

  filtrarAsistencias():any[]{let x=[...(this.asistencias||[])];if(this.periodoAsistencia==='mes')x=this.mostrarAsistenciasMes();if(this.estadoAsistencia==='completada')x=x.filter(a=>!!a?.fecha_hora_salida);if(this.estadoAsistencia==='abierta')x=x.filter(a=>!a?.fecha_hora_salida);return this.ordenAsistencia==='antigua'?this.ordenarAsistenciasAntiguas(x):this.ordenarAsistenciasRecientes(x);}
  mostrarAsistenciasMes():any[]{const h=new Date();return (this.asistencias||[]).filter(a=>{const d=parseLocalDate(a?.fecha_hora_entrada);return !!d&&d.getFullYear()===h.getFullYear()&&d.getMonth()===h.getMonth();});}
  mostrarAsistenciasCompletadas():any[]{return (this.asistencias||[]).filter(a=>!!a?.fecha_hora_salida);}
  mostrarAsistenciasAbiertas():any[]{return (this.asistencias||[]).filter(a=>a?.fecha_hora_entrada&&!a?.fecha_hora_salida);}
  ordenarAsistenciasRecientes(items:any[]=this.asistencias):any[]{return [...(items||[])].sort((a,b)=>this.time(b?.fecha_hora_entrada)-this.time(a?.fecha_hora_entrada));}
  ordenarAsistenciasAntiguas(items:any[]=this.asistencias):any[]{return [...(items||[])].sort((a,b)=>this.time(a?.fecha_hora_entrada)-this.time(b?.fecha_hora_entrada));}
  minutosTotalesAsistencia():number{return this.mostrarAsistenciasMes().reduce((s,a)=>s+this.duracionMinutos(a),0);}
  promedioMinutosAsistencia():number{const x=this.mostrarAsistenciasMes();return x.length?Math.round(this.minutosTotalesAsistencia()/x.length):0;}
  limpiarFiltrosAsistencias():void{this.periodoAsistencia='';this.estadoAsistencia='';this.ordenAsistencia='reciente';}
  exportarAsistenciasCsv():void{this.descargarCsv('mis-asistencias.csv',['Entrada,Salida,Minutos',...this.filtrarAsistencias().map(a=>[a?.fecha_hora_entrada,a?.fecha_hora_salida||'',this.duracionMinutos(a)].map(v=>this.csv(v)).join(','))]);}

  filtrarPagos():any[]{let x=[...(this.pagos||[])];const q=this.busquedaPago.trim().toLowerCase();if(q)x=x.filter(p=>[this.nombrePlanPago(p),p?.numero_operacion].some(v=>String(v||'').toLowerCase().includes(q)));if(this.estadoPago)x=x.filter(p=>normalizeStatus(p?.estado_pago)===normalizeStatus(this.estadoPago));return this.ordenPago==='antigua'?this.ordenarPagosAntiguos(x):this.ordenarPagosRecientes(x);}
  mostrarPagosCompletados():any[]{return (this.pagos||[]).filter(p=>normalizeStatus(p?.estado_pago)==='completado');}
  mostrarPagosPendientes():any[]{return (this.pagos||[]).filter(p=>normalizeStatus(p?.estado_pago)==='pendiente');}
  mostrarPagosCancelados():any[]{return (this.pagos||[]).filter(p=>normalizeStatus(p?.estado_pago)==='cancelado');}
  ordenarPagosRecientes(items:any[]=this.pagos):any[]{return [...(items||[])].sort((a,b)=>this.time(b?.fecha_pago)-this.time(a?.fecha_pago));}
  ordenarPagosAntiguos(items:any[]=this.pagos):any[]{return [...(items||[])].sort((a,b)=>this.time(a?.fecha_pago)-this.time(b?.fecha_pago));}
  montoTotalPagado():number{return this.mostrarPagosCompletados().reduce((s,p)=>s+Math.max(0,Number(p?.monto||0)),0);}
  ultimoPagoCompletadoHerramienta():any{return this.ordenarPagosRecientes(this.mostrarPagosCompletados())[0]||null;}
  limpiarFiltrosPagos():void{this.busquedaPago='';this.estadoPago='';this.ordenPago='reciente';}
  exportarPagosCsv():void{this.descargarCsv('mis-pagos.csv',['Plan,Fecha,Estado,Monto,Operacion',...this.filtrarPagos().map(p=>[this.nombrePlanPago(p),p?.fecha_pago,p?.estado_pago,p?.monto,p?.numero_operacion||''].map(v=>this.csv(v)).join(','))]);}

  porcentajePerfil():number{const keys=['nombres','apellidos','correo','telefono','direccion'];return Math.round(keys.filter(k=>String(this.perfil?.[k]||'').trim()).length/keys.length*100);}
  camposFaltantesPerfil():string[]{const map:any={nombres:'nombres',apellidos:'apellidos',correo:'correo',telefono:'teléfono',direccion:'dirección'};return Object.keys(map).filter(k=>!String(this.perfil?.[k]||'').trim()).map(k=>map[k]);}
  copiarDni():void{this.copiarTexto(this.perfil?.dni||'');}
  copiarCorreo():void{this.copiarTexto(this.perfil?.correo||'');}
  copiarTelefono():void{this.copiarTexto(this.perfil?.telefono||'');}
  copiarDireccion():void{this.copiarTexto(this.perfil?.direccion||'');}
  diasRestantesMembresiaHerramienta():number{if(!this.membresiaActual?.fecha_fin)return 0;const fin=parseLocalDate(String(this.membresiaActual.fecha_fin).slice(0,10)+'T23:59:59');return fin?Math.max(0,Math.ceil((fin.getTime()-Date.now())/86400000)):0;}
  estadoMembresiaHerramienta():string{if(!this.membresiaActual)return'Sin membresía';return this.diasRestantesMembresiaHerramienta()>0?'Activa':'Vencida';}
  copiarResumenCuenta():void{this.copiarTexto(this.resumenCuenta());}
  exportarResumenCuenta():void{this.descargarTexto('resumen-cuenta-mallqui.txt',this.resumenCuenta(),'text/plain;charset=utf-8');}

  esRecomendada(c:any):boolean{const n=String(c?.nombre||'').toLowerCase();const o=String(this.enfoque||'').toLowerCase();const grupos:any={cardiovascular:['cardio','spinning','zumba','aerob'],'masa muscular':['fuerza','pesas','muscul'],'tonificación':['funcional','tonific'],'tonificacion':['funcional','tonific'],crossfit:['crossfit','funcional'],'pérdida de peso':['cardio','zumba','spinning','funcional'],'perdida de peso':['cardio','zumba','spinning','funcional']};return (grupos[o]||[]).some((x:string)=>n.includes(x));}
  nombreEntrenador(c:any):string{return [c?.entrenador?.nombres,c?.entrenador?.apellidos].filter(Boolean).join(' ')||'Entrenador por confirmar';}
  nombrePlanPago(p:any):string{return p?.cliente_membresia?.membresia?.nombre||p?.membresia?.nombre||'Membresía';}
  hora(v:any):string{return String(v||'--:--').slice(0,5);}
  fechaCorta(v:any):string{if(!v)return'-';const d=parseLocalDate(v);return d?d.toLocaleDateString('es-PE'):String(v);}
  duracionMinutos(a:any):number{if(!a?.fecha_hora_entrada)return 0;const i=parseLocalDate(a.fecha_hora_entrada);const f=a?.fecha_hora_salida?parseLocalDate(a.fecha_hora_salida):new Date();if(!i||!f)return 0;return Math.max(0,Math.floor((f.getTime()-i.getTime())/60000));}
  resumenCuenta():string{return ['MALLQUI GYM - RESUMEN DE CUENTA','Nombre: '+[this.perfil?.nombres,this.perfil?.apellidos].filter(Boolean).join(' '),'DNI: '+(this.perfil?.dni||'-'),'Correo: '+(this.perfil?.correo||'-'),'Teléfono: '+(this.perfil?.telefono||'-'),'Membresía: '+this.estadoMembresiaHerramienta(),'Días restantes: '+this.diasRestantesMembresiaHerramienta()].join('\n');}
  private inicioHoy():number{const d=new Date();d.setHours(0,0,0,0);return d.getTime();}
  private time(v:any):number{return safeTime(v);}
  private csv(v:any):string{return '"'+String(v??'').replace(/"/g,'""')+'"';}
  private copiarTexto(v:any):void{const t=String(v??'');if(navigator?.clipboard?.writeText){navigator.clipboard.writeText(t).catch(()=>this.copiaAlterna(t));}else this.copiaAlterna(t);}
  private copiaAlterna(t:string):void{const x=document.createElement('textarea');x.value=t;x.style.position='fixed';x.style.opacity='0';document.body.appendChild(x);x.select();try{document.execCommand('copy');}catch{}document.body.removeChild(x);}
  private descargarCsv(nombre:string,lineas:string[]):void{this.descargarTexto(nombre,'\uFEFF'+lineas.join('\n'),'text/csv;charset=utf-8');}
  private descargarTexto(nombre:string,contenido:string,tipo:string):void{
    const blob=new Blob([contenido],{type:tipo});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=nombre;
    a.style.display='none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),0);
  }
}

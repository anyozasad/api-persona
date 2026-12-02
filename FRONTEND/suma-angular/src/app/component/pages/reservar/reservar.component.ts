import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../auth.service';
import { GymApiService } from '../../../core/services/gym-api.service';

@Component({
  selector: 'app-reservar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrl: './reservar.component.css',
  template: `
    <div class="booking-page">
      <header class="booking-topbar">
        <div class="booking-nav-shell">
          <nav aria-label="Navegación principal">
            <a routerLink="/">INICIO</a>
            <a routerLink="/" fragment="entrenamiento">ENTRENAMIENTO</a>
            <a routerLink="/" fragment="entrenador">SOBRE MÍ</a>
            <a routerLink="/" fragment="victorias">VICTORIAS</a>
            <a routerLink="/" fragment="gimnasio">GIMNASIO</a>
            <a routerLink="/clases-gym">RESERVAR SESIÓN</a>
            <a routerLink="/planes">PLANES Y PRECIOS</a>
            <a routerLink="/" fragment="contacto">CONTACTO</a>
          </nav>

          <a routerLink="/login" class="login-link">
            <span class="booking-user-icon" aria-hidden="true">
              <span class="booking-user-head"></span>
              <span class="booking-user-body"></span>
            </span>
            <span>Login</span>
          </a>
        </div>
      </header>

      <main class="booking-shell" *ngIf="!cargando; else loadingTpl">
        <a routerLink="/clases-gym" class="back-link">‹ Volver</a>

        <section *ngIf="clase && !reservaConfirmada; else noClaseTpl">
          <div class="booking-heading">
            <span class="booking-kicker">RESERVA REAL · MALLQUI GYM</span>
            <h1>Programa tu sesión</h1>
            <p>1. Selecciona una fecha con cupos libres. 2. Revisa tus datos. 3. Confirma la reserva.</p>
          </div>

          <div class="booking-layout">
            <section class="calendar-panel">
              <div class="calendar-title-row">
                <h2>Selecciona fecha y hora</h2>
                <span>Horario local · Pucallpa, Perú</span>
                <p class="booking-cup-message" *ngIf="consultandoDisponibilidad" role="status">Consultando cupos disponibles...</p>
                <p class="booking-cup-message booking-error" *ngIf="errorDisponibilidad" role="alert">{{errorDisponibilidad}}</p>
              </div>

              <div class="calendar-controls">
                <button type="button" (click)="mesAnterior()" aria-label="Mes anterior">‹</button>
                <strong>{{ nombreMes }} {{ anioVisible }}</strong>
                <button type="button" (click)="mesSiguiente()" aria-label="Mes siguiente">›</button>
              </div>

              <div class="calendar-grid weekdays">
                <span *ngFor="let d of ['lun','mar','mié','jue','vie','sáb','dom']">{{d}}</span>
              </div>

              <div class="calendar-grid days">
                <span *ngFor="let x of huecosIniciales"></span>
                <button
                  *ngFor="let dia of diasMes"
                  type="button"
                  [disabled]="!dia.habilitado"
                  [class.selected]="dia.iso===fechaSeleccionada"
                  [class.today]="dia.esHoy"
                  (click)="seleccionarFecha(dia)">
                  {{dia.numero}}
                </button>
              </div>
            </section>

            <section class="availability-panel">
              <div class="availability-copy">
                <span>Disponibilidad para</span>
                <strong>{{ fechaSeleccionada ? fechaLegible(fechaSeleccionada) : 'Selecciona una fecha' }}</strong>
                <p *ngIf="!fechaSeleccionada">Elige uno de los días disponibles de esta clase.</p>
                <div class="time-slot" *ngIf="fechaSeleccionada">
                  <b>{{horaCorta(clase.hora_inicio)}} - {{horaCorta(clase.hora_fin)}}</b>
                  <small>{{clase.dia_semana}} · {{disponibilidadFechas[fechaSeleccionada]}} cupo(s) libre(s) al consultar</small>
                </div>
              </div>

              <button
                type="button"
                class="next-available"
                [disabled]="consultandoDisponibilidad || !hayFechasDisponibles"
                (click)="elegirProximaFecha()">
                Próxima sesión disponible
              </button>
            </section>

            <aside class="service-panel">
              <h2>Detalles del servicio</h2>
              <div class="service-details">
                <strong>{{clase.nombre}}</strong>
                <span>{{clase.descripcion || 'Clase de Mallqui Gym'}}</span>
                <span>{{clase.dia_semana}} · {{horaCorta(clase.hora_inicio)}} - {{horaCorta(clase.hora_fin)}}</span>
                <span *ngIf="clase.entrenador">
                  Entrenador: {{clase.entrenador.nombres}} {{clase.entrenador.apellidos}}
                </span>
              </div>

              <p class="booking-error" *ngIf="error" role="alert">{{error}}</p>
              <div class="booking-review" *ngIf="confirmacionAbierta" aria-label="Formulario y confirmación de la reserva">
                <h3>Revisa tu reserva</h3>
                <p><b>Clase:</b> {{clase.nombre}}</p>
                <p><b>Fecha:</b> {{fechaLegible(fechaSeleccionada)}}</p>
                <p><b>Hora:</b> {{horaCorta(clase.hora_inicio)}} – {{horaCorta(clase.hora_fin)}}</p>
                <p><b>Acceso:</b> se usará tu cuenta de socio y tu membresía vigente.</p>
                <small>La disponibilidad y el plan se validan nuevamente al guardar. No se realiza ningún cobro desde este paso.</small>
                <button type="button" class="booking-edit" (click)="confirmacionAbierta=false">← Cambiar fecha</button>
              </div>
              <p class="booking-success" *ngIf="mensaje">{{mensaje}}</p>

              <button
                type="button"
                class="booking-next"
                [disabled]="!fechaSeleccionada || procesando || consultandoDisponibilidad || !disponibilidadFechas[fechaSeleccionada]"
                (click)="continuar()">
                {{procesando ? 'Guardando...' : (autenticadoCliente ? (confirmacionAbierta ? 'Guardar reserva' : 'Revisar reserva') : 'Continuar para iniciar sesión')}}
              </button>
            </aside>
          </div>
        </section>

        <ng-template #noClaseTpl>
          <section class="booking-empty" *ngIf="!reservaConfirmada">
            <h1>Clase no disponible</h1>
            <p>Selecciona una clase activa desde la pantalla principal.</p>
            <a routerLink="/clases-gym">Ver clases</a>
          </section>
        </ng-template>
        <section *ngIf="reservaConfirmada" class="booking-complete" role="status">
          <span aria-hidden="true">✓</span>
          <h1>¡Reserva confirmada!</h1>
          <p>La reserva <strong>#{{reservaConfirmada.id_reserva}}</strong> quedó registrada en el gimnasio.</p>
          <div><b>{{reservaConfirmada.clase?.nombre || clase?.nombre}}</b><p>{{fechaLegible(reservaConfirmada.fecha_clase)}} · {{horaCorta(clase?.hora_inicio)}}</p></div>
          <button type="button" class="booking-next" (click)="verMisReservas()">Ver mis reservas →</button>
          <button type="button" class="booking-edit" (click)="nuevaReserva()">Reservar otra sesión</button>
        </section>
      </main>

      <ng-template #loadingTpl>
        <div class="booking-loading">Cargando disponibilidad...</div>
      </ng-template>
    </div>
  `
})
export class ReservarComponent implements OnInit {
  cargando = true;
  procesando = false;
  clase: any = null;
  clases: any[] = [];
  fechaSeleccionada = '';
  error = '';
  mensaje = '';
  servicioParametro = '';
  esServicioTemporal = false;
  disponibilidadFechas: Record<string, number> = {};
  consultandoDisponibilidad = false;
  errorDisponibilidad = '';
  confirmacionAbierta = false;
  reservaConfirmada: any = null;

  mesVisible = new Date().getMonth();
  anioVisible = new Date().getFullYear();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
    private api: GymApiService
  ) {}

  get autenticadoCliente(): boolean {
    return this.auth.estaAutenticado() && this.auth.rol === 'Cliente';
  }

  get nombreMes(): string {
    return new Date(this.anioVisible, this.mesVisible, 1)
      .toLocaleDateString('es-PE', { month: 'long' })
      .replace(/^./, x => x.toUpperCase());
  }

  get diasMes(): Array<{numero:number; iso:string; habilitado:boolean; esHoy:boolean}> {
    const total = new Date(this.anioVisible, this.mesVisible + 1, 0).getDate();
    const hoy = this.isoLocal(new Date());

    return Array.from({length: total}, (_, i) => {
      const numero = i + 1;
      const fecha = new Date(this.anioVisible, this.mesVisible, numero, 12, 0, 0);
      const iso = this.isoLocal(fecha);
      const habilitado = !!this.clase && iso >= hoy && Number(this.disponibilidadFechas[iso]||0) > 0;
      return { numero, iso, habilitado, esHoy: iso === hoy };
    });
  }

  get huecosIniciales(): unknown[] {
    const jsDay = new Date(this.anioVisible, this.mesVisible, 1).getDay();
    const lunesPrimero = jsDay === 0 ? 6 : jsDay - 1;
    return Array.from({length: lunesPrimero});
  }

  ngOnInit(): void {
    const idClase = Number(this.route.snapshot.queryParamMap.get('clase') || 0);
    const fecha = String(this.route.snapshot.queryParamMap.get('fecha') || '').trim();
    this.servicioParametro = String(this.route.snapshot.queryParamMap.get('servicio') || '').trim();
    this.api.informacionGym().subscribe({
      next: (r: any) => {
        this.clases = Array.isArray(r?.clases) ? r.clases : [];
        const nombre = this.nombreServicio(this.servicioParametro);
        this.clase = idClase > 0
          ? this.clases.find((x:any)=>Number(x.id_clase)===idClase) || null
          : this.clases.find((x:any)=>String(x?.nombre||'').toLowerCase()===nombre.toLowerCase()) || null;
        this.cargando = false;
        if (this.clase && Number(this.clase.id_clase)>0) this.consultarDisponibilidad(fecha);
      },
      error: () => {
        this.error = 'No se pudo consultar el horario real del gimnasio. Inténtalo nuevamente.';
        this.cargando = false;
      }
    });
  }

  get hayFechasDisponibles(): boolean {
    return Object.values(this.disponibilidadFechas).some(v=>Number(v)>0);
  }

  consultarDisponibilidad(fechaPreferida=''): void {
    if (!this.clase?.id_clase || this.consultandoDisponibilidad) return;
    this.consultandoDisponibilidad=true;
    this.errorDisponibilidad='';
    this.confirmacionAbierta=false;
    this.fechaSeleccionada='';
    this.disponibilidadFechas={};
    this.api.disponibilidadClase(Number(this.clase.id_clase)).subscribe({
      next: datos => {
        for(const dia of Array.isArray(datos?.fechas)?datos.fechas:[]){
          if (dia?.fecha && dia.disponible && Number(dia.cupos_disponibles)>0){
            this.disponibilidadFechas[dia.fecha]=Number(dia.cupos_disponibles);
          }
        }
        this.consultandoDisponibilidad=false;
        if(fechaPreferida && this.disponibilidadFechas[fechaPreferida]){
          const preferida=new Date(fechaPreferida+'T12:00:00');
          this.fechaSeleccionada=fechaPreferida;
          this.mesVisible=preferida.getMonth();
          this.anioVisible=preferida.getFullYear();
        }else {
          this.elegirProximaFecha();
        }
        if(!this.hayFechasDisponibles) this.errorDisponibilidad='No hay cupos libres en los próximos 60 días. Consulta otras clases.';
      },
      error:()=>{
        this.consultandoDisponibilidad=false;
        this.errorDisponibilidad='No se pudo verificar el cupo de esta clase. Inténtalo de nuevo.';
      }
    });
  }

  verMisReservas(): void {
    void this.router.navigate(['/usuario'], {queryParams:{modulo:'reservas'}});
  }

  nuevaReserva(): void {
    this.reservaConfirmada=null;
    this.confirmacionAbierta=false;
    this.consultarDisponibilidad();
  }

  mesAnterior(): void {
    const hoy = new Date();
    const actual = new Date(this.anioVisible, this.mesVisible, 1);
    const minimo = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    if (actual <= minimo) return;

    this.mesVisible--;
    if (this.mesVisible < 0) {
      this.mesVisible = 11;
      this.anioVisible--;
    }
  }

  mesSiguiente(): void {
    this.mesVisible++;
    if (this.mesVisible > 11) {
      this.mesVisible = 0;
      this.anioVisible++;
    }
  }

  seleccionarFecha(dia: {iso:string; habilitado:boolean}): void {
    if (!dia.habilitado) return;
    this.fechaSeleccionada = dia.iso;
    this.error = '';
    this.mensaje = '';
    this.confirmacionAbierta = false;
  }

  elegirProximaFecha(): void {
    const fechas=Object.keys(this.disponibilidadFechas).filter(k=>this.disponibilidadFechas[k]>0).sort();
    const primera=fechas[0];
    if(!primera){this.fechaSeleccionada='';return;}
    this.fechaSeleccionada=primera;
    const fecha=new Date(primera+'T12:00:00');
    this.mesVisible=fecha.getMonth();
    this.anioVisible=fecha.getFullYear();
    this.confirmacionAbierta=false;
  }

  continuar(): void {
    this.error = '';
    this.mensaje = '';

    if (this.procesando) return;
    if (!this.clase || !this.fechaSeleccionada || !this.disponibilidadFechas[this.fechaSeleccionada]) {
      this.error = 'Selecciona una fecha disponible.';
      return;
    }

    if (!this.autenticadoCliente) {
      const queryParams: Record<string, string | number> = {
        destino: 'reservar',
        fecha: this.fechaSeleccionada
      };
      if (Number(this.clase?.id_clase || 0) > 0) {
        queryParams['clase'] = Number(this.clase.id_clase);
      } else if (this.servicioParametro) {
        queryParams['servicio'] = this.servicioParametro;
      }

      void this.router.navigate(['/login'], { queryParams });
      return;
    }

    if (this.esServicioTemporal || !Number(this.clase?.id_clase || 0)) {
      this.error = 'El horario ya se muestra, pero esta clase todavía no está registrada en la base de datos. Actualiza la página para cargar el horario real.';
      return;
    }

    if (!this.confirmacionAbierta) {
      this.confirmacionAbierta=true;
      return;
    }
    this.procesando = true;
    this.api.reservarClase(Number(this.clase.id_clase), this.fechaSeleccionada).subscribe({
      next: (r: any) => {
        this.procesando = false;
        this.reservaConfirmada = r?.reserva || null;
        this.mensaje = this.reservaConfirmada ? 'Reserva guardada correctamente.' : 'La API respondió sin comprobante. Consulta Mis reservas.';
        if (!this.reservaConfirmada) this.verMisReservas();
      },
      error: (e: any) => {
        this.procesando = false;
        const errors = e?.error?.errors;
        if (errors && typeof errors === 'object') {
          const first = Object.values(errors)[0];
          if (Array.isArray(first) && first.length) {
            this.error = String(first[0]);
            return;
          }
        }
        this.error = e?.error?.mensaje || e?.error?.message || 'No se pudo crear la reserva.';
        this.confirmacionAbierta=false;
        if (e?.status===422) this.consultarDisponibilidad(this.fechaSeleccionada);
      }
    });
  }

  private nombreServicio(codigo: string): string {
    const clave = String(codigo || '').toLowerCase();
    if (clave === 'inicial') return 'Entrenamiento inicial';
    if (clave === 'fuerza') return 'Fuerza y masa muscular';
    if (clave === 'avanzado') return 'Acondicionamiento avanzado';
    return codigo;
  }

  private servicioTemporal(codigo: string): any {
    const clave = String(codigo || '').toLowerCase();
    const base: Record<string, any> = {
      inicial: {
        id_clase: 0,
        nombre: 'Entrenamiento inicial',
        descripcion: 'Aprende técnica, postura y una rutina segura para comenzar.',
        dia_semana: 'Lunes',
        hora_inicio: '18:00',
        hora_fin: '19:00'
      },
      fuerza: {
        id_clase: 0,
        nombre: 'Fuerza y masa muscular',
        descripcion: 'Trabajo progresivo con cargas para mejorar fuerza e hipertrofia.',
        dia_semana: 'Miércoles',
        hora_inicio: '18:00',
        hora_fin: '19:00'
      },
      avanzado: {
        id_clase: 0,
        nombre: 'Acondicionamiento avanzado',
        descripcion: 'Sesiones intensas orientadas a rendimiento y resistencia.',
        dia_semana: 'Viernes',
        hora_inicio: '19:00',
        hora_fin: '20:00'
      }
    };
    return base[clave] || base['inicial'];
  }

  fechaLegible(iso: string): string {
    const d = new Date(iso + 'T12:00:00');
    return d.toLocaleDateString('es-PE', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    }).replace(/^./, x => x.toUpperCase());
  }

  horaCorta(valor: any): string {
    return String(valor || '--:--').slice(0, 5);
  }

  private fechaValidaParaClase(iso: string): boolean {
    const d = new Date(iso + 'T12:00:00');
    if (Number.isNaN(d.getTime())) return false;
    return iso >= this.isoLocal(new Date()) && this.coincideDia(d, this.clase?.dia_semana);
  }

  private coincideDia(fecha: Date, dia: string): boolean {
    const dias = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    return dias[fecha.getDay()] === String(dia || '');
  }

  private isoLocal(fecha: Date): string {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

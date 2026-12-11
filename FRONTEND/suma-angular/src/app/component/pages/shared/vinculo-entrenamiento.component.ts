import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';

interface AvanceEntrenamiento {
  id_avance: number;
  id_cliente: number;
  id_rutina: number;
  id_detalle_rutina: number;
  ejercicio?: string;
  fecha: string;
  estado: string;
  series_realizadas: number;
  repeticiones_realizadas: number;
  peso_real: number | null;
  observaciones?: string;
}
interface MensajeEntrenamiento {
  id_mensaje: number;
  remitente_rol: 'Cliente' | 'Entrenador';
  mensaje: string;
  created_at: string;
}

@Component({
  selector: 'app-vinculo-entrenamiento',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vinculo-entrenamiento.component.html',
  styleUrl: './vinculo-entrenamiento.component.css'
})
export class VinculoEntrenamientoComponent implements OnInit, OnChanges {
  @Input() modo: 'cliente' | 'entrenador' = 'cliente';
  @Input() rutinas: any[] = [];
  @Input() reservas: any[] = [];
  idCliente = 0;
  idEntrenador = 0;
  idRutina = 0;
  idDetalle = 0;
  contactos: any[] = [];
  avances: AvanceEntrenamiento[] = [];
  mensajes: MensajeEntrenamiento[] = [];
  mensajeNuevo = '';
  fechaAvance = this.fechaLocal();
  estadoAvance: 'En progreso' | 'Completado' = 'Completado';
  seriesRealizadas = 0;
  repeticionesRealizadas = 0;
  pesoReal: number | null = null;
  observaciones = '';
  cargando = false;
  enviando = false;
  guardando = false;
  error = '';
  aviso = '';
  private iniciado = false;
  private revision = 0;
  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.iniciado = true;
    if (this.modo === 'cliente') this.cargarCliente();
    else this.seleccionarClienteInicial();
  }
  ngOnChanges(cambios: SimpleChanges): void {
    if (this.iniciado && cambios['rutinas'] && this.modo === 'entrenador') this.seleccionarClienteInicial();
  }
  private fechaLocal(): string {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }
  nombrePersona(p: any): string {
    const nombre = [p?.nombres, p?.apellidos].filter(Boolean).join(' ').trim();
    return nombre || String(p?.nombre || 'Sin nombre');
  }
  get socios(): any[] {
    const mapa = new Map<number, any>();
    for (const r of this.rutinas || []) {
      if (!['Activo', 'Inactivo'].includes(String(r?.estado))) continue;
      const id = Number(r?.id_cliente || 0);
      if (id && !mapa.has(id)) mapa.set(id, r?.cliente || { id_cliente: id });
    }
    for (const reserva of this.reservas || []) {
      if (!['Reservada', 'Confirmada', 'Asistio'].includes(String(reserva?.estado))) continue;
      const id = Number(reserva?.id_cliente || 0);
      if (id && !mapa.has(id)) mapa.set(id, reserva?.cliente || { id_cliente: id });
    }
    return [...mapa.entries()].map(([id, c]) => ({
      id_cliente: id, nombre: this.nombrePersona(c) !== 'Sin nombre' ? this.nombrePersona(c) : 'Socio #' + id
    })).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }
  get rutinasDelSocio(): any[] {
    return (this.rutinas || []).filter(r => Number(r?.id_cliente) === this.idCliente && r?.estado === 'Activo');
  }
  get ejercicios(): any[] {
    const rutina = this.rutinasDelSocio.find(r => Number(r.id_rutina) === Number(this.idRutina));
    return Array.isArray(rutina?.detalles) ? rutina.detalles : [];
  }
  private seleccionarClienteInicial(): void {
    const socios = this.socios;
    if (!socios.some(s => s.id_cliente === this.idCliente)) this.idCliente = socios[0]?.id_cliente || 0;
    this.cambioSocio();
  }
  cambioSocio(): void {
    this.idRutina = Number(this.rutinasDelSocio[0]?.id_rutina || 0);
    this.cambioRutina();
    this.cargarEntrenador();
  }
  cambioRutina(): void {
    this.idDetalle = Number(this.ejercicios[0]?.id_detalle_rutina || 0);
    this.seriesRealizadas = 0;
    this.repeticionesRealizadas = 0;
    this.pesoReal = null;
    this.observaciones = '';
  }
  private errorLegible(e: any): string {
    if (e?.status === 503) return 'Seguimiento y mensajes pendientes de habilitación en la base de datos del servidor.';
    if (e?.status === 403) return 'No tienes permiso para consultar este registro. Actualiza la información.';
    if (e?.status === 422) return 'Revisa los datos ingresados e inténtalo nuevamente.';
    return 'No se pudo completar la consulta. Usa Actualizar para volver a intentarlo.';
  }
  cargar(): void {
    this.aviso = '';
    if (this.modo === 'entrenador') this.cargarEntrenador();
    else this.cargarCliente();
  }
  cargarEntrenador(): void {
    const revision = ++this.revision;
    this.error = '';
    this.avances = [];
    this.mensajes = [];
    if (!this.idCliente) return;
    this.cargando = true;
    forkJoin({
      avances: this.http.get<AvanceEntrenamiento[]>('/api/mi-entrenador/avances-entrenamiento/' + this.idCliente),
      mensajes: this.http.get<MensajeEntrenamiento[]>('/api/mi-entrenador/mensajes-entrenamiento/' + this.idCliente)
    }).subscribe({
      next: r => {
        if (revision !== this.revision) return;
        this.avances = Array.isArray(r.avances) ? r.avances : [];
        this.mensajes = Array.isArray(r.mensajes) ? r.mensajes : [];
        this.cargando = false;
      },
      error: e => {
        if (revision !== this.revision) return;
        this.error = this.errorLegible(e);
        this.cargando = false;
      }
    });
  }
  cargarCliente(): void {
    const revision = ++this.revision;
    this.error = '';
    this.avances = [];
    this.mensajes = [];
    this.cargando = true;
    this.http.get<{contactos: any[]; avances: AvanceEntrenamiento[]}>('/api/mi-cuenta/contactos-entrenador')
      .subscribe({
        next: r => {
          if (revision !== this.revision) return;
          this.contactos = Array.isArray(r.contactos) ? r.contactos : [];
          this.avances = Array.isArray(r.avances) ? r.avances : [];
          if (!this.contactos.some(c => Number(c.id_entrenador) === this.idEntrenador)) {
            this.idEntrenador = Number(this.contactos[0]?.id_entrenador || 0);
          }
          this.cargando = false;
          this.cargarMensajesCliente();
        },
        error: e => {
          if (revision !== this.revision) return;
          this.cargando = false;
          this.error = this.errorLegible(e);
        }
      });
  }
  cargarMensajesCliente(): void {
    const revision = ++this.revision;
    this.mensajes = [];
    if (!this.idEntrenador || this.modo !== 'cliente') return;
    this.http.get<MensajeEntrenamiento[]>('/api/mi-cuenta/mensajes-entrenamiento', {
      params: { id_entrenador: String(this.idEntrenador) }
    }).subscribe({
      next: r => {
        if (revision !== this.revision) return;
        this.mensajes = Array.isArray(r) ? r : [];
      },
      error: e => {
        if (revision !== this.revision) return;
        this.error = this.errorLegible(e);
      }
    });
  }
  enviarMensaje(): void {
    if (this.enviando) return;
    const mensaje = this.mensajeNuevo.trim();
    if (!mensaje || mensaje.length > 1000 || (this.modo === 'cliente' ? !this.idEntrenador : !this.idCliente)) return;
    this.enviando = true;
    this.error = '';
    const url = this.modo === 'cliente'
      ? '/api/mi-cuenta/mensajes-entrenamiento'
      : '/api/mi-entrenador/mensajes-entrenamiento';
    const body = this.modo === 'cliente'
      ? { id_entrenador: this.idEntrenador, mensaje }
      : { id_cliente: this.idCliente, mensaje };
    this.http.post<MensajeEntrenamiento>(url, body).subscribe({
      next: guardado => {
        this.mensajes = [...this.mensajes, guardado];
        this.mensajeNuevo = '';
        this.aviso = 'Mensaje enviado al destinatario.';
        this.enviando = false;
      },
      error: e => { this.error = this.errorLegible(e); this.enviando = false; }
    });
  }
  guardarAvance(): void {
    if (this.modo !== 'entrenador' || this.guardando || !this.idCliente || !this.idRutina || !this.idDetalle) return;
    const series = Number(this.seriesRealizadas);
    const repeticiones = Number(this.repeticionesRealizadas);
    const peso = this.pesoReal === null || this.pesoReal === undefined ? null : Number(this.pesoReal);
    if (!Number.isInteger(series) || series < 0 || series > 20 ||
        !Number.isInteger(repeticiones) || repeticiones < 0 || repeticiones > 200 ||
        (peso !== null && (!Number.isFinite(peso) || peso < 0 || peso > 1000)) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(this.fechaAvance) || this.observaciones.length > 500) {
      this.error = 'Comprueba la fecha, series, repeticiones, peso y observaciones.';
      return;
    }
    if (this.estadoAvance === 'Completado' && (series < 1 || repeticiones < 1)) {
      this.error = 'Para completar un ejercicio indica al menos una serie y una repetición.';
      return;
    }
    this.guardando = true;
    this.error = '';
    this.http.post('/api/mi-entrenador/avances-entrenamiento', {
      id_cliente: this.idCliente, id_rutina: this.idRutina, id_detalle_rutina: this.idDetalle,
      fecha: this.fechaAvance, estado: this.estadoAvance, series_realizadas: series,
      repeticiones_realizadas: repeticiones, peso_real: peso, observaciones: this.observaciones.trim()
    }).subscribe({
      next: () => {
        this.guardando = false;
        this.aviso = 'Avance registrado. El socio puede consultarlo en Mis rutinas.';
        this.cargarEntrenador();
      },
      error: e => { this.guardando = false; this.error = this.errorLegible(e); }
    });
  }
}

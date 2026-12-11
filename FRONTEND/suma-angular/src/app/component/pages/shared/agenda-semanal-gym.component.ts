import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

interface DiaAgenda {
  fecha: string;
  dia: string;
  numero: number;
  hoy: boolean;
  sesiones: Array<{ clase: any; reservado: boolean }>;
}

/** Calendario semanal de las clases reales; no inventa cupos ni reservas. */
@Component({
  selector: 'app-agenda-semanal-gym',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './agenda-semanal-gym.component.html',
  styleUrl: './agenda-semanal-gym.component.css'
})
export class AgendaSemanalGymComponent {
  @Input() modo: 'cliente' | 'entrenador' = 'cliente';
  @Input() clases: any[] = [];
  @Input() reservas: any[] = [];
  @Input() nombreEntrenador = '';
  @Output() reservar = new EventEmitter<any>();
  @Output() verAsistencia = new EventEmitter<any>();
  desplazamientoSemanas = 0;
  readonly nombresDias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  readonly diasClave = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];

  private iso(fecha: Date): string {
    return [fecha.getFullYear(), String(fecha.getMonth() + 1).padStart(2, '0'),
      String(fecha.getDate()).padStart(2, '0')].join('-');
  }

  private diaClase(valor: any): number {
    const texto = String(valor || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    return this.diasClave.findIndex(d => texto.includes(d));
  }

  get semana(): DiaAgenda[] {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const lunes = new Date(hoy);
    lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7) + 7 * this.desplazamientoSemanas);
    return this.nombresDias.map((dia, i) => {
      const fecha = new Date(lunes);
      fecha.setDate(lunes.getDate() + i);
      const clave = this.iso(fecha);
      const sesiones = (this.clases || [])
        .filter(c => (!c?.estado || c.estado === 'Activo') && this.diaClase(c?.dia_semana) === i)
        .map(c => ({
          clase: c,
          reservado: (this.reservas || []).some(r =>
            Number(r?.id_clase) === Number(c?.id_clase) &&
            String(r?.fecha_clase || '').slice(0, 10) === clave &&
            ['Reservada', 'Confirmada', 'Asistio'].includes(String(r?.estado || '')))
        }))
        .sort((a, b) => String(a.clase?.hora_inicio || '').localeCompare(String(b.clase?.hora_inicio || '')));
      return { fecha: clave, dia, numero: fecha.getDate(), hoy: clave === this.iso(hoy), sesiones };
    });
  }

  get tituloSemana(): string {
    const dias = this.semana;
    if (!dias.length) return 'Semana';
    const inicio = new Date(dias[0].fecha + 'T12:00:00');
    const fin = new Date(dias[6].fecha + 'T12:00:00');
    const a = inicio.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
    const b = fin.toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' });
    return a + ' – ' + b;
  }

  hora(valor: any): string {
    return String(valor || '').slice(0, 5) || 'Sin hora';
  }

  entrenador(c: any): string {
    const e = c?.entrenador;
    const nombre = [e?.nombres, e?.apellidos].filter(Boolean).join(' ').trim();
    return nombre || (this.modo === 'entrenador' ? this.nombreEntrenador : '') || 'Por asignar';
  }

  verReserva(c: any, fecha: string, reservado: boolean): void { this.reservar.emit({ clase: c, fecha, reservado }); }
  verControl(c: any): void { this.verAsistencia.emit(c); }
  trackByFecha(_: number, d: DiaAgenda): string { return d.fecha; }
  trackByClase(_: number, a: { clase: any }): number { return Number(a.clase?.id_clase || 0); }
}

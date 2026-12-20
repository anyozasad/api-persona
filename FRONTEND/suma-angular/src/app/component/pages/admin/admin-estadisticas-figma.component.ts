import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, OnInit } from '@angular/core';

type Punto = { mes?: string; hora?: string; total: number };
type Sector = { nombre: string; total: number; porcentaje: number; color: string };
interface EstadisticasReales {
  usuarios_total: number | null;
  entrenamientos_mes: number | null;
  retencion_pct: number | null;
  crecimiento_mensual: Punto[];
  distribucion_membresias: {nombre: string; total: number}[];
  actividad_horas: Punto[];
  ejercicios_populares: {nombre: string; total: number}[];
  periodo: string;
}

@Component({
  selector: 'app-admin-estadisticas-figma',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-estadisticas-figma.component.html',
  styleUrls: ['./admin-estadisticas-figma.component.css']
})
export class AdminEstadisticasFigmaComponent implements OnInit {
  @Input() dashboard: any = null;
  @Input() reporteIngresos: any = null;
  estadisticas: EstadisticasReales | null = null;
  cargando = true;
  error = false;
  // Selección visual: mouse, teclado y toque móvil. Nunca modifica la BD.
  barraActiva: number | null = null;
  sectorActivo: number | null = null;
  horaActiva: number | null = null;
  ejercicioActivo: number | null = null;

  private readonly colores = ['#e7e9ed','#3d83f4','#8654ec','#18a56c','#f59e0b'];

  constructor(private readonly http: HttpClient) {}
  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando = true;
    this.error = false;
    this.barraActiva = null;
    this.sectorActivo = null;
    this.horaActiva = null;
    this.ejercicioActivo = null;
    this.http.get<EstadisticasReales>('/api/reportes/estadisticas-figma').subscribe({
      next: r => { this.estadisticas = r; this.cargando = false; },
      error: () => { this.error = true; this.cargando = false; }
    });
  }
  get ingresos(): number { return Number(this.reporteIngresos?.total_ingresos ?? this.dashboard?.ingresos?.total_mes ?? 0) || 0; }
  get variacionIngresos(): number { return Number(this.dashboard?.ingresos?.variacion_mes || 0); }
  get tieneVariacion(): boolean { return Number(this.dashboard?.ingresos?.mes_anterior || 0) > 0; }
  get crecimiento(): Punto[] { return Array.isArray(this.estadisticas?.crecimiento_mensual) ? this.estadisticas!.crecimiento_mensual : []; }
  get crecimientoConDatos(): boolean { return this.crecimiento.some(x => Number(x.total) > 0); }
  get maxCrecimiento(): number { return Math.max(0,...this.crecimiento.map(x => Number(x.total) || 0)); }

  // El eje se divide en cuatro intervalos legibles, sin etiquetas repetidas
  // como 3, 3, 2, 1, 0 cuando la muestra es pequeña.
  private pasoEscala(maximo: number): number {
    const buscado = Math.max(1, maximo / 4);
    const magnitud = Math.pow(10, Math.floor(Math.log10(buscado)));
    const proporcion = buscado / magnitud;
    const factor = proporcion <= 1 ? 1 : proporcion <= 2 ? 2 : proporcion <= 5 ? 5 : 10;
    return factor * magnitud;
  }

  get escalaCrecimiento(): number { return this.pasoEscala(this.maxCrecimiento) * 4; }
  get ticksCrecimiento(): number[] {
    const paso = this.pasoEscala(this.maxCrecimiento);
    return [4, 3, 2, 1, 0].map(n => n * paso);
  }

  etiquetaMes(mes?: string): string {
    // Compatible con abreviaturas y textos antiguos, sin mostrar meses largos
    // ni repetir el nombre dentro de una misma etiqueta.
    const valor = String(mes || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const etiquetas: [string, string][] = [
      ['ene', 'Ene'], ['feb', 'Feb'], ['mar', 'Mar'], ['abr', 'Abr'],
      ['may', 'May'], ['jun', 'Jun'], ['jul', 'Jul'], ['ago', 'Ago'],
      ['sep', 'Sep'], ['set', 'Sep'], ['oct', 'Oct'], ['nov', 'Nov'],
      ['dic', 'Dic']
    ];
    const entrada = etiquetas.find(([clave]) => valor.startsWith(clave));
    return entrada ? entrada[1] : (valor.slice(0, 3) || '—');
  }

  get barrasCrecimiento(): { x:number; y:number; altura:number; mes:string; total:number }[] {
    const limite = this.escalaCrecimiento;
    return this.crecimiento.slice(0, 6).map((p, i) => {
      const total = Math.max(0, Number(p.total) || 0);
      const altura = Math.min(240, 240 * total / limite);
      return {
        x: 86 + i * 86,
        y: 278 - altura,
        altura,
        mes: this.etiquetaMes(p.mes),
        total
      };
    });
  }
  get sectores(): Sector[] {
    const datos = this.estadisticas?.distribucion_membresias;
    if (!Array.isArray(datos)) return [];
    const total = datos.reduce((n,p) => n + (Number(p.total)||0), 0);
    if (!total) return [];
    const grupos = datos.slice(0,4).map(p=>({nombre:String(p.nombre),total:Number(p.total)||0}));
    if(datos.length>4)grupos.push({nombre:'Otros',total:datos.slice(4).reduce((n,p)=>n+(Number(p.total)||0),0)});
    return grupos.map((p,i)=>({...p,porcentaje:100*p.total/total,color:this.colores[i%this.colores.length]}));
  }
  get totalMembresias(): number { return this.sectores.reduce((n,p)=>n+p.total,0); }

  get arcosMembresias(): (Sector & { trazo: string; desfase: number })[] {
    const circunferencia = 2 * Math.PI * 82;
    let recorrido = 0;
    return this.sectores.map(sector => {
      const longitud = circunferencia * sector.porcentaje / 100;
      const arco = {
        ...sector,
        trazo: longitud.toFixed(3) + ' ' + Math.max(0, circunferencia - longitud).toFixed(3),
        desfase: -recorrido
      };
      recorrido += longitud;
      return arco;
    });
  }

  get sectorDestacado(): Sector | null {
    return this.sectorActivo === null ? null : (this.sectores[this.sectorActivo] || null);
  }

  porIndice(indice: number, _item: unknown): number { return indice; }

  seleccionarBarra(i: number | null): void { this.barraActiva = i; }
  alternarBarra(i: number): void { this.barraActiva = this.barraActiva === i ? null : i; }
  seleccionarSector(i: number | null): void { this.sectorActivo = i; }
  alternarSector(i: number): void { this.sectorActivo = this.sectorActivo === i ? null : i; }
  seleccionarHora(i: number | null): void { this.horaActiva = i; }
  alternarHora(i: number): void { this.horaActiva = this.horaActiva === i ? null : i; }
  seleccionarEjercicio(i: number | null): void { this.ejercicioActivo = i; }
  alternarEjercicio(i: number): void { this.ejercicioActivo = this.ejercicioActivo === i ? null : i; }

  ubicacionTooltipHora(x: number): number {
    return Math.max(106, Math.min(578, x));
  }

  alturaTooltipHora(y: number): number {
    return Math.max(26, y - 24);
  }
  get donutFondo(): string {
    let acc=0;
    const segmentos = this.sectores.map(s=>{
      const ini=acc;acc+=s.porcentaje;
      return s.color+' '+ini.toFixed(2)+'% '+acc.toFixed(2)+'%';
    });
    return segmentos.length ? 'conic-gradient('+segmentos.join(',')+')' : '#e7e9ed';
  }
  get donutDescripcion(): string {
    return this.sectores.length ? this.sectores.map(s=>s.nombre+': '+s.total).join(', ') : 'Sin membresías vigentes';
  }
  get actividad(): Punto[] { return Array.isArray(this.estadisticas?.actividad_horas) ? this.estadisticas!.actividad_horas : []; }
  get maxHora(): number {
    const pico = Math.max(0, ...this.actividad.map(x => Number(x.total) || 0));
    return this.pasoEscala(pico) * 4;
  }
  get actividadConDatos(): boolean { return this.actividad.some(x=>Number(x.total)>0); }
  tickHora(p: number): number { return Math.round(this.maxHora * p); }
  get puntosHoras(): {hora:string;x:number;y:number;total:number}[] {
    const a=this.actividad;
    return a.map((p,i)=>({
      hora:String(p.hora||''),x:54+(a.length>1?596*i/(a.length-1):0),
      y:236-208*(Number(p.total)||0)/this.maxHora,
      total:Math.max(0,Number(p.total)||0)
    }));
  }
  get lineaHoras(): string {
    // La referencia Figma utiliza una curva suave, no segmentos angulares.
    // Los puntos siguen siendo los conteos reales devueltos por la API.
    const puntos = this.puntosHoras;
    if (!puntos.length) return '';
    const formato = (v: number) => v.toFixed(1);
    let trazado = 'M ' + formato(puntos[0].x) + ' ' + formato(puntos[0].y);
    for (let i = 0; i < puntos.length - 1; i++) {
      const a = puntos[Math.max(0, i - 1)];
      const b = puntos[i];
      const c = puntos[i + 1];
      const d = puntos[Math.min(puntos.length - 1, i + 2)];
      const c1x = b.x + (c.x - a.x) / 6;
      const c1y = b.y + (c.y - a.y) / 6;
      const c2x = c.x - (d.x - b.x) / 6;
      const c2y = c.y - (d.y - b.y) / 6;
      trazado += ' C ' + [c1x, c1y, c2x, c2y, c.x, c.y].map(formato).join(' ');
    }
    return trazado;
  }
  get ejercicios(): {nombre:string;total:number}[] {
    return Array.isArray(this.estadisticas?.ejercicios_populares) ? this.estadisticas!.ejercicios_populares : [];
  }
  anchoEjercicio(total: number): number {
    const max=Math.max(1,...this.ejercicios.map(x=>Number(x.total)||0));
    return Math.min(100,Math.max(0,100*(Number(total)||0)/max));
  }
}

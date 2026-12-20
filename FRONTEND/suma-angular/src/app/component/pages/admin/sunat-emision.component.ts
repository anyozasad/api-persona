import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, Output, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize, Observable } from 'rxjs';

interface EstadoSunat {
  modo: 'beta' | 'produccion' | 'desactivado';
  estado: 'DESACTIVADA' | 'DISPONIBLE' | 'ENVIANDO' | 'ACEPTADA' | 'RECHAZADA' | 'REVISAR' | 'VINCULADA';
  boleta?: boolean;
  factura?: boolean;
  numero?: string;
  codigo?: string;
  mensaje?: string;
  archivo?: string;
  cdr?: boolean;
}

@Component({
  standalone: true,
  selector: 'app-sunat-emision',
  encapsulation: ViewEncapsulation.ShadowDom,
  imports: [CommonModule, FormsModule],
  template: `
    <button type="button" class="admin-secondary" [disabled]="ocupado"
            [attr.aria-label]="'Comprobante SUNAT de '+origen+' '+id" (click)="abrir(panel)">SUNAT</button>
    <dialog #panel aria-label="Emisión electrónica SUNAT" (cancel)="ocupado && $event.preventDefault()">
      <div class="fiscal">
        <header>
          <h2>{{origen==='pago' ? 'Membresía' : 'Venta'}} #{{id}}</h2>
          <button type="button" class="admin-secondary" [disabled]="ocupado" (click)="panel.close()">Cerrar</button>
        </header>
        <section class="resumen" *ngIf="!datos?.numero && datos?.estado!=='VINCULADA'; else identificado"
                 aria-label="Vista previa del cobro">
          <strong>{{tipo==='01' ? 'Factura' : 'Boleta'}} · Vista previa</strong>
          <small>Sin valor tributario</small>
          <dl>
            <dt>Empresa</dt><dd>Mallqui Gym</dd>
            <dt>Cliente</dt><dd>{{cliente || 'Sin identificar'}}</dd>
            <dt>Concepto</dt><dd>{{concepto}}</dd>
            <dt>Total</dt><dd>S/ {{total | number:'1.2-2'}}</dd>
          </dl>
        </section>
        <ng-template #identificado><strong>{{cliente}} · S/ {{total | number:'1.2-2'}}</strong></ng-template>
        <p *ngIf="ocupado" role="status">Procesando la solicitud…</p>
        <p *ngIf="error" role="alert">{{error}}</p>
        <ng-container *ngIf="datos as d">
          <p *ngIf="d.modo==='beta'" class="aviso">PRUEBA SUNAT · Sin valor tributario. Se usan datos ficticios del cliente.</p>
          <p *ngIf="d.modo==='produccion' && d.estado==='DISPONIBLE'" class="aviso">Emisión real a SUNAT. Revisa el importe y el destinatario.</p>
          <p *ngIf="d.estado==='DESACTIVADA'">La emisión está desactivada. Falta configurar SUNAT en el servidor de Mallqui Gym.</p>
          <p *ngIf="d.estado==='VINCULADA'">El cobro ya tiene un comprobante vinculado.</p>
          <form *ngIf="d.estado==='DISPONIBLE'" #form="ngForm" (ngSubmit)="emitir(d)">
            <label>Tipo de comprobante
              <select name="tipo" [(ngModel)]="tipo" (ngModelChange)="confirmado=false" required>
                <option *ngIf="d.boleta" value="03">Boleta electrónica</option>
                <option *ngIf="d.factura" value="01">Factura electrónica</option>
              </select>
            </label>
            <p *ngIf="!d.boleta && !d.factura">Falta configurar una serie de emisión.</p>
            <p *ngIf="tipo==='03' && d.modo==='produccion'">DNI del socio · {{dni || 'Falta registrar el DNI'}}</p>
            <ng-container *ngIf="tipo==='01' && d.modo==='produccion'">
              <label>RUC del comprador
                <input name="ruc" [(ngModel)]="ruc" (ngModelChange)="confirmado=false" pattern="[0-9]{11}" maxlength="11" inputmode="numeric" required>
              </label>
              <label>Razón social del comprador
                <input name="razon" [(ngModel)]="razon" (ngModelChange)="confirmado=false" maxlength="200" required>
              </label>
            </ng-container>
            <label class="confirmar">
              <input type="checkbox" name="confirmacion" [(ngModel)]="confirmado" required>
              {{d.modo==='beta' ? 'Confirmo el envío de prueba.' : 'Confirmo los datos, el pago y que aún no se emitió otro comprobante por este cobro.'}}
            </label>
            <button type="submit" class="admin-primary" [disabled]="!tipo || !form.valid || !confirmado || ocupado || (tipo==='03' && d.modo==='produccion' && !dni)">
              {{d.modo==='beta' ? 'Enviar prueba a SUNAT' : 'Emitir y enviar a SUNAT'}}
            </button>
          </form>
          <section *ngIf="d.numero" aria-live="polite">
            <strong>{{d.numero}} · {{d.estado}}</strong>
            <p>{{d.codigo ? 'Código '+d.codigo+' · ' : ''}}{{d.mensaje}}</p>
            <p *ngIf="d.estado==='RECHAZADA'">Revisa la causa con el responsable de facturación.</p>
            <div class="acciones">
              <button *ngIf="d.modo==='produccion' && (d.estado==='REVISAR' || d.estado==='ENVIANDO')"
                type="button" class="admin-primary" [disabled]="ocupado" (click)="consultar()">Consultar CDR</button>
              <button class="admin-secondary" type="button" [disabled]="ocupado" (click)="descargar('xml', d)">XML firmado</button>
              <button *ngIf="d.cdr" class="admin-secondary" type="button" [disabled]="ocupado" (click)="descargar('cdr', d)">CDR (ZIP)</button>
            </div>
          </section>
        </ng-container>
      </div>
    </dialog>
  `,
  styles: [`
    :host { display:inline-block; }
    *, *::after, *::before { box-sizing:border-box; }
    button, select, input { font:inherit; border-radius:2px; }
    button { padding:10px 14px; color:#f9fafb; background:#32343a; border:1px solid #585b64; font-weight:600; cursor:pointer; }
    :host > button { background:#171c24; font-size:13px; border-color:#171c24; }
    .admin-primary { color:#15171a; background:#fff; border-color:#fff; }
    button:disabled { opacity:.52; cursor:default; }
    button:hover:not(:disabled) { border-color:#f4c765; }
    :focus-visible { outline:2px solid #eabf79; outline-offset:2px; }
    dialog { margin:auto; padding:0; width:min(440px,94vw); max-height:90dvh; color:#f4f4f5; background:#202124; border:1px solid #51545a; }
    dialog::backdrop { background:rgba(0,0,0,.66); }
    .fiscal { font-family:system-ui,sans-serif; padding:22px; white-space:normal; text-align:left; font-size:14px; line-height:1.5; }
    .resumen { color:#202124; background:#fafafa; padding:18px; gap:4px; }
    .resumen strong { font-size:17px; }
    .resumen small { color:#874400; font-size:13px; font-weight:700; }
    dl { display:grid; grid-template-columns:auto minmax(0,1fr); gap:10px 16px; margin:10px 0 0; }
    dd { margin:0; text-align:right; overflow-wrap:anywhere; }
    dl :nth-last-child(-n+2) { border-top:1px solid #d2d4d8; padding-top:10px; font-weight:700; }
    .fiscal, form, section, label { display:grid; gap:14px; }
    header,.acciones,.confirmar { display:flex; gap:12px; align-items:center; flex-wrap:wrap; }
    .confirmar { flex-wrap:nowrap; }
    header { justify-content:space-between; }
    .fiscal h2,.fiscal p,.fiscal label,.fiscal strong { color:inherit; margin:0; overflow-wrap:anywhere; }
    .fiscal h2 { font-size:19px; }
    .fiscal .aviso,.fiscal [role=alert] { color:#ffda96; }
    .fiscal select,.fiscal input { background:#141516; color:white; border:1px solid #62656a; padding:10px; min-width:0; }
    .fiscal input[type=checkbox] { flex:none; width:18px; height:18px; margin:0; accent-color:#f4c765; }
  `]
})
export class SunatEmisionComponent {
  @Input({required: true}) origen!: 'venta' | 'pago';
  @Input({required: true}) id!: number;
  @Input({required: true}) total!: number;
  @Input({required: true}) cliente!: string;
  @Input({required: true}) concepto!: string;
  @Input() dni?: string;
  @Output() aceptado = new EventEmitter<void>();
  datos?: EstadoSunat;
  ocupado = false;
  confirmado = false;
  tipo = '';
  ruc = '';
  razon = '';
  error = '';

  constructor(private http: HttpClient) {}

  private get ruta(): string { return '/api/sunat/'+this.origen+'/'+this.id; }

  abrir(panel: HTMLDialogElement): void {
    this.datos = undefined;
    this.tipo = '';
    this.confirmado = false;
    this.ruc = this.razon = '';
    panel.showModal();
    this.solicitar(this.http.get<EstadoSunat>(this.ruta));
  }

  emitir(d: EstadoSunat): void {
    if (this.ocupado || !this.confirmado || d.estado !== 'DISPONIBLE' || !this.tipo) return;
    const fiscal = this.tipo === '01' && d.modo === 'produccion';
    this.solicitar(this.http.post<EstadoSunat>(this.ruta, {
      modo: d.modo, tipo: this.tipo, total: this.total, confirmado: true,
      ...(fiscal ? { ruc: this.ruc.trim(), razon_social: this.razon.trim() } : {})
    }));
  }

  consultar(): void {
    this.solicitar(this.http.post<EstadoSunat>(this.ruta+'/consulta', {}));
  }

  private solicitar(peticion: Observable<EstadoSunat>): void {
    this.ocupado = true;
    this.error = '';
    peticion.pipe(finalize(() => this.ocupado = false)).subscribe({
      next: d => {
        this.datos = d;
        this.tipo = d.boleta ? '03' : d.factura ? '01' : '';
        if (d.modo === 'produccion' && d.estado === 'ACEPTADA') this.aceptado.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.confirmado = false;
        if (!e.status || e.status >= 500 && e.status !== 503) this.datos = undefined;
        this.error = e.status === 404 && !this.datos
          ? 'El servidor todavía no permite consultar la emisión de este cobro. Puedes revisar los datos en la vista previa.'
          : e.error?.message || e.error?.mensaje || 'No se pudo confirmar el estado. Vuelve a abrir SUNAT para consultarlo.';
      }
    });
  }

  descargar(tipo: 'xml'|'cdr', d: EstadoSunat): void {
    this.ocupado = true;
    this.http.get(this.ruta+'/'+tipo, {responseType:'blob'}).pipe(finalize(() => this.ocupado = false)).subscribe({
      next: archivo => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(archivo);
        a.download = (d.modo === 'beta' ? 'PRUEBA-' : '') + (tipo === 'xml' ? '' : 'R-') + d.archivo + (tipo === 'xml' ? '.xml' : '.zip');
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      },
      error: () => this.error = 'No se pudo descargar el archivo.'
    });
  }
}

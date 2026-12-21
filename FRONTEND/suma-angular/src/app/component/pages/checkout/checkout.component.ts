import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../auth.service';
import { GymApiService } from '../../../core/services/gym-api.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrl: './checkout.component.css',
  template: `
    <div class="checkout-page">
      <header class="checkout-header">
        <a routerLink="/" class="checkout-brand">MALLQUI GYM</a>
        <span>PASO 2 · REVISIÓN DEL PLAN</span>
      </header>

      <main class="checkout-grid" *ngIf="!cargando; else cargandoTpl">
        <section class="checkout-action">
          <div class="checkout-status-icon" aria-hidden="true">▤</div>

          <ng-container *ngIf="plan; else sinPlanTpl">
            <h1>{{ autenticadoCliente ? 'Revisa tu plan antes de pagar' : 'Tu plan está listo para revisar' }}</h1>
            <p>
              {{ autenticadoCliente
                ? 'Paga con Mercado Pago. Allí seleccionarás el medio de pago que prefieras; tu membresía se activará tras la confirmación real.'
                : 'Inicia sesión para acceder al pago seguro de esta membresía en Mercado Pago.' }}
            </p>

            <p *ngIf="errorPago" role="alert" style="color:#ff8197;font-weight:600">{{errorPago}}</p>
            <button type="button" class="checkout-primary" [disabled]="procesandoPago" (click)="continuar()">
              {{ procesandoPago ? 'Abriendo Mercado Pago...' : (autenticadoCliente ? 'Pagar en Mercado Pago' : 'Iniciar sesión') }}
            </button>

            <a routerLink="/" fragment="planes" class="checkout-secondary">← Cambiar plan</a>
          </ng-container>

          <ng-template #sinPlanTpl>
            <h1>No se encontró el plan</h1>
            <p>Vuelve a la pantalla principal y selecciona una membresía disponible.</p>
            <a routerLink="/" fragment="planes" class="checkout-primary link">Ver planes</a>
          </ng-template>
        </section>

        <aside class="checkout-summary">
          <h2>Resumen de la membresía <small *ngIf="plan">(1 plan)</small></h2>

          <div class="checkout-item" *ngIf="plan">
            <div class="checkout-gift">▣</div>
            <div class="checkout-item-copy">
              <strong>{{plan.nombre}}</strong>
              <span>Duración: {{plan.duracion_meses}} mes{{plan.duracion_meses === 1 ? '' : 'es'}}</span>
            </div>
            <b>S/ {{plan.precio | number:'1.2-2'}}</b>
          </div>

          <div class="checkout-promo" *ngIf="plan">
            <span>◇</span>
            <div>
              <b>Plan seleccionado</b>
              <small>El precio se tomará del sistema de Mallqui Gym.</small>
            </div>
          </div>

          <div class="checkout-totals" *ngIf="plan">
            <p><span>Subtotal</span><b>S/ {{plan.precio | number:'1.2-2'}}</b></p>
            <p class="total"><span>Total</span><b>S/ {{plan.precio | number:'1.2-2'}}</b></p>
          </div>

          <div class="checkout-secure">El cobro se realiza en la página segura de Mercado Pago. No se activa el plan ni se emite una boleta hasta confirmar el pago real.</div>
        </aside>
      </main>

      <ng-template #cargandoTpl>
        <div class="checkout-loading">Cargando plan...</div>
      </ng-template>
    </div>
  `
})
export class CheckoutComponent implements OnInit {
  cargando = true;
  plan: any = null;
  planParametro = '';
  procesandoPago=false;
  errorPago='';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: GymApiService,
    public auth: AuthService
  ) {}

  get autenticadoCliente(): boolean {
    return this.auth.estaAutenticado() && this.auth.rol === 'Cliente';
  }

  ngOnInit(): void {
    this.planParametro = String(this.route.snapshot.queryParamMap.get('plan') || '').trim();

    this.api.informacionGym().subscribe({
      next: (r: any) => {
        const planes = Array.isArray(r?.membresias) ? r.membresias : [];
        const parametroNumero = Number(this.planParametro);

        this.plan = planes.find((p: any) =>
          (parametroNumero > 0 && Number(p?.id_membresia) === parametroNumero) ||
          String(p?.nombre || '').toLowerCase() === this.planParametro.toLowerCase()
        ) || null;

        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
      }
    });
  }

  continuar(): void {
    if (!this.plan) return;

    const plan = String(this.plan.id_membresia || this.plan.nombre);

    if (!this.autenticadoCliente) {
      void this.router.navigate(['/login'], {
        queryParams: { plan, destino: 'pagos' }
      });
      return;
    }

    if(this.procesandoPago)return;
    this.procesandoPago=true;
    this.errorPago='';
    this.api.checkoutMembresiaMercadoPago({
      id_membresia:Number(this.plan.id_membresia)
    }).subscribe({
      next:(respuesta:any)=>{
        const url=String(respuesta?.url_pago||'');
        let destino:URL|null=null;
        try{destino=new URL(url);}catch{}
        const host=destino?.hostname.toLowerCase()||'';
        if(destino?.protocol==='https:' &&
          (host==='mercadopago.com.pe'||host==='mercadopago.com'||
           host.endsWith('.mercadopago.com.pe')||host.endsWith('.mercadopago.com'))){
          window.location.assign(destino.href);
          return;
        }
        this.procesandoPago=false;
        this.errorPago='Mercado Pago no devolvió un enlace de cobro válido. No se realizó ningún pago.';
      },
      error:(e:any)=>{
        this.procesandoPago=false;
        this.errorPago=String(e?.error?.mensaje||e?.error?.message||
          'El pago en línea no está disponible. No se realizó ningún cobro.');
      }
    });
  }
}

import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { GymApiService } from '../../../core/services/gym-api.service';

/** Pedidos de recepción y ventas efectivas del socio autenticado. */
@Component({
  selector: 'app-pedidos-cliente',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pedidos-cliente.component.html',
  styleUrl: './pedidos-cliente.component.css'
})
export class PedidosClienteComponent implements OnInit {
  @Output() verProductos = new EventEmitter<void>();
  @Output() verAyuda = new EventEmitter<void>();

  vista: 'solicitudes' | 'compras' = 'solicitudes';
  solicitudes: any[] = [];
  compras: any[] = [];
  avisoCompras = '';
  cargando = true;
  error = '';

  constructor(private api: GymApiService) {}

  ngOnInit(): void {
    this.actualizar();
  }

  actualizar(): void {
    if (this.cargando && (this.solicitudes.length || this.compras.length)) return;
    this.cargando = true;
    this.error = '';
    this.api.pedidosCliente().subscribe({
      next: (datos) => {
        this.solicitudes = Array.isArray(datos?.solicitudes) ? datos.solicitudes : [];
        this.compras = Array.isArray(datos?.compras) ? datos.compras : [];
        this.avisoCompras = String(datos?.aviso_compras || '');
        if (this.vista === 'solicitudes' && !this.solicitudes.length && this.compras.length) {
          this.vista = 'compras';
        }
        this.cargando = false;
      },
      error: (respuesta) => {
        this.error = respuesta?.status === 403 || respuesta?.status === 401
          ? 'Tu sesión no permite consultar estos pedidos. Vuelve a iniciar sesión.'
          : 'No se pudieron consultar tus pedidos. Revisa tu conexión y vuelve a intentarlo.';
        this.cargando = false;
      }
    });
  }

  estadoVisible(valor: unknown): string {
    return String(valor ?? 'Pendiente').trim() || 'Pendiente';
  }

  esPendiente(valor: unknown): boolean {
    const estado = String(valor ?? '').toLowerCase();
    return estado === 'pendiente' || estado === 'abierto' || estado === 'nuevo';
  }

  get pendientes(): number {
    return this.solicitudes.filter(x => this.esPendiente(x?.estado)).length;
  }
}

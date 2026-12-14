import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { GymApiService } from '../../../core/services/gym-api.service';
import { crearQrFiscal, QrFiscal } from '../../../shared/boleta-qr';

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
  avisoComprobante = '';
  comprobanteSeleccionado: any = null;
  qrFiscal: QrFiscal | null = null;
  consultandoComprobanteId = 0;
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

  verComprobante(compra: any): void {
    const id = Number(compra?.id_venta || 0);
    if (!Number.isInteger(id) || id <= 0 || this.consultandoComprobanteId) return;
    this.comprobanteSeleccionado = null;
    this.qrFiscal = null;
    this.avisoComprobante = '';
    this.consultandoComprobanteId = id;
    this.api.comprobanteCompraCliente(id).subscribe({
      next: (respuesta: any) => {
        this.consultandoComprobanteId = 0;
        if (respuesta?.disponible === true) {
          this.comprobanteSeleccionado = respuesta;
          this.qrFiscal = crearQrFiscal(String(respuesta.qr_texto || ''));
        } else {
          this.avisoComprobante = respuesta?.mensaje || 'El comprobante aún no está disponible para esta compra.';
        }
      },
      error: () => {
        this.consultandoComprobanteId = 0;
        this.avisoComprobante = 'No fue posible consultar el comprobante de esta compra. Vuelve a intentarlo.';
      }
    });
  }

  cerrarComprobante(): void {
    this.comprobanteSeleccionado = null;
    this.qrFiscal = null;
  }

  imprimirComprobante(): void {
    if (!this.comprobanteSeleccionado?.disponible || !this.qrFiscal) return;
    const elemento = document.getElementById('mg-orders-cpe-document');
    if (!elemento) return;
    const ventana = window.open('', '_blank');
    if (!ventana) {
      this.avisoComprobante = 'El navegador bloqueó la ventana de impresión.';
      return;
    }
    ventana.document.open();
    ventana.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Comprobante electrónico · Mallqui Gym</title><style>'+
      '@page{size:A4;margin:14mm}body{font:14px Arial,sans-serif;color:#111;background:#fff}'+
      '.mg-orders-cpe-paper{max-width:720px;margin:0 auto;padding:20px}'+
      '.mg-orders-cpe-head{border-bottom:2px solid #333;padding-bottom:12px}'+
      '.mg-orders-cpe-meta{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:18px 0}'+
      '.mg-orders-cpe-items{width:100%;border-collapse:collapse}'+
      '.mg-orders-cpe-items th,.mg-orders-cpe-items td{border-bottom:1px solid #bbb;text-align:left;padding:7px}'+
      '.mg-orders-cpe-total{text-align:right;font-size:19px;margin:16px 0}'+
      '.mg-orders-cpe-qr-data{overflow-wrap:anywhere;font-size:9px}'+
      '</style></head><body>'+elemento.outerHTML+'</body></html>');
    ventana.document.close();
    ventana.focus();
    ventana.print();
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

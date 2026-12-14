import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { GymApiService } from '../../../core/services/gym-api.service';
import { qrCpeOriginalDesdeEmisor } from '../../../core/utils/cpe-qr';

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
  boletaProducto: any | null = null;
  qrBoletaProducto: string | null = null;
  boletaCargandoId: number | null = null;
  boletaMensaje = '';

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


  /** Una solicitud no es venta. Consultar la boleta solo por venta realmente
   * registrada en MySQL y exclusivamente si hay CPE emitido externamente. */
  consultarBoletaProducto(compra:any):void {
    const idVenta=Number(compra?.id_venta);
    if(!Number.isInteger(idVenta) || idVenta<=0)return;
    this.boletaCargandoId=idVenta;
    this.boletaMensaje='';
    this.api.boletaVentaProductoCliente(idVenta).subscribe({
      next:(data)=>{
        this.boletaCargandoId=null;
        if(data?.disponible===true && data?.numero && data?.items){
          this.boletaProducto=data;
          this.qrBoletaProducto=qrCpeOriginalDesdeEmisor(data.qr_texto);
        }else{
          this.boletaProducto=null;
          this.qrBoletaProducto=null;
          this.boletaMensaje=String(data?.mensaje || 'La boleta electrónica de esta compra aún no está emitida.');
        }
      },
      error:(e)=>{
        this.boletaCargandoId=null;
        this.qrBoletaProducto=null;
        this.boletaMensaje=String(e?.error?.mensaje ||
          'No se pudo consultar la boleta electrónica. Actualiza tus compras o solicita ayuda en recepción.');
      }
    });
  }

  cerrarBoletaProducto():void {
    this.boletaProducto=null;
    this.qrBoletaProducto=null;
  }

  imprimirBoletaProducto():void {
    if(!this.boletaProducto)return;
    const recibo=document.getElementById('mg-boleta-producto-real');
    if(!recibo)return;
    const popup=window.open('','_blank','width=750,height=850');
    if(!popup){this.boletaMensaje='Permite las ventanas emergentes para imprimir esta boleta.';return;}
    // El HTML proviene de bindings escapados por Angular, no de una cadena
    // construida concatenando campos de usuario.
    popup.opener = null;
    popup.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8">'
      +'<title>Boleta de venta electrónica · Mallqui Gym</title>'
      +'<style>html,body{margin:0;padding:0;background:white;color:#151e26;font:13px Arial,sans-serif}'
      +'.mg-cpe-product-paper{max-width:680px;margin:20px auto;padding:32px;border:1px solid #cad1d6}'
      +'h2{font-size:20px;text-align:center;margin:6px 0}h3{font-size:15px;text-align:center}'
      +'p{line-height:1.5}table{width:100%;border-collapse:collapse;margin:22px 0}'
      +'th,td{border-bottom:1px solid #cbd4da;padding:11px 5px;text-align:left}'
      +'td:last-child,th:last-child{text-align:right}.mg-cpe-product-summary{font-weight:bold;font-size:19px;text-align:right}'
      +'.mg-cpe-product-legal{font-size:11px;color:#48545f}a{color:#20465f}'
      +'@media print{.mg-cpe-product-paper{border:0;margin:0;max-width:none;padding:12px}}'
      +'</style></head><body>'
      +recibo.outerHTML+'</body></html>');
    popup.document.close();
    popup.focus();
    popup.print();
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

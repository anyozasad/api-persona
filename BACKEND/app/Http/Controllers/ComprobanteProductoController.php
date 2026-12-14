<?php

namespace App\Http\Controllers;

use App\Models\ConfiguracionSistema;
use App\Models\Venta;
use App\Models\Cliente;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

class ComprobanteProductoController extends Controller
{
    /**
     * Solo recibe datos de una boleta ALREADY EMITIDA por SUNAT/SEE-SOL/PSE/OSE.
     * No genera series B001 ni registra falsos pagos al recibir un pedido.
     * El administrador debe tener la CDR/referencia entregada por el emisor.
     */
    public function registrar(Request $request, string $idVenta)
    {
        abort_unless(Schema::hasTable('comprobantes_electronicos_ventas'), 503,
            'Falta migrar la tabla de boletas de ventas de productos.');
        $venta = Venta::query()->findOrFail($idVenta);
        abort_if(mb_strtolower((string) ($venta->estado ?? '')) === 'anulado', 409,
            'No se puede asociar un comprobante a una venta anulada.');
        abort_unless((int) ($venta->id_cliente ?? 0) > 0, 422,
            'Para que el socio reciba el comprobante, la venta debe tener cliente identificado.');
        $datos = $request->validate([
            'tipo_documento' => ['required','in:01,03'],
            'serie' => ['required','regex:/^[BF][A-Z0-9]{3}$/'],
            'correlativo' => 'required|integer|min:1|max:99999999',
            'fecha_emision' => 'required|date',
            'ruc_emisor' => ['required','regex:/^\d{11}$/'],
            'razon_social_emisor' => 'required|string|max:200',
            'direccion_emisor' => 'nullable|string|max:255',
            'tipo_documento_cliente' => 'nullable|string|max:2',
            'numero_documento_cliente' => 'nullable|string|max:20',
            'nombre_cliente' => 'nullable|string|max:200',
            'total' => 'required|numeric|min:0.01',
            'operaciones_gravadas' => 'nullable|numeric|min:0',
            'igv' => 'nullable|numeric|min:0',
            'operaciones_inafectas' => 'nullable|numeric|min:0',
            'operaciones_exoneradas' => 'nullable|numeric|min:0',
            'moneda' => ['required','in:PEN'],
            'estado_sunat' => ['required','in:ACEPTADA,INFORMADA'],
            'cdr_codigo' => 'required|string|max:20',
            'cdr_descripcion' => 'nullable|string|max:2000',
            'valor_resumen' => 'required|string|max:180',
            'qr_texto' => 'required|string|max:2500',
            'proveedor_emision' => 'required|string|max:120',
            'referencia_proveedor' => 'required|string|max:180',
        ]);
        // Comprobar correspondencia de tipo/serie y RUC del comprador para facturas.
        $esFactura = $datos['tipo_documento'] === '01';
        if (($esFactura && $datos['serie'][0] !== 'F') || (!$esFactura && $datos['serie'][0] !== 'B')) {
            throw ValidationException::withMessages(['serie' => ['La serie no corresponde al tipo de comprobante electrónico.']]);
        }
        if ($esFactura && (
            ($datos['tipo_documento_cliente'] ?? '') !== '6'
            || !preg_match('/^\\d{11}$/', (string) ($datos['numero_documento_cliente'] ?? ''))
            || empty(trim((string) ($datos['nombre_cliente'] ?? '')))
        )) {
            throw ValidationException::withMessages(['numero_documento_cliente' => ['Para una factura electrónica se requiere el RUC y la razón social del comprador.']]);
        }
        $rucReal = trim((string) ConfiguracionSistema::query()->value('ruc'));
        if (!preg_match('/^\d{11}$/', $rucReal) || $rucReal !== $datos['ruc_emisor']) {
            throw ValidationException::withMessages([
                'ruc_emisor' => ['El RUC debe coincidir con el configurado para Mallqui Gym.'],
            ]);
        }
        if (abs(round((float) $datos['total'], 2) - round((float) $venta->total, 2)) > .009) {
            throw ValidationException::withMessages([
                'total' => ['El total del CPE no coincide con la venta cobrada.'],
            ]);
        }
        if (DB::table('comprobantes_electronicos_ventas')->where('id_venta', $venta->id_venta)->exists()) {
            return response()->json(['mensaje' => 'Esta venta ya tiene un comprobante electrónico vinculado. No se permiten sustituciones.'], 409);
        }
        DB::table('comprobantes_electronicos_ventas')->insert(array_merge($datos, [
            'id_venta' => $venta->id_venta,
            // Solo un servicio que consulte directamente SUNAT podrá activar esta fecha.
            'verificado_sunat_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]));
        return response()->json([
            'mensaje' => 'Comprobante previamente emitido vinculado a la venta. Verifica su autenticidad en SUNAT.',
            'id_venta' => $venta->id_venta,
        ], 201);
    }

    /**
     * Comprobante SOLO de una venta propia autenticada. No expone comprobantes
     * ajenos ni entrega CPE si aún no existe registro de emisión externa.
     */
    public function verMia(Request $request, string $idVenta)
    {
        $usuario = $request->user();
        $cliente = $usuario?->id_cliente
            ? Cliente::find($usuario->id_cliente) : null;
        if (!$cliente && $usuario?->dni) {
            $cliente = Cliente::where('dni', trim((string) $usuario->dni))->first();
        }
        abort_unless($cliente && mb_strtolower((string) $cliente->estado) === 'activo', 403,
            'No existe un cliente activo asociado a esta cuenta.');
        $venta = Venta::with('detalles.producto')
            ->where('id_venta', $idVenta)->firstOrFail();
        $socioId = Schema::hasTable('socios') && Schema::hasColumn('ventas', 'socio_id')
            && $cliente->dni
            ? DB::table('socios')->where('dni', trim((string) $cliente->dni))->value('id')
            : null;
        $ventaDeCliente = Schema::hasColumn('ventas', 'id_cliente')
            && (int) $venta->getAttribute('id_cliente') === (int) $cliente->id_cliente;
        $ventaDeSocio = $socioId && (int) $venta->getAttribute('socio_id') === (int) $socioId;
        // Nunca mostrar comprobantes de otros clientes aunque conozcan su ID.
        abort_unless($ventaDeCliente || $ventaDeSocio, 404, 'Compra no encontrada.');
        if (mb_strtolower((string) ($venta->estado ?? '')) === 'anulado') {
            return response()->json(['disponible' => false, 'mensaje' => 'Esta venta está anulada.'], 409);
        }
        $cpe = Schema::hasTable('comprobantes_electronicos_ventas')
            ? DB::table('comprobantes_electronicos_ventas')->where('id_venta', $venta->id_venta)->first()
            : null;

        if (!$cpe || !in_array((string) $cpe->estado_sunat, ['ACEPTADA','INFORMADA'], true)) {
            return response()->json([
                'disponible' => false,
                'mensaje' => 'La venta está registrada, pero aún no se ha vinculado una factura o boleta electrónica emitida. Consulta en recepción.',
            ]);
        }

        $detalles = $venta->detalles->map(fn ($d) => [
            'nombre' => (string) ($d->producto?->nombre_producto ?: 'Producto'),
            'cantidad' => (int) $d->cantidad,
            'precio_unitario' => (float) $d->precio_unitario,
            'subtotal' => (float) $d->subtotal,
        ])->values();
        // Detalles del módulo administrativo antiguo (detalle_ventas).
        if ($detalles->isEmpty() && Schema::hasTable('detalle_ventas')) {
            $idLegacy = (int) ($venta->getAttribute('id') ?: $venta->id_venta);
            $detalles = DB::table('detalle_ventas as d')
                ->leftJoin('productos as p', 'p.id', '=', 'd.producto_id')
                ->where('d.venta_id', $idLegacy)
                ->select('d.cantidad', 'd.precio_unitario', 'd.subtotal', 'p.nombre')
                ->get()->map(fn ($d) => [
                    'nombre' => (string) ($d->nombre ?: 'Producto'),
                    'cantidad' => (int) $d->cantidad,
                    'precio_unitario' => (float) $d->precio_unitario,
                    'subtotal' => (float) $d->subtotal,
                ])->values();
        }

        return response()->json([
            'disponible' => true,
            'tipo_comprobante' => $cpe->tipo_documento === '01' ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA',
            'tipo_documento' => $cpe->tipo_documento,
            'numero' => $cpe->serie.'-'.str_pad((string) $cpe->correlativo, 8, '0', STR_PAD_LEFT),
            'ruc' => $cpe->ruc_emisor,
            'razon_social' => $cpe->razon_social_emisor,
            'direccion' => $cpe->direccion_emisor,
            'fecha_emision' => $cpe->fecha_emision,
            'cliente' => $cpe->nombre_cliente ?: trim($cliente->nombres.' '.$cliente->apellidos),
            'tipo_documento_cliente' => $cpe->tipo_documento_cliente,
            'numero_documento_cliente' => $cpe->numero_documento_cliente ?: $cliente->dni,
            'items' => $detalles,
            'subtotal' => $cpe->operaciones_gravadas,
            'igv' => $cpe->igv,
            'inafectas' => $cpe->operaciones_inafectas,
            'exoneradas' => $cpe->operaciones_exoneradas,
            'total' => (float) $cpe->total,
            'moneda' => 'PEN',
            'estado_emisor' => $cpe->estado_sunat,
            'cdr_codigo' => $cpe->cdr_codigo,
            'valor_resumen' => $cpe->valor_resumen,
            'qr_texto' => $cpe->qr_texto,
            'verificado_directamente_sunat' => $cpe->verificado_sunat_at !== null,
            'nota' => 'Representación del comprobante previamente emitido. Consulta su autenticidad y estado en SUNAT.',
        ]);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\SolicitudSoporte;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

class MercadoPagoProductoController extends Controller
{
    /**
     * Verifica la disponibilidad del checkout antes de crear un pedido. Nunca
     * devuelve credenciales ni crea ventas, pagos o cobros ficticios.
     */
    public function disponibilidad()
    {
        $frontend = rtrim((string) config('services.mercadopago.frontend_url'), '/');
        $notificacion = trim((string) config('services.mercadopago.notification_url'));
        $configurado = trim((string) config('services.mercadopago.access_token')) !== ''
            && trim((string) config('services.mercadopago.webhook_secret')) !== ''
            && filter_var($frontend, FILTER_VALIDATE_URL)
            && str_starts_with($frontend, 'https://')
            && filter_var($notificacion, FILTER_VALIDATE_URL)
            && str_starts_with($notificacion, 'https://')
            && Schema::hasTable('pagos_mercadopago_productos');

        return response()->json([
            'habilitado' => (bool) $configurado,
            'mensaje' => $configurado
                ? 'Puedes continuar al pago seguro de Mercado Pago.'
                : 'El gimnasio todavía no ha habilitado los cobros reales en Mercado Pago. No se registró ningún pedido ni se realizó ningún cobro.',
        ]);
    }

    /**
     * Crea Checkout Pro SOLO para un pedido propio ya registrado.
     * El registro de pedido no implica cobro; sólo la API de Mercado Pago puede confirmar.
     */
    public function iniciar(Request $request, string $idPedido)
    {
        $token = trim((string) config('services.mercadopago.access_token'));
        if ($token === '' || !Schema::hasTable('pagos_mercadopago_productos')) {
            return response()->json(['mensaje' => 'El pago en línea todavía no está habilitado para el gimnasio. No se realizó ningún cobro.'], 503);
        }
        $usuario = $request->user();
        $cliente = $usuario?->id_cliente ? Cliente::find($usuario->id_cliente) : null;
        if (!$cliente && $usuario?->dni) $cliente = Cliente::where('dni', trim((string) $usuario->dni))->first();
        abort_unless($cliente && $cliente->estado === 'Activo', 403);

        $pedido = SolicitudSoporte::query()->where('id_soporte', $idPedido)
            ->where('id_cliente', $cliente->id_cliente)->firstOrFail();
        abort_unless(str_starts_with((string) $pedido->asunto, 'Pedido de producto #')
            && str_contains((string) $pedido->mensaje, 'Metodo de pago elegido: MercadoPago'), 409,
            'Este pedido no corresponde al pago por Mercado Pago.');
        abort_unless((string) $pedido->estado === 'Pendiente', 409, 'El pedido ya no está pendiente.');

        // Recalcular precio/stock desde catálogo auténtico (no aceptar precios del navegador).
        $catalogo = collect(app(PortalClienteController::class)->productos($request)->getData(true))
            ->keyBy(fn ($p) => (int) ($p['id_producto'] ?? 0));
        $items = $this->itemsPedido($pedido);
        $lineas = [];
        $total = 0.0;
        foreach ($items as $item) {
            $producto = $catalogo->get($item['id_producto']);
            if (!$producto || (float) ($producto['precio_venta'] ?? 0) <= 0
                || (int) ($producto['stock'] ?? 0) < $item['cantidad']) {
                throw ValidationException::withMessages(['items' => ['Producto sin precio válido o stock insuficiente; no se ha realizado el cobro.']]);
            }
            if (abs(round((float) $producto['precio_venta'], 2) - $item['precio']) > 0.009) {
                throw ValidationException::withMessages(['items' => ['El precio del producto cambió. Revisa el catálogo y realiza otro pedido.']]);
            }
            $total = round($total + $item['cantidad'] * $item['precio'], 2);
            $lineas[] = [
                'title' => mb_substr((string) $producto['nombre_producto'], 0, 180),
                'quantity' => $item['cantidad'],
                'currency_id' => 'PEN',
                'unit_price' => round($item['precio'], 2),
            ];
        }
        preg_match('/Total referencial: S\/ ([0-9.]+)/', (string) $pedido->mensaje, $suma);
        if (!$suma || abs(round((float) $suma[1], 2) - $total) > 0.009 || $total <= 0) {
            throw ValidationException::withMessages(['items' => ['El importe guardado del pedido no coincide; no se ha realizado el cobro.']]);
        }
        $reference = 'MG-PED-'.$pedido->id_soporte;
        $existente = DB::table('pagos_mercadopago_productos')->where('id_soporte', $pedido->id_soporte)->first();
        if ($existente && $existente->estado === 'PAGADO') {
            return response()->json(['mensaje' => 'Este pedido ya figura pagado.'], 409);
        }
        if ($existente && $existente->init_point && $existente->estado === 'PENDIENTE') {
            return response()->json(['url_pago' => $existente->init_point, 'id_pedido' => $pedido->id_soporte]);
        }
        $frontend = rtrim((string) config('services.mercadopago.frontend_url'), '/');
        $notification = trim((string) config('services.mercadopago.notification_url'));
        if (!filter_var($frontend, FILTER_VALIDATE_URL) || !str_starts_with($frontend, 'https://')
            || !filter_var($notification, FILTER_VALIDATE_URL) || !str_starts_with($notification, 'https://')
            || trim((string) config('services.mercadopago.webhook_secret')) === '') {
            return response()->json(['mensaje' => 'Falta configurar el checkout seguro del comercio. No se realizó ningún cobro.'], 503);
        }
        $uriPagos = $frontend.'/usuario?modulo=pagos';
        $payload = [
            'items' => $lineas,
            'external_reference' => $reference,
            'back_urls' => [
                'success' => $uriPagos.'&pago_online=verificar',
                'pending' => $uriPagos.'&pago_online=pendiente',
                'failure' => $uriPagos.'&pago_online=fallido',
            ],
            'auto_return' => 'approved',
            'notification_url' => $notification,
            'statement_descriptor' => 'MALLQUI GYM',
        ];
        $respuesta = Http::withToken($token)->acceptJson()->timeout(20)
            ->post('https://api.mercadopago.com/checkout/preferences', $payload);
        if (!$respuesta->successful()) {
            Log::warning('No se pudo crear preferencia Mercado Pago', ['http' => $respuesta->status()]);
            return response()->json(['mensaje' => 'El proveedor no pudo iniciar el pago; no se ha realizado ningún cobro.'], 502);
        }
        $url = (string) $respuesta->json('init_point', '');
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));
        if (!str_starts_with($url, 'https://') ||
            !($host === 'mercadopago.com.pe' || $host === 'mercadopago.com' ||
                str_ends_with($host, '.mercadopago.com.pe') || str_ends_with($host, '.mercadopago.com'))) {
            return response()->json(['mensaje' => 'El proveedor no devolvió una dirección de pago válida.'], 502);
        }
        DB::table('pagos_mercadopago_productos')->updateOrInsert(
            ['id_soporte' => $pedido->id_soporte],
            [
                'id_cliente' => $cliente->id_cliente,
                'external_reference' => $reference,
                'preferencia_id' => (string) $respuesta->json('id', ''),
                'init_point' => $url,
                'importe' => $total,
                'moneda' => 'PEN',
                'estado' => 'PENDIENTE',
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );
        return response()->json(['url_pago' => $url, 'id_pedido' => $pedido->id_soporte]);
    }

    private function itemsPedido(SolicitudSoporte $pedido): array
    {
        $texto = (string) $pedido->mensaje;
        $items = [];
        preg_match_all('/^#(\d+) (.+?) · (\d+) x S\/ ([0-9.]+) = S\/ ([0-9.]+)$/mu', $texto, $rows, PREG_SET_ORDER);
        foreach ($rows as $row) {
            $id = (int) $row[1]; $cantidad = (int) $row[3]; $precio = (float) $row[4]; $subtotal = (float) $row[5];
            if ($id <= 0 || $cantidad < 1 || $cantidad > 10 || $precio <= 0
                || abs(round($precio * $cantidad, 2) - $subtotal) > 0.009) {
                abort(422, 'El detalle del pedido no es válido.');
            }
            $items[] = ['id_producto' => $id, 'cantidad' => $cantidad, 'precio' => $precio];
        }
        if (!$items) {
            preg_match('/^Pedido de producto #(\d+)/', (string) $pedido->asunto, $id);
            preg_match('/Cantidad: (\d+)/', $texto, $q);
            preg_match('/Precio unitario: S\/ ([0-9.]+)/', $texto, $p);
            if (!$id || !$q || !$p || (int) $id[1] <= 0 || (int) $q[1] < 1 || (int) $q[1] > 10
                || (float) $p[1] <= 0) abort(422, 'El detalle del pedido no es válido.');
            $items[] = ['id_producto' => (int) $id[1], 'cantidad' => (int) $q[1], 'precio' => (float) $p[1]];
        }
        if (count($items) > 15 || count(array_unique(array_column($items, 'id_producto'))) !== count($items)) {
            abort(422, 'Se encontraron productos duplicados o demasiados artículos.');
        }
        return $items;
    }

    /** Notificación auténtica: firma HMAC + consulta server-to-server del pago. */
    public function webhook(Request $request)
    {
        $secret = trim((string) config('services.mercadopago.webhook_secret'));
        $token = trim((string) config('services.mercadopago.access_token'));
        $id = (string) ($request->query('data.id') ?: $request->input('data.id', ''));
        $sig = (string) $request->header('x-signature', '');
        $reqId = (string) $request->header('x-request-id', '');
        if ($secret === '' || $token === '' || !ctype_digit($id) || !preg_match('/(?:^|,)ts=(\d+)(?:,|$)/', $sig, $ts)
            || !preg_match('/(?:^|,)v1=([a-f0-9]{64})(?:,|$)/i', $sig, $hash) || $reqId === '') {
            return response()->json(['mensaje' => 'Notificación no autorizada'], 401);
        }
        $momento = (int) $ts[1];
        // En webhooks el campo ts puede llegar en segundos o milisegundos.
        $tsMilisegundos = $momento < 100000000000 ? $momento * 1000 : $momento;
        if (abs((int) floor(microtime(true) * 1000) - $tsMilisegundos) > 10 * 60 * 1000) {
            return response()->json(['mensaje' => 'Firma fuera de ventana'], 401);
        }
        $manifest = 'id:'.strtolower($id).';request-id:'.$reqId.';ts:'.$ts[1].';';
        if (!hash_equals(strtolower($hash[1]), hash_hmac('sha256', $manifest, $secret))) {
            return response()->json(['mensaje' => 'Firma inválida'], 401);
        }
        if ((string) $request->input('type', 'payment') !== 'payment') return response()->json(['recibido' => true]);
        $respuesta = Http::withToken($token)->acceptJson()->timeout(20)->get('https://api.mercadopago.com/v1/payments/'.$id);
        if (!$respuesta->successful() || (string) $respuesta->json('id') !== $id) {
            return response()->json(['mensaje' => 'No se pudo verificar el pago'], 502);
        }
        $pago = $respuesta->json();
        $ref = (string) ($pago['external_reference'] ?? '');
        if (preg_match('/^MG-MEM-(\d+)$/', $ref)) {
            return app(MercadoPagoMembresiaController::class)->confirmarVerificado($ref, $id, $pago);
        }
        if (preg_match('/^MG-GST-[0-9a-f-]{36}$/i', $ref)) {
            return app(MercadoPagoInvitadoController::class)->confirmarVerificado($ref, $id, $pago);
        }
        if (!preg_match('/^MG-PED-(\d+)$/', $ref, $matches)) return response()->json(['recibido' => true]);
        $registro = DB::table('pagos_mercadopago_productos')
            ->where('id_soporte', (int) $matches[1])->where('external_reference', $ref)->first();
        if (!$registro || (string) ($pago['currency_id'] ?? '') !== 'PEN'
            || abs(round((float) ($pago['transaction_amount'] ?? -1), 2) - (float) $registro->importe) > 0.009
            || ($pago['live_mode'] ?? false) !== true) {
            Log::warning('Pago MP no cumple controles de monto, moneda o modo real', ['pedido' => (int) $matches[1]]);
            return response()->json(['mensaje' => 'Pago no conciliado'], 409);
        }
        if (($pago['status'] ?? '') !== 'approved') return response()->json(['recibido' => true]);
        DB::transaction(function () use ($registro, $pago, $id) {
            $pedido = SolicitudSoporte::query()->where('id_soporte', $registro->id_soporte)
                ->where('id_cliente', $registro->id_cliente)->lockForUpdate()->first();
            if (!$pedido) return;
            $registroPago = DB::table('pagos_mercadopago_productos')
                ->where('id_soporte', $pedido->id_soporte)->lockForUpdate()->first();
            if (!$registroPago || $registroPago->estado === 'PAGADO') return;
            if ($pedido->estado !== 'Pendiente') return;
            DB::table('pagos_mercadopago_productos')->where('id', $registroPago->id)->update([
                'pago_id' => $id,
                'estado' => 'PAGADO',
                'confirmado_at' => now(),
                'updated_at' => now(),
            ]);
            $pedido->estado = 'Pagado';
            $pedido->respuesta = 'Pago confirmado por Mercado Pago (ID '.$id.'). Preparación y entrega pendientes de recepción; boleta SUNAT todavía por emitir.';
            $pedido->fecha_respuesta = now();
            $pedido->save();
        });
        return response()->json(['recibido' => true]);
    }
}

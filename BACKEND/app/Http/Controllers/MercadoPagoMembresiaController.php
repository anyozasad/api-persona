<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\ClienteMembresia;
use App\Models\Membresia;
use App\Models\PagoMembresia;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class MercadoPagoMembresiaController extends Controller
{
    /** El pago de un plan es un cobro único, NO una suscripción recurrente. */
    public function iniciar(Request $request)
    {
        $datos = $request->validate([
            'id_membresia' => 'required|integer|exists:membresias,id_membresia',
            'fecha_inicio' => 'nullable|date|after_or_equal:today',
        ]);
        $token = trim((string) config('services.mercadopago.access_token'));
        $secreto = trim((string) config('services.mercadopago.webhook_secret'));
        if ($token === '' || $secreto === '' || !Schema::hasTable('pagos_mercadopago_membresias')) {
            return response()->json([
                'mensaje' => 'Mercado Pago aún no está habilitado para cobros reales. No se registró ningún pago.',
            ], 503);
        }
        $usuario = $request->user();
        $cliente = $usuario?->id_cliente ? Cliente::find($usuario->id_cliente) : null;
        if (!$cliente && $usuario?->dni) $cliente = Cliente::where('dni', trim((string) $usuario->dni))->first();
        abort_unless($cliente && mb_strtolower((string) $cliente->estado) === 'activo', 403);

        $frontend = rtrim((string) config('services.mercadopago.frontend_url'), '/');
        $notificacion = trim((string) config('services.mercadopago.notification_url'));
        if (!filter_var($frontend, FILTER_VALIDATE_URL) || !str_starts_with($frontend, 'https://') ||
            !filter_var($notificacion, FILTER_VALIDATE_URL) || !str_starts_with($notificacion, 'https://')) {
            return response()->json(['mensaje' => 'El comercio debe configurar su dirección de cobro seguro.'], 503);
        }

        $resultado = DB::transaction(function () use ($datos, $cliente) {
            $plan = Membresia::where('id_membresia', $datos['id_membresia'])->lockForUpdate()->firstOrFail();
            abort_unless(mb_strtolower((string) $plan->estado) === 'activo' && (float) $plan->precio > 0,
                422, 'Plan no disponible para el pago.');
            $pendiente = PagoMembresia::with('clienteMembresia')
                ->where('metodo_pago', 'MercadoPago')->where('estado_pago', 'Pendiente')
                ->whereHas('clienteMembresia', fn ($q) => $q->where('id_cliente', $cliente->id_cliente)
                    ->where('id_membresia', $plan->id_membresia)->where('estado', 'PendientePago'))
                ->lockForUpdate()->first();
            if ($pendiente) {
                $registro = DB::table('pagos_mercadopago_membresias')
                    ->where('id_pago', $pendiente->id_pago)->first();
                if ($registro && $registro->url_pago) return [
                    'pago' => $pendiente, 'plan' => $plan, 'registro' => $registro,
                ];
                $pago = $pendiente;
            } else {
                $inicio = Carbon::parse($datos['fecha_inicio'] ?? now())->startOfDay();
                $vigente = ClienteMembresia::query()->where('id_cliente', $cliente->id_cliente)
                    ->where('estado', 'Activo')->whereDate('fecha_fin', '>=', today())
                    ->orderByDesc('fecha_fin')->lockForUpdate()->first();
                if ($vigente) {
                    $siguiente = Carbon::parse($vigente->fecha_fin)->addDay()->startOfDay();
                    if ($inicio->lt($siguiente)) $inicio = $siguiente;
                }
                $relacion = ClienteMembresia::create([
                    'id_cliente' => $cliente->id_cliente,
                    'id_membresia' => $plan->id_membresia,
                    'fecha_inicio' => $inicio->toDateString(),
                    'fecha_fin' => $inicio->copy()->addMonthsNoOverflow((int) $plan->duracion_meses)
                        ->subDay()->toDateString(),
                    'estado' => 'PendientePago',
                ]);
                $pago = PagoMembresia::create([
                    'id_cliente_membresia' => $relacion->id_cliente_membresia,
                    'fecha_pago' => now(),
                    'monto' => $plan->precio,
                    'metodo_pago' => 'MercadoPago',
                    'numero_operacion' => null,
                    'observacion' => 'Esperando confirmación del pago en línea.',
                    'estado_pago' => 'Pendiente',
                ]);
            }
            return ['pago' => $pago, 'plan' => $plan, 'registro' => null];
        });

        $pago = $resultado['pago'];
        $plan = $resultado['plan'];
        if ($resultado['registro']) {
            return response()->json([
                'url_pago' => $resultado['registro']->url_pago, 'id_pago' => $pago->id_pago,
            ]);
        }
        $referencia = 'MG-MEM-'.$pago->id_pago;
        $urlRetorno = $frontend.'/usuario?modulo=pagos';
        $respuesta = Http::withToken($token)->acceptJson()->timeout(20)
            ->post('https://api.mercadopago.com/checkout/preferences', [
                'items' => [[
                    'title' => mb_substr('Mallqui Gym - '.$plan->nombre, 0, 180),
                    'quantity' => 1,
                    'currency_id' => 'PEN',
                    'unit_price' => round((float) $pago->monto, 2),
                ]],
                'external_reference' => $referencia,
                'back_urls' => [
                    'success' => $urlRetorno.'&pago_online=verificar',
                    'pending' => $urlRetorno.'&pago_online=pendiente',
                    'failure' => $urlRetorno.'&pago_online=fallido',
                ],
                'auto_return' => 'approved',
                'notification_url' => $notificacion,
                'statement_descriptor' => 'MALLQUI GYM',
            ]);
        if (!$respuesta->successful()) {
            Log::warning('Falló preferencia de plan en Mercado Pago', [
                'http' => $respuesta->status(), 'id_pago' => $pago->id_pago,
            ]);
            return response()->json([
                'mensaje' => 'No se pudo abrir el pago en línea. El plan permanece pendiente, sin ningún cobro.',
            ], 502);
        }
        $url = (string) $respuesta->json('init_point', '');
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));
        if (!str_starts_with($url, 'https://') ||
            !($host === 'mercadopago.com.pe' || $host === 'mercadopago.com' ||
                str_ends_with($host, '.mercadopago.com.pe') || str_ends_with($host, '.mercadopago.com'))) {
            return response()->json(['mensaje' => 'Checkout no autorizado por el proveedor.'], 502);
        }
        DB::table('pagos_mercadopago_membresias')->updateOrInsert(
            ['id_pago' => $pago->id_pago],
            [
                'id_cliente' => $cliente->id_cliente,
                'referencia' => $referencia,
                'preferencia_id' => (string) $respuesta->json('id', ''),
                'url_pago' => $url,
                'importe' => round((float) $pago->monto, 2),
                'estado' => 'Pendiente',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );
        return response()->json(['url_pago' => $url, 'id_pago' => $pago->id_pago]);
    }

    /**
     * Solo recibe pagos verificados por API y firma HMAC en el webhook oficial.
     * No activar membresías por retorno del navegador ni por referencias manuales.
     */
    public function confirmarVerificado(string $referencia, string $idProveedor, array $datos)
    {
        if (!preg_match('/^MG-MEM-(\d+)$/', $referencia, $m) ||
            !Schema::hasTable('pagos_mercadopago_membresias')) {
            return response()->json(['recibido' => true]);
        }
        $registro = DB::table('pagos_mercadopago_membresias')
            ->where('id_pago', (int) $m[1])->where('referencia', $referencia)->first();
        if (!$registro || ($datos['live_mode'] ?? false) !== true ||
            ($datos['currency_id'] ?? '') !== 'PEN' ||
            abs(round((float) ($datos['transaction_amount'] ?? -1), 2) - (float) $registro->importe) > 0.009) {
            Log::warning('Pago de plan no conciliado', ['referencia' => $referencia]);
            return response()->json(['mensaje' => 'Pago de plan no conciliado'], 409);
        }
        if (($datos['status'] ?? '') !== 'approved') return response()->json(['recibido' => true]);

        DB::transaction(function () use ($registro, $idProveedor) {
            $pago = PagoMembresia::lockForUpdate()->find($registro->id_pago);
            $registrado = DB::table('pagos_mercadopago_membresias')
                ->where('id_pago', $registro->id_pago)->lockForUpdate()->first();
            if (!$pago || !$registrado || $registrado->estado === 'Pagado') return;
            $relacion = ClienteMembresia::lockForUpdate()->find($pago->id_cliente_membresia);
            if (!$relacion || (int) $relacion->id_cliente !== (int) $registro->id_cliente ||
                $pago->estado_pago !== 'Pendiente' || $pago->metodo_pago !== 'MercadoPago' ||
                $relacion->estado !== 'PendientePago') return;
            $plan = Membresia::find($relacion->id_membresia);
            if (!$plan) return;
            $inicio = Carbon::parse($relacion->fecha_inicio)->startOfDay();
            if ($inicio->lt(today())) $inicio = today();
            $vigente = ClienteMembresia::where('id_cliente', $relacion->id_cliente)
                ->where('id_cliente_membresia', '!=', $relacion->id_cliente_membresia)
                ->where('estado', 'Activo')->whereDate('fecha_fin', '>=', today())
                ->orderByDesc('fecha_fin')->lockForUpdate()->first();
            if ($vigente) {
                $siguiente = Carbon::parse($vigente->fecha_fin)->addDay()->startOfDay();
                if ($inicio->lt($siguiente)) $inicio = $siguiente;
            }
            $relacion->update([
                'fecha_inicio' => $inicio->toDateString(),
                'fecha_fin' => $inicio->copy()->addMonthsNoOverflow((int) $plan->duracion_meses)
                    ->subDay()->toDateString(),
                'estado' => 'Activo',
            ]);
            $pago->update([
                'fecha_pago' => now(),
                'estado_pago' => 'Completado',
                'numero_operacion' => $idProveedor,
                'observacion' => 'Cobro confirmado por Mercado Pago. Boleta SUNAT pendiente de emisión oficial.',
            ]);
            DB::table('pagos_mercadopago_membresias')->where('id', $registrado->id)->update([
                'id_pago_mp' => $idProveedor, 'estado' => 'Pagado',
                'confirmado_at' => now(), 'updated_at' => now(),
            ]);
        });
        return response()->json(['recibido' => true]);
    }
}

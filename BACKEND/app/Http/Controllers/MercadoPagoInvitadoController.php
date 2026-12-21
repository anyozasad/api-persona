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
use Illuminate\Support\Str;

class MercadoPagoInvitadoController extends Controller
{
    private const TABLA = 'pagos_mercadopago_invitados';

    /** Checkout Pro directo, incluso sin cuenta de socio.
     * El precio procede de MySQL. Ninguna membresía se activa por abrir el enlace.
     */
    public function iniciar(Request $request)
    {
        $datos = $request->validate([
            'id_membresia' => 'required|integer|exists:membresias,id_membresia',
        ]);
        $token = trim((string) config('services.mercadopago.access_token'));
        $firma = trim((string) config('services.mercadopago.webhook_secret'));
        $front = rtrim((string) config('services.mercadopago.frontend_url'), '/');
        $notif = trim((string) config('services.mercadopago.notification_url'));
        if ($token === '' || $firma === '' || !Schema::hasTable(self::TABLA) ||
            !filter_var($front, FILTER_VALIDATE_URL) || !str_starts_with($front, 'https://') ||
            !filter_var($notif, FILTER_VALIDATE_URL) || !str_starts_with($notif, 'https://')) {
            return response()->json(['mensaje' => 'El checkout oficial aún no está disponible. No se realizó ningún cobro.'], 503);
        }

        $plan = Membresia::findOrFail($datos['id_membresia']);
        if (mb_strtolower(trim((string) $plan->estado)) !== 'activo' ||
            (float) $plan->precio <= 0 || (int) $plan->duracion_meses < 1) {
            return response()->json(['mensaje' => 'Este plan no está disponible para comprar.'], 422);
        }

        $codigo = (string) Str::uuid();
        $clave = bin2hex(random_bytes(32));
        $referencia = 'MG-GST-'.$codigo;
        $retorno = $front.'/planes?compra='.$codigo;
        try {
            $respuesta = Http::withToken($token)->acceptJson()->timeout(20)
                ->post('https://api.mercadopago.com/checkout/preferences', [
                    'items' => [[
                        'title' => mb_substr('Mallqui Gym - '.$plan->nombre, 0, 180),
                        'quantity' => 1,
                        'currency_id' => 'PEN',
                        'unit_price' => round((float) $plan->precio, 2),
                    ]],
                    'external_reference' => $referencia,
                    'back_urls' => [
                        'success' => $retorno.'&estado=verificar',
                        'pending' => $retorno.'&estado=pendiente',
                        'failure' => $retorno.'&estado=fallido',
                    ],
                    'auto_return' => 'approved',
                    'notification_url' => $notif,
                    'statement_descriptor' => 'MALLQUI GYM',
                ]);
        } catch (\Throwable $e) {
            Log::warning('No se pudo conectar con Mercado Pago para planes invitados');
            return response()->json(['mensaje' => 'No se pudo conectar con Mercado Pago. No se realizó ningún cobro.'], 503);
        }
        if (!$respuesta->successful()) {
            Log::warning('Mercado Pago rechazó preferencia de plan invitado', ['http' => $respuesta->status()]);
            return response()->json(['mensaje' => 'Mercado Pago no pudo preparar el pago del plan. No se realizó ningún cobro.'], 502);
        }

        $url = (string) $respuesta->json('init_point', '');
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));
        if (!str_starts_with($url, 'https://') ||
            !($host === 'mercadopago.com.pe' || $host === 'mercadopago.com' ||
              str_ends_with($host, '.mercadopago.com.pe') ||
              str_ends_with($host, '.mercadopago.com'))) {
            return response()->json(['mensaje' => 'El proveedor no devolvió un enlace de pago autorizado.'], 502);
        }

        DB::table(self::TABLA)->insert([
            'codigo' => $codigo,
            'clave_hash' => hash('sha256', $clave),
            'id_membresia' => (int) $plan->id_membresia,
            'nombre_plan' => (string) $plan->nombre,
            'duracion_meses' => (int) $plan->duracion_meses,
            'importe' => round((float) $plan->precio, 2),
            'referencia' => $referencia,
            'preferencia_id' => (string) $respuesta->json('id', ''),
            'url_pago' => $url,
            'estado' => 'Pendiente',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Guardar la clave de reclamo SOLO en el almacenamiento del navegador.
        // Nunca incluirla en la URL de retorno ni en el comprobante.
        return response()->json([
            'url_pago' => $url, 'codigo' => $codigo, 'clave' => $clave,
        ]);
    }

    /** Solo llamar desde el webhook con firma HMAC y pago consultado en Mercado Pago,
     * o después de consultar el ID oficial con el token privado durante el reclamo.
     */
    public function confirmarVerificado(string $referencia, string $idPagoMP, array $pago)
    {
        if (!preg_match('/^MG-GST-([0-9a-f-]{36})$/i', $referencia, $coincide) ||
            !Schema::hasTable(self::TABLA)) {
            return response()->json(['recibido' => true]);
        }
        $registro = DB::table(self::TABLA)->where('codigo', $coincide[1])
            ->where('referencia', $referencia)->first();
        if (!$registro ||
            ($pago['live_mode'] ?? false) !== true ||
            ($pago['currency_id'] ?? '') !== 'PEN' ||
            abs(round((float) ($pago['transaction_amount'] ?? -1), 2) - (float) $registro->importe) > 0.009) {
            Log::warning('Importe o referencia de plan invitado no conciliado', ['referencia' => $referencia]);
            return response()->json(['mensaje' => 'Pago no conciliado'], 409);
        }
        if (($pago['status'] ?? '') !== 'approved') {
            return response()->json(['recibido' => true]);
        }
        DB::transaction(function () use ($registro, $idPagoMP) {
            $actual = DB::table(self::TABLA)->where('id', $registro->id)
                ->lockForUpdate()->first();
            if (!$actual || $actual->estado === 'Pagado') return;
            DB::table(self::TABLA)->where('id', $actual->id)->update([
                'id_pago_mp' => $idPagoMP,
                'estado' => 'Pagado',
                'confirmado_at' => now(),
                'updated_at' => now(),
            ]);
        });
        return response()->json(['recibido' => true]);
    }

    /** Reclama una compra pagada después del login/registro del socio.
     * Un código sin su clave secreta no sirve; nunca confiar en el estado de la URL.
     */
    public function reclamar(Request $request)
    {
        $datos = $request->validate([
            'codigo' => 'required|uuid',
            'clave' => 'required|string|size:64',
            'payment_id' => 'nullable|digits_between:1,30',
        ]);
        if (!Schema::hasTable(self::TABLA)) {
            return response()->json(['mensaje' => 'No está habilitada la vinculación de pagos.'], 503);
        }
        $registro = DB::table(self::TABLA)->where('codigo', $datos['codigo'])->first();
        if (!$registro || !hash_equals((string) $registro->clave_hash, hash('sha256', $datos['clave']))) {
            return response()->json(['mensaje' => 'No se encontró una compra válida en este navegador.'], 404);
        }
        $usuario = $request->user();
        $cliente = $usuario?->id_cliente ? Cliente::find($usuario->id_cliente) : null;
        if (!$cliente && $usuario?->dni) {
            $cliente = Cliente::where('dni', trim((string) $usuario->dni))->first();
        }
        if (!$cliente || mb_strtolower((string) $cliente->estado) !== 'activo') {
            return response()->json(['mensaje' => 'Necesitas una cuenta activa de socio para vincular el plan.'], 403);
        }

        // La vuelta desde Mercado Pago NO es confirmación. Consultar directamente
        // al proveedor para verificar ID, referencia, estado, moneda, monto y live_mode.
        if ($registro->estado !== 'Pagado' && !empty($datos['payment_id'])) {
            $accessToken = trim((string) config('services.mercadopago.access_token'));
            if ($accessToken !== '') {
                try {
                    $consulta = Http::withToken($accessToken)->acceptJson()->timeout(15)
                        ->get('https://api.mercadopago.com/v1/payments/'.$datos['payment_id']);
                    if ($consulta->successful() &&
                        (string) $consulta->json('id', '') === (string) $datos['payment_id'] &&
                        (string) $consulta->json('external_reference', '') === (string) $registro->referencia) {
                        $this->confirmarVerificado(
                            (string) $registro->referencia, (string) $datos['payment_id'], $consulta->json()
                        );
                    }
                } catch (\Throwable $e) {
                    Log::info('Pago invitado todavía sin confirmación del proveedor');
                }
            }
        }

        return DB::transaction(function () use ($registro, $cliente) {
            $actual = DB::table(self::TABLA)->where('id', $registro->id)
                ->lockForUpdate()->first();
            if (!$actual) {
                return response()->json(['mensaje' => 'No se encontró el pago.'], 404);
            }
            if ($actual->id_cliente !== null) {
                return (int) $actual->id_cliente === (int) $cliente->id_cliente
                    ? response()->json(['vinculado' => true, 'id_pago' => $actual->id_pago])
                    : response()->json(['mensaje' => 'Esta compra ya fue vinculada a otra cuenta.'], 409);
            }
            if ($actual->estado !== 'Pagado' || empty($actual->id_pago_mp)) {
                return response()->json([
                    'codigo' => 'PAGO_PENDIENTE',
                    'mensaje' => 'Mercado Pago todavía no confirmó el cobro. El plan no fue activado. Puedes volver a verificar.',
                ], 409);
            }

            $inicio = Carbon::today()->startOfDay();
            $vigente = ClienteMembresia::where('id_cliente', $cliente->id_cliente)
                ->where('estado', 'Activo')->whereDate('fecha_fin', '>=', today())
                ->orderByDesc('fecha_fin')->lockForUpdate()->first();
            if ($vigente) {
                $siguiente = Carbon::parse($vigente->fecha_fin)->addDay()->startOfDay();
                if ($inicio->lt($siguiente)) $inicio = $siguiente;
            }
            $relacion = ClienteMembresia::create([
                'id_cliente' => $cliente->id_cliente,
                'id_membresia' => $actual->id_membresia,
                'fecha_inicio' => $inicio->toDateString(),
                'fecha_fin' => $inicio->copy()->addMonthsNoOverflow((int) $actual->duracion_meses)
                    ->subDay()->toDateString(),
                'estado' => 'Activo',
            ]);
            $pago = PagoMembresia::create([
                'id_cliente_membresia' => $relacion->id_cliente_membresia,
                'fecha_pago' => now(),
                'monto' => $actual->importe,
                'metodo_pago' => 'MercadoPago',
                'numero_operacion' => $actual->id_pago_mp,
                'observacion' => 'Cobro invitado verificado por Mercado Pago. Boleta SUNAT pendiente de emisión oficial.',
                'estado_pago' => 'Completado',
            ]);
            DB::table(self::TABLA)->where('id', $actual->id)->update([
                'id_cliente' => $cliente->id_cliente,
                'id_pago' => $pago->id_pago,
                'updated_at' => now(),
            ]);
            return response()->json(['vinculado' => true, 'id_pago' => $pago->id_pago]);
        });
    }
}

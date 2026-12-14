<?php

namespace App\Http\Controllers;

use App\Models\ConfiguracionSistema;
use App\Models\PagoMembresia;
use App\Services\ComprobanteMembresiaService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

class ComprobanteElectronicoController extends Controller
{
    /**
     * Adjunta a un pago confirmado los datos de una boleta previamente
     * emitida por SUNAT SEE-SOL, un PSE o un OSE. NO es un emisor fiscal:
     * nunca genera series, correlativos ni simula una CDR.
     *
     * Ruta restringida al rol Administrador con auditoría.
     */
    public function registrar(Request $request, string $idPago, ComprobanteMembresiaService $servicio)
    {
        if (!Schema::hasTable('comprobantes_electronicos')) {
            return response()->json(['mensaje' => 'El registro fiscal no está habilitado en la base de datos.'], 503);
        }

        $pago = PagoMembresia::with(['clienteMembresia.cliente', 'clienteMembresia.membresia'])
            ->where('id_pago', $idPago)->firstOrFail();
        abort_unless($pago->estado_pago === 'Completado', 409, 'Solo se permite asociar una boleta a un pago confirmado.');

        $datos = $request->validate([
            'tipo_documento' => ['required', 'in:01,03'],
            'serie' => ['required', 'regex:/^[BF][A-Z0-9]{3}$/'],
            'correlativo' => 'required|integer|min:1|max:99999999',
            'fecha_emision' => 'required|date|before_or_equal:tomorrow',
            'ruc_emisor' => ['required', 'regex:/^\d{11}$/'],
            'razon_social_emisor' => 'required|string|max:200',
            'direccion_emisor' => 'nullable|string|max:255',
            'documento_adquirente_tipo' => 'nullable|string|max:2',
            'documento_adquirente_numero' => 'nullable|string|max:20',
            'nombre_adquirente' => 'nullable|string|max:200',
            'total' => 'required|numeric|min:0.01|max:9999999999',
            'operaciones_gravadas' => 'nullable|numeric|min:0',
            'igv' => 'nullable|numeric|min:0',
            'operaciones_exoneradas' => 'nullable|numeric|min:0',
            'operaciones_inafectas' => 'nullable|numeric|min:0',
            'moneda' => ['required', 'in:PEN'],
            'estado_sunat' => ['required', 'in:ACEPTADA,INFORMADA'],
            'cdr_codigo' => 'required|string|max:20',
            'cdr_descripcion' => 'nullable|string|max:2000',
            'valor_resumen' => 'required|string|max:180',
            'qr_texto' => 'required|string|max:2500',
            'proveedor_emision' => 'required|string|max:120',
            'referencia_proveedor' => 'required|string|max:150',
        ]);

        // La factura (01) requiere serie Fxxx y RUC del adquirente; la boleta (03), serie Bxxx.
        $esFactura = $datos['tipo_documento'] === '01';
        if (($esFactura && $datos['serie'][0] !== 'F') || (!$esFactura && $datos['serie'][0] !== 'B')) {
            throw ValidationException::withMessages(['serie' => ['La serie no corresponde al tipo de comprobante.']]);
        }
        if ($esFactura && (
            ($datos['documento_adquirente_tipo'] ?? '') !== '6'
            || !preg_match('/^\\d{11}$/', (string) ($datos['documento_adquirente_numero'] ?? ''))
            || empty(trim((string) ($datos['nombre_adquirente'] ?? '')))
        )) {
            throw ValidationException::withMessages(['documento_adquirente_numero' => ['Para emitir factura electrónica se necesita RUC y razón social del comprador.']]);
        }
        $rucConfigurado = trim((string) ConfiguracionSistema::query()->value('ruc'));
        if (!preg_match('/^\d{11}$/', $rucConfigurado) || $rucConfigurado !== $datos['ruc_emisor']) {
            throw ValidationException::withMessages([
                'ruc_emisor' => ['El RUC del comprobante debe coincidir con el RUC real configurado para el gimnasio.'],
            ]);
        }
        if (abs(round((float) $datos['total'], 2) - round((float) $pago->monto, 2)) > 0.009) {
            throw ValidationException::withMessages([
                'total' => ['El total de la boleta electrónica no coincide con el pago confirmado.'],
            ]);
        }
        if (DB::table('comprobantes_electronicos')->where('id_pago', $pago->id_pago)->exists()) {
            return response()->json(['mensaje' => 'Este pago ya tiene un CPE asociado. No se permite reemplazarlo desde este formulario.'], 409);
        }

        // El administrador aporta un CPE ya emitido externamente; el sistema
        // registra la referencia y permite al socio verificarla en SUNAT.
        // No se marca verificado_sunat_at sin una consulta SUNAT autenticada.
        DB::table('comprobantes_electronicos')->insert(array_merge($datos, [
            'id_pago' => $pago->id_pago,
            'verificado_sunat_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        return response()->json([
            'mensaje' => 'Datos del CPE registrado. Verifica la validez del documento en el portal SUNAT.',
            'comprobante' => $servicio->formatear($pago),
        ], 201);
    }
}

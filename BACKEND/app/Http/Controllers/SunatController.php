<?php

namespace App\Http\Controllers;

use App\Services\Sunat\ConexionSunat;
use App\Services\Sunat\EmisionSunat;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SunatController extends Controller
{
    public function __construct(private EmisionSunat $emisiones) {}

    public function estado(string $origen, int $id)
    {
        $modo = config('sunat.modo');
        $activo = in_array($modo, ['beta', 'produccion'], true);
        $fila = $activo ? $this->emisiones->buscar($origen, $id, $modo) : null;

        if ($fila) {
            return $this->respuesta($fila);
        }
        if ($activo && $this->emisiones->vinculado($origen, $id)) {
            return response()->json(['modo' => $modo, 'estado' => 'VINCULADA']);
        }

        return response()->json([
            'modo' => $modo, 'estado' => $activo ? 'DISPONIBLE' : 'DESACTIVADA',
            'boleta' => filled(config('sunat.serie.03')), 'factura' => filled(config('sunat.serie.01')),
        ]);
    }

    public function emitir(Request $request, string $origen, int $id)
    {
        $empresa = $request->input('tipo') === '01' && config('sunat.modo') === 'produccion';
        $datos = $request->validate([
            'modo' => 'required|in:beta,produccion',
            'tipo' => 'required|in:01,03',
            'total' => 'required|numeric|min:0.01|decimal:0,2',
            'confirmado' => 'required|accepted',
            'ruc' => [Rule::requiredIf($empresa), 'nullable', 'regex:/^\d{11}$/'],
            'razon_social' => [Rule::requiredIf($empresa), 'nullable', 'string', 'max:200'],
        ], [
            'ruc.*' => 'Indica el RUC de 11 dígitos del cliente.',
            'razon_social.*' => 'Indica la razón social del cliente.',
        ]);

        return $this->respuesta($this->emisiones->emitir($origen, $id, $datos, $request->user()->getAuthIdentifier()));
    }

    public function consulta(string $origen, int $id)
    {
        $fila = $this->emisiones->buscar($origen, $id, 'produccion');
        abort_unless(config('sunat.modo') === 'produccion' && $fila, 404);

        return $this->respuesta($this->emisiones->recuperar($fila));
    }

    public function descargar(string $origen, int $id, string $archivo)
    {
        $fila = $this->emisiones->buscar($origen, $id, config('sunat.modo'));
        abort_unless($fila && ($archivo === 'xml' || $fila->cdr_base64), 404);
        $xml = $archivo === 'xml';
        $nombre = ($fila->modo === 'beta' ? 'PRUEBA-' : '').($xml ? '' : 'R-')
            .ConexionSunat::nombre($fila).($xml ? '.xml' : '.zip');

        return response($xml ? $fila->xml : base64_decode($fila->cdr_base64), 200, [
            'Content-Type' => $xml ? 'application/xml' : 'application/zip',
            'Content-Disposition' => 'attachment; filename="'.$nombre.'"',
            'Cache-Control' => 'no-store, private',
        ]);
    }

    private function respuesta(object $fila)
    {
        return response()->json([
            'modo' => $fila->modo, 'estado' => $fila->estado, 'codigo' => $fila->codigo,
            'numero' => $fila->serie.'-'.$fila->correlativo, 'archivo' => ConexionSunat::nombre($fila),
            'mensaje' => $fila->mensaje, 'cdr' => filled($fila->cdr_base64),
        ]);
    }
}

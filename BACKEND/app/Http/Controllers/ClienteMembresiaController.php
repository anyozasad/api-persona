<?php

namespace App\Http\Controllers;

use App\Models\ClienteMembresia;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ClienteMembresiaController extends Controller
{
    /**
     * Las membresías de socios requieren las 3 tablas relacionadas.
     * Devolver 503 con los campos pendientes, en lugar de un SQL 500.
     */
    private function diagnosticarEsquema(): ?JsonResponse
    {
        try {
            $requeridas = [
                'cliente_membresia' => ['id_cliente_membresia', 'id_cliente', 'id_membresia', 'fecha_inicio', 'fecha_fin', 'estado'],
                'membresias' => ['id_membresia', 'nombre', 'duracion_meses', 'precio', 'estado'],
                'pagos_membresia' => ['id_pago', 'id_cliente_membresia', 'fecha_pago', 'monto', 'estado_pago'],
                'clientes' => ['id_cliente', 'nombres', 'apellidos'],
            ];
            $faltantes = [];
            foreach ($requeridas as $tabla => $columnas) {
                if (!Schema::hasTable($tabla)) {
                    $faltantes[] = 'tabla:'.$tabla;
                    continue;
                }
                foreach ($columnas as $columna) {
                    if (!Schema::hasColumn($tabla, $columna)) {
                        $faltantes[] = $tabla.'.'.$columna;
                    }
                }
            }

            if ($faltantes !== []) {
                return response()->json([
                    'codigo' => 'ESQUEMA_MEMBRESIAS_INCOMPLETO',
                    'mensaje' => 'Faltan tablas o columnas para consultar las membresías. Realiza un respaldo y ejecuta la reparación del módulo de membresías.',
                    'faltantes' => $faltantes,
                ], 503);
            }
        } catch (\Throwable $e) {
            report($e);
            return response()->json([
                'codigo' => 'MYSQL_MEMBRESIAS_NO_DISPONIBLE',
                'mensaje' => 'No se pudo revisar MySQL para mostrar membresías. Verifica el servidor y DB_DATABASE.',
            ], 503);
        }
        return null;
    }

    public function index(): JsonResponse
    {
        if ($error = $this->diagnosticarEsquema()) {
            return $error;
        }
        try {
            return response()->json(
                ClienteMembresia::with(['cliente', 'membresia', 'pagos'])
                    ->orderByDesc('fecha_fin')
                    ->get()
            );
        } catch (\Throwable $e) {
            report($e);
            return response()->json([
                'codigo' => 'CONSULTA_MEMBRESIAS_FALLIDA',
                'mensaje' => 'No se pudieron consultar las membresías guardadas. Revisa el registro de errores de Laravel.',
            ], 503);
        }
    }

    public function show(string $id): JsonResponse
    {
        if ($error = $this->diagnosticarEsquema()) {
            return $error;
        }
        return response()->json(
            ClienteMembresia::with(['cliente', 'membresia', 'pagos'])
                ->findOrFail($id)
        );
    }

    /**
     * Corrige el periodo/estado de un contrato del socio. No modifica el plan,
     * el precio ni los pagos ya emitidos; el middleware registra la auditoría.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        if ($error = $this->diagnosticarEsquema()) {
            return $error;
        }

        $datos = $request->validate([
            'fecha_inicio' => ['required', 'date_format:Y-m-d'],
            'fecha_fin' => ['required', 'date_format:Y-m-d', 'after_or_equal:fecha_inicio'],
            'estado' => ['required', Rule::in(['Activo', 'Suspendido', 'Vencido'])],
        ]);

        $contrato = DB::transaction(function () use ($id, $datos) {
            $registro = ClienteMembresia::query()->lockForUpdate()->findOrFail($id);
            if ($registro->estado === 'Cancelado') {
                throw ValidationException::withMessages([
                    'estado' => ['Una membresía cancelada no puede reactivarse desde esta edición.'],
                ]);
            }

            if ($datos['estado'] === 'Activo') {
                if (!$registro->pagos()->where('estado_pago', 'Completado')->exists()) {
                    throw ValidationException::withMessages([
                        'estado' => ['No puedes activar esta membresía sin un pago confirmado.'],
                    ]);
                }

                $duplicada = ClienteMembresia::query()
                    ->where('id_cliente', $registro->id_cliente)
                    ->where('id_cliente_membresia', '!=', $registro->id_cliente_membresia)
                    ->where('estado', 'Activo')
                    ->whereDate('fecha_inicio', '<=', $datos['fecha_fin'])
                    ->whereDate('fecha_fin', '>=', $datos['fecha_inicio'])
                    ->exists();

                if ($duplicada) {
                    throw ValidationException::withMessages([
                        'fecha_inicio' => ['El socio ya tiene otra membresía activa en ese periodo.'],
                    ]);
                }
            }

            $registro->update($datos);
            return $registro->fresh(['cliente', 'membresia', 'pagos']);
        });

        return response()->json([
            'mensaje' => 'Membresía actualizada. Se conservaron los pagos y comprobantes.',
            'membresia_cliente' => $contrato,
        ]);
    }

    /**
     * La papelera cancela el acceso, nunca borra movimientos financieros.
     */
    public function destroy(string $id): JsonResponse
    {
        if ($error = $this->diagnosticarEsquema()) {
            return $error;
        }

        $contrato = DB::transaction(function () use ($id) {
            $registro = ClienteMembresia::query()->lockForUpdate()->findOrFail($id);
            if ($registro->estado !== 'Cancelado') {
                $registro->update(['estado' => 'Cancelado']);
            }
            return $registro->fresh(['cliente', 'membresia', 'pagos']);
        });

        return response()->json([
            'mensaje' => 'Membresía cancelada. Los pagos y comprobantes históricos se conservaron; no se realizó reembolso automático.',
            'membresia_cliente' => $contrato,
        ]);
    }
}

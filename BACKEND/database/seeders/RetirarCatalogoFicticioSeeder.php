<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\QueryException;

class RetirarCatalogoFicticioSeeder extends Seeder
{
    /** 
     * Revierte únicamente las 30 fichas artificiales agregadas el 13-12-2026.
     * No altera productos originales, ventas, existencias ni cambios posteriores.
     * Puede ejecutarse repetidamente con seguridad.
     */
    public function run(): void
    {
        if (!Schema::hasTable('productos')) return;
        $codigoCol = Schema::hasColumn('productos','codigo') ? 'codigo' : 'codigo_producto';
        $estadoValor = Schema::hasColumn('productos','codigo') ? 'inactivo' : 'Inactivo';
        $retirados = 0;
        $desactivados = 0;
        $respetados = 0;
        $codigos = [];
        for ($n = 1; $n <= 30; $n++) $codigos[] = sprintf('MG-N30-%02d', $n);

        // Protección exacta: código + imagen generada + descripción original +
        // precio/stock intactos. Si alguien editó la ficha, se conserva.
        foreach (DB::table('productos')->whereIn($codigoCol,$codigos)->get() as $fila) {
            $codigo = (string) ($fila->{$codigoCol} ?? '');
            $numero = (int)substr($codigo, -2);
            $fotoEsperada = sprintf('/assets/mallqui/catalogo-ampliado/mg-n30-%02d.svg', $numero);
            $descripcion = (string)($fila->descripcion ?? '');
            $esCreadaPorError = ($fila->foto ?? null) === $fotoEsperada
                && str_ends_with($descripcion,'Imagen ilustrativa de catálogo. Precio y disponibilidad sujetos a confirmación.')
                && (float) ($fila->precio_venta ?? -1) === 0.0
                && (float) ($fila->precio_compra ?? -1) === 0.0
                && (int)($fila->stock ?? -1) === 0;

            if (!$esCreadaPorError) { $respetados++; continue; }
            try {
                $borrado = DB::table('productos')
                    ->where($codigoCol,$codigo)->where('foto',$fotoEsperada)
                    ->where('descripcion',$descripcion)
                    ->where('precio_venta',0)->where('precio_compra',0)->where('stock',0)
                    ->delete();
                $retirados += $borrado;
            } catch(QueryException $ex) {
                // Si hay relaciones históricas, no borrar: ocultar ficha ficticia.
                $desactivados += DB::table('productos')
                    ->where($codigoCol,$codigo)->where('foto',$fotoEsperada)
                    ->where('descripcion',$descripcion)
                    ->where('precio_venta',0)->where('stock',0)
                    ->update(['estado'=>$estadoValor]);
            }
        }
        $this->command?->info("Catalogo ficticio retirado: {$retirados} eliminados, {$desactivados} desactivados, {$respetados} fichas modificadas conservadas.");
    }
}

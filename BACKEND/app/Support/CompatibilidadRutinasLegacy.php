<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use Illuminate\Validation\ValidationException;

/**
 * Diagnóstico y recuperación ADITIVA de rutinas en instalaciones MySQL antiguas.
 *
 * Algunas BD importadas contienen campos NO NULL sin valor por defecto que
 * no forman parte del contrato vigente. Laravel no los envía, por lo que
 * MySQL devuelve 1364 aunque todas las columnas modernas ya existan.
 *
 * La reparación se ejecuta SOLO tras un respaldo SQL confirmado por los
 * comandos/rutas administrativos. No borra filas ni fabrica rutinas.
 */
final class CompatibilidadRutinasLegacy
{
    private const CAMPOS_MODERNOS = [
        'rutinas' => [
            'id_rutina', 'id_cliente', 'id_entrenador', 'nombre_rutina',
            'objetivo', 'descripcion', 'fecha_inicio', 'fecha_fin', 'estado',
        ],
        'detalle_rutina' => [
            'id_detalle_rutina', 'id_rutina', 'ejercicio', 'series',
            'repeticiones', 'peso_recomendado', 'descanso_segundos',
            'observaciones', 'zona', 'equipo',
        ],
    ];

    /** Alias conocidos que sí podemos completar con datos reales del formulario. */
    private const ALIAS = [
        'rutinas' => [
            'cliente_id' => 'id_cliente',
            'socio_id' => 'id_cliente',
            'entrenador_id' => 'id_entrenador',
            'nombre' => 'nombre_rutina',
        ],
        'detalle_rutina' => [
            'rutina_id' => 'id_rutina',
            'nombre' => 'ejercicio',
            'indicaciones' => 'observaciones',
            'peso' => 'peso_recomendado',
        ],
    ];

    public static function datosCompatibles(string $tabla, array $datos): array
    {
        if (!isset(self::ALIAS[$tabla]) || !Schema::hasTable($tabla)) {
            return [];
        }
        $columnas = array_flip(Schema::getColumnListing($tabla));
        $extra = [];
        foreach (self::ALIAS[$tabla] as $legado => $actual) {
            if (!isset($columnas[$legado]) || !array_key_exists($actual, $datos)) {
                continue;
            }
            $valor = $datos[$actual];
            // Algunas bases antiguas almacenan socios y clientes en tablas
            // distintas, con IDs diferentes. Asociar por DNI real para no
            // asignar una rutina a otra persona.
            if ($tabla === 'rutinas' && $legado === 'socio_id' && $valor !== null) {
                $valor = self::resolverSocioLegado((int) $valor);
            }
            // No inventar un peso ni una indicación cuando el usuario no lo definió.
            if ($valor === null) {
                continue;
            }
            $extra[$legado] = $valor;
        }
        return $extra;
    }

    /**
     * Resuelve el socio heredado desde el cliente actual usando el DNI.
     *
     * Nunca se asume que el ID de clientes equivale al ID de socios si la
     * columna posee una FK hacia socios. Si no existe ese vínculo en el esquema,
     * el alias socio_id conserva el identificador moderno del cliente.
     */
    private static function resolverSocioLegado(int $idCliente): int
    {
        if ($idCliente <= 0) {
            throw ValidationException::withMessages([
                'id_cliente' => ['Selecciona un socio válido antes de guardar la rutina.'],
            ]);
        }

        $referencia = null;
        if (in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            $fk = DB::selectOne(
                'SELECT REFERENCED_TABLE_NAME AS tabla FROM information_schema.KEY_COLUMN_USAGE '
                .'WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? '
                .'AND REFERENCED_TABLE_NAME IS NOT NULL LIMIT 1',
                ['rutinas', 'socio_id']
            );
            $referencia = strtolower((string) ($fk->tabla ?? ''));
        }

        // Si la relación heredada enlaza directamente con clientes,
        // el ID del formulario ya es el identificador correcto.
        if ($referencia === 'clientes') {
            return $idCliente;
        }

        if (Schema::hasTable('socios')
            && Schema::hasColumn('socios', 'id')
            && Schema::hasColumn('socios', 'dni')
            && Schema::hasTable('clientes')
            && Schema::hasColumn('clientes', 'dni')) {
            $dni = trim((string) DB::table('clientes')->where('id_cliente', $idCliente)->value('dni'));
            if ($dni !== '') {
                $ids = DB::table('socios')->where('dni', $dni)->pluck('id');
                if ($ids->count() === 1) {
                    return (int) $ids->first();
                }
            }
        }

        // Con FK a socios no utilizar un ID que podría pertenecer a
        // otra persona ni fabricar un registro.
        if ($referencia === 'socios') {
            throw ValidationException::withMessages([
                'id_cliente' => ['Este cliente no tiene un socio histórico vinculado por DNI. '
                    .'Solicita al administrador revisar la vinculación entre clientes y socios.'],
            ]);
        }

        // Columna legacy sin FK: actuar como alias compatible de id_cliente.
        return $idCliente;
    }

    /**
     * Retorna solamente obligaciones incompatibles con la escritura actual.
     * No interpreta que la mera existencia de columnas signifique BD sana.
     */
    public static function pendientes(): array
    {
        if (!in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            return [];
        }

        $resultado = [];
        foreach (self::CAMPOS_MODERNOS as $tabla => $modernos) {
            if (!Schema::hasTable($tabla)) {
                continue; // Las tablas faltantes se verifican por separado.
            }
            $campos = array_flip($modernos);
            $alias = self::ALIAS[$tabla];
            foreach (self::columnas($tabla) as $columna) {
                $nombre = (string) ($columna->Field ?? '');
                $extra = strtolower((string) ($columna->Extra ?? ''));
                $obligatorio = strtoupper((string) ($columna->Null ?? '')) === 'NO'
                    && ($columna->Default ?? null) === null
                    && !str_contains($extra, 'auto_increment')
                    && !str_contains($extra, 'generated');
                $esOpcional = in_array($nombre, ['objetivo','descripcion','fecha_fin','peso_recomendado','descanso_segundos','observaciones','zona','equipo'], true)
                    || ($tabla === 'detalle_rutina' && $nombre === 'peso');
                if ($obligatorio && ((empty($campos[$nombre]) && !isset($alias[$nombre])) || $esOpcional)) {
                    $resultado[] = 'integridad:'.$tabla.'.'.$nombre;
                }
            }
        }
        // Si una instalación heredó «id» autoincremental y usa
        // «id_rutina»/«id_detalle_rutina» como alias, recuperar IDs existentes.
        foreach (['rutinas' => 'id_rutina', 'detalle_rutina' => 'id_detalle_rutina'] as $tabla => $clave) {
            if (!Schema::hasTable($tabla) || !Schema::hasColumn($tabla, $clave)) continue;
            $anterior = self::idAutoAnterior($tabla, $clave);
            if ($anterior && DB::table($tabla)->whereNull($clave)->exists()) {
                $resultado[] = 'integridad:'.$tabla.'.'.$clave;
            }
        }
        return $resultado;
    }

    /**
     * Relaja SOLO campos antiguos adicionales/modernos opcionales, sin tocar
     * claves, identificadores, ni valores históricos. El respaldo es obligatorio
     * antes de invocar esta función desde producción.
     */
    public static function reparar(): int
    {
        if (!in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            throw new RuntimeException('La reparación de rutinas necesita MySQL/MariaDB.');
        }

        $cambiadas = 0;
        foreach (self::CAMPOS_MODERNOS as $tabla => $modernos) {
            if (!Schema::hasTable($tabla)) {
                continue;
            }
            $campos = array_flip($modernos);
            foreach (self::columnas($tabla) as $columna) {
                $nombre = (string) ($columna->Field ?? '');
                $extra = strtolower((string) ($columna->Extra ?? ''));
                $obligatorio = strtoupper((string) ($columna->Null ?? '')) === 'NO'
                    && ($columna->Default ?? null) === null
                    && !str_contains($extra, 'auto_increment')
                    && !str_contains($extra, 'generated');
                $esOpcional = in_array($nombre, ['objetivo','descripcion','fecha_fin','peso_recomendado','descanso_segundos','observaciones','zona','equipo'], true)
                    || ($tabla === 'detalle_rutina' && $nombre === 'peso');
                if (!$obligatorio || (isset($campos[$nombre]) && !$esOpcional)
                    || (isset(self::ALIAS[$tabla][$nombre]) && !$esOpcional)) {
                    continue;
                }
                // Nunca cambiar claves ni campos que requieren una relación real.
                if (!preg_match('/^[a-z][a-z0-9_]*$/i', $nombre)
                    || $nombre === 'id' || str_starts_with($nombre, 'id_')
                    || str_ends_with($nombre, '_id')) {
                    throw new RuntimeException('La columna '.$tabla.'.'.$nombre.' requiere revisión manual.');
                }
                $tipo = (string) ($columna->Type ?? '');
                if (!preg_match("/^[a-z0-9_(),.' -]+$/i", $tipo) || strlen($tipo) > 180) {
                    throw new RuntimeException('Tipo de columna antiguo no admitido para '.$tabla.'.'.$nombre);
                }
                // SHOW FULL COLUMNS entrega el tipo original; mantener tipo,
                // índices y datos. Solo permitir NULL a la columna que bloquea INSERT.
                DB::statement('ALTER TABLE `'.$tabla.'` MODIFY COLUMN `'.$nombre.'` '.$tipo.' NULL');
                ++$cambiadas;
            }
        }
        foreach (['rutinas' => 'id_rutina', 'detalle_rutina' => 'id_detalle_rutina'] as $tabla => $clave) {
            if (!Schema::hasTable($tabla) || !Schema::hasColumn($tabla, $clave)) continue;
            $anterior = self::idAutoAnterior($tabla, $clave);
            if ($anterior) {
                DB::table($tabla)->whereNull($clave)->update([$clave => DB::raw('`'.$anterior.'`')]);
            }
        }
        return $cambiadas;
    }

    /**
     * Algunas instalaciones heredaron una PK auto-incremental llamada «id»
     * y añadieron «id_rutina»/«id_detalle_rutina» como alias nullable. Tras
     * crear, sincronizar el identificador, sin modificar filas ajenas.
     */
    public static function sincronizarIdLegado(string $tabla, string $clave, int $id): void
    {
        if ($id <= 0 || !isset(self::CAMPOS_MODERNOS[$tabla])
            || !in_array($clave, ['id_rutina', 'id_detalle_rutina'], true)
            || !in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)
            || !Schema::hasTable($tabla)) {
            return;
        }
        $anterior = self::idAutoAnterior($tabla, $clave);
        if ($anterior) {
            DB::table($tabla)->where($anterior, $id)->whereNull($clave)->update([$clave => $id]);
        }
    }

    private static function idAutoAnterior(string $tabla, string $clave): ?string
    {
        foreach (self::columnas($tabla) as $columna) {
            $nombre = (string) ($columna->Field ?? '');
            if ($nombre !== $clave && preg_match('/^[a-z][a-z0-9_]*$/i', $nombre)
                && str_contains(strtolower((string) ($columna->Extra ?? '')), 'auto_increment')) {
                return $nombre;
            }
        }
        return null;
    }

    private static function columnas(string $tabla): array
    {
        if (!isset(self::CAMPOS_MODERNOS[$tabla])) {
            throw new RuntimeException('Tabla no permitida para diagnóstico.');
        }
        return DB::select('SHOW FULL COLUMNS FROM `'.$tabla.'`');
    }
}

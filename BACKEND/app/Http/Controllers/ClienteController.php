<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\Usuario;
use App\Services\GymSystemClienteMirror;
use Illuminate\Http\Request;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;

class ClienteController extends Controller
{
    public function __construct(private GymSystemClienteMirror $gymMirror)
    {
    }

    private function sincronizarGymSystem(Cliente $cliente): void
    {
        try {
            $this->gymMirror->sincronizar($cliente->fresh());
        } catch (\Throwable $e) {
            Log::warning('No se pudo sincronizar el cliente con gym_system.', [
                'id_cliente' => $cliente->id_cliente,
                'dni' => $cliente->dni,
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function index()
    {
        return response()->json(
            Cliente::orderBy('nombres')->orderBy('apellidos')->get()
        );
    }

    public function store(Request $request)
    {
        // Validar el esquema ANTES de las reglas unique. En instalaciones XAMPP
        // antiguas una columna ausente en usuarios/clientes provoca un error 500
        // incluso antes de intentar guardar. Responder con una solución clara.
        try {
            $schema = DB::connection()->getSchemaBuilder();
            $requeridas = [
                'clientes' => ['id_cliente', 'dni', 'nombres', 'apellidos', 'correo', 'fecha_registro', 'estado'],
                'usuarios' => ['id_usuario', 'nombre_usuario', 'contrasena', 'nombres', 'apellidos', 'dni', 'correo', 'rol', 'estado', 'id_cliente', 'fecha_registro'],
                'personal_access_tokens' => ['id', 'tokenable_type', 'tokenable_id', 'name', 'token'],
            ];
            $faltantes = [];
            foreach ($requeridas as $tabla => $columnas) {
                if (!$schema->hasTable($tabla)) {
                    $faltantes[] = 'tabla:'.$tabla;
                    continue;
                }
                foreach ($columnas as $columna) {
                    if (!$schema->hasColumn($tabla, $columna)) {
                        $faltantes[] = $tabla.'.'.$columna;
                    }
                }
            }
            if ($faltantes !== []) {
                return response()->json([
                    'codigo' => 'BD_REGISTRO_INCOMPLETA',
                    'mensaje' => 'Faltan tablas o columnas para registrar socios y darles acceso. Desde la raíz del proyecto ejecuta scripts/INICIAR_DASHBOARD.ps1 con -Migrar (crea un respaldo SQL antes de preparar la base).',
                    'faltantes' => $faltantes,
                ], 503);
            }
        } catch (\Throwable $e) {
            Log::error('No se pudo comprobar el esquema del registro de socios.', [
                'error' => $e->getMessage(),
            ]);
            return response()->json([
                'codigo' => 'BD_REGISTRO_NO_DISPONIBLE',
                'mensaje' => 'No se pudo conectar con la base de datos del gimnasio. Comprueba MySQL en XAMPP y DB_DATABASE en BACKEND/.env.',
            ], 503);
        }

        $datos = $request->validate([
            'dni' => 'required|string|regex:/^[0-9]{8}$/|unique:clientes,dni',
            'nombres' => 'required|string|max:100',
            'apellidos' => 'required|string|max:100',
            'sexo' => 'nullable|string|max:20',
            'telefono' => 'nullable|string|max:25',
            'correo' => 'nullable|required_if:crear_acceso,true|email|max:150|unique:clientes,correo',
            'direccion' => 'nullable|string|max:255',
            'fecha_nacimiento' => 'nullable|date|before:today',
            'fecha_registro' => 'nullable|date',
            'estado' => ['nullable', Rule::in(['Activo', 'Inactivo'])],
            'crear_acceso' => 'nullable|boolean',
            'nombre_usuario' => 'nullable|required_if:crear_acceso,true|string|max:80|unique:usuarios,nombre_usuario',
            'contrasena' => 'nullable|required_if:crear_acceso,true|string|min:8|max:100',
        ]);

        if (!empty($datos['crear_acceso']) && Usuario::where('dni', $datos['dni'])->exists()) {
            throw ValidationException::withMessages([
                'dni' => ['Este DNI ya tiene una cuenta de acceso.'],
            ]);
        }

        if (!empty($datos['crear_acceso']) && Usuario::whereRaw('LOWER(correo) = ?', [mb_strtolower((string) $datos['correo'])])->exists()) {
            throw ValidationException::withMessages([
                'correo' => ['Este correo ya tiene una cuenta de acceso.'],
            ]);
        }

        $crearAcceso = (bool) ($datos['crear_acceso'] ?? false);
        $nombreUsuario = $datos['nombre_usuario'] ?? null;
        $contrasena = $datos['contrasena'] ?? null;

        unset($datos['crear_acceso'], $datos['nombre_usuario'], $datos['contrasena']);

        $datos['fecha_registro'] = $datos['fecha_registro'] ?? now();
        $datos['estado'] = $datos['estado'] ?? 'Activo';

        try {
            $cliente = DB::transaction(function () use ($datos, $crearAcceso, $nombreUsuario, $contrasena) {
            $cliente = Cliente::create($datos);

            if ($crearAcceso) {
                Usuario::create([
                    'nombre_usuario' => $nombreUsuario,
                    'contrasena' => Hash::make((string) $contrasena),
                    'nombres' => $cliente->nombres,
                    'apellidos' => $cliente->apellidos,
                    'dni' => $cliente->dni,
                    'telefono' => $cliente->telefono,
                    'correo' => mb_strtolower((string) $cliente->correo),
                    'rol' => 'Cliente',
                    'estado' => 'Activo',
                    'fecha_registro' => now(),
                    'id_cliente' => $cliente->id_cliente,
                ]);
            } else {
                // Compatibilidad con cuentas cliente creadas antes del vínculo id_cliente.
                $usuarioExistente = Usuario::where('rol', 'Cliente')
                    ->whereNull('id_cliente')
                    ->where(function ($q) use ($cliente) {
                        $q->where('dni', $cliente->dni);
                        if ($cliente->correo) {
                            $q->orWhereRaw('LOWER(correo) = ?', [mb_strtolower((string) $cliente->correo)]);
                        }
                    })
                    ->first();

                if ($usuarioExistente) {
                    $usuarioExistente->update(['id_cliente' => $cliente->id_cliente]);
                }
            }

            return $cliente;
            });
        } catch (QueryException $e) {
            // En instalaciones XAMPP con tablas anteriores la DB puede carecer
            // de columnas o restricciones esperadas. No mostrar SQL ni datos
            // personales al navegador; el detalle queda en laravel.log.
            $sqlState = (string) ($e->errorInfo[0] ?? '');
            Log::error('Falló el alta de socio/cuenta de acceso.', [
                'sqlstate' => $sqlState,
                'codigo_driver' => $e->errorInfo[1] ?? null,
            ]);

            if ($sqlState === '23000') {
                throw ValidationException::withMessages([
                    'dni' => ['La base de datos indica un dato duplicado. Revisa el DNI, correo y nombre de usuario antes de volver a registrar.'],
                ]);
            }

            return response()->json([
                'mensaje' => 'La base de datos no pudo guardar el socio. Es necesario revisar y actualizar el esquema de clientes y usuarios desde la preparación segura del sistema.',
                'codigo' => 'BD_SOCIOS_PENDIENTE',
            ], 503);
        } catch (\Throwable $e) {
            // No atribuir al usuario un fallo de PHP, del modelo o del servidor.
            // DB::transaction revierte ambas altas cuando ocurre una excepción.
            Log::error('Excepción al registrar socio y cuenta de acceso.', [
                'tipo' => get_class($e),
                'mensaje' => $e->getMessage(),
            ]);
            return response()->json([
                'codigo' => 'REGISTRO_SOCIO_ERROR_INTERNO',
                'mensaje' => 'Laravel no pudo completar el registro. Los datos no se guardaron en esta operación. Revisa el último error en BACKEND/storage/logs/laravel*.log y comprueba que estás ejecutando el backend actualizado.',
            ], 503);
        }

        $this->sincronizarGymSystem($cliente);

        return response()->json([
            'mensaje' => 'Cliente registrado correctamente.',
            'cliente' => $cliente->fresh(),
        ], 201);
    }

    public function show(string $id)
    {
        return response()->json(
            Cliente::with([
                'clienteMembresias.membresia',
                'clienteMembresias.pagos',
                'asistencias',
                'rutinas.entrenador',
                'ventas.detalles.producto',
            ])->findOrFail($id)
        );
    }

    public function update(Request $request, string $id)
    {
        $cliente = Cliente::findOrFail($id);

        // Algunas cuentas antiguas se crearon antes de guardar id_cliente.
        // Se intenta localizar la cuenta por vínculo, DNI o correo para que editar
        // un cliente no falle por una falsa validación de "dato duplicado".
        $usuario = Usuario::where('rol', 'Cliente')
            ->where(function ($q) use ($cliente) {
                $q->where('id_cliente', $cliente->id_cliente)
                  ->orWhere('dni', $cliente->dni);

                if ($cliente->correo) {
                    $q->orWhereRaw('LOWER(correo) = ?', [mb_strtolower((string) $cliente->correo)]);
                }
            })
            ->orderByRaw('CASE WHEN id_cliente = ? THEN 0 ELSE 1 END', [$cliente->id_cliente])
            ->first();

        $datos = $request->validate([
            'dni' => [
                'sometimes', 'string', 'max:15',
                Rule::unique('clientes', 'dni')->ignore($cliente->id_cliente, 'id_cliente'),
                Rule::unique('usuarios', 'dni')->ignore($usuario?->id_usuario ?? 0, 'id_usuario'),
            ],
            'nombres' => 'sometimes|string|max:100',
            'apellidos' => 'sometimes|string|max:100',
            'sexo' => 'sometimes|nullable|string|max:20',
            'telefono' => 'sometimes|nullable|string|max:25',
            'correo' => [
                'sometimes', 'nullable', 'email', 'max:150',
                Rule::unique('clientes', 'correo')->ignore($cliente->id_cliente, 'id_cliente'),
                Rule::unique('usuarios', 'correo')->ignore($usuario?->id_usuario ?? 0, 'id_usuario'),
            ],
            'direccion' => 'sometimes|nullable|string|max:255',
            'fecha_nacimiento' => 'sometimes|nullable|date|before:today',
            'estado' => ['sometimes', Rule::in(['Activo', 'Inactivo'])],
        ]);

        DB::transaction(function () use ($cliente, $usuario, $datos) {
            $cliente->update($datos);

            if ($usuario) {
                $sincronizar = array_intersect_key($datos, array_flip([
                    'dni', 'nombres', 'apellidos', 'telefono', 'correo', 'estado',
                ]));

                // Repara automáticamente cuentas antiguas sin relación explícita.
                $sincronizar['id_cliente'] = $cliente->id_cliente;

                $usuario->update($sincronizar);

                if (($sincronizar['estado'] ?? null) === 'Inactivo') {
                    $usuario->tokens()->delete();
                }
            }
        });

        $this->sincronizarGymSystem($cliente);

        return response()->json([
            'mensaje' => 'Cambios del cliente guardados correctamente.',
            'cliente' => $cliente->fresh(),
        ]);
    }

    public function destroy(string $id)
    {
        $cliente = Cliente::findOrFail($id);

        DB::transaction(function () use ($cliente) {
            $cliente->update(['estado' => 'Inactivo']);

            Usuario::where(function ($q) use ($cliente) {
                $q->where('id_cliente', $cliente->id_cliente)
                  ->orWhere(function ($q2) use ($cliente) {
                      $q2->whereNull('id_cliente')->where('dni', $cliente->dni)->where('rol', 'Cliente');
                  });
            })->get()->each(function (Usuario $usuario) {
                $usuario->update(['estado' => 'Inactivo']);
                $usuario->tokens()->delete();
            });
        });

        $this->sincronizarGymSystem($cliente);

        return response()->json([
            'mensaje' => 'Cliente y acceso asociados fueron desactivados. El historial fue conservado.',
            'cliente' => $cliente->fresh(),
        ]);
    }
}

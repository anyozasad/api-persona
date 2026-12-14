<?php

namespace App\Http\Controllers;

use App\Models\Asistencia;
use App\Models\Cliente;
use App\Models\ClienteMembresia;
use App\Models\DetalleSesionEntrenamiento;
use App\Models\PagoMembresia;
use App\Models\PlanEntrenamientoCasa;
use App\Models\Producto;
use App\Models\Rutina;
use App\Models\SolicitudSoporte;
use App\Models\SesionEntrenamientoCasa;
use App\Models\Venta;
use App\Services\ComprobanteMembresiaService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class PortalClienteController extends Controller
{

    /**
     * Consulta el portal en una sola petición autenticada.
     * Evita saturar el servidor PHP integrado de Windows con doce
     * solicitudes paralelas y comunica exactamente qué módulo falló.
     * Los registros del socio se obtienen de las mismas funciones existentes.
     */
    public function portal(Request $request)
    {
        $fuentes = [
            'resumen' => ['Resumen', fn () => $this->resumen($request), null],
            'perfil' => ['Perfil', fn () => $this->perfil($request), []],
            'membresia' => ['Membresía', fn () => $this->membresia($request), ['actual' => null, 'historial' => []]],
            'pagos' => ['Pagos', fn () => $this->pagos($request), []],
            'rutinas' => ['Rutinas', fn () => $this->rutinas($request), []],
            'asistencias' => ['Asistencias', fn () => $this->asistencias($request), []],
            'compras' => ['Compras', fn () => $this->compras($request), []],
            'productos' => ['Productos', fn () => $this->productos($request), []],
            'reservas' => ['Reservas', fn () => app(ReservaController::class)->misReservas($request), []],
            'clases' => ['Clases', fn () => app(ClaseController::class)->index(), []],
            'membresiasDisponibles' => ['Planes', fn () => app(MembresiaController::class)->index(), []],
            'gymInfo' => ['Configuración', fn () => app(ConfiguracionSistemaController::class)->publico(), []],
        ];

        // Cada pantalla pide únicamente los módulos que utiliza. El contrato
        // anterior (sin vista) se mantiene para clientes aún no actualizados.
        // No modifica socios, pagos, membresías ni registros de MySQL.
        $vista = strtolower(trim((string) $request->query('vista', '')));
        $vistas = [
            'inicio' => ['resumen', 'perfil', 'membresia', 'pagos', 'rutinas', 'asistencias', 'reservas', 'clases', 'membresiasDisponibles', 'gymInfo'],
            'pagos' => ['resumen', 'perfil', 'membresia', 'pagos', 'membresiasDisponibles', 'gymInfo'],
            'rutinas' => ['resumen', 'perfil', 'membresia', 'rutinas', 'gymInfo'],
            'casa' => ['resumen', 'perfil', 'membresia', 'rutinas', 'gymInfo'],
            'clases' => ['perfil', 'membresia', 'clases', 'reservas', 'rutinas'],
            'reservas' => ['perfil', 'membresia', 'reservas', 'clases'],
            'asistencias' => ['perfil', 'membresia', 'asistencias', 'rutinas'],
            'productos' => ['perfil', 'membresia', 'productos'],
            'pedidos' => ['perfil', 'membresia', 'productos', 'compras'],
            'perfil' => ['perfil', 'membresia', 'pagos'],
            'progreso' => ['perfil', 'resumen', 'membresia', 'rutinas', 'asistencias'],
            'calendario' => ['perfil', 'clases', 'reservas'],
            'avisos' => ['perfil', 'membresia'],
            'soporte' => ['perfil', 'membresia'],
            'bienestar' => ['perfil', 'membresia'],
        ];
        if (array_key_exists($vista, $vistas)) {
            $fuentes = array_intersect_key($fuentes, array_flip($vistas[$vista]));
        }

        $datos = [];
        $fallos = [];
        $detalles = [];
        foreach ($fuentes as $clave => [$nombre, $resolver, $vacio]) {
            try {
                $respuesta = $resolver();
                if ($respuesta instanceof \Symfony\Component\HttpFoundation\Response) {
                    if (in_array($respuesta->getStatusCode(), [401, 403], true)) {
                        return $respuesta;
                    }
                    if ($respuesta->getStatusCode() >= 400) {
                        $detalles[$nombre] = ['http' => $respuesta->getStatusCode()];
                        $fallos[] = $nombre;
                        $datos[$clave] = $vacio;
                        continue;
                    }
                    $contenido = json_decode($respuesta->getContent(), true);
                    if (json_last_error() !== JSON_ERROR_NONE) {
                        throw new \RuntimeException('Respuesta no válida del módulo '.$nombre);
                    }
                    $datos[$clave] = $contenido;
                } elseif ($respuesta instanceof \Illuminate\Contracts\Support\Arrayable) {
                    $datos[$clave] = $respuesta->toArray();
                } else {
                    $datos[$clave] = $respuesta;
                }
            } catch (\Throwable $e) {
                if ($e instanceof \Symfony\Component\HttpKernel\Exception\HttpExceptionInterface
                    && in_array($e->getStatusCode(), [401, 403, 404], true)) {
                    throw $e;
                }
                report($e);
                $fallos[] = $nombre;
                $detalles[$nombre] = ['http' => 500];
                $datos[$clave] = $vacio;
            }
        }

        return response()->json($datos + [
            'erroresModulos' => $fallos,
            'erroresDetalle' => $detalles,
        ]);
    }

    public function resumen(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $membresia = $this->membresiaActual($cliente->id_cliente);

        return response()->json([
            'cliente' => $cliente,
            'membresia_actual' => $membresia,
            'membresia_proxima' => $this->membresiaProxima($cliente->id_cliente),
            'ultimos_pagos' => PagoMembresia::query()
                ->with('clienteMembresia.membresia')
                ->whereHas('clienteMembresia', fn ($q) => $q->where('id_cliente', $cliente->id_cliente))
                ->orderByDesc('fecha_pago')
                ->limit(5)
                ->get(),
            'rutina_actual' => Rutina::with(['entrenador', 'detalles'])
                ->where('id_cliente', $cliente->id_cliente)
                ->where('estado', 'Activo')
                ->whereDate('fecha_inicio', '<=', today())
                ->where(function ($q) {
                    $q->whereNull('fecha_fin')->orWhereDate('fecha_fin', '>=', today());
                })
                ->orderByDesc('fecha_inicio')
                ->first(),
            'asistencias_mes' => Asistencia::where('id_cliente', $cliente->id_cliente)
                ->whereBetween('fecha_hora_entrada', [now()->startOfMonth(), now()->endOfMonth()])
                ->count(),
        ]);
    }

    public function perfil(Request $request)
    {
        return response()->json($this->clienteDelUsuario($request));
    }

    public function fotoPerfil(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $directorio = storage_path('app/profile-photos');

        if ($cliente->foto_perfil) {
            $rutaGuardada = storage_path('app/'.ltrim((string) $cliente->foto_perfil, '/\\'));
            if (File::exists($rutaGuardada)) {
                return response()->file($rutaGuardada, [
                    'Content-Type' => File::mimeType($rutaGuardada) ?: 'image/jpeg',
                    'Cache-Control' => 'private, no-store, max-age=0',
                ]);
            }
        }

        foreach (['jpg', 'jpeg', 'png', 'webp'] as $extension) {
            $ruta = $directorio.DIRECTORY_SEPARATOR.'cliente_'.$cliente->id_cliente.'.'.$extension;
            if (File::exists($ruta)) {
                $cliente->update(['foto_perfil' => 'profile-photos/'.basename($ruta)]);
                return response()->file($ruta, [
                    'Content-Type' => File::mimeType($ruta) ?: 'image/jpeg',
                    'Cache-Control' => 'private, no-store, max-age=0',
                ]);
            }
        }

        return response()->json(['mensaje' => 'Aún no tienes foto de perfil.'], 404);
    }

    public function actualizarFotoPerfil(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $request->validate([
            'foto' => 'required|image|mimes:jpg,jpeg,png,webp|max:3072',
        ]);

        $archivo = $request->file('foto');
        $extension = strtolower($archivo->extension() ?: 'jpg');
        $directorio = storage_path('app/profile-photos');

        if (!File::isDirectory($directorio)) {
            File::makeDirectory($directorio, 0755, true);
        }

        foreach (['jpg', 'jpeg', 'png', 'webp'] as $ext) {
            $anterior = $directorio.DIRECTORY_SEPARATOR.'cliente_'.$cliente->id_cliente.'.'.$ext;
            if (File::exists($anterior)) {
                File::delete($anterior);
            }
        }

        $nombre = 'cliente_'.$cliente->id_cliente.'.'.$extension;
        $archivo->move($directorio, $nombre);
        $cliente->update(['foto_perfil' => 'profile-photos/'.$nombre]);

        return response()->json([
            'mensaje' => 'Foto de perfil actualizada correctamente.',
            'actualizada' => true,
        ]);
    }

    public function eliminarFotoPerfil(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $directorio = storage_path('app/profile-photos');
        $eliminada = false;

        foreach (['jpg', 'jpeg', 'png', 'webp'] as $extension) {
            $ruta = $directorio.DIRECTORY_SEPARATOR.'cliente_'.$cliente->id_cliente.'.'.$extension;
            if (File::exists($ruta)) {
                File::delete($ruta);
                $eliminada = true;
            }
        }

        $cliente->update(['foto_perfil' => null]);

        return response()->json([
            'mensaje' => $eliminada
                ? 'Foto de perfil eliminada.'
                : 'No había una foto de perfil guardada.',
        ]);
    }

    public function actualizarPerfil(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $usuario = $request->user();

        $datos = $request->validate([
            'nombres' => 'sometimes|required|string|max:100',
            'apellidos' => 'sometimes|required|string|max:100',
            'telefono' => 'sometimes|nullable|string|max:25',
            'correo' => [
                'sometimes', 'required', 'email', 'max:150',
                Rule::unique('clientes', 'correo')->ignore($cliente->id_cliente, 'id_cliente'),
                Rule::unique('usuarios', 'correo')->ignore($usuario->id_usuario, 'id_usuario'),
            ],
            'direccion' => 'sometimes|nullable|string|max:255',
            'fecha_nacimiento' => 'sometimes|nullable|date|before:today',
            'sexo' => 'sometimes|nullable|string|max:20',
            'enfoque_entrenamiento' => ['sometimes', 'nullable', Rule::in([
                'Cardiovascular', 'Masa muscular', 'Tonificación', 'CrossFit', 'Pérdida de peso',
            ])],
            'nivel_entrenamiento' => ['sometimes', 'nullable', Rule::in([
                'Principiante', 'Intermedio', 'Avanzado',
            ])],
        ]);

        foreach (['nombres', 'apellidos', 'telefono', 'direccion', 'sexo', 'enfoque_entrenamiento', 'nivel_entrenamiento'] as $campo) {
            if (array_key_exists($campo, $datos) && is_string($datos[$campo])) {
                $datos[$campo] = preg_replace('/\s+/u', ' ', trim($datos[$campo]));
            }
        }
        if (array_key_exists('correo', $datos)) {
            $datos['correo'] = mb_strtolower(trim((string) $datos['correo']));
        }

        DB::transaction(function () use ($cliente, $usuario, $datos) {
            $cliente->update($datos);

            $datosUsuario = array_intersect_key($datos, array_flip([
                'nombres', 'apellidos', 'telefono', 'correo',
            ]));

            if ($datosUsuario) {
                $usuario->update($datosUsuario);
            }
        });

        return response()->json([
            'mensaje' => 'Perfil actualizado correctamente.',
            'cliente' => $cliente->fresh(),
            'usuario' => $usuario->fresh(),
        ]);
    }

    public function membresia(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        return response()->json([
            'actual' => $this->membresiaActual($cliente->id_cliente),
            'proxima' => $this->membresiaProxima($cliente->id_cliente),
            'historial' => ClienteMembresia::with(['membresia', 'pagos'])
                ->where('id_cliente', $cliente->id_cliente)
                ->orderByDesc('fecha_fin')
                ->get(),
        ]);
    }

    public function pagos(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        return response()->json(
            PagoMembresia::query()
                ->with('clienteMembresia.membresia')
                ->whereHas('clienteMembresia', fn ($q) => $q->where('id_cliente', $cliente->id_cliente))
                ->orderByDesc('fecha_pago')
                ->get()
        );
    }

    public function comprobante(Request $request, string $idPago, ComprobanteMembresiaService $comprobantes)
    {
        $cliente = $this->clienteDelUsuario($request);

        $pago = PagoMembresia::with(['clienteMembresia.membresia', 'clienteMembresia.cliente'])
            ->where('id_pago', $idPago)
            ->whereHas('clienteMembresia', fn ($q) => $q->where('id_cliente', $cliente->id_cliente))
            ->firstOrFail();

        // La referencia del pago NO constituye comprobante. Solo se emiten
        // constancias cuando recepción haya confirmado el cobro.
        abort_unless($pago->estado_pago === 'Completado', 409,
            'El pago todavía no está confirmado. No se puede emitir una boleta pendiente.');

        return response()->json([
            'empresa' => $comprobantes->formatear($pago)['empresa'],
            'comprobante' => $comprobantes->formatear($pago),
        ]);
    }

    public function rutinas(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        return response()->json(
            Rutina::with(['entrenador', 'detalles'])
                ->where('id_cliente', $cliente->id_cliente)
                // El entrenador puede preparar borradores (Inactivo), pero el
                // socio solo debe ver planes publicados y su historial.
                ->whereIn('estado', ['Activo', 'Finalizado'])
                ->orderByDesc('fecha_inicio')
                ->get()
        );
    }

    public function asistencias(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        return response()->json(
            Asistencia::where('id_cliente', $cliente->id_cliente)
                ->orderByDesc('fecha_hora_entrada')
                ->get()
        );
    }

    /**
     * Pedidos y compras del socio autenticado.
     * Los pedidos enviados a recepción permanecen como solicitudes: no son
     * ventas cobradas ni se confunden con comprobantes emitidos.
     * No exige tablas nuevas: reutiliza solicitudes_soporte y ventas.
     */
    public function pedidos(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $pagosMercadoPago = Schema::hasTable('pagos_mercadopago_productos')
            ? DB::table('pagos_mercadopago_productos')
                ->where('id_cliente', $cliente->id_cliente)
                ->where('estado', 'PAGADO')
                ->pluck('id_soporte')->map(fn ($id) => (int) $id)->all()
            : [];

        $solicitudes = SolicitudSoporte::query()
            ->where('id_cliente', $cliente->id_cliente)
            ->where('asunto', 'like', 'Pedido de producto #%')
            ->orderByDesc('fecha')
            ->limit(100)
            ->get()
            ->map(function (SolicitudSoporte $solicitud) use ($pagosMercadoPago) {
                $asunto = (string) $solicitud->asunto;
                $mensaje = (string) $solicitud->mensaje;
                preg_match('/^Pedido de producto #(\d+) - (.+)$/u', $asunto, $producto);
                preg_match('/Cantidad: (\d+)/u', $mensaje, $cantidad);
                preg_match('/Precio unitario: S\/ ([\d.]+)/u', $mensaje, $precio);
                preg_match('/Total referencial: S\/ ([\d.]+)/u', $mensaje, $total);
                preg_match('/Metodo de pago elegido: (Efectivo|Yape|Plin|Transferencia|Tarjeta|MercadoPago|Por definir)/u', $mensaje, $metodoElegido);
                // El pedido de carrito usa una línea por artículo, sin crear
                // ventas cobradas ni exponer pedidos de otros socios.
                preg_match_all('/^#(\d+) (.+?) · (\d+) x S\/ ([\d.]+) = S\/ ([\d.]+)$/mu',
                    $mensaje, $renglones, PREG_SET_ORDER);
                $items = array_map(fn ($r) => [
                    'id_producto' => (int) $r[1],
                    'nombre_producto' => $r[2],
                    'cantidad' => (int) $r[3],
                    'precio_unitario' => (float) $r[4],
                    'subtotal' => (float) $r[5],
                ], $renglones);

                return [
                    'id_pedido' => $solicitud->id_soporte,
                    'items' => $items,
                    'id_producto' => isset($producto[1]) && (int) $producto[1] > 0 ? (int) $producto[1] : null,
                    'producto' => $producto[2] ?? $asunto,
                    'cantidad' => isset($cantidad[1]) ? (int) $cantidad[1] : null,
                    'precio_unitario' => isset($precio[1]) ? (float) $precio[1] : null,
                    'total_referencial' => isset($total[1]) ? (float) $total[1] : null,
                    'metodo_pago' => $metodoElegido[1] ?? null,
                    'pago_confirmado' => in_array((int) $solicitud->id_soporte, $pagosMercadoPago, true),
                    'estado' => $solicitud->estado,
                    'fecha' => $solicitud->fecha,
                    'respuesta' => $solicitud->respuesta,
                ];
            })
            ->values();

        // El dashboard histórico registra ventas con socios.id. El portal usa
        // clientes.id_cliente. Se coteja exclusivamente el DNI del propio socio.
        $columnaClienteVenta = !Schema::hasTable('ventas') ? null
            : (Schema::hasColumn('ventas', 'id_cliente') ? 'id_cliente'
                : (Schema::hasColumn('ventas', 'cliente_id') ? 'cliente_id' : null));
        $socioId = null;
        if (Schema::hasTable('ventas') && Schema::hasColumn('ventas', 'socio_id')
            && Schema::hasTable('socios') && $cliente->dni) {
            $socioId = DB::table('socios')->where('dni', trim((string) $cliente->dni))->value('id');
        }
        $compras = collect();
        if ($columnaClienteVenta || $socioId) {
            $compras = Venta::with('detalles.producto')
                ->where(function ($query) use ($columnaClienteVenta, $cliente, $socioId) {
                    if ($columnaClienteVenta) {
                        $query->where($columnaClienteVenta, $cliente->id_cliente);
                    }
                    if ($socioId) {
                        if ($columnaClienteVenta) {
                            $query->orWhere('socio_id', $socioId);
                        } else {
                            $query->where('socio_id', $socioId);
                        }
                    }
                })
                ->orderByDesc('fecha_venta')->limit(100)->get();

            // Compras realizadas desde el dashboard antiguo usan detalle_ventas,
            // mientras que la caja nueva usa detalle_venta.
            if (Schema::hasTable('detalle_ventas') && Schema::hasColumn('detalle_ventas', 'venta_id')) {
                $compras = $compras->map(function ($venta) {
                    if ($venta->detalles->isNotEmpty()) return $venta;
                    $idLegacy = (int) ($venta->getAttribute('id') ?: $venta->id_venta);
                    $detalle = DB::table('detalle_ventas as d')
                        ->leftJoin('productos as p', 'p.id', '=', 'd.producto_id')
                        ->where('d.venta_id', $idLegacy)
                        ->select('d.cantidad', 'd.precio_unitario', 'd.subtotal', 'p.nombre')
                        ->get()->map(fn ($item) => [
                            'cantidad' => (int) $item->cantidad,
                            'precio_unitario' => (float) $item->precio_unitario,
                            'subtotal' => (float) $item->subtotal,
                            'producto' => ['nombre_producto' => $item->nombre ?: 'Producto'],
                        ]);
                    $venta->setRelation('detalles', $detalle);
                    return $venta;
                });
            }
        }

        return response()->json([
            'solicitudes' => $solicitudes,
            'compras' => $compras,
            'aviso_compras' => ($columnaClienteVenta || $socioId) ? null
                : 'No se encontraron ventas vinculadas a tu cuenta. Recepción puede registrar tu compra con tu identificación.',
        ]);
    }

    public function compras(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        return response()->json(
            Venta::with('detalles.producto')
                ->where('id_cliente', $cliente->id_cliente)
                ->orderByDesc('fecha_venta')
                ->get()
        );
    }

    public function productos(Request $request)
    {
        $this->clienteDelUsuario($request);

        // Si la base original contiene productos.id/categoria_id, el cliente
        // debe recibir exactamente las mismas fotos que el administrador.
        // No crear otra tabla, copiar registros ni usar imágenes de muestra.
        if (Schema::hasColumn('productos','id')
            && Schema::hasColumn('productos','categoria_id')
            && Schema::hasColumn('productos','codigo')
            && Schema::hasColumn('productos','nombre')) {
            $productos = app(GymSystemAdminController::class)->productos()->getData(true);
            return response()->json(
                collect($productos)
                    ->filter(fn ($p) => strcasecmp((string) ($p['estado'] ?? ''), 'Activo') === 0)
                    // Los registros de prueba no se pueden ofrecer como artículos verificables.
                    ->filter(fn ($p) => preg_match('/^producto\s+prueba(?:\s+\d+)?$/iu', trim((string) ($p['nombre_producto'] ?? $p['nombre'] ?? ''))) !== 1)
                    ->map(fn ($p) => [
                        'id_producto' => (int) ($p['id_producto'] ?? 0),
                        'codigo_producto' => (string) ($p['codigo_producto'] ?? ''),
                        'nombre_producto' => (string) ($p['nombre_producto'] ?? ''),
                        'descripcion' => $p['descripcion'] ?? null,
                        'foto' => $p['foto'] ?? null,
                        'precio_venta' => (float) ($p['precio_venta'] ?? 0),
                        'stock' => (int) ($p['stock'] ?? 0),
                        'unidad_medida' => $p['unidad_medida'] ?? 'Unidad',
                        'categoria' => $p['categoria'] ?? null,
                    ])->values()
            );
        }

        // Única fuente de productos: la base principal DB_DATABASE.
        // Inventario del administrador y portal del cliente comparten exactamente
        // la misma tabla productos y la misma tabla categorias.
        return response()->json(
            Producto::with('categoria')
                ->where('estado', 'Activo')
                // Mostrar la ficha y foto incluso cuando el producto se agote.
                // El stock determina disponibilidad, NO si el catálogo existe.
                ->orderBy('nombre_producto')
                ->get()
                ->filter(fn ($producto) => preg_match('/^producto\s+prueba(?:\s+\d+)?$/iu', trim((string) $producto->nombre_producto)) !== 1)
                ->map(fn ($producto) => [
                    'id_producto' => $producto->id_producto,
                    'codigo_producto' => $producto->codigo_producto,
                    'nombre_producto' => $producto->nombre_producto,
                    'descripcion' => $producto->descripcion,
                    'foto' => $producto->foto ?? null,
                    'precio_venta' => (float) $producto->precio_venta,
                    'stock' => (int) $producto->stock,
                    'unidad_medida' => $producto->unidad_medida,
                    'categoria' => $producto->categoria ? [
                        'id_categoria' => $producto->categoria->id_categoria,
                        'nombre_categoria' => $producto->categoria->nombre_categoria,
                    ] : null,
                ])
                ->values()
        );
    }

    /**
     * Pedido real para recoger en recepción: se registra en solicitudes_soporte,
     * visible para Administración > Atención al socio, sin cobrar ni descontar
     * inventario antes de que el personal confirme la entrega.
     * El precio y stock se revalidan en el servidor, nunca desde Angular.
     */
    public function solicitarProducto(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $datos = $request->validate([
            'id_producto' => 'required|integer|min:1',
            'cantidad' => 'required|integer|min:1|max:10',
            'metodo_pago' => 'nullable|string|in:Efectivo,Yape,Plin,Transferencia,MercadoPago',
            'numero_operacion' => 'nullable|string|max:80',
        ]);
        $producto = collect($this->productos($request)->getData(true))
            ->first(fn ($p) => (int) ($p['id_producto'] ?? 0) === (int) $datos['id_producto']);

        if (!$producto) {
            return response()->json(['mensaje' => 'Este producto ya no está disponible. Actualiza el catálogo.'], 422);
        }
        $cantidad = (int) $datos['cantidad'];
        $stock = (int) ($producto['stock'] ?? 0);
        $precio = (float) ($producto['precio_venta'] ?? 0);
        if ($stock < $cantidad || $precio <= 0) {
            return response()->json(['mensaje' => 'La cantidad supera el stock disponible o el producto no tiene precio válido.'], 422);
        }
        $id = (int) $producto['id_producto'];
        $nombre = (string) $producto['nombre_producto'];
        $total = round($precio * $cantidad, 2);
        $metodo = $datos['metodo_pago'] ?? 'Por definir';
        $referencia = trim((string) ($datos['numero_operacion'] ?? ''));
        $textoPago = 'Metodo de pago elegido: '.$metodo.'. '
            .($referencia !== '' ? 'Referencia indicada por socio (SIN VERIFICAR): '.$referencia.'. ' : '')
            .'Estado del cobro: PENDIENTE DE VERIFICACION. ';
        $solicitud = SolicitudSoporte::create([
            'id_cliente' => $cliente->id_cliente,
            'asunto' => mb_substr('Pedido de producto #'.$id.' - '.$nombre, 0, 150),
            'mensaje' => 'PEDIDO PARA RECEPCIÓN - Producto: '.$nombre.' (ID '.$id.'). '
                .'Cantidad: '.$cantidad.'. Precio unitario: S/ '.number_format($precio, 2, '.', '').'. '
                .'Total referencial: S/ '.number_format($total, 2, '.', '').'. '
                .$textoPago
                .'El socio solicita reservar la compra en recepción. '
                .'PENDIENTE de confirmación, cobro y entrega por el administrador. '
                .'No se ha cobrado ni descontado stock automáticamente.',
            'estado' => 'Pendiente',
            'fecha' => now(),
        ]);

        return response()->json([
            'mensaje' => 'Pedido enviado a recepción. El personal confirmará el pago y la entrega.',
            'id_pedido' => $solicitud->id_soporte,
            'estado' => 'Pendiente',
            'producto' => ['id_producto' => $id, 'nombre_producto' => $nombre],
            'cantidad' => $cantidad,
            'total_referencial' => $total,
            'metodo_pago' => $metodo,
            'pago_confirmado' => false,
            'boleta_electronica_emitida' => false,
        ], 201);
    }

    /**
     * Carrito del socio: una sola solicitud para recepción.
     * TODOS los precios y cupos de inventario se revalidan desde MySQL.
     * Este registro NO es una venta ni un pago aprobado.
     */
    public function solicitarCarrito(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $datos = $request->validate([
            'items' => 'required|array|min:1|max:15',
            'items.*.id_producto' => 'required|integer|min:1|distinct',
            'items.*.cantidad' => 'required|integer|min:1|max:10',
            'metodo_pago' => 'nullable|string|in:Efectivo,Yape,Plin,Transferencia,MercadoPago',
            'numero_operacion' => 'nullable|string|max:80',
        ]);

        return DB::transaction(function () use ($request, $cliente, $datos) {
            // Actualizar precios/stock desde servidor, nunca confiar en Angular.
            $catalogo = collect($this->productos($request)->getData(true))
                ->keyBy(fn ($p) => (int) ($p['id_producto'] ?? 0));
            $detalle = [];
            $total = 0.0;
            foreach ($datos['items'] as $item) {
                $id = (int) $item['id_producto'];
                $cantidad = (int) $item['cantidad'];
                $producto = $catalogo->get($id);
                if (!$producto) {
                    throw ValidationException::withMessages([
                        'items' => ['Uno de los productos ya no está publicado. Actualiza el carrito.'],
                    ]);
                }
                $stock = (int) ($producto['stock'] ?? 0);
                $precio = (float) ($producto['precio_venta'] ?? 0);
                if ($stock < $cantidad || $precio <= 0) {
                    throw ValidationException::withMessages([
                        'items' => ['No hay stock suficiente o precio válido para '.(string) ($producto['nombre_producto'] ?? 'un producto').'.'],
                    ]);
                }
                $subtotal = round($cantidad * $precio, 2);
                $total = round($total + $subtotal, 2);
                $detalle[] = [
                    'id_producto' => $id,
                    'nombre_producto' => (string) $producto['nombre_producto'],
                    'cantidad' => $cantidad,
                    'precio_unitario' => $precio,
                    'subtotal' => $subtotal,
                ];
            }

            $lineas = array_map(
                fn ($p) => '#'.$p['id_producto'].' '.$p['nombre_producto'].' · '
                    .$p['cantidad'].' x S/ '.number_format($p['precio_unitario'], 2, '.', '')
                    .' = S/ '.number_format($p['subtotal'], 2, '.', ''),
                $detalle
            );
            $metodo = $datos['metodo_pago'] ?? 'Por definir';
            $referencia = trim((string) ($datos['numero_operacion'] ?? ''));
            $textoPago = 'Metodo de pago elegido: '.$metodo.".\n"
                .($referencia !== '' ? 'Referencia indicada por socio (SIN VERIFICAR): '.$referencia.".\n" : '')
                .'Estado del cobro: PENDIENTE DE VERIFICACION.'."\n";
            $solicitud = SolicitudSoporte::create([
                'id_cliente' => $cliente->id_cliente,
                // Se mantiene el prefijo que consulta Mis pedidos y el dashboard de atención.
                'asunto' => 'Pedido de producto #0 - Carrito de '.count($detalle).' productos',
                'mensaje' => "PEDIDO DE CARRITO A RECEPCIÓN\n"
                    .implode("\n", $lineas)."\n"
                    .'Cantidad: '.array_sum(array_column($detalle, 'cantidad'))."\n"
                    .'Total referencial: S/ '.number_format($total, 2, '.', '')."\n"
                    .$textoPago
                    .'PENDIENTE de confirmación, cobro y entrega por recepción. '
                    .'No se ha cobrado ni descontado inventario automáticamente.',
                'estado' => 'Pendiente',
                'fecha' => now(),
            ]);

            return response()->json([
                'mensaje' => 'Carrito registrado en recepción. No se ha realizado ningún cobro.',
                'id_pedido' => $solicitud->id_soporte,
                'estado' => 'Pendiente',
                'items' => $detalle,
                'cantidad' => array_sum(array_column($detalle, 'cantidad')),
                'total_referencial' => $total,
                'metodo_pago' => $metodo,
                'pago_confirmado' => false,
                'boleta_electronica_emitida' => false,
            ], 201);
        });
    }

    public function entrenamientoCasa(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $plan = PlanEntrenamientoCasa::query()
            ->where('id_cliente', $cliente->id_cliente)
            ->where('activo', true)
            ->first();

        $membresia = ClienteMembresia::with('membresia')
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->whereDate('fecha_fin', '>=', today())
            ->orderByDesc('fecha_fin')
            ->first();

        $rutina = Rutina::with(['entrenador', 'detalles'])
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->where(function ($q) {
                $q->whereNull('fecha_fin')->orWhereDate('fecha_fin', '>=', today());
            })
            ->orderByDesc('fecha_inicio')
            ->first();

        return response()->json([
            'membresia' => $membresia,
            'rutina' => $rutina,
            'plan' => $plan,
            'sesion_activa' => SesionEntrenamientoCasa::with(['rutina', 'detalles.detalleRutina'])
                ->where('id_cliente', $cliente->id_cliente)
                ->whereIn('estado', ['EnCurso', 'Pausada'])
                ->orderByDesc('fecha')
                ->first(),
            'historial' => SesionEntrenamientoCasa::with(['rutina', 'detalles.detalleRutina'])
                ->where('id_cliente', $cliente->id_cliente)
                ->orderByDesc('fecha')
                ->limit(20)
                ->get(),
            'reglas' => [
                'requiere_membresia' => true,
                'requiere_rutina' => true,
                'mensaje' => 'El entrenamiento usa únicamente la rutina activa asignada por Mallqui Gym.',
            ],
        ]);
    }

    public function guardarPlanEntrenamiento(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $datos = $request->validate([
            'dias' => 'required|array|min:1|max:4',
            'dias.*' => ['required', 'string', Rule::in([
                'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo',
            ])],
            'zonas' => 'required|array|min:1|max:7',
            'zonas.*' => ['required', 'string', Rule::in([
                'piernas', 'gluteos', 'brazos', 'pecho', 'espalda', 'hombros', 'core',
            ])],
            'objetivo' => ['required', 'string', Rule::in(['fuerza', 'resistencia', 'movilidad'])],
        ]);

        $plan = PlanEntrenamientoCasa::updateOrCreate(
            ['id_cliente' => $cliente->id_cliente],
            [
                'dias' => array_values(array_unique($datos['dias'])),
                'zonas' => array_values(array_unique($datos['zonas'])),
                'objetivo' => $datos['objetivo'],
                'activo' => true,
            ]
        );

        return response()->json([
            'mensaje' => 'Plan semanal guardado correctamente.',
            'plan' => $plan->fresh(),
        ]);
    }

    public function iniciarSesionEntrenamientoCasa(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);
        $datos = $request->validate([
            'id_rutina' => 'required|integer|exists:rutinas,id_rutina',
        ]);

        $membresia = ClienteMembresia::query()
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->whereDate('fecha_fin', '>=', today())
            ->first();

        if (!$membresia) {
            return response()->json(['mensaje' => 'Necesitas una membresía vigente para iniciar un entrenamiento.'], 422);
        }

        $rutina = Rutina::with('detalles')
            ->where('id_rutina', $datos['id_rutina'])
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->where(function ($q) {
                $q->whereNull('fecha_fin')->orWhereDate('fecha_fin', '>=', today());
            })
            ->first();

        if (!$rutina || $rutina->detalles->isEmpty()) {
            return response()->json(['mensaje' => 'La rutina no está disponible o no tiene ejercicios.'], 422);
        }

        $sesion = SesionEntrenamientoCasa::with(['rutina', 'detalles.detalleRutina'])
            ->where('id_cliente', $cliente->id_cliente)
            ->where('id_rutina', $rutina->id_rutina)
            ->whereIn('estado', ['EnCurso', 'Pausada'])
            ->orderByDesc('fecha')
            ->first();

        if ($sesion) {
            return response()->json([
                'mensaje' => 'Se recuperó tu entrenamiento en curso.',
                'sesion' => $sesion,
            ]);
        }

        $sesion = DB::transaction(function () use ($cliente, $rutina) {
            $sesion = SesionEntrenamientoCasa::create([
                'id_cliente' => $cliente->id_cliente,
                'id_rutina' => $rutina->id_rutina,
                'zona' => 'rutina',
                'fecha' => now(),
                'duracion_segundos' => 0,
                'ejercicios_total' => $rutina->detalles->count(),
                'ejercicios_completados' => 0,
                'estado' => 'EnCurso',
            ]);

            foreach ($rutina->detalles as $detalle) {
                DetalleSesionEntrenamiento::create([
                    'id_sesion_casa' => $sesion->id_sesion_casa,
                    'id_detalle_rutina' => $detalle->id_detalle_rutina,
                    'series_realizadas' => 0,
                    'repeticiones_realizadas' => 0,
                    'peso_utilizado' => null,
                    'completado' => false,
                ]);
            }

            return $sesion;
        });

        return response()->json([
            'mensaje' => 'Entrenamiento iniciado y guardado.',
            'sesion' => $sesion->load(['rutina', 'detalles.detalleRutina']),
        ], 201);
    }

    public function actualizarSesionEntrenamientoCasa(Request $request, string $idSesion)
    {
        $cliente = $this->clienteDelUsuario($request);
        $datos = $request->validate([
            'duracion_segundos' => 'sometimes|integer|min:0|max:14400',
            'estado' => ['sometimes', Rule::in(['EnCurso', 'Pausada'])],
            'id_detalle_rutina' => 'sometimes|integer|exists:detalle_rutina,id_detalle_rutina',
            'series_realizadas' => 'sometimes|integer|min:0|max:30',
            'repeticiones_realizadas' => 'sometimes|integer|min:0|max:500',
            'peso_utilizado' => 'sometimes|nullable|numeric|min:0|max:1000',
            'completado' => 'sometimes|boolean',
        ]);

        $sesion = SesionEntrenamientoCasa::with('detalles')
            ->where('id_sesion_casa', $idSesion)
            ->where('id_cliente', $cliente->id_cliente)
            ->whereIn('estado', ['EnCurso', 'Pausada'])
            ->firstOrFail();

        DB::transaction(function () use ($sesion, $datos) {
            $sesionDatos = array_intersect_key($datos, array_flip(['duracion_segundos', 'estado']));
            if ($sesionDatos) $sesion->update($sesionDatos);

            if (!empty($datos['id_detalle_rutina'])) {
                $permitido = $sesion->rutina?->detalles()
                    ->where('id_detalle_rutina', $datos['id_detalle_rutina'])
                    ->exists();

                abort_unless($permitido, 422, 'El ejercicio no pertenece a la rutina de esta sesión.');

                $detalle = DetalleSesionEntrenamiento::firstOrNew([
                    'id_sesion_casa' => $sesion->id_sesion_casa,
                    'id_detalle_rutina' => $datos['id_detalle_rutina'],
                ]);

                foreach (['series_realizadas', 'repeticiones_realizadas', 'peso_utilizado', 'completado'] as $campo) {
                    if (array_key_exists($campo, $datos)) $detalle->{$campo} = $datos[$campo];
                }
                $detalle->save();

                $sesion->update([
                    'ejercicios_completados' => DetalleSesionEntrenamiento::where('id_sesion_casa', $sesion->id_sesion_casa)
                        ->where('completado', true)
                        ->count(),
                ]);
            }
        });

        return response()->json([
            'mensaje' => 'Progreso del entrenamiento guardado.',
            'sesion' => $sesion->fresh(['rutina', 'detalles.detalleRutina']),
        ]);
    }

    public function cancelarSesionEntrenamientoCasa(Request $request, string $idSesion)
    {
        $cliente = $this->clienteDelUsuario($request);
        $datos = $request->validate([
            'duracion_segundos' => 'nullable|integer|min:0|max:14400',
        ]);

        $sesion = SesionEntrenamientoCasa::query()
            ->where('id_sesion_casa', $idSesion)
            ->where('id_cliente', $cliente->id_cliente)
            ->whereIn('estado', ['EnCurso', 'Pausada'])
            ->firstOrFail();

        $sesion->update([
            'duracion_segundos' => $datos['duracion_segundos'] ?? $sesion->duracion_segundos,
            'estado' => 'Cancelada',
        ]);

        return response()->json([
            'mensaje' => 'Sesión cancelada y conservada en el historial.',
            'sesion' => $sesion->fresh(['rutina', 'detalles.detalleRutina']),
        ]);
    }

    public function registrarSesionEntrenamientoCasa(Request $request)
    {
        $cliente = $this->clienteDelUsuario($request);

        $datos = $request->validate([
            'id_sesion_casa' => 'nullable|integer|exists:sesiones_entrenamiento_casa,id_sesion_casa',
            'id_rutina' => 'required|integer|exists:rutinas,id_rutina',
            'duracion_segundos' => 'required|integer|min:1|max:14400',
            'ejercicios' => 'required|array|min:1|max:50',
            'ejercicios.*.id_detalle_rutina' => 'required|integer|distinct|exists:detalle_rutina,id_detalle_rutina',
            'ejercicios.*.series_realizadas' => 'required|integer|min:0|max:30',
            'ejercicios.*.repeticiones_realizadas' => 'required|integer|min:0|max:500',
            'ejercicios.*.peso_utilizado' => 'nullable|numeric|min:0|max:1000',
            'ejercicios.*.completado' => 'required|boolean',
        ]);

        $membresia = ClienteMembresia::query()
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->whereDate('fecha_fin', '>=', today())
            ->first();

        if (!$membresia) {
            return response()->json([
                'mensaje' => 'Necesitas una membresía vigente para guardar un entrenamiento.',
            ], 422);
        }

        $rutina = Rutina::with('detalles')
            ->where('id_rutina', $datos['id_rutina'])
            ->where('id_cliente', $cliente->id_cliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->where(function ($q) {
                $q->whereNull('fecha_fin')->orWhereDate('fecha_fin', '>=', today());
            })
            ->first();

        if (!$rutina) {
            return response()->json([
                'mensaje' => 'La rutina indicada no está activa o no pertenece a tu cuenta.',
            ], 422);
        }

        $idsPermitidos = $rutina->detalles->pluck('id_detalle_rutina')->map(fn ($id) => (int) $id)->all();
        $idsRecibidos = collect($datos['ejercicios'])->pluck('id_detalle_rutina')->map(fn ($id) => (int) $id)->all();

        if (array_diff($idsRecibidos, $idsPermitidos)) {
            return response()->json([
                'mensaje' => 'Uno o más ejercicios no pertenecen a la rutina asignada.',
            ], 422);
        }

        $completados = collect($datos['ejercicios'])->where('completado', true)->count();
        if ($completados < 1) {
            return response()->json([
                'mensaje' => 'Debes completar al menos un ejercicio antes de guardar la sesión.',
            ], 422);
        }

        $sesion = DB::transaction(function () use ($cliente, $rutina, $datos, $completados) {
            $sesion = !empty($datos['id_sesion_casa'])
                ? SesionEntrenamientoCasa::where('id_sesion_casa', $datos['id_sesion_casa'])
                    ->where('id_cliente', $cliente->id_cliente)
                    ->where('id_rutina', $rutina->id_rutina)
                    ->firstOrFail()
                : new SesionEntrenamientoCasa([
                    'id_cliente' => $cliente->id_cliente,
                    'id_rutina' => $rutina->id_rutina,
                    'zona' => 'rutina',
                    'fecha' => now(),
                ]);

            if ($sesion->estado === 'Cancelada') {
                abort(422, 'Una sesión cancelada no puede finalizarse.');
            }

            $sesion->fill([
                'duracion_segundos' => $datos['duracion_segundos'],
                'ejercicios_total' => count($datos['ejercicios']),
                'ejercicios_completados' => $completados,
                'estado' => $completados === count($datos['ejercicios']) ? 'Completada' : 'Parcial',
            ]);
            $sesion->save();

            foreach ($datos['ejercicios'] as $ejercicio) {
                DetalleSesionEntrenamiento::updateOrCreate(
                    [
                        'id_sesion_casa' => $sesion->id_sesion_casa,
                        'id_detalle_rutina' => $ejercicio['id_detalle_rutina'],
                    ],
                    [
                        'series_realizadas' => $ejercicio['series_realizadas'],
                        'repeticiones_realizadas' => $ejercicio['repeticiones_realizadas'],
                        'peso_utilizado' => $ejercicio['peso_utilizado'] ?? null,
                        'completado' => (bool) $ejercicio['completado'],
                    ]
                );
            }

            return $sesion;
        });

        return response()->json([
            'mensaje' => 'Entrenamiento registrado correctamente en tu progreso.',
            'sesion' => $sesion->load(['rutina', 'detalles.detalleRutina']),
        ], 201);
    }

    private function clienteDelUsuario(Request $request): Cliente
    {
        $usuario = $request->user();

        $cliente = $usuario?->id_cliente
            ? Cliente::find($usuario->id_cliente)
            : null;

        // Compatibilidad con cuentas creadas antes de la relación directa.
        if (!$cliente && $usuario?->dni) {
            $cliente = Cliente::where('dni', trim((string) $usuario->dni))->first();
        }

        if (!$cliente) {
            throw new NotFoundHttpException('No se encontró el cliente asociado a tu cuenta.');
        }

        if (mb_strtolower((string) $cliente->estado) !== 'activo') {
            abort(403, 'El cliente se encuentra inactivo.');
        }

        return $cliente;
    }

    private function membresiaActual(int $idCliente): ?ClienteMembresia
    {
        ClienteMembresia::query()
            ->where('id_cliente', $idCliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_fin', '<', today())
            ->update(['estado' => 'Vencido']);

        return ClienteMembresia::with('membresia')
            ->where('id_cliente', $idCliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '<=', today())
            ->whereDate('fecha_fin', '>=', today())
            ->orderByDesc('fecha_fin')
            ->first();
    }

    private function membresiaProxima(int $idCliente): ?ClienteMembresia
    {
        return ClienteMembresia::with(['membresia', 'pagos'])
            ->where('id_cliente', $idCliente)
            ->where('estado', 'Activo')
            ->whereDate('fecha_inicio', '>', today())
            ->orderBy('fecha_inicio')
            ->first();
    }
}

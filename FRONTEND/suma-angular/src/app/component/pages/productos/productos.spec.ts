import { of } from 'rxjs';
import { ProductosComponent } from './productos';
import { Producto } from '../../../models/producto';

describe('Semana 05 EFSRT - fotografía del producto', () => {
  let component: ProductosComponent;
  let productosApi: jasmine.SpyObj<any>;

  beforeEach(() => {
    productosApi = jasmine.createSpyObj('ProductoService', ['guardar','actualizar','buscar','ajustarStock','listar','eliminar','diagnosticoFotos','completarFotosIniciales']);
    productosApi.listar.and.returnValue(of([]));
    productosApi.diagnosticoFotos.and.returnValue(of({
      base_datos:'gym_system', esquema:'laravel', total_productos:0,
      fotos_guardadas_en_mysql:0, sin_foto:0, referencias_antiguas:0,
      pendientes:[], nota:'Comprobación de prueba'
    }));
    component = new ProductosComponent(productosApi as any, {} as any, {} as any, {} as any);
  });

  it('muestra el inventario por defecto y abre el formulario solo cuando se solicita', () => {
    expect(component.formularioVisible).toBeFalse();

    spyOn(window, 'scrollTo').and.stub();
    component.mostrarFormularioNuevo();
    expect(component.formularioVisible).toBeTrue();
    expect(component.editando).toBeFalse();

    component.limpiarFormulario();
    expect(component.formularioVisible).toBeFalse();

    const producto: Producto = {
      id_producto: 18, id_categoria: 1, codigo_producto: 'GYM-18',
      nombre_producto: 'Shaker', foto: null, precio_compra: 8,
      precio_venta: 20, stock: 3, stock_minimo: 1,
      unidad_medida: 'Unidad', estado: 'Activo'
    };
    component.editar(producto);
    expect(component.formularioVisible).toBeTrue();
    expect(component.editando).toBeTrue();
    expect(component.producto.id_producto).toBe(18);
    component.limpiarFormulario();
    expect(component.formularioVisible).toBeFalse();
  });

  it('permite escribir y guardar una cantidad distinta a la mostrada en el catálogo', () => {
    const articulo: Producto = {
      id_producto: 49, id_categoria: 1, codigo_producto: 'PROD-049',
      nombre_producto: 'Colágeno', foto: null, precio_compra: 20,
      precio_venta: 40, stock: 96, stock_minimo: 5,
      unidad_medida: 'Unidad', estado: 'Activo'
    };
    component.editar(articulo);
    expect(component.stockEditable).toBe(96);
    component.stockEditable = 101;
    productosApi.actualizar.and.returnValue(of({...articulo}));
    productosApi.buscar.and.returnValue(of({...articulo}));
    productosApi.ajustarStock.and.returnValue(of({mensaje:'Ajuste registrado',stock:101}));
    component.actualizar();
    expect(productosApi.ajustarStock).toHaveBeenCalledWith(jasmine.objectContaining({
      id_producto:49,tipo:'Entrada',cantidad:5
    }));
    expect(productosApi.actualizar).toHaveBeenCalledWith(49,
      jasmine.objectContaining({stock_minimo:5}));
    expect(component.guardando).toBeFalse();
  });

  it('registra una Salida al reducir unidades y permite dejar el stock en cero', () => {
    const articulo: Producto = {
      id_producto: 50, id_categoria: 1, codigo_producto: 'PROD-050',
      nombre_producto: 'Guantes', foto: null, precio_compra: 20,
      precio_venta: 40, stock: 35, stock_minimo: 5,
      unidad_medida: 'Unidad', estado: 'Activo'
    };
    component.editar(articulo);
    component.stockEditable = 0;
    productosApi.actualizar.and.returnValue(of({...articulo}));
    productosApi.buscar.and.returnValue(of({...articulo}));
    productosApi.ajustarStock.and.returnValue(of({mensaje:'Ajuste registrado',stock:0}));
    component.actualizar();
    expect(productosApi.ajustarStock).toHaveBeenCalledWith(jasmine.objectContaining({
      id_producto:50,tipo:'Salida',cantidad:35
    }));
  });

  it('impide guardar cantidades negativas o fraccionarias', () => {
    const articulo: Producto = {
      id_producto: 51, id_categoria: 1, codigo_producto: 'PROD-051',
      nombre_producto: 'Proteína', foto: null, precio_compra: 20,
      precio_venta: 40, stock: 30, stock_minimo: 5,
      unidad_medida: 'Unidad', estado: 'Activo'
    };
    component.editar(articulo);
    component.stockEditable = -1;
    component.actualizar();
    expect(productosApi.actualizar).not.toHaveBeenCalled();
    component.stockEditable = 2.5;
    component.actualizar();
    expect(productosApi.actualizar).not.toHaveBeenCalled();
  });

  it('no modifica la unidad numérica registrada al editar el producto', () => {
    const anterior: Producto = {
      id_producto: 44, id_categoria: 1, codigo_producto: 'PROD-044',
      nombre_producto: 'Guantes', foto: null, precio_compra: 12,
      precio_venta: 25, stock: 5, stock_minimo: 1,
      unidad_medida: '18', estado: 'Activo'
    };
    component.editar(anterior);
    productosApi.actualizar.and.callFake((_id: number, datos: Partial<Producto>) =>
      of({ ...anterior, ...datos }));
    component.actualizar();
    expect(productosApi.actualizar).toHaveBeenCalledWith(44,
      jasmine.objectContaining({ unidad_medida: '18', precio_venta: 25 }));
  });

  it('conserva la unidad antigua y usa el valor predeterminado al crear', () => {
    const anterior: Producto = {
      id_producto: 45, id_categoria: 1, codigo_producto: 'PROD-045',
      nombre_producto: 'Proteína', foto: null, precio_compra: 10,
      precio_venta: 30, stock: 4, stock_minimo: 1,
      unidad_medida: 'Unidad', estado: 'Activo'
    };
    component.editar(anterior);
    productosApi.actualizar.and.callFake((_id: number, datos: Partial<Producto>) =>
      of({ ...anterior, ...datos }));
    component.actualizar();
    expect(productosApi.actualizar).toHaveBeenCalledWith(45,
      jasmine.objectContaining({ unidad_medida: 'Unidad' }));
    component.mostrarFormularioNuevo();
    expect(component.producto.unidad_medida).toBe('Unidad');
  });

  it('cierra el modal al cancelar, pero evita perder datos durante un guardado', () => {
    component.mostrarFormularioNuevo();
    expect(component.formularioVisible).toBeTrue();
    component.guardando = true;
    component.cerrarFormulario();
    expect(component.formularioVisible).toBeTrue();
    component.guardando = false;
    component.cerrarFormulario();
    expect(component.formularioVisible).toBeFalse();
  });

  it('muestra en Editar la misma foto del catálogo aunque MySQL tenga una referencia antigua', () => {
    const item: Producto = {
      id_producto:10, id_categoria:1, codigo_producto:'MG-RV-10',
      nombre_producto:'Suplemento', precio_compra:8, precio_venta:20,
      stock:5, stock_minimo:1, unidad_medida:'Unidad', estado:'Activo',
      foto:'https://ejemplo.invalid/imagen-anticuada.jpg'
    };
    component.editar(item);
    expect(component.fotoFormularioVista).toBe(component.fotoGaleriaUsuario(item));
    expect(component.fotoFormularioVista).toContain('/assets/mallqui/marcas-reales/');
    expect(component.producto.foto).toBe(item.foto);

    const nueva='data:image/png;base64,AA==';
    component.producto.foto=nueva;
    component.fotoNuevaFormulario=true;
    expect(component.fotoFormularioVista).toBe(nueva);

    component.quitarImagen();
    expect(component.fotoFormularioVista).toBe('');
    component.limpiarFormulario();
    expect(component.fotoFormularioQuitada).toBeFalse();
  });

  it('muestra solo fotos de productos y permite asignarlas de forma explícita', () => {
    const nombres=component.fotosProductosMallqui.map(f => f.descripcion);
    const archivos=component.fotosProductosMallqui.map(f => f.archivo);
    expect(nombres.some(nombre => nombre.includes('Creatine Monohydrate'))).toBeTrue();
    expect(nombres.some(nombre => nombre.includes('BCAA 6000'))).toBeTrue();
    expect(nombres.some(nombre => nombre.includes('HD Blueberry'))).toBeTrue();
    expect(nombres.some(nombre => nombre.includes('Correas para pesas AN USA'))).toBeTrue();
    expect(archivos).toContain('foto-12.jpg');
    expect(archivos).not.toContain('foto-18.jpg');
    expect(archivos).not.toContain('foto-23.jpg');

    const producto={...component.producto,id_producto:5,nombre_producto:'Producto Prueba 5'};
    component.abrirGaleriaProducto(producto);
    expect(component.galeriaProducto).toEqual(producto);
    component.cerrarGaleriaProducto();
    expect(component.galeriaProducto).toBeNull();
    expect(productosApi.actualizar).not.toHaveBeenCalled();
  });

  it('consultar productos de prueba no modifica nombres, categorías, fotos ni stock', () => {
    const ejemplo: Producto = {
      id_producto: 10, id_categoria: 1, codigo_producto:'PROD-0010',
      nombre_producto:'Producto Prueba 10', precio_compra:4, precio_venta:20,
      stock:5, stock_minimo:1, unidad_medida:'Unidad', estado:'Activo', foto:null
    };
    productosApi.listar.and.returnValue(of([ejemplo]));

    component.listar();

    expect(productosApi.listar).toHaveBeenCalledTimes(1);
    expect(productosApi.completarFotosIniciales).not.toHaveBeenCalled();
    expect(component.productos[0]).toEqual(ejemplo);
    expect(component.productos[0].nombre_producto).toBe('Producto Prueba 10');
    expect(component.productos[0].foto).toBeNull();
  });

  it('no altera al abrir productos que tenían nombres históricos o fotos existentes', () => {
    const anterior: Producto = {
      id_producto:4, id_categoria:2, codigo_producto:'PROD-004',
      nombre_producto:'Shaker azul', precio_compra:10, precio_venta:34,
      stock:86, stock_minimo:1, unidad_medida:'Unidad', estado:'Activo',
      foto:'data:image/jpeg;base64,AA=='
    };
    productosApi.listar.and.returnValue(of([anterior]));

    component.listar();

    expect(productosApi.completarFotosIniciales).not.toHaveBeenCalled();
    expect(productosApi.listar).toHaveBeenCalledTimes(1);
    expect(component.productos[0]).toEqual(anterior);
  });

  it('impide guardar el producto antes de que termine de procesarse la imagen', () => {
    component.procesandoImagen = true;
    component.guardar();

    expect(productosApi.guardar).not.toHaveBeenCalled();
    expect(component.error).toContain('fotografía todavía se está preparando');
  });

  it('envía y confirma la misma foto al guardar, luego refresca el inventario', () => {
    const foto = 'data:image/webp;base64,AA==';
    component.producto = {
      id_categoria: 1, codigo_producto: 'SEM-5', nombre_producto: 'Producto con foto',
      foto, precio_compra: 10, precio_venta: 20, stock: 0,
      stock_minimo: 1, unidad_medida: 'Unidad', estado: 'Activo'
    };
    productosApi.guardar.and.callFake((producto: Producto) => of({ ...producto, id_producto: 18 }));

    component.guardar();

    expect(productosApi.guardar).toHaveBeenCalledWith(jasmine.objectContaining({ foto }));
    expect(component.mensaje).toContain('fotografía guardados correctamente');
    expect(component.error).toBe('');
    expect(productosApi.listar).toHaveBeenCalled();
    expect(component.guardando).toBeFalse();
  });

  it('actualiza la imagen de un producto existente sin modificar su stock', () => {
    const foto = 'data:image/png;base64,AA==';
    component.producto = {
      id_producto: 21, id_categoria: 1, codigo_producto: 'SEM-6',
      nombre_producto: 'Producto editable', foto,
      precio_compra: 10, precio_venta: 30, stock: 7,
      stock_minimo: 1, unidad_medida: 'Unidad', estado: 'Activo'
    };
    component.editar(component.producto);
    productosApi.actualizar.and.callFake((_id: number, producto: Partial<Producto>) =>
      of({ ...component.producto, ...producto }));

    component.actualizar();

    expect(productosApi.actualizar).toHaveBeenCalledWith(21,
      jasmine.objectContaining({ foto, precio_venta: 30 }));
    expect(component.mensaje).toContain('fotografía actualizados correctamente');
    expect(component.editando).toBeFalse();
  });

  it('no permite dos registros simultáneos mientras la API guarda', () => {
    component.guardando = true;
    component.guardar();
    expect(productosApi.guardar).not.toHaveBeenCalled();
  });

  it('avisa si el backend registra el producto pero no devuelve la fotografía', () => {
    component.producto.foto = 'data:image/png;base64,AA==';
    productosApi.guardar.and.returnValue(of({
      ...component.producto, id_producto: 15, foto: null
    }));

    component.guardar();

    expect(component.error).toContain('no se confirmó su fotografía');
    expect(component.mensaje).toBe('');
  });
});

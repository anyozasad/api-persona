import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Producto } from '../../../models/producto';
import { Categoria } from '../../../models/categoria';
import { ProductoService, DiagnosticoFotosProducto } from '../../../core/services/producto.service';
import { CategoriaService } from '../../../core/services/categoria.service';
import { AuthService } from '../../../auth.service';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './productos.html',
  styleUrl: './productos.css'
})
export class ProductosComponent implements OnInit {
  @Output() productosActualizados = new EventEmitter<void>();
  productos: Producto[] = [];
  diagnosticoFotos: DiagnosticoFotosProducto | null = null;
  errorDiagnostico = '';
  categorias: Categoria[] = [];
  editando = false;
  formularioVisible = false;
  stockEditable: number | null = null;
  private stockAlAbrirFormulario = 0;
  fotoNuevaFormulario = false;
  fotoFormularioQuitada = false;
  cargando = false;
  sincronizando = false;
  mensaje = '';
  error = '';
  busqueda = '';
  categoriaGaleria = 'Todas';
  ordenGaleria: 'disponibilidad'|'precio-asc'|'precio-desc'|'nombre' = 'disponibilidad';
  procesandoImagen = false;
  guardando = false;
  fotoCargandoId: number | null = null;
  galeriaProducto: Producto | null = null;
  // Fotografías originales aportadas por el gimnasio. Solo aparecen productos
  // identificables; no se mezclan fotos del entrenador ni de máquinas.
  readonly fotosProductosMallqui = [
    { archivo: 'foto-09.jpg', descripcion: 'UN NOXRAGE · Fruit Punch' },
    { archivo: 'foto-11.jpg', descripcion: 'Correas para pesas AN USA · Azul' },
    { archivo: 'foto-12.jpg', descripcion: 'Level Pro Creatine Monohydrate · 250 g' },
    { archivo: 'foto-13.jpg', descripcion: 'Shaker UN 20 años · Blanco' },
    { archivo: 'foto-14.jpg', descripcion: 'HD Blueberry · Bebida energética 135 ml' },
    { archivo: 'foto-15.jpg', descripcion: 'Universe Nutrition BIGM · Vainilla 2 kg' },
    { archivo: 'foto-16.jpg', descripcion: 'Universe Nutrition BCAA 6000 · Fruit Punch' },
    { archivo: 'foto-17.jpg', descripcion: 'Universe Nutrition Collagen Pro · Fruit Punch' },
    { archivo: 'foto-29.jpg', descripcion: 'UN NOXRAGE · Citrus Punch' },
    { archivo: 'foto-31.jpg', descripcion: 'BIGM Vainilla · Otra fotografía del mismo producto' },
    { archivo: 'foto-33.jpg', descripcion: 'AN Pro Mass XL · Sobre 60 g' },
  ];

  private imagenSolicitud = 0;
  producto: Producto = this.productoVacio();

  constructor(
    private productoService: ProductoService,
    private categoriaService: CategoriaService,
    public auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.listarCategorias();
    this.listar();
  }

  listar(limpiarError = true, silencioso = false): void {
    if (this.sincronizando) return;
    this.sincronizando = true;
    if (!silencioso) this.cargando = true;
    if (limpiarError) this.error = '';
    this.productoService.listar().subscribe({
      next: d => {
        this.sincronizando = false;
        this.cargando = false;
        if (!Array.isArray(d)) {
          this.error = 'El servidor devolvió un catálogo inválido. Se conservan los datos de la consulta anterior.';
          return;
        }
        this.productos = d;
        this.cargarDiagnosticoFotos();

        // Consultar inventario y fotos debe ser de solo lectura.
        // Una coincidencia con productos de prueba no autoriza editar nombres,
        // categorías ni imágenes sin una acción explícita del administrador.
      },
      error: e => {
        this.sincronizando = false;
        this.cargando = false;
        this.diagnosticoFotos = null;
        this.error = this.mensajeError(e, 'No se pudieron obtener los productos. Comprueba la conexión con Laravel y la base MySQL.');
      }
    });
  }

  listarCategorias(): void {
    this.categoriaService.listar().subscribe({
      next: d => {
        this.categorias = d.filter(c => c.estado === 'Activo');
        if (!this.producto.id_categoria && this.categorias.length) {
          this.producto.id_categoria = this.categorias[0].id_categoria;
        }
      },
      error: e => this.error = this.mensajeError(e, 'No se pudieron cargar las categorías.')
    });
  }

  cargarDiagnosticoFotos(): void {
    this.productoService.diagnosticoFotos().subscribe({
      next: datos => { this.diagnosticoFotos = datos; this.errorDiagnostico = ''; },
      error: () => {
        this.diagnosticoFotos = null;
        this.errorDiagnostico = 'No se pudo comprobar qué fotos están guardadas en MySQL.';
      }
    });
  }

  /** No mostrar enlaces antiguos como imágenes rotas en el panel. */
  fotoVisible(foto?: string | null): boolean {
    const valor = String(foto || '').trim();
    return /^data:image\/(?:png|jpe?g|webp);base64,/i.test(valor) ||
      /^\/?assets\/mallqui\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp)$/i.test(valor);
  }

  get productosSinFoto(): number {
    return this.productos.filter(p => !this.fotoVisible(p.foto)).length;
  }

  guardar(): void {
    if (this.guardando) return;
    if (this.procesandoImagen) {
      this.error = 'La fotografía todavía se está preparando. Guarda el producto cuando termine.';
      return;
    }
    this.mensaje = '';
    this.error = '';
    this.guardando = true;
    const fotoEsperada = this.producto.foto;
    // Conservar el valor requerido por MySQL sin mostrar una casilla duplicada.
    this.productoService.guardar(this.producto).subscribe({
      next: registrado => {
        this.guardando = false;
        if (fotoEsperada && registrado.foto !== fotoEsperada) {
          this.error = 'Se registró el producto, pero no se confirmó su fotografía. Revisa el producto en el inventario.';
        } else {
          this.mensaje = fotoEsperada
            ? 'Producto y fotografía guardados correctamente en MySQL.'
            : 'Producto registrado correctamente.';
        }
        this.productosActualizados.emit();
        this.limpiarFormulario();
        // No borrar la advertencia si el backend no confirmó la fotografía.
        this.listar(false);
      },
      error: e => {
        this.guardando = false;
        this.error = this.mensajeError(e, 'No se pudo registrar el producto.');
      }
    });
  }

  mostrarFormularioNuevo(): void {
    this.limpiarFormulario();
    this.formularioVisible = true;
    this.llevarAlFormulario();
  }

  editar(p: Producto): void {
    // Anular lecturas de imágenes anteriores para no asignarlas a otro producto.
    this.imagenSolicitud++;
    this.procesandoImagen = false;
    this.producto = { ...p };
    this.stockAlAbrirFormulario = Number(p.stock || 0);
    this.stockEditable = this.stockAlAbrirFormulario;
    this.fotoNuevaFormulario = false;
    this.fotoFormularioQuitada = false;
    this.editando = true;
    this.formularioVisible = true;
    this.llevarAlFormulario();
  }

  /** El modal se abre centrado sin desplazar ni ocultar el catálogo de Productos. */
  private llevarAlFormulario(): void {
    if (typeof document === 'undefined') return;
    setTimeout(() => {
      document.getElementById('mallqui-formulario-producto')
        ?.querySelector<HTMLInputElement | HTMLSelectElement>(this.editando ? 'input[name="codigo_producto"]' : 'select[name="id_categoria"]')
        ?.focus({ preventScroll: true });
    }, 0);
  }

  cerrarFormulario(): void {
    if (this.guardando || this.procesandoImagen) return;
    this.limpiarFormulario();
  }

  actualizar(): void {
    if (!this.producto.id_producto || this.guardando) return;
    if (this.procesandoImagen) {
      this.error = 'La fotografía todavía se está preparando. Guarda los cambios cuando termine.';
      return;
    }
    // La cifra visible corresponde al inventario real, no al mínimo de alerta.
    const stockDeseado = this.stockEditable;
    if (stockDeseado === null || !Number.isSafeInteger(stockDeseado) || stockDeseado < 0) {
      this.error = 'Escribe una cantidad válida de unidades (0 o un número entero positivo).';
      return;
    }

    const id = this.producto.id_producto;
    const cambioDeExistencias = stockDeseado !== this.stockAlAbrirFormulario;
    this.guardando = true;
    this.mensaje = '';
    this.error = '';
    const datos: Partial<Producto> = {
      id_categoria: this.producto.id_categoria,
      codigo_producto: this.producto.codigo_producto,
      nombre_producto: this.producto.nombre_producto,
      descripcion: this.producto.descripcion,
      foto: this.producto.foto ?? null,
      precio_compra: this.producto.precio_compra,
      precio_venta: this.producto.precio_venta,
      // Preservar el umbral de alerta: no confundirlo con el stock del catálogo.
      stock_minimo: this.producto.stock_minimo,
      unidad_medida: this.producto.unidad_medida,
      estado: this.producto.estado
    };

    const finalizar = (actualizado: Producto): void => {
      this.guardando = false;
      if (datos.foto && actualizado.foto !== datos.foto) {
        this.error = 'Se guardaron los datos, pero el servidor no confirmó la fotografía. Verifica el registro.';
      } else {
        this.mensaje = cambioDeExistencias
          ? 'Producto y cantidad del catálogo actualizados correctamente.'
          : (datos.foto ? 'Producto y fotografía actualizados correctamente en MySQL.' : 'Producto actualizado correctamente.');
      }
      this.productosActualizados.emit();
      this.limpiarFormulario();
      this.listar(false);
    };

    const mostrarFalloStock = (e: any): void => {
      this.guardando = false;
      this.error = 'Los datos del producto se actualizaron, pero NO se pudo cambiar el stock. ' +
        this.mensajeError(e, 'Revisa la cantidad y vuelve a intentarlo.');
      this.productosActualizados.emit();
      this.listar(false);
    };

    this.productoService.actualizar(id, datos).subscribe({
      next: actualizado => {
        if (!cambioDeExistencias) {
          finalizar(actualizado);
          return;
        }
        // Leer el inventario real otra vez antes de calcular un ajuste.
        this.productoService.buscar(id).subscribe({
          next: actual => {
            const stockActual = Number(actual.stock);
            if (!Number.isSafeInteger(stockActual) || stockActual < 0) {
              mostrarFalloStock({error:{message:'El servidor devolvió una cantidad no válida.'}});
              return;
            }
            const diferencia = stockDeseado - stockActual;
            if (diferencia === 0) {
              finalizar(actualizado);
              return;
            }
            this.productoService.ajustarStock({
              id_producto: id,
              tipo: diferencia > 0 ? 'Entrada' : 'Salida',
              cantidad: Math.abs(diferencia),
              motivo: 'Corrección manual de existencias desde Editar producto'
            }).subscribe({
              next: () => finalizar(actualizado),
              error: mostrarFalloStock
            });
          },
          error: mostrarFalloStock
        });
      },
      error: e => {
        this.guardando = false;
        this.error = this.mensajeError(e, 'No se pudo actualizar el producto.');
      }
    });
  }

  eliminar(id: number): void {
    if (!confirm('¿Deseas desactivar este producto?')) return;
    this.productoService.eliminar(id).subscribe({
      next: r => { this.mensaje = r.mensaje; this.productosActualizados.emit(); this.listar(false); },
      error: e => this.error = this.mensajeError(e, 'No se pudo desactivar el producto.')
    });
  }

  get totalProductos(): number {
    return this.productos.length;
  }

  get productosActivos(): number {
    return this.productos.filter(p => String(p.estado).toLowerCase() === 'activo').length;
  }

  get productosStockBajo(): number {
    return this.productos.filter(p => this.esStockBajo(p)).length;
  }

  get valorInventario(): number {
    return this.productos.reduce((total, p) => total + (Number(p.stock || 0) * Number(p.precio_compra || 0)), 0);
  }

  /** Los filtros de Administración equivalen a los que usa Usuario.
   * El inventario conserva todos los registros reales de MySQL. */
  private textoFiltroCatalogo(valor:any):string {
    return String(valor??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .toLocaleLowerCase('es').trim();
  }

  categoriaVisibleCatalogo(p:Producto):string {
    const relacion=String(p.categoria?.nombre_categoria||'').trim();
    if(relacion)return relacion;
    return this.categorias.find(c=>Number(c.id_categoria)===Number(p.id_categoria))?.nombre_categoria || 'Sin categoría';
  }

  get categoriasGaleria():string[] {
    return [...new Set(this.productos
      .filter(p=>!/^producto\s+prueba(?:\s+\d+)?$/i.test(String(p.nombre_producto||'').trim()))
      .map(p=>this.categoriaVisibleCatalogo(p)))]
      .sort((x,y)=>x.localeCompare(y,'es'));
  }

  get productosFiltrados(): Producto[] {
    const q=this.textoFiltroCatalogo(this.busqueda);
    const filtrados=this.productos.filter(p=>{
      const categoria=this.categoriaVisibleCatalogo(p);
      const validoBusqueda=!q || [p.nombre_producto,p.codigo_producto,p.descripcion,categoria]
        .some(s=>this.textoFiltroCatalogo(s).includes(q));
      return validoBusqueda &&
        (this.categoriaGaleria==='Todas' || categoria===this.categoriaGaleria);
    });
    return filtrados.sort((a,b)=>{
      if(this.ordenGaleria==='precio-asc')return Number(a.precio_venta)-Number(b.precio_venta);
      if(this.ordenGaleria==='precio-desc')return Number(b.precio_venta)-Number(a.precio_venta);
      if(this.ordenGaleria==='nombre')return String(a.nombre_producto||'').localeCompare(String(b.nombre_producto||''),'es');
      return Number(Number(b.stock)>0 && Number(b.precio_venta)>0) -
             Number(Number(a.stock)>0 && Number(a.precio_venta)>0);
    });
  }

  get productosGaleria():Producto[] {
    return this.productosFiltrados.filter(p=>
      !p.estado || String(p.estado).toLowerCase()==='activo')
      .filter(p=>!/^producto\s+prueba(?:\s+\d+)?$/i.test(String(p.nombre_producto||'').trim()));
  }

  trackProductoGaleria(_index:number,p:Producto):number { return Number(p.id_producto||0); }

  /** Reutilizar los mismos archivos fotográficos que muestra el portal Usuario,
   * sin asignar imágenes ficticias ni modificar imágenes almacenadas en MySQL. */
  fotoGaleriaUsuario(p:Producto):string {
    const codigo=String(p.codigo_producto||'').trim().toUpperCase();
    if(/^MG-RV-\d{2}$/.test(codigo)){
      const numero=Number(codigo.slice(-2));
      const extensiones=['jpg','png','jpg','jpeg','jpg','jpg','jpg','jpg','jpg','jpg',
        'jpg','jpg','jpg','jpg','jpg','png','jpg','jpg','jpg','jpg','jpg','png',
        'jpg','jpg','jpg','jpg','png','png','png','jpg'];
      if(numero>=1&&numero<=extensiones.length)
        return '/assets/mallqui/marcas-reales/'+codigo.toLowerCase()+'.'+extensiones[numero-1];
    }
    const nombre=this.textoFiltroCatalogo(p.nombre_producto).replace(/\s+/g,' ');
    const conocidos:Record<string,string>={
      'level pro creatine monohydrate 250 g':'level-pro-creatine',
      'shaker un 20 anos - blanco':'shaker-un-blanco',
      'universe nutrition bcaa 6000 - fruit punch':'un-bcaa-6000',
      'hd blueberry 135 ml - bebida energetica':'hd-blueberry-135',
      'universe nutrition bigm vainilla 2 kg':'un-bigm-vainilla',
      'universe nutrition collagen pro - fruit punch':'un-collagen-pro',
      'universe nutrition noxrage - fruit punch':'un-noxrage-fruit-punch',
      'an pro mass xl - sobre 60 g':'an-pro-mass-xl',
      'correas para pesas an usa - azul':'an-usa-correas-azul',
      'universe nutrition noxrage - citrus punch':'un-noxrage-citrus-punch'
    };
    const estudio=conocidos[nombre];
    if(estudio)return '/assets/mallqui/productos-ia/'+estudio+'-studio-v2.png';
    return this.fotoVisible(p.foto) ? String(p.foto) : '/assets/mallqui/producto-sin-imagen.svg';
  }

  /** Muestra en Editar la fotografía real que YA aparece en el catálogo.
   * No cambia el campo foto de MySQL salvo que el administrador suba otra imagen. */
  get fotoFormularioVista():string {
    if(this.fotoFormularioQuitada)return '';
    if(this.fotoNuevaFormulario && this.fotoVisible(this.producto.foto))
      return String(this.producto.foto);
    if(this.editando){
      const imagenCatalogo=this.fotoGaleriaUsuario(this.producto);
      if(imagenCatalogo!=='/assets/mallqui/producto-sin-imagen.svg')
        return imagenCatalogo;
    }
    return this.fotoVisible(this.producto.foto) ? String(this.producto.foto) : '';
  }

  fotoFormularioError(e:Event):void {
    this.fotoGaleriaError(e,this.producto);
  }

  fotoGaleriaError(e:Event,p:Producto):void{
    const img=e.target as HTMLImageElement|null;
    if(!img)return;
    const fotoReal=this.fotoVisible(p.foto) ? String(p.foto) : '';
    if(img.dataset['respaldo']!=='1' && fotoReal && img.src!==fotoReal){
      img.dataset['respaldo']='1';img.src=fotoReal;return;
    }
    img.onerror=null;
    img.src='/assets/mallqui/producto-sin-imagen.svg';
  }

  esStockBajo(p: Producto): boolean {
    const stock = Number(p.stock || 0);
    const minimo = Number(p.stock_minimo || 0);
    return minimo > 0 && stock <= minimo;
  }

  inicialProducto(nombre?: string): string {
    return String(nombre || 'P').trim().charAt(0).toUpperCase() || 'P';
  }

  abrirGaleriaProducto(item: Producto): void {
    this.error = '';
    this.galeriaProducto = item;
  }

  cerrarGaleriaProducto(): void {
    if (this.fotoCargandoId === null) this.galeriaProducto = null;
  }

  editarDesdeGaleria(item: Producto): void {
    if (this.fotoCargandoId !== null) return;
    this.galeriaProducto = null;
    this.editar(item);
  }

  /**
   * El archivo ya existe en public/assets/mallqui/fotos-reales, igual al ZIP
   * original enviado. Se lee localmente y se almacena en productos.foto.
   * No asignar automáticamente fotos a 'Producto Prueba N' sin verificar.
   */
  seleccionarFotoGaleria(item: Producto, nombreArchivo: string): void {
    if (!item.id_producto || this.fotoCargandoId !== null) return;
    if (!this.fotosProductosMallqui.some(foto => foto.archivo === nombreArchivo)) {
      this.error = 'La fotografía seleccionada no pertenece a la galería autorizada.';
      return;
    }
    this.error = '';
    this.fotoCargandoId = item.id_producto;
    fetch('assets/mallqui/fotos-reales/' + nombreArchivo)
      .then(async respuesta => {
        if (!respuesta.ok) throw new Error('No se encontró la foto local en el proyecto Angular.');
        const blob = await respuesta.blob();
        return new File([blob], nombreArchivo, { type: 'image/jpeg' });
      })
      .then(archivo => this.guardarFotoDesdeArchivo(item, archivo))
      .catch((error: Error) => {
        this.fotoCargandoId = null;
        this.error = error.message || 'No se pudo abrir la fotografía local.';
      });
  }

  seleccionarFotoDirecta(event: Event, item: Producto): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo || !item.id_producto || this.fotoCargandoId !== null) return;
    this.fotoCargandoId = item.id_producto;
    this.guardarFotoDesdeArchivo(item, archivo);
  }

  private guardarFotoDesdeArchivo(item: Producto, archivo: File): void {
    this.mensaje = '';
    this.error = '';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) {
      this.fotoCargandoId = null;
      this.error = 'Selecciona una fotografía JPG, PNG o WEBP.';
      return;
    }
    if (archivo.size === 0 || archivo.size > 5 * 1024 * 1024) {
      this.fotoCargandoId = null;
      this.error = 'La fotografía debe pesar entre 1 byte y 5 MB.';
      return;
    }
    const id = item.id_producto;
    if (!id) {
      this.fotoCargandoId = null;
      this.error = 'El producto todavía no tiene identificador en MySQL.';
      return;
    }

    this.prepararFotoDirecta(archivo).then(foto => {
      this.productoService.actualizarFoto(id, foto).subscribe({
        next: guardado => {
          this.fotoCargandoId = null;
          if (guardado.foto !== foto) {
            this.error = 'MySQL no confirmó la fotografía. Comprueba el registro.';
            return;
          }
          this.productos = this.productos.map(p => p.id_producto === id ? guardado : p);
          this.productosActualizados.emit();
          this.galeriaProducto = null;
          this.mensaje = 'Fotografía guardada en MySQL para ' + item.nombre_producto + '.';
          this.cargarDiagnosticoFotos();
        },
        error: e => {
          this.fotoCargandoId = null;
          this.error = this.mensajeError(e, 'No se pudo guardar la fotografía en MySQL.');
        }
      });
    }).catch((mensaje: string) => {
      this.fotoCargandoId = null;
      this.error = mensaje || 'No se pudo leer la fotografía.';
    });
  }

  private prepararFotoDirecta(archivo: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onerror = () => reject('No se pudo leer el archivo seleccionado.');
      lector.onload = () => {
        const imagen = new Image();
        imagen.onerror = () => reject('El archivo seleccionado no es una imagen válida.');
        imagen.onload = () => {
          try {
            // Mantener resolución original cuando sea posible; reducir solo
            // cuando la API necesite una imagen más ligera.
            const dimensiones = [3840, 3200, 2560, 2048, 1600, 1200];
            const calidades = [0.92, 0.88, 0.83, 0.76];
            for (const maximo of dimensiones) {
              const escala = Math.min(1, maximo / Math.max(imagen.width, imagen.height));
              const ancho = Math.max(1, Math.round(imagen.width * escala));
              const alto = Math.max(1, Math.round(imagen.height * escala));
              const canvas = document.createElement('canvas');
              canvas.width = ancho;
              canvas.height = alto;
              const ctx = canvas.getContext('2d');
              if (!ctx) throw new Error('No se pudo preparar la fotografía.');
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              ctx.drawImage(imagen, 0, 0, ancho, alto);
              for (const calidad of calidades) {
                let foto = canvas.toDataURL('image/webp', calidad);
                if (!foto.startsWith('data:image/webp')) {
                  foto = canvas.toDataURL('image/jpeg', calidad);
                }
                if (foto.length <= 2_900_000) {
                  resolve(foto);
                  return;
                }
              }
            }
            reject('La fotografía supera el tamaño admitido. Selecciona una más liviana.');
          } catch {
            reject('No se pudo optimizar la fotografía.');
          }
        };
        imagen.src = String(lector.result || '');
      };
      lector.readAsDataURL(archivo);
    });
  }

  seleccionarImagen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    this.error = '';
    const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp'];
    if (!tiposPermitidos.includes(archivo.type)) {
      this.error = 'La imagen debe ser JPG, PNG o WEBP.';
      input.value = '';
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      this.error = 'La imagen no debe superar los 5 MB.';
      input.value = '';
      return;
    }

    this.procesandoImagen = true;
    const solicitud = ++this.imagenSolicitud;
    const lector = new FileReader();

    lector.onload = () => {
      if (solicitud !== this.imagenSolicitud) return;
      const origen = String(lector.result || '');
      const imagen = new Image();

      imagen.onload = () => {
        if (solicitud !== this.imagenSolicitud) return;
        try {
          // Conservar hasta 4K cuando el archivo cabe en el límite de la API.
          // Antes se reducía cualquier foto a 900 px y quedaba borrosa.
          // Solo se disminuye resolución/calidad cuando el tamaño lo exige.
          const dimensiones = [3840, 3200, 2560, 2048, 1600, 1200];
          const calidades = [0.92, 0.88, 0.83, 0.76];
          let fotoValida = '';

          for (const maximo of dimensiones) {
            const escala = Math.min(1, maximo / Math.max(imagen.width, imagen.height));
            const ancho = Math.max(1, Math.round(imagen.width * escala));
            const alto = Math.max(1, Math.round(imagen.height * escala));
            const canvas = document.createElement('canvas');
            canvas.width = ancho;
            canvas.height = alto;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('No se pudo preparar la imagen.');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(imagen, 0, 0, ancho, alto);

            for (const calidad of calidades) {
              let foto = canvas.toDataURL('image/webp', calidad);
              if (!foto.startsWith('data:image/webp')) {
                foto = canvas.toDataURL('image/jpeg', calidad);
              }
              if (foto.length <= 2_900_000) {
                fotoValida = foto;
                break;
              }
            }
            if (fotoValida) break;
          }

          if (!fotoValida) {
            this.error = 'La fotografía supera el tamaño permitido. Elige una imagen optimizada de hasta 5 MB.';
            this.producto.foto = null;
          } else {
            this.producto.foto = fotoValida;
            this.fotoNuevaFormulario = true;
            this.fotoFormularioQuitada = false;
          }
        } catch {
          this.error = 'No se pudo procesar la imagen seleccionada.';
        } finally {
          this.procesandoImagen = false;
          input.value = '';
        }
      };

      imagen.onerror = () => {
        if (solicitud !== this.imagenSolicitud) return;
        this.procesandoImagen = false;
        this.error = 'El archivo seleccionado no contiene una imagen válida.';
        input.value = '';
      };

      imagen.src = origen;
    };

    lector.onerror = () => {
      if (solicitud !== this.imagenSolicitud) return;
      this.procesandoImagen = false;
      this.error = 'No se pudo leer la imagen seleccionada.';
      input.value = '';
    };

    lector.readAsDataURL(archivo);
  }

  quitarImagen(): void {
    this.imagenSolicitud++;
    this.procesandoImagen = false;
    this.producto.foto = null;
    this.fotoNuevaFormulario = false;
    this.fotoFormularioQuitada = true;
  }

  cerrarSesion(): void {
    this.auth.logout().subscribe({
      next: () => { this.auth.limpiarSesion(); this.router.navigate(['/login']); },
      error: () => { this.auth.limpiarSesion(); this.router.navigate(['/login']); }
    });
  }

  limpiarFormulario(): void {
    this.imagenSolicitud++;
    this.procesandoImagen = false;
    this.fotoNuevaFormulario = false;
    this.fotoFormularioQuitada = false;
    const cat = this.categorias[0]?.id_categoria ?? 0;
    this.producto = this.productoVacio();
    this.stockEditable = null;
    this.stockAlAbrirFormulario = 0;
    this.producto.id_categoria = cat;
    this.editando = false;
    this.formularioVisible = false;
  }

  private productoVacio(): Producto {
    return {
      id_categoria: 0,
      codigo_producto: '',
      nombre_producto: '',
      descripcion: '',
      foto: null,
      precio_compra: 0,
      precio_venta: 0,
      stock: 0,
      stock_minimo: 0,
      unidad_medida: 'Unidad',
      estado: 'Activo'
    };
  }

  private mensajeError(e: any, fallback: string): string {
    if (e?.status === 401) {
      this.auth.limpiarSesion();
      this.router.navigate(['/login']);
      return 'La sesión venció.';
    }
    if (e?.status === 403) return 'Tu usuario no tiene permisos de Administrador.';
    const errores = e?.error?.errors;
    if (errores) {
      const primero = Object.values(errores)[0];
      if (Array.isArray(primero) && primero[0]) return String(primero[0]);
    }
    return e?.error?.mensaje ?? fallback;
  }
}

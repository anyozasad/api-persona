import { fotoCatalogo, fotoGuardada, recuperarFoto, sinImagen } from './fotos-catalogo';

describe('Fotografías del catálogo', () => {
  it('carga las 40 fotos locales sin duplicados ni marcadores', async () => {
    const codigos = [
      ...Array.from({length: 30}, (_, i) => 'MG-RV-' + String(i + 1).padStart(2, '0')),
      ...Array.from({length: 10}, (_, i) => 'PROD-' + String(i + 1).padStart(3, '0'))
    ];
    const rutas = codigos.map(codigo => fotoCatalogo({codigo, foto: null}));
    expect(new Set(rutas).size).toBe(40);
    expect(rutas).not.toContain(sinImagen);
    await Promise.all(rutas.map(async ruta => {
      const imagen = new Image();
      imagen.src = ruta;
      await imagen.decode();
      expect(imagen.naturalWidth).withContext(ruta).toBeGreaterThan(0);
    }));
  }, 15000);

  it('reconoce las fichas del panel aunque cambien los acentos y espacios', () => {
    const raiz = '/assets/mallqui/';
    expect(fotoCatalogo({codigo_producto: 'MG-RV-30'})).toBe(raiz + 'marcas-reales/mg-rv-30.jpg?v=2');
    expect(fotoCatalogo({codigo: 'mg-rv-21'})).toBe(raiz + 'marcas-reales/mg-rv-21.jpg?v=2');
    expect(fotoCatalogo({nombre_producto: 'Correas para pesas AN USA - Azul'}))
      .toBe(raiz + 'productos-ia/an-usa-correas-azul.webp');
    expect(fotoCatalogo({nombre: ' AN Pro Mass XL -  Sobre 60 g '}))
      .toBe(raiz + 'productos-ia/an-pro-mass-xl.webp');
    expect(fotoCatalogo({nombre: 'Shaker UN 20 AÑOS - Blanco'}))
      .toBe(raiz + 'productos-ia/shaker-un-blanco.webp');
  });

  it('usa la foto guardada como respaldo y detiene los reintentos sin cambiar la ficha', () => {
    const ficha = Object.freeze({codigo: 'MG-RV-30', foto: '/uploads/vaso.png'});
    const imagen = document.createElement('img');
    const evento = {target: imagen} as unknown as Event;
    imagen.src = fotoCatalogo(ficha);
    recuperarFoto(evento, ficha);
    expect(imagen.getAttribute('src')).toBe(ficha.foto);
    recuperarFoto(evento, ficha);
    expect(imagen.getAttribute('src')).toBe(sinImagen);
    recuperarFoto(evento, ficha);
    expect(imagen.getAttribute('src')).toBe(sinImagen);
  });

  it('conserva la foto de otro artículo que reutilice un código y descarta rutas inválidas', () => {
    const foto = 'data:image/png;base64,AA==';
    expect(fotoCatalogo({codigo: 'PROD-009', nombre: 'Producto nuevo', foto})).toBe(foto);
    expect(fotoGuardada('storage/ejemplo.jpg')).toBe('/storage/ejemplo.jpg');
    expect(fotoGuardada('javascript:alert(1)')).toBeNull();
    expect(fotoGuardada('//ejemplo.invalid/imagen.png')).toBeNull();
    expect(fotoCatalogo({foto: null})).toBe(sinImagen);
  });
});

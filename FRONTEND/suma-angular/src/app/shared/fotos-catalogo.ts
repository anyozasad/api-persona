/** El catálogo, la edición y el carrito leen los mismos archivos de la aplicación. */
export interface ProductoConFoto {
  codigo_producto?: string;
  codigo?: string;
  nombre_producto?: string;
  nombre?: string;
  foto?: string | null;
}

const raiz = '/assets/mallqui/';
export const sinImagen = raiz + 'producto-sin-imagen.svg';
const extensiones = [
  'jpg','png','jpg','jpeg','jpg','jpg','jpg','jpg','jpg','jpg',
  'jpg','jpg','jpg','jpg','jpg','png','jpg','jpg','jpg','jpg',
  'jpg','png','jpg','jpg','jpg','jpg','png','png','png','jpg'
];

// Los nombres evitan usar una foto de otro producto cuando se reutiliza un código.
const estudio: ReadonlyArray<[string, string, string]> = [
  ['level pro creatine monohydrate 250 g','level-pro-creatine','12'],
  ['shaker un 20 anos - blanco','shaker-un-blanco','13'],
  ['universe nutrition bcaa 6000 - fruit punch','un-bcaa-6000','16'],
  ['hd blueberry 135 ml - bebida energetica','hd-blueberry-135','14'],
  ['universe nutrition bigm vainilla 2 kg','un-bigm-vainilla','15'],
  ['universe nutrition collagen pro - fruit punch','un-collagen-pro','17'],
  ['universe nutrition noxrage - fruit punch','un-noxrage-fruit-punch','09'],
  ['an pro mass xl - sobre 60 g','an-pro-mass-xl','33'],
  ['correas para pesas an usa - azul','an-usa-correas-azul','11'],
  ['universe nutrition noxrage - citrus punch','un-noxrage-citrus-punch','29']
];

function codigo(p: ProductoConFoto): string {
  return String(p?.codigo_producto || p?.codigo || '').trim().toUpperCase();
}

function fichaEstudio(p: ProductoConFoto) {
  const nombre = String(p?.nombre_producto || p?.nombre || '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (nombre) return estudio.find(([titulo]) => titulo === nombre);
  const indice = /^PROD-0(0[1-9]|0?10)$/.exec(codigo(p));
  return indice ? estudio[Number(indice[1]) - 1] : undefined;
}

export function fotoEstudio(p: ProductoConFoto): string | null {
  const ficha = fichaEstudio(p);
  return ficha ? raiz + 'productos-ia/' + ficha[1] + '.webp' : null;
}

export function fotoGuardada(valor?: string | null): string | null {
  const ruta = String(valor ?? '').trim();
  if (/^data:image\/(?:jpe?g|webp|png);base64,/i.test(ruta)) return ruta;
  if (/^https?:\/\/[^\s/]+\//i.test(ruta)) {
    try {
      const url = new URL(ruta);
      return url.username || url.password ? null : ruta;
    } catch { return null; }
  }
  if (/^\/(?![\\/])/.test(ruta) && !ruta.includes('..')) return ruta;
  if (/^(?:assets|storage|uploads)\/[\w./%+-]+\.(?:png|jpe?g|webp|avif|svg)(?:\?[^#]*)?$/i.test(ruta)
    && !ruta.includes('..')) return '/' + ruta;
  return null;
}

export function fotoCatalogo(p: ProductoConFoto): string {
  const id = codigo(p);
  if (/^MG-RV-\d\d$/.test(id)) {
    const extension = extensiones[Number(id.slice(-2)) - 1];
    // Las URL anteriores pudieron quedar guardadas como HTML antes de incluir las fotos.
    if (extension) return raiz + 'marcas-reales/' + id.toLowerCase() + '.' + extension + '?v=2';
  }
  return fotoEstudio(p) || fotoGuardada(p?.foto) || sinImagen;
}

// Elegir el siguiente origen a partir de la URL fallida, incluso si Angular
// volvió a usar la tarjeta para otro producto. Nunca alterar el objeto de MySQL.
export function recuperarFoto(event: Event, p: ProductoConFoto): void {
  const img = event.target as HTMLImageElement | null;
  if (!img) return;
  const ficha = fichaEstudio(p);
  const rutas = [...new Set([fotoCatalogo(p), fotoGuardada(p?.foto),
    ficha ? raiz + 'fotos-reales/foto-' + ficha[2] + '.jpg' : null, sinImagen]
    .filter((ruta): ruta is string => !!ruta))];
  const actual = img.getAttribute('src');
  if (actual === sinImagen) return;
  const pos = rutas.findIndex(ruta => ruta === actual || new URL(ruta, document.baseURI).href === img.src);
  const siguiente = pos < 0 ? sinImagen : rutas[pos + 1];
  if (siguiente && siguiente !== actual) img.src = siguiente;
}

// La presentación en el navegador se comparte entre las dos vistas. Guardar
// únicamente los resultados de las 30 fotos locales, nunca los datos del socio.
const fotosMarcaSinFondo = new Map<string,string>();
export function presentarMarca(event: Event, p: ProductoConFoto): void {
  const img = event.target as HTMLImageElement | null;
  if (!img?.naturalWidth || !img.naturalHeight) return;
  const origen = img.getAttribute('src') || '';
  if (!origen.startsWith(raiz + 'marcas-reales/')) return;
  const guardada = fotosMarcaSinFondo.get(origen);
  if (guardada) { img.src = guardada; return; }
  try {
    const escala=Math.min(1,760/Math.max(img.naturalWidth,img.naturalHeight));
    const ancho=Math.max(1,Math.round(img.naturalWidth*escala));
    const alto=Math.max(1,Math.round(img.naturalHeight*escala));
    if(ancho<50 || alto<50)return;
    const canvas=document.createElement('canvas');
    canvas.width=ancho;canvas.height=alto;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)return;
    ctx.drawImage(img,0,0,ancho,alto);
    const pixeles=ctx.getImageData(0,0,ancho,alto);
    const d=pixeles.data;
    const esquina=(x:number,y:number):boolean=>{
      const i=(y*ancho+x)*4;
      return d[i+3]===255 && Math.min(d[i],d[i+1],d[i+2])>212;
    };
    const margenX=Math.max(2,Math.round(ancho*.025));
    const margenY=Math.max(2,Math.round(alto*.025));
    const esquinas=[
      esquina(margenX,margenY),esquina(ancho-margenX-1,margenY),
      esquina(margenX,alto-margenY-1),esquina(ancho-margenX-1,alto-margenY-1)
    ].filter(Boolean).length;
    // Las fotos PNG transparentes ya vienen recortadas. Solo ajustar su encuadre.
    if (esquinas >= 3) {
      if (!quitarFondoClaro(d, ancho, alto, p)) return;
      ctx.putImageData(pixeles, 0, 0);
    } else if (d[3] !== 0) {
      return;
    }

    // El mismo fondo de estudio se aplica desde CSS a TODAS las
    // tarjetas mediante estudio-productos-unificado.svg. Aquí solo se
    // presenta la fotografía original recortada y su reflejo, sin pintar
    // otro fondo dentro de la imagen que rompa la uniformidad.
    let xMin=ancho,yMin=alto,xMax=-1,yMax=-1;
    for(let y=0;y<alto;y++){
      for(let x=0;x<ancho;x++){
        if(d[(y*ancho+x)*4+3]>52){
          xMin=Math.min(xMin,x);xMax=Math.max(xMax,x);
          yMin=Math.min(yMin,y);yMax=Math.max(yMax,y);
        }
      }
    }
    if(xMax<=xMin || yMax<=yMin)return;
    const fotoW=xMax-xMin+1,fotoH=yMax-yMin+1;
    const escenario=document.createElement('canvas');
    escenario.width=560;
    escenario.height=740;
    const ec=escenario.getContext('2d');
    if(!ec)return;
    const escalaProducto=Math.min(448/fotoW,508/fotoH);
    const anchoFoto=Math.max(1,Math.round(fotoW*escalaProducto));
    const altoFoto=Math.max(1,Math.round(fotoH*escalaProducto));
    const fotoX=Math.round((560-anchoFoto)/2);
    const fotoY=576-altoFoto;
    // Sombra neutra y reflejo del producto, sobre fondo transparente.
    ec.save();
    ec.translate(280,578);
    ec.scale(1,.13);
    const r=Math.max(125,anchoFoto*.52);
    const sombra=ec.createRadialGradient(0,0,5,0,0,r);
    sombra.addColorStop(0,'rgba(0,0,0,.57)');
    sombra.addColorStop(1,'rgba(0,0,0,0)');
    ec.fillStyle=sombra;
    ec.beginPath();ec.arc(0,0,r,0,Math.PI*2);ec.fill();
    ec.restore();
    ec.save();
    ec.translate(0,1152);
    ec.scale(1,-1);
    ec.globalAlpha=.18;
    ec.filter='blur(3px)';
    ec.drawImage(canvas,xMin,yMin,fotoW,fotoH,fotoX,fotoY,anchoFoto,altoFoto);
    ec.restore();
    // Desvanecer el reflejo en el suelo sin tocar el envase principal.
    ec.save();
    ec.globalCompositeOperation='destination-out';
    const difuminar=ec.createLinearGradient(0,579,0,740);
    difuminar.addColorStop(0,'rgba(0,0,0,0)');
    difuminar.addColorStop(.52,'rgba(0,0,0,.70)');
    difuminar.addColorStop(1,'rgba(0,0,0,1)');
    ec.fillStyle=difuminar;
    ec.fillRect(0,579,560,161);
    ec.restore();
    ec.save();
    ec.shadowColor='rgba(220,225,235,.10)';
    ec.shadowBlur=8;
    ec.drawImage(canvas,xMin,yMin,fotoW,fotoH,fotoX,fotoY,anchoFoto,altoFoto);
    ec.restore();
    const resultado=escenario.toDataURL('image/webp',.94);
    fotosMarcaSinFondo.set(origen,resultado);
    img.src=resultado;
  }catch{
    // Si una foto no permite edición local se mantiene el original, sin
    // filtros que la oscurezcan ni borren sus etiquetas.
  }
}

function quitarFondoClaro(d: Uint8ClampedArray, ancho: number, alto: number, p: ProductoConFoto): boolean {
  const total = ancho * alto;
  // Fondo claro conectado con los bordes: se excluyen las letras y las
  // zonas blancas interiores de los envases, que no forman parte del fondo.
  const visitado=new Uint8Array(total);
  const cola=new Int32Array(total);
  let ini=0,fin=0;
  const fondo=(i:number):boolean=>{
    const k=i*4,r=d[k],g=d[k+1],b=d[k+2];
    return d[k+3]>0 && Math.min(r,g,b)>211
      && Math.max(r,g,b)-Math.min(r,g,b)<47 && r+g+b>653;
  };
  const encolar=(i:number):void=>{
    if(!visitado[i] && fondo(i)){
      visitado[i]=1;
      cola[fin++]=i;
    }
  };
  for(let x=0;x<ancho;x++){encolar(x);encolar(total-ancho+x);}
  for(let y=0;y<alto;y++){encolar(y*ancho);encolar(y*ancho+ancho-1);}
  while(ini<fin){
    const i=cola[ini++],x=i%ancho;
    if(x>0)encolar(i-1);
    if(x<ancho-1)encolar(i+1);
    if(i>=ancho)encolar(i-ancho);
    if(i<total-ancho)encolar(i+ancho);
  }
  if(fin<total*.025)return false;

  // Algunas bolsas blancas no tienen contorno oscuro cerrado. En esos
  // casos conservamos el interior completo de su silueta, sin agujeros.
  const izquierda=new Int32Array(alto),derecha=new Int32Array(alto);
  izquierda.fill(-1);derecha.fill(-1);
  const xi=Math.floor(ancho*.08),xf=Math.ceil(ancho*.92);
  for(let y=0;y<alto;y++){
    let rr=0,gg=0,bb=0,cuenta=0;
    const bandas=[
      [Math.floor(ancho*.025),Math.floor(ancho*.09)],
      [Math.floor(ancho*.91),Math.floor(ancho*.975)]
    ];
    for(const [a,b] of bandas){
      for(let x=a;x<b;x++){
        const k=(y*ancho+x)*4;
        rr+=d[k];gg+=d[k+1];bb+=d[k+2];cuenta++;
      }
    }
    if(!cuenta)continue;
    const r=rr/cuenta,g=gg/cuenta,b=bb/cuenta;
    let puntos=0,l=ancho,rgt=-1;
    for(let x=xi;x<xf;x++){
      const k=(y*ancho+x)*4;
      const dif=Math.max(
        Math.abs(d[k]-r),Math.abs(d[k+1]-g),Math.abs(d[k+2]-b)
      );
      if(dif>14){
        puntos++;
        if(x<l)l=x;
        if(x>rgt)rgt=x;
      }
    }
    if(puntos>Math.max(7,ancho*.045) && rgt-l>ancho*.075){
      izquierda[y]=l;derecha[y]=rgt;
    }
  }
  let interiorQuitado=0,interiorTotal=0,filasValidas=0;
  for(let y=Math.floor(alto*.2);y<Math.ceil(alto*.8);y++){
    if(izquierda[y]<0)continue;
    filasValidas++;
    const l=izquierda[y],r=derecha[y];
    for(let x=l;x<=r;x++){
      interiorTotal++;
      if(visitado[y*ancho+x])interiorQuitado++;
    }
  }
  const nombreParaRecorte=String(p?.nombre_producto||'').toLowerCase();
  // Solo las bolsas claras necesitan conservar el blanco del envase.
  // En guantes y correas el espacio entre piezas debe ser transparente.
  const esAccesorioAbierto=/guantes|gloves|correas|straps|wristwrap|lifting straps|grips|cinturon|cinturón/i.test(nombreParaRecorte);
  const protegerEnvaseBlanco=!esAccesorioAbierto
    && filasValidas>alto*.25
    && interiorTotal>0 && interiorQuitado/interiorTotal>.17;

  if(protegerEnvaseBlanco){
    const lOriginal=izquierda.slice(),rOriginal=derecha.slice();
    for(let y=0;y<alto;y++){
      const li:number[]=[],rd:number[]=[];
      for(let j=Math.max(0,y-4);j<=Math.min(alto-1,y+4);j++){
        if(lOriginal[j]<0)continue;
        li.push(lOriginal[j]);rd.push(rOriginal[j]);
      }
      if(li.length<3){izquierda[y]=-1;derecha[y]=-1;continue;}
      li.sort((a,b)=>a-b);rd.sort((a,b)=>a-b);
      izquierda[y]=li[Math.floor(li.length/2)];
      derecha[y]=rd[Math.floor(rd.length/2)];
    }
    const suavidad=Math.max(2,Math.round(ancho*.006));
    for(let y=0;y<alto;y++){
      for(let x=0;x<ancho;x++){
        const k=(y*ancho+x)*4;
        if(izquierda[y]<0){d[k+3]=0;continue;}
        const distancia=Math.min(x-izquierda[y],derecha[y]-x);
        d[k+3]=distancia<=-1 ? 0
          : distancia<suavidad
            ? Math.round(255*Math.max(0,(distancia+1)/(suavidad+1)))
            : 255;
      }
    }
  }else{
    // Jarras, botes y botellas de borde definido: conservamos su
    // silueta exacta, sin rellenar los espacios entre objetos.
    for(let i=0;i<total;i++){
      if(visitado[i])d[i*4+3]=0;
    }
  }
  // Los espacios grandes blancos de guantes, agarres y correas
  // deben mostrar el fondo, sin borrar logos blancos pequeños.
  if(/guantes|gloves|correas|straps|wristwrap/i.test(nombreParaRecorte)){
    const revisado=new Uint8Array(total);
    const colaHuecos=new Int32Array(total);
    for(let i=0;i<total;i++){
      const k=i*4;
      if(revisado[i] || d[k+3]<10 || d[k]<226 || d[k+1]<226 || d[k+2]<226)continue;
      let inicio=0,finHueco=0;
      revisado[i]=1;colaHuecos[finHueco++]=i;
      let tocaBorde=false;
      while(inicio<finHueco){
        const pos=colaHuecos[inicio++],x=pos%ancho,y=Math.floor(pos/ancho);
        if(x===0 || x===ancho-1 || y===0 || y===alto-1)tocaBorde=true;
        const vecinos=[x>0?pos-1:-1,x<ancho-1?pos+1:-1,y>0?pos-ancho:-1,y<alto-1?pos+ancho:-1];
        for(const v of vecinos){
          if(v<0 || revisado[v])continue;
          const kk=v*4;
          if(d[kk+3]>10 && Math.min(d[kk],d[kk+1],d[kk+2])>225){
            revisado[v]=1;colaHuecos[finHueco++]=v;
          }
        }
      }
      if(!tocaBorde && finHueco>total*.009){
        for(let j=0;j<finHueco;j++)d[colaHuecos[j]*4+3]=0;
      }
    }
  }
  return true;
}

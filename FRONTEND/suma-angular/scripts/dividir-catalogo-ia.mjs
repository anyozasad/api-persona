// Mallqui Gym: divide la lámina 5x2 de fotos de estudio en 10 PNG reales.
// No usa CSS sprites, canvas ni paquetes adicionales. Ejecutar tras preparar-fotos-ia.mjs.
// Las fotos se empaquetan como archivos locales durante npm run build.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync, deflateSync } from 'node:zlib';

const carpeta = join(process.cwd(), 'public/assets/mallqui/productos-ia');
const origen = readFileSync(join(carpeta, 'catalogo-completo.png'));
const productos = [
  'level-pro-creatine', 'shaker-un-blanco', 'un-bcaa-6000',
  'hd-blueberry-135', 'un-bigm-vainilla',
  'un-collagen-pro', 'un-noxrage-fruit-punch', 'an-pro-mass-xl',
  'an-usa-correas-azul', 'un-noxrage-citrus-punch'
];
const firma = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
if (!origen.subarray(0, 8).equals(firma)) throw new Error('La foto de catálogo no es PNG');

let pos = 8, ancho = 0, alto = 0, color = 0, profundidad = 0, entrelazado = 0;
const comprimidos = [];
while (pos + 12 <= origen.length) {
  const longitud = origen.readUInt32BE(pos);
  const tipo = origen.toString('ascii', pos + 4, pos + 8);
  const datos = origen.subarray(pos + 8, pos + 8 + longitud);
  pos += 12 + longitud;
  if (tipo === 'IHDR') {
    ancho = datos.readUInt32BE(0);
    alto = datos.readUInt32BE(4);
    profundidad = datos[8];
    color = datos[9];
    entrelazado = datos[12];
  } else if (tipo === 'IDAT') comprimidos.push(datos);
  else if (tipo === 'IEND') break;
}
if (profundidad !== 8 || entrelazado !== 0 || ![2, 6].includes(color) || ancho < 1000 || alto < 500) {
  throw new Error('Formato de lámina de fotos no compatible');
}
const canales = color === 2 ? 3 : 4;
const paso = ancho * canales;
const crudo = inflateSync(Buffer.concat(comprimidos));
if (crudo.length !== alto * (paso + 1)) throw new Error('PNG de catálogo incompleto');
const pixeles = Buffer.alloc(alto * paso);
let anterior = Buffer.alloc(paso);

for (let fila = 0; fila < alto; fila++) {
  const actual = pixeles.subarray(fila * paso, (fila + 1) * paso);
  const filtro = crudo[fila * (paso + 1)];
  const codificado = crudo.subarray(fila * (paso + 1) + 1, (fila + 1) * (paso + 1));
  for (let i = 0; i < paso; i++) {
    const izquierda = i >= canales ? actual[i - canales] : 0;
    const arriba = anterior[i];
    const diagonal = i >= canales ? anterior[i - canales] : 0;
    let pred = 0;
    if (filtro === 1) pred = izquierda;
    else if (filtro === 2) pred = arriba;
    else if (filtro === 3) pred = Math.floor((izquierda + arriba) / 2);
    else if (filtro === 4) {
      const p = izquierda + arriba - diagonal;
      const da = Math.abs(p - izquierda), db = Math.abs(p - arriba), dc = Math.abs(p - diagonal);
      pred = da <= db && da <= dc ? izquierda : db <= dc ? arriba : diagonal;
    } else if (filtro !== 0) throw new Error('Filtro PNG desconocido: ' + filtro);
    actual[i] = (codificado[i] + pred) & 255;
  }
  anterior = actual;
}

const tabla = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let valor = i;
  for (let j = 0; j < 8; j++) valor = (valor & 1) ? (0xedb88320 ^ (valor >>> 1)) : (valor >>> 1);
  tabla[i] = valor >>> 0;
}
function bloque(nombre, datos) {
  const cab = Buffer.alloc(8);
  cab.writeUInt32BE(datos.length);
  cab.write(nombre, 4, 'ascii');
  const crc = Buffer.alloc(4);
  let sum = 0xffffffff;
  for (const byte of Buffer.concat([cab.subarray(4, 8), datos])) {
    sum = tabla[(sum ^ byte) & 255] ^ (sum >>> 8);
  }
  crc.writeUInt32BE((sum ^ 0xffffffff) >>> 0);
  return Buffer.concat([cab, datos, crc]);
}

for (let i = 0; i < productos.length; i++) {
  const columna = i % 5, fila = Math.floor(i / 5);
  const x0 = Math.floor(columna * ancho / 5);
  const x1 = Math.floor((columna + 1) * ancho / 5);
  const y0 = Math.floor(fila * alto / 2);
  const y1 = Math.floor((fila + 1) * alto / 2);
  const w = x1 - x0, h = y1 - y0;
  const datos = Buffer.alloc(h * (w * canales + 1));
  for (let y = 0; y < h; y++) {
    const off = y * (w * canales + 1);
    // Filtro 0 = sin filtro, siempre compatible con el lector PNG del navegador.
    datos[off] = 0;
    pixeles.copy(datos, off + 1, (y0 + y) * paso + x0 * canales, (y0 + y) * paso + x1 * canales);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = color;
  const png = Buffer.concat([
    firma, bloque('IHDR', ihdr), bloque('IDAT', deflateSync(datos, { level: 9 })),
    bloque('IEND', Buffer.alloc(0))
  ]);
  const archivo = productos[i] + '.png';
  writeFileSync(join(carpeta, archivo), png);
  console.log('Foto individual preparada:', archivo, w + 'x' + h);
}

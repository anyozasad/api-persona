// Fotografías ilustrativas generadas para el catálogo de Mallqui Gym.
// Se incorporan durante la compilación para servirlas desde la propia web,
// evitando depender de un servidor de imágenes externo para mostrarlas.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const fotos = [
  ['noxrage.png', 'https://static.wixstatic.com/media/9eb74e_978031a5d6b242f4b9e57628b802b61c~mv2.png'],
  ['correas-an-usa-azul.png', 'https://static.wixstatic.com/media/9eb74e_21f7c9a3c75d4c4cbaf3b2951aafa32a~mv2.png'],
  ['pro-mass-xl.png', 'https://static.wixstatic.com/media/9eb74e_e7807b00d8f24cb9b959e493c5b3a674~mv2.png'],
  ['catalogo-completo.png', 'https://static.wixstatic.com/media/9eb74e_f5867896e5a2447c9193e04cbd345757~mv2.png']
];

const directorio = join(process.cwd(), 'public', 'assets', 'mallqui', 'productos-ia');
await mkdir(directorio, { recursive: true });
for (const [archivo, url] of fotos) {
  const respuesta = await fetch(url, { signal: AbortSignal.timeout(45000) });
  if (!respuesta.ok || !String(respuesta.headers.get('content-type')).startsWith('image/')) {
    throw new Error('No se pudo preparar la fotografía '+archivo+' (HTTP '+respuesta.status+')');
  }
  const bytes = Buffer.from(await respuesta.arrayBuffer());
  if (bytes.length < 2000 || bytes.length > 12 * 1024 * 1024) {
    throw new Error('Fotografía inválida para '+archivo);
  }
  await writeFile(join(directorio, archivo), bytes);
  console.log('Foto de catálogo preparada:', archivo, bytes.length, 'bytes');
}

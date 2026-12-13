// Mallqui Gym · Fotografías de catálogo de estudio generadas por IA.
// Una imagen por artículo, alojada localmente para la web publicada.
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const fotos = [
  ['level-pro-creatine-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_53a7b488375f460ea6b6c906fd02d767~mv2.png'],
  ['shaker-un-blanco-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_05f609dfb7a049e18f7340a6efee3d35~mv2.png'],
  ['un-bcaa-6000-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_fe182004714542c09907628143b9d2ef~mv2.png'],
  ['hd-blueberry-135-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_8589809af408457494a357508f0eeec5~mv2.png'],
  ['un-bigm-vainilla-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_90b41e79add34fb7ba1eb5684867206b~mv2.png'],
  ['un-collagen-pro-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_b5853ae49b034202aefbd3111738a0d3~mv2.png'],
  ['un-noxrage-fruit-punch-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_4dd3c09479244ca19dc93ad20391152d~mv2.png'],
  ['an-pro-mass-xl-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_1fb000c055164d7e9ba4224c5f3c11f2~mv2.png'],
  ['an-usa-correas-azul-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_ca0afc2c6f1f4ad3a2885dd5b1c1513b~mv2.png'],
  ['un-noxrage-citrus-punch-studio-v2.png', 'https://static.wixstatic.com/media/9eb74e_32ecb57bf0484b7eb1dce41a6de71ad9~mv2.png']
];
const directorio = join(process.cwd(), 'public', 'assets', 'mallqui', 'productos-ia');
await mkdir(directorio, {recursive:true});

for (const [archivo,url] of fotos) {
  let ultimaCausa = '';
  let guardado = false;
  for(let intento=1; intento<=3 && !guardado; intento++){
    try {
      const respuesta = await fetch(url, {signal:AbortSignal.timeout(35000)});
      const tipo=respuesta.headers.get('content-type')||'';
      if(!respuesta.ok || !tipo.startsWith('image/')) throw new Error('HTTP '+respuesta.status+' / '+tipo);
      const bytes=Buffer.from(await respuesta.arrayBuffer());
      if(bytes.length < 2000 || bytes.length > 12*1024*1024) throw new Error('Tamaño inválido');
      const esPng=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
      if(!esPng) throw new Error('La respuesta no es un PNG');
      await writeFile(join(directorio,archivo),bytes);
      console.log('Imagen de estudio lista:',archivo,bytes.length,'bytes');
      guardado=true;
    } catch(e){ultimaCausa=String(e?.message||e);}
  }
  if(!guardado)throw new Error('No fue posible preparar '+archivo+': '+ultimaCausa);
}

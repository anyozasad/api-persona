// Mallqui Gym · Copias locales de imágenes de productos reales de marcas.
// Las fotografías proceden de catálogos de productos auténticos y se conservan
// sin alterar logos, marcas, tamaños ni presentaciones.
//
// Wix Media conserva una copia online: cuando falle una descarga, Angular usará
// esa foto original en lugar de mostrar una imagen inventada.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const media = [
  "9eb74e_2105ec436abb4e93b89badf37714a23b~mv2.jpg",
  "9eb74e_e4e663b198ce4d54a1c478fd822b445e~mv2.png",
  "9eb74e_9adc35aad24648db920994a44da67607~mv2.jpg",
  "9eb74e_9b1e11cc6bbb4d7cac2c52e54bd95f50~mv2.jpeg",
  "9eb74e_e12034d5332a48729998de5240eb87f6~mv2.jpg",
  "9eb74e_044ca170663847748b06c6b9575496bf~mv2.jpg",
  "9eb74e_c5bb256d9d6649d8be30c6efae73247a~mv2.jpg",
  "9eb74e_abe5d622592b4913839fe919551031b6~mv2.jpg",
  "9eb74e_29421b239bb04af9a6d6ec296998ed2d~mv2.jpg",
  "9eb74e_1fd17a1b95d94fbe99fa2abcd45cd867~mv2.jpg",
  "9eb74e_8e415f3f40914d5ea66aca02df4dd7f5~mv2.jpg",
  "9eb74e_20bbf86db5d24489b1de2bdd3ca9973a~mv2.jpg",
  "9eb74e_e27d03562bfb4fbe8f5a192357b9d7cd~mv2.jpg",
  "9eb74e_b9afae4e6eb0413c8451dc9c2361bb0c~mv2.jpg",
  "9eb74e_a55b3296b43c4edcb6218d32c15163ce~mv2.jpg",
  "9eb74e_d6c94a433af74ccfbf360edcdb1e1214~mv2.png",
  "9eb74e_38e8e4d4d3ea46efb228ea90872d758e~mv2.jpg",
  "9eb74e_9fbbb31bc5004fddaad91137d21aea4a~mv2.jpg",
  "9eb74e_73fa04eb7a394228b5c1e0c42d22aed3~mv2.jpg",
  "9eb74e_9184237bb14a47e3850ed2154d254646~mv2.jpg",
  "9eb74e_486cdabb381f40af98b0a2aebe7a564f~mv2.jpg",
  "9eb74e_dfc6d08b594d4e1c8e360ac8581921b7~mv2.png",
  "9eb74e_f075f36ca8544d3b926f4b4954db5867~mv2.jpg",
  "9eb74e_dd1a89b980cb412580b4178a01cd71e7~mv2.jpg",
  "9eb74e_01a30ba8325048d9999df7dce604500a~mv2.jpg",
  "9eb74e_d4511ca1f0234ba69f668c178da4c237~mv2.jpg",
  "9eb74e_fc5d65fb72c64df1963e56aee9c3b93e~mv2.webp",
  "9eb74e_f9219a4f89a94212968da38658e12511~mv2.jpg",
  "9eb74e_ca1ec1d979ed4a929eb6699b4d78a98c~mv2.png",
  "9eb74e_bf53a0113b6d434281105ed280ff9df0~mv2.jpg"
];
const destino = join(process.cwd(), 'public','assets','mallqui','marcas-reales');
await mkdir(destino,{recursive:true});
const fotos = media.map((file,i)=>({
  url: 'https://static.wixstatic.com/media/'+file,
  local: 'mg-rv-'+String(i+1).padStart(2,'0')+'.'+file.split('.').at(-1),
}));

async function descargar(foto) {
  let ultimoError='';
  for(let intento=0; intento<3; intento++){
    try{
      const respuesta=await fetch(foto.url, {redirect:'follow',signal:AbortSignal.timeout(30000)});
      const mime=String(respuesta.headers.get('content-type')||'');
      if(!respuesta.ok||!mime.toLowerCase().startsWith('image/')){
        throw new Error('HTTP '+respuesta.status+' '+mime);
      }
      const bytes=Buffer.from(await respuesta.arrayBuffer());
      if(bytes.length<1500 || bytes.length>12*1024*1024) throw new Error('Tamaño de foto fuera de límites');
      const tipo=foto.local.split('.').at(-1).toLowerCase();
      if(tipo==='png' && !bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error('PNG no válido');
      if(['jpg','jpeg'].includes(tipo) && !(bytes[0]===255&&bytes[1]===216))throw new Error('JPEG no válido');
      if(tipo==='webp' && bytes.subarray(8,12).toString('ascii')!=='WEBP')throw new Error('WEBP no válido');
      await writeFile(join(destino,foto.local),bytes);
      console.log('Fotografía real preparada:',foto.local);
      return true;
    }catch(e){ultimoError=String(e?.message||e)}
  }
  console.warn('No se pudo empaquetar',foto.local,'; se utilizará la copia web:',ultimoError);
  return false;
}

let indice=0;let completadas=0;
await Promise.all(Array.from({length:6},async()=>{
  while(indice<fotos.length){
    const foto=fotos[indice++];
    if(await descargar(foto))completadas++;
  }
}));
console.log('Catálogo de marcas reales:',completadas,'de',fotos.length,'fotografías empaquetadas.');

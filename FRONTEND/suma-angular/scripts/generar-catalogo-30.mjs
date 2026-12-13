// Mallqui Gym: 30 imágenes locales individuales, sin imágenes externas.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const productos=[
['WHEY VAINILLA','jar','#e9ba73'],['WHEY CHOCOLATE','jar','#a57f69'],
['PROTEINA VEGAN','bag','#8dbda0'],['CREATINA 300','jar','#8fbadd'],
['GLUTAMINA','jar','#c6a2de'],['BCAA','jar','#eca96d'],
['COLAGENO','jar','#e6a3b1'],['ELECTROLITOS','bag','#b1d38b'],
['BARRA CHOCO','bar','#bc8b6e'],['BARRA MANI','bar','#d3b57b'],
['ISOTONICA','bottle','#f2a56c'],['AGUA','bottle','#89c5eb'],
['ENERGIA ZERO','can','#84cdb7'],['SHAKER','shaker','#b1c6d4'],
['BOTELLA','bottle','#dda974'],['TERMO','bottle','#b2bed0'],
['GUANTES M','gloves','#df88a7'],['GUANTES L','gloves','#7fafdf'],
['CORREAS','straps','#9e95e5'],['CINTURON','belt','#d5a57e'],
['MUNEQUERAS','straps','#b6c1d9'],['RODILLERAS','gloves','#b0cada'],
['BANDA LIGERA','band','#e47a8b'],['BANDA MEDIA','band','#adb9ca'],
['BANDA FUERTE','band','#c5c5d2'],['SOGA','rope','#86ccbc'],
['MAT YOGA','mat','#d48bba'],['FOAM ROLLER','roller','#91bed2'],
['AB WHEEL','wheel','#e1bf75'],['SET BANDAS','kit','#a4b8ea']
];
const escapar=s=>s.replace(/[&<>"]/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[v]));
const directorio=join(process.cwd(),'public','assets','mallqui','catalogo-ampliado');
await mkdir(directorio,{recursive:true});
function forma(tipo) {
 const modelos={
 jar:'<rect x="220" y="121" width="200" height="232" rx="29" fill="url(#body)" stroke="{C}" stroke-opacity=".5" stroke-width="3"/><rect x="213" y="101" width="214" height="52" rx="12" fill="url(#lid)"/><path d="M241 165 V335" stroke="white" stroke-opacity=".18" stroke-width="18"/><rect x="233" y="205" width="174" height="101" rx="11" fill="#141e28" stroke="{C}" stroke-opacity=".5"/>',
 bag:'<path d="M224 93 H416 L436 363 Q320 382 204 363Z" fill="url(#bag)" stroke="{C}" stroke-width="4"/><rect x="229" y="101" width="182" height="23" fill="#1c2531"/><rect x="225" y="204" width="190" height="105" rx="10" fill="#15202c" stroke="{C}" stroke-opacity=".5"/>',
 bar:'<g transform="rotate(-9 320 240)"><rect x="144" y="178" width="352" height="130" rx="22" fill="url(#bag)" stroke="{C}" stroke-width="3"/><rect x="174" y="195" width="292" height="94" rx="13" fill="#172331"/></g>',
 bottle:'<rect x="270" y="104" width="100" height="36" rx="8" fill="url(#lid)"/><rect x="247" y="132" width="146" height="238" rx="40" fill="url(#body)" stroke="{C}" stroke-width="3"/><rect x="259" y="207" width="122" height="112" rx="10" fill="#14202d" stroke="{C}" stroke-opacity=".8"/><path d="M274 150 V342" stroke="#fff" stroke-opacity=".2" stroke-width="14"/>',
 can:'<rect x="254" y="105" width="132" height="258" rx="16" fill="url(#metal)" stroke="{C}" stroke-width="3"/><ellipse cx="320" cy="105" rx="66" ry="17" fill="#d2dde4"/><rect x="262" y="184" width="116" height="143" rx="9" fill="#182532"/><path d="M302 197 L340 241 L312 243 L338 309" stroke="{C}" stroke-width="10" fill="none"/>',
 shaker:'<path d="M254 149 H386 L372 371 Q320 390 268 371Z" fill="url(#body)" stroke="{C}" stroke-width="3"/><rect x="235" y="111" width="170" height="52" rx="11" fill="url(#lid)"/><path d="M286 110 V89 H367" stroke="{C}" stroke-width="15" fill="none" stroke-linecap="round"/><rect x="266" y="228" width="108" height="87" rx="9" fill="#182532"/>',
 gloves:'<path d="M144 347 L152 207 Q160 188 175 210 L174 165 Q188 142 201 166 L209 138 Q228 122 237 151 L247 142 Q269 129 277 164 L286 209 Q306 219 310 254 L292 354Z" fill="url(#body)" stroke="{C}" stroke-width="5"/><path d="M496 347 L488 207 Q480 188 465 210 L466 165 Q452 142 439 166 L431 138 Q412 122 403 151 L393 142 Q371 129 363 164 L354 209 Q334 219 330 254 L348 354Z" fill="url(#body)" stroke="{C}" stroke-width="5"/>',
 straps:'<ellipse cx="246" cy="247" rx="76" ry="103" fill="none" stroke="url(#metal)" stroke-width="43"/><ellipse cx="394" cy="247" rx="76" ry="103" fill="none" stroke="url(#metal)" stroke-width="43"/><path d="M210 201 Q246 170 282 201 M358 201 Q394 170 430 201" fill="none" stroke="{C}" stroke-width="26"/>',
 belt:'<path d="M136 230 Q320 128 504 230 L487 315 Q320 235 153 315Z" fill="url(#body)" stroke="{C}" stroke-width="5"/><rect x="262" y="207" width="119" height="100" rx="12" fill="#161d26" stroke="{C}" stroke-width="13"/>',
 band:'<ellipse cx="320" cy="251" rx="172" ry="114" fill="none" stroke="#151a22" stroke-width="52"/><ellipse cx="320" cy="251" rx="172" ry="114" fill="none" stroke="{C}" stroke-width="31"/>',
 rope:'<path d="M192 167 C72 387 562 415 445 167" fill="none" stroke="{C}" stroke-width="14" stroke-linecap="round"/><rect x="164" y="113" width="52" height="93" rx="12" fill="url(#body)" stroke="{C}" stroke-width="4" transform="rotate(-12 193 170)"/><rect x="419" y="113" width="52" height="93" rx="12" fill="url(#body)" stroke="{C}" stroke-width="4" transform="rotate(12 448 170)"/>',
 mat:'<path d="M132 273 L440 183 Q490 183 511 232 L246 338Z" fill="url(#bag)" stroke="{C}" stroke-width="4"/><ellipse cx="210" cy="308" rx="75" ry="48" fill="#1d2532" stroke="{C}" stroke-width="13"/><ellipse cx="210" cy="308" rx="34" ry="20" fill="#111a23" stroke="{C}" stroke-width="5"/>',
 roller:'<g transform="rotate(-15 320 255)"><rect x="157" y="184" width="326" height="137" rx="54" fill="url(#bag)" stroke="{C}" stroke-width="4"/><ellipse cx="157" cy="252" rx="27" ry="68" fill="#25303b" stroke="{C}" stroke-width="7"/><path d="M235 195 V312 M298 195 V312 M360 195 V312 M420 195 V312" stroke="#fff" stroke-opacity=".12" stroke-width="12"/></g>',
 wheel:'<circle cx="320" cy="247" r="129" fill="#111924" stroke="{C}" stroke-width="20"/><circle cx="320" cy="247" r="79" fill="url(#metal)" stroke="#19222d" stroke-width="12"/><rect x="101" y="227" width="197" height="39" rx="16" fill="url(#lid)"/><rect x="342" y="227" width="197" height="39" rx="16" fill="url(#lid)"/>',
 kit:'<ellipse cx="251" cy="213" rx="82" ry="78" fill="none" stroke="#d48598" stroke-width="24"/><ellipse cx="392" cy="212" rx="79" ry="77" fill="none" stroke="#90c8dd" stroke-width="24"/><ellipse cx="320" cy="295" rx="119" ry="80" fill="none" stroke="{C}" stroke-width="20"/><path d="M216 295 L178 380 M418 295 L472 380" stroke="#151d28" stroke-width="23"/><rect x="158" y="354" width="41" height="54" rx="9" fill="{C}"/><rect x="454" y="354" width="41" height="54" rx="9" fill="{C}"/>'
 };
 return modelos[tipo]||modelos.jar;
}
for(let i=0;i<productos.length;i++){
 const [nombre,tipo,color]=productos[i];
 const objeto=forma(tipo).replaceAll('{C}',color);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="460" viewBox="0 0 640 460">'+
 '<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#3a444f"/><stop offset=".6" stop-color="#202a34"/><stop offset="1" stop-color="#101820"/></linearGradient>'+
 '<radialGradient id="glow"><stop stop-color="'+color+'" stop-opacity=".27"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="body"><stop stop-color="#151d27"/><stop offset=".3" stop-color="#6b7d8d"/><stop offset=".6" stop-color="#253342"/><stop offset="1" stop-color="#101922"/></linearGradient>'+
 '<linearGradient id="bag"><stop stop-color="'+color+'"/><stop offset=".32" stop-color="#475664"/><stop offset=".72" stop-color="#26313e"/><stop offset="1" stop-color="'+color+'"/></linearGradient>'+
 '<linearGradient id="metal"><stop stop-color="#506275"/><stop offset=".48" stop-color="#bbc9d8"/><stop offset="1" stop-color="#334456"/></linearGradient>'+
 '<linearGradient id="lid"><stop stop-color="#0b131b"/><stop offset=".5" stop-color="#596b7d"/><stop offset="1" stop-color="#121922"/></linearGradient>'+
 '<filter id="shadow"><feDropShadow dx="0" dy="15" stdDeviation="14" flood-color="#070b12" flood-opacity=".65"/></filter></defs>'+
 '<rect width="640" height="460" fill="url(#bg)"/><ellipse cx="320" cy="220" rx="270" ry="210" fill="url(#glow)"/>'+
 '<path d="M0 393 H640" stroke="#ffffff" stroke-opacity=".1"/><ellipse cx="320" cy="387" rx="195" ry="22" fill="#000" opacity=".3"/>'+
 '<g filter="url(#shadow)">'+objeto+'</g>'+
 '<text x="26" y="36" font-family="Arial,sans-serif" font-size="14" font-weight="800" letter-spacing="3" fill="#f4f6f7">MALLQUI GYM</text>'+
 '<text x="612" y="36" text-anchor="end" font-family="Arial,sans-serif" font-size="13" font-weight="800" fill="'+color+'">NUEVO</text>'+
 '<rect x="206" y="400" width="228" height="30" rx="8" fill="#121b26" stroke="'+color+'" stroke-opacity=".45"/>'+
 '<text x="320" y="420" text-anchor="middle" font-family="Arial,sans-serif" font-size="15" font-weight="800" textLength="204" lengthAdjust="spacingAndGlyphs" fill="#f2f7fa">'+escapar(nombre)+'</text>'+
 '<text x="320" y="450" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" letter-spacing="1" fill="#a7b9c8">IMAGEN ILUSTRATIVA · CATALOGO REFERENCIAL</text></svg>';
 const archivo='mg-n30-'+String(i+1).padStart(2,'0')+'.svg';
 await writeFile(join(directorio,archivo),svg,'utf8');
 console.log('Ilustración creada:',archivo,nombre);
}

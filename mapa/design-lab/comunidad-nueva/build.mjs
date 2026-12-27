import {readFileSync as r,writeFileSync as w} from 'node:fs';const R='/home/user/com/',D=process.argv[2];
const VB={"1": "196 346 127 127", "7": "172 302 175 175", "14": "146 251 231 231", "30": "112 176 311 311"};const {REACCIONES}=await import(R+'mapa/ui/reacciones.js');const u=(b,t)=>`data:${t};base64,${Buffer.from(b).toString('base64')}`,I={};
for(const k in REACCIONES)I[k]=u(REACCIONES[k],'image/svg+xml');for(const d of [1,7,14,30])I['d'+d]=u(r(`${R}mapa/ui/rafaga/dia-${d}.svg`,'utf8').replace(/viewBox="[^"]*"/,'viewBox="'+VB[d]+'"'),'image/svg+xml');
for(const d of [1,7,14,30]){const [x,y,z]=VB[d].split(' ').map(Number),e=z*.42;I['w'+d]=u(r(`${R}mapa/ui/rafaga/dia-${d}.svg`,'utf8').replace(/viewBox="[^"]*"/,`viewBox="${x-e} ${y-e} ${z+2*e} ${z+2*e}"`),'image/svg+xml')}
const p=(k,f)=>I[k]=u(r(R+'assets/v/'+f),'image/webp');
for(const k of ['rachas','entrenos','habitos','fases'])p(k,`insignias/insignia-${k}-1.webp`);p('pasos','insignias/insignia-pasos-2.webp');for(const k of ['voz','foto','conexion','publicar','alentador'])p(k,`insignias/comunidad/insignia-${k}-1.webp`);p('corona','recursos/podio-corona.webp');
const lib=(r(R+'mapa/ui/reacciones.js','utf8')+'\n'+r(R+'mapa/ui/deslizar.js','utf8').replace(/^import .*$/m,'')).replace(/^export /gm,'');
const s=r(D+'/src.html','utf8').replace('/*LIBS*/',()=>lib).replace('/*IMG*/',()=>JSON.stringify(I));w(D+'/index.html',s);console.log(s.length);

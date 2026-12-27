import {readFileSync as r,writeFileSync as w,readdirSync} from 'node:fs';import {dirname} from 'node:path';import {fileURLToPath} from 'node:url';import {execFileSync} from 'node:child_process';
const D=dirname(fileURLToPath(import.meta.url)),R=process.env.APP||'/home/user/com',I={},u=(b,t)=>`data:${t};base64,${Buffer.from(b).toString('base64')}`;
for(const f of readdirSync(D+'/L'))I[f.replace('.webp','')]=u(r(`${D}/L/${f}`),'image/webp');
for(const s of ['sentadilla-barra','press-banca-mancuernas','remo-barra','curl-femoral-maquina','elevaciones-laterales','curl-biceps-mancuernas'])I[s]=u(execFileSync('ffmpeg',['-v','error','-i',`${R}/assets/v/ejercicios/${s}/f1.webp`,'-vf','scale=160:-1','-q:v','3','-f','mjpeg','-']),'image/jpeg');
I.rafaga=u(r(`${R}/mapa/ui/rafaga/dia-30.svg`,'utf8').replace(/viewBox="[^"]*"/,'viewBox="56 120 423 423"'),'image/svg+xml');
const {REACCIONES}=await import(R+'/mapa/ui/reacciones.js');I.fuerza=u(REACCIONES.fuerza,'image/svg+xml');
const o=r(D+'/src.html','utf8').replace('/*IMG*/',()=>JSON.stringify(I));w(D+'/index.html',o);console.log((o.length/1024|0)+' KB');

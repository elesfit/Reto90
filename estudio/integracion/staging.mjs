// Solo modifica la copia temporal de buildStaging, nunca mapa/ ni el Worker.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';

const hash=data=>createHash('sha256').update(data).digest('hex');
function once(s,a,b){
  if(s.split(a).length!==2)throw Error('Cambió el punto de integración de Estudio');
  return s.replace(a,b);
}
export async function includeStudio({root,temp,safeAsset,calendar}){
  if(path.dirname(temp)!==root||!path.basename(temp).startsWith('.dist-staging-build-'))
    throw Error('Se requiere el directorio temporal de staging');
  const src=path.join(root,'estudio'), out=path.join(temp,'estudio');
  const read=async rel=>{
    const file=path.join(src,rel);
    await safeAsset(file);
    return readFile(file);
  };
  await safeAsset(src);
  await safeAsset(path.join(src,'integracion'));
  const patch=await read('integracion/mapa-local.patch');
  const map=path.join(temp,'mapa/legacy-app.js'), ui=path.join(temp,'mapa/ui/compartir.js');
  if(hash(patch)!=='f636978ad3195ba91daaf73f528147c5452257d6027a82668c56d0e2a1afd815'||
     hash(await readFile(map))!=='bc5eadaed2f93bb64de4225a70408b45290e2e456ae313410bb8ca17dfdf69ae'||
     hash(await readFile(ui))!=='d7960c3096363ac52670b232504ccc3c5364932b6258f170e1627fd8eef03850')
    throw Error('Revisar la compatibilidad de Estudio con el mapa antes de generar staging');
  const options={cwd:temp,input:patch,env:{PATH:process.env.PATH,GIT_CEILING_DIRECTORIES:root}};
  execFileSync('git',['apply','--check','-'],options);
  execFileSync('git',['apply','-'],options);
  // El otro piloto de publicación conserva su restricción de localhost.
  await writeFile(map,once(await readFile(map,'utf8'),'STAGING && pilotoLocal() && fresh','STAGING && fresh'));
  const source=once(await readFile(ui,'utf8'),'estudio && pilotoLocal() && !listo','estudio && !listo');
  // El compositor utiliza radios escalares y medidas positivas. Admitir WebViews anteriores.
  const rounded=String.raw`
function studioRoundRect(g,x,y,w,h,r){
  if(g.roundRect)return g.roundRect(x,y,w,h,r);
  const a=Math.min(r,w/2,h/2);
  g.moveTo(x+a,y);
  g.arcTo(x+w,y,x+w,y+h,a);g.arcTo(x+w,y+h,x,y+h,a);
  g.arcTo(x,y+h,x,y,a);g.arcTo(x,y,x+w,y,a);g.closePath();
}
`;
  await writeFile(ui,source.replaceAll('g.roundRect(', 'studioRoundRect(g,')+rounded);
  const vibrar=path.join(temp,'mapa/ui/vibrar.js');
  await writeFile(vibrar,once(await readFile(vibrar,'utf8'),'.btn:not(.ghost,.sec)','.btn:not(.ghost):not(.sec)'));
  await mkdir(out);await mkdir(path.join(out,'integracion'));
  const sums=(await read('SHA256SUMS')).toString().split('\n');
  for(const rel of ['ELESFIT-Estudio-v4.3.html','integracion/datos.js','integracion/sesion.js','integracion/opcionales.js','integracion/puente.js']){
    let data=await read(rel);
    if(!sums.includes(hash(data)+'  ./'+rel))throw Error('Archivo de Estudio sin verificar: '+rel);
    if(calendar){
      const start=calendar.ene27.start;
      if(rel==='integracion/sesion.js')data=once(data.toString(),'2027-02-01T03:00:00Z',start);
      if(rel==='integracion/datos.js'){
        data=once(data.toString(),'Date.UTC(2027,1,v)',"Date.parse('"+start+"')+(v-1)*864e5");
        data=once(data,'const p=ctx.projection;','const p=null; // Sin premios en el calendario simulado.');
      }
      if(rel==='integracion/opcionales.js')data=once(data.toString(),'return !!host.badges;','return false;');
    }
    await writeFile(path.join(out,rel),data,{flag:'wx'});
  }
}

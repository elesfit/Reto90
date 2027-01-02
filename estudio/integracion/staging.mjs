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
  const patch=await read('integracion/mapa-qa.patch');
  const map=path.join(temp,'mapa/legacy-app.js'), ui=path.join(temp,'mapa/ui/compartir.js');
  if(hash(patch)!=='7f7447d7611180b937cce3d4cee20f9f7bbe6a9ebc5894bf52c067b57c364859'||
     hash(await readFile(map))!=='609e7e791563aafee46c3d8fa46c6eae9e2ba59309ed312b45edf07ab940f845'||
     hash(await readFile(ui))!=='a1dc5dc3005d364b0547107e7c198f271071ae56debd8ea5a3d169205ee18e4b')
    throw Error('Revisar la compatibilidad de Estudio con el mapa antes de generar staging');
  const options={cwd:temp,input:patch,env:{PATH:process.env.PATH,GIT_CEILING_DIRECTORIES:root}};
  execFileSync('git',['apply','--check','-'],options);
  execFileSync('git',['apply','-'],options);
  const source=await readFile(ui,'utf8');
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

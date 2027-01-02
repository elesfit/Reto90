// Únicamente para una página de prueba del mismo origen. No abre menús de publicación.
import {preparar,vigente} from './datos.js';
export async function generarPNG(ctx,id,height=1920,{signal}={}){
  const live=()=>!signal?.aborted&&vigente(ctx);
  if(!live()||![1920,1350,1080].includes(height))return null;
  if(!/^[PSRMFC]0[123]$/.test(id))return null;
  const model=preparar(ctx)?.[id];
  if(!model)return null;
  const frame=document.createElement('iframe');
  frame.hidden=true;
  let timer,cancel;
  try{
    const stopped=new Promise(resolve=>{
      cancel=()=>resolve(false);

      frame.onerror=cancel;
      timer=setTimeout(cancel,20000);
      signal?.addEventListener('abort',cancel,{once:true});
    });
    const loaded=new Promise(resolve=>{frame.onload=()=>resolve(true)});
    frame.src=new URL('../ELESFIT-Estudio-v4.3.html#reto90',import.meta.url).href;
    document.body.append(frame);
    if(!await Promise.race([loaded,stopped])||!live())return null;
    const blob=await Promise.race([frame.contentWindow.renderReto90(id,model,height),stopped]);
    if(!blob||blob.type!=='image/png'||!live())return null;
    const latest=preparar(ctx)?.[id];
    return latest?.photo===model.photo&&JSON.stringify(latest)===JSON.stringify(model)&&live()?blob:null;
  }catch{return null}
  finally{
    clearTimeout(timer);
    signal?.removeEventListener('abort',cancel);
    frame.remove();
  }
}

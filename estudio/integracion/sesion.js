import {extra,disponibles,campos,detalles,remoto} from './opcionales.js';
import {validatePlatformAccess} from '../../mapa/platform-access.js';
import {preparar,vigente} from './datos.js';
import {generarPNG} from './puente.js';

const inicio=Date.parse('2027-02-01T03:00:00Z');
const grupo=r=>r?.editionId==='ELESFIT_90' && r.groupId==='ene27' && !r.beta &&
  !r.withdrawn && !r.excluded && !r.blocked && r.eligible!==false;
const tipos={S01:'entreno',P02:'entreno',F03:'entreno',S02:'progreso',C02:'progreso',
  S03:'pasos',R01:'racha',C01:'semana',R02:'semana'};

function contexto(host,id,signal){
  const opt=Object.prototype.hasOwnProperty.call(extra,id);
  const type=opt?extra[id][0]:tipos[id];
  if((!opt&&!Object.prototype.hasOwnProperty.call(tipos,id))||host.type!==(type==='pasos'?'progreso':type))return null;
  const active=()=>!signal?.aborted && host.current()===true;
  const eligible=()=>host.project==='elesfit-90-staging' && grupo(host.auth) &&
    host.auth.authorized===true && host.auth.access==='read-write';
  return {edition:'E01',type,active,eligible,make:host.make,leerSemana:host.week};
}
export function opciones(host){
  const base=Object.keys(tipos).filter(id=>preparar(contexto(host,id))?.[id]);
  if(!host.interactive)return base;
  return base.concat(disponibles(host).filter(id=>vigente(contexto(host,id,undefined))&&
    (id!=='F01'||base.includes('P02'))));
}

// Solo el cliente autenticado del mapa consulta al Worker. Ningún token pasa al iframe.
export async function exportar(host,id,height,signal,render=generarPNG,read=()=>({})){
  try{
    const ctx=contexto(host,id,signal);
    if(!vigente(ctx)||![1920,1350,1080].includes(height))return null;
    const dia=()=>host.make({piloto:true,kilos:false})?.dia;
    const day=dia(), form=read(), unchanged=()=>vigente(ctx)&&day===dia()&&
      form.photo===read().photo&&JSON.stringify(form)===JSON.stringify(read());
    const local=()=>({...ctx,...detalles(host,id,read)});
    const remote=['M01','M02','M03','C03'].includes(id);
    const initial=remote?null:preparar(local())?.[id];
    if(!remote&&!initial)return null;
    const same=(a,b)=>!!a&&!!b&&a.photo===b.photo&&JSON.stringify(a)===JSON.stringify(b);
    async function check(){
      if(!unchanged())return null;
      const raw=await host.access();
      const {reto,serverNow}=validatePlatformAccess(raw);
      if(!(raw.ok===true && unchanged() && grupo(reto) && reto.state==='read-write' &&
        Date.parse(reto.startAt)===inicio && Date.parse(reto.endAt)===inicio+90*864e5 &&
        day===1+Math.floor((serverNow-inicio)/864e5)))return null;
      const values=await remoto(host,id,read,day);
      if(!values||!unchanged())return null;
      const data={...local(),...values};
      const model=preparar(data)?.[id];
      if(!model||(!remote&&!same(initial,model)))return null;
      return {data,model};
    }
    const first=await check();
    if(!first||!unchanged())return null;
    const png=await render(first.data,id,height,{signal});
    if(!png||png.type!=='image/png'||!png.size)return null;
    const last=await check();
    return last&&same(first.model,last.model)&&unchanged()?png:null;
  }catch{return null}
}

export function montar(host,container,signal,toast){
  const ids=opciones(host);
  if(!ids.length||signal.aborted)return;
  const names={S01:'Serie',P02:'Última serie',F03:'Tinta',S02:'Tramo',C02:'Constelación',
    S03:'Pasos',R01:'Encendido',C01:'Balance',R02:'Semana'};
  const panel=document.createElement('div');
  panel.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:6px';
  const select=(label,list)=>{
    const s=document.createElement('select');
    s.setAttribute('aria-label',label);
    s.style.cssText='background:#191919;color:white;border:1px solid #555;border-radius:10px;min-height:44px;padding:4px';
    for(const [k,v] of list)s.add(new Option(v,k));
    panel.append(s);
    return s;
  };
  const design=select('Diseño de Estudio',ids.map(id=>[id,names[id]||extra[id][1]]));
  const format=select('Formato',[[1920,'9:16'],[1350,'4:5'],[1080,'1:1']]);
  const read=campos(panel,design);
  const button=document.createElement('button');
  button.type='button';
  button.textContent='Guardar PNG';
  button.style.cssText='background:#ba1726;color:white;border-radius:10px;min-height:44px;padding:8px';
  panel.append(button);
  panel.style.maxHeight='32vh';
  panel.style.overflowY='auto';
  const group=document.createElement('details');
  const title=document.createElement('summary');
  title.textContent='ELESFIT Estudio · Guardar diseño';
  title.style.cssText='cursor:pointer;padding:12px;color:white;font:600 14px system-ui;background:#28282b;border-radius:10px';
  const help=document.createElement('p');
  help.textContent='El PNG usa tus datos del reto. Las capas de la vista anterior se editan por separado.';
  help.style.cssText='font:13px system-ui;color:#ddd;margin:6px';
  group.append(title,help,panel);
  container.prepend(group);
  button.onclick=async()=>{
    if(button.disabled)return;
    button.disabled=design.disabled=format.disabled=true;
    button.textContent='Preparando…';
    try{
      const id=design.value, h=Number(format.value);
      const png=await exportar(host,id,h,signal,generarPNG,read);
      if(signal.aborted||!panel.isConnected||!host.current())return;
      if(!png)return toast('No se pudo verificar el diseño. Revisá los campos, permisos y datos disponibles.');
      const link=document.createElement('a');
      const tag=['C03','M02'].includes(id)?'-provisional':['M01','M03'].includes(id)?'-muestra':'';
      link.download='ELESFIT-'+id+tag+'-'+h+'.png';
      link.href=URL.createObjectURL(png);
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      link.click();
    }finally{
      button.disabled=design.disabled=format.disabled=false;
      button.textContent='Guardar PNG';
    }
  };
}

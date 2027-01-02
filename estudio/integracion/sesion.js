import {validatePlatformAccess} from '../../mapa/platform-access.js';
import {preparar,vigente} from './datos.js';
import {generarPNG} from './puente.js';

const inicio=Date.parse('2027-02-01T03:00:00Z');
const grupo=r=>r?.editionId==='ELESFIT_90' && r.groupId==='ene27' && !r.beta &&
  !r.withdrawn && !r.excluded && !r.blocked && r.eligible!==false;
const tipos={S01:'entreno',P02:'entreno',F03:'entreno',S02:'progreso',C02:'progreso',
  S03:'pasos',R01:'racha',C01:'semana',R02:'semana'};

function contexto(host,id,signal){
  const type=tipos[id];
  if(!Object.prototype.hasOwnProperty.call(tipos,id)||host.type!==(type==='pasos'?'progreso':type))return null;
  const active=()=>!signal?.aborted && host.current()===true;
  const eligible=()=>host.project==='elesfit-90-staging' && grupo(host.auth) &&
    host.auth.authorized===true && host.auth.access==='read-write';
  return {edition:'E01',type,active,eligible,make:host.make,leerSemana:host.week};
}
export function opciones(host){
  return Object.keys(tipos).filter(id=>preparar(contexto(host,id))?.[id]);
}

// Solo el cliente autenticado del mapa consulta al Worker. Ningún token pasa al iframe.
export async function exportar(host,id,height,signal,render=generarPNG){
  try{
    const ctx=contexto(host,id,signal);
    if(!vigente(ctx)||![1920,1350,1080].includes(height))return null;
    const dia=()=>host.make({piloto:true,kilos:false})?.dia;
    const day=dia(), snapshot=()=>JSON.stringify(preparar(ctx)?.[id]);
    const original=snapshot();
    if(!original)return null;
    async function permitido(){
      if(!vigente(ctx))return false;
      const raw=await host.access();
      const {reto,serverNow}=validatePlatformAccess(raw);
      return raw.ok===true && vigente(ctx) && grupo(reto) && reto.state==='read-write' &&
        Date.parse(reto.startAt)===inicio && Date.parse(reto.endAt)===inicio+90*864e5 &&
        day===1+Math.floor((serverNow-inicio)/864e5) && day===dia() && original===snapshot();
    }
    if(!await permitido()||!vigente(ctx))return null;
    const png=await render(ctx,id,height,{signal});
    if(!png||png.type!=='image/png'||!png.size||!await permitido()||!vigente(ctx))return null;
    return png;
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
  const design=select('Diseño de Estudio',ids.map(id=>[id,names[id]]));
  const format=select('Formato',[[1920,'9:16'],[1350,'4:5'],[1080,'1:1']]);
  const button=document.createElement('button');
  button.type='button';
  button.textContent='Guardar PNG';
  button.style.cssText='background:#ba1726;color:white;border-radius:10px;min-height:44px;padding:8px';
  panel.append(button);
  container.prepend(panel);
  button.onclick=async()=>{
    if(button.disabled)return;
    button.disabled=design.disabled=format.disabled=true;
    button.textContent='Preparando…';
    try{
      const id=design.value, h=Number(format.value);
      const png=await exportar(host,id,h,signal);
      if(signal.aborted||!panel.isConnected||!host.current())return;
      if(!png)return toast('Revisá tu conexión y volvé a abrir el diseño para actualizar los datos.');
      const link=document.createElement('a');
      link.download='ELESFIT-'+id+'-'+h+'.png';
      link.href=URL.createObjectURL(png);
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      link.click();
    }finally{
      button.disabled=design.disabled=format.disabled=false;
      button.textContent='Guardar PNG';
    }
  };
}

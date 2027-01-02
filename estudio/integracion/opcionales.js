// Valores locales elegidos por la persona. Los datos privados remotos se leen al guardar.
export const extra={
  P01:['entreno','Marca'], F01:['entreno','Silueta'], P03:['fase','Ascenso'],
  R03:['progreso','Volví'], F02:['progreso','Pie de foto'],
  M02:['progreso','Ranking provisional'], C03:['progreso','Puntaje provisional'],
  M01:['progreso','Insignia · muestra'], M03:['progreso','Finisher · muestra']
};
export function disponibles(host){
  return Object.keys(extra).filter(id=>{
    if(host.type!==extra[id][0])return false;
    if(id==='P01')return !!host.record?.();
    if(id==='P03')return host.phase?.()?.won===true;
    if(id==='M02'||id==='C03')return !!host.ranking;
    if(id==='M01'||id==='M03')return !!host.badges;
    return true;
  });
}
export function campos(panel,design){
  const box=document.createElement('div');
  box.style.cssText='display:flex;gap:6px;flex-wrap:wrap;max-width:100%;font:14px system-ui;color:white';
  panel.append(box);
  let fields;
  function input(key,label,kind='text',max=30){
    const wrap=document.createElement('label');
    wrap.textContent=label+' ';
    wrap.style.cssText='display:block;max-width:100%;line-height:1.4';
    const el=document.createElement(Array.isArray(kind)?'select':'input');
    if(Array.isArray(kind))for(const item of kind)el.add(new Option(item,item));
    else if(kind==='text')el.maxLength=max;
    else el.type=kind;
    if(kind==='file')el.accept='image/jpeg,image/png,image/webp';
    el.style.cssText='max-width:100%;min-height:36px;background:#222;color:white;border:1px solid #555;border-radius:6px';
    fields[key]=el;wrap.append(el);box.append(wrap);
  }
  function refresh(){
    fields={};box.textContent='';
    const id=design.value;
    if(id==='F01'||id==='F02'){
      input('photo','Foto','file');
      input('photoConsent','Usar esta foto en el PNG','checkbox');
      fields.photo.onchange=()=>{fields.photoConsent.checked=false};
      if(id==='F01'){
        input('muscle','Grupo',['Pecho','Espalda','Hombros','Brazos','Core','Piernas']);
        input('side','Lado',['Izquierda','Derecha']);
      }else{
        input('line1','Título');input('line2','Segunda línea opcional');
      }
    }
    if(id==='R03'){
      input('message','Tu frase','text',36);
      input('face','Rafi',['cara-guino','cara-risa','enfocado']);
    }
    if(id==='M02'||id==='C03')input('consent','Consultar y usar mi resultado provisional','checkbox');
    if(id==='M01')input('badgeId','Insignia obtenida',['day-01','week-01','phase-01','phase-02','day-30','day-60','day-90','finisher','champion','elite','top-05','transformation','discipline','resilience','companion']);
  }
  design.addEventListener('change',refresh);refresh();
  return ()=>Object.fromEntries(Object.entries(fields).map(([key,el])=>[key,
    el.type==='file'?el.files[0]:el.type==='checkbox'?el.checked:el.value.trim()]));
}

export function detalles(host,id,read){
  const form=read();
  if(id==='P01'){
    const record=host.record();
    return {type:'marca',exercise:record?.exercise,readRecord:()=>record};
  }
  if(id==='P03')return {type:'fase',phase:host.phase()?.phase,won:host.phase()?.won};
  if(id==='R03')return {type:'mensaje',explicit:true,message:form.message,face:form.face};
  if(id==='F01'||id==='F02')return {type:id==='F01'?'entreno':'foto',photo:form.photo,
    photoConsent:form.photoConsent,muscle:form.muscle,side:form.side,line1:form.line1,line2:form.line2};
  return {};
}
export async function remoto(host,id,read,day){
  if(id==='M02'||id==='C03'){
    if(read().consent!==true)return null;
    const table=await host.ranking();
    if(!table||table.ok!==true||table.throughDay>day||read().consent!==true)return null;
    return {type:'ranking',consent:true,table};
  }
  if(id==='M01'||id==='M03'){
    const projection=await host.badges();
    return {type:'monolito',badgeId:id==='M03'?'finisher':read().badgeId,projection};
  }
  return {};
}

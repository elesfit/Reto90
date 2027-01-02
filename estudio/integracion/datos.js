// Proyección E01 de solo lectura. No se entrega el objeto de la app al lienzo.
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const day=v=>integer(v,1,90);
const dateOf=v=>new Date(Date.UTC(2027,1,v)).toISOString().slice(0,10);
const allowed=(ctx)=>ctx?.edition==='E01'&&ctx?.active?.()===true&&ctx?.eligible?.()===true;
export function vigente(ctx){
  try{return allowed(ctx)}catch{return false}
}
const badgeIDs=['week-01','phase-01','phase-02','day-01','day-30','day-60','day-90','finisher','champion','elite','top-05','transformation','discipline','resilience','companion'];
const clean=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max&&!/[\x00-\x1f]/.test(s);
const photoOK=ctx=>ctx.photoConsent===true&&ctx.photo instanceof Blob&&ctx.photo.size>0&&
  ['image/jpeg','image/png','image/webp'].includes(ctx.photo.type);
export function preparar(ctx){
  if(!vigente(ctx))return null;
  const models=Object.create(null);
  try{
    if(ctx.type==='monolito'){
      // Esta rama de la app solo expone una proyección no oficial.
      const p=ctx.projection;
      if(!p||p.version!=='monolito-relieve-v1'||p.edition!=='2027-02'||p.official!==false||
        p.bonusPoints!==0||!Array.isArray(p.badges)||p.badges.length!==15||
        new Set(p.badges.map(b=>b.id)).size!==15||!p.badges.every(b=>badgeIDs.includes(b.id)&&
        ['earned','pending','locked'].includes(b.state)&&b.assetState===(b.state==='earned'?'earned':'locked')))return null;
      const badge=p.badges.find(b=>b.id===ctx.badgeId&&b.state==='earned');
      if(!badge)return null;
      models.M01={badge:badge.id,sample:true};
      if(badge.id==='finisher')models.M03={sample:true};
    }else if(ctx.type==='mensaje'){
      if(ctx.explicit!==true||!clean(ctx.message,36)||!['cara-guino','cara-risa','enfocado'].includes(ctx.face))return null;
      models.R03={phrase:ctx.message,face:ctx.face};
    }else if(ctx.type==='foto'){
      if(!photoOK(ctx)||!clean(ctx.line1,30)||(ctx.line2&&!clean(ctx.line2,30)))return null;
      models.F02={line1:ctx.line1,line2:ctx.line2||'',stamp:'',photo:ctx.photo};
    }else if(ctx.type==='marca'){
      const mark=ctx.readRecord();
      if(!['kg','reps'].includes(mark?.tipo)||!clean(ctx.exercise,26)||/kg|kilos?/i.test(ctx.exercise))return null;
      models.P01={lift:ctx.exercise};
    }else if(ctx.type==='ranking'){
      const t=ctx.table;
      if(ctx.consent!==true||!t||t.fixture||t.published===false||
        !(t.provisional===true||t.published===true&&t.stage==='provisional')||
        (t.stage!=null&&t.stage!=='provisional')||!day(t.throughDay)||!Array.isArray(t.rows))return null;
      const self=t.rows.filter(r=>r?.me===true);
      if(self.length!==1)return null;
      const me=self[0];
      if(me.withdrawn||me.excluded||me.eligible===false||!integer(me.total,1,10000)||!integer(me.rank,1,100))return null;
      const date=dateOf(t.throughDay);
      models.M02={rank:me.rank,cut:date};
      // Los puntos diarios o semanales de mine no son categorías acumuladas.
      models.C03={eps:me.total,asof:date};
    }else{
      if(!['entreno','racha','semana','progreso','pasos','fase'].includes(ctx.type))return null;
      const data=ctx.make({kilos:false,piloto:true});
      if(!data||data.fixture||!day(data.dia))return null;
      switch(ctx.type){
        case 'entreno':{
          if(!['serie','series'].includes(data.unit)||!/^\d{1,2}$/.test(String(data.big)))return null;
          const count=Number(data.big),title=data.sub?.split(' · ')[0]?.trim();
          if(!integer(count,1,99)||!title||title.length>64||/\b(?:kg|kilos?)\b|[\x00-\x1f]/i.test(title))return null;
          const raw=data.stats?.find(a=>Array.isArray(a)&&['minuto','minutos'].includes(a[1]))?.[0];
          const time=integer(raw,1,999)?raw:null;
          models.S01={work:title,count,time};
          if(time!==null){
            models.P02={routine:title,sets:count,mins:time};
            if(photoOK(ctx)&&['Pecho','Espalda','Hombros','Brazos','Core','Piernas'].includes(ctx.muscle)&&['Izquierda','Derecha'].includes(ctx.side)){
              models.F01={muscle:ctx.muscle,side:ctx.side,duration:time,volume:count,photo:ctx.photo};
            }
            models.F03={title3:title,length3:time,reps3:count};
          }
          break;
        }
        case 'fase':
          if(ctx.won!==true||!integer(ctx.phase,1,3)||data.title!=='Fase '+ctx.phase+' superada')return null;
          models.P03={phase:ctx.phase,day:data.dia};break;
        case 'racha':
          if(!day(data.st)||data.st>data.dia)return null;
          models.R01={streak:data.st};break;
        case 'progreso':
          models.S02={journey:data.dia,stage:null};
          models.C02={actual:data.dia};break;
        case 'pasos':{
          const pos=data.dia-1,week=Math.floor(pos/7)+1;
          const steps=ctx.leerSemana(week)?.p?.[pos%7];
          if(!integer(steps,0,999999))return null;
          models.S03={steps,goal:null};break;
        }
        case 'semana':{
          const {semana:w,sesiones:ss,descansos:rest}=data;
          if(!integer(w,1,13)||w>Math.ceil(data.dia/7)||!Array.isArray(ss)||!integer(ss.length,1,4))return null;
          const length=w===13?6:7,elapsed=Math.min(length,data.dia-(w-1)*7);
          const minutes=Array.from({length:7},(_,i)=>i<elapsed?0:null);
          const dates=new Set();let total=0,known=0,undated=false;
          for(const s of ss){
            if(!s)return null;
            const timed=integer(s.min,0,1440);
            if(timed){total+=s.min;known++}
            if(s.dia==null){undated=true;continue}
            if(!integer(s.dia,0,elapsed-1))return null;
            dates.add(s.dia);
            const prev=minutes[s.dia];
            minutes[s.dia]=!timed||prev===null?null:prev+s.min;
            if(minutes[s.dia]>1440)return null;
          }
          if(undated)minutes.fill(null);
          models.C01={week:w,numberwork:ss.length,minutes,total:known?total:null,partial:known!==ss.length,undated,length};
          // Las sesiones extra o movidas no acreditan por sí mismas el plan.
          if(!undated&&dates.size===ss.length&&Array.isArray(rest)&&rest.length===7&&
            Array.from(rest).every(x=>typeof x==='boolean')&&rest.slice(0,length).filter(x=>!x).length===3){
            const flags=ctx.leerSemana?.(w)?.s;
            if(Array.isArray(flags)&&flags.length>=3&&flags.slice(0,3).filter(Boolean).length===Array.from(dates).filter(i=>!rest[i]).length&&
               !Array.from(dates).some(i=>rest[i])){
              models.R02={wk:w,states:rest.map((off,i)=>dates.has(i)?0:off?1:2)};
            }
          }
          break;
        }
      }
    }
    if(!vigente(ctx)||!Object.keys(models).length)return null;
    if(ctx.sample===true)for(const m of Object.values(models))m.sample=true;
    return models;
  }catch{return null}
}

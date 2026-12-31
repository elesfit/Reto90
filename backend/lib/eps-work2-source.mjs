// Preliminary read-only bridge for Work 2's published v1 wire contract.
// Work 2 owns authenticated reads and source validation. These observations
// are not EPS decisions, verified evidence, or comparable PR records.
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const flag=v=>v===0||v===1||typeof v==='boolean';
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const revision=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(v)&&Number.isFinite(Date.parse(v));
const slots=[0,2,4,5],sources=new Set([null,'manual','web-motion','android-sensor','legacy']);
const openings={1:1,30:29,60:57,90:85};
const metrics={peso:'kg',cin:'cm',cad:'cm',flex:'reps',sent:'reps',pla:'seconds',gob:'reps',gkg:'kg'};
const goalValues=['','muscle','fat-loss','recomposition','fitness'];
const routine=(week,slot)=>week===13?['f3a','f3b',null,null][slot]:slot===3?(week>=9?'fc':null):`f${week<=4?1:week<=8?2:3}${(week+slot)%2===1?'a':'b'}`;
const sizes={f1a:5,f1b:5,f2a:6,f2b:6,f3a:6,f3b:6,fc:4};
function wire(record){check(record?.ok===true&&Object.hasOwn(record,'data')&&(record.data===null?record.revision===null:revision(record.revision)),'Invalid Work 2 revision');return record.data;}

// Server-authorized, complete current response per week; no merging revisions.
// observedThrough includes the currently open day, unlike EPS completed-day cutoff.
export function normalizeWeeklySource({week,response,observedThrough}){
  check(integer(week,1,13)&&integer(observedThrough,0,90),'Invalid week/cutoff');
  check(response?.enabled===true,'Weekly source unavailable');
  const data=wire(response);if(data===null)return {week,present:false,training:[],activity:[],legacyLoads:[],checkIn:null};
  const start=(week-1)*7+1;check(data.day===start&&start<=observedThrough,'Invalid weekly day');
  const h=data.habits;
  check(Array.isArray(data.sessions)&&data.sessions.length===4&&data.sessions.every(flag)&&h&&Array.isArray(h.steps)&&h.steps.length===7&&h.steps.every(v=>integer(v,0,99999))&&Array.isArray(h.daily)&&h.daily.length===7&&h.daily.every(flag)&&flag(h.checkIn)&&data.loads&&typeof data.loads==='object'&&!Array.isArray(data.loads),'Invalid weekly payload');
  if(h.stepSources!==undefined)check(Array.isArray(h.stepSources)&&h.stepSources.length===7&&h.stepSources.every((s,i)=>sources.has(s)&&(s!==null||h.steps[i]===0)),'Invalid step source');
  if(h.habitRecorded!==undefined)check(Array.isArray(h.habitRecorded)&&h.habitRecorded.length===7&&h.habitRecorded.every((v,i)=>typeof v==='boolean'&&(v||!h.daily[i])),'Invalid habit presence');
  // El Día Difícil cuida la racha y no suma puntos: acá solo se revisa que esté bien formado.
  if(h.hard!==undefined)check(Array.isArray(h.hard)&&h.hard.length===7&&h.hard.every(flag),'Invalid hard day');
  // El desafío de fin de semana da un Escudo y tampoco suma puntos.
  if(h.weekend!==undefined)check(flag(h.weekend),'Invalid weekend challenge');
  // Día en que se hizo cada sesión. El punto sigue siendo del lugar del plan: cambiar de día no suma ni resta.
  const actual=data.sessionDays,picked=data.trainingDays;
  if(actual!==undefined)check(Array.isArray(actual)&&actual.length===4&&actual.every(d=>d===null||(integer(d,0,6)&&start+d<=observedThrough&&start+d<=90)),'Invalid session day');
  if(picked!==undefined)check(Array.isArray(picked)&&picked.length===3&&picked.every((d,i)=>integer(d,0,6)&&(!i||d>picked[i-1])),'Invalid training days');
  const occurred=s=>start+(actual?.[s]??slots[s]);
  const modalities=data.sessionModalities;
  if(modalities!==undefined)check(Array.isArray(modalities)&&modalities.length===4&&modalities.every((m,i)=>m===null||(['gym','casa'].includes(m)&&routine(week,i)!==null&&occurred(i)<=observedThrough)),'Invalid session modality');
  const training=[],activity=[],legacyLoads=[];
  for(let s=0;s<4;s++){
    const day=start+slots[s],r=routine(week,s);
    check(!data.sessions[s]||(r&&occurred(s)<=observedThrough&&day<=90),'Future or unavailable session');
    if(r&&day<=observedThrough&&day<=90)training.push({day,occurredDay:occurred(s),slot:s,routine:r,modality:modalities?.[s]??null,declaredComplete:data.sessions[s]?true:null,sets:[],verification:'unverified',comparable:false});
  }
  for(const [key,value] of Object.entries(data.loads)){
    const parts=key.split('|'),[r,e,w,s]=parts;
    check([3,4].includes(parts.length)&&Object.hasOwn(sizes,r)&&/^\d$/.test(e)&&Number(e)<sizes[r]&&w===String(week)&&value&&typeof value==='object','Invalid training key');
    check(value.sets===undefined||(Array.isArray(value.sets)&&value.sets.length<=12&&value.sets.every(x=>x===null||(x&&typeof x.kg==='string'&&typeof x.reps==='string'&&flag(x.done)))),'Invalid set data');
    if(parts.length===3){legacyLoads.push({routine:r,exerciseIndex:Number(e),verification:'unverified',comparable:false});continue;}
    check(/^[0-3]$/.test(s)&&routine(week,Number(s))===r,'Invalid session slot');
    const session=training.find(t=>t.slot===Number(s));if(!session&&occurred(Number(s))<=observedThrough)continue; // hecha antes de su lugar en el plan
    check(session,'Future session load');
    for(const [position,set] of (value.sets??[]).entries())if(set!==null)session.sets.push({exerciseIndex:Number(e),position,kg:set.kg,reps:set.reps,done:Boolean(set.done)});
    // Summary load is intentionally not interpreted as a set or PR.
  }
  for(let i=0;i<7;i++){
    const day=start+i,source=h.stepSources?.[i]??(h.steps[i]>0?'legacy':null),habitPresent=h.habitRecorded?.[i]??Boolean(h.daily[i]);
    const present=source!==null||habitPresent;
    check(!present||(day<=90&&day<=observedThrough),'Future or out-of-edition activity');
    if(day<=90&&day<=observedThrough)activity.push({day,steps:source===null?null:h.steps[i],source,habit:habitPresent?Boolean(h.daily[i]):null,verification:'unverified'});
  }
  check(!h.checkIn||start+5<=observedThrough,'Future check-in');
  return {week,present:true,revision:response.revision,training,activity,legacyLoads,checkIn:h.checkIn?{day:start+5,verification:'unverified'}:null};
}

export function normalizeAssessmentSource({milestone,response,observedThrough}){
  check(Object.hasOwn(openings,milestone)&&integer(observedThrough,0,90),'Invalid assessment milestone');
  const data=wire(response);if(data===null)return {milestone,present:false};
  check(observedThrough>=openings[milestone]&&['gym','casa'].includes(data.modality)&&data.metrics&&typeof data.metrics==='object','Invalid assessment');
  const values=Object.entries(data.metrics).map(([key,value])=>{
    check(Object.hasOwn(metrics,key)&&!(data.modality==='casa'&&['gob','gkg'].includes(key))&&typeof value==='string'&&/^\d+(?:\.\d{1,2})?$/.test(value)&&Number.isFinite(Number(value)),'Invalid metric');
    return {metric:key,unit:metrics[key],value:Number(value)};
  });
  check(values.length>0,'Empty assessment');
  return {milestone,opensDay:openings[milestone],present:true,modality:data.modality,values,revision:response.revision,measuredDay:null,verification:'unverified',complete:null};
}

export function normalizeCurrentGoal(response){
  check(response?.ok===true&&(response.goal===null?response.revision===null:goalValues.includes(response.goal)&&revision(response.revision)),'Invalid goal response');
  return {goal:response.goal,revision:response.revision,state:response.goal===null?'missing':response.goal===''?'unset':'declared',approvedRubric:false};
}

// No submitted or verified EPS event is synthesized from a mutable snapshot.
export function preliminarySourceProjection({weeks,assessments,goal,observedThrough}){
  check(Array.isArray(weeks)&&Array.isArray(assessments)&&integer(observedThrough,0,90),'Invalid snapshot collection');
  check(new Set(weeks.map(x=>x.week)).size===weeks.length&&new Set(assessments.map(x=>x.milestone)).size===assessments.length,'Duplicate snapshot');
  return {version:'work2-source-v1',official:false,observedThrough,goal:normalizeCurrentGoal(goal),weeks:weeks.map(x=>normalizeWeeklySource({...x,observedThrough})),assessments:assessments.map(x=>normalizeAssessmentSource({...x,observedThrough})),verifiedDecisions:[],personalRecords:[],rankingEligible:false};
}

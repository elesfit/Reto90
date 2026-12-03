import {buildPlan,scoreEPS,compareCandidates,MAX} from './eps-policy.mjs';

const DAYS=Array.from({length:90},(_,i)=>i+1);
const CATS=Object.keys(MAX);
const MODES=['normal','deload','rest','adapted','paused'];
const VALID_STATUS=['verified','pending','rejected'];
const key=s=>`${s.category}:${s.day}`;
const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const number=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const nonempty=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
const round=x=>Math.round(x*100)/100;

export function validateTrackingPlan(plan){
  check(Array.isArray(plan)&&plan.length<=630,'Invalid plan');
  const seen=new Set();
  for(const s of plan){check(CATS.includes(s.category)&&int(s.day,1,90)&&MODES.includes(s.mode)&&!seen.has(key(s)),'Invalid plan slot');seen.add(key(s));}
  for(const d of DAYS)check(seen.has(`discipline:${d}`),'Missing discipline day');
  for(const c of ['sport','functional','evaluation']){
    const expected=c==='evaluation'?[1,30,60,90]:[30,60,90];const actual=plan.filter(s=>s.category===c).map(s=>s.day).sort((a,b)=>a-b);
    check(JSON.stringify(actual)===JSON.stringify(expected),'Invalid checkpoint schedule');
  }
  for(const c of CATS)check(plan.some(s=>s.category===c),'Missing category');
  return plan;
}

// Server calendar only; day zero is prelaunch, day 90 is final completed day.
export function elapsedChallengeDays(startDate, now){
  check(/^\d{4}-\d{2}-\d{2}$/.test(startDate)&&now instanceof Date&&Number.isFinite(+now),'Invalid calendar');
  const start=Date.parse(`${startDate}T00:00:00Z`);
  check(Number.isFinite(start)&&new Date(start).toISOString().slice(0,10)===startDate,'Invalid start date');
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
  return Math.max(0,Math.min(90,Math.floor((Date.UTC(+parts.year,+parts.month-1,+parts.day)-start)/86400000)));
}

// Mode and goalRef are set by the authorized plan service, never by the browser.
export function createTrackingPlan({trainingDays,activityDays=DAYS,recoveryDays=DAYS,deloadDays=[],goalRefs={}}){
  check(Array.isArray(deloadDays)&&deloadDays.every(d=>int(d,1,90)),'Invalid deload calendar');
  const slots=buildPlan({trainingDays,activityDays,recoveryDays});
  return validateTrackingPlan(slots.map(s=>({...s,mode:deloadDays.includes(s.day)&&s.category==='training'?'deload':'normal',goalRef:goalRefs[key(s)]??null})));
}

// Preserve every original opportunity and its denominator. A clinician/coach-approved
// pause can replace a due training action with a no-exertion check-in. No automatic credit.
// Move a future slot only to a free future date of the same category. Past is immutable.
export function adaptPlan({plan,completedThrough,changes,approvalRef}){
  validateTrackingPlan(plan);
  check(int(completedThrough,0,90)&&Array.isArray(changes)&&nonempty(approvalRef),'Approval required');
  const original=new Map(plan.map(s=>[key(s),s]));
  check(original.size===plan.length,'Duplicate plan slot');
  const edits=new Map();
  for(const change of changes){
    const k=key(change); const old=original.get(k);
    check(old&&old.day>completedThrough&&!edits.has(k),'Only future slots may be changed');
    check(['training','activity','recovery','sport','functional'].includes(old.category),'Protected slot');
    check(MODES.includes(change.mode),'Invalid mode');
    const day=change.newDay??old.day;
    check(int(day,completedThrough+1,90),'Invalid new day');
    check(day===old.day||['training','activity','recovery'].includes(old.category),'Protected checkpoint');
    check(nonempty(change.goalRef),'Adaptation requires a goal or safe alternative');
    edits.set(k,{...old,day,mode:change.mode,goalRef:change.goalRef,approvalRef});
  }
  const result=plan.map(s=>edits.get(key(s))??{...s});
  check(new Set(result.map(key)).size===result.length,'Overlapping opportunities');
  return validateTrackingPlan(result);
}

const LABELS={training:'Completar tu sesión prevista',discipline:'Revisar tu plan de hoy',sport:'Revisar tu progreso deportivo',functional:'Revisar tu evolución funcional',activity:'Cumplir tu objetivo de actividad',recovery:'Respetar tu recuperación',evaluation:'Completar tu evaluación'};
function label(s){
  if(s.mode==='paused'||s.mode==='rest')return 'Respetar la pausa acordada';
  if(s.mode==='deload')return 'Completar tu sesión de descarga';
  if(s.mode==='adapted')return 'Cumplir tu alternativa acordada';
  return LABELS[s.category];
}
// Daily/weekly private read model. Missing is not equivalent to pending or rejected.
export function trackingDashboard({plan,decisions,throughDay,today}){
  validateTrackingPlan(plan);
  const snapshot=scoreEPS({plan,decisions,throughDay});
  check(int(today,1,90)&&today>=throughDay&&today<=throughDay+1,'Invalid dashboard day');
  const map=new Map(decisions.map(d=>[key(d),d]));
  const calendar=DAYS.map(day=>{
    const missions=plan.filter(s=>s.day===day).map(s=>{
      const d=map.get(key(s));
      return {category:s.category,label:label(s),mode:s.mode??'normal',state:d?.status??(day<=throughDay?'missing':day===today?'todo':'upcoming'),credit:d?.status==='verified'?d.credit:0};
    });
    const complete=missions.filter(m=>m.state==='verified'&&m.credit===1).length;
    return {day,missions,complete,planned:missions.length,restDay:!missions.some(m=>m.category==='training'&&['normal','deload','adapted'].includes(m.mode))};
  });
  const weeks=Array.from({length:13},(_,i)=>{
    const days=calendar.slice(i*7,i*7+7);const due=days.filter(d=>d.day<=throughDay).flatMap(d=>d.missions);
    return {week:i+1,days:days.map(d=>d.day),planned:days.reduce((n,d)=>n+d.planned,0),due:due.length,complete:due.filter(m=>m.state==='verified'&&m.credit===1).length,pending:due.filter(m=>m.state==='pending').length};
  });
  let streak=0,longest=0;
  for(const day of calendar.slice(0,throughDay)){
    if(day.missions.some(m=>m.category==='discipline'&&m.state==='verified'&&m.credit===1)){streak++;longest=Math.max(longest,streak);}else streak=0;
  }
  return {snapshot,today:calendar[today-1],weeks,calendar,discipline:{streak,longest},nextEvaluation:[1,30,60,90].find(d=>d>throughDay)??null};
}

// Training evidence is informational until independent review. No 1RM targets,
// no bonus for added sets, no PR across incompatible exercise variants/RIR/units.
export function validateWorkout(record){
  check(nonempty(record?.eventId)&&int(record.day,1,90)&&VALID_STATUS.includes(record.status),'Invalid workout metadata');
  check(MODES.includes(record.mode),'Invalid workout mode');
  check(Array.isArray(record.sets)&&record.sets.length>0&&record.sets.length<=100,'Invalid sets');
  for(const s of record.sets){
    check(nonempty(s.exerciseId)&&nonempty(s.variantId)&&['kg','lb','bodyweight'].includes(s.unit),'Invalid exercise');
    check(number(s.load,0,10000)&&int(s.reps,1,1000)&&int(s.rir,0,10),'Invalid set');
    check(s.unit!=='bodyweight'||s.load===0,'Bodyweight load must be zero');
    check(['work','warmup'].includes(s.kind),'Invalid set kind');
  }
  return record;
}
const signature=s=>JSON.stringify([s.exerciseId,s.variantId,s.unit,s.rir,s.reps]);
const enduranceSignature=s=>JSON.stringify([s.exerciseId,s.variantId,s.unit,s.rir,s.load]);
export function sportHistory(records,throughDay){
  check(int(throughDay,0,90)&&Array.isArray(records),'Invalid history');
  const ids=new Set(), days=new Set();
  for(const r of records){validateWorkout(r);check(!ids.has(r.eventId)&&r.day<=throughDay,'Duplicate or future workout');ids.add(r.eventId);if(r.status==='verified'){check(!days.has(r.day),'Duplicate verified session day');days.add(r.day);}}
  const maxLoad=new Map(),maxReps=new Map(),recordsFound=[],sessions=[],series=new Map();
  for(const r of [...records].sort((a,b)=>a.day-b.day||a.eventId.localeCompare(b.eventId))){
    const sets=r.sets.filter(s=>s.kind==='work');
    sessions.push({day:r.day,eventId:r.eventId,status:r.status,sets:sets.map(s=>({...s}))});
    if(r.status!=='verified'||r.mode==='deload'||r.mode==='paused'||r.mode==='rest')continue;
    // Aggregate best values per session; multiple sets cannot generate repeated records.
    const bestL=new Map(),bestR=new Map();
    for(const s of sets){const a=signature(s),b=enduranceSignature(s);if(!bestL.has(a)||bestL.get(a).load<s.load)bestL.set(a,s);if(!bestR.has(b)||bestR.get(b).reps<s.reps)bestR.set(b,s);}
    for(const [k,s] of bestL){const prev=maxLoad.get(k);if(prev!==undefined&&s.load>prev)recordsFound.push({day:r.day,type:'load',exerciseId:s.exerciseId,variantId:s.variantId,unit:s.unit,previous:prev,value:s.load});maxLoad.set(k,Math.max(prev??0,s.load));const id=`load:${k}`;if(!series.has(id))series.set(id,{type:'load',exerciseId:s.exerciseId,variantId:s.variantId,unit:s.unit,reps:s.reps,rir:s.rir,values:[]});series.get(id).values.push({day:r.day,value:s.load});}
    for(const [k,s] of bestR){const prev=maxReps.get(k);if(prev!==undefined&&s.reps>prev)recordsFound.push({day:r.day,type:'reps',exerciseId:s.exerciseId,variantId:s.variantId,unit:s.unit,previous:prev,value:s.reps});maxReps.set(k,Math.max(prev??0,s.reps));const id=`reps:${k}`;if(!series.has(id))series.set(id,{type:'reps',exerciseId:s.exerciseId,variantId:s.variantId,unit:s.unit,load:s.load,rir:s.rir,values:[]});series.get(id).values.push({day:r.day,value:s.reps});}
  }
  return {sessions,personalRecords:recordsFound,verifiedSessions:days.size,series:[...series.values()]};
}

// Private optional checkpoint trends; no EPS derived from magnitude/direction.
export function checkpointTrends(entries,throughDay){
  check(int(throughDay,0,90)&&Array.isArray(entries),'Invalid checkpoints');
  const seen=new Set(), groups=new Map();
  for(const e of entries){
    check([1,30,60,90].includes(e.day)&&e.day<=throughDay&&nonempty(e.metricId)&&nonempty(e.unit)&&number(e.value,-100000,100000)&&VALID_STATUS.includes(e.status),'Invalid checkpoint');
    const id=JSON.stringify([e.day,e.metricId,e.unit]);check(!seen.has(id),'Duplicate checkpoint');seen.add(id);
    if(e.status!=='verified')continue;
    const k=JSON.stringify([e.metricId,e.unit]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push({day:e.day,value:e.value});
  }
  return [...groups].map(([k,values])=>{const [metricId,unit]=JSON.parse(k);values.sort((a,b)=>a.day-b.day);return {metricId,unit,values,change:values.length>1?round(values.at(-1).value-values[0].value):null};});
}

// Private activity projection. Targets and reconciled values are supplied by
// the approved plan / ingestion service. No merging raw device counters here.
export function activityHistory({plan,entries,throughDay}){
  check(int(throughDay,0,90)&&Array.isArray(entries),'Invalid activity cutoff');
  const slots=new Map(plan.filter(s=>s.category==='activity').map(s=>[s.day,s]));
  const seen=new Set();const days=[];
  for(const e of entries){
    check(slots.has(e.day)&&e.day<=throughDay&&!seen.has(e.day)&&VALID_STATUS.includes(e.status),'Invalid activity day');seen.add(e.day);
    check(['steps','minutes','checkin'].includes(e.unit)&&number(e.value,0,1000000)&&number(e.target,1,1000000),'Invalid activity value');
    if(e.unit==='steps'||e.unit==='checkin')check(Number.isInteger(e.value)&&Number.isInteger(e.target),'Invalid activity units');
    if(e.unit==='checkin')check(e.target===1&&e.value<=1,'Invalid check-in');
    if(['paused','rest'].includes(slots.get(e.day).mode))check(e.unit==='checkin','Rest must not require activity');
    days.push({day:e.day,unit:e.unit,value:e.value,target:e.target,status:e.status,met:e.status==='verified'&&e.value>=e.target});
  }
  days.sort((a,b)=>a.day-b.day);
  const verified=days.filter(d=>d.status==='verified');const steps=verified.filter(d=>d.unit==='steps');
  return {days,verifiedStepTotal:steps.reduce((n,d)=>n+d.value,0),verifiedStepDays:steps.length,averageSteps:steps.length?round(steps.reduce((n,d)=>n+d.value,0)/steps.length):null,metDays:verified.filter(d=>d.met).length,plannedDays:[...slots.keys()].filter(d=>d<=throughDay).length};
}

export function badgesFor(dashboard){
  const {snapshot,discipline}=dashboard;
  const badges=[];
  for(const [id,threshold] of [['STARTER',1],['CONSISTENCY_7',7],['CONSISTENCY_30',30]])if(discipline.longest>=threshold)badges.push(id);
  for(const n of [2500,5000,7500,10000])if(snapshot.total>=n)badges.push(`EPS_${n}`);
  if(snapshot.criteriaMet)badges.push('FINISHER_CANDIDATE');
  return badges;
}

// Server-authoritative eligibility/consent records only. Never exports evidence or UID.
// Official publication needs a separate approved, audited transactional service.
export function provisionalRanking({entries,editionId,cohortId}){
  check(nonempty(editionId)&&nonempty(cohortId)&&Array.isArray(entries),'Invalid ranking scope');
  const ids=new Set(),rows=[];
  for(const e of entries){
    if(e.editionId!==editionId||e.cohortId!==cohortId||e.consent!==true||e.active!==true||e.approved!==true)continue;
    check(nonempty(e.uid)&&nonempty(e.alias)&&!ids.has(e.uid),'Invalid ranking entry');ids.add(e.uid);
    const snapshot=scoreEPS({plan:e.plan,decisions:e.decisions,throughDay:e.throughDay});
    rows.push({alias:e.alias,snapshot});
  }
  if(rows.length)check(rows.every(r=>r.snapshot.throughDay===rows[0].snapshot.throughDay),'Inconsistent ranking cutoff');
  rows.sort((a,b)=>compareCandidates(a.snapshot,b.snapshot));
  let rank=0;
  return {official:false,rows:rows.map((r,i)=>{if(i===0||compareCandidates(rows[i-1].snapshot,r.snapshot)!==0)rank=i+1;return {alias:r.alias,total:r.snapshot.total,rank,criteriaMet:r.snapshot.criteriaMet};})};
}

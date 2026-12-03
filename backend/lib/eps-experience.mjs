// Pure projections only; no account lookup, persistence, push or publication.
import {badgesFor} from './eps-tracking.mjs';
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const RECOGNITIONS=new Set(['CHAMPION','ELITE','TOP_5','TRANSFORMATION','DISCIPLINE','RESILIENCE','FINISHER']);
const LEVELS=Object.freeze([{id:'START',min:0},{id:'BUILD',min:2500},{id:'FOCUS',min:5000},{id:'PERFORMANCE',min:7500},{id:'COMPLETE',min:10000}]);

// Levels reflect confirmed EPS only. Recognition never adds score, and a
// participant need not chase a personal record or intensity to level up.
export function achievementProjection(dashboard){
  const score=dashboard?.snapshot?.total;check(int(score,0,10000),'Invalid confirmed EPS');
  const level=LEVELS.findLast(l=>score>=l.min);const next=LEVELS.find(l=>l.min>score)??null;
  return {score,level:level.id,next:next?{id:next.id,pointsRemaining:next.min-score}:null,badges:badgesFor(dashboard),bonusPoints:0,official:false};
}

// Local time provided by the authorized server, not inferred from locale of device.
export function argentinaMinute(now){
  check(now instanceof Date&&Number.isFinite(+now),'Invalid time');
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
  return +p.hour*60+(+p.minute);
}
function duringQuiet(minute,start,end){return start===end?false:start<end?minute>=start&&minute<end:minute>=start||minute<end;}

const COPY={
  evaluation:'Tu evaluación está disponible. Revisala cuando puedas.',
  review:'Hay una actualización de tus registros. Podés consultarla en la app.',
  weekly:'Tu resumen semanal está disponible.',
  mission:'Tu planificación de hoy está disponible.',
  rest:'Hoy toca respetar tu recuperación. No necesitás entrenar de más.'
};

// At most one generic, opted-in notification suggestion per day. No sensitive
// values, ranking changes, guilt, diagnosis, or urgent copy on a lock screen.
// Work 2 owns canonical account status and transactional dispatch/deduplication.
export function notificationSuggestion({editionId,cohortId,day,dashboard,account,preferences,minute,alreadySent=[],reviewUpdated=false}){
  check(text(editionId)&&text(cohortId)&&int(day,1,90)&&int(minute,0,1439),'Invalid notification context');
  check(account&&preferences&&Array.isArray(alreadySent),'Missing notification state');
  check(int(preferences.quietStart,0,1439)&&int(preferences.quietEnd,0,1439),'Invalid quiet hours');
  if(account.active!==true||account.approved!==true||preferences.enabled!==true||duringQuiet(minute,preferences.quietStart,preferences.quietEnd))return null;
  const dailyKey=`${editionId}:${cohortId}:${day}:eps-daily`;if(alreadySent.includes(dailyKey))return null;
  check(dashboard?.today?.day===day&&Array.isArray(dashboard.today.missions),'Invalid daily projection');
  const today=dashboard.today;const todo=today.missions.filter(m=>m.state==='todo');
  const paused=today.missions.some(m=>m.mode==='paused');
  let kind=null;
  if(reviewUpdated&&preferences.review===true)kind='review';
  else if(paused)return null; // no pressure during an approved pause
  else if(todo.some(m=>m.category==='evaluation')&&preferences.evaluation===true)kind='evaluation';
  else if(day>1&&(day-1)%7===0&&preferences.weekly===true)kind='weekly';
  else if(todo.length&&preferences.missions===true)kind=today.restDay?'rest':'mission';
  return kind?{dedupeKey:dailyKey,kind,message:COPY[kind],destination:'home',delivery:'suggestion-only'}:null;
}

// Only accept an externally approved, currently valid release projection. This
// cannot decide whether a release is authentic; Work 2 owns that check. No pre-
// release candidate (official:false) is ever displayed as a hall-of-fame entry.
export function hallOfFameProjection({editionId,cohortId,release,entries}){
  check(text(editionId)&&text(cohortId)&&Array.isArray(entries),'Invalid hall scope');
  if(!release||release.official!==true||release.status!=='published'||release.current!==true||!text(release.releaseRef)||release.editionId!==editionId||release.cohortId!==cohortId)return {published:false,entries:[]};
  const seen=new Set(),rows=[];
  for(const e of entries){
    if(e.editionId!==editionId||e.cohortId!==cohortId||e.releaseRef!==release.releaseRef||e.hallConsent!==true||e.rankingConsent!==true||e.active!==true||e.approved!==true)continue;
    check(text(e.alias)&&text(e.uid)&&!seen.has(e.uid)&&Array.isArray(e.recognitions)&&e.recognitions.length>0&&e.recognitions.every(r=>RECOGNITIONS.has(r)),'Invalid recognition row');seen.add(e.uid);
    rows.push({alias:e.alias,recognitions:[...new Set(e.recognitions)]});
  }
  return {published:true,entries:rows};
}

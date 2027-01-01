// Cálculo indicativo. Nunca publica un cierre, concede premios ni acepta puntajes.
import { authorizeWeeklyProgress } from "./account-service.js";
import { authorizeAdministrator } from "./admin-service.js";
import { epsPrivatePaths } from "./eps-private-service.js";
import { productionOpen } from "./deployment.js";
import { COHORT_STARTS } from "./platform-policy.js";
import { weeklyProgressPath, storedWeeklyProgress, weeklySyncEnabled } from "./weekly-progress-service.js";
import { assessmentPath, storedAssessment } from "./assessment-service.js";
import { CLOSING_VERSION, computeClosing, rankClosing, elapsedDays } from "./eps-closing.mjs";
import { approvedIn, readReviews, participates, pages, epsReviewPath, epsRankingEnabled } from "./eps-closing-service.js";
import { SPACE_PATH, memberPath, fieldsOf } from "./community-service.js";
import { isHandle, lookOf } from "./community-policy.js";
import { batchGetPrivateDocuments, commitPrivateWrites, firestoreFields, listPrivateDocuments } from "./firestore-rest.js";

export const dailyEnabled = env => productionOpen(env,"daily") && weeklySyncEnabled(env) && epsRankingEnabled(env);
const defaults = { authorize:authorizeWeeklyProgress, authorizeAdmin:authorizeAdministrator,
  batchGetPrivateDocuments, commitPrivateWrites, listPrivateDocuments, now:Date.now };
const fail = status => ({ok:false,status});
const profile = uid => "participants/"+uid;
// La misma colección privada que ya limpia el borrado de cuenta.
export const dailyPath = uid => "editions/ELESFIT_90/participants/"+uid+"/privateEps/daily-v1";
const text = (doc,key) => doc?.fields?.[key]?.stringValue;
const dayOf = (group,now) => Math.min(90,elapsedDays(COHORT_STARTS[group],now)+1);
const stateOf = (doc,group) => text(doc,"groupId")===group ? JSON.parse(text(doc,"payload")) : {alerts:[]};
// La máscara de lectura de la tabla excluye payload (alertas y notas).
const write = (path,doc,group,data) => ({path,fields:firestoreFields({groupId:group,
  dailyScore:JSON.stringify(data.summary||null),payload:JSON.stringify(data)}),
  ...(doc?{mode:"update",updateTime:doc.updateTime}:{mode:"create"})});
const ids = (docs,group) => [...new Set(docs.filter(d=>approvedIn(d,group)).map(d=>text(d,"uid")))];
const weeksOf = day => Array.from({length:Math.ceil(day/7)},(_,i)=>i+1);
const controls = day => [1,30,60,90].filter(n=>n<=day);

const head = uid=>epsPrivatePaths(uid).head;
const inputsFor = (uid,day)=>[epsReviewPath(uid),...weeksOf(day).map(n=>weeklyProgressPath(uid,n)),
  ...controls(day).map(n=>assessmentPath(uid,n))];
function calculate(uid,group,day,docs){
  const inputs = {
    reviews:readReviews(docs.get(epsReviewPath(uid)),group),
    weeks:weeksOf(day).map(week=>({week,response:{ok:true,enabled:true,
      ...storedWeeklyProgress(docs.get(weeklyProgressPath(uid,week)),group,week)}})),
    assessments:controls(day).map(milestone=>({milestone,response:{ok:true,
      ...storedAssessment(docs.get(assessmentPath(uid,milestone)),group,milestone)}}))
  };
  const score = throughDay => computeClosing({...inputs,throughDay});
  const current = score(day);
  function since(cutoff){
    const prior = score(cutoff);
    return {total:current.total-prior.total,points:Object.fromEntries(Object.entries(current.points)
      .map(([key,value])=>[key,value-prior.points[key]]))};
  }
  return {rule:CLOSING_VERSION,day,source:docs.get(head(uid))?.updateTime,review:docs.get(epsReviewPath(uid))?.updateTime,total:current.total,training:current.points.training,discipline:current.points.discipline,
    pending:current.awaiting.length, detail:{today:since(day-1),week:since(7*Math.floor((day-1)/7))}};
}

// Lotes de diez. Solo leemos fuentes de personas que participan.
async function refresh(env,deps,group,uids,now,event={}){
  const day=dayOf(group,now);
  if(day<1||!uids.length)return;
  const docs=await deps.batchGetPrivateDocuments(env,uids.flatMap(uid=>[profile(uid),dailyPath(uid)]));
  const sources=await deps.batchGetPrivateDocuments(env,uids.filter(uid=>participates(docs.get(profile(uid))))
    .flatMap(uid=>[head(uid),...inputsFor(uid,day)]));
  const writes=[];
  for(const uid of uids){
    const doc=docs.get(dailyPath(uid)), state=stateOf(doc,group), prior=state.summary;
    function alert(reason,value){
      state.alerts.unshift({id:crypto.randomUUID(),date:new Date(now).toISOString(),reason,value});
      state.alerts=state.alerts.slice(0,100);
    }
    if(!participates(docs.get(profile(uid)))){
      if(!prior)continue;
      if(prior.pending)alert("Permiso retirado con datos pendientes",String(prior.pending));
      delete state.summary;
      delete state.baseline;
    }else{
      if(event.conflict)alert("La revisión recibida no coincide con la guardada",event.source);
      if(event.duplicate)alert("Sincronización repetida",event.source);
      try{
        state.summary=calculate(uid,group,day,sources);
        const date=new Date(now-3*3600000).toISOString().slice(0,10);
        if(state.baseline?.date!==date)state.baseline={date,total:prior?.total||state.summary.total};
        const base=state.baseline;
        if(!base.total)base.total=state.summary.total;
        if(!base.alerted && base.total>0 && state.summary.total*10>base.total*13){
          alert("Aumento diario mayor al 30 %",base.total+" → "+state.summary.total+" puntos");
          base.alerted=true;
        }
      }catch{
        delete state.summary;
        alert("Los datos no coinciden con el registro esperado",event.source||"Día "+day);
      }
    }
    writes.push(write(dailyPath(uid),doc,group,state));
  }
  if(writes.length&&!(await deps.commitPrivateWrites(env,writes)).committed)throw Error("daily-conflict");
}

export async function afterSync(env,token,event,deps=defaults){
  if(!dailyEnabled(env))return;
  const access=await deps.authorize(env,token);
  if(!access.ok)return;
  for(let i=0;i<2;i++){
    try{return await refresh(env,deps,access.groupId,[access.uid],access.now,event);}
    catch(error){if(i||error.message!=="daily-conflict")throw error;}
  }
}

export async function refreshDaily(env,deps=defaults){
  if(!dailyEnabled(env))return;
  const enrollments=await pages(env,deps,"enrollments"),now=deps.now();
  for(const group of Object.keys(COHORT_STARTS)){
    const people=ids(enrollments,group);
    for(let i=0;i<people.length;i+=10){
      const batch=people.slice(i,i+10);
      try{await refresh(env,deps,group,batch,now);}
      catch(error){
        if(error.message!=="daily-conflict")throw error;
        await refresh(env,deps,group,batch,now);
      }
    }
  }
}

const CARA=["communityConsent","communityHandle","communityAvatar","communityColor","communityFace","communityMarco","introHidden"];
/** Foto y perfil tocable: solo con los dos permisos (ranking y comunidad), entre miembros y sin bloqueo. Nunca sale el uid. */
async function communityFaces(env,deps,uid,people){
  const out=new Map(),member=doc=>{const f=fieldsOf(doc);return f.communityConsent===true&&isHandle(f.communityHandle)?f:null;};
  try{
    if(!member((await deps.batchGetPrivateDocuments(env,[memberPath(uid)],CARA)).get(memberPath(uid))))return out;
    const link=id=>`${SPACE_PATH}/links/${uid}/with/${id}`;
    for(let i=0;i<people.length;i+=100){
      const batch=people.slice(i,i+100);
      const [members,links]=await Promise.all([deps.batchGetPrivateDocuments(env,batch.map(memberPath),CARA),
        deps.batchGetPrivateDocuments(env,batch.filter(id=>id!==uid).map(link),["state"])]);
      for(const id of batch){
        const f=member(members.get(memberPath(id))),state=id===uid?null:text(links.get(link(id)),"state")||null;
        if(f&&!["bloqueaste","te-bloqueo"].includes(state))out.set(id,{who:f.communityHandle,look:lookOf(f),relation:state});
      }
    }
    return out;
  }catch{return new Map();/* La tabla sale igual, sin fotos. */}
}

export async function readDaily(env,token,deps=defaults){
  if(!dailyEnabled(env))return fail(404);
  const access=await deps.authorize(env,token);
  if(!access.ok)return access;
  const {uid,groupId,now}=access,day=dayOf(groupId,now);
  if(day<1)return fail(403);
  const people=ids(await pages(env,deps,"enrollments"),groupId);
  const ready=[],waiting=[],shown=new Map();
  let mine=null;
  // Nunca servir el listado en caché. Verificar permisos al armar cada tabla.
  for(let i=0;i<people.length;i+=80){
    const batch=people.slice(i,i+80);
    const profiles=await deps.batchGetPrivateDocuments(env,batch.map(profile),["accountStatus","rankingConsent","rankingDisplayName"]);
    const active=batch.filter(id=>participates(profiles.get(profile(id))));
    // La sincronización actualiza la cabecera EPS en la misma transacción.
    // Solo releer las semanas si cambió esa revisión, la del entrenador o el día.
    const cache=await deps.batchGetPrivateDocuments(env,active.flatMap(id=>[dailyPath(id),head(id),epsReviewPath(id)]),["groupId","dailyScore"]);
    const current=new Map();
    for(const id of active){
      const doc=cache.get(dailyPath(id));
      if(text(doc,"groupId")!==groupId)continue;
      const score=JSON.parse(text(doc,"dailyScore")||"null");
      if(score?.source&&score.rule===CLOSING_VERSION&&score.day===day&&score.source===cache.get(head(id))?.updateTime&&
        score.review===cache.get(epsReviewPath(id))?.updateTime)current.set(id,score);
    }
    const sources=await deps.batchGetPrivateDocuments(env,active.filter(id=>!current.has(id)).flatMap(id=>inputsFor(id,day)));
    for(const id of active){
      const row={name:text(profiles.get(profile(id)),"rankingDisplayName"),me:id===uid};
      shown.set(row,id);
      let summary;
      try{summary=current.get(id)??calculate(id,groupId,day,sources);}catch{/* Sin puesto hasta verificar. */}
      if(row.me)mine=summary?.detail||null;
      if(summary?.total>0)ready.push({...row,row,total:summary.total,training:summary.training,discipline:summary.discipline});
      else waiting.push({row,...row,rank:null,total:null,reason:summary?"Sin datos verificados":"Datos en revisión"});
    }
  }
  const faces=await communityFaces(env,deps,uid,[...shown.values()]);
  const rows=rankClosing(ready).map(({row,name,me,total,rank})=>({name,me,total,rank,...faces.get(shown.get(row))}));
  return {ok:true,official:false,provisional:true,throughDay:day,
    rows:[...rows,...waiting.map(({row,...rest})=>({...rest,...faces.get(shown.get(row))}))],mine};
}

export function demoReady(env,uid,group,now){
  return dailyEnabled(env)&&env.EPS_MONOLITO_GRANTS_ENABLED!=="true"&&!!env.EPS_REVIEWER_UID&&
    group==="ene27"&&elapsedDays(COHORT_STARTS[group],now)>=90&&
    typeof uid==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(uid)&&
    (env.EPS_DEMO_UIDS||"").split(",").map(s=>s.trim()).includes(uid);
}

export async function privateAlerts(env,token,group,review,deps=defaults){
  if(!dailyEnabled(env)||!env.EPS_REVIEWER_UID)return fail(404);
  const actor=await deps.authorizeAdmin(env,token);
  if(!actor||actor!==env.EPS_REVIEWER_UID)return fail(403);
  if(!Object.hasOwn(COHORT_STARTS,group))return fail(400);
  const people=ids(await pages(env,deps,"enrollments"),group);
  if(review!==undefined){
    const note=review?.note;
    if(!people.includes(review?.uid)||typeof note!=="string"||!note.trim()||note.length>300)return fail(400);
    const path=dailyPath(review.uid),doc=(await deps.batchGetPrivateDocuments(env,[path])).get(path);
    const state=stateOf(doc,group),item=state.alerts.find(a=>a.id===review.id);
    if(!item||item.reviewedAt)return fail(409);
    Object.assign(item,{reviewedAt:new Date(deps.now()).toISOString(),note:note.trim()});
    return (await deps.commitPrivateWrites(env,[write(path,doc,group,state)])).committed?{ok:true}:fail(409);
  }
  const docs=await deps.batchGetPrivateDocuments(env,people.map(dailyPath));
  const items=people.map(uid=>({uid,alerts:stateOf(docs.get(dailyPath(uid)),group).alerts})).filter(x=>x.alerts.length);
  const names=await deps.batchGetPrivateDocuments(env,items.map(x=>profile(x.uid)),["usernameLower"]);
  for(const item of items)item.name=text(names.get(profile(item.uid)),"usernameLower")||item.uid;
  const demos=people.filter(uid=>demoReady(env,uid,group,deps.now()));
  const demoProfiles=await deps.batchGetPrivateDocuments(env,demos.map(profile),["usernameLower"]);
  return {ok:true,items,demos:demos.map(uid=>({uid,name:text(demoProfiles.get(profile(uid)),"usernameLower")||uid}))};
}

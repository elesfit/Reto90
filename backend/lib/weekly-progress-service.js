import { diaDeSesion } from "../../mapa/data/racha.js";
import { authorizeWeeklyProgress } from "./account-service.js";
import { betaWindowStatus } from "./beta-policy.js";
import { getPrivateDocument, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";
import { COHORT_STARTS } from "./platform-policy.js";
import { featureEnabled } from "./deployment.js";
import {epsSourceInvalidationWrite} from "./eps-source-invalidation.js";
import { normalizeTrainingWeek, weeklyProgressId, parseTrainingKey } from "../../mapa/data/weekly-progress-sync.js";

const defaults={authorize:authorizeWeeklyProgress,getPrivateDocument,commitPrivateWrites,firestoreFields};
export const weeklySyncEnabled=env=>featureEnabled(env,"WEEKLY_SYNC_ENABLED");
const revisionValid=value=>value===null || (typeof value==="string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(value));
export function stageOf(env,now){try{return env?.ELESFIT_ENVIRONMENT==="staging"&&betaWindowStatus(env,now)?"beta":"reto";}catch{return "reto";}}
export function weeklyProgressPath(uid,week){if(typeof uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(uid))throw Error("Invalid UID");return `editions/ELESFIT_90/participants/${uid}/progress/${weeklyProgressId(week)}`;}
function allowedWeek(access,week){
  if(!Object.hasOwn(COHORT_STARTS,access.groupId))return false;
  // Positions remain aligned with fixed cohort, even if admin narrows window.
  const start=Date.parse(COHORT_STARTS[access.groupId]), day=Math.floor((Math.min(access.now,Date.parse(access.endAt)-1)-start)/86400000);
  return Number.isFinite(day)&&week>=1&&week<=13&&(week-1)*7<=day;
}
export function storedWeeklyProgress(doc,groupId,week,stage="reto"){
  if(!doc)return {data:null,revision:null};
  const f=doc.fields||{};
  if(f.groupId?.stringValue!==groupId||f.schemaVersion?.integerValue!=="1"||!doc.updateTime||!revisionValid(doc.updateTime))throw Error("Weekly document requires review");
  const docStage=f.stage?.stringValue==="beta"?"beta":"reto";
  if(docStage!==stage)return {data:null,revision:null,stageMismatch:true};
  return {data:normalizeTrainingWeek(JSON.parse(f.payload?.stringValue),week),revision:doc.updateTime};
}
function checkFutureActivity(data,week,access){
  const elapsed=Math.floor((access.now-Date.parse(COHORT_STARTS[access.groupId]))/86400000)-(week-1)*7;
  const sessionDays=[0,1,2,3].map(x=>diaDeSesion(()=>({plan:data.trainingDays,sd:data.sessionDays}),week,x));
  if(data.sessionDays?.some(d=>d!==null&&d>elapsed))return false;
  if(data.sessions.some((flag,i)=>flag&&(sessionDays[i]>elapsed||(i===3&&!(week>=9&&week<=12)))))return false;
  if(Object.keys(data.loads).some(key=>{const {slot}=parseTrainingKey(key);return slot!==null&&sessionDays[slot]>elapsed;}))return false;
  if(data.sessionModalities?.some((mode,i)=>mode!==null&&sessionDays[i]>elapsed))return false;
  return !data.habits.daily.some((flag,i)=>i>elapsed&&(flag||data.habits.steps[i]>0||(data.habits.stepSources?.[i]!=null)||data.habits.habitRecorded?.[i]||data.habits.hard?.[i]))&&(!data.habits.checkIn||elapsed>=5)&&(!data.habits.weekend||elapsed>=6);
}
export async function readWeeklyProgress(env,token,week,{dependencies=defaults}={}){
  if(!weeklySyncEnabled(env))return {ok:true,enabled:false,data:null,revision:null};
  const access=await dependencies.authorize(env,token);if(!access.ok)return access;
  if(!allowedWeek(access,week))return {ok:false,status:403};
  const doc=await dependencies.getPrivateDocument(env,weeklyProgressPath(access.uid,week));
  const {data,revision}=storedWeeklyProgress(doc,access.groupId,week,stageOf(env,access.now));
  return {ok:true,enabled:true,data,revision};
}
export async function writeWeeklyProgress(env,token,week,input,{dependencies=defaults,onDuplicate}={}){
  if(!weeklySyncEnabled(env))return {ok:false,status:503};
  const access=await dependencies.authorize(env,token,{write:true});if(!access.ok)return access;
  if(!allowedWeek(access,week))return {ok:false,status:403};
  if(!input||Object.keys(input).length!==2||!Object.hasOwn(input,"data")||!Object.hasOwn(input,"revision")||!revisionValid(input.revision))return {ok:false,status:400};
  let data;try{data=normalizeTrainingWeek(input.data,week);}catch{return {ok:false,status:400};}
  if(!checkFutureActivity(data,week,access))return {ok:false,status:400};
  const stage=stageOf(env,access.now);
  const path=weeklyProgressPath(access.uid,week),previous=await dependencies.getPrivateDocument(env,path);
  const prior=storedWeeklyProgress(previous,access.groupId,week,stage);
  if(prior.stageMismatch||prior.revision!==input.revision)return {ok:false,status:409};
  // A profile change cannot reclassify a previously captured session.
  if(prior.data?.sessionModalities?.some((mode,i)=>mode!==null&&data.sessionModalities?.[i]!==mode))return {ok:false,status:409};
  // Re-check state before commit. Atomic document revision protects concurrent
  // writers. A suspension landing between this check and the commit can only let
  // the account save its own week once more; every later request is rejected.
  const recheck=await dependencies.authorize(env,token,{write:true});
  if(!recheck.ok||recheck.uid!==access.uid||recheck.groupId!==access.groupId||!allowedWeek(recheck,week)||!checkFutureActivity(data,week,recheck))return {ok:false,status:403};
  const fields=dependencies.firestoreFields({schemaVersion:1,groupId:access.groupId,...(stage==="beta"?{stage:"beta"}:{}),payload:JSON.stringify(data),updatedAt:new Date(recheck.now)});
  const invalidate=await epsSourceInvalidationWrite(env,recheck,"weekly-progress",{dependencies});
  const result=await dependencies.commitPrivateWrites(env,[previous?{mode:"update",path,updateTime:prior.revision,fields}:{mode:"create",path,fields},...invalidate]);
  if(!result.committed)return {ok:false,status:409};
  const saved=storedWeeklyProgress(await dependencies.getPrivateDocument(env,path),access.groupId,week,stage);
  if(!saved.data||JSON.stringify(saved.data)!==JSON.stringify(data))return {ok:false,status:409};
  if(JSON.stringify(prior.data)===JSON.stringify(data))onDuplicate?.();
  return {ok:true,enabled:true,data:saved.data,revision:saved.revision};
}

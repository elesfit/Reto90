import { authorizeWeeklyProgress } from "./account-service.js";
import { betaWindowStatus } from "./beta-policy.js";
import { COHORT_STARTS } from "./platform-policy.js";
import { getPrivateDocument,commitPrivateWrites,firestoreFields } from "./firestore-rest.js";
import { featureEnabled } from "./deployment.js";
import {epsSourceInvalidationWrite} from "./eps-source-invalidation.js";

const defaults={authorize:authorizeWeeklyProgress,getPrivateDocument,commitPrivateWrites,firestoreFields};
const milestones=Object.freeze({1:1,30:29,60:57,90:85}); // existing map weeks 1, 5, 9, 13
const bounds=Object.freeze({peso:[0.1,500,false],cin:[0.1,500,false],cad:[0.1,500,false],flex:[0,1000,true],sent:[0,1000,true],pla:[0,86400,true],gob:[0,1000,true],gkg:[0,500,false]});
const revisionValid=v=>v===null||typeof v==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(v);
const enabled=env=>featureEnabled(env,"BASELINE_SYNC_ENABLED");
function stageOf(env,now){try{return env?.ELESFIT_ENVIRONMENT==="staging"&&betaWindowStatus(env,now)?"beta":"reto";}catch{return "reto";}}
export function assessmentPath(uid,day){if(typeof uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(uid)||!Number.isInteger(day)||!Object.hasOwn(milestones,day))throw Error("Invalid assessment identity");return `editions/ELESFIT_90/participants/${uid}/privateAssessments/day-${String(day).padStart(2,"0")}`;}
export function normalizeAssessment(data){
  if(!data||Object.getPrototypeOf(data)!==Object.prototype||Object.keys(data).length!==2||!["gym","casa"].includes(data.modality)||!data.metrics||Object.getPrototypeOf(data.metrics)!==Object.prototype)throw Error("Invalid assessment");
  const metrics={};
  for(const key of Object.keys(data.metrics).sort()){
    if(!Object.hasOwn(bounds,key)||data.modality==="casa"&&["gob","gkg"].includes(key))throw Error("Invalid metric");
    const raw=data.metrics[key];if(raw==="")continue;
    if(typeof raw!=="string"||!/^\d+(?:\.\d{1,2})?$/.test(raw)||raw.length>12)throw Error("Invalid metric value");
    const n=Number(raw),[min,max,integer]=bounds[key];if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error("Invalid metric value");
    metrics[key]=String(n);
  }
  if(!Object.keys(metrics).length)throw Error("Empty assessment");
  return {modality:data.modality,metrics};
}
function available(access,day){const start=Date.parse(COHORT_STARTS[access.groupId]),end=Date.parse(access.endAt),now=Math.min(access.now,end-1);return Object.hasOwn(milestones,day)&&Number.isFinite(start)&&Number.isFinite(now)&&Math.floor((now-start)/86400000)+1>=milestones[day];}
export function storedAssessment(doc,groupId,day,stage="reto"){
  if(!doc)return {data:null,revision:null};
  const f=doc.fields||{};
  if(f.groupId?.stringValue!==groupId||f.schemaVersion?.integerValue!=="1"||f.day?.integerValue!==String(day)||f.shareConsent?.booleanValue!==true||!doc.updateTime||!revisionValid(doc.updateTime))throw Error("Assessment requires review");
  const docStage=f.stage?.stringValue==="beta"?"beta":"reto";
  if(docStage!==stage)return {data:null,revision:null,stageMismatch:true};
  return {data:normalizeAssessment(JSON.parse(f.payload?.stringValue)),revision:doc.updateTime};
}
const view=(doc,access,day,stage)=>storedAssessment(doc,access.groupId,day,stage);
export async function readAssessment(env,token,day,{dependencies=defaults}={}){
  if(!enabled(env))return {ok:false,status:503};const access=await dependencies.authorize(env,token);if(!access.ok)return access;
  if(!available(access,day))return {ok:false,status:403};
  const {data,revision}=view(await dependencies.getPrivateDocument(env,assessmentPath(access.uid,day)),access,day,stageOf(env,access.now));
  return {ok:true,data,revision};
}
export async function saveAssessment(env,token,day,input,{dependencies=defaults}={}){
  if(!enabled(env))return {ok:false,status:503};const access=await dependencies.authorize(env,token,{write:true});if(!access.ok)return access;
  if(!available(access,day))return {ok:false,status:403};
  if(!input||Object.keys(input).length!==3||input.shareConsent!==true||!revisionValid(input.revision))return {ok:false,status:400};
  let data;try{data=normalizeAssessment(input.data);}catch{return {ok:false,status:400};}
  const stage=stageOf(env,access.now);
  const path=assessmentPath(access.uid,day),previous=await dependencies.getPrivateDocument(env,path),prior=view(previous,access,day,stage);
  if(prior.stageMismatch||prior.revision!==input.revision)return {ok:false,status:409};
  const recheck=await dependencies.authorize(env,token,{write:true});if(!recheck.ok||recheck.uid!==access.uid||recheck.groupId!==access.groupId||!available(recheck,day))return {ok:false,status:403};
  if(prior.data&&JSON.stringify(prior.data)===JSON.stringify(data))return {ok:true,data:prior.data,revision:prior.revision};
  const fields=dependencies.firestoreFields({schemaVersion:1,day,groupId:access.groupId,...(stage==="beta"?{stage:"beta"}:{}),shareConsent:true,payload:JSON.stringify(data),updatedAt:new Date(recheck.now)});
  const invalidate=await epsSourceInvalidationWrite(env,recheck,"assessment",{dependencies});
  const result=await dependencies.commitPrivateWrites(env,[previous?{mode:"update",path,updateTime:prior.revision,fields}:{mode:"create",path,fields},...invalidate]);if(!result.committed)return {ok:false,status:409};
  const saved=view(await dependencies.getPrivateDocument(env,path),access,day,stage);if(JSON.stringify(saved.data)!==JSON.stringify(data))return {ok:false,status:409};return {ok:true,data:saved.data,revision:saved.revision};
}

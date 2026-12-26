import { featureEnabled } from "./deployment.js";
import { authorizeInitialControl } from "./account-service.js";
import { getPrivateDocument, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";

const defaults={authorize:authorizeInitialControl,getPrivateDocument,commitPrivateWrites,firestoreFields,now:()=>new Date()};
const names=["name","lugar","peso","cin","cad"];
const goals=new Set(["muscle","fat-loss","recomposition","fitness"]);
const allowed=new Set([...names,"goal","revision","shareConsent"]);
const measureKeys=["peso","cin","cad"];
export const CONTROL_ID="initial-control-v1";
export function initialControlPath(uid){
  if(typeof uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(uid))throw Error("Invalid UID");
  return `editions/ELESFIT_90/participants/${uid}/progress/${CONTROL_ID}`;
}
export function normalizeInitialControl(input){
  if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).some(k=>!allowed.has(k))||input.shareConsent!==true)throw Error("Invalid initial control");
  const name=typeof input.name==="string"?input.name.trim():"";
  if(!name||name.length>80||/[\u0000-\u001f]/.test(name)||!["gym","casa"].includes(input.lugar))throw Error("Invalid profile");
  if(input.revision!==null&&(typeof input.revision!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(input.revision)))throw Error("Invalid revision");
  const result={name,lugar:input.lugar};
  if(Object.hasOwn(input,"goal")){
    if(input.goal!==""&&!goals.has(input.goal))throw Error("Invalid goal");
    result.goal=input.goal;
  }
  for(const k of measureKeys){
    const raw=input[k];if(raw===undefined||raw===""){result[k]="";continue;}
    if(typeof raw!=="string"&&typeof raw!=="number")throw Error("Invalid measurement");
    const value=Number(raw);if(!Number.isFinite(value)||value<=0||value>500)throw Error("Invalid measurement");
    result[k]=String(Math.round(value*10)/10);if(Number(result[k])<=0)throw Error("Invalid measurement");
  }
  return result;
}
export const initialControlEnabled=env=>featureEnabled(env,"BASELINE_SYNC_ENABLED");
export function publicBaseline(doc,groupId){
  if(!doc)return {baseline:null,revision:null};
  const f=doc.fields||{};
  if(f.groupId?.stringValue!==groupId||!doc.updateTime||f.shareConsent?.booleanValue!==true)throw Error("Initial control needs reconciliation");
  const baseline=Object.fromEntries(names.map(k=>[k,f[k]?.stringValue||""]));
  if(f.goal)baseline.goal=goals.has(f.goal.stringValue)?f.goal.stringValue:"";
  return {baseline,revision:doc.updateTime};
}
export async function getInitialControl(env,token,{dependencies=defaults}={}){
  const access=await dependencies.authorize(env,token);if(!access.ok)return access;
  if(!initialControlEnabled(env))return {ok:true,enabled:false,baseline:null,revision:null};
  const doc=await dependencies.getPrivateDocument(env,initialControlPath(access.uid));
  return {ok:true,enabled:true,...publicBaseline(doc,access.groupId)};
}
export async function saveInitialControl(env,token,input,{dependencies=defaults}={}){
  const access=await dependencies.authorize(env,token,{write:true});if(!access.ok)return access;
  if(!initialControlEnabled(env))return {ok:false,status:503};
  const value=normalizeInitialControl(input),path=initialControlPath(access.uid);
  const previous=await dependencies.getPrivateDocument(env,path);
  if(previous&&previous.fields?.groupId?.stringValue!==access.groupId)return {ok:false,status:409};
  if((previous?.updateTime??null)!==input.revision)return {ok:false,status:409};
  // Older clients omit this optional property. Preserve the existing choice.
  if(!Object.hasOwn(value,"goal")&&previous?.fields?.goal)value.goal=publicBaseline(previous,access.groupId).baseline.goal;
  const namespace=previous?.fields?.photoNamespace?.stringValue||crypto.randomUUID();
  const fields=dependencies.firestoreFields({...value,groupId:access.groupId,shareConsent:true,photoNamespace:namespace,updatedAt:dependencies.now()});
  const write=previous?{mode:"update",path,updateTime:input.revision,fields}:{mode:"create",path,fields};
  const result=await dependencies.commitPrivateWrites(env,[write]);
  if(!result.committed)return {ok:false,status:409};
  const saved=await dependencies.getPrivateDocument(env,path);
  if(!saved)return {ok:false,status:503};
  const confirmed=publicBaseline(saved,access.groupId);
  if(Object.keys(value).some(k=>confirmed.baseline[k]!==value[k]))return {ok:false,status:409};
  return {ok:true,enabled:true,...confirmed};
}

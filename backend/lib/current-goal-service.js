import { authorizeCurrentGoal } from "./account-service.js";
import { betaWindowStatus } from "./beta-policy.js";
import { getPrivateDocument,commitPrivateWrites,firestoreFields } from "./firestore-rest.js";
import { featureEnabled } from "./deployment.js";
import {epsSourceInvalidationWrite} from "./eps-source-invalidation.js";

const goals=new Set(["","muscle","fat-loss","recomposition","fitness"]);
const defaults={authorize:authorizeCurrentGoal,getPrivateDocument,commitPrivateWrites,firestoreFields};
const revisionValid=v=>v===null||typeof v==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(v);
const enabled=env=>featureEnabled(env,"BASELINE_SYNC_ENABLED");
function stageOf(env,now){try{return env?.ELESFIT_ENVIRONMENT==="staging"&&betaWindowStatus(env,now)?"beta":"reto";}catch{return "reto";}}
export function currentGoalPath(uid){
  if(typeof uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(uid))throw Error("Invalid UID");
  return `editions/ELESFIT_90/participants/${uid}/privateProfile/current-goal-v1`;
}
function view(doc,groupId,stage="reto"){
  if(!doc)return {goal:null,revision:null};
  const f=doc.fields||{};
  if(f.groupId?.stringValue!==groupId||f.schemaVersion?.integerValue!=="1"||!doc.updateTime||!revisionValid(doc.updateTime)||!goals.has(f.goal?.stringValue)||f.shareConsent?.booleanValue!==true)throw Error("Goal requires review");
  const docStage=f.stage?.stringValue==="beta"?"beta":"reto";
  if(docStage!==stage)return {goal:null,revision:null,stageMismatch:true};
  return {goal:f.goal.stringValue,revision:doc.updateTime};
}
export async function readCurrentGoal(env,token,{dependencies=defaults}={}){
  if(!enabled(env))return {ok:false,status:503};
  const access=await dependencies.authorize(env,token);if(!access.ok)return access;
  const {goal,revision}=view(await dependencies.getPrivateDocument(env,currentGoalPath(access.uid)),access.groupId,stageOf(env,access.now));
  return {ok:true,goal,revision};
}
export async function saveCurrentGoal(env,token,input,{dependencies=defaults}={}){
  if(!enabled(env))return {ok:false,status:503};
  const access=await dependencies.authorize(env,token,{write:true});if(!access.ok)return access;
  if(!input||Object.keys(input).length!==3||!goals.has(input.goal)||input.shareConsent!==true||!revisionValid(input.revision))return {ok:false,status:400};
  const stage=stageOf(env,access.now);
  const path=currentGoalPath(access.uid),previous=await dependencies.getPrivateDocument(env,path),prior=view(previous,access.groupId,stage);
  if(prior.stageMismatch||prior.revision!==input.revision)return {ok:false,status:409};
  const recheck=await dependencies.authorize(env,token,{write:true});
  if(!recheck.ok||recheck.uid!==access.uid||recheck.groupId!==access.groupId)return {ok:false,status:403};
  if(previous&&prior.goal===input.goal)return {ok:true,goal:prior.goal,revision:prior.revision};
  const fields=dependencies.firestoreFields({schemaVersion:1,goal:input.goal,groupId:access.groupId,...(stage==="beta"?{stage:"beta"}:{}),shareConsent:true,updatedAt:new Date(recheck.now)});
  const invalidate=await epsSourceInvalidationWrite(env,recheck,"current-goal",{dependencies});
  const result=await dependencies.commitPrivateWrites(env,[previous?{mode:"update",path,updateTime:prior.revision,fields}:{mode:"create",path,fields},...invalidate]);
  if(!result.committed)return {ok:false,status:409};
  const saved=view(await dependencies.getPrivateDocument(env,path),access.groupId,stage);
  if(saved.goal!==input.goal)return {ok:false,status:409};
  return {ok:true,goal:saved.goal,revision:saved.revision};
}

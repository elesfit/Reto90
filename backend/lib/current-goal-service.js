import { authorizeCurrentGoal } from "./account-service.js";
import { getPrivateDocument,commitPrivateWrites,firestoreFields } from "./firestore-rest.js";
import {epsSourceInvalidationWrite} from "./eps-source-invalidation.js";

const goals=new Set(["","muscle","fat-loss","recomposition","fitness"]);
const defaults={authorize:authorizeCurrentGoal,getPrivateDocument,commitPrivateWrites,firestoreFields};
const revisionValid=v=>v===null||typeof v==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(v);
const enabled=env=>env?.ELESFIT_ENVIRONMENT==="staging"&&env?.FIREBASE_PROJECT_ID==="elesfit-90-staging"&&env?.BASELINE_SYNC_ENABLED==="true";
export function currentGoalPath(uid){
  if(typeof uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(uid))throw Error("Invalid UID");
  return `editions/ELESFIT_90/participants/${uid}/privateProfile/current-goal-v1`;
}
function view(doc,groupId){
  if(!doc)return {goal:null,revision:null};
  const f=doc.fields||{};
  if(f.groupId?.stringValue!==groupId||f.schemaVersion?.integerValue!=="1"||!doc.updateTime||!revisionValid(doc.updateTime)||!goals.has(f.goal?.stringValue)||f.shareConsent?.booleanValue!==true)throw Error("Goal requires review");
  return {goal:f.goal.stringValue,revision:doc.updateTime};
}
export async function readCurrentGoal(env,token,{dependencies=defaults}={}){
  if(!enabled(env))return {ok:false,status:503};
  const access=await dependencies.authorize(env,token);if(!access.ok)return access;
  return {ok:true,...view(await dependencies.getPrivateDocument(env,currentGoalPath(access.uid)),access.groupId)};
}
export async function saveCurrentGoal(env,token,input,{dependencies=defaults}={}){
  if(!enabled(env))return {ok:false,status:503};
  const access=await dependencies.authorize(env,token,{write:true});if(!access.ok)return access;
  if(!input||Object.keys(input).length!==3||!goals.has(input.goal)||input.shareConsent!==true||!revisionValid(input.revision))return {ok:false,status:400};
  const path=currentGoalPath(access.uid),previous=await dependencies.getPrivateDocument(env,path),prior=view(previous,access.groupId);
  if(prior.revision!==input.revision)return {ok:false,status:409};
  const recheck=await dependencies.authorize(env,token,{write:true});
  if(!recheck.ok||recheck.uid!==access.uid||recheck.groupId!==access.groupId)return {ok:false,status:403};
  if(previous&&prior.goal===input.goal)return {ok:true,...prior};
  const fields=dependencies.firestoreFields({schemaVersion:1,goal:input.goal,groupId:access.groupId,shareConsent:true,updatedAt:new Date(recheck.now)});
  const invalidate=await epsSourceInvalidationWrite(env,recheck,"current-goal",{dependencies});
  const result=await dependencies.commitPrivateWrites(env,[previous?{mode:"update",path,updateTime:prior.revision,fields}:{mode:"create",path,fields},...invalidate]);
  if(!result.committed)return {ok:false,status:409};
  const saved=view(await dependencies.getPrivateDocument(env,path),access.groupId);
  if(saved.goal!==input.goal)return {ok:false,status:409};
  return {ok:true,...saved};
}

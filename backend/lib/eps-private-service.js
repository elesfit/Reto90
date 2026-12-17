import { authorizeWeeklyProgress } from "./account-service.js";
import { getPrivateDocument } from "./firestore-rest.js";
import { participantProjection } from "./eps-integration.mjs";
import {readMonolitoCheckpointGrants} from "./monolito-grant-store.js";
import {monolitoProjection} from "./eps-monolito.mjs";
import { COHORT_STARTS } from "./platform-policy.js";

const defaults={authorize:authorizeWeeklyProgress,getPrivateDocument};
const editionId="ELESFIT_90";
const revision=value=>typeof value==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(value)&&Number.isFinite(Date.parse(value));
const text=(f,key)=>f?.[key]?.stringValue;
const unavailable=()=>({ok:false,status:503});
export function epsPrivateReadEnabled(env){return env?.ELESFIT_ENVIRONMENT==="staging"&&env?.FIREBASE_PROJECT_ID==="elesfit-90-staging"&&env?.EPS_CANONICAL_READ_ENABLED==="true";}
export function epsPrivatePaths(uid){
  if(typeof uid!=="string"||! /^[A-Za-z0-9_-]{1,128}$/.test(uid))throw Error("Invalid UID");
  const root=`editions/${editionId}/participants/${uid}/privateEps`;
  return {head:`${root}/head-v1`,snapshot:`${root}/snapshot-v1`};
}
function readHead(doc,access){
  const f=doc?.fields;
  if(!revision(doc?.updateTime)||f?.schemaVersion?.integerValue!=="1"||text(f,"state")!=="ready"||text(f,"editionId")!==editionId||text(f,"cohortId")!==access.groupId||text(f,"uid")!==access.uid||!revision(text(f,"snapshotRevision"))||!text(f,"planRevision"))throw Error("EPS head unavailable");
  return {revision:doc.updateTime,snapshotRevision:text(f,"snapshotRevision"),planRevision:text(f,"planRevision")};
}
function readSnapshot(doc,access,head){
  const f=doc?.fields;
  if(doc?.updateTime!==head.snapshotRevision||f?.schemaVersion?.integerValue!=="1"||text(f,"editionId")!==editionId||text(f,"cohortId")!==access.groupId||text(f,"uid")!==access.uid)throw Error("EPS snapshot unavailable");
  const payload=text(f,"payload");if(typeof payload!=="string"||payload.length>750000)throw Error("Invalid EPS payload");
  const record=JSON.parse(payload);
  if(record?.uid!==access.uid||record.editionId!==editionId||record.cohortId!==access.groupId||record.planRevision!==head.planRevision||record.startDate!==COHORT_STARTS[access.groupId]?.slice(0,10))throw Error("EPS snapshot scope mismatch");
  // Firestore assigns updateTime after commit; the snapshot reference comes
  // from that revision, never from a precomputed payload field.
  return {...record,snapshotRef:head.snapshotRevision};
}
// Only a server-maintained, explicitly ready canonical snapshot is eligible.
// No source snapshot or legacy score is accepted as a credited EPS result.
export async function readPrivateEps(env,token,{dependencies=defaults}={}){
  if(!epsPrivateReadEnabled(env))return unavailable();
  try{
    const access=await dependencies.authorize(env,token);if(!access.ok)return access;
    const paths=epsPrivatePaths(access.uid);
    const head=readHead(await dependencies.getPrivateDocument(env,paths.head),access);
    const record=readSnapshot(await dependencies.getPrivateDocument(env,paths.snapshot),access,head);
    const context={editionId,cohortId:access.groupId,actorUid:access.uid,subjectUid:access.uid,permission:"eps:self"};
    let grants;
    if(env.EPS_MONOLITO_PREVIEW_ENABLED==="true"&&access.groupId==="ene27"&&record.startDate==="2027-02-01"){
      // Finish optional reads before rechecking access and canonical revisions.
      // An unavailable gallery must never imply that every badge is locked.
      try{ grants=await readMonolitoCheckpointGrants(env,{context,record},{dependencies}); }
      catch{ grants=undefined; }
    }
    const current=await dependencies.authorize(env,token);
    if(!current.ok||current.uid!==access.uid||current.groupId!==access.groupId)return {ok:false,status:403};
    const latest=readHead(await dependencies.getPrivateDocument(env,paths.head),current);
    if(latest.revision!==head.revision||latest.snapshotRevision!==head.snapshotRevision||latest.planRevision!==head.planRevision)return unavailable();
    const final=await dependencies.getPrivateDocument(env,paths.snapshot);
    if(final?.updateTime!==head.snapshotRevision)return unavailable();
    const now=new Date(current.now);if(!Number.isFinite(+now))return unavailable();
    const result={ok:true,...participantProjection({context,record,now})};
    if(grants)result.monolito=monolitoProjection({context,record,now,grants});
    return result;
  }catch{return unavailable();}
}

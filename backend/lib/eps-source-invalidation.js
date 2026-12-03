import {epsPrivatePaths} from "./eps-private-service.js";

const revision=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const sourceKinds=new Set(["weekly-progress","assessment","current-goal"]);

// Compose this preconditioned write into the SAME Firestore commit as the
// source mutation. This is not a separate best-effort notification. Even
// when EPS flags are off, an existing snapshot must not survive a change.
export async function epsSourceInvalidationWrite(env,access,source,{dependencies}){
  if(env?.ELESFIT_ENVIRONMENT!=="staging"||env?.FIREBASE_PROJECT_ID!=="elesfit-90-staging")return [];
  if(!sourceKinds.has(source)||!["ene27","abr27"].includes(access?.groupId)||!Number.isFinite(access.now))throw Error("Invalid EPS source scope");
  const {head:path}=epsPrivatePaths(access.uid),head=await dependencies.getPrivateDocument(env,path),f=head?.fields;
  if(head&&(!revision(head.updateTime)||f?.schemaVersion?.integerValue!=="1"||f.uid?.stringValue!==access.uid||f.editionId?.stringValue!=="ELESFIT_90"||f.cohortId?.stringValue!==access.groupId))throw Error("EPS head requires review");
  const fields=dependencies.firestoreFields({schemaVersion:1,uid:access.uid,editionId:"ELESFIT_90",cohortId:access.groupId,state:"invalidated",snapshotRevision:"",operationId:"",invalidatedBy:source,updatedAt:new Date(access.now)});
  // Create a sentinel if no head exists. A concurrent initial EPS writer
  // must then lose its conditional create rather than certify old sources.
  return [head?{mode:"update",path,updateTime:head.updateTime,fields}:{mode:"create",path,fields}];
}

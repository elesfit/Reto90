import {getPrivateDocument,commitPrivateWrites,firestoreFields} from "./firestore-rest.js";
import {epsPrivatePaths} from "./eps-private-service.js";
import {participantProjection} from "./eps-integration.mjs";
import {COHORT_STARTS} from "./platform-policy.js";

const defaults={getPrivateDocument,commitPrivateWrites,firestoreFields};
const revision=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const string=(f,k)=>f?.[k]?.stringValue;
const fail=status=>({ok:false,status});
const enabled=env=>env?.ELESFIT_ENVIRONMENT==="staging"&&env?.FIREBASE_PROJECT_ID==="elesfit-90-staging"&&env?.EPS_CANONICAL_WRITE_ENABLED==="true";
const scoped=(doc,scope)=>doc?.fields?.schemaVersion?.integerValue==="1"&&["uid","editionId","cohortId"].every(k=>string(doc.fields,k)===scope[k]);
const conditional=(path,doc,fields)=>doc?{mode:"update",path,updateTime:doc.updateTime,fields}:{mode:"create",path,fields};

// Internal storage primitive only, never an HTTP handler. The calling service
// must authenticate the actor, construct canonical reviewed records from
// current sources, and obtain the expected revisions before calling it.
// Feature remains disabled until source invalidation is wired atomically.
export async function persistCanonicalEps(env,{scope,record,actorRef,reason,operationId,expectedHeadRevision,expectedSnapshotRevision,now},{dependencies=defaults}={}){
  if(!enabled(env))return fail(503);
  if(scope?.editionId!=="ELESFIT_90"||!id(scope.uid)||!Object.hasOwn(COHORT_STARTS,scope.cohortId)||!id(actorRef)||!id(operationId)||typeof reason!=="string"||reason.trim().length<3||reason.length>120||!(now instanceof Date)||!Number.isFinite(+now)||![expectedHeadRevision,expectedSnapshotRevision].every(x=>x===null||revision(x)))return fail(400);
  if(!record||!["uid","editionId","cohortId"].every(k=>record[k]===scope[k])||record.startDate!==COHORT_STARTS[scope.cohortId].slice(0,10)||typeof record.planRevision!=="string"||!record.planRevision.trim()||record.planRevision.length>160)return fail(400);
  try{
    // The pure projection performs scope, date, plan and event validation.
    // Never persist a supplied aggregate score or a malformed ledger.
    const allowed=["editionId","cohortId","uid","alias","accountActive","enrollmentApproved","rankingConsent","rosterRevision","planRevision","startDate","throughDay","plan","events","goals","observations","evaluations","measurements","workouts","activity","evidence"];
    const payloadRecord=Object.fromEntries(allowed.filter(k=>Object.hasOwn(record,k)).map(k=>[k,record[k]]));
    participantProjection({context:{editionId:scope.editionId,cohortId:scope.cohortId,subjectUid:scope.uid,actorUid:scope.uid,permission:"eps:self"},record:{...payloadRecord,snapshotRef:"pending-validation"},now});
    const payload=JSON.stringify(payloadRecord);if(new TextEncoder().encode(payload).length>750000)return fail(400);
    const paths=epsPrivatePaths(scope.uid),auditPath=`${paths.head}/operations/${operationId}`;
    const [head,snapshot]=await Promise.all([dependencies.getPrivateDocument(env,paths.head),dependencies.getPrivateDocument(env,paths.snapshot)]);
    if((head?.updateTime??null)!==expectedHeadRevision||(snapshot?.updateTime??null)!==expectedSnapshotRevision)return fail(409);
    if((head&&!scoped(head,scope))||(snapshot&&!scoped(snapshot,scope)))return fail(409);
    if(head&&string(head.fields,"state")==="ready"&&string(head.fields,"snapshotRevision")!==expectedSnapshotRevision)return fail(409);
    const safeScope={uid:scope.uid,editionId:scope.editionId,cohortId:scope.cohortId};
    const base={schemaVersion:1,...safeScope,planRevision:record.planRevision};
    const pendingFields=dependencies.firestoreFields({...base,state:"pending",snapshotRevision:"",operationId,updatedAt:now});
    const snapshotFields=dependencies.firestoreFields({...base,payload,operationId,updatedAt:now});
    const auditFields=dependencies.firestoreFields({schemaVersion:1,...safeScope,operationId,actorRef,reason:reason.trim(),planRevision:record.planRevision,createdAt:now});
    // First commit invalidates the old head and persists the snapshot and
    // immutable operation audit together. A crash cannot expose stale EPS.
    const written=await dependencies.commitPrivateWrites(env,[conditional(paths.head,head,pendingFields),conditional(paths.snapshot,snapshot,snapshotFields),{mode:"create",path:auditPath,fields:auditFields}]);
    if(!written.committed)return fail(409);
    const headRevision=written.result?.writeResults?.[0]?.updateTime,snapshotRevision=written.result?.writeResults?.[1]?.updateTime;
    if(!revision(headRevision)||!revision(snapshotRevision))return fail(503);
    const [pending,saved]=await Promise.all([dependencies.getPrivateDocument(env,paths.head),dependencies.getPrivateDocument(env,paths.snapshot)]);
    if(pending?.updateTime!==headRevision||saved?.updateTime!==snapshotRevision||!scoped(pending,scope)||!scoped(saved,scope)||string(pending.fields,"state")!=="pending"||string(pending.fields,"operationId")!==operationId||string(saved.fields,"operationId")!==operationId||string(saved.fields,"payload")!==payload)return fail(409);
    // Only this exact pending generation may become ready. A concurrent
    // writer must invalidate/update the head in the same atomic batch.
    const ready=await dependencies.commitPrivateWrites(env,[{mode:"update",path:paths.head,updateTime:headRevision,fields:dependencies.firestoreFields({...base,state:"ready",snapshotRevision,operationId,updatedAt:now})}]);
    if(!ready.committed)return fail(409);
    return {ok:true,snapshotRevision,official:false};
  }catch{return fail(503);}
}

import {authorizeEpsAdminTarget} from "./admin-service.js";
import {getPrivateDocument,commitPrivateWrites,firestoreFields} from "./firestore-rest.js";
import {epsPrivatePaths} from "./eps-private-service.js";
import {readWeeklyProgress} from "./weekly-progress-service.js";
import {readAssessment} from "./assessment-service.js";
import {readCurrentGoal} from "./current-goal-service.js";
import {sourceReviewQueue} from "./eps-source-review.mjs";
import {elapsedChallengeDays} from "./eps-tracking.mjs";
import {INITIAL_CLOSURE} from "./eps-release.mjs";
const defaults={authorize:authorizeEpsAdminTarget,getPrivateDocument,commitPrivateWrites,firestoreFields};
const unavailable=()=>({ok:false,status:503});
const rev=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const string=(doc,k)=>doc?.fields?.[k]?.stringValue;
const matches=(doc,scope)=>doc?.fields?.schemaVersion?.integerValue==="1"&&["uid","editionId","cohortId"].every(k=>string(doc,k)===scope[k]);
const validWindow=a=>a.groupId===INITIAL_CLOSURE.cohortId&&Date.parse(a.startAt)===Date.parse(INITIAL_CLOSURE.start)&&Date.parse(a.endAt)===Date.parse(INITIAL_CLOSURE.activityEnds)&&Number.isFinite(a.now);
const cutoff=a=>elapsedChallengeDays(INITIAL_CLOSURE.start.slice(0,10),new Date(a.now));
// Read-only, administrator-only candidate queue; no evidence credit or
// automatic review. Both missing documents and read errors are distinguished.
export async function readAdminEpsQueue(env,token,username,{dependencies=defaults}={}){
  if(env?.ELESFIT_ENVIRONMENT!=="staging"||env?.FIREBASE_PROJECT_ID!=="elesfit-90-staging"||env?.EPS_ADMIN_REVIEW_ENABLED!=="true")return unavailable();
  try{
    const a=await dependencies.authorize(env,token,username);if(!a.ok)return a;if(!validWindow(a))return unavailable();
    const paths=epsPrivatePaths(a.uid),scope={editionId:"ELESFIT_90",cohortId:a.groupId,uid:a.uid};
    const head=await dependencies.getPrivateDocument(env,paths.head),snapshot=await dependencies.getPrivateDocument(env,paths.snapshot);
    if(!matches(head,scope)||!matches(snapshot,scope)||!rev(head.updateTime)||!rev(snapshot.updateTime)||!["ready","invalidated"].includes(string(head,"state")))return unavailable();
    if(string(head,"state")==="ready"&&string(head,"snapshotRevision")!==snapshot.updateTime)return unavailable();
    const payload=string(snapshot,"payload");if(typeof payload!=="string"||payload.length>750000)return unavailable();
    const record=JSON.parse(payload);if(!["uid","editionId","cohortId"].every(k=>record[k]===scope[k])||record.planRevision!==string(head,"planRevision")||record.startDate!==INITIAL_CLOSURE.start.slice(0,10))return unavailable();
    const throughDay=cutoff(a),observedThrough=Math.min(90,throughDay+1);
    // The admin capability has already been established. Reuse source readers
    // with this server-derived scoped access, never an injected client identity.
    const sourceDeps={...dependencies,authorize:async()=>a};
    const weeks=await Promise.all(Array.from({length:Math.ceil(observedThrough/7)},(_,i)=>i+1).map(async week=>({week,response:await readWeeklyProgress(env,token,week,{dependencies:sourceDeps})})));
    const assessments=await Promise.all([[1,1],[30,29],[60,57],[90,85]].filter(([,opens])=>opens<=observedThrough).map(async([milestone])=>({milestone,response:await readAssessment(env,token,milestone,{dependencies:sourceDeps})})));
    const goal=await readCurrentGoal(env,token,{dependencies:sourceDeps});
    const queue=sourceReviewQueue({scope,plan:record.plan,planRevision:record.planRevision,throughDay,observedThrough,weeks,assessments,goal});
    const current=await dependencies.authorize(env,token,username);
    if(!current.ok||current.actorUid!==a.actorUid||current.uid!==a.uid||current.groupId!==a.groupId)return {ok:false,status:403};
    if(!validWindow(current)||cutoff(current)!==throughDay)return unavailable();
    const [latestHead,latestSnapshot]=await Promise.all([dependencies.getPrivateDocument(env,paths.head),dependencies.getPrivateDocument(env,paths.snapshot)]);
    if(latestHead?.updateTime!==head.updateTime||latestSnapshot?.updateTime!==snapshot.updateTime)return unavailable();
    const audit=await dependencies.commitPrivateWrites(env,[{mode:"create",path:`adminAudit/${crypto.randomUUID()}`,fields:dependencies.firestoreFields({actorUid:a.actorUid,action:"eps.source-queue.viewed",targetUid:a.uid,editionId:scope.editionId,createdAt:new Date(current.now)})}]);
    if(!audit.committed)return unavailable();
    return {ok:true,version:queue.version,official:false,username:a.username,groupId:a.groupId,planRevision:queue.planRevision,throughDay,candidates:queue.candidates};
  }catch{return unavailable();}
}

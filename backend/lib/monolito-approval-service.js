import {authorizeEpsAdminTarget} from "./admin-service.js";
import {getPrivateDocument} from "./firestore-rest.js";
import {epsPrivatePaths} from "./eps-private-service.js";
import {monolitoProjection} from "./eps-monolito.mjs";
import {INITIAL_CLOSURE} from "./eps-release.mjs";

const ids=["day-01","day-30","day-60","day-90"];
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const rev=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const str=(d,k)=>d?.fields?.[k]?.stringValue;
const matches=(d,s)=>rev(d?.updateTime)&&d.fields?.schemaVersion?.integerValue==="1"&&Object.entries(s).every(([k,v])=>str(d,k)===v);
const unavailable=()=>({ok:false,status:503});
const eligibleAccess=a=>a?.ok&&id(a.uid)&&id(a.actorUid)&&a.uid!==a.actorUid&&a.groupId===INITIAL_CLOSURE.cohortId&&Date.parse(a.startAt)===Date.parse(INITIAL_CLOSURE.start)&&Date.parse(a.endAt)===Date.parse(INITIAL_CLOSURE.activityEnds)&&Number.isFinite(a.now);

// Internal preparation only. The returned revisions must be checked atomically
// by the future writer, including authorization state. Never expose this plan
// to the browser or treat it as a committed approval.
export async function prepareCheckpointApproval(env,token,{username,assetId,ruleRef,expectedSnapshotRevision,expectedRuleRevision},{dependencies={authorize:authorizeEpsAdminTarget,getPrivateDocument}}={}){
  if(env?.ELESFIT_ENVIRONMENT!=="staging"||env?.FIREBASE_PROJECT_ID!=="elesfit-90-staging"||env?.EPS_MONOLITO_APPROVAL_ENABLED!=="true")return unavailable();
  if(typeof username!=="string"||!username.trim()||!ids.includes(assetId)||!id(ruleRef)||!rev(expectedSnapshotRevision)||!rev(expectedRuleRevision))return {ok:false,status:400};
  try{
    const a=await dependencies.authorize(env,token,username);
    if(!eligibleAccess(a))return {ok:false,status:403};
    const scope={editionId:INITIAL_CLOSURE.editionId,cohortId:a.groupId,uid:a.uid};
    const paths=epsPrivatePaths(a.uid);
    const rulePath=`editions/${scope.editionId}/privateAwardRules/${ruleRef}`;
    const read=p=>dependencies.getPrivateDocument(env,p);
    const [head,snapshot,rule]=await Promise.all([read(paths.head),read(paths.snapshot),read(rulePath)]);
    if(!matches(head,{...scope,state:"ready",snapshotRevision:expectedSnapshotRevision})||!matches(snapshot,scope)||snapshot.updateTime!==expectedSnapshotRevision)return {ok:false,status:409};
    if(!matches(rule,{editionId:scope.editionId,cohortId:scope.cohortId,assetId,ruleRef,state:"approved"})||rule.updateTime!==expectedRuleRevision||!id(str(rule,"approvedBy")))return {ok:false,status:409};
    const payload=str(snapshot,"payload");
    if(typeof payload!=="string"||payload.length>750000)return unavailable();
    const record={...JSON.parse(payload),snapshotRef:snapshot.updateTime};
    if(!Object.entries(scope).every(([k,v])=>record[k]===v)||record.planRevision!==str(head,"planRevision")||record.accountActive!==true||record.enrollmentApproved!==true)return unavailable();
    const current=await dependencies.authorize(env,token,username);
    if(!eligibleAccess(current)||current.uid!==a.uid||current.actorUid!==a.actorUid)return {ok:false,status:403};
    const latest=await Promise.all([read(paths.head),read(paths.snapshot),read(rulePath)]);
    if(latest.some((d,i)=>d?.updateTime!==[head,snapshot,rule][i].updateTime))return {ok:false,status:409};
    const context={...scope,actorUid:a.uid,subjectUid:a.uid,permission:"eps:self"};
    if(current.now<Date.parse(INITIAL_CLOSURE.start)+ (Number(assetId.slice(4))-1)*86400000)return {ok:false,status:409};
    const badge=monolitoProjection({context,record,now:new Date(current.now),grants:[]}).badges.find(b=>b.id===assetId);
    if(badge?.state!=="pending")return {ok:false,status:409};
    return {ok:true,prepared:true,committed:false,approval:{...scope,assetId,ruleRef,ruleRevision:rule.updateTime,snapshotRef:snapshot.updateTime,reviewerUid:a.actorUid},preconditions:{headRevision:head.updateTime,snapshotRevision:snapshot.updateTime,ruleRevision:rule.updateTime}};
  }catch{return unavailable();}
}

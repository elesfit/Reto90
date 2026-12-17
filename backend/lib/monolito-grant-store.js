import {getPrivateDocument} from "./firestore-rest.js";

const CHECKPOINT_IDS=Object.freeze(["day-01","day-30","day-60","day-90"]);
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const rev=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const str=(doc,k)=>doc?.fields?.[k]?.stringValue;
const flag=(doc,k)=>doc?.fields?.[k]?.booleanValue===true;
const schema=doc=>doc?.fields?.schemaVersion?.integerValue==="1"&&rev(doc.updateTime);
const same=(doc,scope,keys)=>keys.every(k=>str(doc,k)===scope[k]);
const enabled=env=>env?.ELESFIT_ENVIRONMENT==="staging"&&env?.FIREBASE_PROJECT_ID==="elesfit-90-staging"&&env?.EPS_MONOLITO_GRANTS_ENABLED==="true";

export function monolitoCheckpointPaths(uid,assetId,{approvalRef,ruleRef}={}){
  if(!id(uid)||!CHECKPOINT_IDS.includes(assetId))throw Error("Invalid MONOLITO checkpoint scope");
  const grant=`editions/ELESFIT_90/participants/${uid}/privateAwards/${assetId}`;
  if(approvalRef===undefined&&ruleRef===undefined)return {grant};
  if(!id(approvalRef)||!id(ruleRef))throw Error("Invalid MONOLITO reference");
  return {grant,approval:`${grant}/approvals/${approvalRef}`,rule:`editions/ELESFIT_90/privateAwardRules/${ruleRef}`};
}

// Internal read-only boundary. The caller must resolve and revalidate the
// authenticated self context and canonical snapshot/head before returning the
// W3 projection. Never accept a record or references from a browser request.
// Week/phase and final awards are intentionally not supported in this phase.
export async function readMonolitoCheckpointGrants(env,{context,record},{dependencies={getPrivateDocument}}={}){
  if(!enabled(env))return [];
  if(context?.permission!=="eps:self"||context.editionId!=="ELESFIT_90"||context.cohortId!=="ene27"||!id(context.actorUid)||context.actorUid!==context.subjectUid||record?.uid!==context.subjectUid||record.editionId!==context.editionId||record.cohortId!==context.cohortId||record.accountActive!==true||record.enrollmentApproved!==true||!rev(record.snapshotRef))throw Error("MONOLITO scope unavailable");
  const scope={uid:record.uid,editionId:record.editionId,cohortId:record.cohortId};
  const read=path=>dependencies.getPrivateDocument(env,path);
  const candidates=await Promise.all(CHECKPOINT_IDS.map(async assetId=>{
    const initial=monolitoCheckpointPaths(scope.uid,assetId),grant=await read(initial.grant);
    if(!grant)return null;
    if(!schema(grant)||!same(grant,{...scope,assetId},["uid","editionId","cohortId","assetId"]))throw Error("Invalid MONOLITO grant");
    if(str(grant,"state")!=="approved"||str(grant,"snapshotRef")!==record.snapshotRef||!flag(grant,"criteriaConfirmed"))return null;
    const approvalRef=str(grant,"approvalRef"),ruleRef=str(grant,"ruleRef"),approvalRevision=str(grant,"approvalRevision"),ruleRevision=str(grant,"ruleRevision");
    if(!rev(approvalRevision)||!rev(ruleRevision))return null;
    const paths=monolitoCheckpointPaths(scope.uid,assetId,{approvalRef,ruleRef});
    const [approval,rule]=await Promise.all([read(paths.approval),read(paths.rule)]);
    if(!schema(approval)||!schema(rule)||approval.updateTime!==approvalRevision||rule.updateTime!==ruleRevision)return null;
    if(!same(approval,{...scope,assetId,ruleRef,ruleRevision,snapshotRef:record.snapshotRef},["uid","editionId","cohortId","assetId","ruleRef","ruleRevision","snapshotRef"])||str(approval,"state")!=="approved"||!id(str(approval,"reviewerUid"))||str(approval,"reviewerUid")===scope.uid)return null;
    if(!same(rule,{editionId:scope.editionId,cohortId:scope.cohortId,assetId,ruleRef},["editionId","cohortId","assetId","ruleRef"])||str(rule,"state")!=="approved"||!id(str(rule,"approvedBy")))return null;
    const latest=await Promise.all([read(paths.grant),read(paths.approval),read(paths.rule)]);
    if(latest[0]?.updateTime!==grant.updateTime||latest[1]?.updateTime!==approvalRevision||latest[2]?.updateTime!==ruleRevision)return null;
    return {...scope,assetId,kind:"milestone",current:true,approved:true,criteriaConfirmed:true,snapshotRef:record.snapshotRef,approvalRef,ruleRef};
  }));
  return candidates.filter(Boolean);
}

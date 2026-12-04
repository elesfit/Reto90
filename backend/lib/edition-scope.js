// Server-side registry for future multi-edition enrollment and storage.
// Existing E01 paths remain compatible; E02 must never use the legacy
// abr27 cohort inside ELESFIT_90. No routes are activated by this module.
const DAY=86400000;
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
function edition(editionId,cohortId,code,start){
  return Object.freeze({editionId,cohortId,code,startAt:start,endAt:new Date(Date.parse(start)+90*DAY).toISOString()});
}
export const EDITIONS=Object.freeze({
  ELESFIT_90:edition("ELESFIT_90","ene27","2027-E01","2027-02-01T03:00:00.000Z"),
  ELESFIT_90_2027_E02:edition("ELESFIT_90_2027_E02","jun27","2027-E02","2027-06-07T03:00:00.000Z"),
});
export function editionScope(editionId,cohortId){
  const scope=Object.hasOwn(EDITIONS,editionId)?EDITIONS[editionId]:null;
  if(!scope||scope.cohortId!==cohortId)throw Error("Edition scope unavailable");
  return scope;
}
export function editionDocumentPaths({editionId,cohortId,uid}){
  const scope=editionScope(editionId,cohortId);
  if(!id(uid))throw Error("Invalid participant scope");
  const root=`editions/${scope.editionId}/participants/${uid}`;
  return Object.freeze({
    edition:`editions/${scope.editionId}`,
    enrollment:`enrollments/${scope.editionId}_${uid}`,
    participant:root,
    epsHead:`${root}/privateEps/head-v1`,
    epsSnapshot:`${root}/privateEps/snapshot-v1`,
    awards:`${root}/privateAwards`,
    progress:`${root}/progress`,
  });
}
// For callers migrated to explicit edition selection. The authenticated UID
// must originate from server authorization, not request JSON. A selected
// edition's approval and exact calendar are mandatory even for read-only access.
export function scopedEditionAccess({editionId,cohortId,uid,account,enrollment,editionDocument,now}){
  const blocked={state:"blocked"};
  let scope;
  try{scope=editionScope(editionId,cohortId);}catch{return blocked;}
  if(!id(uid)||!Number.isFinite(now)||account?.accountStatus!=="active"||
    enrollment?.uid!==uid||enrollment.editionId!==editionId||enrollment.groupId!==cohortId||
    editionDocument?.editionId!==editionId||editionDocument.cohortId!==cohortId||
    Date.parse(editionDocument.startAt)!==Date.parse(scope.startAt)||Date.parse(editionDocument.endAt)!==Date.parse(scope.endAt)||
    !["upcoming","active","finished"].includes(editionDocument.status))return blocked;
  if(enrollment.status!=="approved")return enrollment.status==="pending"?{state:"pending"}:blocked;
  const start=Date.parse(scope.startAt),end=Date.parse(scope.endAt);
  if(editionDocument.status==="finished"&&now<end)return blocked;
  const state=now<start?"prelaunch":now>=end?"read-only":"read-write";
  return {state,editionId,groupId:cohortId,uid,startAt:scope.startAt,endAt:scope.endAt};
}

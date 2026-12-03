// W3 release policy for the initial ELESFIT cohort. Server time only.
// No writes, publication, certificate issuance or authorization are performed here.
import {cohortProjection,participantProjection} from './eps-integration.mjs';
import {prepareFinalClassification} from './eps-final-review.mjs';

const check=(ok,message)=>{if(!ok)throw Error(message);};
const timestamp=value=>Date.parse(value);
export const INITIAL_CLOSURE=Object.freeze({
  editionId:'ELESFIT_90',cohortId:'ene27',start:'2027-02-01T03:00:00Z',
  activityEnds:'2027-05-02T03:00:00Z',submissionEnds:'2027-05-03T03:00:00Z',
  provisionalFrom:'2027-05-10T03:00:00Z',claimsEnd:'2027-05-16T03:00:00Z',
  finalDeadline:'2027-05-25T03:00:00Z',
});

export function closureWindow({editionId,cohortId,now}){
  check(editionId===INITIAL_CLOSURE.editionId&&cohortId===INITIAL_CLOSURE.cohortId,'Closure schedule not configured');
  check(now instanceof Date&&Number.isFinite(+now),'Invalid server time');
  const t=+now,c=INITIAL_CLOSURE;
  const phase=t<timestamp(c.start)?'prelaunch':t<timestamp(c.activityEnds)?'active':t<timestamp(c.submissionEnds)?'late-submission':t<timestamp(c.provisionalFrom)?'review':t<timestamp(c.claimsEnd)?'claims':t<timestamp(c.finalDeadline)?'final-review':'deadline-reached';
  return {phase,activityOpen:phase==='active',lateSubmissionOpen:phase==='late-submission',claimsOpen:phase==='claims',provisionalWindowOpen:t>=timestamp(c.provisionalFrom),finalReviewWindowOpen:t>=timestamp(c.claimsEnd),deadlineReached:t>=timestamp(c.finalDeadline),official:false};
}

// Require a complete, revision-consistent canonical roster from W2. Never
// consume a previous 0–100 ranking or raw client-submitted scores as fallback.
export function epsLeaderboard({context,roster,records,now}){
  check(context?.permission==='eps:ranking','Ranking unavailable');
  check(Array.isArray(roster?.uids)&&typeof roster.revision==='string'&&roster.revision.trim()&&Array.isArray(records),'Canonical roster unavailable');
  const ids=new Set(roster.uids);
  check(ids.size===roster.uids.length&&roster.uids.every(x=>typeof x==='string'&&x.trim()),'Invalid roster');
  check(records.length===ids.size&&new Set(records.map(r=>r.uid)).size===ids.size&&records.every(r=>ids.has(r.uid)&&r.rosterRevision===roster.revision&&r.editionId===context.editionId&&r.cohortId===context.cohortId&&r.startDate==='2027-02-01'),'Incomplete or stale roster');
  const window=closureWindow({...context,now});
  if(window.phase==='prelaunch')return {version:'eps-projection-v1',official:false,phase:window.phase,rows:[]};
  // During the closing review, do not present a live recalculation as the
  // promised reviewed result. W2 must provide a separate frozen release.
  if(!window.activityOpen)return {version:'eps-projection-v1',official:false,phase:window.phase,rows:[],releaseRequired:true};
  return {...cohortProjection({context,records,now}),phase:window.phase};
}

// Private report from canonical self projection. A draft is not a certificate
// and the participant does not need ranking consent to qualify for FINISHER.
export function privateAwardDraft({context,record,now}){
  const window=closureWindow({...context,now});
  check(record?.startDate==='2027-02-01','Unexpected edition start');
  const projection=participantProjection({context,record,now});
  const report=projection.report;
  return {version:'eps-award-draft-v1',official:false,phase:window.phase,
    badges:projection.badges,report:{summary:report.summary,categories:report.categories,evaluations:report.evaluations,completionCandidate:report.completionCandidate},
    certificate:{kind:'ELESFIT_FINISHER',eligibleForReview:report.completionCandidate,issued:false,requiresFinalApproval:true}};
}

// After the review window W2 can supply a frozen, authorized and revision-
// matched classification input. This returns ONLY reviewed provisional rows.
// It is not an approval mechanism and does not publish automatic awards.
export function reviewedProvisionalResult({context,bundle,now}){
  check(context?.permission==='eps:ranking'&&typeof context.actorUid==='string'&&context.actorUid.trim(),'Ranking unavailable');
  const window=closureWindow({...context,now});
  const unavailable={version:'eps-reviewed-result-v1',phase:window.phase,available:false,official:false,rows:[]};
  if(!window.provisionalWindowOpen)return unavailable;
  check(bundle?.editionId===context.editionId&&bundle.cohortId===context.cohortId&&typeof bundle.rosterRevision==='string'&&bundle.rosterRevision.trim()&&Array.isArray(bundle.records),'Invalid frozen scope');
  check(bundle.records.every(r=>r.rosterRevision===bundle.rosterRevision),'Stale frozen roster');
  const result=prepareFinalClassification({...bundle,manifest:undefined});
  if(result.blockers.some(b=>!['APPROVAL_MISSING','TIE_BUDGET_REVIEW'].includes(b)))return unavailable;
  return {...unavailable,available:true,rows:result.rows.map(({alias,rank,total})=>({alias,rank,total}))};
}

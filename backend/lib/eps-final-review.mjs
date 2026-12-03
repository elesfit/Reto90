import {scoreEPS,compareCandidates} from './eps-policy.mjs';
import {interpretGoals,evaluationSummary,evidenceReviewQueue,personalReport} from './eps-evaluation.mjs';
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const str=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
const key=x=>`${x.category}:${x.day}`;

// Private administration projection, not a permission check or write endpoint.
export function adminReviewProjection(input){
  const {plan,decisions,throughDay}=input;
  const snapshot=scoreEPS({plan,decisions,throughDay});
  const goals=interpretGoals(input),evaluations=evaluationSummary(input),queue=evidenceReviewQueue(input);
  const byKey=new Map(decisions.map(d=>[key(d),d]));const disputes=[];
  for(const g of goals.filter(g=>g.day<=throughDay)){
    const d=byKey.get(key(g));
    const o=input.observations.find(o=>key(o)===key(g));
    if(!g.goalRef||(d?.status==='verified'&&(g.state!=='verified'||d.credit!==g.credit||d.evidenceRef!==o?.evidenceRef))||(g.state==='verified'&&(!d||d.status!=='verified'||d.credit!==g.credit||d.evidenceRef!==o?.evidenceRef)))disputes.push({day:g.day,category:g.category,reason:'RUBRIC_RECONCILIATION'});
  }
  for(const e of evaluations.rows.filter(e=>e.day<=throughDay)){
    const d=byKey.get(`evaluation:${e.day}`);
    const source=input.evaluations.find(x=>x.day===e.day);
    if((d?.status==='verified'&&d.credit===1)!==e.completed||(e.completed&&d.evidenceRef!==source?.evidenceRef))disputes.push({day:e.day,category:'evaluation',reason:'CHECKPOINT_RECONCILIATION'});
  }
  return {snapshot,goals,evaluations,queue:queue.items,disputes,unresolved:queue.unresolved+disputes.length,finalCandidate:throughDay===90&&snapshot.criteriaMet&&evaluations.completed===4&&queue.unresolved===0&&disputes.length===0,official:false};
}

// Final classification calculation over a complete, authoritative roster.
// No user-supplied approval flags; caller must supply server-reviewed manifest.
// This module never publishes or sets official:true. Work 2 supplies transactional
// roster/snapshot lock and consent recheck; Work 3 owns adjudication policy.
export function prepareFinalClassification({editionId,cohortId,roster,records,manifest}){
  check(str(editionId)&&str(cohortId)&&Array.isArray(roster)&&Array.isArray(records),'Invalid classification scope');
  const expected=new Set(roster);check(expected.size===roster.length&&roster.every(str),'Invalid roster');
  const seen=new Set(),eligible=[],blocked=[];
  for(const r of records){
    check(r.editionId===editionId&&r.cohortId===cohortId&&expected.has(r.uid)&&!seen.has(r.uid),'Roster mismatch');seen.add(r.uid);
    if(r.active!==true||r.approved!==true||r.consent!==true)continue;
    check(str(r.alias),'Missing alias');
    const review=adminReviewProjection(r);
    if(r.throughDay!==90||review.unresolved>0||r.reviewClosed!==true||!str(r.reviewRef)||!str(r.snapshotRef)){blocked.push('REVIEW_INCOMPLETE');continue;}
    if(review.finalCandidate)eligible.push({alias:r.alias,snapshot:review.snapshot,snapshotRef:r.snapshotRef,resilienceReviewed:r.resilienceReviewed===true});
  }
  if(seen.size!==expected.size)blocked.push('ROSTER_INCOMPLETE');
  eligible.sort((a,b)=>compareCandidates(a.snapshot,b.snapshot));let rank=0;
  const rows=eligible.map((e,i)=>{if(i===0||compareCandidates(eligible[i-1].snapshot,e.snapshot)!==0)rank=i+1;return {alias:e.alias,rank,total:e.snapshot.total,recognitions:['FINISHER',...(rank===1?['CHAMPION']:rank<=3?['ELITE']:rank<=5?['TOP_5']:[])]};});
  const special=[];
  const functional=Math.max(0,...eligible.map(e=>e.snapshot.breakdown.functional.points));
  const discipline=Math.max(0,...eligible.map(e=>e.snapshot.breakdown.discipline.points));
  const disciplineLeaders=eligible.filter(e=>discipline>0&&e.snapshot.breakdown.discipline.points===discipline);
  const training=Math.max(0,...disciplineLeaders.map(e=>e.snapshot.breakdown.training.points));
  for(const e of eligible){
    if(functional>0&&e.snapshot.breakdown.functional.points===functional)special.push({alias:e.alias,recognition:'TRANSFORMATION'});
    if(disciplineLeaders.includes(e)&&e.snapshot.breakdown.training.points===training)special.push({alias:e.alias,recognition:'DISCIPLINE'});
    if(e.resilienceReviewed)special.push({alias:e.alias,recognition:'RESILIENCE'});
  }
  const tiedAwards=rows.some((r,i)=>i>0&&r.rank===rows[i-1].rank&&r.rank<=5);
  if(tiedAwards)blocked.push('TIE_BUDGET_REVIEW');
  if(!manifest||manifest.editionId!==editionId||manifest.cohortId!==cohortId||!str(manifest.rosterRevision)||!str(manifest.approvalRef))blocked.push('APPROVAL_MISSING');
  // Manifest verification and release remain an explicit integration gate,
  // even when references exist. No client can elevate this preview.
  return {official:false,publication:'blocked',reviewReady:blocked.length===0,blockers:[...new Set(blocked)],rows,special};
}

export function finisherCertificateCandidate(input){
  const report=personalReport(input),review=adminReviewProjection(input);
  return {kind:'ELESFIT_FINISHER',eligible:report.completionCandidate&&review.finalCandidate,issued:false,official:false,requiresFinalApproval:true};
}

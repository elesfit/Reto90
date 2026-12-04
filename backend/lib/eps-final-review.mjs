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
function classificationCore({editionId,cohortId,roster,records,manifest}){
  check(str(editionId)&&str(cohortId)&&Array.isArray(roster)&&Array.isArray(records),'Invalid classification scope');
  const expected=new Set(roster);check(expected.size===roster.length&&roster.every(str),'Invalid roster');
  const seen=new Set(),eligible=[],blocked=[];
  for(const r of records){
    check(r.editionId===editionId&&r.cohortId===cohortId&&expected.has(r.uid)&&!seen.has(r.uid),'Roster mismatch');seen.add(r.uid);
    if(r.active!==true||r.approved!==true||r.consent!==true)continue;
    check(str(r.alias),'Missing alias');
    const review=adminReviewProjection(r);
    if(r.throughDay!==90||review.unresolved>0||r.reviewClosed!==true||!str(r.reviewRef)||!str(r.snapshotRef)){blocked.push('REVIEW_INCOMPLETE');continue;}
    if(review.finalCandidate)eligible.push({uid:r.uid,alias:r.alias,snapshot:review.snapshot,snapshotRef:r.snapshotRef,resilienceReviewed:r.resilienceReviewed===true});
  }
  if(seen.size!==expected.size)blocked.push('ROSTER_INCOMPLETE');
  eligible.sort((a,b)=>compareCandidates(a.snapshot,b.snapshot));let rank=0;
  const rows=eligible.map((e,i)=>{if(i===0||compareCandidates(eligible[i-1].snapshot,e.snapshot)!==0)rank=i+1;return {uid:e.uid,alias:e.alias,rank,total:e.snapshot.total,recognitions:['FINISHER',...(rank===1?['CHAMPION']:rank<=3?['ELITE']:rank<=5?['TOP_5']:[])]};});
  const special=[];
  const functional=Math.max(0,...eligible.map(e=>e.snapshot.breakdown.functional.points));
  const discipline=Math.max(0,...eligible.map(e=>e.snapshot.breakdown.discipline.points));
  const disciplineLeaders=eligible.filter(e=>discipline>0&&e.snapshot.breakdown.discipline.points===discipline);
  const training=Math.max(0,...disciplineLeaders.map(e=>e.snapshot.breakdown.training.points));
  for(const e of eligible){
    if(functional>0&&e.snapshot.breakdown.functional.points===functional)special.push({uid:e.uid,alias:e.alias,recognition:'TRANSFORMATION'});
    if(disciplineLeaders.includes(e)&&e.snapshot.breakdown.training.points===training)special.push({uid:e.uid,alias:e.alias,recognition:'DISCIPLINE'});
    if(e.resilienceReviewed)special.push({uid:e.uid,alias:e.alias,recognition:'RESILIENCE'});
  }
  const tiedAwards=rows.some((r,i)=>i>0&&r.rank===rows[i-1].rank&&r.rank<=5);
  if(tiedAwards)blocked.push('TIE_BUDGET_REVIEW');
  if(!manifest||manifest.editionId!==editionId||manifest.cohortId!==cohortId||!str(manifest.rosterRevision)||!str(manifest.approvalRef))blocked.push('APPROVAL_MISSING');
  // Manifest verification and release remain an explicit integration gate,
  // even when references exist. No client can elevate this preview.
  return {official:false,publication:'blocked',reviewReady:blocked.length===0,blockers:[...new Set(blocked)],rows,special};
}

// Existing public/provisional shape remains unchanged: never expose UID.
export function prepareFinalClassification(input){
  const result=classificationCore(input);
  return {...result,rows:result.rows.map(({uid,...row})=>row),special:result.special.map(({uid,...row})=>row)};
}

// Private W2 adjudication input. References are resolved and authenticated by
// W2; this is not a release writer. Avoid ambiguous alias-to-UID matching.
export function prepareAwardRecipientPlan({editionId,cohortId,rosterRevision,roster,records,manifest,now}){
  check(editionId==='ELESFIT_90'&&cohortId==='ene27'&&str(rosterRevision)&&now instanceof Date&&Number.isFinite(+now),'Recipient plan unavailable');
  const result=classificationCore({editionId,cohortId,roster,records,manifest});
  const blockers=result.blockers.filter(b=>b!=='TIE_BUDGET_REVIEW');
  if(+now<Date.parse('2027-05-16T03:00:00Z'))blockers.push('CLAIMS_WINDOW_OPEN');
  if(records.some(r=>r.rosterRevision!==rosterRevision))blockers.push('ROSTER_REVISION_MISMATCH');
  const active=records.filter(r=>r.active===true&&r.approved===true);
  const validManifest=manifest?.editionId===editionId&&manifest?.cohortId===cohortId&&manifest.rosterRevision===rosterRevision&&str(manifest.approvalRef)&&Array.isArray(manifest.snapshots)&&manifest.snapshots.length===active.length;
  const snapshots=new Map();
  if(validManifest)for(const s of manifest.snapshots){if(!str(s.uid)||!str(s.snapshotRef)||!str(s.reviewRef)||snapshots.has(s.uid)){blockers.push('MANIFEST_MISMATCH');break;}snapshots.set(s.uid,s);}
  if(!validManifest||active.some(r=>snapshots.get(r.uid)?.snapshotRef!==r.snapshotRef||snapshots.get(r.uid)?.reviewRef!==r.reviewRef))blockers.push('MANIFEST_MISMATCH');
  if(result.blockers.includes('TIE_BUDGET_REVIEW')&&(!str(manifest?.tieApprovalRef)||manifest?.tieResolution!=='shared-merit'))blockers.push('TIE_BUDGET_REVIEW');
  const finisher=[];
  for(const r of active){
    if(r.throughDay!==90||r.reviewClosed!==true||!str(r.snapshotRef)||!str(r.reviewRef)||r.openClaims!==0){blockers.push('REVIEW_INCOMPLETE');continue;}
    const review=adminReviewProjection(r);
    if(review.unresolved>0){blockers.push('REVIEW_INCOMPLETE');continue;}
    if(review.finalCandidate)finisher.push(r.uid);
  }
  const unique=[...new Set(blockers)];
  if(unique.length)return {official:false,publication:'blocked',reviewReady:false,blockers:unique,recipients:[]};
  const byUid=new Map(active.map(r=>[r.uid,r]));const awards=new Map();
  const add=(uid,recognition)=>{const set=awards.get(uid)??new Set();set.add(recognition);awards.set(uid,set);};
  for(const uid of finisher)add(uid,'FINISHER');
  for(const row of result.rows)for(const recognition of row.recognitions)add(row.uid,recognition);
  for(const row of result.special)add(row.uid,row.recognition);
  const recipients=[...awards].sort(([a],[b])=>a.localeCompare(b)).map(([uid,recognitions])=>({uid,snapshotRef:byUid.get(uid).snapshotRef,reviewRef:byUid.get(uid).reviewRef,recognitions:[...recognitions]}));
  return {official:false,publication:'blocked',reviewReady:true,blockers:[],recipients};
}

export function finisherCertificateCandidate(input){
  const report=personalReport(input),review=adminReviewProjection(input);
  return {kind:'ELESFIT_FINISHER',eligible:report.completionCandidate&&review.finalCandidate,issued:false,official:false,requiresFinalApproval:true};
}

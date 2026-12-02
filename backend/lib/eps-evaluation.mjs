import {scoreEPS} from './eps-policy.mjs';
import {validateTrackingPlan,trackingDashboard,badgesFor,checkpointTrends,sportHistory,activityHistory} from './eps-tracking.mjs';
import {pointHistory} from './eps-review.mjs';
const check=(c,m)=>{if(!c)throw Error(m);};
const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=160;
const checkpoint=[1,30,60,90];
const goalCategories=['sport','functional'];
const goalKinds=['technique','maintenance','functional','adherence-to-adaptation','submaximal-performance'];
const key=(x)=>`${x.category}:${x.day}`;

// Goals are references to criteria approved prospectively by Work 2. No weight,
// appearance, absolute load, maximal test, or change magnitude enters EPS.
export function interpretGoals({plan,goals,observations,throughDay}){
  validateTrackingPlan(plan);
  check(Number.isInteger(throughDay)&&throughDay>=0&&throughDay<=90&&Array.isArray(goals)&&Array.isArray(observations),'Invalid evaluation input');
  const bySlot=new Map(),goalIds=new Set();
  for(const g of goals){
    check(text(g.goalRef)&&!goalIds.has(g.goalRef)&&goalCategories.includes(g.category)&&[30,60,90].includes(g.day)&&goalKinds.includes(g.kind),'Invalid goal');goalIds.add(g.goalRef);
    const slot=plan.find(s=>key(s)===key(g));
    check(slot&&slot.goalRef===g.goalRef&&!bySlot.has(key(g)),'Goal does not match approved plan');
    check(Number.isInteger(g.approvedThroughDay)&&g.approvedThroughDay>=0&&g.approvedThroughDay<g.day&&text(g.approvalRef)&&text(g.fullCriterionRef)&&text(g.partialCriterionRef)&&g.fullCriterionRef!==g.partialCriterionRef,'Missing prospective rubric');
    bySlot.set(key(g),g);
  }
  const obs=new Map();
  for(const o of observations){
    const g=bySlot.get(key(o));check(g&&o.goalRef===g.goalRef&&o.day<=throughDay&&!obs.has(key(o)),'Invalid goal observation');
    check(['pending','verified','rejected'].includes(o.status)&&['full','partial','not-demonstrated'].includes(o.outcome)&&text(o.evidenceRef),'Invalid observation');
    if(o.status==='verified')check(text(o.reviewerRef)&&text(o.reason),'Review required');
    obs.set(key(o),o);
  }
  return plan.filter(s=>goalCategories.includes(s.category)).map(s=>{
    const g=bySlot.get(key(s)),o=obs.get(key(s));
    return {day:s.day,category:s.category,goalRef:g?.goalRef??null,kind:g?.kind??null,state:s.day>throughDay?'upcoming':!g?'goal-missing':o?.status??'missing',credit:o?.status==='verified'?({full:1,partial:0.5,'not-demonstrated':0}[o.outcome]):0};
  });
}

// Evaluation completion is independent of goal result or optional body metrics/photos.
export function evaluationSummary({evaluations,throughDay}){
  check(Array.isArray(evaluations)&&Number.isInteger(throughDay)&&throughDay>=0&&throughDay<=90,'Invalid evaluations');
  const seen=new Map();
  for(const e of evaluations){
    check(checkpoint.includes(e.day)&&e.day<=throughDay&&!seen.has(e.day)&&['pending','verified','rejected'].includes(e.status)&&text(e.evidenceRef),'Invalid evaluation record');
    check(typeof e.completed==='boolean','Missing review checklist');
    if(e.status==='verified')check(text(e.reviewerRef),'Reviewer required');
    seen.set(e.day,e);
  }
  const rows=checkpoint.map(day=>{const e=seen.get(day);return {day,state:day>throughDay?'upcoming':e?.status??'missing',completed:e?.status==='verified'&&e.completed===true};});
  return {rows,completed:rows.filter(r=>r.completed).length,next:checkpoint.find(d=>d>throughDay)??null};
}

// Structural reconciliation only; anomalies go to a human, never auto-penalize.
// Work 2 must supply canonical evidence status and scope from authorized reads.
export function evidenceReviewQueue({plan,decisions,evidence,throughDay}){
  validateTrackingPlan(plan);scoreEPS({plan,decisions,throughDay});
  check(Array.isArray(evidence),'Invalid evidence list');
  const byRef=new Map(),duplicates=new Set();
  for(const e of evidence){check(text(e.ref),'Invalid evidence reference');if(byRef.has(e.ref))duplicates.add(e.ref);else byRef.set(e.ref,e);}
  const used=new Map();for(const d of decisions){const a=used.get(d.evidenceRef)??[];a.push(key(d));used.set(d.evidenceRef,a);}
  const result=[];const reviewed=new Map(decisions.map(d=>[key(d),d]));
  for(const s of plan.filter(s=>s.day<=throughDay)){
    const d=reviewed.get(key(s));if(!d)continue;
    const e=byRef.get(d.evidenceRef),flags=[];
    if(!e)flags.push('EVIDENCE_UNAVAILABLE');
    else{
      if(e.day!==d.day||e.category!==d.category)flags.push('SLOT_MISMATCH');
      if(e.scopeConfirmed!==true)flags.push('SCOPE_UNCONFIRMED');
      if(e.sourceConfirmed!==true)flags.push('SOURCE_UNCONFIRMED');
      if(e.underReview===true)flags.push('SOURCE_UNDER_REVIEW');
      if(e.conflictingRecords===true)flags.push('CONFLICTING_RECORDS');
    }
    if(duplicates.has(d.evidenceRef)||used.get(d.evidenceRef).length>1)flags.push('REUSED_REFERENCE');
    if(d.status==='pending'||flags.length)result.push({day:d.day,category:d.category,revision:d.revision,status:d.status,flags,requiresReview:true});
  }
  return {items:result,unresolved:result.length,automaticSanctions:0};
}

export function personalReport({plan,decisions,throughDay,goals=[],observations=[],evaluations=[],measurements=[],workouts=[],activity=[]}){
  const dashboard=trackingDashboard({plan,decisions,throughDay,today:Math.min(90,throughDay+1)});
  const goalResults=interpretGoals({plan,goals,observations,throughDay});
  const controls=evaluationSummary({evaluations,throughDay});
  const metrics=checkpointTrends(measurements,throughDay),sport=sportHistory(workouts,throughDay),steps=activityHistory({plan,entries:activity,throughDay});
  const breakdown=pointHistory({plan,decisions,throughDay});
  return {throughDay,summary:{total:dashboard.snapshot.total,maximum:10000,discipline:dashboard.discipline,completedEvaluations:controls.completed,nextEvaluation:controls.next},categories:dashboard.snapshot.breakdown,pointHistory:breakdown,goals:goalResults,evaluations:controls,metrics,sport:{verifiedSessions:sport.verifiedSessions,personalRecords:sport.personalRecords,series:sport.series},activity:steps,badges:badgesFor(dashboard),completionCandidate:dashboard.snapshot.criteriaMet&&controls.completed===4,official:false};
}

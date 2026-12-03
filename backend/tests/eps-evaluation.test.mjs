import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
import {interpretGoals,evaluationSummary,evidenceReviewQueue,personalReport} from '../lib/eps-evaluation.mjs';
import {adminReviewProjection,prepareFinalClassification,finisherCertificateCandidate} from '../lib/eps-final-review.mjs';
const days=Array.from({length:90},(_,i)=>i+1),key=x=>`${x.category}:${x.day}`;
function fixture(frequency=3,kind='maintenance'){
  const goals=['sport','functional'].flatMap(category=>[30,60,90].map(day=>({category,day,goalRef:`${category}-${day}`,kind,approvedThroughDay:day-1,approvalRef:'coach-plan',fullCriterionRef:'full',partialCriterionRef:'partial'})));
  const plan=createTrackingPlan({trainingDays:days.filter(d=>(d-1)%7<frequency),goalRefs:Object.fromEntries(goals.map(g=>[key(g),g.goalRef]))});
  const decisions=plan.map(s=>({...s,status:'verified',credit:1,revision:2,evidenceRef:`ref-${key(s)}`}));
  const observations=goals.map(g=>({...g,status:'verified',outcome:'full',evidenceRef:`ref-${key(g)}`,reviewerRef:'coach',reason:'criterion observed'}));
  const evaluations=[1,30,60,90].map(day=>({day,status:'verified',completed:true,evidenceRef:`ref-evaluation:${day}`,reviewerRef:'coach'}));
  const evidence=decisions.map(d=>({ref:d.evidenceRef,category:d.category,day:d.day,scopeConfirmed:true,sourceConfirmed:true}));
  return {plan,goals,decisions,observations,evaluations,evidence,throughDay:90};
}
test('different approved goals and frequencies earn identical full EPS, independent of body metrics',()=>{
  for(const frequency of [1,3,5])for(const kind of ['technique','maintenance','functional','adherence-to-adaptation','submaximal-performance']){
    const f=fixture(frequency,kind);assert.equal(personalReport(f).summary.total,10000);assert.equal(adminReviewProjection(f).finalCandidate,true);
  }
});
test('goal outcome requires prospective rubric and independent review; partial is explicit',()=>{
  const f=fixture();f.observations[0].outcome='partial';assert.equal(interpretGoals(f)[0].credit,0.5);assert.ok(adminReviewProjection(f).disputes.length);
  f.goals[0].approvedThroughDay=f.goals[0].day;assert.throws(()=>interpretGoals(f),/prospective/);
});
test('checkpoints need no photos or weight; pending review does not complete evaluation',()=>{
  const f=fixture();f.evaluations[0].status='pending';assert.equal(evaluationSummary(f).completed,3);assert.equal(finisherCertificateCandidate(f).eligible,false);
});
test('evidence discrepancies and repeated references flagged without auto sanction',()=>{
  const f=fixture();f.evidence[0].sourceConfirmed=false;f.evidence.push({...f.evidence[0]});const q=evidenceReviewQueue(f);
  assert.ok(q.items[0].flags.includes('SOURCE_UNCONFIRMED'));assert.ok(q.items[0].flags.includes('REUSED_REFERENCE'));assert.equal(q.automaticSanctions,0);assert.equal(adminReviewProjection(f).finalCandidate,false);
});
test('personal report reconciles point history and draft certificate is never issued',()=>{
  const f=fixture();const report=personalReport(f);assert.equal(report.pointHistory.entries.reduce((n,r)=>n+r.points,0),report.summary.total);assert.equal(report.official,false);assert.equal(finisherCertificateCandidate(f).eligible,true);assert.equal(finisherCertificateCandidate(f).issued,false);
});
test('final classification refuses incomplete roster and flags unresolved awards tie',()=>{
  const record=(uid,alias)=>({...fixture(),uid,alias,editionId:'e',cohortId:'c',active:true,approved:true,consent:true,reviewClosed:true,reviewRef:'review',snapshotRef:'snapshot'});
  const args={editionId:'e',cohortId:'c',roster:['a','b'],records:[record('a','A'),record('b','B')],manifest:{editionId:'e',cohortId:'c',rosterRevision:'r',approvalRef:'a'}};
  const result=prepareFinalClassification(args);assert.deepEqual(result.rows.map(r=>r.rank),[1,1]);assert.ok(result.blockers.includes('TIE_BUDGET_REVIEW'));assert.equal(result.official,false);assert.ok(!JSON.stringify(result).includes('snapshotRef'));
  assert.ok(prepareFinalClassification({...args,records:[args.records[0]]}).blockers.includes('ROSTER_INCOMPLETE'));
  const ready=prepareFinalClassification({...args,roster:['a'],records:[args.records[0]]});assert.equal(ready.reviewReady,true);assert.equal(ready.publication,'blocked');
  assert.deepEqual(ready.special.map(s=>s.recognition),['TRANSFORMATION','DISCIPLINE']);
});

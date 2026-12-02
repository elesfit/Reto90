import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
import {participantProjection,administratorProjection,cohortProjection} from '../lib/eps-integration.mjs';
const now=new Date('2027-02-02T03:00:00Z');
const scope={editionId:'e',cohortId:'c',uid:'p'};
const plan=createTrackingPlan({trainingDays:[1,8,15,22,29,36,43,50,57,64,71,78,85]});
const context={editionId:'e',cohortId:'c',subjectUid:'p',actorUid:'p',permission:'eps:self'};
const submit={...scope,eventId:'sub',category:'training',day:1,type:'submit',actorRole:'participant',actorRef:'p',reason:'submitted',evidenceRef:'evidence-private',status:'pending',credit:0,revision:1,expectedRevision:0};
const review={...submit,eventId:'rev',type:'review',actorRole:'reviewer',actorRef:'coach',reason:'review ok',status:'verified',credit:1,revision:2,expectedRevision:1};
const record={...scope,alias:'P',accountActive:true,enrollmentApproved:true,rankingConsent:true,snapshotRef:'snapshot-private',planRevision:'r1',startDate:'2027-02-01',throughDay:1,plan,events:[submit,review],goals:[],observations:[],evaluations:[],measurements:[],workouts:[],activity:[],evidence:[{ref:'evidence-private',category:'training',day:1,scopeConfirmed:true,sourceConfirmed:true}]};
test('full synthetic participant flow: canonical ledger to EPS, report, achievement and day-two missions',()=>{
  const p=participantProjection({context,record,now});assert.ok(p.dashboard.snapshot.total>0);assert.equal(p.dashboard.today.day,2);assert.equal(p.report.summary.total,p.dashboard.snapshot.total);assert.equal(p.pointHistory.total,p.achievement.score);assert.equal(p.official,false);
  assert.doesNotMatch(JSON.stringify(p),/evidence-private|snapshot-private|actorRef/);
});
test('pending and revoked evidence never become confirmed points',()=>{
  const pending=participantProjection({context,record:{...record,events:[submit]},now});assert.equal(pending.dashboard.snapshot.total,0);
  const revoked=participantProjection({context,record:{...record,events:[submit,review,{...review,eventId:'revoked',revision:3,expectedRevision:2,status:'rejected',credit:0}]},now});assert.equal(revoked.dashboard.snapshot.total,0);
});
test('projection rejects wrong scope, non-active enrollment, stale cutoff and incomplete snapshot',()=>{
  for(const bad of [{uid:'different'},{cohortId:'other'},{accountActive:false},{enrollmentApproved:false},{throughDay:0},{events:undefined}])assert.throws(()=>participantProjection({context,record:{...record,...bad},now}));
  assert.throws(()=>participantProjection({context:{...context,actorUid:'other'},record,now}));
  assert.throws(()=>administratorProjection({context,record,now}));
  assert.throws(()=>participantProjection({context,record:{...record,throughDay:0,events:[]},now:new Date('2027-02-01T02:59:59Z')}),/not started/);
});
test('admin and ranking read models separate data and keep ranking provisional',()=>{
  const admin=administratorProjection({context:{...context,actorUid:'coach',permission:'eps:review'},record,now});assert.equal(admin.review.snapshot.total,participantProjection({context,record,now}).dashboard.snapshot.total);
  const ranking=cohortProjection({context:{...context,permission:'eps:ranking'},records:[record,{...record,uid:'other',rankingConsent:false}],now});assert.equal(ranking.official,false);assert.equal(ranking.rows.length,1);assert.deepEqual(Object.keys(ranking.rows[0]).sort(),['alias','criteriaMet','rank','total'].sort());
});
test('90-day synthetic ledger across different frequencies reconciles every category and finishing review',()=>{
  for(const frequency of [2,5]){
    const days=Array.from({length:90},(_,i)=>i+1);
    const goals=['sport','functional'].flatMap(category=>[30,60,90].map(day=>({category,day,goalRef:`goal-${category}-${day}`,kind:'maintenance',approvedThroughDay:0,approvalRef:'approved',fullCriterionRef:'full',partialCriterionRef:'partial'})));
    const plan=createTrackingPlan({trainingDays:days.filter(d=>(d-1)%7<frequency),goalRefs:Object.fromEntries(goals.map(g=>[`${g.category}:${g.day}`,g.goalRef]))});
    const events=plan.flatMap(s=>{const id=`${s.category}-${s.day}`,base={...scope,...s,eventId:`submit-${id}`,type:'submit',actorRole:'participant',actorRef:'p',reason:'submitted',evidenceRef:`ev-${id}`,status:'pending',credit:0,revision:1,expectedRevision:0};return [base,{...base,eventId:`review-${id}`,type:'review',actorRole:'reviewer',actorRef:'coach',reason:'verified',status:'verified',credit:1,revision:2,expectedRevision:1}];});
    const observations=goals.map(g=>({...g,status:'verified',outcome:'full',reviewerRef:'coach',reason:'observed',evidenceRef:`ev-${g.category}-${g.day}`}));
    const evaluations=[1,30,60,90].map(day=>({day,status:'verified',completed:true,reviewerRef:'coach',evidenceRef:`ev-evaluation-${day}`}));
    const evidence=plan.map(s=>({ref:`ev-${s.category}-${s.day}`,category:s.category,day:s.day,scopeConfirmed:true,sourceConfirmed:true}));
    const full={...record,plan,goals,events,observations,evaluations,evidence,throughDay:90};
    const end=new Date('2027-05-02T03:00:00Z');
    const p=participantProjection({context,record:full,now:end});assert.equal(p.achievement.score,10000);assert.equal(p.report.summary.completedEvaluations,4);assert.equal(p.report.completionCandidate,true);
    const a=administratorProjection({context:{...context,actorUid:'coach',permission:'eps:review'},record:full,now:end});assert.equal(a.review.finalCandidate,true);assert.equal(a.official,false);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrackingPlan,adaptPlan,elapsedChallengeDays,trackingDashboard,sportHistory,checkpointTrends,badgesFor,provisionalRanking,activityHistory} from '../lib/eps-tracking.mjs';
import {resolveReviews,pointHistory,awardsCandidates,draftAwardsConfig} from '../lib/eps-review.mjs';
const days=Array.from({length:90},(_,i)=>i+1);
const plan=(n=3)=>createTrackingPlan({trainingDays:days.filter(d=>(d-1)%7<n),deloadDays:[29,30,31]});
const decisions=(p,cut=90)=>p.filter(s=>s.day<=cut).map(s=>({category:s.category,day:s.day,status:'verified',credit:1,revision:1,evidenceRef:`${s.category}-${s.day}`}));
const dash=(p,cut=90)=>trackingDashboard({plan:p,decisions:decisions(p,cut),throughDay:cut,today:Math.min(cut+1,90)});
test('Argentina cohort boundaries and partial final week',()=>{
  assert.equal(elapsedChallengeDays('2027-02-01',new Date('2027-02-01T02:59:59Z')),0);
  assert.equal(elapsedChallengeDays('2027-02-01',new Date('2027-02-02T02:59:59Z')),0);
  assert.equal(elapsedChallengeDays('2027-02-01',new Date('2027-02-02T03:00:00Z')),1);
  assert.equal(elapsedChallengeDays('2027-02-01',new Date('2027-05-02T03:00:00Z')),90);
  assert.throws(()=>elapsedChallengeDays('2027-02-30',new Date()),/Invalid/);
  assert.equal(dash(plan()).weeks.at(-1).days.length,6);
});
test('all frequencies and safe future substitutions reach 10000 with full adherence',()=>{
  for(const n of [1,2,3,4,5]){
    const p=plan(n),base=dash(p);assert.equal(base.snapshot.total,10000);
    const training=p.filter(s=>s.category==='training'&&s.day>20).slice(0,4);
    const adapted=adaptPlan({plan:p,completedThrough:20,approvalRef:'coach-review-1',changes:training.map(s=>({...s,mode:'paused',goalRef:'safe-rest'}))});
    assert.equal(dash(adapted).snapshot.total,10000);assert.equal(dash(adapted,20).snapshot.total,dash(p,20).snapshot.total);
    assert.ok(dash(adapted).calendar[training[0].day-1].restDay);
    assert.throws(()=>adaptPlan({plan:p,completedThrough:20,approvalRef:'coach',changes:[{category:'training',day:1,mode:'rest',goalRef:'safe'}]}),/future/);
  }
});
test('future rescheduling preserves completed points and blocks collisions',()=>{
  const p=plan();const a=adaptPlan({plan:p,completedThrough:3,approvalRef:'a',changes:[{category:'training',day:8,newDay:11,mode:'adapted',goalRef:'goal'}]});
  assert.equal(dash(a,3).snapshot.total,dash(p,3).snapshot.total);
  assert.equal(dash(a).snapshot.total,10000);
  assert.throws(()=>adaptPlan({plan:p,completedThrough:3,approvalRef:'a',changes:[{category:'training',day:8,newDay:9,mode:'rest',goalRef:'goal'}]}),/Overlapping/);
});
test('daily/weekly view labels deload, rest, pending and discipline',()=>{
  const p=plan(),d=decisions(p,29);d.find(x=>x.category==='discipline'&&x.day===29).status='pending';
  const x=trackingDashboard({plan:p,decisions:d,throughDay:29,today:30});
  assert.equal(x.today.missions.find(m=>m.category==='training').label,'Completar tu sesión de descarga');
  assert.equal(x.discipline.streak,0);assert.equal(x.discipline.longest,28);assert.equal(x.nextEvaluation,30);
  assert.ok(badgesFor(x).includes('CONSISTENCY_7'));assert.ok(!badgesFor(x).includes('CONSISTENCY_30'));
});
const workout=(day,load,reps=10,mode='normal',status='verified',rir=2)=>({eventId:`session-${day}`,day,status,mode,sets:[{exerciseId:'press',variantId:'machine',unit:'kg',load,reps,rir,kind:'work'}]});
test('PR is comparable and informational; pending, deload and different RIR do not create records',()=>{
  const h=sportHistory([workout(1,30),workout(2,35),workout(3,35,11),workout(4,90,10,'deload'),workout(5,100,10,'normal','pending'),workout(6,70,10,'normal','verified',0)],6);
  assert.deepEqual(h.personalRecords.map(r=>r.type),['load','reps']);assert.equal(h.verifiedSessions,5);
  assert.ok(h.series.some(s=>s.type==='load'&&s.rir===2&&s.reps===10&&s.values.length===2));
  assert.throws(()=>sportHistory([workout(1,30),workout(1,35)],2),/Duplicate/);
  assert.throws(()=>sportHistory([workout(2,30)],1),/future/);
  assert.throws(()=>sportHistory([workout(1,NaN)],1),/Invalid set/);
});
test('private checkpoint trends compare equal metrics and exclude pending',()=>{
  const entries=[{day:1,metricId:'mobility',unit:'cm',value:12,status:'verified'},{day:30,metricId:'mobility',unit:'cm',value:13.5,status:'verified'},{day:60,metricId:'mobility',unit:'cm',value:40,status:'pending'}];
  assert.equal(checkpointTrends(entries,60)[0].change,1.5);
  assert.throws(()=>checkpointTrends([...entries,entries[0]],60),/Duplicate/);
});
test('activity summary respects individual targets and separates alternative units',()=>{
  const p=plan();const entries=[{day:1,unit:'steps',value:3000,target:3000,status:'verified'},{day:2,unit:'minutes',value:10,target:10,status:'verified'},{day:3,unit:'steps',value:50000,target:3000,status:'pending'}];
  const s=activityHistory({plan:p,entries,throughDay:3});assert.equal(s.verifiedStepTotal,3000);assert.equal(s.metDays,2);assert.equal(s.plannedDays,3);
  assert.throws(()=>activityHistory({plan:p,entries:[...entries,entries[0]],throughDay:3}),/Invalid activity day/);
});
const scope={editionId:'edition',cohortId:'cohort',uid:'private-user'};
const submission={...scope,eventId:'submit-1',category:'training',day:1,type:'submit',actorRole:'participant',actorRef:'user',reason:'submitted',evidenceRef:'private-evidence',status:'pending',credit:0,revision:1,expectedRevision:0};
const review={...submission,eventId:'review-1',type:'review',actorRole:'reviewer',actorRef:'coach',reason:'verified',status:'verified',credit:1,revision:2,expectedRevision:1};
test('review reducer confirms only independent review and supports revocation',()=>{
  const p=plan();const run=events=>resolveReviews({scope,plan:p,events,throughDay:1});
  assert.equal(run([submission]).snapshot.total,0);assert.ok(run([submission,review]).snapshot.total>0);
  assert.equal(run([submission,review,{...review,eventId:'revoke',revision:3,expectedRevision:2,status:'rejected',credit:0}]).snapshot.total,0);
  assert.throws(()=>run([{...submission,credit:1,status:'verified'}]),/cannot award/);
  assert.throws(()=>run([submission,{...review,actorRole:'participant'}]),/Review requires/);
  assert.throws(()=>run([submission,{...review,expectedRevision:0}]),/Revision conflict/);
  assert.throws(()=>run([submission,{...review,uid:'other'}]),/scope/);
  assert.throws(()=>run([submission,submission]),/duplicate/);
});
test('point history exactly reconciles confirmed total including category rounding',()=>{
  const p=plan(2),d=decisions(p);const h=pointHistory({plan:p,decisions:d,throughDay:90});
  assert.equal(h.total,10000);assert.equal(h.entries.reduce((n,r)=>n+r.points,0),h.total);
});
const entry=(uid,alias,n=3)=>({editionId:'e',cohortId:'c',uid,alias,active:true,approved:true,consent:true,plan:plan(n),decisions:decisions(plan(n)),throughDay:90,finalReview:true,unresolvedDisputes:0});
test('provisional ranking ties, privacy, scope, consent and official gate',()=>{
  const full=entry('x','A',2),equal=entry('y','B',5),excluded={...entry('z','C'),consent:false};
  const args={entries:[full,equal,excluded],editionId:'e',cohortId:'c'};
  const r=provisionalRanking(args);assert.equal(r.official,false);assert.deepEqual(r.rows.map(x=>x.rank),[1,1]);
  assert.ok(!JSON.stringify(r).includes('uid'));assert.ok(!JSON.stringify(r).includes('evidenceRef'));
  assert.equal(awardsCandidates(args).publication,'blocked');assert.equal(awardsCandidates(args).candidates.length,2);
  assert.equal(draftAwardsConfig({editionId:'e',version:1,catalog:[{kind:'plaque',label:'Draft'}]}).public,false);
  assert.equal(awardsCandidates({...args,entries:[{...full,unresolvedDisputes:1}]}).candidates.length,0);
});

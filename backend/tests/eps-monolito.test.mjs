import test from 'node:test';
import assert from 'node:assert/strict';
import {monolitoProjection,MONOLITO_IDS} from '../lib/eps-monolito.mjs';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
import {PROGRESS_RULE_REF,COMPANION_RULE_REF} from '../lib/eps-monolito-rules.mjs';
const scope={editionId:'ELESFIT_90',cohortId:'ene27',uid:'qa'};
const context={...scope,subjectUid:'qa',actorUid:'qa',permission:'eps:self'};
const plan=createTrackingPlan({trainingDays:[1,8]});
const empty={...scope,accountActive:true,enrollmentApproved:true,rankingConsent:true,snapshotRef:'private-snapshot',planRevision:'p1',startDate:'2027-02-01',throughDay:1,plan,events:[],goals:[],observations:[],evaluations:[],measurements:[],workouts:[],activity:[],evidence:[]};
const now=new Date('2027-02-02T03:00:00Z');
const grant={...scope,assetId:'day-01',kind:'milestone',current:true,approved:true,snapshotRef:'private-snapshot',approvalRef:'private-approval',ruleRef:'approved-rule',criteriaConfirmed:true};
function events(category,day){const base={...scope,category,day,evidenceRef:`ev-${category}-${day}`,eventId:`sub-${category}-${day}`,type:'submit',actorRole:'participant',actorRef:'qa',reason:'submitted',status:'pending',credit:0,revision:1,expectedRevision:0};return [base,{...base,eventId:`rev-${category}-${day}`,type:'review',actorRole:'reviewer',actorRef:'coach',reason:'reviewed',status:'verified',credit:1,revision:2,expectedRevision:1}];}
const evaluation=day=>({day,status:'verified',completed:true,reviewerRef:'coach',evidenceRef:`ev-evaluation-${day}`});
const one={...empty,events:events('evaluation',1),evaluations:[evaluation(1)]};
const row=(r,id)=>r.badges.find(b=>b.id===id);
test('catalog matches fifteen visual assets; calendar passage and points do not unlock awards',()=>{
  const p=monolitoProjection({context,record:empty,now,grants:[grant]});
  assert.deepEqual(MONOLITO_IDS,['week-01','phase-01','phase-02','day-01','day-30','day-60','day-90','finisher','champion','elite','top-05','transformation','discipline','resilience','companion']);
  assert.equal(p.badges.length,15);assert.ok(p.badges.every(b=>b.state==='locked'&&b.assetState==='locked'));assert.equal(p.bonusPoints,0);
});
test('validated checkpoint is pending until current approved grant; no private fields exposed',()=>{
  const a={context,record:one,now};assert.equal(row(monolitoProjection(a),'day-01').state,'pending');
  const p=monolitoProjection({...a,grants:[grant]});assert.deepEqual(row(p,'day-01'),{id:'day-01',state:'earned',assetState:'earned'});
  assert.doesNotMatch(JSON.stringify(p),/private-snapshot|private-approval|"qa"/);
  assert.equal(row(monolitoProjection({...a,grants:[{...grant,snapshotRef:'stale'}]}),'day-01').state,'pending');
  assert.throws(()=>monolitoProjection({...a,grants:[{...grant,uid:'other'}]}),/scope/);
  assert.throws(()=>monolitoProjection({...a,grants:[grant,grant]}),/duplicate/);
});
test('week or phase milestone needs explicit reviewed criteria as well as elapsed time',()=>{
  const date=new Date('2027-02-08T03:00:00Z');const record={...empty,throughDay:7};const g={...grant,assetId:'week-01',ruleRef:PROGRESS_RULE_REF};
  assert.equal(row(monolitoProjection({context,record,now:date}),'week-01').state,'locked');
  assert.equal(row(monolitoProjection({context,record,now:date,grants:[{...g,criteriaConfirmed:false}]}),'week-01').state,'locked');
  assert.equal(row(monolitoProjection({context,record,now:date,grants:[g]}),'week-01').state,'locked');
  const eligible={...record,events:[...events('training',1),...[1,2,3,4,5,6].flatMap(d=>events('discipline',d))]};
  assert.equal(row(monolitoProjection({context,record:eligible,now:date}),'week-01').state,'pending');
  assert.equal(row(monolitoProjection({context,record:eligible,now:date,grants:[g]}),'week-01').state,'earned');
});
test('finisher candidate never equals issued award; competitive consent and release separately required',()=>{
  const record={...empty,throughDay:90,events:[...events('training',1),...events('training',8),...[1,30,60,90].flatMap(d=>events('evaluation',d))],evaluations:[1,30,60,90].map(evaluation),rankingConsent:false};
  const closure=new Date('2027-05-16T03:00:00Z');const g={...grant,kind:'recognition',releaseCurrent:true,releaseRef:'private-release',releaseStatus:'published'};
  const grants=[{...g,assetId:'finisher'},{...g,assetId:'champion'},{...g,assetId:'companion'}];
  const p=monolitoProjection({context,record,now:closure,grants});assert.equal(row(p,'finisher').state,'earned');assert.equal(row(p,'champion').state,'locked');assert.equal(row(p,'companion').state,'locked');
  const pending=monolitoProjection({context,record,now:closure});assert.equal(row(pending,'finisher').state,'pending');
  const consent=monolitoProjection({context,record:{...record,rankingConsent:true},now:closure,grants:[{...g,assetId:'champion',releaseStatus:'draft'},{...g,assetId:'companion',communityConsent:true,ruleRef:COMPANION_RULE_REF}]});assert.equal(row(consent,'champion').state,'locked');assert.equal(row(consent,'companion').state,'earned');
  assert.equal(p.official,false);
});

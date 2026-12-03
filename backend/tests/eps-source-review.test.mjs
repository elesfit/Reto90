import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceReviewQueue,reconcileSourceLinks} from '../lib/eps-source-review.mjs';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
import {normalizeWeeklySource} from '../lib/eps-work2-source.mjs';
const scope={editionId:'ELESFIT_90',cohortId:'ene27',uid:'qa'};
const revision='2027-02-05T15:00:00Z';
const wire=()=>({ok:true,enabled:true,revision,data:{day:1,sessions:[1,0,1,0],sessionModalities:['gym',null,'casa',null],habits:{daily:[1,0,0,0,0,0,0],steps:[0,1000,0,0,0,0,0],stepSources:['manual','android-sensor',null,null,null,null,null],habitRecorded:[true,false,false,false,false,false,false],checkIn:0},loads:{'f1a|0|1|0':{sets:[{kg:'20',reps:'8',done:1}]},'f1a|0|1':{load:'100'}}}});
const args={scope,plan:createTrackingPlan({trainingDays:[1,8]}),planRevision:'p1',throughDay:4,observedThrough:5,weeks:[{week:1,response:wire()}],assessments:[{milestone:1,response:{ok:true,revision,data:{modality:'gym',metrics:{peso:'75'}}}}],goal:{ok:true,goal:'muscle',revision}};
test('source declares historical modality per slot without inferring comparability',()=>{
  const w=normalizeWeeklySource({week:1,response:wire(),observedThrough:5});
  assert.deepEqual(w.training.map(s=>s.modality),['gym',null,'casa']);assert.ok(w.training.every(s=>!s.comparable));
  const invalid=wire();invalid.data.sessionModalities[3]='gym';assert.throws(()=>normalizeWeeklySource({week:1,response:invalid,observedThrough:5}),/modality/);
});
test('queue matches actual planned slots and completed-day cutoff; no automatic credit',()=>{
  const q=sourceReviewQueue(args);
  assert.deepEqual(q.candidates.map(c=>`${c.category}:${c.day}`),['activity:1','evaluation:1','training:1','activity:2']);
  assert.ok(q.candidates.every(c=>c.credit===0&&!c.verified));assert.deepEqual(q.verifiedDecisions,[]);assert.equal(q.rankingEligible,false);
  assert.doesNotMatch(JSON.stringify(q),/"75"|"20"|"1000"/);
  assert.throws(()=>sourceReviewQueue({...args,observedThrough:6}),/cutoff/);
  assert.throws(()=>sourceReviewQueue({...args,weeks:[]}),/Incomplete source/);
  assert.throws(()=>sourceReviewQueue({...args,assessments:[]}),/Incomplete source/);
  const extra=sourceReviewQueue({...args,throughDay:5});assert.ok(!extra.candidates.some(c=>c.category==='training'&&c.day===5));
});
test('changed or missing revisions require human review without silently revoking or granting credit',()=>{
  const q=sourceReviewQueue(args);const c=q.candidates.find(c=>c.category==='training');const link={...scope,...c};
  assert.deepEqual(reconcileSourceLinks({queue:q,links:[link]}),[{category:'training',day:1,state:'unchanged',requiresReview:false,automaticCreditChange:false}]);
  const revised=wire();revised.revision='2027-02-06T15:00:00Z';const newer=sourceReviewQueue({...args,weeks:[{week:1,response:revised}]});
  assert.equal(reconcileSourceLinks({queue:newer,links:[link]})[0].state,'revision-changed');
  assert.equal(reconcileSourceLinks({queue:{...q,candidates:[]},links:[link]})[0].state,'source-unavailable');
  assert.throws(()=>reconcileSourceLinks({queue:q,links:[{...link,uid:'different'}]}),/Invalid source link/);
});

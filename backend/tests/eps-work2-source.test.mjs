import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWeeklySource,normalizeAssessmentSource,normalizeCurrentGoal,preliminarySourceProjection} from '../lib/eps-work2-source.mjs';
const revision='2027-02-05T15:00:00.000000Z';
const data=()=>({day:1,sessions:[1,0,1,0],habits:{daily:[1,0,0,0,0,0,0],steps:[0,1000,0,0,0,0,0],stepSources:['manual','android-sensor',null,null,null,null,null],habitRecorded:[true,true,false,false,false,false,false],checkIn:0},loads:{'f1a|0|1|0':{sets:[{kg:'20',reps:'8',done:1},null,{kg:'21',reps:'7',done:0}]},'f1a|0|1|2':{sets:[{kg:'22',reps:'9',done:1}]},'f1a|0|1':{load:'100'}}});
const response=()=>({ok:true,enabled:true,data:data(),revision});
test('exact Work 2 wire fixture preserves repeated sessions, set positions and legacy separation',()=>{
  const x=normalizeWeeklySource({week:1,response:response(),observedThrough:5});assert.equal(x.training[0].sets[1].position,2);assert.equal(x.training[2].sets[0].kg,'22');assert.equal(x.legacyLoads.length,1);assert.ok(x.training.every(s=>!s.comparable&&s.verification==='unverified'));
});
test('explicit manual zero and false habit differ from missing; source totals never added',()=>{
  const x=normalizeWeeklySource({week:1,response:response(),observedThrough:5});assert.equal(x.activity[0].steps,0);assert.equal(x.activity[1].steps,1000);assert.equal(x.activity[1].habit,false);assert.equal(x.activity[2].steps,null);assert.equal(x.activity[2].habit,null);
});
test('future activity and unavailable sessions rejected, day 91 never returned',()=>{
  assert.throws(()=>normalizeWeeklySource({week:1,response:response(),observedThrough:4}),/Future/);
  const d={day:85,sessions:[0,0,0,0],habits:{daily:Array(7).fill(0),steps:Array(7).fill(0),checkIn:0},loads:{}};
  assert.equal(normalizeWeeklySource({week:13,response:{ok:true,enabled:true,data:d,revision},observedThrough:90}).activity.length,6);
  d.habits.steps[6]=1;assert.throws(()=>normalizeWeeklySource({week:13,response:{ok:true,enabled:true,data:d,revision},observedThrough:90}),/out-of-edition/);
});
test('assessment milestone is not measured date; partial or zero metrics not automatically completed',()=>{
  const r={ok:true,data:{modality:'casa',metrics:{flex:'0',peso:'75'}},revision};const x=normalizeAssessmentSource({milestone:30,response:r,observedThrough:29});assert.equal(x.measuredDay,null);assert.equal(x.complete,null);assert.equal(x.values[0].value,0);assert.throws(()=>normalizeAssessmentSource({milestone:30,response:r,observedThrough:28}));
});
test('goal unset differs from missing, no automatic rubric or EPS',()=>{
  assert.equal(normalizeCurrentGoal({ok:true,goal:null,revision:null}).state,'missing');assert.equal(normalizeCurrentGoal({ok:true,goal:'',revision}).state,'unset');
  const x=preliminarySourceProjection({weeks:[{week:1,response:response()}],assessments:[],goal:{ok:true,goal:'fat-loss',revision},observedThrough:5});assert.equal(x.goal.approvedRubric,false);assert.deepEqual(x.verifiedDecisions,[]);assert.deepEqual(x.personalRecords,[]);assert.equal(x.rankingEligible,false);
  assert.throws(()=>preliminarySourceProjection({weeks:[{week:1,response:response()},{week:1,response:response()}],assessments:[],goal:{ok:true,goal:'fitness',revision},observedThrough:5}),/Duplicate/);
});

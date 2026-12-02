import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPlan,scoreEPS,compareCandidates,missionsToday,MAX} from '../lib/eps-policy.mjs';
const days=Array.from({length:90},(_,i)=>i+1);
const plan=(freq=3)=>buildPlan({trainingDays:days.filter(d=>(d-1)%7<freq),activityDays:days,recoveryDays:days});
const verified=(p)=>p.map(s=>({...s,status:'verified',credit:1,revision:1,evidenceRef:`review-${s.category}-${s.day}`}));
const score=(p,decisions=verified(p),throughDay=90)=>scoreEPS({plan:p,decisions,throughDay});
test('equal adherence earns equal maximum regardless of weekly frequency or modality',()=>{
  for(const freq of [2,3,4,5]){const s=score(plan(freq));assert.equal(s.total,10000);assert.equal(s.criteriaMet,true);assert.equal(s.official,false);}
});
test('caps, no extra sessions and no future credit',()=>{
  const p=plan(),d=verified(p);assert.equal(Object.values(MAX).reduce((a,b)=>a+b),10000);
  assert.throws(()=>score(p,[...d,d[0]]),/Duplicate/);
  assert.throws(()=>score(p,[{...d[0],credit:2}]),/credit/);
  assert.throws(()=>score(p,d,1),/future/);
  assert.equal(score(p,[],0).total,0);
});
test('pending or rejected, missing evidence and missing controls',()=>{
  const p=plan(),d=verified(p);
  assert.equal(score(p,d.map(x=>({...x,status:'pending'}))).total,0);
  assert.equal(score(p,d.map(x=>({...x,status:'rejected'}))).total,0);
  assert.throws(()=>score(p,[{...d[0],evidenceRef:''}]),/audit/);
  assert.equal(score(p,d.filter(x=>x.category!=='evaluation')).criteriaMet,false);
});
test('maintenance and progression rubric equivalent; no credit beyond goal',()=>{
  const p=plan(),d=verified(p);const s=score(p,d.map(x=>x.category==='sport'?{...x,credit:0.5}:x));
  assert.equal(s.breakdown.sport.points,750);assert.equal(s.total,9250);
  assert.equal(compareCandidates(score(p),score(plan(2))),0);
});
test('partial challenges accumulate against full edition, not against elapsed days',()=>{
  const p=plan(),s=score(p,verified(p).filter(x=>x.day<=30),30);
  assert.ok(s.total>0&&s.total<10000);assert.equal(s.criteriaMet,false);
  assert.equal(missionsToday(p,2).every(x=>x.day===2&&x.status==='todo'),true);
});
test('adapted plan and no future manipulation',()=>{
  const p=buildPlan({trainingDays:[1,8,15,22,29,36,43,50,57,64,71,78,85],activityDays:days.filter(d=>d%2),recoveryDays:days});
  assert.equal(score(p).total,10000);
  assert.throws(()=>buildPlan({trainingDays:[1,1],activityDays:days,recoveryDays:days}),/Invalid/);
});

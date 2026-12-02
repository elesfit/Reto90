import test from "node:test";
import assert from "node:assert/strict";
import { projectTrainingWeek, weeklyProgressId, planWeeklyReconciliation, normalizeTrainingWeek, restoreTrainingWeek, scheduledRoutine, parseTrainingKey } from "../data/weekly-progress-sync.js";
import { recordDailySteps,challengeDayIndex } from "../data/weekly-progress-sync.js";
import { captureSessionModality } from "../data/weekly-progress-sync.js";

const week = () => ({ w:{1:{s:[1,0,0,0],h:[0,1,0,0,0,0,0],p:[0,8000,0,0,0,0,0],ci:0,nt:"private",pw:"80"}},L:{"f1a|0|1":"20 kg × 8"},sets:{"f1a|0|1":[null,{kg:"20",reps:"8",done:1}]},name:"private",f:{1:{fr:1}},c:{1:{peso:"80"}} });

test("week projection preserves training data without photographs, measurements, identity or private notes", () => {
  const input=week(), before=JSON.stringify(input), result=projectTrainingWeek(input,1);
  assert.equal(weeklyProgressId(1), "week-01");
  assert.equal(weeklyProgressId(13), "week-13");
  assert.equal(result.day,1);
  assert.deepEqual(result.sessions,[1,0,0,0]);
  assert.equal(result.habits.steps[1],8000);
  assert.deepEqual(result.loads["f1a|0|1"].sets,[null,{kg:"20",reps:"8",done:1}]);
  assert.equal(JSON.stringify(input),before);
  assert.ok(!JSON.stringify(result).includes("private"));
  assert.deepEqual(Object.keys(result).sort(),["day","habits","loads","sessions"]);
  assert.equal(projectTrainingWeek(input,2),null);
});

test("week 13 excludes day 91 and invalid data is reported rather than truncated", () => {
  const input=week();
  input.w[13]={s:[0,0,0,0],h:[0,0,0,0,0,0,1],p:[0,0,0,0,0,0,100],ci:0};
  assert.throws(()=>projectTrainingWeek(input,13),/revisión/);
  input.w[13].h[6]=0;input.w[13].p[6]=0;
  assert.equal(projectTrainingWeek(input,13).day,85);
  input.L["bad|9|1"]="junk";
  assert.throws(()=>projectTrainingWeek(input,1),/revisión/);
  assert.throws(()=>weeklyProgressId(14),/revisión/);
});

test("a first sync proposes upload or restore only when the other side is absent", () => {
  const first=projectTrainingWeek(week(),1);
  const modified=structuredClone(first);modified.sessions[1]=1;
  assert.equal(planWeeklyReconciliation({local:first,remote:first}).action,"none");
  assert.equal(planWeeklyReconciliation({local:first}).requireRemoteAbsent,true);
  assert.equal(planWeeklyReconciliation({remote:first}).action,"propose-restore");
  assert.equal(planWeeklyReconciliation({local:first,remote:modified}).action,"conflict");
});

test("three-way comparison requires an unchanged remote version, and never deletes", () => {
  const base=projectTrainingWeek(week(),1);
  const local=structuredClone(base), remote=structuredClone(base);
  local.sessions[1]=1;remote.habits.steps[2]=2000;
  assert.equal(planWeeklyReconciliation({base,local,remote}).action,"conflict");
  assert.equal(planWeeklyReconciliation({base,local:null,remote}).action,"conflict");
  assert.equal(planWeeklyReconciliation({base,local,remote:null}).action,"conflict");
  assert.equal(planWeeklyReconciliation({base,local:base,remote}).action,"propose-restore");
  const upload=planWeeklyReconciliation({base,local,remote:{...base,updatedAt:{seconds:1}}});
  assert.equal(upload.action,"propose-upload");
  assert.equal(upload.requireRemoteMatch.day,1);
  assert.equal(planWeeklyReconciliation({base,local,remote:{...local,updatedAt:{seconds:2}}}).action,"none");
  assert.equal(planWeeklyReconciliation({local,remote:{...local,day:8}}).action,"conflict");
  assert.throws(()=>planWeeklyReconciliation({local,remote:{...local,notes:"private"}}),/revisión/);
});

test("wire contract rejects extra fields and cross-week data; restore preserves private fields and other weeks",()=>{
  const source=week(),wire=projectTrainingWeek(source,1);
  assert.throws(()=>normalizeTrainingWeek({...wire,notes:"private"},1));
  assert.throws(()=>normalizeTrainingWeek({...wire,loads:{"f1a|0|2":{load:"1"}}},1));
  assert.throws(()=>normalizeTrainingWeek({...wire,habits:{...wire.habits,extra:true}},1));
  const changed=structuredClone(wire);changed.habits.steps[1]=9000;changed.loads={};source.w[2]={nt:"other"};source.L["f1a|0|2"]="15";
  const restored=restoreTrainingWeek(source,1,changed);assert.equal(restored.w[1].p[1],9000);assert.equal(restored.w[1].nt,"private");assert.equal(restored.w[1].pw,"80");assert.deepEqual(restored.f,source.f);assert.deepEqual(restored.c,source.c);assert.deepEqual(restored.w[2],source.w[2]);assert.equal(restored.L["f1a|0|2"],"15");assert.equal(restored.L["f1a|0|1"],undefined);assert.equal(source.w[1].p[1],8000);
});
test("two scheduled sessions of the same routine retain independent loads and sets",()=>{
  const input=week();
  input.L["f1a|0|1|0"]="20 kg × 8";input.L["f1a|0|1|2"]="22 kg × 9";
  input.sets["f1a|0|1|0"]=[{kg:"20",reps:"8",done:1}];input.sets["f1a|0|1|2"]=[{kg:"22",reps:"9",done:1}];
  const wire=normalizeTrainingWeek(projectTrainingWeek(input,1),1);
  assert.equal(wire.loads["f1a|0|1|0"].load,"20 kg × 8");assert.equal(wire.loads["f1a|0|1|2"].sets[0].kg,"22");
  assert.equal(parseTrainingKey("f1a|0|1").slot,null);
  assert.deepEqual(restoreTrainingWeek({},1,wire).sets,input.sets);
  assert.equal(scheduledRoutine(9,3),"fc");assert.equal(scheduledRoutine(13,2),null);
  assert.equal(scheduledRoutine(2,0),"f1b");
});
test("daily totals retain their source and never sum independent counters",()=>{
  const state=week(),w=state.w[1];assert.equal(recordDailySteps(w,0,0,"manual"),true);assert.equal(recordDailySteps(w,1,9000,"android-sensor"),false);assert.equal(w.p[1],8000);
  assert.equal(recordDailySteps(w,2,100,"android-sensor"),true);assert.equal(recordDailySteps(w,2,180,"android-sensor"),true);assert.equal(recordDailySteps(w,2,170,"android-sensor"),false);assert.equal(recordDailySteps(w,2,200,"manual"),true);
  w.habitRecorded=[false,true,true,false,false,false,false];const wire=normalizeTrainingWeek(projectTrainingWeek(state,1),1);assert.deepEqual(wire.habits.stepSources.slice(0,3),["manual","legacy","manual"]);assert.equal(wire.habits.steps[0],0);assert.equal(wire.habits.steps[2],200);assert.equal(wire.habits.habitRecorded[2],true);
  const restored=restoreTrainingWeek({},1,wire);assert.deepEqual(restored.w[1].stepSources,w.stepSources);assert.deepEqual(restored.w[1].habitRecorded,w.habitRecorded);
});
test("step day derives from the cohort clock and has no 91st day",()=>{
  const start=Date.parse("2027-02-01T03:00:00Z"),day=86400000;
  assert.equal(challengeDayIndex(start,start,1),0);assert.equal(challengeDayIndex(start+day*7,start,2),0);assert.equal(challengeDayIndex(start+day*89,start,13),5);assert.equal(challengeDayIndex(start+day*90,start,13),-1);
});
test("session modality is captured once and does not reinterpret legacy sessions",()=>{
  const state={w:{1:{s:[0,0,0,0]}},L:{},sets:{}};
  assert.equal(captureSessionModality(state,1,0,"gym"),"gym");state.sets["f1a|0|1|0"]=[{kg:"20",reps:"8",done:1}];
  assert.equal(captureSessionModality(state,1,0,"casa"),"gym");assert.equal(captureSessionModality(state,1,2,"casa"),"casa");state.sets["f1a|0|1|2"]=[{kg:"5",reps:"12",done:1}];
  const wire=normalizeTrainingWeek(projectTrainingWeek(state,1),1);assert.deepEqual(wire.sessionModalities,["gym",null,"casa",null]);assert.deepEqual(restoreTrainingWeek({},1,wire).w[1].sessionModalities,wire.sessionModalities);
  const historical={w:{1:{s:[1,0,0,0]}},L:{"f1a|0|1":"20"},sets:{}};assert.equal(captureSessionModality(historical,1,0,"casa"),null);assert.equal(historical.w[1].sessionModalities,undefined);
});

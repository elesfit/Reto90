import test from "node:test";
import assert from "node:assert/strict";
import { projectTrainingWeek, weeklyProgressId, planWeeklyReconciliation } from "../data/weekly-progress-sync.js";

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

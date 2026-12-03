import test from "node:test";
import assert from "node:assert/strict";
import { readCurrentGoal,saveCurrentGoal,currentGoalPath } from "../lib/current-goal-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";

const env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",BASELINE_SYNC_ENABLED:"true"};
function fixture(){let count=0;const writes=[],records=new Map();const deps={authorize:async()=>({ok:true,uid:"qa-user",groupId:"ene27",now:Date.parse("2027-02-01T03:00:00Z")}),firestoreFields,getPrivateDocument:async(_env,path)=>records.get(path)||null,commitPrivateWrites:async(_env,items)=>{const item=items[0];assert.equal(item.path,currentGoalPath("qa-user"));writes.push(item);for(const w of items)records.set(w.path,{fields:{...records.get(w.path)?.fields,...w.fields},updateTime:`2027-02-01T03:00:0${++count}Z`});return {committed:true};}};return {deps,writes};}
test("current goal has its own private document and revision; updates and clearing preserve baseline isolation",async()=>{
  const {deps,writes}=fixture();assert.deepEqual(await readCurrentGoal(env,"token",{dependencies:deps}),{ok:true,goal:null,revision:null});
  const created=await saveCurrentGoal(env,"token",{goal:"muscle",shareConsent:true,revision:null},{dependencies:deps});assert.equal(created.goal,"muscle");assert.equal(writes[0].mode,"create");
  const updated=await saveCurrentGoal(env,"token",{goal:"fitness",shareConsent:true,revision:created.revision},{dependencies:deps});assert.equal(updated.goal,"fitness");assert.equal(writes[1].updateTime,created.revision);
  assert.deepEqual(await readCurrentGoal(env,"token",{dependencies:deps}),updated);
  assert.equal((await saveCurrentGoal(env,"token",{goal:"",shareConsent:true,revision:updated.revision},{dependencies:deps})).goal,"");
});
test("current goal requires staging, consent and a valid version; identical saves are idempotent",async()=>{
  const {deps,writes}=fixture(),input={goal:"recomposition",shareConsent:true,revision:null};
  assert.equal((await saveCurrentGoal({...env,FIREBASE_PROJECT_ID:"elesfit-90"},"token",input,{dependencies:deps})).status,503);
  assert.equal((await saveCurrentGoal(env,"token",{...input,shareConsent:false},{dependencies:deps})).status,400);
  const first=await saveCurrentGoal(env,"token",input,{dependencies:deps});assert.equal((await saveCurrentGoal(env,"token",input,{dependencies:deps})).status,409);
  assert.deepEqual(await saveCurrentGoal(env,"token",{...input,revision:first.revision},{dependencies:deps}),first);assert.equal(writes.length,1);
});
test("authorization is checked again before the current goal is persisted",async()=>{
  const {deps,writes}=fixture();let calls=0;const changed={...deps,authorize:async()=>++calls===1?deps.authorize():{ok:false,status:403}};
  assert.equal((await saveCurrentGoal(env,"token",{goal:"fitness",revision:null,shareConsent:true},{dependencies:changed})).status,403);assert.equal(writes.length,0);
});

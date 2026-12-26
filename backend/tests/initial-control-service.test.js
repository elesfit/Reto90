import test from "node:test";
import assert from "node:assert/strict";
import { getInitialControl, saveInitialControl, initialControlPath, normalizeInitialControl } from "../lib/initial-control-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";
const env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",BASELINE_SYNC_ENABLED:"true"};
const input={name:"Persona de prueba",lugar:"gym",peso:"75",cin:"80.1",cad:"",revision:null,shareConsent:true};
function fixture(){let current=null,version=0;const writes=[];const deps={authorize:async()=>({ok:true,uid:"uid-1",groupId:"ene27"}),firestoreFields,now:()=>new Date("2026-12-01T03:00:00Z"),getPrivateDocument:async()=>current,commitPrivateWrites:async(_env,batch)=>{writes.push(...batch);current={fields:batch[0].fields,updateTime:`2026-12-01T03:00:0${++version}.000000Z`};return {committed:true}}};return {deps,writes};}
test("private baseline is fixed to verified UID, allowlisted fields and explicit sharing consent",async()=>{
  const {deps,writes}=fixture();const result=await saveInitialControl(env,"test",input,{dependencies:deps});
  assert.equal(result.ok,true);assert.deepEqual(result.baseline,{name:"Persona de prueba",lugar:"gym",peso:"75",cin:"80.1",cad:""});
  assert.equal(writes[0].path,initialControlPath("uid-1"));assert.equal(writes[0].mode,"create");
  assert.equal(writes[0].fields.shareConsent.booleanValue,true);assert.equal(writes[0].fields.groupId.stringValue,"ene27");
  assert.match(writes[0].fields.photoNamespace.stringValue,/^[0-9a-f-]{36}$/);assert.equal(result.baseline.photoNamespace,undefined);
  assert.equal((await getInitialControl(env,"test",{dependencies:deps})).revision,result.revision);
});
test("feature is disabled outside explicit staging and authorization is checked before storage",async()=>{
  const {deps,writes}=fixture();assert.equal((await getInitialControl({BASELINE_SYNC_ENABLED:"true"},"test",{dependencies:deps})).enabled,false);
  assert.equal((await saveInitialControl({},"test",input,{dependencies:deps})).status,503);
  assert.equal((await saveInitialControl(env,"test",input,{dependencies:{...deps,authorize:async()=>({ok:false,status:403})}})).status,403);
  assert.equal(writes.length,0);
});
test("rejects unrelated data, missing consent, invalid values and stale versions",async()=>{
  for(const extra of [{shareConsent:false},{workouts:38},{uid:"other"},{peso:-1},{peso:true},{lugar:"unknown"}])assert.throws(()=>normalizeInitialControl({...input,...extra}));
  const {deps,writes}=fixture();const saved=await saveInitialControl(env,"test",input,{dependencies:deps});
  assert.equal((await saveInitialControl(env,"test",{...input,peso:"77"},{dependencies:deps})).status,409);
  assert.equal(writes.length,1);
  assert.equal((await saveInitialControl(env,"test",{...input,peso:"77",revision:saved.revision},{dependencies:deps})).ok,true);
  assert.equal(writes[1].mode,"update");
  assert.equal(writes[1].fields.photoNamespace.stringValue,writes[0].fields.photoNamespace.stringValue);
});
test("optional private goal survives old clients and supports explicit clearing",async()=>{
  const {deps,writes}=fixture();
  for(const goal of [null,123,"other",{}])assert.throws(()=>normalizeInitialControl({...input,goal}));
  const saved=await saveInitialControl(env,"test",{...input,goal:"recomposition"},{dependencies:deps});
  assert.equal(saved.baseline.goal,"recomposition");
  const legacy=await saveInitialControl(env,"test",{...input,revision:saved.revision},{dependencies:deps});
  assert.equal(legacy.baseline.goal,"recomposition");
  const cleared=await saveInitialControl(env,"test",{...input,goal:"",revision:legacy.revision},{dependencies:deps});
  assert.equal(cleared.baseline.goal,"");assert.equal(writes.length,3);
});

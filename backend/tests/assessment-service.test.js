import test from "node:test";
import assert from "node:assert/strict";
import { readAssessment,saveAssessment,assessmentPath,normalizeAssessment } from "../lib/assessment-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";
const env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",BASELINE_SYNC_ENABLED:"true"};
const input=(data,revision=null)=>({data,revision,shareConsent:true});
function fixture(){const records=new Map(),writes=[];let count=0,grant={ok:true,uid:"qa-user",groupId:"ene27",now:Date.parse("2027-03-03T15:00:00Z"),startAt:"2027-02-01T03:00:00Z",endAt:"2027-05-02T03:00:00Z"};const deps={authorize:async()=>grant,getPrivateDocument:async(_env,path)=>records.get(path)||null,firestoreFields,commitPrivateWrites:async(_env,items)=>{const item=items[0];writes.push(item);records.set(item.path,{fields:item.fields,updateTime:`2027-03-03T15:00:0${++count}Z`});return {committed:true};}};return {deps,writes,setGrant:g=>{grant=g;},getGrant:()=>grant};}
test("controls store separate scheduled assessments and recover independently",async()=>{
  const {deps,writes}=fixture();const first=await saveAssessment(env,"token",1,input({modality:"gym",metrics:{peso:"75",flex:"0",gkg:"20"}}),{dependencies:deps});
  const second=await saveAssessment(env,"token",30,input({modality:"gym",metrics:{peso:"74.5",flex:"8"}}),{dependencies:deps});
  assert.equal(first.ok,true);assert.equal(second.ok,true);assert.equal(writes[0].path,assessmentPath("qa-user",1));assert.equal(writes[1].path,assessmentPath("qa-user",30));
  assert.deepEqual(await readAssessment(env,"token",1,{dependencies:deps}),first);assert.deepEqual(await readAssessment(env,"token",30,{dependencies:deps}),second);assert.equal((await readAssessment(env,"token",60,{dependencies:deps})).status,403);
});
test("metric contract keeps measured zero separate from absence and normalizes decimals",()=>{
  assert.deepEqual(normalizeAssessment({modality:"casa",metrics:{peso:"75.50",flex:"0",cin:""}}),{modality:"casa",metrics:{flex:"0",peso:"75.5"}});
  for(const metrics of [{peso:"0"},{flex:"1.5"},{gob:"2"},{peso:"-1"},{}])assert.throws(()=>normalizeAssessment({modality:"casa",metrics}));
});
test("assessment revisions preserve the previous record until authorized correction",async()=>{
  const {deps,writes}=fixture(),data={modality:"casa",metrics:{peso:"75"}};const created=await saveAssessment(env,"token",1,input(data),{dependencies:deps});
  const corrected={modality:"casa",metrics:{peso:"76"}};assert.equal((await saveAssessment(env,"token",1,input(corrected),{dependencies:deps})).status,409);
  assert.equal((await saveAssessment(env,"token",1,input(corrected,created.revision),{dependencies:deps})).data.metrics.peso,"76");assert.equal(writes.length,2);
});
test("assessment writes remain staging-only, with explicit consent and renewed authorization",async()=>{
  const {deps,writes,getGrant}=fixture(),body=input({modality:"gym",metrics:{peso:"75"}});assert.equal((await saveAssessment({...env,FIREBASE_PROJECT_ID:"elesfit-90"},"token",1,body,{dependencies:deps})).status,503);
  assert.equal((await saveAssessment(env,"token",1,{...body,shareConsent:false},{dependencies:deps})).status,400);
  let calls=0;assert.equal((await saveAssessment(env,"token",1,body,{dependencies:{...deps,authorize:async()=>++calls===1?getGrant():{ok:false,status:403}}})).status,403);assert.equal(writes.length,0);
});

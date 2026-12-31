import test from "node:test";
import assert from "node:assert/strict";
import { readWeeklyProgress,writeWeeklyProgress,weeklyProgressPath } from "../lib/weekly-progress-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import { projectTrainingWeek } from "../../mapa/data/weekly-progress-sync.js";
const env={ELESFIT_ENVIRONMENT:"production",FIREBASE_PROJECT_ID:"elesfit-90",WEEKLY_SYNC_ENABLED:"true"};
const data=()=>projectTrainingWeek({w:{1:{s:[1,0,0,0],h:[1,0,0,0,0,0,0],p:[8000,0,0,0,0,0,0],ci:0}},L:{},sets:{}},1);
function fixture(){let current=null,revision=0;const writes=[];let grant={ok:true,uid:"test-uid",groupId:"ene27",now:Date.parse("2027-02-01T15:00:00Z"),startAt:"2027-02-01T03:00:00Z",endAt:"2027-05-02T03:00:00Z"};const deps={authorize:async()=>grant,getPrivateDocument:async(_env,path)=>{assert.equal(path,weeklyProgressPath("test-uid",1));return current;},firestoreFields,commitPrivateWrites:async(_env,items)=>{writes.push(...items);const item=items[0];if(item.mode==="create"&&current||item.mode==="update"&&item.updateTime!==current?.updateTime)return {committed:false};current={fields:item.fields,updateTime:`2027-02-01T15:00:0${++revision}.000000Z`};return {committed:true}}};return {deps,writes,setGrant:value=>{grant=value;},getGrant:()=>grant};}
test("weekly backup is opt-in, scoped to authenticated UID and existing progress path",async()=>{const {deps,writes}=fixture();const off=await readWeeklyProgress({},"token",1,{dependencies:deps});assert.equal(off.enabled,false);assert.equal((await writeWeeklyProgress({},"token",1,{data:data(),revision:null},{dependencies:deps})).status,503);const saved=await writeWeeklyProgress(env,"token",1,{data:data(),revision:null},{dependencies:deps});assert.equal(saved.ok,true);assert.equal(writes[0].path,weeklyProgressPath("test-uid",1));assert.equal(writes[0].mode,"create");assert.deepEqual((await readWeeklyProgress(env,"token",1,{dependencies:deps})).data,saved.data);assert.equal(writes.length,1);});
test("reject future training, invalid payload, wrong week and unapproved access before write",async()=>{const {deps,writes,setGrant}=fixture();const future=data();future.sessions[1]=1;assert.equal((await writeWeeklyProgress(env,"token",1,{data:future,revision:null},{dependencies:deps})).status,400);const step=data();step.habits.steps[1]=2;assert.equal((await writeWeeklyProgress(env,"token",1,{data:step,revision:null},{dependencies:deps})).status,400);assert.equal((await writeWeeklyProgress(env,"token",2,{data:data(),revision:null},{dependencies:deps})).status,403);assert.equal((await writeWeeklyProgress(env,"token",1,{data:{...data(),notes:"private"},revision:null},{dependencies:deps})).status,400);setGrant({ok:false,status:403});assert.equal((await readWeeklyProgress(env,"token",1,{dependencies:deps})).status,403);assert.equal(writes.length,0);});
test("optimistic version conflicts preserve both copies without overwrite",async()=>{const {deps,writes}=fixture();const saved=await writeWeeklyProgress(env,"token",1,{data:data(),revision:null},{dependencies:deps});const modified=data();modified.habits.steps[0]=9000;assert.equal((await writeWeeklyProgress(env,"token",1,{data:modified,revision:null},{dependencies:deps})).status,409);assert.equal(writes.length,1);assert.equal((await writeWeeklyProgress(env,"token",1,{data:modified,revision:saved.revision},{dependencies:deps})).ok,true);assert.equal(writes[1].mode,"update");assert.equal(writes[1].updateTime,saved.revision);});
test("authorization is rechecked before writes and lost permission does not mutate Firestore",async()=>{const {deps,writes,getGrant}=fixture();let calls=0;const denied={...deps,authorize:async()=>++calls===1?getGrant():{ok:false,status:403}};assert.equal((await writeWeeklyProgress(env,"token",1,{data:data(),revision:null},{dependencies:denied})).status,403);assert.equal(writes.length,0);});
test("a narrowed ending date limits historical reads and a second cohort never sees old cohort data",async()=>{const {deps,setGrant,getGrant}=fixture();await writeWeeklyProgress(env,"token",1,{data:data(),revision:null},{dependencies:deps});setGrant({...getGrant(),now:Date.parse("2027-05-10T15:00:00Z"),groupId:"abr27",startAt:"2027-05-10T03:00:00Z",endAt:"2027-08-08T03:00:00Z"});await assert.rejects(readWeeklyProgress(env,"token",1,{dependencies:deps}),/review/);});
test("repeated routine sessions are stored in separate slots and recoverable in the same weekly revision",async()=>{
  const {deps,setGrant,getGrant}=fixture();setGrant({...getGrant(),now:Date.parse("2027-02-05T15:00:00Z")});
  const record=data();record.loads={"f1a|0|1|0":{sets:[{kg:"20",reps:"8",done:1}]},"f1a|0|1|2":{sets:[{kg:"22",reps:"9",done:1}]}};
  const saved=await writeWeeklyProgress(env,"token",1,{data:record,revision:null},{dependencies:deps});assert.equal(saved.ok,true);
  const recovered=await readWeeklyProgress(env,"token",1,{dependencies:deps});assert.deepEqual(recovered.data.loads,record.loads);assert.equal(recovered.revision,saved.revision);
});
test("weekly backup retains manual zero and a recorded habit independently of older missing values",async()=>{
  const {deps}=fixture(),record=data();record.habits.steps[0]=0;record.habits.stepSources=["manual",null,null,null,null,null,null];record.habits.habitRecorded=[true,false,false,false,false,false,false];
  const saved=await writeWeeklyProgress(env,"token",1,{data:record,revision:null},{dependencies:deps});assert.equal(saved.ok,true);const recovered=await readWeeklyProgress(env,"token",1,{dependencies:deps});assert.deepEqual(recovered.data.habits,record.habits);
});
test("weekly backup preserves separately captured session modalities",async()=>{
  const {deps,setGrant,getGrant}=fixture();setGrant({...getGrant(),now:Date.parse("2027-02-05T15:00:00Z")});const record=data();record.sessionModalities=["gym",null,"casa",null];record.loads={"f1a|0|1|0":{load:"20 kg × 8"},"f1a|0|1|2":{load:"5 kg × 12"}};
  const saved=await writeWeeklyProgress(env,"token",1,{data:record,revision:null},{dependencies:deps});assert.equal(saved.ok,true);assert.deepEqual((await readWeeklyProgress(env,"token",1,{dependencies:deps})).data.sessionModalities,record.sessionModalities);
  const changed=structuredClone(record);changed.sessionModalities[0]="casa";assert.equal((await writeWeeklyProgress(env,"token",1,{data:changed,revision:saved.revision},{dependencies:deps})).status,409);
});

test("chosen training days: a session done on another day is accepted from that day on, and survives a round trip",async()=>{
  const {deps,setGrant,getGrant}=fixture(),week=(over)=>projectTrainingWeek({w:{1:{s:[1,0,0,0],h:Array(7).fill(0),p:Array(7).fill(0),ci:0,plan:[1,3,5],...over}},L:{},sets:{}},1);
  const send=(data)=>writeWeeklyProgress(env,"token",1,{data,revision:null},{dependencies:deps});
  assert.equal((await send(week({}))).status,400,"lunes: la sesión del martes todavía no pasó");
  assert.equal((await send(week({sd:[1,null,null,null]}))).status,400,"no se anota un día futuro");
  const saved=await send(week({sd:[0,null,null,null]}));assert.equal(saved.ok,true,"entrenar el lunes aunque el plan diga martes");
  const back=await readWeeklyProgress(env,"token",1,{dependencies:deps});assert.deepEqual([back.data.trainingDays,back.data.sessionDays],[[1,3,5],[0,null,null,null]]);
  assert.deepEqual(back.data,week({sd:[0,null,null,null]}));setGrant(getGrant());
  assert.equal((await send({...week({}),trainingDays:[3,1,5]})).status,400);assert.equal((await send({...week({}),trainingDays:[1,3,9]})).status,400);
});

import test from "node:test";
import assert from "node:assert/strict";
import { readDaily, refreshDaily, dailyEnabled, afterSync, privateAlerts, dailyPath } from "../lib/eps-daily.js";
import { weeklyProgressPath } from "../lib/weekly-progress-service.js";
import { assessmentPath } from "../lib/assessment-service.js";
import { projectTrainingWeek } from "../../mapa/data/weekly-progress-sync.js";
import { env as staging, store, uid } from "./privacy-store.js";

const env={...staging,EPS_RANKING_ENABLED:"true",WEEKLY_SYNC_ENABLED:"true",EPS_REVIEWER_UID:"reviewer"};
const groupId="ene27";
function setup(day=1){
  const {put,docs,dependencies:d}=store();
  const now=()=>Date.parse("2027-02-01T03:00:00Z")+(day-1)*86400000;
  Object.assign(d,{now,authorize:async()=>({ok:true,uid,groupId,now:now()}),authorizeAdmin:async(_,token)=>token,
    batchGetPrivateDocuments:async(_,paths)=>new Map(paths.map(p=>[p,docs.get(p)]))});
  function person(id,rankingConsent=true){
    put("enrollments/"+id,{editionId:"ELESFIT_90",uid:id,status:"approved",groupId});
    put("participants/"+id,{accountStatus:"active",rankingConsent,rankingDisplayName:id===uid?"Ana":"Luz",usernameLower:"private-id"});
  }
  function week(id,n,complete=1){
    const data=projectTrainingWeek({w:{[n]:{s:[complete,0,0,0],h:[1,0,0,0,0,0,0],p:[7100,0,0,0,0,0,0],ci:0}},L:{},sets:{}},n);
    const path=weeklyProgressPath(id,n);
    put(path,{schemaVersion:1,groupId,payload:JSON.stringify(data)});
    docs.get(path).updateTime=new Date(now()).toISOString();
  }
  person(uid);person("peer");
  return {d,week,docs,put,person};
}

test("día 1, empates, ningún puesto sin fuentes y exclusión inmediata al retirar",async()=>{
  const {d,person,week}=setup();
  week(uid,1);
  const result=await readDaily(env,"",d);
  assert.equal(result.throughDay,1);
  assert.deepEqual(result.rows.map(r=>r.rank),[1,null]);
  assert.equal(result.rows[1].reason,"Sin datos verificados");
  assert.ok(result.mine.today.points.training>0);
  assert.equal(result.mine.week.total,result.rows[0].total);
  week("peer",1);
  assert.deepEqual((await readDaily(env,"",d)).rows.map(r=>r.rank),[1,1]);
  person(uid,false);
  const next=await readDaily(env,"",d);
  assert.equal(next.rows.length,1);assert.equal(next.rows[0].name,"Luz");assert.equal(next.mine,null);
});

test("cortes por fecha del servidor, tarea diaria y notas privadas sin filtrar a la tabla",async()=>{
  const {d,week,docs}=setup(9);
  week(uid,1,0);await refreshDaily(env,d);
  assert.ok(docs.has(dailyPath(uid)));
  week(uid,2);await afterSync(env,"",{source:"Semana 2",duplicate:true},d);
  await afterSync(env,"",{source:"Semana 2",conflict:true},d);
  const result=await readDaily(env,"",d);
  assert.ok(result.mine.week.total>0);assert.equal(result.mine.today.total,0);
  assert.equal((await privateAlerts(env,"other",groupId,undefined,d)).status,403);
  const [person]=(await privateAlerts(env,"reviewer",groupId,undefined,d)).items;
  assert.equal(person.alerts.length,3);
  const review={uid,id:person.alerts[0].id,note:"privado"};
  assert.equal((await privateAlerts(env,"other",groupId,review,d)).status,403);
  assert.ok((await privateAlerts(env,"reviewer",groupId,review,d)).ok);
  assert.equal((await privateAlerts(env,"reviewer",groupId,undefined,d)).items[0].alerts[0].note,"privado");
  assert.doesNotMatch(JSON.stringify(await readDaily(env,"",d)),/privado|private-id|test-user|alert|note|uid/i);
});

test("permiso retirado con controles pendientes borra la proyección y avisa en privado",async()=>{
  const {d,put,docs,person}=setup(30);
  for(const day of [1,30]){
    const path=assessmentPath(uid,day);
    put(path,{groupId,day,schemaVersion:1,shareConsent:true,payload:JSON.stringify({modality:"casa",metrics:{flex:"10",sent:"20",pla:"40"}})});
    docs.get(path).updateTime=new Date(d.now()).toISOString();
  }
  await refreshDaily(env,d);person(uid,false);
  await afterSync(env,"",{},d);
  const state=JSON.parse(docs.get(dailyPath(uid)).fields.payload.stringValue);
  assert.equal(state.summary,undefined);
  assert.match(state.alerts[0].reason,/Permiso retirado/);
});

test("sin staging, interruptores o revisor se cierra el acceso",async()=>{
  for(const key of ["EPS_RANKING_ENABLED","WEEKLY_SYNC_ENABLED","FIREBASE_PROJECT_ID","ELESFIT_ENVIRONMENT"])
    assert.equal(dailyEnabled({...env,[key]:"false"}),false);
  assert.equal((await privateAlerts({...env,EPS_REVIEWER_UID:""},"",groupId)).status,404);
});

import {publishDemo,ownDemo} from "../lib/eps-demo-result.js";
test("solo simulación privada con cierre, revisión, cuenta de prueba y publicación expresa",async()=>{
  const fixture={...env,EPS_DEMO_UIDS:uid};
  const input={uid,code:"TOP_5",reviewed:true,delivery:"placa"};
  const {d,put}=setup(100);
  put("enrollments/ELESFIT_90_"+uid,{uid,groupId,status:"approved",editionId:"ELESFIT_90"});
  assert.equal((await ownDemo(fixture,"",false,d)).result,null);
  assert.equal((await publishDemo(env,"reviewer",input,d)).status,404);
  assert.equal((await publishDemo(fixture,"reviewer",input,setup(90).d)).status,404);
  assert.equal((await publishDemo(fixture,"other",input,d)).status,403);
  for(const bad of [{reviewed:false},{code:"FINISHER_CANDIDATE"},{code:"COMPANION"},{code:"CONSTANCIA"}])
    assert.equal((await publishDemo(fixture,"reviewer",{...input,...bad},d)).status,400);
  assert.ok((await publishDemo(fixture,"reviewer",input,d)).ok);
  assert.equal((await publishDemo(fixture,"reviewer",input,d)).status,409);
  const first=await ownDemo(fixture,"",false,d);
  assert.equal(first.result.id,"top-05");assert.equal(first.result.seen,false);
  assert.ok((await ownDemo(fixture,"",true,d)).ok);
  assert.equal((await ownDemo(fixture,"",true,d)).status,409);
  assert.equal((await ownDemo(fixture,"",false,d)).result.seen,true);
  assert.equal((await ownDemo({...fixture,EPS_MONOLITO_GRANTS_ENABLED:"true"},"",false,d)).result,null);
  assert.equal((await ownDemo({...fixture,ELESFIT_ENVIRONMENT:"production",FIREBASE_PROJECT_ID:"elesfit-90"},"",false,d)).status,404);
});

test("una nueva revisión de la fuente invalida el resumen de las 06 sin esperar al próximo cron",async()=>{
  const {d,week,put}=setup(2);
  const head="editions/ELESFIT_90/participants/"+uid+"/privateEps/head-v1";
  week(uid,1,0);put(head,{state:"invalidated"});
  await refreshDaily(env,d);
  const before=await readDaily(env,"",d);
  assert.equal(before.mine.week.points.training,0);
  week(uid,1,1);put(head,{state:"invalidated"});
  assert.ok((await readDaily(env,"",d)).mine.week.points.training>0);
});

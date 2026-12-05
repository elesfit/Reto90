import test from "node:test";
import assert from "node:assert/strict";
import { validatePlatformAccess, countdownParts, secondEditionCardMarkup, secondEditionDetailMarkup } from "../platform-access.js";
import { baselineKeys, mergeBaseline } from "../prelaunch.js";

const response={ok:true,serverNow:"2027-02-01T02:59:59Z",modules:{reto90:{editionId:"ELESFIT_90",state:"prelaunch",groupId:"ene27",startAt:"2027-02-01T03:00:00Z",endAt:"2027-05-02T03:00:00Z"},coaching:{state:"development",allowed:false}}};
test("E02 detail cannot unlock an E01 map or present unverified awards",()=>{
  const e={editionId:"ELESFIT_90_2027_E02",state:"pending",mapAvailable:false};
  const html=secondEditionDetailMarkup(e);
  assert.match(html,/Inscripción pendiente/);
  assert.match(html,/disabled>Mapa no disponible/);
  assert.doesNotMatch(html,/id="open-reto"/);
  assert.equal(secondEditionDetailMarkup({...e,mapAvailable:true}),"");
  assert.equal(secondEditionDetailMarkup({...e,editionId:"ELESFIT_90"}),"");
});
test("countdown reaches zero without granting access",()=>{
  const access=validatePlatformAccess(response);
  assert.deepEqual(countdownParts(access.reto.startAt,access.serverNow),[0,0,0,1]);
  assert.deepEqual(countdownParts(access.reto.startAt,access.serverNow,1000),[0,0,0,0]);
  assert.equal(access.reto.state,"prelaunch");
});
test("second edition card preserves the first edition authorization and never mounts its map",()=>{
  const second={editionId:"ELESFIT_90_2027_E02",groupId:"jun27",state:"prelaunch",startAt:"2027-06-07T03:00:00.000Z",endAt:"2027-09-05T03:00:00.000Z",mapAvailable:false};
  const withSecond=e=>validatePlatformAccess({...response,modules:{...response.modules,reto90Editions:[e]}});
  const access=withSecond(second);
  assert.deepEqual(access.reto,response.modules.reto90);
  assert.match(secondEditionCardMarkup(access.secondEdition),/Ver edición/);
  assert.doesNotMatch(secondEditionCardMarkup(access.secondEdition),/open-reto/);
  for(const patch of [{mapAvailable:true},{groupId:"ene27"},{state:"read-write"},{startAt:"2027-05-10T03:00:00.000Z"}]){
    assert.equal(withSecond({...second,...patch}).secondEdition,null);
  }
  assert.equal(secondEditionCardMarkup(null),"");
});
test("malformed or premature module grants are rejected",()=>{
  assert.throws(()=>validatePlatformAccess({...response,modules:{...response.modules,reto90:{...response.modules.reto90,state:"read-write"}}}));
  assert.throws(()=>validatePlatformAccess({...response,modules:{...response.modules,coaching:{state:"development",allowed:true}}}));
});
test("baseline keeps profile/measurements in existing account namespace and no activity",()=>{
  assert.notEqual(baselineKeys("elesfit-90","user-1","ELESFIT_90").key,baselineKeys("elesfit-90-staging","user-1","ELESFIT_90").key);
  assert.notEqual(baselineKeys("elesfit-90","user-1","ELESFIT_90").photos,baselineKeys("elesfit-90","user-2","ELESFIT_90").photos);
  const result=mergeBaseline(null,{name:"Atleta",lugar:"gym",peso:"75",cin:"80",cad:"95",workouts:38,steps:9000},"ene27");
  assert.deepEqual(result.w,{}); assert.deepEqual(result.c[1],{peso:"75",cin:"80",cad:"95"});
  assert.equal(result.workouts,undefined);assert.equal(result.steps,undefined);
  assert.throws(()=>mergeBaseline(null,{name:"Atleta",lugar:"gym",peso:"-1"},"ene27"));
  assert.deepEqual(mergeBaseline(result,{name:"Atleta",lugar:"gym",peso:"",cin:"80",cad:"95"},"ene27").c[1],{cin:"80",cad:"95"});
});
test("optional profile goal is retained across older baseline responses without recording activity",()=>{
  const data={name:"Atleta",lugar:"casa"};
  const state=mergeBaseline(null,{...data,goal:"muscle"},"ene27");
  assert.equal(state.goal,"muscle");assert.deepEqual(state.w,{});
  assert.equal(mergeBaseline(state,data,"ene27").goal,"muscle");
  assert.equal(mergeBaseline(state,{...data,goal:""},"ene27").goal,"");
  assert.throws(()=>mergeBaseline(state,{...data,goal:"invalid"},"ene27"));
});

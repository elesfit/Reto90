import test from 'node:test';
import assert from 'node:assert/strict';
import {opciones,exportar} from '../integracion/sesion.js';
function caso(){
  const auth={authorized:true,access:'read-write',editionId:'ELESFIT_90',groupId:'ene27'};
  const reto={...auth,state:'read-write',startAt:'2027-02-01T03:00:00Z',endAt:'2027-05-02T03:00:00Z'};
  const raw={ok:true,serverNow:'2027-02-05T15:00:00Z',modules:{reto90:reto,coaching:{state:'development',allowed:false}}};
  const state={reads:0,renders:0,steps:3210,live:true};
  const host={project:'elesfit-90-staging',auth,type:'progreso',current:()=>state.live,
    access:async()=>{state.reads++;return raw},week:()=>({p:[0,0,0,0,state.steps]}),make:()=>({dia:5})};
  const controller=new AbortController();
  const run=(change=()=>{})=>exportar(host,'S03',1350,controller.signal,async()=>{
    state.renders++;change();return new Blob(['abc'],{type:'image/png'});
  });
  return {host,state,reto,raw,run,controller};
}
test('lee únicamente datos de progreso y verifica dos veces',async()=>{
  const {host,state,run}=caso();
  assert.deepEqual(opciones(host),['S02','C02','S03']);
  assert.ok(await run());assert.equal(state.reads,2);
});
for(const [name,delta] of Object.entries({retiro:{withdrawn:true},bloqueo:{state:'blocked'},
  beta:{beta:{}},grupo:{groupId:'abr27'},edicion:{editionId:'E02'},cierre:{state:'read-only'},
  calendario:{endAt:'2027-05-03T03:00:00Z'},exclusion:{eligible:false}})){
  test(name+' al abrir y durante la preparación',async()=>{
    for(const late of [false,true]){
      const {state,reto,run}=caso();
      if(!late)Object.assign(reto,delta);
      assert.equal(await run(()=>Object.assign(reto,delta)),null);
      assert.equal(state.renders,Number(late));
    }
  });
}
test('ni producción ni sesión vencida consultan permisos',async()=>{
  const {host,state,run}=caso();
  host.project='elesfit-90';assert.equal(await run(),null);
  host.project='elesfit-90-staging';state.live=false;assert.equal(await run(),null);
  assert.equal(state.reads,0);
});
for(const [key,fn] of Object.entries({sesion:c=>c.state.live=false,cancelar:c=>c.controller.abort(),
  progreso:c=>c.state.steps++,fecha:c=>c.raw.serverNow='2027-02-06T03:00:00Z',
  red:c=>c.host.access=async()=>{throw Error('offline')}})){
  test('descartar por '+key,async()=>{const c=caso();assert.equal(await c.run(()=>fn(c)),null)});
}

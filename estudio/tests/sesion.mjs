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

function extras(){
  const c=caso(), form={consent:true},table={ok:true,provisional:true,throughDay:5,rows:[{me:true,rank:4,total:250}]};
  c.host.ranking=async()=>table;
  c.host.interactive=true;
  let renders=0;
  const save=(id,change=()=>{})=>exportar(c.host,id,1080,c.controller.signal,async()=>{
    renders++;change();return new Blob(['abc'],{type:'image/png'});
  },()=>({...form}));
  return {...c,form,table,save,renders:()=>renders};
}
test('sin consentimiento no consulta ranking',async()=>{
  const c=extras();c.form.consent=false;
  let calls=0;c.host.ranking=()=>{calls++};
  assert.equal(await c.save('M02'),null);assert.equal(calls,0);
});
for(const [name,id,change] of [
  ['puesto','M02',c=>c.table.rows[0].rank++],
  ['total','C03',c=>c.table.rows[0].total++],
  ['consentimiento','C03',c=>c.form.consent=false],
  ['baja','M02',c=>c.table.rows[0].withdrawn=true],
  ['revocación en servidor','C03',c=>c.host.ranking=async()=>null],
  ['fecha de corte futura','C03',c=>c.table.throughDay=6]
])test('cambio de '+name,async()=>{
  const c=extras();assert.equal(await c.save(id,()=>change(c)),null);assert.equal(c.renders(),1);
});
test('no permite tabla de prueba o dos filas propias',async()=>{
  const c=extras();c.table.fixture=true;assert.equal(await c.save('M02'),null);
  c.table.fixture=false;c.table.rows.push({...c.table.rows[0]});assert.equal(await c.save('C03'),null);
  assert.equal(c.renders(),0);
});
test('foto reemplazada, consentimiento revocado o línea editada',async()=>{
  const c=extras(), photo=()=>new Blob(['a'],{type:'image/jpeg'});
  Object.assign(c.form,{line1:'Un día más',photoConsent:true,photo:photo()});
  assert.equal(await c.save('F02',()=>c.form.photo=photo()),null);
  assert.equal(await c.save('F02',()=>c.form.line1='Otra'),null);
  assert.equal(await c.save('F02',()=>c.form.photoConsent=false),null);
  assert.equal(c.renders(),3);
});
test('no exporta si se revierte el récord o la fase',async()=>{
  const c=extras();c.host.type='entreno';c.host.record=()=>({tipo:'kg',exercise:'Press'});
  assert.equal(await c.save('P01',()=>c.host.record=()=>null),null);
  c.host.type='fase';c.host.make=()=>({dia:5,title:'Fase 1 superada'});
  c.host.phase=()=>({phase:1,won:true});
  assert.equal(await c.save('P03',()=>c.host.phase=()=>({phase:1,won:false})),null);
  assert.equal(c.renders(),2);
});
test('no deduce finisher sin proyección',async()=>{
  const c=extras();c.host.badges=async()=>null;
  assert.equal(await c.save('M03'),null);assert.equal(c.renders(),0);
});

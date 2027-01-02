import assert from 'node:assert/strict';
import test from 'node:test';
import {preparar} from '../integracion/datos.js';
const base={edition:'E01',active:()=>true,eligible:()=>true};
const workout={dia:27,big:'12',unit:'series',sub:'Torso A · Casa',stats:[[28,'minutos']],kilos:true,lines:[['Press','90 kg']]};
const make=opts=>{assert.deepEqual(opts,{piloto:true,kilos:false});return workout};
const entry={...base,type:'entreno',make};
const week={dia:90,semana:13,descansos:[false,true,false,true,false,true,true],sesiones:[{dia:0,min:42},{dia:2,min:null},{dia:4,min:37}]};
const balance=(overrides={},s=[1,1,1])=>preparar({...base,type:'semana',make:()=>({...week,...overrides}),leerSemana:()=>({s})});
const table={provisional:true,throughDay:90,rows:[{me:true,rank:4,total:3801},{name:'Otra persona',rank:1,total:8100}],mine:{week:{total:50},today:{total:5}}};
const rank=(fields={})=>preparar({...base,type:'ranking',consent:true,table:{...table,...fields}});
test('Sesión, edición y participación',()=>{
 for(const patch of [{edition:'E02'},{eligible:()=>false},{active:()=>false},{active:null},{active(){throw Error()}}])assert.equal(preparar({...entry,...patch}),null)
});
test('Proyección de entrenamiento sin cargas ni texto libre del registro',()=>{
 const m=preparar(entry);assert.deepEqual(m.S01,{work:'Torso A',count:12,time:28});assert(!JSON.stringify(m).includes('kg'));
 assert.equal(preparar({...entry,make:()=>({...workout,unit:'kg levantados'})}),null);
 assert.deepEqual(Object.keys(preparar({...entry,make:()=>({...workout,stats:[]})})),['S01'])
});
test('El día no equivale a sesiones ni los pasos acumulados a pasos diarios',()=>{
 const ctx={...base,type:'pasos',make:()=>({dia:8,steps:55555}),leerSemana:w=>w===2?{p:[0]}:null};
 assert.equal(preparar(ctx).S03.steps,0);assert.equal(preparar({...ctx,leerSemana:()=>({p:[]})}),null);
 assert.equal(preparar({...ctx,type:'progreso',make:()=>({dia:0})}),null)
});
test('Una duración desconocida conserva el total parcial y la semana 13 termina el sábado',()=>{
 const m=balance();assert.equal(m.C01.total,79);assert(m.C01.partial);assert.equal(m.C01.length,6);
 assert.deepEqual(m.C01.minutes,[42,0,null,0,37,0,null]);assert.equal(m.R02.wk,13);
 assert.equal(balance({sesiones:[{dia:6,min:1}]}),null)
});
test('Sin fecha no se inventan días ni cumplimiento',()=>{
 const m=balance({sesiones:[{min:23}]});assert(m.C01.minutes.every(x=>x===null));assert.equal(m.C01.total,23);assert(!m.R02);
 assert(!balance({},[1,0,1,1]).R02);
 assert.equal(balance({sesiones:[{dia:0,min:12},{dia:0,min:8}]}).C01.minutes[0],20)
});
test('Ranking propio y total acumulado, nunca el subtotal de la semana',()=>{
 const m=rank();assert.deepEqual(m.C03,{eps:3801,asof:'2027-05-01'});assert.deepEqual(m.M02,{rank:4,cut:'2027-05-01'});
 assert(!JSON.stringify(m).includes('Otra persona'));
 assert.equal(rank({throughDay:1}).M02.cut,'2027-02-01');
 assert.equal(preparar({...base,type:'ranking',table,consent:false}),null)
});
test('Retiro, tabla final, fila propia ausente o ambigua',()=>{
 for(const changes of [{rows:[]},{provisional:false},{stage:'final'},{throughDay:91},{rows:[table.rows[0],table.rows[0]]},{rows:[{...table.rows[0],withdrawn:true}]}])assert.equal(rank(changes),null)
});
test('Foto y mensaje requieren selección explícita',()=>{
 const ctx={...entry,photo:new Blob(['test'],{type:'image/jpeg'}),muscle:'Core',side:'Derecha'};
 assert(!preparar(ctx).F01);assert(preparar({...ctx,photoConsent:true}).F01);
 assert.equal(preparar({...base,type:'mensaje',message:'Volví',face:'cara-risa'}),null)
});
test('Marca sin kilos y fase respaldada por el cierre',()=>{
 const ctx={...base,type:'marca',exercise:'Sentadilla',readRecord:()=>({tipo:'kg',kg:80})};
 assert.deepEqual(preparar(ctx).P01,{lift:'Sentadilla'});assert.equal(preparar({...ctx,readRecord:()=>null}),null);
 const fase={...base,type:'fase',phase:2,make:()=>({dia:56,title:'Fase 2 superada'})};
 assert.equal(preparar(fase),null);assert(preparar({...fase,won:true}).P03)
});
test('Una insignia de demostración mantiene la marca de muestra',()=>{
 const badges='week-01 phase-01 phase-02 day-01 day-30 day-60 day-90 finisher champion elite top-05 transformation discipline resilience companion'.split(' ').map(id=>({id,state:'earned',assetState:'earned'}));
 const ctx={...base,type:'monolito',badgeId:'finisher',projection:{edition:'2027-02',version:'monolito-relieve-v1',official:false,bonusPoints:0,badges}};
 assert(preparar(ctx).M03.sample);ctx.projection.official=true;assert.equal(preparar(ctx),null);
 ctx.projection.official=false;Object.assign(badges[7],{state:'pending',assetState:'locked'});assert.equal(preparar(ctx),null)
});

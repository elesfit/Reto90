import test from 'node:test';
import assert from 'node:assert/strict';
import {mountEPS} from './eps-mount.mjs';
import {preliminarySourceProjection} from '../../backend/lib/eps-work2-source.mjs';
class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.textContent='';}append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}setAttribute(){}}
const doc={createElement:tag=>new Node(tag,doc)};
const texts=n=>[n.textContent,...n.children.flatMap(texts)];
const revision='2027-02-05T15:00:00Z';
const projection=()=>preliminarySourceProjection({observedThrough:5,goal:{ok:true,goal:'fitness',revision},weeks:[{week:1,response:{ok:true,enabled:true,revision,data:{day:1,sessions:[1,0,1,0],habits:{daily:[1,0,0,0,0,0,0],steps:[0,4300,0,0,7500,0,0],stepSources:['manual','web-motion',null,null,'android-sensor',null,null],habitRecorded:[true,true,false,false,false,false,false],checkIn:0},loads:{}}}}],assessments:[{milestone:1,response:{ok:true,revision,data:{modality:'casa',metrics:{flex:'0',pla:'25'}}}}]});
test('source view differentiates declared zero, sensor estimate and missing, no official points',()=>{
  const host=new Node('main',doc);mountEPS(host,{state:'active',view:'records',projection:projection()});const t=texts(host);
  assert.ok(t.some(s=>s.includes('0 pasos · Manual')));assert.ok(t.some(s=>s.includes('Estimación web')));assert.ok(t.some(s=>s.includes('Sensor Android')));assert.ok(t.includes('Datos declarados · no certificados'));assert.ok(t.includes('Control 1 · Registrado, sin validar'));assert.ok(!t.join(' ').includes(revision));
  assert.ok(t.includes('Los registros disponibles todavía no representan puntos confirmados, récords ni posiciones oficiales.'));
});
test('source mount clears record contents after access changes and rejects incompatible views',()=>{
  const host=new Node('main',doc);mountEPS(host,{state:'active',view:'records',projection:projection()});mountEPS(host,{state:'suspended',view:'records',projection:projection()});assert.deepEqual(texts(host),['','Rendimiento no disponible.']);
  mountEPS(host,{state:'active',view:'home',projection:projection()});assert.ok(texts(host).includes('Rendimiento no disponible por el momento.'));
});

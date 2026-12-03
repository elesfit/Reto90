import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {MONOLITO_VIEW_IDS,MONOLITO_VIEW_LABELS,monolitoAssetUrl,renderMonolito,mountMonolito} from '../ui/eps-monolito-view.js';
import {MONOLITO_IDS,monolitoProjection} from '../../backend/lib/eps-monolito.mjs';
import {createTrackingPlan} from '../../backend/lib/eps-tracking.mjs';
class Element{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.textContent='';}append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=nodes;}}
const doc={createElement:tag=>new Element(tag,doc)};
const projection=()=>({version:'monolito-relieve-v1',edition:'2027-02',official:false,bonusPoints:0,badges:MONOLITO_IDS.map(id=>({id,state:id==='day-01'?'pending':'locked',assetState:'locked'}))});
test('presentation catalog matches server and uses fixed transparent asset paths',()=>{
  assert.deepEqual(MONOLITO_VIEW_IDS,MONOLITO_IDS);
  assert.match(monolitoAssetUrl('champion','earned',64),/monolito\/assets\/64\/champion-earned\.png$/);
  assert.throws(()=>monolitoAssetUrl('../unknown','earned'));
});
test('pending uses locked art with visible status; invalid projection clears stale content',()=>{
  const root=new Element('main',doc);const p=projection();assert.equal(renderMonolito(root,p),true);
  const list=root.children[2];assert.equal(list.children.length,15);
  assert.equal(root.children[1].textContent,'ELESFIT 90 · 2027 / E01');
  const day=list.children[3];assert.match(day.children[0].src,/day-01-locked\.png$/);assert.equal(day.children[2].textContent,'Revisión pendiente');
  assert.equal(renderMonolito(root,{...p,badges:p.badges.slice(1)}),false);assert.equal(root.children.length,1);
  assert.match(root.children[0].textContent,/no disponibles/);
  assert.equal(renderMonolito(root,null),false);
});
test('catalogue, backend IDs, labels and both image states agree',async()=>{
  const catalogue=JSON.parse(await readFile(new URL('../assets/awards/monolito/catalog.json',import.meta.url),'utf8'));
  assert.deepEqual(catalogue.badges.map(x=>x.id),MONOLITO_IDS);
  assert.deepEqual(Object.fromEntries(catalogue.badges.map(x=>[x.id,x.label])),MONOLITO_VIEW_LABELS);
  for(const id of MONOLITO_IDS)for(const state of ['earned','locked'])for(const size of [64,256,1024])assert.ok((await readFile(new URL(monolitoAssetUrl(id,state,size)))).length);
});
test('canonical synthetic EPS projection mounts without granting awards and clears on lifecycle changes',()=>{
  const context={editionId:'ELESFIT_90',cohortId:'ene27',subjectUid:'qa',actorUid:'qa',permission:'eps:self'};
  const record={uid:'qa',editionId:'ELESFIT_90',cohortId:'ene27',accountActive:true,enrollmentApproved:true,rankingConsent:true,snapshotRef:'demo-snapshot',planRevision:'p1',startDate:'2027-02-01',throughDay:1,plan:createTrackingPlan({trainingDays:[1,8]}),events:[],goals:[],observations:[],evaluations:[],measurements:[],workouts:[],activity:[],evidence:[]};
  const p=monolitoProjection({context,record,now:new Date('2027-02-02T03:00:00Z')});
  const root=new Element('main',doc);
  assert.equal(mountMonolito(root,{state:'active',projection:p}),true);
  assert.equal(root.children[2].children.length,15);
  assert.ok(root.children[2].children.every(card=>card.children[0].src.endsWith('-locked.png')));
  for(const state of ['loading','prelaunch','suspended','unavailable']){
    mountMonolito(root,{state:'active',projection:p});
    assert.equal(mountMonolito(root,{state,projection:p}),false);assert.equal(root.children.length,1);
  }
});

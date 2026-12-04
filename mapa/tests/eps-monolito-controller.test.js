import test from 'node:test';
import assert from 'node:assert/strict';
import {createMonolitoController} from '../ui/eps-monolito-controller.js';
import {MONOLITO_VIEW_IDS} from '../ui/eps-monolito-view.js';
class Element{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.textContent='';}append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=nodes;}}
const doc={createElement:tag=>new Element(tag,doc)};
const response={ok:true,version:'eps-projection-v1',official:false,monolito:{version:'monolito-relieve-v1',edition:'2027-02',official:false,bonusPoints:0,badges:MONOLITO_VIEW_IDS.map(id=>({id,state:'locked',assetState:'locked'}))}};
test('authorized controller mounts only server projection and clears missing data',async()=>{
  const host=new Element('main',doc);let result=response;const ctrl=createMonolitoController({host,load:async()=>result,isCurrent:()=>true});assert.equal(await ctrl.refresh(),true);assert.equal(host.children[2].children.length,15);
  result={ok:true,version:'eps-projection-v1',official:false};assert.equal(await ctrl.refresh(),false);assert.equal(host.children.length,1);assert.match(host.children[0].textContent,/no disponibles/);
});
test('session change, leaving view and newer request discard late projection',async()=>{
  const host=new Element('main',doc);let active=true,resolve;const ctrl=createMonolitoController({host,load:()=>new Promise(r=>resolve=r),isCurrent:()=>active});const old=ctrl.refresh();ctrl.clear();resolve(response);assert.equal(await old,false);assert.equal(host.children.length,0);
  const next=ctrl.refresh();active=false;resolve(response);assert.equal(await next,false);assert.equal(host.children.length,0);
});

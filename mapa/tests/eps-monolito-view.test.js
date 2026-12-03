import test from 'node:test';
import assert from 'node:assert/strict';
import {MONOLITO_VIEW_IDS,monolitoAssetUrl,renderMonolito} from '../ui/eps-monolito-view.js';
import {MONOLITO_IDS} from '../../backend/lib/eps-monolito.mjs';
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
  const list=root.children[1];assert.equal(list.children.length,15);
  const day=list.children[3];assert.match(day.children[0].src,/day-01-locked\.png$/);assert.equal(day.children[2].textContent,'Revisión pendiente');
  assert.equal(renderMonolito(root,{...p,badges:p.badges.slice(1)}),false);assert.equal(root.children.length,1);
  assert.match(root.children[0].textContent,/no disponibles/);
  assert.equal(renderMonolito(root,null),false);
});

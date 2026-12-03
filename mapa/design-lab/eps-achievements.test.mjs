import test from 'node:test';
import assert from 'node:assert/strict';
import {renderAchievements} from './eps-achievements.mjs';
class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.textContent='';this.attrs={};}append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}setAttribute(k,v){this.attrs[k]=v;}}
const doc={createElement:tag=>new Node(tag,doc)};
const texts=n=>[n.textContent,...n.children.flatMap(texts)];
test('achievements render level and provisional hall without fake winner',()=>{
  const root=new Node('main',doc);const achievement={score:5000,level:'FOCUS',next:{id:'PERFORMANCE',pointsRemaining:2500},badges:['CONSISTENCY_7']};
  renderAchievements(root,{achievement,hall:{published:false,entries:[{alias:'Fake winner',recognitions:['CHAMPION']}]}});
  assert.ok(texts(root).includes('Enfoque'));assert.ok(texts(root).includes('7 días de constancia'));assert.ok(!texts(root).includes('Fake winner'));
  assert.ok(texts(root).includes('Todavía no hay reconocimientos oficiales publicados.'));
});
const nodes=n=>[n,...n.children.flatMap(nodes)];
test('only published recognition uses MONOLITO; candidates and unknown IDs do not',()=>{
  const root=new Node('main',doc),achievement={score:5000,level:'FOCUS',next:null,badges:['FINISHER_CANDIDATE']};
  const entries=[{alias:'Participante demo',recognitions:['CHAMPION','FINISHER_CANDIDATE','COMPANION','UNKNOWN']}];
  renderAchievements(root,{achievement,hall:{published:false,entries}});
  assert.equal(nodes(root).filter(x=>x.tag==='img').length,0);
  renderAchievements(root,{achievement,hall:{published:true,entries}});
  const imgs=nodes(root).filter(x=>x.tag==='img');assert.equal(imgs.length,1);assert.match(imgs[0].attrs.src,/64\/champion-earned\.png$/);
  assert.ok(texts(root).includes('ELESFIT CHAMPION'));
  assert.ok(texts(root).includes('Finisher · revisión pendiente'));
});

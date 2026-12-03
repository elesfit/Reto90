import test from 'node:test';
import assert from 'node:assert/strict';
import {renderAchievements} from './eps-achievements.mjs';
class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.textContent='';}append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}setAttribute(){}}
const doc={createElement:tag=>new Node(tag,doc)};
const texts=n=>[n.textContent,...n.children.flatMap(texts)];
test('achievements render level and provisional hall without fake winner',()=>{
  const root=new Node('main',doc);const achievement={score:5000,level:'FOCUS',next:{id:'PERFORMANCE',pointsRemaining:2500},badges:['CONSISTENCY_7']};
  renderAchievements(root,{achievement,hall:{published:false,entries:[{alias:'Fake winner',recognitions:['CHAMPION']}]}});
  assert.ok(texts(root).includes('Enfoque'));assert.ok(texts(root).includes('7 días de constancia'));assert.ok(!texts(root).includes('Fake winner'));
  assert.ok(texts(root).includes('Todavía no hay reconocimientos oficiales publicados.'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {renderReviewPanel,renderPersonalReport} from './eps-review-panel.mjs';
class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.textContent='';}append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}}
const doc={createElement:tag=>new Node(tag,doc)};
const text=n=>[n.textContent,...n.children.flatMap(text)];
test('review and report render minimal safe projections without evidence metadata',()=>{
  const root=new Node('main',doc);
  renderReviewPanel(root,{snapshot:{total:42},unresolved:1,queue:[{day:30,category:'sport',flags:['PRIVATE_FLAG'],revision:1}],disputes:[],evaluations:{rows:[{day:1,completed:true}]}});
  assert.ok(text(root).includes('Día 30 · Progresión deportiva · Requiere revisión'));assert.ok(!text(root).join(' ').includes('PRIVATE_FLAG'));
  renderPersonalReport(root,{throughDay:30,summary:{total:42,completedEvaluations:1,discipline:{longest:7}},sport:{verifiedSessions:1,personalRecords:[]},categories:{training:{points:42,max:3000}},goals:[],completionCandidate:false});
  assert.ok(text(root).includes('Desglose EPS'));assert.ok(text(root).includes('42 / 3.000')||text(root).includes('42 / 3000'));assert.ok(text(root).includes('Continuá con tu planificación acordada.'));
});

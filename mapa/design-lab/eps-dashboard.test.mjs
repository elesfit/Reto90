import test from 'node:test';
import assert from 'node:assert/strict';
import {renderDashboard} from './eps-dashboard.mjs';
import {createTrackingPlan,trackingDashboard,badgesFor} from '../../backend/lib/eps-tracking.mjs';
import {pointHistory} from '../../backend/lib/eps-review.mjs';
// Minimal DOM contract test, not a visual/browser substitute.
class Node {
  constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.textContent='';this.attributes={};}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(k,v){this.attributes[k]=v;}
}
const doc={createElement:tag=>new Node(tag,doc)};
const flatten=n=>[n,...n.children.flatMap(flatten)];
test('dashboard consumes server-confirmed projection, details and mission states',()=>{
  const plan=createTrackingPlan({trainingDays:[1,8,15,22,29,30,60,90],deloadDays:[30]});
  const throughDay=29,decisions=plan.filter(s=>s.day<=throughDay).map(s=>({...s,status:'verified',credit:1,revision:1,evidenceRef:'private'}));
  const dashboard=trackingDashboard({plan,decisions,throughDay,today:30});const root=new Node('main',doc);
  renderDashboard(root,{dashboard,pointHistory:pointHistory({plan,decisions,throughDay}),badges:badgesFor(dashboard)});
  const nodes=flatten(root),texts=nodes.map(n=>n.textContent);
  assert.ok(texts.includes('Completar tu sesión de descarga'));assert.ok(texts.includes('Puntos confirmados · ranking provisional'));assert.ok(texts.includes('Ver desglose detallado'));assert.ok(texts.includes('Historial de puntos'));
  assert.ok(!texts.includes('private'));assert.equal(nodes.filter(n=>n.tag==='details').length,2);assert.equal(nodes.find(n=>n.tag==='progress').value,29);
});

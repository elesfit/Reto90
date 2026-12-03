import test from 'node:test';
import assert from 'node:assert/strict';
import {mountEPS} from './eps-mount.mjs';
class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.textContent='';}append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}setAttribute(){}}
const doc={createElement:tag=>new Node(tag,doc)};
test('mount clears stale personalized content on suspension and rejects unsupported projection',()=>{
  const host=new Node('main',doc),old=new Node('p',doc);old.textContent='Private data';host.append(old);
  mountEPS(host,{state:'suspended'});assert.equal(host.children[0].textContent,'Rendimiento no disponible.');
  mountEPS(host,{state:'active',projection:{version:'future',official:false}});assert.equal(host.children[0].textContent,'Rendimiento no disponible por el momento.');
  mountEPS(host,{state:'prelaunch'});assert.match(host.children[0].textContent,/comenzar/);
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indexExerciseCatalog } from "../data/exercise-catalog.js";
import { makeProductionInventory } from "../data/reto-production-inventory.js";
const read=name=>readFileSync(new URL(`../${name}`,import.meta.url),"utf8");
const routines=JSON.parse(read("legacy-app.js").match(/const R = (\{.*\});/)[1]);
const catalog=indexExerciseCatalog(JSON.parse(read("data/exercise-catalog.json")));
const inventory=makeProductionInventory(routines,catalog);
test("production inventory covers every exact gym/home routine occurrence and prescription",()=>{
  assert.equal(inventory.occurrences.length,76);
  for(const occurrence of inventory.occurrences){const source=routines[occurrence.routine][occurrence.slot-1];assert.equal(occurrence.label,source[occurrence.context==="gym"?0:1]);assert.equal(occurrence.prescription,source[2]);assert.ok(occurrence.exerciseIds.length);for(const id of occurrence.exerciseIds)assert.ok(inventory.assets.some(a=>a.id===id));}
  assert.deepEqual(inventory,JSON.parse(read("data/reto-production-inventory.json")));
});
test("production identifiers are unique, valid and distinct from original references",()=>{
  assert.equal(new Set(inventory.assets.map(a=>a.id)).size,inventory.assets.length);
  assert.equal(new Set(inventory.assets.flatMap(a=>[a.maleMediaId,a.femaleMediaId])).size,inventory.assets.length*2);
  for(const a of inventory.assets){assert.equal(a.status,"pending-review");assert.equal(a.priority,a.firstWeek===1?"P1":a.firstWeek===5?"P2":"P3");if(a.upstreamId){assert.equal(a.id,a.upstreamId);assert.equal(a.upstreamName,catalog.get(a.upstreamId).name);}else{assert.match(a.id,/^ef-reto-/);assert.equal(catalog.get(a.id),null);}}
});
test("alternate equipment and alternate movements get separate assets, reused across routines",()=>{
  const goblet=inventory.occurrences.find(o=>o.label==="Sentadilla goblet con mochila o mancuerna");assert.deepEqual(goblet.exerciseIds,["ef-ex-1760","ef-reto-goblet-mochila"]);
  const combo=inventory.occurrences.find(o=>o.label==="Igual, con banda");assert.equal(combo.exerciseIds.length,2);
  assert.deepEqual(inventory.assets.find(a=>a.id==="ef-ex-0276").contexts,["gym","home"]);
  assert.ok(inventory.assets.find(a=>a.id==="ef-ex-0294").occurrenceCount>1);
});

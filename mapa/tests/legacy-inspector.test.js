import test from "node:test";
import assert from "node:assert/strict";
import { inspectLegacyProgress } from "../data/legacy-inspector.js";
test("returns a read-only preview and never treats legacy identity/group as trusted", () => {
  const source = {v:1,name:"Participante",grupo:"ene27",id:"local-id",w:{"1":{s:[1,0,0,0],h:[1,1,0,0,0,0,0],p:[0,1,2,3,4,5,6],nt:"ok"}},L:{"torso|0|1":"20"},c:{"1":{peso:"80",cin:"90"}},f:{"1":{fr:true}},sc:{"sc-1":true}};
  const preview = inspectLegacyProgress(source);
  assert.equal(preview.weekCount,1);
  assert.equal(preview.controlCount,1);
  assert.equal(preview.loadCount,1);
  assert.equal(preview.photoMarkerCount,2);
  assert.deepEqual(preview.issues,[]);
  assert.equal(preview.identityTrusted,false);
  assert.equal(preview.editionTrusted,false);
  assert.equal(preview.writesPerformed,false);
  assert.deepEqual(source.name,"Participante");
});
test("reports unknown keys and malformed structures without mutating source", () => {
  const source = {w:{"x":{oops:true}},c:{"1":{secret:"x"}},L:{"bad-key":"5"},f:{"bad":{fr:true}}};
  const before = JSON.stringify(source);
  const preview = inspectLegacyProgress(source);
  assert.ok(preview.issues.some(x=>x.code==="invalid_week"));
  assert.ok(preview.issues.some(x=>x.code==="unknown_key"));
  assert.ok(preview.issues.some(x=>x.code==="invalid_load_key"));
  assert.ok(preview.issues.some(x=>x.code==="invalid_photo_group"));
  assert.equal(JSON.stringify(source),before);
});
test("rejects non-object, unserializable and oversized input", () => {
  assert.throws(()=>inspectLegacyProgress([]),/object/);
  const circular={}; circular.self=circular;
  assert.throws(()=>inspectLegacyProgress(circular),/serializable/);
  assert.throws(()=>inspectLegacyProgress({blob:"x".repeat(530000)}),/limit/);
});

import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { inspectLegacyPhotoEntries } from "../data/legacy-photo-inspector.js";

const png = new Blob([new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0])], {type:"image/png"});

test("creates a read-only manifest with detected MIME and SHA-256", async () => {
  const entries = [{key:"c1-fr",blob:png},{key:"sc-1",blob:png}];
  const result = await inspectLegacyPhotoEntries(entries,{cryptoImpl:webcrypto});
  assert.equal(result.photoCount,2);
  assert.equal(result.manifest[0].detectedMime,"image/png");
  assert.match(result.manifest[0].sha256,/^[a-f0-9]{64}$/);
  assert.equal(result.identityTrusted,false);
  assert.equal(result.editionTrusted,false);
  assert.equal(result.writesPerformed,false);
  assert.equal(result.uploadsPerformed,false);
  assert.equal(entries.length,2);
});

test("reports invalid keys, duplicate keys, missing blobs and invalid image bytes", async () => {
  const result = await inspectLegacyPhotoEntries([
    {key:"unknown",blob:png},
    {key:"c1-fr",blob:png},
    {key:"c1-fr",blob:png},
    {key:"c1-pe",blob:null},
    {key:"sc-2",blob:new Blob(["not an image"])}
  ],{cryptoImpl:webcrypto});
  assert.equal(result.photoCount,1);
  assert.deepEqual(result.issues.map(x=>x.code),[
    "invalid_or_duplicate_key","invalid_or_duplicate_key",
    "missing_or_invalid_blob","unsupported_or_invalid_image"
  ]);
});

test("rejects invalid lists and oversized individual photos", async () => {
  await assert.rejects(()=>inspectLegacyPhotoEntries({}, {cryptoImpl:webcrypto}),/lista/);
  const huge = new Blob([new Uint8Array(12*1024*1024+1)]);
  const result = await inspectLegacyPhotoEntries([{key:"c2-pe",blob:huge}],{cryptoImpl:webcrypto});
  assert.equal(result.photoCount,0);
  assert.equal(result.issues[0].code,"invalid_photo_size");
});

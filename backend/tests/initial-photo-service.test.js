import test from "node:test";
import assert from "node:assert/strict";
import {participantPhoto,validateInitialJpeg,initialPhotosEnabled,PHOTO_LIMIT} from "../lib/initial-photo-service.js";
// Synthetic header fixture, never a real person's photo. Tests cover bounds and authorization,
// not full JPEG decoding (staging must use valid synthetic images for integration tests).
const jpeg=Uint8Array.from([255,216,255,192,0,11,8,0,1,0,1,1,1,17,0,255,218,0,2,1,255,217]);
const request=bytes=>new Request("https://test.invalid/photo",{method:"POST",headers:{"Content-Type":"image/jpeg"},body:bytes});
function fixture(){const data=new Map(),operations=[];const env={ELESFIT_ENVIRONMENT:"staging",BASELINE_SYNC_ENABLED:"true",BASELINE_PHOTOS_ENABLED:"true",PRIVATE_PHOTOS:{put:async(key,bytes,opts)=>{operations.push({key,opts});data.set(key,bytes);},get:async key=>data.has(key)?{body:data.get(key)}:null,delete:async key=>{data.delete(key);}}};const deps={authorize:async()=>({ok:true,uid:"uid-1",groupId:"ene27"}),getPrivateDocument:async()=>({fields:{groupId:{stringValue:"ene27"},shareConsent:{booleanValue:true},photoNamespace:{stringValue:"12345678-1234-1234-1234-123456789abc"}}})};return {env,deps,data,operations};}
test("photo upload requires private staging configuration and explicit consent",async()=>{
  const {env,deps,operations}=fixture();assert.equal(initialPhotosEnabled({...env,ELESFIT_ENVIRONMENT:"production"}),false);
  assert.equal((await participantPhoto(env,"token","fr",{action:"write",request:request(jpeg),dependencies:deps})).status,400);
  assert.equal((await participantPhoto(env,"token","fr",{action:"write",consent:true,request:request(jpeg),dependencies:{...deps,authorize:async()=>({ok:false,status:403})}})).status,403);
  assert.equal(operations.length,0);
});
test("opaque pose slot can be written, retrieved and removed only through authorized control",async()=>{
  const {env,deps,operations,data}=fixture();assert.equal((await participantPhoto(env,"token","fr",{action:"write",consent:true,request:request(jpeg),dependencies:deps})).ok,true);
  assert.equal(operations[0].key,"initial-controls/12345678-1234-1234-1234-123456789abc/fr.jpg");assert.equal(operations[0].opts.httpMetadata.cacheControl,"no-store");
  assert.equal((await participantPhoto(env,"token","fr",{action:"read",dependencies:{...deps,authorize:async()=>({ok:true,uid:"uid-1",groupId:"abr27"})}})).status,409);
  assert.deepEqual((await participantPhoto(env,"token","fr",{action:"read",dependencies:deps})).body,jpeg);
  assert.equal((await participantPhoto(env,"token","fr",{action:"remove",dependencies:deps})).ok,true);assert.equal(data.size,0);
});
test("rejects invalid type, bounds, dimensions and poses before storage",async()=>{
  const {env,deps,operations}=fixture();assert.equal(validateInitialJpeg(jpeg),true);assert.throws(()=>validateInitialJpeg(new Uint8Array(PHOTO_LIMIT+1)));assert.throws(()=>validateInitialJpeg(Uint8Array.from([1,2,3])));
  const large=jpeg.slice();large[7]=255;large[8]=255;assert.throws(()=>validateInitialJpeg(large));
  assert.equal((await participantPhoto(env,"token","invalid",{action:"write",consent:true,request:request(jpeg),dependencies:deps})).status,400);
  assert.equal(operations.length,0);
});

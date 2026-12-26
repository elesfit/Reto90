import test from "node:test";
import assert from "node:assert/strict";
import {participantPhoto,validateInitialJpeg,sanitizeInitialJpeg,initialPhotosEnabled,PHOTO_LIMIT} from "../lib/initial-photo-service.js";
// Synthetic 16x16 solid-color JPEG, no person's image or production media.
const jpeg=new Uint8Array(Buffer.from("/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAQABADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABQf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCCAGqA/9k=","base64"));
const request=bytes=>new Request("https://test.invalid/photo",{method:"POST",headers:{"Content-Type":"image/jpeg"},body:bytes});
function fixture(){const data=new Map(),operations=[];const env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",BASELINE_SYNC_ENABLED:"true",BASELINE_PHOTOS_ENABLED:"true",PRIVATE_PHOTOS:{put:async(key,bytes,opts)=>{operations.push({key,opts});data.set(key,bytes);},get:async key=>data.has(key)?{body:data.get(key)}:null,delete:async key=>{data.delete(key);}}};const deps={authorize:async()=>({ok:true,uid:"uid-1",groupId:"ene27"}),getPrivateDocument:async()=>({fields:{groupId:{stringValue:"ene27"},shareConsent:{booleanValue:true},photoNamespace:{stringValue:"12345678-1234-1234-1234-123456789abc"}}})};return {env,deps,data,operations};}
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
  const large=jpeg.slice(),frame=large.findIndex((v,i)=>v===255&&large[i+1]===192);large[frame+5]=255;large[frame+6]=255;assert.throws(()=>validateInitialJpeg(large));
  assert.equal((await participantPhoto(env,"token","invalid",{action:"write",consent:true,request:request(jpeg),dependencies:deps})).status,400);
  assert.equal(operations.length,0);
});
test("strips metadata from stored JPEG and rejects a header without a valid scan",async()=>{
  const meta=Uint8Array.from([255,225,0,8,69,120,105,102,0,0,255,254,0,5,65,66,67]);
  const image=Uint8Array.from([...jpeg.slice(0,2),...meta,...jpeg.slice(2)]);
  assert.deepEqual(sanitizeInitialJpeg(image),jpeg);
  const {env,deps,data}=fixture();assert.equal((await participantPhoto(env,"token","fr",{action:"write",consent:true,request:request(image),dependencies:deps})).ok,true);assert.deepEqual([...data.values()][0],jpeg);
  const incomplete=Uint8Array.from([255,216,255,192,0,11,8,0,1,0,1,1,1,17,0,255,217]);assert.throws(()=>sanitizeInitialJpeg(incomplete));
});
test("withdrawal remains available to authorized readers after launch and rechecks authorization",async()=>{
  const {env,deps,data}=fixture();await participantPhoto(env,"token","fr",{action:"write",consent:true,request:request(jpeg),dependencies:deps});
  const reader={...deps,authorize:async(_env,_token,{write=false}={})=>write?{ok:false,status:403}:{ok:true,uid:"uid-1",groupId:"ene27"}};
  assert.equal((await participantPhoto(env,"token","fr",{action:"write",consent:true,request:request(jpeg),dependencies:reader})).status,403);
  assert.equal((await participantPhoto(env,"token","fr",{action:"remove",dependencies:reader})).ok,true);assert.equal(data.size,0);
});

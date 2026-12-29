import test from "node:test";
import assert from "node:assert/strict";
import {jpeg as bytes} from "./photo-fixture.js";
import {env,uid,store} from "./privacy-store.js";
import {ownChanges,listChanges} from "../lib/change-photos.js";
const jpeg=Buffer.from(bytes).toString("base64");
function fixture() {
  const s=store();
  Object.assign(s.dependencies,{
    authorizeParticipantEdition:async(_,token)=>({ok:true,uid:token}),
    authorizeAdministrator:async(_,token)=>token==="admin"?"admin":null,
    batchGetPrivateDocuments:async(_,paths)=>new Map(paths.map(p=>[p,s.docs.get(p)]))
  });
  return s;
}
test("el permiso es por foto, privado y revocable, sin publicar en la comunidad",async()=>{
  const s=fixture();
  const own=body=>ownChanges(env,uid,body,s);
  const list=async()=> (await listChanges(env,"admin","",s)).items;
  assert.deepEqual(await list(),[]);
  assert.equal((await listChanges(env,uid,"",s)).status,403);
  const start={slot:"start",jpeg,revision:null};
  assert.equal((await own(start)).status,400);
  assert.equal((await own({...start,consent:false})).status,400);
  assert.equal((await own({...start,consent:true,jpeg:"bad"})).status,400);
  const one=await own({...start,consent:true});
  assert.deepEqual(Object.keys((await list())[0]),["start"]);
  s.put("participants/other",{accountStatus:"active"});
  assert.deepEqual((await ownChanges(env,"other",undefined,s)).photos,{});
  const both=await own({slot:"now",consent:true,jpeg,revision:one.revision});
  assert.deepEqual(Object.keys((await list())[0]),["start","now"]);
  assert.equal((await own({slot:"now",consent:false,revision:one.revision})).status,409);
  const after=await own({slot:"start",consent:false,revision:both.revision});
  assert.deepEqual(Object.keys((await list())[0]),["now"]);
  await own({slot:"now",consent:false,revision:after.revision});
  assert.deepEqual(await list(),[]);
  assert.equal(s.docs.size,2);
});
test("al bloquear la cuenta, las fotos dejan de estar disponibles",async()=>{
  const s=fixture();
  await ownChanges(env,uid,{slot:"now",consent:true,revision:null,jpeg},s);
  s.put("participants/"+uid,{accountStatus:"deleting"});
  assert.equal((await ownChanges(env,uid,undefined,s)).status,403);
  assert.deepEqual((await listChanges(env,"admin","",s)).items,[]);
});

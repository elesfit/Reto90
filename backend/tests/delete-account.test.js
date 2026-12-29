import test from "node:test";
import assert from "node:assert/strict";
import {env,uid,store} from "./privacy-store.js";
import {deleteOwnAccount,retryErasures} from "../lib/delete-account.js";
import {memberPath,contentPath,trailPath,photoPath,SPACE_PATH} from "../lib/community-service.js";

const confirm={confirm:"BORRAR"};
test("borrado completo, sin exponer otra identidad ni datos de contacto en comprobantes",async()=>{
  const s=store(),{put,docs}=s;
  const root="editions/ELESFIT_90/participants/"+uid;
  const post=contentPath("abcdefgh");
  put(memberPath(uid),{communityConsent:true});
  put(trailPath(uid,post),{type:"post",path:post});
  put(post,{uid});put(photoPath("abcdefgh"),{jpeg:new Uint8Array([7])});
  put(post+"/comments/abcd1234",{uid:"other"});
  put(post+"/fuerza/other",{kind:"risa"});
  put(SPACE_PATH+"/links/"+uid+"/with/other",{blocked:true});
  put(SPACE_PATH+"/links/other/with/"+uid,{friend:true});
  for(const path of ["privateAccounts/"+uid,"usernames/ficticia","enrollments/ELESFIT_90_"+uid,
      "adminAudit/xyz","sandboxOrders/abc",root+"/privateAwards/a",root+"/privateAwards/a/approvals/b",
      root+"/progress/week-01",root+"/privateEps/head-v1",root+"/privateEps/head-v1/operations/a",
      root+"/privateProfile/guide-v1",root+"/privateAssessments/day-01",root+"/privateChanges/now"])put(path,{uid,targetUid:uid});
  put("participants/other",{accountStatus:"active"});
  put("invoices/123",{uid,username:"demo",email:"demo@example.invalid",amountMinor:100});
  const ns=crypto.randomUUID();
  put(root+"/progress/initial-control-v1",{photoNamespace:ns});
  let identity=false,removed=[];
  s.dependencies.deleteAuthUser=async()=>({ok:identity=true});
  const result=await deleteOwnAccount({...env,PRIVATE_PHOTOS:{delete:async keys=>{removed=keys;}}},"fake",confirm,s);
  assert.deepEqual(result,{ok:true,pending:false});
  assert.ok(identity);assert.equal(removed.length,3);
  assert.deepEqual([...docs.keys()],["participants/other","invoices/123"]);
  assert.deepEqual(Object.keys(docs.get("invoices/123").fields),["amountMinor","anonymized"]);
});
test("una falla intermedia bloquea acceso, persiste sin token y se reintenta incluso si falla Auth",async()=>{
  const s=store(),job="accountErasure/"+uid;
  s.put("editions/ELESFIT_90/participants/"+uid+"/progress/initial-control-v1",{photoNamespace:crypto.randomUUID()});
  assert.equal((await deleteOwnAccount(env,"fake",confirm,s)).pending,true);
  assert.equal(s.docs.get("participants/"+uid).fields.accountStatus.stringValue,"deleting");
  assert.deepEqual(Object.keys(s.docs.get(job).fields),["requestedAt"]);
  await retryErasures({...env,PRIVATE_PHOTOS:{delete:async()=>{}}},{dependencies:{...s.dependencies,deleteQueuedIdentity:async()=>{throw Error();}}});
  assert.equal(s.docs.get(job).fields.authOnly.booleanValue,true);
  let removed;
  await retryErasures(env,{dependencies:{...s.dependencies,deleteQueuedIdentity:async(_,id)=>{removed=id;}}});
  assert.equal(removed,uid);assert.equal(s.docs.size,0);
});
test("sin confirmación, token inválido, cuenta admin o UID ajeno no se borra",async()=>{
  const s=store();
  for(const body of [{},{...confirm,uid:"other"}]) assert.equal((await deleteOwnAccount(env,"fake",body,s)).status,400);
  s.put("adminAccess/"+uid,{enabled:true});
  assert.equal((await deleteOwnAccount(env,"fake",confirm,s)).status,403);
  s.dependencies.verifyFirebaseIdToken=async()=>({ok:false});
  assert.equal((await deleteOwnAccount(env,"fake",confirm,s)).status,401);
  assert.equal(s.docs.size,2);
});

import { requiredApiKey } from "./account-service.js";
import { verifyFirebaseIdToken, deleteAuthUser, deleteQueuedIdentity } from "./firebase-auth-rest.js";
import { firestoreFields, getPrivateDocument, listPrivateDocuments, commitPrivateWrites, queryPrivateDocuments } from "./firestore-rest.js";
import { memberPath } from "./community-service.js";
import { purgeCommunityMember } from "./community-purge.js";
import { EDITIONS } from "./edition-scope.js";
import { COHORT_STARTS } from "./platform-policy.js";
import { eraseClosingWrites } from "./eps-closing-service.js";
import { initialControlPath } from "./initial-control-service.js";

const queue = "accountErasure";
const defaults = { verifyFirebaseIdToken, deleteAuthUser, deleteQueuedIdentity, getPrivateDocument,
  listPrivateDocuments, commitPrivateWrites, queryPrivateDocuments, firestoreFields };
const del = path => ({ mode:"delete", path });
const id = doc => doc.name.split("/").at(-1);
const valid = uid => typeof uid === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
async function commit(env, deps, writes) {
  for (let i=0; i<writes.length; i+=10) {
    const result = await deps.commitPrivateWrites(env,writes.slice(i,i+10));
    if (!result.committed) throw Error("Retry deletion");
  }
}

// Recorrer hijos antes que padres. Firestore puede conservar subcolecciones sin padre.
async function clearCollection(env, deps, collection, child) {
  let token = "";
  do {
    const page = await deps.listPrivateDocuments(env,collection,50,token,Boolean(child));
    const paths = (page.documents || []).map(doc => collection+"/"+id(doc));
    if (child) for (const path of paths) await clearCollection(env,deps,path+"/"+child);
    await commit(env,deps,paths.map(del));
    token = page.nextPageToken;
  } while(token);
}

async function clearLinked(env,deps,collection,field,uid) {
  for (;;) {
    const {documents} = await deps.queryPrivateDocuments(env,collection,{equal:{field,value:uid},limit:50});
    await commit(env,deps,documents.map(doc=>del(collection+"/"+id(doc))));
    if (documents.length < 50) return;
  }
}

async function eraseData(env,uid,deps) {
  const control = await deps.getPrivateDocument(env,initialControlPath(uid));
  const namespace = control?.fields?.photoNamespace?.stringValue;
  // El control crea un espacio vacío incluso en builds sin carga remota.
  if (namespace && (env.PRIVATE_PHOTOS || env.BASELINE_PHOTOS_ENABLED !== "false")) {
    if (!/^[0-9a-f-]{36}$/.test(namespace)) throw Error("Invalid photo namespace");
    await env.PRIVATE_PHOTOS.delete(["fr","pe","es"].map(pose=>`initial-controls/${namespace}/${pose}.jpg`));
  }
  if (!await purgeCommunityMember(env,uid,{dependencies:deps})) throw Error("Retry community");
  for (const groupId of Object.keys(COHORT_STARTS)) {
    await commit(env,deps,await eraseClosingWrites(env,{uid,groupId},{dependencies:deps}));
  }
  for (const edition of Object.keys(EDITIONS)) {
    const root = "editions/"+edition, person = root+"/participants/"+uid;
    for (const collection of ["progress","privateAssessments","privateProfile"]) {
      await clearCollection(env,deps,person+"/"+collection);
    }
    await clearCollection(env,deps,person+"/privateAwards","approvals");
    await clearCollection(env,deps,person+"/privateEps","operations");
    await commit(env,deps,[del(person),del("enrollments/"+edition+"_"+uid),
      ...["rankingProgress","rankingReviews","epsReviews"].map(key=>del(root+"/"+key+"/"+uid))]);
  }
  await clearLinked(env,deps,"adminAudit","targetUid",uid);
  await clearLinked(env,deps,"sandboxOrders","uid",uid);
  await clearLinked(env,deps,"sandboxPaymentAudit","uid",uid);
  // No se crean facturas reales. Si existen comprobantes, conservar solo los datos fiscales mínimos.
  for (const collection of ["payments","invoices"]) {
    const keep = new Set(["amount","amountMinor","currency","paidAt","issuedAt","invoiceNumber","taxAmount","transactionId"]);
    for (;;) {
      const {documents} = await deps.queryPrivateDocuments(env,collection,{equal:{field:"uid",value:uid},limit:50});
      await commit(env,deps,documents.map(doc=>({mode:"update",path:collection+"/"+id(doc),updateTime:doc.updateTime,
        fields:firestoreFields({anonymized:true}),deleteFields:Object.keys(doc.fields).filter(k=>!keep.has(k)&&k!=="anonymized")})));
      if (documents.length<50) break;
    }
  }
  await clearLinked(env,deps,"usernames","uid",uid);
  await commit(env,deps,[del("pushSubscriptions/"+uid),del("sandboxPaymentAttempts/"+uid),del("participants/"+uid),del("privateAccounts/"+uid)]);
}

async function finish(env,uid,deps,token) {
  const path = queue+"/"+uid;
  const job = await deps.getPrivateDocument(env,path);
  if (!job || !valid(uid)) return;
  if (!job.fields?.authOnly?.booleanValue) {
    await eraseData(env,uid,deps);
    await commit(env,deps,[{mode:"update",path,updateTime:job.updateTime,fields:firestoreFields({authOnly:true})}]);
  }
  const result = token && await deps.deleteAuthUser(requiredApiKey(env),token);
  if (!result?.ok) await deps.deleteQueuedIdentity(env,uid);
  await commit(env,deps,[del(path)]);
}

export async function deleteOwnAccount(env,token,body,{dependencies={}}={}) {
  if (body?.confirm !== "BORRAR" || Object.keys(body).length!==1) return {ok:false,status:400};
  const deps = {...defaults,...dependencies};
  const auth = await deps.verifyFirebaseIdToken(requiredApiKey(env),token);
  const uid = auth.uid;
  if (!auth.ok || !valid(uid)) return {ok:false,status:401};
  const read = path=>deps.getPrivateDocument(env,path);
  if (!await read(queue+"/"+uid)) {
    const [profile,admin,member] = await Promise.all([read("participants/"+uid),read("adminAccess/"+uid),read(memberPath(uid))]);
    if (!profile || admin || (env.ADMIN_UID_ALLOWLIST||"").split(",").map(s=>s.trim()).includes(uid)) return {ok:false,status:403};
    // Cortar el acceso y la visibilidad, y registrar el trabajo en un único commit.
    const writes = [
      del("instagramChanges/"+uid),
      {mode:"create",path:queue+"/"+uid,fields:firestoreFields({requestedAt:new Date()})},
      {mode:"update",path:"participants/"+uid,updateTime:profile.updateTime,
        fields:firestoreFields({accountStatus:"deleting",rankingConsent:false})},
    ];
    if (member) writes.push({mode:"update",path:memberPath(uid),updateTime:member.updateTime,
      fields:firestoreFields({communityConsent:false,communityPurging:true})});
    await commit(env,deps,writes);
  }
  try { await finish(env,uid,deps,token); return {ok:true,pending:false}; }
  catch { return {ok:true,pending:true}; }
}

export async function retryErasures(env,{dependencies={}}={}) {
  const deps = {...defaults,...dependencies};
  const jobs = await deps.listPrivateDocuments(env,queue,5);
  for (const job of jobs.documents || []) {
    try { await finish(env,id(job),deps); } catch { /* El marcador sigue hasta completar Auth. */ }
  }
}

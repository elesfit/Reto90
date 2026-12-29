import { authorizeParticipantEdition } from "./account-service.js";
import { authorizeAdministrator } from "./admin-service.js";
import { getPrivateDocument, listPrivateDocuments, firestoreFields, commitPrivateWrites, batchGetPrivateDocuments } from "./firestore-rest.js";
import { sanitizeInitialJpeg } from "./initial-photo-service.js";

// Un documento privado por par. Jamás se copian fotos de controles, beta o comunidad.
const collection = "instagramChanges";
const version = "instagram-highlights-v1";
const slots = ["start","now"];
const defaults = { authorizeParticipantEdition, authorizeAdministrator, getPrivateDocument,
  listPrivateDocuments, commitPrivateWrites, batchGetPrivateDocuments };
const fail = status => ({ok:false,status});
const pathOf = uid => collection+"/"+uid;
function pair(doc) {
  const f=doc?.fields || {};
  const photos={};
  for (const slot of slots) {
    if (f[slot+"Permission"]?.stringValue!==version || !f[slot+"At"]?.timestampValue || !f[slot]?.bytesValue) continue;
    photos[slot]={jpeg:f[slot].bytesValue,at:f[slot+"At"].timestampValue};
  }
  return photos;
}
function photoFields(body) {
  if (typeof body.jpeg!=="string" || body.jpeg.length>440000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.jpeg)) throw Error();
  const bytes=sanitizeInitialJpeg(Uint8Array.from(atob(body.jpeg),c=>c.charCodeAt(0)));
  return firestoreFields({[body.slot]:bytes,[body.slot+"Permission"]:version,[body.slot+"At"]:new Date()});
}

export async function ownChanges(env,token,body,{dependencies={}}={}) {
  const deps={...defaults,...dependencies};
  const access=await deps.authorizeParticipantEdition(env,token,"ELESFIT_90");
  if (!access.ok) return access;
  const path=pathOf(access.uid), profile="participants/"+access.uid;
  const [doc,user]=await Promise.all([deps.getPrivateDocument(env,path),deps.getPrivateDocument(env,profile)]);
  if (user?.fields?.accountStatus?.stringValue!=="active") return fail(403);
  if (body===undefined) return {ok:true,photos:pair(doc),revision:doc?.updateTime||null};
  if (!slots.includes(body?.slot) || typeof body.consent!=="boolean" ||
      Object.keys(body).some(k=>!["slot","revision","consent",...(body.consent?["jpeg"]:[])].includes(k))) return fail(400);
  if (body.revision!==(doc?.updateTime||null)) return fail(409);
  const {slot}=body;
  let write;
  if (body.consent) {
    if (pair(doc)[slot]) return fail(409); // primero retirar, luego elegir otra foto
    let fields;
    try { fields=photoFields(body); } catch { return fail(400); }
    write=doc ? {mode:"update",path,updateTime:doc.updateTime,fields} : {mode:"create",path,fields};
  } else {
    if (!doc) return {ok:true,photos:{},revision:null};
    write=pair(doc)[slot==="now"?"start":"now"] ?
      {mode:"update",path,updateTime:doc.updateTime,fields:{},deleteFields:[slot,slot+"At",slot+"Permission"]} :
      {mode:"delete",path,updateTime:doc.updateTime};
  }
  // Impide crear una copia mientras se borra la cuenta.
  const saved=await deps.commitPrivateWrites(env,[{mode:"update",path:profile,updateTime:user.updateTime,fields:firestoreFields({accountStatus:"active"})},write]);
  if (!saved.committed) return fail(409);
  const current=await deps.getPrivateDocument(env,path);
  return {ok:true,photos:pair(current),revision:current?.updateTime||null};
}

export async function listChanges(env,token,cursor="",{dependencies={}}={}) {
  const deps={...defaults,...dependencies};
  if (!await deps.authorizeAdministrator(env,token)) return fail(403);
  if (typeof cursor!=="string"||cursor.length>2048) return fail(400);
  const page=await deps.listPrivateDocuments(env,collection,4,cursor);
  const docs=page.documents||[], path=d=>"participants/"+d.name.split("/").at(-1);
  const people=docs.length ? await deps.batchGetPrivateDocuments(env,docs.map(path),["accountStatus"]) : new Map();
  const items=[];
  for (const doc of docs) {
    const photos=pair(doc);
    if (people.get(path(doc))?.fields?.accountStatus?.stringValue==="active" && Object.keys(photos).length) items.push(photos);
  }
  return {ok:true,items,cursor:page.nextPageToken||""};
}

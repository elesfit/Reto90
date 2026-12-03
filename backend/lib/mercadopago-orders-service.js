import {verifyFirebaseIdToken} from './firebase-auth-rest.js';
import {getPrivateDocument,commitPrivateWrites,firestoreFields} from './firestore-rest.js';
import {ordersEnabled,sandboxOffer,createOrdersClient,isOrderReference,isTestOrderId,verifyOrderNotification} from './mercadopago-orders.js';
import {planCapacity} from './commercial-capacity.js';
const CAPACITY_PATH='sandboxCommercialCapacity/ELESFIT_90';
const defaults={verifyFirebaseIdToken,getPrivateDocument,commitPrivateWrites,firestoreFields,createOrdersClient,verifyOrderNotification,uuid:()=>crypto.randomUUID(),now:()=>new Date()};
const enrollmentPath=uid=>`enrollments/ELESFIT_90_${uid}`;
const orderPath=ref=>`sandboxOrders/${ref}`;
const attemptPath=uid=>`sandboxPaymentAttempts/${uid}`;
const fields=doc=>Object.fromEntries(Object.entries(doc?.fields||{}).map(([k,v])=>[k,v.stringValue??(v.integerValue!==undefined?Number(v.integerValue):v.booleanValue??v.timestampValue)]));
const safeUid=uid=>typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid);
function configured(env){return ordersEnabled(env)&&typeof env.FIREBASE_WEB_API_KEY==='string'&&env.FIREBASE_WEB_API_KEY&&env.FIREBASE_WEB_API_KEY!=='AIzaSyDomvtDYTUvj4f6aowv85oWQHi9zkGjWBk';}
async function identity(env,token,deps){const v=await deps.verifyFirebaseIdToken(env.FIREBASE_WEB_API_KEY,token);if(!v.ok||v.emailVerified!==true||!safeUid(v.uid))return null;const p=fields(await deps.getPrivateDocument(env,`participants/${v.uid}`));return p.accountStatus==='active'?v.uid:null;}
async function ownedOrder(env,uid,deps){const a=fields(await deps.getPrivateDocument(env,attemptPath(uid)));if(!isOrderReference(a.reference))return null;const doc=await deps.getPrivateDocument(env,orderPath(a.reference)),order=fields(doc);if(order.uid!==uid||order.reference!==a.reference||order.editionId!=='ELESFIT_90'||order.environment!=='sandbox')throw Error('Invalid order ownership');return {doc,order};}
const result=order=>({ok:true,reference:order.reference,state:order.state,entitlement:order.entitlement||'held',...(order.checkoutUrl&&order.state==='pending'?{checkoutUrl:order.checkoutUrl}:{})});
export async function createSandboxRetoOrder(env,token,{dependencies=defaults}={}){
  const d=dependencies;if(!configured(env))return {ok:false,status:503};const uid=await identity(env,token,d);if(!uid)return {ok:false,status:403};
  let existing=await ownedOrder(env,uid,d);if(existing?.order.providerOrderId)return result(existing.order);
  if(!existing){const en=fields(await d.getPrivateDocument(env,enrollmentPath(uid)));if(en.uid!==uid||en.editionId!=='ELESFIT_90'||en.status!=='pending')return {ok:false,status:409};const offer=sandboxOffer(env),reference=d.uuid();if(!isOrderReference(reference))throw Error('Invalid generated reference');const capacity=await d.getPrivateDocument(env,CAPACITY_PATH);if(!capacity?.updateTime)return {ok:false,status:503};const tier=env.MP_SANDBOX_CAPACITY_TIER;if(!['founder','normal'].includes(tier))return {ok:false,status:503};const next=planCapacity(fields(capacity),tier,'reserve');if(!next)return {ok:false,status:409};const order={reference,uid,editionId:'ELESFIT_90',environment:'sandbox',groupId:offer.groupId,amountMinor:offer.amountMinor,state:'pending',entitlement:'held',capacityTier:tier,capacityState:'held',createdAt:d.now()};const saved=await d.commitPrivateWrites(env,[{mode:'create',path:orderPath(reference),fields:d.firestoreFields(order)},{mode:'create',path:attemptPath(uid),fields:d.firestoreFields({reference,createdAt:d.now()})},{mode:'update',path:CAPACITY_PATH,updateTime:capacity.updateTime,fields:d.firestoreFields(next)}]);if(!saved.committed)return {ok:false,status:409};existing=await ownedOrder(env,uid,d);if(!existing)throw Error('Order not persisted');}
  const {doc,order}=existing;if(order.capacityState!=='held')return {ok:false,status:409};const current=fields(await d.getPrivateDocument(env,enrollmentPath(uid)));if(current.uid!==uid||current.editionId!=='ELESFIT_90'||current.status!=='pending')return {ok:false,status:409};const created=await d.createOrdersClient(env).create({reference:order.reference,amountMinor:order.amountMinor});
  const patch={providerOrderId:created.providerOrderId,checkoutUrl:created.checkoutUrl,providerUpdatedAt:created.providerUpdatedAt};const saved=await d.commitPrivateWrites(env,[{mode:'update',path:orderPath(order.reference),updateTime:doc.updateTime,fields:d.firestoreFields(patch)}]);if(!saved.committed)return {ok:false,status:409};return result({...order,...patch});
}
export async function getSandboxRetoOrder(env,token,{dependencies=defaults}={}){const d=dependencies;if(!configured(env))return {ok:false,status:503};const uid=await identity(env,token,d);if(!uid)return {ok:false,status:403};const found=await ownedOrder(env,uid,d);return found?result(found.order):{ok:true,state:'none'};}
export async function refreshSandboxRetoOrder(env,token,{dependencies=defaults}={}){const d=dependencies;if(!configured(env))return {ok:false,status:503};const uid=await identity(env,token,d);if(!uid)return {ok:false,status:403};const found=await ownedOrder(env,uid,d);if(!found||!isTestOrderId(found.order.providerOrderId))return {ok:false,status:409};const observation=await d.createOrdersClient(env).get(found.order.providerOrderId);const reconciled=await reconcileSandboxOrder(env,observation,{dependencies:d});if(!reconciled.ok)return reconciled;const latest=await ownedOrder(env,uid,d);return result(latest.order);}

export async function reconcileSandboxOrder(env,observation,{dependencies=defaults}={}){
  const d=dependencies;if(!configured(env)||!isOrderReference(observation?.reference)||!isTestOrderId(observation.providerOrderId))return {ok:false,status:503};
  const path=orderPath(observation.reference),doc=await d.getPrivateDocument(env,path),order=fields(doc);
  if(!doc||!safeUid(order.uid)||order.reference!==observation.reference||order.providerOrderId!==observation.providerOrderId||order.amountMinor!==observation.amountMinor||order.environment!=='sandbox'||order.editionId!=='ELESFIT_90'||!['ene27','abr27'].includes(order.groupId))return {ok:false,status:409};
  if(order.providerUpdatedAt&&observation.providerUpdatedAt<order.providerUpdatedAt)return {ok:true,duplicate:true};
  if(order.providerUpdatedAt===observation.providerUpdatedAt&&order.providerStatus&&order.providerStatus!==observation.providerStatus)return {ok:false,status:409};
  const patch={state:observation.state,providerStatus:observation.providerStatus,providerUpdatedAt:observation.providerUpdatedAt};
  const writes=[],mark=`mp-sandbox:${order.reference}`;
  if(observation.state==='approved'&&order.capacityState==='released')patch.state='review';
  if(['approved','canceled-unpaid'].includes(observation.state)&&order.capacityState==='held'){const capacity=await d.getPrivateDocument(env,CAPACITY_PATH);if(!capacity?.updateTime)return {ok:false,status:503};const next=planCapacity(fields(capacity),order.capacityTier,observation.state==='approved'?'confirm':'release-confirmed-unpaid');patch.capacityState=observation.state==='approved'?'sold':'released';writes.push({mode:'update',path:CAPACITY_PATH,updateTime:capacity.updateTime,fields:d.firestoreFields(next)});}
  const [p,e]=await Promise.all([d.getPrivateDocument(env,`participants/${order.uid}`),d.getPrivateDocument(env,enrollmentPath(order.uid))]),participant=fields(p),en=fields(e);
  if(en.uid!==order.uid||en.editionId!=='ELESFIT_90')return {ok:false,status:409};
  if(observation.state==='approved'&&(patch.capacityState==='sold'||order.capacityState==='sold')&&order.entitlement==='held'&&env.MP_SANDBOX_AUTO_ENROLL==='true'&&participant.accountStatus==='active'&&en.status==='pending'){
    patch.entitlement='granted';writes.push({mode:'update',path:enrollmentPath(order.uid),updateTime:e.updateTime,fields:d.firestoreFields({status:'approved',groupId:order.groupId,reviewedBy:mark,reviewedAt:d.now()})},{mode:'update',path:`participants/${order.uid}`,updateTime:p.updateTime,fields:d.firestoreFields({accountStatus:'active'})});
  }else if(observation.state==='review-reversal'&&order.entitlement==='granted'&&en.status==='approved'&&en.reviewedBy===mark){patch.entitlement='revoked';writes.push({mode:'update',path:enrollmentPath(order.uid),updateTime:e.updateTime,fields:d.firestoreFields({status:'rejected',rejectionReason:'Pago de prueba requiere revisión',reviewedAt:d.now()})});}
  // Never grant again after a recorded reversal; administrator decisions win.
  if(order.entitlement==='revoked'&&observation.state==='approved')patch.state='review';
  if(!writes.length&&order.state===patch.state&&order.providerUpdatedAt===patch.providerUpdatedAt)return {ok:true,duplicate:true};
  if(patch.entitlement||patch.capacityState)writes.push({mode:'create',path:`sandboxPaymentAudit/${d.uuid()}`,fields:d.firestoreFields({uid:order.uid,reference:order.reference,action:patch.entitlement||patch.capacityState,createdAt:d.now()})});
  writes.unshift({mode:'update',path,updateTime:doc.updateTime,fields:d.firestoreFields(patch)});
  const saved=await d.commitPrivateWrites(env,writes);return saved.committed?{ok:true}:{ok:false,status:409};
}
export async function handleSandboxOrderWebhook(env,request,{dependencies=defaults}={}){
  if(!configured(env))return {ok:false,status:503};const d=dependencies;let id;try{id=await d.verifyOrderNotification(env,request);}catch{return {ok:false,status:401};}const observation=await d.createOrdersClient(env).get(id);return reconcileSandboxOrder(env,observation,{dependencies:d});
}

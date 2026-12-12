import { createMercadoPagoSandboxClient } from "./mercadopago-sandbox-client.js";

// Defensive, sandbox-only validation. No HTTP route, ack, enrollment mutation
// or durable event handling; a future receiver must persist before acknowledging.
const encoder=new TextEncoder();
const MAX_SKEW_MS=5*60*1000;
export async function verifyMercadoPagoSandboxNotification(env,request,{now=Date.now()}={}){
  if(env?.ELESFIT_ENVIRONMENT!=="staging"||env.MP_SANDBOX_ENABLED!=="true"||env.MP_SANDBOX_CREDENTIALS_CONFIRMED!=="true")throw Error("Sandbox notifications disabled");
  const secret=env.MP_SANDBOX_WEBHOOK_SECRET;
  if(typeof secret!=="string"||secret.length<20||secret.length>512||!Number.isFinite(now))throw Error("Sandbox notifications not configured");
  if(request.method!=="POST")throw Error("Invalid notification method");
  const query=new URL(request.url).searchParams,ids=query.getAll("data.id"),types=query.getAll("type");
  if(ids.length!==1||! /^[1-9]\d{0,19}$/.test(ids[0])||types.length!==1||types[0]!=="payment")throw Error("Invalid payment notification");
  const requestId=request.headers.get("x-request-id")||"",signature=request.headers.get("x-signature")||"";
  if(! /^[A-Za-z0-9_-]{1,128}$/.test(requestId)||signature.length>256)throw Error("Invalid notification headers");
  const fields=signature.split(",").map(part=>part.trim().split("="));
  if(fields.length!==2||fields.some(pair=>pair.length!==2)||new Set(fields.map(pair=>pair[0])).size!==2)throw Error("Invalid notification signature");
  const {ts,v1}=Object.fromEntries(fields);
  if(! /^(?:\d{10}|\d{13})$/.test(ts??"")||! /^[a-f0-9]{64}$/i.test(v1??""))throw Error("Invalid notification signature");
  const timestamp=Number(ts)*(ts.length===10?1000:1);
  if(Math.abs(timestamp-now)>MAX_SKEW_MS)throw Error("Notification requires reconciliation");
  const digest=Uint8Array.from(v1.match(/../g),hex=>parseInt(hex,16));
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  const valid=await crypto.subtle.verify("HMAC",key,digest,encoder.encode(`id:${ids[0]};request-id:${requestId};ts:${ts};`));
  if(!valid)throw Error("Invalid notification signature");
  // Body is not an authoritative payment observation; never retain it.
  return Object.freeze({paymentId:ids[0],requestId,timestamp});
}
export async function inspectMercadoPagoSandboxNotification(env,request,{now=Date.now(),fetchImpl=fetch}={}){
  const verified=await verifyMercadoPagoSandboxNotification(env,request,{now});
  const observation=await createMercadoPagoSandboxClient(env,{fetchImpl}).getVerifiedPayment(verified.paymentId);
  return {notification:verified,observation};
}

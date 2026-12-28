import { normalizeMercadoPagoSandboxPayment } from "./mercadopago-sandbox.js";

// Read-only provider adapter. No checkout creation, webhooks, writes or routes.
// APP_USR is used by both test and production Checkout Pro credentials; the
// prefix is NOT an environment proof. Merchant and live_mode are checked too.
export function createMercadoPagoSandboxClient(env,{fetchImpl=fetch}={}){
  if(env?.ELESFIT_ENVIRONMENT!=="staging"||env.MP_SANDBOX_ENABLED!=="true"||env.MP_SANDBOX_CREDENTIALS_CONFIRMED!=="true")throw Error("Mercado Pago sandbox disabled");
  const merchantId=env.MP_SANDBOX_MERCHANT_ID,token=env.MP_SANDBOX_ACCESS_TOKEN;
  if(typeof merchantId!=="string"||! /^[1-9]\d{0,19}$/.test(merchantId)||typeof token!=="string"||token.length<20||token.length>512||! /^[A-Za-z0-9_-]+$/.test(token))throw Error("Mercado Pago sandbox not configured");
  async function getVerifiedPayment(paymentId){
    if(typeof paymentId!=="string"||! /^[1-9]\d{0,19}$/.test(paymentId))throw Error("Invalid payment ID");
    let response;try{response=await fetchImpl(`https://api.mercadopago.com/v1/payments/${paymentId}`,{method:"GET",headers:{Authorization:`Bearer ${token}`,Accept:"application/json"},redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(10000)});}catch{throw Error("Mercado Pago verification unavailable");}
    if(response.status<200||response.status>=300||!response.ok||!response.body||! /^application\/json(?:\s*;|$)/i.test(response.headers.get("content-type")||"")){await response?.body?.cancel?.();throw Error("Mercado Pago verification unavailable");}
    const reader=response.body.getReader(),parts=[];let bytes=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>256*1024){await reader.cancel();throw Error("Provider response too large");}parts.push(value);}}catch{throw Error("Mercado Pago verification unavailable");}finally{reader.releaseLock();}
    const buffer=new Uint8Array(bytes);let cursor=0;for(const part of parts){buffer.set(part,cursor);cursor+=part.byteLength;}
    let raw;try{raw=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(buffer));}catch{throw Error("Invalid provider response");}
    const observation=normalizeMercadoPagoSandboxPayment(raw,paymentId);
    if(observation.merchantId!==merchantId)throw Error("Mercado Pago sandbox merchant mismatch");
    // Only the minimized, verified observation leaves the method.
    return observation;
  }
  return Object.freeze({getVerifiedPayment});
}

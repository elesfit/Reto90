// Checkout Pro Orders: staging only. Legacy Preferences/payment IDs are not
// accepted. Provider responses are minimized, never logged or persisted raw.
const ID=/^ORDTST[A-Z0-9]{10,64}$/;
const REF=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const isTestOrderId=v=>typeof v==='string'&&ID.test(v);
export const isOrderReference=v=>typeof v==='string'&&REF.test(v);
export function ordersEnabled(env){return env?.ELESFIT_ENVIRONMENT==='staging'&&env?.FIREBASE_PROJECT_ID==='elesfit-90-staging'&&env?.MP_SANDBOX_ENABLED==='true'&&env?.MP_SANDBOX_CREDENTIALS_CONFIRMED==='true'&&typeof env.MP_SANDBOX_ACCESS_TOKEN==='string'&&env.MP_SANDBOX_ACCESS_TOKEN.length>=20&&/^\d{1,20}$/.test(env.MP_SANDBOX_MERCHANT_ID||'')&&/^\d{1,20}$/.test(env.MP_SANDBOX_APPLICATION_ID||'');}
export function sandboxOffer(env){const amount=Number(env.MP_SANDBOX_AMOUNT_MINOR);if(!ordersEnabled(env)||!Number.isSafeInteger(amount)||amount<100||amount>10_000_000||!['ene27','abr27'].includes(env.MP_SANDBOX_GROUP_ID))throw Error('Sandbox offer not configured');return {amountMinor:amount,groupId:env.MP_SANDBOX_GROUP_ID};}
// Read-only preflight independent of Firebase. Never returns a credential,
// profile or inferred production authorization; matching seller is necessary
// but not sufficient to prove sandbox application scope.
export async function validateSandboxSeller(env,{fetchImpl=fetch}={}){
  if(env?.ELESFIT_ENVIRONMENT!=='staging'||env.MP_SANDBOX_ENABLED!=='false'||typeof env.MP_SANDBOX_ACCESS_TOKEN!=='string'||env.MP_SANDBOX_ACCESS_TOKEN.length<20||!/^\d{1,20}$/.test(env.MP_SANDBOX_MERCHANT_ID||''))return {ok:false,reason:'configuration'};
  try {
    const res=await fetchImpl('https://api.mercadopago.com/users/me',{method:'GET',headers:{Authorization:`Bearer ${env.MP_SANDBOX_ACCESS_TOKEN}`,Accept:'application/json'},redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(res.status<200||res.status>=300||!res.ok) { await res.body?.cancel?.(); const reason=res.status===401?'credential-rejected':res.status===403?'provider-forbidden':res.status===429?'provider-rate-limit':'provider-unavailable'; return {ok:false,reason}; }
    let data;try{data=await providerJson(res);}catch{return {ok:false,reason:'unexpected-response'};}
    if(!data||!/^\d{1,20}$/.test(String(data.id)))return {ok:false,reason:'unexpected-response'};
    const sellerMatches=String(data.id)===env.MP_SANDBOX_MERCHANT_ID,testAccount=Array.isArray(data.tags)&&data.tags.includes('test_user');
    return {ok:sellerMatches&&testAccount,sellerMatches,testAccount,applicationVerified:false,...(!sellerMatches?{reason:'seller-mismatch'}:!testAccount?{reason:'test-account-unconfirmed'}:{})};
  }catch{return {ok:false,reason:'provider-unavailable'};}
}
function minor(value){if(typeof value!=='string'||!/^\d{1,8}(?:\.\d{1,2})?$/.test(value))throw Error('Invalid provider amount');const [whole,dec='']=value.split('.');return Number(whole)*100+Number(dec.padEnd(2,'0'));}
function money(n){return `${Math.floor(n/100)}.${String(n%100).padStart(2,'0')}`;}
export function normalizeOrder(raw,env,expectedId){
  if(!ordersEnabled(env)||!isTestOrderId(raw?.id)||(expectedId&&raw.id!==expectedId)||raw.live_mode===true||raw.country_code!=='ARG'||raw.currency!=='ARS'||String(raw.user_id)!==env.MP_SANDBOX_MERCHANT_ID||String(raw.integration_data?.application_id)!==env.MP_SANDBOX_APPLICATION_ID||raw.type!=='online'||raw.processing_mode!=='manual'||!isOrderReference(raw.external_reference))throw Error('Order environment or identity mismatch');
  const amountMinor=minor(raw.total_amount),paidMinor=minor(raw.total_paid_amount),payment=raw.transactions?.payments??[],refunds=raw.transactions?.refunds??[],chargebacks=raw.transactions?.chargebacks??[];
  if(!Array.isArray(payment)||!Array.isArray(refunds)||!Array.isArray(chargebacks)||payment.length>30||refunds.length>30||chargebacks.length>30)throw Error('Invalid order transactions');
  const credited=payment.filter(p=>p.status==='processed'&&p.status_detail==='accredited');
  const approved=raw.status==='processed'&&raw.status_detail==='accredited'&&paidMinor===amountMinor&&credited.length===1&&minor(credited[0].paid_amount)===amountMinor&&minor(credited[0].amount)===amountMinor&&refunds.length===0&&chargebacks.length===0;
  const reversed=['refunded','charged_back'].includes(raw.status)||raw.status_detail==='partially_refunded'||refunds.length>0||chargebacks.length>0;
  // A failed payment may be retried; only an unequivocally canceled, unpaid
  // order without transactions can release capacity automatically.
  const canceled=raw.status==='canceled'&&raw.status_detail==='canceled'&&paidMinor===0&&payment.length===0&&refunds.length===0&&chargebacks.length===0;
  const date=Date.parse(raw.last_updated_date);if(!Number.isFinite(date))throw Error('Invalid provider date');
  return {providerOrderId:raw.id,reference:raw.external_reference,amountMinor,paidMinor,providerStatus:raw.status,providerUpdatedAt:new Date(date).toISOString(),state:reversed?'review-reversal':approved?'approved':canceled?'canceled-unpaid':raw.status==='failed'?'rejected':['created','processing','action_required'].includes(raw.status)?'pending':'review'};
}
async function providerJson(response){if(response.status<200||response.status>=300||!response.ok||!response.body||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')){await response?.body?.cancel?.();throw Error('Orders API unavailable');}const reader=response.body.getReader();let length=0;const parts=[];try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>256*1024){await reader.cancel();throw Error('Orders response too large');}parts.push(value);}}finally{reader.releaseLock();}const out=new Uint8Array(length);let offset=0;for(const p of parts){out.set(p,offset);offset+=p.length;}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(out));}
export function createOrdersClient(env,{fetchImpl=fetch}={}){
  if(!ordersEnabled(env))throw Error('Orders sandbox disabled');
  async function call(path,options={}){const r=await fetchImpl(`https://api.mercadopago.com${path}`,{...options,headers:{Authorization:`Bearer ${env.MP_SANDBOX_ACCESS_TOKEN}`,Accept:'application/json',...options.headers},redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(10000)});return providerJson(r);}
  return {async get(id){if(!isTestOrderId(id))throw Error('Not a sandbox order');return normalizeOrder(await call(`/v1/orders/${id}`),env,id);},async create({reference,amountMinor}){if(!isOrderReference(reference)||!Number.isSafeInteger(amountMinor)||amountMinor<100||amountMinor>10_000_000)throw Error('Invalid order');const amount=money(amountMinor);const raw=await call('/v1/orders',{method:'POST',headers:{'Content-Type':'application/json','X-Idempotency-Key':reference},body:JSON.stringify({type:'online',processing_mode:'manual',capture_mode:'automatic_async',expiration_time:'P1D',total_amount:amount,external_reference:reference,description:'ELESFIT Reto90 - PRUEBA',items:[{external_code:'reto90-sandbox',title:'Reto ELESFIT 90 - PRUEBA',quantity:1,unit_price:amount}],config:{online:{success_url:'https://elesfit.com.ar/Reto90-staging/mapa/',failure_url:'https://elesfit.com.ar/Reto90-staging/mapa/',pending_url:'https://elesfit.com.ar/Reto90-staging/mapa/'}}})});const normalized=normalizeOrder(raw,env);if(normalized.reference!==reference||normalized.amountMinor!==amountMinor)throw Error('Order mismatch');const url=new URL(raw.checkout_url);if(url.origin!=='https://www.mercadopago.com.ar'||url.pathname!=='/checkout/v1/redirect'||url.searchParams.get('order_id')!==normalized.providerOrderId||url.username||url.password||url.hash)throw Error('Invalid sandbox checkout');return {...normalized,checkoutUrl:url.href};}};
}

export async function verifyOrderNotification(env,request,{now=Date.now()}={}){
  if(!ordersEnabled(env)||typeof env.MP_SANDBOX_WEBHOOK_SECRET!=='string'||env.MP_SANDBOX_WEBHOOK_SECRET.length<20||request.method!=='POST')throw Error('Webhook not configured');
  const q=new URL(request.url).searchParams,ids=q.getAll('data.id'),types=q.getAll('type');if(ids.length!==1||!isTestOrderId(ids[0])||types.length!==1||types[0]!=='order')throw Error('Invalid order notification');
  const rid=request.headers.get('x-request-id')||'',header=request.headers.get('x-signature')||'';if(!/^[A-Za-z0-9_-]{1,128}$/.test(rid)||header.length>256)throw Error('Invalid signature');
  const parts=header.split(',').map(v=>v.trim().split('='));if(parts.length!==2||parts.some(p=>p.length!==2)||new Set(parts.map(p=>p[0])).size!==2)throw Error('Invalid signature');const {ts,v1}=Object.fromEntries(parts);if(!/^(?:\d{10}|\d{13})$/.test(ts||'')||! /^[a-f0-9]{64}$/i.test(v1||'')||Math.abs(Number(ts)*(ts.length===10?1000:1)-now)>300_000)throw Error('Invalid signature timestamp');
  const encoder=new TextEncoder(),key=await crypto.subtle.importKey('raw',encoder.encode(env.MP_SANDBOX_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  const valid=await crypto.subtle.verify('HMAC',key,Uint8Array.from(v1.match(/../g),h=>parseInt(h,16)),encoder.encode(`id:${ids[0].toLowerCase()};request-id:${rid};ts:${ts};`));if(!valid)throw Error('Invalid signature');return ids[0];
}

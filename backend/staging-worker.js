import worker from './cloudflare-worker.js';
import {ordersEnabled} from './lib/mercadopago-orders.js';
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers});
export default {scheduled: worker.scheduled, async fetch(request,env,ctx){
  const url=new URL(request.url);
  if(url.hostname!=='api-staging.elesfit.com.ar'||env?.ELESFIT_ENVIRONMENT!=='staging'||env?.FIREBASE_PROJECT_ID!=='elesfit-90-staging')return json({ok:false},503);
  let firebaseConfigured=false;try{const account=JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON||'{}');firebaseConfigured=typeof env.FIREBASE_WEB_API_KEY==='string'&&env.FIREBASE_WEB_API_KEY.length>10&&env.FIREBASE_WEB_API_KEY!=='AIzaSyDomvtDYTUvj4f6aowv85oWQHi9zkGjWBk'&&account.project_id==='elesfit-90-staging'&&typeof account.private_key==='string'&&account.private_key.startsWith('-----BEGIN PRIVATE KEY-----');}catch{}
  if(url.pathname==='/health'&&request.method==='GET')return json({ok:true,service:'elesfit-90-api-staging',stage:'orders-prepared',firebaseConfigured,paymentsEnabled:firebaseConfigured&&ordersEnabled(env),autoEnrollment:firebaseConfigured&&ordersEnabled(env)&&env.MP_SANDBOX_AUTO_ENROLL==='true'});
  if(!firebaseConfigured)return json({ok:false,error:'Staging not configured'},503);
  return worker.fetch(request,env,ctx);
}};

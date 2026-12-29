#!/usr/bin/env node
// Local structural check only. Does not call Cloudflare/Firebase, deploy files,
// read tokens from external accounts, or print configuration values.
import { pathToFileURL } from "node:url";
import { resolveStagingConfig } from "./build-staging.mjs";
import { resolveStagingTestCalendar, resolveStagingBetaEnd } from "./staging-calendar.mjs";

export const LIMITERS=Object.freeze(["REGISTER_LIMITER","LOGIN_LIMITER","RECOVERY_LIMITER","EDITION_LIMITER","RANKING_LIMITER","ADMIN_LIMITER"]);
export function assessStagingConfig(env=process.env){
  let web=null;try{web=resolveStagingConfig(env);}catch{}
  const checks=[];const add=(id,ok,required=true)=>checks.push({id,ok:!!ok,required});
  add("frontend-isolated-config",!!web);
  let validCalendar=true;try{resolveStagingTestCalendar(env);}catch{validCalendar=false;}add("test-calendar-if-configured",validCalendar);
  let validBetaEnd=true;try{resolveStagingBetaEnd(env);}catch{validBetaEnd=false;}add("beta-end-if-configured",validBetaEnd);
  add("worker-is-staging",env.ELESFIT_ENVIRONMENT==="staging");
  add("worker-project-matches-frontend",!!web&&env.FIREBASE_PROJECT_ID===web.firebaseConfig.projectId);
  add("worker-api-key-matches-frontend",!!web&&env.FIREBASE_WEB_API_KEY===web.firebaseConfig.apiKey);
  let service=null;try{service=JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON||"");}catch{}
  const project=web?.firebaseConfig.projectId;
  add("dedicated-service-account-metadata",!!project&&service?.project_id===project&&service.type==="service_account"&&typeof service.client_email==="string"&&service.client_email==="elesfit-worker-staging@elesfit-90-staging.iam.gserviceaccount.com"&&typeof service.private_key==="string"&&service.private_key.startsWith("-----BEGIN PRIVATE KEY-----"));
  // Namespace IDs are an explicit local manifest; actual bindings and their
  // isolation from production must still be confirmed in Cloudflare.
  let namespaces=null;try{namespaces=JSON.parse(env.ELESFIT_STAGING_RATE_LIMIT_NAMESPACES||"");}catch{}
  const ids=LIMITERS.map(name=>namespaces?.[name]);
  add("six-distinct-rate-limit-namespaces",!!namespaces&&Object.keys(namespaces).length===LIMITERS.length&&ids.every(id=>typeof id==="string"&&/^[1-9]\d{0,9}$/.test(id))&&new Set(ids).size===LIMITERS.length);
  const admins=(env.ADMIN_UID_ALLOWLIST||"").split(",").map(x=>x.trim()).filter(Boolean);
  add("admin-bootstrap-allowlist-present",admins.length>0&&admins.every(uid=>/^[A-Za-z0-9_-]{1,128}$/.test(uid))&&new Set(admins).size===admins.length);
  add("no-unexpected-feature-flags",[undefined,"false","true"].includes(env.BASELINE_SYNC_ENABLED)&&[undefined,"false","true"].includes(env.BASELINE_PHOTOS_ENABLED)&&[undefined,"false","true"].includes(env.WEEKLY_SYNC_ENABLED)&&!(env.BASELINE_PHOTOS_ENABLED==="true"&&env.BASELINE_SYNC_ENABLED!=="true"));
  add("isolated-photo-bucket-if-enabled",env.BASELINE_PHOTOS_ENABLED!=="true"||typeof env.ELESFIT_STAGING_PRIVATE_PHOTOS_BUCKET==="string"&&/^[a-z0-9-]{3,63}$/.test(env.ELESFIT_STAGING_PRIVATE_PHOTOS_BUCKET)&&env.ELESFIT_STAGING_PRIVATE_PHOTOS_BUCKET.includes("staging"));
  add("sandbox-payment-config-if-enabled",[undefined,"false","true"].includes(env.MP_SANDBOX_ENABLED)&&(env.MP_SANDBOX_ENABLED!=="true"||(env.MP_SANDBOX_CREDENTIALS_CONFIRMED==="true"&&typeof env.MP_SANDBOX_MERCHANT_ID==="string"&&/^[1-9]\d{0,19}$/.test(env.MP_SANDBOX_MERCHANT_ID)&&typeof env.MP_SANDBOX_ACCESS_TOKEN==="string"&&env.MP_SANDBOX_ACCESS_TOKEN.length>=20&&env.MP_SANDBOX_ACCESS_TOKEN.length<=512&&/^[A-Za-z0-9_-]+$/.test(env.MP_SANDBOX_ACCESS_TOKEN))));
  return {configurationComplete:checks.every(x=>!x.required||x.ok),checks,remoteValidated:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=assessStagingConfig();
  process.stdout.write(JSON.stringify(result,null,2)+"\n");
  if(!result.configurationComplete)process.exitCode=1;
}

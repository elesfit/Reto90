import test from "node:test";
import assert from "node:assert/strict";
import { assessStagingConfig, LIMITERS } from "../../scripts/check-staging-config.mjs";
const env={
  ELESFIT_STAGING_FIREBASE_API_KEY:"synthetic-public-test-key",ELESFIT_STAGING_FIREBASE_AUTH_DOMAIN:"elesfit-90-staging.firebaseapp.com",ELESFIT_STAGING_FIREBASE_PROJECT_ID:"elesfit-90-staging",ELESFIT_STAGING_FIREBASE_STORAGE_BUCKET:"elesfit-90-staging.firebasestorage.app",ELESFIT_STAGING_FIREBASE_MESSAGING_SENDER_ID:"123456789",ELESFIT_STAGING_FIREBASE_APP_ID:"1:123456789:web:abcdef",ELESFIT_STAGING_API_BASE_URL:"https://api-staging.elesfit.com.ar",
  ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",FIREBASE_WEB_API_KEY:"synthetic-public-test-key",FIREBASE_SERVICE_ACCOUNT_JSON:JSON.stringify({type:"service_account",project_id:"elesfit-90-staging",client_email:"elesfit-worker-staging@elesfit-90-staging.iam.gserviceaccount.com",private_key:"-----BEGIN PRIVATE KEY----- synthetic fixture"}),
  ELESFIT_STAGING_RATE_LIMIT_NAMESPACES:JSON.stringify(Object.fromEntries(LIMITERS.map((name,i)=>[name,String(i+1)]))),ADMIN_UID_ALLOWLIST:"synthetic-admin",BASELINE_SYNC_ENABLED:"true",BASELINE_PHOTOS_ENABLED:"true",ELESFIT_STAGING_PRIVATE_PHOTOS_BUCKET:"elesfit-staging-photos",
};
test("staging preflight confirms only local structure and never prints configuration values",()=>{
  const result=assessStagingConfig(env);assert.equal(result.configurationComplete,true);assert.equal(result.remoteValidated,false);
  const serialized=JSON.stringify(result);for(const value of [env.FIREBASE_WEB_API_KEY,env.ADMIN_UID_ALLOWLIST,"synthetic fixture",env.ELESFIT_STAGING_PRIVATE_PHOTOS_BUCKET])assert.ok(!serialized.includes(value));
});
test("preflight blocks missing, mismatched or nonisolated settings",()=>{
  for(const overrides of [{ELESFIT_ENVIRONMENT:"production"},{FIREBASE_PROJECT_ID:"elesfit-90"},{FIREBASE_WEB_API_KEY:"other"},{FIREBASE_SERVICE_ACCOUNT_JSON:"{}"},{FIREBASE_SERVICE_ACCOUNT_JSON:JSON.stringify({...JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON),client_email:"other@elesfit-90-staging.iam.gserviceaccount.com"})},{ELESFIT_STAGING_RATE_LIMIT_NAMESPACES:JSON.stringify(Object.fromEntries(LIMITERS.map(name=>[name,"1"])))},{ADMIN_UID_ALLOWLIST:""},{BASELINE_SYNC_ENABLED:"false"},{ELESFIT_STAGING_PRIVATE_PHOTOS_BUCKET:"elesfit-photos"}])assert.equal(assessStagingConfig({...env,...overrides}).configurationComplete,false);
  assert.equal(assessStagingConfig({}).configurationComplete,false);
});

test("preflight validates enabled optional payment and weekly sync flags without printing token",()=>{
  assert.equal(assessStagingConfig({...env,WEEKLY_SYNC_ENABLED:"unexpected"}).configurationComplete,false);
  assert.equal(assessStagingConfig({...env,MP_SANDBOX_ENABLED:"true"}).configurationComplete,false);
  const token="synthetic-sandbox-token";const result=assessStagingConfig({...env,WEEKLY_SYNC_ENABLED:"true",MP_SANDBOX_ENABLED:"true",MP_SANDBOX_CREDENTIALS_CONFIRMED:"true",MP_SANDBOX_MERCHANT_ID:"111",MP_SANDBOX_ACCESS_TOKEN:token});
  assert.equal(result.configurationComplete,true);assert.equal(result.remoteValidated,false);assert.ok(!JSON.stringify(result).includes(token));
});

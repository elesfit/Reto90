import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,cp,readFile,rm,mkdir} from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {pathToFileURL} from "node:url";
import {makeWorkerStagingConfig,buildWorkerStaging} from "../../scripts/build-worker-staging.mjs";
import {buildStaging} from "../../scripts/build-staging.mjs";
import {resolveStagingTestCalendar,patchStagingCalendar} from "../../scripts/staging-calendar.mjs";
const env={ELESFIT_ENVIRONMENT:"staging",ELESFIT_STAGING_FIREBASE_API_KEY:"synthetic-public",ELESFIT_STAGING_FIREBASE_AUTH_DOMAIN:"elesfit-90-staging.firebaseapp.com",ELESFIT_STAGING_FIREBASE_PROJECT_ID:"elesfit-90-staging",ELESFIT_STAGING_FIREBASE_STORAGE_BUCKET:"elesfit-90-staging.firebasestorage.app",ELESFIT_STAGING_FIREBASE_MESSAGING_SENDER_ID:"123456789",ELESFIT_STAGING_FIREBASE_APP_ID:"1:123456789:web:abc123",ELESFIT_STAGING_API_BASE_URL:"https://api-staging.elesfit.com.ar",ELESFIT_STAGING_RATE_LIMIT_NAMESPACES:JSON.stringify({REGISTER_LIMITER:"101",LOGIN_LIMITER:"102",RECOVERY_LIMITER:"103",EDITION_LIMITER:"104",RANKING_LIMITER:"105",ADMIN_LIMITER:"106"}),FIREBASE_SERVICE_ACCOUNT_JSON:"secret-fixture-never-copy",MP_SANDBOX_ACCESS_TOKEN:"secret-token-never-copy",ELESFIT_STAGING_TEST_START_1:"2026-11-30",ELESFIT_STAGING_TEST_START_2:"2027-03-01"};
test("paired QA artifacts use the identical calendar and preserve enrollment checks",async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"ef-paired-qa-"));
  try{
    await mkdir(path.join(root,"backend"));await mkdir(path.join(root,"mapa","data"),{recursive:true});await mkdir(path.join(root,"mapa","admin"));await mkdir(path.join(root,"assets"));
    for(const f of ["backend/lib","backend/routes.js","backend/cloudflare-worker.js","mapa/data/weekly-progress-sync.js","mapa/data/progress-repository.js","mapa/legacy-app.js","mapa/admin/admin.js","mapa/sw.js","mapa/firebase-config.js","firestore.rules","storage.rules"])await cp(new URL(`../../${f}`,import.meta.url),path.join(root,f),{recursive:true});
    const [worker,web]=await Promise.all([buildWorkerStaging({env,rootDir:root}),buildStaging({env,rootDir:root})]);
    const manifest=async output=>JSON.parse(await readFile(path.join(output,"STAGING-ONLY.json"),"utf8"));
    assert.deepEqual(await manifest(worker.output),await manifest(web.output));
    const {challengeAccess}=await import(pathToFileURL(path.join(worker.output,"backend/lib/platform-policy.js")));
    const c=worker.calendar.ene27,now=Date.parse("2026-12-03T12:00:00Z");
    const scenario={account:{accountStatus:"active"},enrollment:{status:"approved",groupId:"ene27"},edition:{status:"active",startAt:c.start,endAt:worker.calendar.abr27.end},now};
    assert.deepEqual(challengeAccess(scenario),{state:"read-write",groupId:"ene27",startAt:c.start,endAt:c.end});
    assert.equal(challengeAccess({...scenario,enrollment:{...scenario.enrollment,status:"pending"}}).state,"pending");
    assert.equal(challengeAccess({...scenario,account:{accountStatus:"suspended"}}).state,"blocked");
    assert.equal(challengeAccess({...scenario,now:Date.parse(c.end)}).state,"read-only");
    assert.equal(challengeAccess({...scenario,edition:{...scenario.edition,startAt:"2027-02-01T03:00:00Z"}}).state,"prelaunch");
    assert.match(await readFile(path.join(web.output,"mapa/legacy-app.js"),"utf8"),/PRUEBAS · 2026-11-30/);
    assert.match(await readFile(path.join(root,"mapa/legacy-app.js"),"utf8"),/2027-02-01/);
  }finally{await rm(root,{recursive:true,force:true});}
});
test("worker config pins isolated identity, no routes, six separate namespaces and no secrets",()=>{const c=makeWorkerStagingConfig(env);assert.equal(c.name,"elesfit-90-api-staging");assert.equal(c.workers_dev,false);assert.equal(c.preview_urls,false);assert.equal(c.routes,undefined);assert.equal(c.vars.FIREBASE_PROJECT_ID,"elesfit-90-staging");assert.equal(c.vars.WEEKLY_SYNC_ENABLED,"false");assert.equal(c.ratelimits.length,6);assert.deepEqual(c.triggers,{crons:[]});assert.equal(c.vars.COMMUNITY_PURGE_ENABLED,"false");for(const flag of ["MP_SANDBOX_ENABLED","ELESFIT_E02_ENABLED","WITHDRAWAL_FORM_ENABLED","BASELINE_PHOTOS_ENABLED"])assert.equal(c.vars[flag],"false");assert.equal(makeWorkerStagingConfig({...env,COMMUNITY_PURGE_ENABLED:"true"}).vars.COMMUNITY_PURGE_ENABLED,"false");assert.equal(new Set(c.ratelimits.map(r=>r.namespace_id)).size,6);assert.doesNotMatch(JSON.stringify(c),/secret-fixture|secret-token/);assert.throws(()=>makeWorkerStagingConfig({...env,ELESFIT_ENVIRONMENT:"production"}));assert.throws(()=>makeWorkerStagingConfig({...env,ELESFIT_STAGING_RATE_LIMIT_NAMESPACES:"{}"}));});
test("staging alternate calendar is opt-in, nonoverlapping Mondays and applies all four files without mutation",async()=>{const read=name=>readFile(new URL(`../../${name}`,import.meta.url),"utf8"),original={policy:await read("backend/lib/platform-policy.js"),rules:await read("firestore.rules"),map:await read("mapa/legacy-app.js"),admin:await read("mapa/admin/admin.js")};const c=resolveStagingTestCalendar(env);assert.equal(c.ene27.start,"2026-11-30T03:00:00.000Z");const result=patchStagingCalendar(original,c);assert.match(result.policy,/2026-11-30T03:00:00.000Z/);assert.match(result.rules,/timestamp.date\(2026, 11, 30\)/);assert.match(result.map,/PRUEBAS · 2026-11-30/);assert.match(result.admin,/PRUEBAS · 2027-03-01/);assert.match(original.policy,/2027-02-01T03:00:00.000Z/);assert.throws(()=>resolveStagingTestCalendar({...env,ELESFIT_STAGING_TEST_START_1:"2026-12-01"}));assert.throws(()=>resolveStagingTestCalendar({...env,ELESFIT_STAGING_TEST_START_2:"2026-12-07"}));assert.throws(()=>resolveStagingTestCalendar({...env,ELESFIT_ENVIRONMENT:"production"}));});
test("generated Worker package contains matching rules and rejects production host, project and API key before any request",async()=>{const root=await mkdtemp(path.join(os.tmpdir(),"ef-worker-stage-"));try{await mkdir(path.join(root,"backend"));await mkdir(path.join(root,"mapa","data"),{recursive:true});for(const f of ["backend/lib","backend/routes.js","backend/cloudflare-worker.js","mapa/data/weekly-progress-sync.js","mapa/data/progress-repository.js","firestore.rules","storage.rules"])await cp(new URL(`../../${f}`,import.meta.url),path.join(root,f),{recursive:true});const result=await buildWorkerStaging({env,rootDir:root});assert.equal(result.remoteValidated,false);const file=path.join(result.output,"backend","cloudflare-worker.js");const worker=(await import(pathToFileURL(file))).default;const vars=makeWorkerStagingConfig(env).vars;for(const [host,override] of [["api.elesfit.com.ar",{}],["api-staging.elesfit.com.ar",{FIREBASE_PROJECT_ID:"elesfit-90"}],["api-staging.elesfit.com.ar",{FIREBASE_WEB_API_KEY:"wrong"}],["api-staging.elesfit.com.ar",{ELESFIT_ENVIRONMENT:"production"}]])assert.equal((await worker.fetch(new Request(`https://${host}/health`),{...vars,...override})).status,503);assert.equal((await worker.fetch(new Request("https://api-staging.elesfit.com.ar/health"),vars)).status,200);assert.match(await readFile(path.join(result.output,"firestore.rules"),"utf8"),/timestamp.date\(2026, 11, 30\)/);assert.match(await readFile(path.join(root,"firestore.rules"),"utf8"),/timestamp.date\(2027, 2, 1\)/);}finally{await rm(root,{recursive:true,force:true});}});

test("scheduled cleanup remains dormant with stale triggers, missing flag or wrong project",async()=>{
  const worker=(await import("../cloudflare-worker.js")).default;
  const stage={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging"};
  const calls=[];const ctx={waitUntil:()=>calls.push("scheduled")};
  for(const config of [stage,{...stage,COMMUNITY_PURGE_ENABLED:"false"},{...stage,COMMUNITY_PURGE_ENABLED:"TRUE"},{...stage,FIREBASE_PROJECT_ID:"elesfit-90",COMMUNITY_PURGE_ENABLED:"true"},{...stage,ELESFIT_ENVIRONMENT:"production",COMMUNITY_PURGE_ENABLED:"true"}]){
    await worker.scheduled({},config,ctx);
  }
  assert.deepEqual(calls,[]);
});

test("December internal QA config explicitly opts in to form and sync, not purge, photos, MP or E02",()=>{
 const input={...env,ELESFIT_STAGING_INTERNAL_QA:"true",ELESFIT_STAGING_TEST_START_1:"2026-12-21",ELESFIT_STAGING_TEST_START_2:"2027-03-22"};
 const c=makeWorkerStagingConfig(input);for(const flag of ["WITHDRAWAL_FORM_ENABLED","BASELINE_SYNC_ENABLED","WEEKLY_SYNC_ENABLED"])assert.equal(c.vars[flag],"true");
 for(const flag of ["MP_SANDBOX_ENABLED","ELESFIT_E02_ENABLED","BASELINE_PHOTOS_ENABLED","COMMUNITY_PURGE_ENABLED"])assert.equal(c.vars[flag],"false");
 assert.deepEqual(c.triggers,{crons:[]});assert.throws(()=>makeWorkerStagingConfig({...input,ELESFIT_STAGING_TEST_START_1:"2027-01-11"}));
 assert.throws(()=>makeWorkerStagingConfig({...input,ELESFIT_STAGING_TEST_START_1:"2027-01-04",ELESFIT_STAGING_TEST_START_2:"2027-04-05"}));
 assert.throws(()=>makeWorkerStagingConfig({...input,ELESFIT_STAGING_TEST_START_1:"2027-01-11",ELESFIT_STAGING_TEST_START_2:"2027-03-22"}));
});

test("January closed pilot calendar is the only other internal QA opt-in and keeps risky flags off",()=>{
 const input={...env,ELESFIT_STAGING_INTERNAL_QA:"true",ELESFIT_STAGING_TEST_START_1:"2027-01-11",ELESFIT_STAGING_TEST_START_2:"2027-04-12"};
 const c=makeWorkerStagingConfig(input);for(const flag of ["WITHDRAWAL_FORM_ENABLED","BASELINE_SYNC_ENABLED","WEEKLY_SYNC_ENABLED"])assert.equal(c.vars[flag],"true");
 for(const flag of ["MP_SANDBOX_ENABLED","ELESFIT_E02_ENABLED","BASELINE_PHOTOS_ENABLED","COMMUNITY_PURGE_ENABLED"])assert.equal(c.vars[flag],"false");
 assert.deepEqual(c.triggers,{crons:[]});
 const cal=resolveStagingTestCalendar(input);assert.equal(cal.ene27.start,"2027-01-11T03:00:00.000Z");assert.equal(cal.abr27.start,"2027-04-12T03:00:00.000Z");
});

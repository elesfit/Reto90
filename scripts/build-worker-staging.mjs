import { mkdtemp, mkdir, cp, readFile, writeFile, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath,pathToFileURL } from "node:url";
import { resolveStagingConfig } from "./build-staging.mjs";
import { resolveStagingTestCalendar, resolveStagingBetaEnd, patchStagingCalendar, APPROVED_STAGING_CALENDARS } from "./staging-calendar.mjs";

const defaultRoot=path.resolve(fileURLToPath(new URL("..",import.meta.url)));
export const APPROVED_QA_CALENDARS=APPROVED_STAGING_CALENDARS;
const limits={REGISTER_LIMITER:10,LOGIN_LIMITER:8,RECOVERY_LIMITER:4,EDITION_LIMITER:60,RANKING_LIMITER:60,ADMIN_LIMITER:30};
export function makeWorkerStagingConfig(env){
  const {firebaseConfig}=resolveStagingConfig(env);
  if(env.ELESFIT_ENVIRONMENT!=="staging")throw Error("Worker package requires explicit staging mode");
  let namespaces;try{namespaces=JSON.parse(env.ELESFIT_STAGING_RATE_LIMIT_NAMESPACES||"");}catch{throw Error("Missing staging namespaces");}
  const names=Object.keys(limits),ids=names.map(n=>namespaces?.[n]);
  if(!namespaces||Object.keys(namespaces).length!==names.length||ids.some(id=>typeof id!=="string"||! /^[1-9]\d{0,9}$/.test(id))||new Set(ids).size!==names.length)throw Error("Invalid staging namespaces");
  // Internal QA opt-in is only for the approved simulated calendars:
  // prueba interna (21/12 y 22/3) y beta anticipada (11/1 y 12/4), aprobados por Leandro.
  const internalQA=env.ELESFIT_STAGING_INTERNAL_QA==="true";
  const approved=APPROVED_QA_CALENDARS.some(([a,b])=>env.ELESFIT_STAGING_TEST_START_1===a&&env.ELESFIT_STAGING_TEST_START_2===b);
  if(internalQA&&!approved)throw Error("Internal QA requires an approved staging calendar");
  const betaEnd=resolveStagingBetaEnd(env);
  // Independent, named Worker. No routes or account-level changes are made.
  const vars={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:firebaseConfig.projectId,FIREBASE_WEB_API_KEY:firebaseConfig.apiKey,BASELINE_SYNC_ENABLED:String(internalQA),BASELINE_PHOTOS_ENABLED:"false",WEEKLY_SYNC_ENABLED:String(internalQA),EPS_RANKING_ENABLED:String(internalQA),MP_SANDBOX_ENABLED:"false",ELESFIT_E02_ENABLED:"false",WITHDRAWAL_FORM_ENABLED:String(internalQA),COMMUNITY_PURGE_ENABLED:"false",PHOTO_AUTO_REVIEW_ENABLED:String(internalQA),PUSH_ENABLED:String(internalQA&&env.ELESFIT_STAGING_PUSH==="true"),...(betaEnd?{ELESFIT_STAGING_BETA_END:betaEnd.cutoffAt}:{})};
  return {name:"elesfit-90-api-staging",main:"backend/cloudflare-worker.js",compatibility_date:"2026-12-01",workers_dev:false,preview_urls:false,vars,ratelimits:names.map(name=>({name,namespace_id:namespaces[name],simple:{limit:limits[name],period:60}})),
    // El workflow de staging exige cero tareas programadas. El horario requiere aprobación aparte.
    triggers:{crons:[...(internalQA&&env.ELESFIT_STAGING_DAILY_RANKING_CRON==="true"?["0 9 * * *"]:[]),...(internalQA&&env.ELESFIT_STAGING_PUSH==="true"?["1 * * * *"]:[])]}};
}
export async function buildWorkerStaging({env=process.env,rootDir=defaultRoot}={}){
  const config=makeWorkerStagingConfig(env),calendar=resolveStagingTestCalendar(env),betaEnd=resolveStagingBetaEnd(env),root=await realpath(rootDir);
  // Fresh packages never overwrite or delete existing outputs.
  const output=await mkdtemp(path.join(root,".worker-staging-build-"));
  await mkdir(path.join(output,"backend"));await mkdir(path.join(output,"mapa","data"),{recursive:true});
  await cp(path.join(root,"backend","lib"),path.join(output,"backend","lib"),{recursive:true});
  await cp(path.join(root,"backend","routes.js"),path.join(output,"backend","routes.js"));
  for(const name of ["weekly-progress-sync.js","progress-repository.js","racha.js"])await cp(path.join(root,"mapa","data",name),path.join(output,"mapa","data",name));
  const entry=await readFile(path.join(root,"backend","cloudflare-worker.js"),"utf8");
  const fetchEntry = "async fetch(request, env, ctx) {";
  if(entry.split(fetchEntry).length!==2)throw Error("Worker entry changed; review staging guard");
  const guard=`\n    if (env?.ELESFIT_ENVIRONMENT !== "staging" || env?.FIREBASE_PROJECT_ID !== ${JSON.stringify(config.vars.FIREBASE_PROJECT_ID)} || env?.FIREBASE_WEB_API_KEY !== ${JSON.stringify(config.vars.FIREBASE_WEB_API_KEY)} || new URL(request.url).hostname !== "api-staging.elesfit.com.ar") return new Response("Staging configuration mismatch", {status:503});\n`;
  await writeFile(path.join(output,"backend","cloudflare-worker.js"),entry.replace(fetchEntry,fetchEntry+guard));
  const policyPath=path.join(output,"backend","lib","platform-policy.js"),policy=await readFile(policyPath,"utf8"),rules=await readFile(path.join(root,"firestore.rules"),"utf8");
  const patched=patchStagingCalendar({policy,rules},calendar);
  await writeFile(policyPath,patched.policy);await writeFile(path.join(output,"firestore.rules"),patched.rules);
  await cp(path.join(root,"storage.rules"),path.join(output,"storage.rules"));
  await writeFile(path.join(output,"firebase.json"),JSON.stringify({firestore:{rules:"firestore.rules"},storage:{rules:"storage.rules"}},null,2)+"\n");
  await writeFile(path.join(output,"wrangler.json"),JSON.stringify(config,null,2)+"\n");
  await writeFile(path.join(output,"package.json"),'{"private":true,"type":"module"}\n');
  await writeFile(path.join(output,"STAGING-ONLY.json"),JSON.stringify({projectId:config.vars.FIREBASE_PROJECT_ID,host:"api-staging.elesfit.com.ar",testCalendar:calendar,...(betaEnd?{betaEnd:betaEnd.cutoffAt}:{}),remoteValidated:false,noSecrets:true},null,2)+"\n");
  return {output,calendar,betaEnd:betaEnd?.cutoffAt||null,remoteValidated:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){try{const result=await buildWorkerStaging();console.log(JSON.stringify(result,null,2));}catch(error){console.error(`Worker staging build blocked: ${error.message}`);process.exitCode=1;}}

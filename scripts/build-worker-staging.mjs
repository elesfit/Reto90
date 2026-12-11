import { mkdtemp, mkdir, cp, readFile, writeFile, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath,pathToFileURL } from "node:url";
import { resolveStagingConfig } from "./build-staging.mjs";
import { resolveStagingTestCalendar,patchStagingCalendar } from "./staging-calendar.mjs";

const defaultRoot=path.resolve(fileURLToPath(new URL("..",import.meta.url)));
const limits={REGISTER_LIMITER:10,LOGIN_LIMITER:8,RECOVERY_LIMITER:4,EDITION_LIMITER:60,RANKING_LIMITER:60,ADMIN_LIMITER:30};
export function makeWorkerStagingConfig(env){
  const {firebaseConfig}=resolveStagingConfig(env);
  if(env.ELESFIT_ENVIRONMENT!=="staging")throw Error("Worker package requires explicit staging mode");
  let namespaces;try{namespaces=JSON.parse(env.ELESFIT_STAGING_RATE_LIMIT_NAMESPACES||"");}catch{throw Error("Missing staging namespaces");}
  const names=Object.keys(limits),ids=names.map(n=>namespaces?.[n]);
  if(!namespaces||Object.keys(namespaces).length!==names.length||ids.some(id=>typeof id!=="string"||! /^[1-9]\d{0,9}$/.test(id))||new Set(ids).size!==names.length)throw Error("Invalid staging namespaces");
  // Independent, named Worker. No routes or account-level changes are made.
  const vars={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:firebaseConfig.projectId,FIREBASE_WEB_API_KEY:firebaseConfig.apiKey,BASELINE_SYNC_ENABLED:"false",BASELINE_PHOTOS_ENABLED:"false",WEEKLY_SYNC_ENABLED:"false",MP_SANDBOX_ENABLED:"false",ELESFIT_E02_ENABLED:"false",WITHDRAWAL_FORM_ENABLED:"false"};
  return {name:"elesfit-90-api-staging",main:"backend/cloudflare-worker.js",compatibility_date:"2026-12-01",workers_dev:false,preview_urls:false,vars,ratelimits:names.map(name=>({name,namespace_id:namespaces[name],simple:{limit:limits[name],period:60}})),
    // Una vez por día (03:17 en Argentina): borrado definitivo de la comunidad a los 30 días de salir.
    triggers:{crons:["17 6 * * *"]}};
}
export async function buildWorkerStaging({env=process.env,rootDir=defaultRoot}={}){
  const config=makeWorkerStagingConfig(env),calendar=resolveStagingTestCalendar(env),root=await realpath(rootDir);
  // Fresh packages never overwrite or delete existing outputs.
  const output=await mkdtemp(path.join(root,".worker-staging-build-"));
  await mkdir(path.join(output,"backend"));await mkdir(path.join(output,"mapa","data"),{recursive:true});
  await cp(path.join(root,"backend","lib"),path.join(output,"backend","lib"),{recursive:true});
  await cp(path.join(root,"backend","routes.js"),path.join(output,"backend","routes.js"));
  for(const name of ["weekly-progress-sync.js","progress-repository.js"])await cp(path.join(root,"mapa","data",name),path.join(output,"mapa","data",name));
  const entry=await readFile(path.join(root,"backend","cloudflare-worker.js"),"utf8");
  if(entry.split("async fetch(request, env) {").length!==2)throw Error("Worker entry changed; review staging guard");
  const guard=`\n    if (env?.ELESFIT_ENVIRONMENT !== "staging" || env?.FIREBASE_PROJECT_ID !== ${JSON.stringify(config.vars.FIREBASE_PROJECT_ID)} || env?.FIREBASE_WEB_API_KEY !== ${JSON.stringify(config.vars.FIREBASE_WEB_API_KEY)} || new URL(request.url).hostname !== "api-staging.elesfit.com.ar") return new Response("Staging configuration mismatch", {status:503});\n`;
  await writeFile(path.join(output,"backend","cloudflare-worker.js"),entry.replace("async fetch(request, env) {","async fetch(request, env) {"+guard));
  const policyPath=path.join(output,"backend","lib","platform-policy.js"),policy=await readFile(policyPath,"utf8"),rules=await readFile(path.join(root,"firestore.rules"),"utf8");
  const patched=patchStagingCalendar({policy,rules},calendar);
  await writeFile(policyPath,patched.policy);await writeFile(path.join(output,"firestore.rules"),patched.rules);
  await writeFile(path.join(output,"firebase.json"),JSON.stringify({firestore:{rules:"firestore.rules"}},null,2)+"\n");
  await writeFile(path.join(output,"wrangler.json"),JSON.stringify(config,null,2)+"\n");
  await writeFile(path.join(output,"package.json"),'{"private":true,"type":"module"}\n');
  await writeFile(path.join(output,"STAGING-ONLY.json"),JSON.stringify({projectId:config.vars.FIREBASE_PROJECT_ID,host:"api-staging.elesfit.com.ar",testCalendar:calendar,remoteValidated:false,noSecrets:true},null,2)+"\n");
  return {output,calendar,remoteValidated:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){try{const result=await buildWorkerStaging();console.log(JSON.stringify(result,null,2));}catch(error){console.error(`Worker staging build blocked: ${error.message}`);process.exitCode=1;}}

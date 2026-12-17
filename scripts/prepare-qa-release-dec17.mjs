// Offline rehearsal of the exact W0 candidate. No provider API or deploy.
// Usage: node scripts/prepare-qa-release-dec17.mjs <downloaded QA APK ZIP> <new output directory>
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, readdir, writeFile, rename, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";

const REV = "0e722641efc42f64810a38fe8423ac68c101c686";
const TREE = "ee5742e4e1a566c9fa4ea1427c2c94ba06135bfd";
const APK_ZIP_HASH = "a66ce042e37980aa37728e9e8ce90ed0afabc8064fb639b14b44c0a482e50243";
const repo = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const git = (...args) => execFileSync("git", ["-C",repo,...args], {encoding:"utf8"}).trim();
const hash = b => createHash("sha256").update(b).digest("hex");
const [apkZip,outArg] = process.argv.slice(2);
assert(apkZip&&outArg,"APK ZIP and new output directory required");
assert.equal(git("rev-parse",REV+"^{tree}"),TREE);
const out = path.resolve(outArg);
assert(!out.startsWith(repo+path.sep)&&out!==repo,"Use a separate output directory");
const apkZipBytes=await readFile(apkZip);
assert.equal(hash(apkZipBytes),APK_ZIP_HASH,"Unexpected APK artifact digest");
const apk=execFileSync("unzip",["-p",path.resolve(apkZip),"app-debug.apk"],{maxBuffer:32*1024*1024});
await mkdir(out);
const apkFile=path.join(out,"ELESFIT_QA_0e72264.apk");
await writeFile(apkFile,apk,{flag:"wx"});
const cap=JSON.parse(execFileSync("unzip",["-p",apkFile,"assets/capacitor.config.json"],{encoding:"utf8"}));
assert.equal(cap.appId,"com.elesfit.reto90.staging");
assert.equal(cap.appName,"ELESFIT QA");
assert.equal(cap.server.url,"https://elesfit.com.ar/Reto90-staging/mapa/");
assert.equal(cap.server.cleartext,false);
// Extract committed bytes only. Working-tree edits, ignored files and prior
// generated artifacts cannot enter either package.
const snapshot=await mkdtemp(path.join(tmpdir(),"elesfit-qa-0e72264-"));
const root=path.join(snapshot,"source");
await mkdir(root);
git("archive","--format=tar","-o",path.join(snapshot,"source.tar"),REV);
execFileSync("tar",["-xf",path.join(snapshot,"source.tar"),"-C",root]);
const {buildStaging}=await import(pathToFileURL(path.join(root,"scripts","build-staging.mjs")));
const {buildWorkerStaging}=await import(pathToFileURL(path.join(root,"scripts","build-worker-staging.mjs")));

// Explicit synthetic-only configuration; never inherit credentials from the shell.
const fixture={
  ELESFIT_ENVIRONMENT:"staging",ELESFIT_STAGING_INTERNAL_QA:"true",
  ELESFIT_STAGING_FIREBASE_API_KEY:"rehearsal-invalid-public-key",
  ELESFIT_STAGING_FIREBASE_AUTH_DOMAIN:"elesfit-90-staging.firebaseapp.com",
  ELESFIT_STAGING_FIREBASE_PROJECT_ID:"elesfit-90-staging",
  ELESFIT_STAGING_FIREBASE_STORAGE_BUCKET:"elesfit-90-staging.firebasestorage.app",
  ELESFIT_STAGING_FIREBASE_MESSAGING_SENDER_ID:"123456789",
  ELESFIT_STAGING_FIREBASE_APP_ID:"1:123456789:web:rehearsal",
  ELESFIT_STAGING_API_BASE_URL:"https://api-staging.elesfit.com.ar",
  ELESFIT_STAGING_TEST_START_1:"2026-12-21",ELESFIT_STAGING_TEST_START_2:"2027-03-22",
  ELESFIT_STAGING_RATE_LIMIT_NAMESPACES:JSON.stringify({REGISTER_LIMITER:"101",LOGIN_LIMITER:"102",RECOVERY_LIMITER:"103",EDITION_LIMITER:"104",RANKING_LIMITER:"105",ADMIN_LIMITER:"106"})
};
const web=await buildStaging({env:fixture,rootDir:root});
const worker=await buildWorkerStaging({env:fixture,rootDir:root});
const read=(dir,name)=>readFile(path.join(dir,name),"utf8");
const webManifest=JSON.parse(await read(web.output,"STAGING-ONLY.json"));
const workerManifest=JSON.parse(await read(worker.output,"STAGING-ONLY.json"));
assert.deepEqual(webManifest,workerManifest);
assert.deepEqual(webManifest.testCalendar,web.testCalendar);
const config=JSON.parse(await read(worker.output,"wrangler.json"));
assert.equal(config.name,"elesfit-90-api-staging");
assert.deepEqual(config.triggers.crons,[]);
assert.equal(config.ratelimits.length,6);
assert.equal(new Set(config.ratelimits.map(x=>x.namespace_id)).size,6);
assert.equal(config.vars.FIREBASE_WEB_API_KEY,fixture.ELESFIT_STAGING_FIREBASE_API_KEY);
for(const k of ["MP_SANDBOX_ENABLED","ELESFIT_E02_ENABLED","BASELINE_PHOTOS_ENABLED","COMMUNITY_PURGE_ENABLED"])assert.equal(config.vars[k],"false");
for(const k of ["BASELINE_SYNC_ENABLED","WEEKLY_SYNC_ENABLED","WITHDRAWAL_FORM_ENABLED"])assert.equal(config.vars[k],"true");
assert.ok(!(await readdir(web.output+"/mapa")).includes("design-lab"));
assert.match(await read(web.output,"mapa/legacy-app.js"),/2026-12-21/);
assert.match(await read(web.output,"mapa/admin/admin.js"),/2027-03-22/);
assert.match(await read(worker.output,"backend/lib/platform-policy.js"),/2026-12-21T03:00:00.000Z/);
assert.match(await read(worker.output,"firestore.rules"),/timestamp.date\(2026, 12, 21\)/);
assert.equal(await read(worker.output,"storage.rules"),await read(root,"storage.rules"));
assert.match(await read(worker.output,"backend/lib/google-auth.js"),/elesfit-worker-staging@elesfit-90-staging\.iam\.gserviceaccount\.com/);
assert.match(await read(web.output,"mapa/arrepentimiento.js"),/\/v1\/reto90\/withdrawal/);
assert.match(await read(worker.output,"backend/routes.js"),/\/v1\/reto90\/withdrawal/);
assert.match(await read(worker.output,"backend/routes.js"),/\/v1\/reto90\/community\//);
const frontend=path.join(out,"frontend-REHEARSAL");
const api=path.join(out,"worker-REHEARSAL");
await cp(web.output,frontend,{recursive:true});
await cp(worker.output,api,{recursive:true});
// Reproduce the Pages artifact's exclusion of internal tests/docs.
await rm(path.join(frontend,"mapa","tests"),{recursive:true});
async function stripDocs(dir){
 for(const e of await readdir(dir,{withFileTypes:true})){
   const p=path.join(dir,e.name);
   if(e.isDirectory())await stripDocs(p);
   else if(e.name.endsWith(".md"))await rm(p);
 }
}
await stripDocs(path.join(frontend,"mapa"));
await rm(path.join(frontend,"mapa","package.json"),{force:true});
await writeFile(path.join(frontend,"robots.txt"),"User-agent: *\nDisallow: /\n");
await writeFile(path.join(frontend,"index.html"),'<!doctype html><html lang="es"><head><meta name="robots" content="noindex,nofollow"><title>Ensayo local ELESFIT</title></head><body>Ensayo con configuración ficticia. No publicar.</body></html>');
for(const file of ["mapa/index.html","mapa/admin/index.html","mapa/legal.html","mapa/arrepentimiento.html"]){
 const p=path.join(frontend,file), html=await readFile(p,"utf8");
 assert.match(html,/<head(?:\s[^>]*)?>/i);
 await writeFile(p,html.replace(/<head(?:\s[^>]*)?>/i,tag=>tag+'<meta name="robots" content="noindex,nofollow">'));
}
// No deployable Wrangler manifest in the rehearsal bundle.
await rename(path.join(api,"wrangler.json"),path.join(api,"wrangler.REHEARSAL.json"));
await mkdir(path.join(out,"operations"));
await mkdir(path.join(api,"scripts"));
await cp(path.join(root,"scripts","init-staging-manual-capacity.mjs"),path.join(api,"scripts","init-staging-manual-capacity.mjs"));
await cp(path.join(root,"docs","staging-pages-workflow.yml"),path.join(out,"operations","staging-pages-workflow.yml"));
await writeFile(path.join(out,"DO-NOT-DEPLOY.txt"),"ENSAYO LOCAL CON CONFIGURACION SINTETICA. GATE CERRADO. No ejecutar scripts de operaciones ni publicar estos artefactos. La APK requiere staging activo; aun carga el frontend anterior.\n");
const files={};
async function inventory(dir){
 for(const e of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
  const p=path.join(dir,e.name);
  if(e.isDirectory())await inventory(p);
  else if(e.isFile()){const bytes=await readFile(p);files[path.relative(out,p)]={bytes:bytes.length,sha256:hash(bytes)};}
  else throw Error("Unexpected artifact type");
 }
}
await inventory(out);
await writeFile(path.join(out,"RELEASE-MANIFEST.json"),JSON.stringify({revision:REV,tree:TREE,mode:"offline-rehearsal",deploymentAuthorized:false,project:workerManifest.projectId,calendar:workerManifest.testCalendar,apkArtifact:17085374553,apkZipSha256:APK_ZIP_HASH,files},null,2)+"\n");
console.log(JSON.stringify({revision:REV,files:Object.keys(files).length,apkSha256:hash(apk),calendar:web.testCalendar,checks:"passed",deploymentAuthorized:false},null,2));

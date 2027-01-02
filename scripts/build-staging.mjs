#!/usr/bin/env node
import { cp, mkdtemp, readFile, rm, writeFile, lstat, realpath, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveStagingTestCalendar, resolveStagingBetaEnd, patchStagingCalendar } from "./staging-calendar.mjs";
import { sensitiveFilename, inspectSource } from "./check-secret-boundary.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const defaultRoot = path.resolve(scriptDir, "..");

export function resolveStagingConfig(env = process.env) {
  const required = [
    "ELESFIT_STAGING_FIREBASE_API_KEY",
    "ELESFIT_STAGING_FIREBASE_AUTH_DOMAIN",
    "ELESFIT_STAGING_FIREBASE_PROJECT_ID",
    "ELESFIT_STAGING_FIREBASE_STORAGE_BUCKET",
    "ELESFIT_STAGING_FIREBASE_MESSAGING_SENDER_ID",
    "ELESFIT_STAGING_FIREBASE_APP_ID",
    "ELESFIT_STAGING_API_BASE_URL",
  ];
  for (const key of required) {
    if (typeof env[key] !== "string" || !env[key].trim()) throw new Error(`Missing staging configuration: ${key}`);
  }
  const apiKey = env.ELESFIT_STAGING_FIREBASE_API_KEY.trim();
  if (apiKey === "AIzaSyDomvtDYTUvj4f6aowv85oWQHi9zkGjWBk") throw new Error("Staging build cannot use the production Firebase API key");
  const projectId = env.ELESFIT_STAGING_FIREBASE_PROJECT_ID.trim();
  const authDomain = env.ELESFIT_STAGING_FIREBASE_AUTH_DOMAIN.trim();
  const api = new URL(env.ELESFIT_STAGING_API_BASE_URL.trim());
  if (projectId !== "elesfit-90-staging") {
    throw new Error("Staging Firebase project must be a valid non-production project");
  }
  if (authDomain !== `${projectId}.firebaseapp.com` || authDomain === "elesfit-90.firebaseapp.com") {
    throw new Error("Staging Firebase authDomain must match the staging project");
  }
  if (api.origin !== "https://api-staging.elesfit.com.ar" ||
      api.pathname !== "/" || api.search || api.hash || api.username || api.password) {
    throw new Error("Staging API must use https://api-staging.elesfit.com.ar");
  }
  const messagingSenderId = env.ELESFIT_STAGING_FIREBASE_MESSAGING_SENDER_ID.trim();
  if (!/^\d{5,20}$/.test(messagingSenderId)) throw new Error("Invalid staging Firebase messaging sender ID");
  const storageBucket = env.ELESFIT_STAGING_FIREBASE_STORAGE_BUCKET.trim();
  if (![`${projectId}.firebasestorage.app`, `${projectId}.appspot.com`].includes(storageBucket)) throw new Error("Staging storage bucket must belong to the staging project");
  const appId = env.ELESFIT_STAGING_FIREBASE_APP_ID.trim();
  if (!appId.startsWith(`1:${messagingSenderId}:web:`) || !/^1:\d{5,20}:web:[A-Za-z0-9]+$/i.test(appId)) throw new Error("Invalid staging Firebase app ID");
  return Object.freeze({
    firebaseConfig: Object.freeze({
      apiKey,
      authDomain,
      projectId,
      storageBucket,
      messagingSenderId,
      appId,
    }),
    apiBase: api.origin,
  });
}

export async function buildStaging({ env = process.env, rootDir = defaultRoot, outDir = path.resolve(rootDir, "dist-staging") } = {}) {
  const { firebaseConfig, apiBase } = resolveStagingConfig(env);
  const calendar=resolveStagingTestCalendar(env);
  const betaEnd=resolveStagingBetaEnd(env);
  const root = await realpath(rootDir), output = path.resolve(outDir);
  if (output !== path.join(root,"dist-staging")) throw new Error("Staging output must be the dedicated dist-staging directory");
  const marker = ".elesfit-staging-build";
  let existing;
  try { existing=await lstat(output); } catch(error){if(error.code!=="ENOENT")throw error;}
  if(existing){
    if(!existing.isDirectory()||existing.isSymbolicLink())throw Error("Staging output is not a regular generated directory");
    const mark=await lstat(path.join(output,marker)).catch(()=>null);
    if(!mark?.isFile()||mark.isSymbolicLink()||await readFile(path.join(output,marker),"utf8")!=="ELESFIT_STAGING_BUILD_V1\n")throw Error("Existing output is not marked as generated; preserve or move it manually");
  }
  const temp=await mkdtemp(path.join(root,".dist-staging-build-"));
  let installed=false,backup=null;
  try{
  // The EPS design lab is development-only. Keep it out of every generated
  // staging artifact, including builds invoked outside the Pages workflow.
  const designLab = path.join(root, "mapa", "design-lab");
  const safeAsset = async source => {
    const relative=path.relative(root,source).split(path.sep).join("/");
    if (sensitiveFilename(relative)) throw Error("Credential file in frontend build input");
    const stat=await lstat(source);
    if(stat.isSymbolicLink()||(!stat.isDirectory()&&!stat.isFile()))throw Error("Unsupported frontend build input");
    if(stat.isFile()){
      const data=await readFile(source);
      if(!data.includes(0)&&inspectSource(relative,data.toString("utf8")).length)throw Error("Credential material in frontend build input");
    }
    return true;
  };
  await cp(path.join(root, "mapa"), path.join(temp, "mapa"), {
    recursive: true,
    filter: (source) => source !== designLab && safeAsset(source),
  });
  await cp(path.join(root, "assets"), path.join(temp, "assets"), { recursive: true, filter: safeAsset });
  // Esta candidata se elige por SHA desde el flujo manual de Pages de pruebas.
  const studioQA = env.GITHUB_REPOSITORY === "elesfit/Reto90-staging" &&
    env.GITHUB_EVENT_NAME === "workflow_dispatch" && env.ELESFIT_ESTUDIO_STAGING === undefined;
  if (studioQA || env.ELESFIT_ESTUDIO_STAGING === "1") {
    if (env.ELESFIT_ENVIRONMENT !== "staging" || betaEnd) throw Error("Estudio requires staging without early beta");
    const { includeStudio } = await import("../estudio/integracion/staging.mjs");
    await includeStudio({root,temp,safeAsset,calendar});
  }
  if(calendar){const file=path.join(temp,"mapa","legacy-app.js"),adminFile=path.join(temp,"mapa","admin","admin.js");const patched=patchStagingCalendar({map:await readFile(file,"utf8"),admin:await readFile(adminFile,"utf8")},calendar);await writeFile(file,patched.map,{encoding:"utf8",flag:"w"});await writeFile(adminFile,patched.admin,{encoding:"utf8",flag:"w"});}
  const workerPath = path.join(temp, "mapa", "sw.js");
  const workerSource = await readFile(workerPath, "utf8");
  const stagingWorker = workerSource
    .replace(/const C = "reto90-shell-v(\d+)";/, 'const C = "reto90-staging-shell-v$1";')
    .replace('key.startsWith("reto90-") && !key.startsWith("reto90-staging-")', 'key.startsWith("reto90-staging-")');
  if (!/const C = "reto90-staging-shell-v\d+";/.test(stagingWorker) || !stagingWorker.includes('key.startsWith("reto90-staging-")')) {
    throw new Error("Could not isolate the staging service-worker cache");
  }
  await writeFile(workerPath, stagingWorker, { encoding: "utf8", flag: "w" });
  const configSource = [
    "// Generated staging-only Firebase configuration. Do not commit real staging values.",
    `export const firebaseConfig = ${JSON.stringify(firebaseConfig, null, 2)};`,
    `export const apiBase = ${JSON.stringify(apiBase)};`,
    "",
  ].join("\n");
  await writeFile(path.join(temp, "mapa", "firebase-config.js"), configSource, { encoding: "utf8", flag: "w" });
  await writeFile(path.join(temp,"STAGING-ONLY.json"),JSON.stringify({projectId:firebaseConfig.projectId,host:new URL(apiBase).hostname,testCalendar:calendar,...(betaEnd?{betaEnd:betaEnd.cutoffAt}:{}),remoteValidated:false,noSecrets:true},null,2)+"\n",{flag:"wx"});
  await writeFile(path.join(temp,marker),"ELESFIT_STAGING_BUILD_V1\n",{flag:"wx"});
  // Preserve the former output until the new build is complete. Never erase
  // an arbitrary caller-specified directory or follow an output symlink.
  if(existing){backup=await mkdtemp(path.join(root,".dist-staging-previous-"));await rename(output,path.join(backup,"generated"));}
  try{await rename(temp,output);installed=true;}catch(error){if(backup)await rename(path.join(backup,"generated"),output);throw error;}
  return Object.freeze({ output, previousOutput:backup?path.join(backup,"generated"):null, firebaseProjectId: firebaseConfig.projectId, apiBase, testCalendar:calendar, betaEnd:betaEnd?.cutoffAt||null });
  }finally{if(!installed)await rm(temp,{recursive:true,force:true});}
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const result = await buildStaging();
    process.stdout.write(`Staging build created at ${result.output} (Firebase: ${result.firebaseProjectId}; API: ${result.apiBase})\n`);
    if(result.testCalendar)process.stdout.write("WARNING: staging-only test calendar in generated web bundle. Never publish to production.\n");
    if(result.previousOutput)process.stdout.write(`Previous generated build preserved at ${result.previousOutput}\n`);
  } catch (error) {
    process.stderr.write(`Staging build blocked: ${error.message}\n`);
    process.exitCode = 1;
  }
}

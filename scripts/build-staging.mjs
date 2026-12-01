#!/usr/bin/env node
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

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
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) || projectId === "elesfit-90") {
    throw new Error("Staging Firebase project must be a valid non-production project");
  }
  if (authDomain !== `${projectId}.firebaseapp.com` || authDomain === "elesfit-90.firebaseapp.com") {
    throw new Error("Staging Firebase authDomain must match the staging project");
  }
  if (api.protocol !== "https:" || api.hostname !== "api-staging.elesfit.com.ar" ||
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
  const root = path.resolve(rootDir), output = path.resolve(outDir);
  const mapaSource = path.join(root, "mapa"), assetsSource = path.join(root, "assets");
  if (output === root || root.startsWith(output + path.sep) || output === mapaSource || output.startsWith(mapaSource + path.sep) || output === assetsSource || output.startsWith(assetsSource + path.sep)) {
    throw new Error("Staging output path overlaps the source repository");
  }
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await cp(path.join(root, "mapa"), path.join(output, "mapa"), { recursive: true });
  await cp(path.join(root, "assets"), path.join(output, "assets"), { recursive: true });
  const workerPath = path.join(output, "mapa", "sw.js");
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
  await writeFile(path.join(output, "mapa", "firebase-config.js"), configSource, { encoding: "utf8", flag: "w" });
  return Object.freeze({ output, firebaseProjectId: firebaseConfig.projectId, apiBase });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const result = await buildStaging();
    process.stdout.write(`Staging build created at ${result.output} (Firebase: ${result.firebaseProjectId}; API: ${result.apiBase})\n`);
  } catch (error) {
    process.stderr.write(`Staging build blocked: ${error.message}\n`);
    process.exitCode = 1;
  }
}

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildStaging, resolveStagingConfig } from "../../scripts/build-staging.mjs";

const validEnv = {
  ELESFIT_STAGING_FIREBASE_API_KEY: "staging-public-key",
  ELESFIT_STAGING_FIREBASE_AUTH_DOMAIN: "elesfit-90-staging.firebaseapp.com",
  ELESFIT_STAGING_FIREBASE_PROJECT_ID: "elesfit-90-staging",
  ELESFIT_STAGING_FIREBASE_STORAGE_BUCKET: "elesfit-90-staging.firebasestorage.app",
  ELESFIT_STAGING_FIREBASE_MESSAGING_SENDER_ID: "123456789012",
  ELESFIT_STAGING_FIREBASE_APP_ID: "1:123456789012:web:abcdef123456",
  ELESFIT_STAGING_API_BASE_URL: "https://api-staging.elesfit.com.ar",
};

test("staging config accepts only a separate Firebase project and dedicated HTTPS API", () => {
  const config = resolveStagingConfig(validEnv);
  assert.equal(config.firebaseConfig.projectId, "elesfit-90-staging");
  assert.equal(config.apiBase, "https://api-staging.elesfit.com.ar");
  assert.throws(() => resolveStagingConfig({ ...validEnv, ELESFIT_STAGING_FIREBASE_PROJECT_ID: "elesfit-90", ELESFIT_STAGING_FIREBASE_AUTH_DOMAIN: "elesfit-90.firebaseapp.com" }), /non-production/);
  assert.throws(() => resolveStagingConfig({ ...validEnv, ELESFIT_STAGING_API_BASE_URL: "https://api.elesfit.com.ar" }), /api-staging/);
  assert.throws(() => resolveStagingConfig({ ...validEnv, ELESFIT_STAGING_API_BASE_URL: "http://api-staging.elesfit.com.ar" }), /api-staging/);
  assert.throws(() => resolveStagingConfig({ ...validEnv, ELESFIT_STAGING_API_BASE_URL: "https://api-staging.elesfit.com.ar:444" }), /api-staging/);
  assert.throws(() => resolveStagingConfig({ ...validEnv, ELESFIT_STAGING_FIREBASE_API_KEY: "AIzaSyDomvtDYTUvj4f6aowv85oWQHi9zkGjWBk" }), /production Firebase API key/);
});

test("staging build writes generated config only into isolated output", async () => {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), "elesfit-staging-src-"));
  const outDir = path.join(rootDir, "dist-staging");
  try {
    await mkdir(path.join(rootDir, "mapa"), { recursive: true });
    await mkdir(path.join(rootDir, "assets"), { recursive: true });
    await writeFile(path.join(rootDir, "mapa", "index.html"), "<main>staging</main>");
    await writeFile(path.join(rootDir, "mapa", "firebase-config.js"), "export const firebaseConfig = { projectId: 'elesfit-90' };");
    await writeFile(path.join(rootDir, "mapa", "sw.js"), 'const C = "reto90-shell-v7";\nconst KEYS = keys.filter(key => key.startsWith("reto90-") && !key.startsWith("reto90-staging-") && key !== C);');
    await writeFile(path.join(rootDir, "assets", "marker.txt"), "asset");
    const result = await buildStaging({ env: validEnv, rootDir, outDir });
    assert.equal(result.firebaseProjectId, "elesfit-90-staging");
    const generated = await readFile(path.join(outDir, "mapa", "firebase-config.js"), "utf8");
    assert.match(generated, /elesfit-90-staging/);
    assert.match(generated, /api-staging\.elesfit\.com\.ar/);
    assert.doesNotMatch(generated, /AIzaSyDomvtDYTUvj4f6aowv85oWQHi9zkGjWBk/);
    assert.equal(await readFile(path.join(outDir, "mapa", "index.html"), "utf8"), "<main>staging</main>");
    assert.equal(await readFile(path.join(outDir, "assets", "marker.txt"), "utf8"), "asset");
    const stagingWorker = await readFile(path.join(outDir, "mapa", "sw.js"), "utf8");
    assert.match(stagingWorker, /reto90-staging-shell-v7/);
    assert.match(stagingWorker, /key\.startsWith\("reto90-staging-"\)/);
    assert.doesNotMatch(stagingWorker, /key\.startsWith\("reto90-"\) && !key\.startsWith\("reto90-staging-"\)/);
    assert.match(await readFile(path.join(rootDir, "mapa", "firebase-config.js"), "utf8"), /elesfit-90/);
    const rebuilt=await buildStaging({env:validEnv,rootDir,outDir});
    assert.match(await readFile(path.join(outDir,".elesfit-staging-build"),"utf8"),/ELESFIT_STAGING_BUILD/);
    assert.equal(await readFile(path.join(rebuilt.previousOutput,"mapa","index.html"),"utf8"),"<main>staging</main>");
  } finally {
    await rm(rootDir, { recursive: true, force: true });
  }
});

test("staging build rejects unrelated or unmarked output directories without deleting files",async()=>{
  const rootDir=await mkdtemp(path.join(os.tmpdir(),"elesfit-staging-guard-"));
  try{const outDir=path.join(rootDir,"dist-staging");await mkdir(outDir);await writeFile(path.join(outDir,"keep.txt"),"preserve");
    await assert.rejects(buildStaging({env:validEnv,rootDir,outDir}),/not marked/);
    assert.equal(await readFile(path.join(outDir,"keep.txt"),"utf8"),"preserve");
    await assert.rejects(buildStaging({env:validEnv,rootDir,outDir:path.join(rootDir,"backend")}),/dedicated/);
  }finally{await rm(rootDir,{recursive:true,force:true});}
});

test("staging config rejects missing variables rather than falling back to production", () => {
  assert.throws(() => resolveStagingConfig({}), /Missing staging configuration/);
});

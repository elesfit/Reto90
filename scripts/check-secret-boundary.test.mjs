import test from "node:test";
import assert from "node:assert/strict";
import {inspectSource,sensitiveFilename} from "./check-secret-boundary.mjs";
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {tmpdir} from "node:os";
import path from "node:path";
test("public identifier is allowed only in reviewed locations",()=>{
  const source=readFileSync(new URL("../mapa/firebase-config.js",import.meta.url),"utf8");
  assert.deepEqual(inspectSource("mapa/firebase-config.js",source),[]);
  assert.deepEqual(inspectSource("mapa/new.js",source),["unreviewed-google-key"]);
  assert.deepEqual(inspectSource("mapa/firebase-config.js","AI"+"za"+"A".repeat(35)),["unreviewed-google-key"]);
});
test("private material and credential files are rejected without echoing values",()=>{
  assert.deepEqual(inspectSource("mapa/a.js","-----BEGIN "+"PRIVATE KEY-----\\n"+"A".repeat(64)),["private-key-material"]);
  assert.deepEqual(inspectSource("backend/.env",""),["credential-file"]);
  assert.equal(sensitiveFilename("assets/credentials.json"),true);
  assert.equal(sensitiveFilename("assets/application_default_credentials.json"),true);
  assert.equal(sensitiveFilename("assets/project-firebase-adminsdk.json"),true);
  assert.equal(sensitiveFilename("assets/.wrangler/state"),true);
  assert.equal(sensitiveFilename("assets/logo.png"),false);
});
test("native shell check includes untracked files and never echoes secret content",()=>{
  const root=mkdtempSync(path.join(tmpdir(),"elesfit-native-check-"));
  try{
    const web=path.join(root,"native","www");
    mkdirSync(web,{recursive:true});
    writeFileSync(path.join(web,"index.html"),"<main>fixture</main>");
    const run=()=>spawnSync(process.execPath,[fileURLToPath(new URL("./check-secret-boundary.mjs",import.meta.url)),"--native-web"],{cwd:root,encoding:"utf8"});
    assert.equal(run().status,0);
    const fixture="-----BEGIN "+"PRIVATE KEY-----\n"+"A".repeat(64);
    writeFileSync(path.join(web,"notes.txt"),fixture);
    const result=run();
    assert.equal(result.status,1);
    assert.match(result.stderr,/private-key-material/);
    assert.ok(!result.stderr.includes(fixture));
  }finally{rmSync(root,{recursive:true,force:true});}
});

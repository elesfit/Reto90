import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { createFirebaseCustomToken, signServiceAccountJwt, getServiceAccount, getGoogleAccessToken } from "../lib/google-auth.js";

if (!globalThis.crypto) globalThis.crypto = webcrypto;

function decodePart(value) {
  return JSON.parse(Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
}

test("Firebase custom token is RS256-signed and carries the expected service-account claims", async () => {
  const pair = await webcrypto.subtle.generateKey({
    name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256",
  }, true, ["sign", "verify"]);
  const pkcs8 = await webcrypto.subtle.exportKey("pkcs8", pair.privateKey);
  const pemBody = Buffer.from(pkcs8).toString("base64").match(/.{1,64}/g).join("\n");
  const env = { FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({
    type: "service_account", project_id: "elesfit-90",
    client_email: "worker-test@elesfit-90.iam.gserviceaccount.com",
    private_key: "-----BEGIN PRIVATE KEY-----\n" + pemBody + "\n-----END PRIVATE KEY-----\n",
  }) };

  const token = await createFirebaseCustomToken(env, "participant-123");
  const [headerPart, payloadPart, signaturePart] = token.split(".");
  const header = decodePart(headerPart);
  const payload = decodePart(payloadPart);
  assert.deepEqual(header, { alg: "RS256", typ: "JWT" });
  assert.equal(payload.iss, "worker-test@elesfit-90.iam.gserviceaccount.com");
  assert.equal(payload.sub, payload.iss);
  assert.equal(payload.aud, "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit");
  assert.equal(payload.uid, "participant-123");
  assert.ok(payload.exp > payload.iat);
  const signature = Buffer.from(signaturePart.replace(/-/g, "+").replace(/_/g, "/"), "base64");
  const valid = await webcrypto.subtle.verify(
    "RSASSA-PKCS1-v1_5", pair.publicKey,
    signature, new TextEncoder().encode(headerPart + "." + payloadPart),
  );
  assert.equal(valid, true);
  // OAuth transport is mocked; no project is contacted. A warmed isolate must
  // not return a previously cached token for absent or mismatched bindings.
  const originalFetch=globalThis.fetch;
  try{globalThis.fetch=async()=>new Response(JSON.stringify({access_token:"synthetic-access-token",expires_in:3600}),{status:200});
    assert.equal(await getGoogleAccessToken(env),"synthetic-access-token");
    await assert.rejects(getGoogleAccessToken({}),/not configured/);
    await assert.rejects(getGoogleAccessToken({...env,ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging"}),/not configured/);
    await assert.rejects(getGoogleAccessToken({...env,FIREBASE_SERVICE_ACCOUNT_JSON:"{}"}),/not configured/);
  }finally{globalThis.fetch=originalFetch;}
});

test("service-account custom token rejects invalid UIDs before signing", async () => {
  await assert.rejects(createFirebaseCustomToken({}, ""), /Invalid Firebase UID/);
  await assert.rejects(createFirebaseCustomToken({}, "x".repeat(129)), /Invalid Firebase UID/);
});

test("Firebase project selection fails closed for staging without an isolated project", () => {
  assert.throws(() => getServiceAccount({ ELESFIT_ENVIRONMENT: "staging" }), /not configured/);
  assert.throws(() => getServiceAccount({ ELESFIT_ENVIRONMENT: "production", FIREBASE_PROJECT_ID: "elesfit-90-staging" }), /not configured/);
  assert.throws(() => getServiceAccount({ ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90" }), /not configured/);
  assert.throws(() => getServiceAccount({ ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "unrelated-staging" }), /not configured/);
});

test("staging Worker accepts only the dedicated service account in its selected project", async () => {
  const isolated = await import("../lib/google-auth.js?isolated-staging-test");
  const account = isolated.getServiceAccount({
    ELESFIT_ENVIRONMENT: "staging",
    FIREBASE_PROJECT_ID: "elesfit-90-staging",
    FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({
      project_id: "elesfit-90-staging",
      client_email: "elesfit-worker-staging@elesfit-90-staging.iam.gserviceaccount.com",
      private_key: "test-private-key",
    }),
  });
  assert.equal(account.project_id, "elesfit-90-staging");
  const mismatch = await import("../lib/google-auth.js?isolated-staging-mismatch-test");
  assert.throws(() => mismatch.getServiceAccount({
    ELESFIT_ENVIRONMENT: "staging",
    FIREBASE_PROJECT_ID: "elesfit-90-staging",
    FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({
      project_id: "elesfit-90",
      client_email: "worker@elesfit-90.iam.gserviceaccount.com",
      private_key: "test-private-key",
    }),
  }), /not configured/);
});

test("staging rejects another service account in the correct project before OAuth", async () => {
  const module = await import("../lib/google-auth.js?staging-principal-mismatch");
  const env = {ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",FIREBASE_SERVICE_ACCOUNT_JSON:JSON.stringify({project_id:"elesfit-90-staging",client_email:"firebase-adminsdk-fbsvc@elesfit-90-staging.iam.gserviceaccount.com",private_key:"synthetic"})};
  const prior = globalThis.fetch; let calls=0;
  try { globalThis.fetch=async()=>{calls++;throw new Error("unexpected network")};
    await assert.rejects(module.getGoogleAccessToken(env), /not configured/);
    assert.equal(calls,0);
  } finally { globalThis.fetch=prior; }
});

import test from "node:test";
import assert from "node:assert/strict";
import { verifyFirebaseIdToken, getFirebaseAdminClaim } from "../lib/firebase-auth-rest.js";

const originalFetch = globalThis.fetch;
test.afterEach(() => { globalThis.fetch = originalFetch; });

test("rejects malformed ID tokens without a network request", async () => {
  globalThis.fetch = () => { throw new Error("fetch should not run"); };
  const result = await verifyFirebaseIdToken("public-key", "not-a-jwt");
  assert.deepEqual(result, { ok: false, errorCode: "INVALID_ID_TOKEN" });
});

test("returns canonical UID and verified-email state from Firebase", async () => {
  globalThis.fetch = async (url, options) => {
    assert.match(String(url), /accounts:lookup/);
    const body = JSON.parse(options.body);
    assert.equal(body.idToken, "a".repeat(120)+".b.c");
    return new Response(JSON.stringify({ users: [{
      localId: "firebase-uid-1", emailVerified: true, customAttributes: JSON.stringify({ admin: true })
    }] }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const result = await verifyFirebaseIdToken("public-key", "a".repeat(120)+".b.c");
  assert.deepEqual(result, { ok: true, uid: "firebase-uid-1", emailVerified: true });
});

test("rejects disabled or malformed Firebase users", async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ users: [{ localId: "disabled-user", disabled: true }] }), { status: 200 });
  const result = await verifyFirebaseIdToken("public-key", "a".repeat(120)+".b.c");
  assert.deepEqual(result, { ok: false, errorCode: "INVALID_ID_TOKEN" });
});

test("admin custom claim is read using a developer OAuth credential, not the end-user lookup", async () => {
  let request;
  const result = await getFirebaseAdminClaim({}, "admin-uid", {
    getAccessToken: async () => "service-oauth-token",
    fetchImpl: async (url, options) => {
      request = { url: String(url), options };
      return new Response(JSON.stringify({ users: [{
        localId: "admin-uid", customAttributes: JSON.stringify({ admin: true }),
      }] }), { status: 200 });
    },
  });
  assert.equal(result, true);
  assert.match(request.url, /identitytoolkit\.googleapis\.com\/v1\/accounts:lookup$/);
  assert.equal(request.options.headers.Authorization, "Bearer service-oauth-token");
  assert.deepEqual(JSON.parse(request.options.body), { localId: ["admin-uid"], targetProjectId: "elesfit-90" });
});

test("admin custom claim lookup targets the configured staging Firebase project", async () => {
  let body;
  const result = await getFirebaseAdminClaim({ FIREBASE_PROJECT_ID: "elesfit-90-staging" }, "staging-admin", {
    getAccessToken: async () => "service-oauth-token",
    fetchImpl: async (_url, options) => {
      body = JSON.parse(options.body);
      return new Response(JSON.stringify({ users: [{ localId: "staging-admin", customAttributes: '{"admin":true}' }] }), { status: 200 });
    },
  });
  assert.equal(result, true);
  assert.deepEqual(body, { localId: ["staging-admin"], targetProjectId: "elesfit-90-staging" });
});

test("admin custom claim lookup fails closed for absent, malformed or non-admin claims", async () => {
  for (const customAttributes of [undefined, "not-json", '{"admin":"true"}', '{"admin":false}']) {
    const result = await getFirebaseAdminClaim({}, "regular-uid", {
      getAccessToken: async () => "service-oauth-token",
      fetchImpl: async () => new Response(JSON.stringify({ users: [{
        localId: "regular-uid", customAttributes,
      }] }), { status: 200 }),
    });
    assert.equal(result, false);
  }
});

test("admin custom claim lookup rejects an unexpected Firebase UID", async () => {
  const result = await getFirebaseAdminClaim({}, "requested-uid", {
    getAccessToken: async () => "service-oauth-token",
    fetchImpl: async () => new Response(JSON.stringify({ users: [{
      localId: "different-uid", customAttributes: '{"admin":true}',
    }] }), { status: 200 }),
  });
  assert.equal(result, false);
});

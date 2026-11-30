import test from "node:test";
import assert from "node:assert/strict";
import { verifyFirebaseIdToken } from "../lib/firebase-auth-rest.js";

const originalFetch = globalThis.fetch;
test.afterEach(() => { globalThis.fetch = originalFetch; });

test("rejects malformed ID tokens without a network request", async () => {
  globalThis.fetch = () => { throw new Error("fetch should not run"); };
  const result = await verifyFirebaseIdToken("public-key", "not-a-jwt");
  assert.deepEqual(result, { ok: false, errorCode: "INVALID_ID_TOKEN" });
});

test("returns canonical UID and verified Auth-managed admin claim", async () => {
  globalThis.fetch = async (url, options) => {
    assert.match(String(url), /accounts:lookup/);
    const body = JSON.parse(options.body);
    assert.equal(body.idToken, "a".repeat(120)+".b.c");
    return new Response(JSON.stringify({ users: [{
      localId: "firebase-uid-1", emailVerified: true, customAttributes: JSON.stringify({ admin: true })
    }] }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const result = await verifyFirebaseIdToken("public-key", "a".repeat(120)+".b.c");
  assert.deepEqual(result, { ok: true, uid: "firebase-uid-1", emailVerified: true, adminClaim: true });
});

test("does not infer administrator privileges from malformed or participant-controlled claims", async () => {
  for (const customAttributes of ['{"admin":"true"}', "not-json", '{"admin":true,"extra":'.padEnd(2001,"x")]) {
    globalThis.fetch = async () => new Response(JSON.stringify({ users: [{
      localId: "regular-user", emailVerified: true, customAttributes
    }] }), { status: 200 });
    const result = await verifyFirebaseIdToken("public-key", "a".repeat(120)+".b.c");
    assert.equal(result.adminClaim, false);
  }
});

test("rejects disabled or malformed Firebase users", async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ users: [{ localId: "disabled-user", disabled: true }] }), { status: 200 });
  const result = await verifyFirebaseIdToken("public-key", "a".repeat(120)+".b.c");
  assert.deepEqual(result, { ok: false, errorCode: "INVALID_ID_TOKEN" });
});

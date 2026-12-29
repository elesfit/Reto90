import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { queryPrivateDocuments } from "../lib/firestore-rest.js";

if (!globalThis.crypto) globalThis.crypto = webcrypto;

test("consulta acotada: sigue después de un documento y puede filtrar por un campo", async (t) => {
  const pair = await webcrypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const pem = Buffer.from(await webcrypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("base64");
  const env = { FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({ project_id: "elesfit-90", client_email: "prueba@elesfit-90.iam.gserviceaccount.com", private_key: "-----BEGIN PRIVATE KEY-----\n" + pem + "\n-----END PRIVATE KEY-----\n" }) };
  const calls = [], original = globalThis.fetch; t.after(() => { globalThis.fetch = original; });
  let rows = [{ document: { name: "x/a" } }, { readTime: "2027-01-01T00:00:00Z" }];
  globalThis.fetch = async (url, init) => { if (String(url).includes("oauth2")) return Response.json({ access_token: "prueba", expires_in: 3600 }); calls.push({ url: String(url), body: JSON.parse(init.body) }); return Response.json(rows); };
  const r = await queryPrivateDocuments(env, "communityGroups/general/posts", { after: "8000000000000-abc", limit: 5, equal: { field: "uid", value: "ana" } });
  assert.deepEqual(r, { documents: [{ name: "x/a" }] });
  assert.match(calls[0].url, /\/documents\/communityGroups\/general:runQuery$/);
  const q = calls[0].body.structuredQuery;
  assert.deepEqual(q.from, [{ collectionId: "posts" }]); assert.equal(q.limit, 5); assert.equal(q.startAt.before, false);
  assert.match(q.startAt.values[0].referenceValue, /^projects\/elesfit-90\/databases\/.+\/documents\/communityGroups\/general\/posts\/8000000000000-abc$/);
  assert.deepEqual(q.where.fieldFilter, { field: { fieldPath: "uid" }, op: "EQUAL", value: { stringValue: "ana" } });
  rows = [{ readTime: "x" }]; assert.deepEqual(await queryPrivateDocuments(env, "communityGroups/general/posts"), { documents: [] });
  for (const bad of [{ after: "../otra" }, { limit: 500 }, { equal: { field: "a.b", value: "x" } }]) await assert.rejects(queryPrivateDocuments(env, "communityGroups/general/posts", bad));
  await assert.rejects(queryPrivateDocuments(env, "communityGroups/general"));
});

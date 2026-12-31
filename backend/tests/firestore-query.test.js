import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { queryPrivateDocuments, prefixPrivateDocuments, countPrivateDocuments } from "../lib/firestore-rest.js";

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
  // Comienzo de un texto: rango y orden sobre el mismo campo, sin índice compuesto.
  rows = [{ document: { name: "x/b" } }];
  assert.deepEqual(await prefixPrivateDocuments(env, "editions/E/communityMembers", { field: "communitySearch", prefix: "an", after: { value: "ana", id: "u1" }, limit: 40 }), { documents: [{ name: "x/b" }] });
  const p = calls.at(-1).body.structuredQuery;
  assert.deepEqual(p.where.compositeFilter.filters.map(({ fieldFilter: f }) => [f.field.fieldPath, f.op, f.value.stringValue]), [["communitySearch", "GREATER_THAN_OR_EQUAL", "an"], ["communitySearch", "LESS_THAN", "an\uf8ff"]]);
  assert.deepEqual(p.orderBy.map((o) => o.field.fieldPath), ["communitySearch", "__name__"]);
  assert.equal(p.startAt.values[0].stringValue, "ana"); assert.match(p.startAt.values[1].referenceValue, /editions\/E\/communityMembers\/u1$/);
  await prefixPrivateDocuments(env, "editions/E/communityMembers", { field: "communitySearch" }); assert.equal(calls.at(-1).body.structuredQuery.where, undefined);
  for (const bad of [{ field: "a.b" }, { field: "a", limit: 101 }, { field: "a", after: { value: "x", id: "../u" } }]) await assert.rejects(prefixPrivateDocuments(env, "editions/E/communityMembers", bad));
  // Conteo sin leer los documentos.
  rows = [{ result: { aggregateFields: { total: { integerValue: "7" } } } }];
  assert.equal(await countPrivateDocuments(env, "a/b/with", { field: "state", values: ["amigo", "enviada"] }), 7);
  assert.match(calls.at(-1).url, /a\/b:runAggregationQuery$/); assert.equal(calls.at(-1).body.structuredAggregationQuery.structuredQuery.where.fieldFilter.op, "IN");
  rows = [{}]; await assert.rejects(countPrivateDocuments(env, "a/b/with", { field: "state", values: ["amigo"] }));
});

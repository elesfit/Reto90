import test from "node:test";
import assert from "node:assert/strict";
import { createAdminClient } from "../admin-client.js";
const ok = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });

test("admin API client sends the Firebase bearer token and paginates pending requests", async () => {
  const calls = [];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return ok({ ok: true, items: [], nextPageToken: "next" });
    },
  });
  const result = await client.listPending({ pageToken: "previous" });
  assert.equal(result.nextPageToken, "next");
  assert.match(calls[0].url, /pageSize=50/);
  assert.match(calls[0].url, /pageToken=previous/);
  assert.equal(calls[0].init.headers.Authorization, "Bearer firebase-id-token");
  assert.equal(calls[0].init.credentials, "omit");
});

test("admin decisions send only enrollment ID and selected cohort or reason", async () => {
  const calls = [];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return ok({ ok: true }); },
  });
  await client.approve("ELESFIT_90_uid-1", "ene27");
  await client.reject("ELESFIT_90_uid-2", "Pago no acreditado");
  assert.deepEqual(JSON.parse(calls[0].init.body), { enrollmentId: "ELESFIT_90_uid-1", groupId: "ene27" });
  assert.deepEqual(JSON.parse(calls[1].init.body), { enrollmentId: "ELESFIT_90_uid-2", reason: "Pago no acreditado" });
  assert.equal(calls[0].init.headers.Authorization, "Bearer firebase-id-token");
});

test("admin API client fails closed without a signed-in account", async () => {
  const client = createAdminClient({ firebaseAuth: { currentUser: null }, fetchImpl: async () => { throw new Error("must not fetch"); } });
  await assert.rejects(client.listPending(), /Iniciá sesión/);
});

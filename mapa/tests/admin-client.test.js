import test from "node:test";
import assert from "node:assert/strict";
import { createAdminClient } from "../admin-client.js";
const ok = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });

test("withdrawal inbox is staging-only, authenticated and read-only", async () => {
  const calls = [], firebaseAuth = { currentUser: { getIdToken: async () => "fixture" } };
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return ok({ ok: true, items: [] }); };
  assert.throws(() => createAdminClient({ firebaseAuth, fetchImpl }).listWithdrawals(), /Solo disponible/);
  await createAdminClient({ firebaseAuth, fetchImpl, apiBase: "https://api-staging.elesfit.com.ar" }).listWithdrawals({ pageToken: "next-test" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api-staging.elesfit.com.ar/admin/withdrawals?pageToken=next-test");
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[0].init.headers.Authorization, "Bearer fixture");
  assert.equal(calls[0].init.body, undefined);
});

test("EPS source queue requires staging and sends only a username with bearer authentication",async()=>{
  const calls=[],firebaseAuth={currentUser:{getIdToken:async()=>"fixture"}},fetchImpl=async(url,init)=>{calls.push({url,init});return ok({ok:true,candidates:[]});};
  assert.throws(()=>createAdminClient({firebaseAuth,fetchImpl}).getEpsSourceQueue("athlete"),/Solo disponible/);
  await createAdminClient({firebaseAuth,fetchImpl,apiBase:"https://api-staging.elesfit.com.ar"}).getEpsSourceQueue("athlete");
  assert.equal(calls[0].url,"https://api-staging.elesfit.com.ar/admin/eps/source-queue?username=athlete");assert.equal(calls[0].init.method,"GET");assert.equal(calls[0].init.headers.Authorization,"Bearer fixture");assert.equal(calls[0].init.body,undefined);
});

test("payment readiness is staging-only and uses authenticated read-only request",async()=>{
  const calls=[];const firebaseAuth={currentUser:{getIdToken:async()=>"test-admin-token"}};
  const fetchImpl=async(url,init)=>{calls.push({url,init});return ok({ok:true,sellerMatches:true});};
  assert.throws(()=>createAdminClient({firebaseAuth,fetchImpl}).getSandboxPaymentReadiness(),/Solo disponible/);
  assert.equal(calls.length,0);
  await createAdminClient({firebaseAuth,fetchImpl,apiBase:"https://api-staging.elesfit.com.ar"}).getSandboxPaymentReadiness();
  assert.equal(calls[0].url,"https://api-staging.elesfit.com.ar/admin/payments/sandbox/readiness");
  assert.equal(calls[0].init.method,"GET");assert.equal(calls[0].init.headers.Authorization,"Bearer test-admin-token");assert.equal(calls[0].init.body,undefined);
});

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

test("admin API client lists enrollments with status, search query and pagination token", async () => {
  const calls = [];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return ok({ ok: true, items: [], nextPageToken: "v1.next" });
    },
  });
  const result = await client.listEnrollments({ status: "active", q: "lucia", pageSize: 25, pageToken: "v1.prev" });
  assert.equal(result.nextPageToken, "v1.next");
  assert.equal(calls[0].url, "https://api.elesfit.com.ar/admin/enrollments/list?pageSize=25&status=active&q=lucia&pageToken=v1.prev");
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[0].init.cache, "no-store");
  assert.equal(calls[0].init.credentials, "omit");
  assert.equal(calls[0].init.headers.Authorization, "Bearer firebase-id-token");
  assert.equal(calls[0].init.body, undefined);
});

test("admin decisions send only enrollment ID and selected cohort or reason", async () => {
  const calls = [];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return ok({ ok: true }); },
  });
  await client.approve("ELESFIT_90_uid-1", "ene27", "normal");
  await client.reject("ELESFIT_90_uid-2", "Pago no acreditado");
  assert.deepEqual(JSON.parse(calls[0].init.body), { enrollmentId: "ELESFIT_90_uid-1", groupId: "ene27", tier: "normal" });
  assert.deepEqual(JSON.parse(calls[1].init.body), { enrollmentId: "ELESFIT_90_uid-2", reason: "Pago no acreditado" });
  assert.equal(calls[0].init.headers.Authorization, "Bearer firebase-id-token");
});

test("admin client uses the isolated staging Worker and rejects foreign APIs", async () => {
  const calls = [];
  const client = createAdminClient({
    apiBase: "https://api-staging.elesfit.com.ar",
    firebaseAuth: { currentUser: { getIdToken: async () => "staging-id-token" } },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return ok({ ok: true, items: [] }); },
  });
  await client.listPending();
  assert.match(calls[0].url, /^https:\/\/api-staging\.elesfit\.com\.ar/);
  assert.throws(() => createAdminClient({ apiBase: "https://attacker.example" }), /Invalid admin API origin/);
});

test("admin API client fails closed without a signed-in account", async () => {
  const client = createAdminClient({ firebaseAuth: { currentUser: null }, fetchImpl: async () => { throw new Error("must not fetch"); } });
  await assert.rejects(client.listPending(), /Iniciá sesión/);
});

test("admin client exposes audit and account status operations with bearer authentication", async () => {
  const calls = [];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "admin-id-token" } },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return ok({ ok: true, events: [] }); },
  });
  await client.listAudit({ pageToken: "audit-next" });
  await client.suspend("athlete", "Solicitud de revisión");
  await client.activate("athlete", "Revisión completada");
  assert.match(calls[0].url, /admin\/audit/);
  assert.equal(calls[0].init.headers.Authorization, "Bearer admin-id-token");
  assert.deepEqual(JSON.parse(calls[1].init.body), { username: "athlete", reason: "Solicitud de revisión" });
  assert.deepEqual(JSON.parse(calls[2].init.body), { username: "athlete", reason: "Revisión completada" });
});


test("admin client sends trainer review values only to the protected review endpoint", async () => {
  const calls = [];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "admin-id-token" } },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return ok({ ok: true, username: "athlete", rankingUpdated: true }); },
  });
  const review = {
    username: "athlete", score: 82.5, strengthScore: 76,
    completedControls: 4, reason: "Fotos y controles verificados",
  };
  const result = await client.saveRankingReview(review);
  assert.equal(result.rankingUpdated, true);
  assert.match(calls[0].url, /admin\/ranking\/review$/);
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers.Authorization, "Bearer admin-id-token");
  assert.deepEqual(JSON.parse(calls[0].init.body), review);
  assert.equal(calls[0].init.credentials, "omit");
});

test("manual approval sends the verified price tier and explains a full tier", async () => {
  const calls = [];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return calls.length === 1 ? ok({ ok: true }) : ok({ ok: false, reason: "capacity-full" }, 409); },
  });
  await client.approve("ELESFIT_90_uid-1", "ene27", "founder");
  assert.deepEqual(JSON.parse(calls[0].init.body), { enrollmentId: "ELESFIT_90_uid-1", groupId: "ene27", tier: "founder" });
  await assert.rejects(client.approve("ELESFIT_90_uid-2", "ene27", "founder"), (error) => error.reason === "capacity-full" && /cupos/.test(error.message));
});

test("manual approval without a price tier never reaches the API", async () => {
  let calls = 0;
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async () => { calls++; return ok({ ok: true }); },
  });
  await assert.rejects(client.approve("ELESFIT_90_uid-1", "ene27"), /precio/);
  await assert.rejects(client.approve("ELESFIT_90_uid-1", "ene27", ""), /precio/);
  assert.equal(calls, 0);
});

test("operators read seat counts with bearer auth and see why a duplicate approval was refused", async () => {
  const calls = [];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return calls.length === 1 ? ok({ ok: true, initialized: false }) : ok({ ok: false, reason: "payment-order-exists" }, 409); },
  });
  assert.deepEqual(await client.getCapacity(), { ok: true, initialized: false });
  assert.equal(calls[0].url, "https://api.elesfit.com.ar/admin/capacity");
  assert.equal(calls[0].init.headers.Authorization, "Bearer firebase-id-token");
  await assert.rejects(client.approve("ELESFIT_90_uid-1", "ene27", "founder"), (error) => error.reason === "payment-order-exists" && /orden de pago de prueba/.test(error.message));
});

test("link hold and release send only the enrollment and price, and explain refusals", async () => {
  const calls = [];
  const replies = [ok({ ok: true, tier: "founder" }), ok({ ok: true, tier: "founder" }), ok({ ok: false, reason: "link-hold-exists" }, 409), ok({ ok: false, reason: "link-hold-tier-mismatch" }, 409), ok({ ok: false, reason: "otra-cosa" }, 409)];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return replies[calls.length - 1]; },
  });
  await client.holdLink("ELESFIT_90_uid-1", "founder");
  assert.equal(calls[0].url, "https://api.elesfit.com.ar/admin/enrollments/hold-link");
  assert.deepEqual(JSON.parse(calls[0].init.body), { enrollmentId: "ELESFIT_90_uid-1", tier: "founder" });
  await client.releaseLink("ELESFIT_90_uid-1");
  assert.equal(calls[1].url, "https://api.elesfit.com.ar/admin/enrollments/release-link");
  assert.deepEqual(JSON.parse(calls[1].init.body), { enrollmentId: "ELESFIT_90_uid-1" });
  await assert.rejects(client.holdLink("ELESFIT_90_uid-1", "founder"), (e) => e.reason === "link-hold-exists" && /ya tiene un cupo reservado/.test(e.message));
  await assert.rejects(client.approve("ELESFIT_90_uid-1", "ene27", "normal"), (e) => e.reason === "link-hold-tier-mismatch" && /otro precio/.test(e.message));
  await assert.rejects(client.holdLink("ELESFIT_90_uid-1", "founder"), (e) => e.reason === undefined && /No se pudo completar/.test(e.message));
  const before = calls.length;
  await assert.rejects(client.holdLink("ELESFIT_90_uid-1", ""), /precio del link/);
  await assert.rejects(client.holdLink("ELESFIT_90_uid-1", "vip"), /precio del link/);
  assert.equal(calls.length, before);
});

test("a founder link after the presale close is explained to the operator", async () => {
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async () => ok({ ok: false, reason: "founder-closed" }, 409),
  });
  await assert.rejects(client.holdLink("ELESFIT_90_uid-1", "founder"), (e) => e.reason === "founder-closed" && /cerró el 18\/1/.test(e.message));
});

test("E01 withdrawal: lookup by username, mandatory reason, and a clear message when it is no longer approved", async () => {
  const calls = [];
  const replies = [
    ok({ ok: true, enrollmentId: "ELESFIT_90_uid-1", username: "devolucion1", status: "approved" }),
    ok({ ok: true, status: "withdrawn" }),
    ok({ ok: false, reason: "not-approved" }, 409),
  ];
  const client = createAdminClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return replies[calls.length - 1]; },
  });
  assert.equal((await client.findEnrollment("devolucion1")).status, "approved");
  assert.equal(calls[0].url, "https://api.elesfit.com.ar/admin/enrollments/lookup?username=devolucion1");
  assert.equal(calls[0].init.method, "GET");
  assert.equal((await client.withdraw("ELESFIT_90_uid-1", "  Devolución aprobada  ")).status, "withdrawn");
  assert.equal(calls[1].url, "https://api.elesfit.com.ar/admin/enrollments/withdraw");
  assert.equal(calls[1].init.method, "POST");
  assert.deepEqual(JSON.parse(calls[1].init.body), { enrollmentId: "ELESFIT_90_uid-1", reason: "Devolución aprobada" });
  await assert.rejects(client.withdraw("ELESFIT_90_uid-1", "Devolución"), (e) => e.reason === "not-approved" && /ya no está aprobada/.test(e.message));
  const before = calls.length;
  for (const reason of ["", "  ", "no", undefined]) await assert.rejects(client.withdraw("ELESFIT_90_uid-1", reason), /motivo del retiro/);
  assert.equal(calls.length, before, "no request without a reason");
});

test("reinstate is staging-only, requires a reason and reports specific errors", async () => {
  const calls = [], firebaseAuth = { currentUser: { getIdToken: async () => "fixture" } };
  const errors = ["not-withdrawn", "account-suspended", "missing-reason"];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return errors.length ? ok({ ok: false, reason: errors.shift() }, 409) : ok({ ok: true, status: "pending" });
  };
  const id = "ELESFIT_90_fixture";
  await assert.rejects(createAdminClient({ firebaseAuth, fetchImpl }).reinstate(id, "Prueba"), /Solo disponible/);
  const client = createAdminClient({ firebaseAuth, fetchImpl, apiBase: "https://api-staging.elesfit.com.ar" });
  for (const reason of ["", "   ", "xx", "x".repeat(121)]) await assert.rejects(client.reinstate(id, reason), /motivo/);
  assert.equal(calls.length, 0);
  for (const message of ["La inscripción no está retirada", "La cuenta está suspendida", "Falta el motivo"]) {
    await assert.rejects(client.reinstate(id, "Prueba"), { message });
  }
  assert.equal((await client.reinstate(id, "  Prueba  ")).status, "pending");
  const { url, init } = calls.at(-1);
  assert.equal(url, "https://api-staging.elesfit.com.ar/admin/enrollments/reinstate");
  assert.equal(init.method, "POST");
  assert.equal(init.headers.Authorization, "Bearer fixture");
  assert.deepEqual(JSON.parse(init.body), { enrollmentId: id, reason: "Prueba" });
});

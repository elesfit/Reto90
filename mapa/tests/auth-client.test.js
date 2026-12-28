import test from "node:test";
import assert from "node:assert/strict";
import { createAuthClient } from "../auth-client.js";

const ok = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });

test("private EPS request never selects identity by query and discards changed sessions",async()=>{
  const auth={currentUser:{uid:"qa",getIdToken:async()=>"fixture"}},calls=[];
  const fetchImpl=async(url,init)=>{calls.push({url,init});return ok({ok:true});};
  await assert.rejects(createAuthClient({firebaseAuth:auth,fetchImpl}).getPrivateEps("qa"),/Solo disponible/);
  const client=createAuthClient({firebaseAuth:auth,fetchImpl,apiBase:"https://api-staging.elesfit.com.ar"});await assert.rejects(client.getPrivateEps("other"),/sesión cambió/);assert.equal(calls.length,0);
  await client.getPrivateEps("qa");assert.equal(calls[0].url,"https://api-staging.elesfit.com.ar/v1/reto90/eps/self");assert.equal(calls[0].init.headers.Authorization,"Bearer fixture");assert.equal(calls[0].init.cache,"no-store");
  const changing=createAuthClient({firebaseAuth:auth,apiBase:"https://api-staging.elesfit.com.ar",fetchImpl:async()=>{auth.currentUser={uid:"other"};return ok({ok:true});}});await assert.rejects(changing.getPrivateEps("qa"),/sesión cambió/);
});

test("login exchanges username credentials for Firebase session without returning custom token", async () => {
  const calls = [];
  let signedIn;
  const client = createAuthClient({
    firebaseAuth: {},
    signInWithCustomToken: async (_auth, token) => { signedIn = token; },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return ok({ ok: true, customToken: "one-time-custom-token" }); },
  });
  const result = await client.login({ username: "athlete", password: "password123" });
  assert.deepEqual(result, { ok: true });
  assert.equal(signedIn, "one-time-custom-token");
  assert.equal(calls[0].url, "https://api.elesfit.com.ar/auth/login");
  assert.equal(calls[0].init.credentials, "omit");
  assert.equal(calls[0].init.cache, "no-store");
  assert.equal(calls[0].init.redirect, "error");
  assert.equal(calls[0].init.headers.Authorization, undefined);
  assert.equal(JSON.stringify(result).includes("one-time-custom-token"), false);
});

test("edition authorization sends the current Firebase ID token, never a client UID", async () => {
  const calls = [];
  const client = createAuthClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    signInWithCustomToken: async () => {},
    fetchImpl: async (url, init) => { calls.push({ url, init }); return ok({ ok: true, authorized: true, editionId: "ELESFIT_90", access: "read-write", groupId: "ene27" }); },
  });
  const result = await client.authorizeEdition({ write: true });
  assert.deepEqual(result, { ok: true, access: "read-write", editionId: "ELESFIT_90", groupId: "ene27" });
  assert.equal(calls[0].init.headers.Authorization, "Bearer firebase-id-token");
  assert.deepEqual(JSON.parse(calls[0].init.body), {});
});

test("write authorization refuses a read-only finished edition", async () => {
  const client = createAuthClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "token" } },
    fetchImpl: async () => ok({ ok: true, authorized: true, editionId: "ELESFIT_90", access: "read-only", groupId: "abr27" }),
  });
  assert.deepEqual(await client.authorizeEdition({ write: true }), { ok: false, access: "read-only", editionId: "ELESFIT_90", groupId: "abr27" });
});

test("authorization rejects an API response with the wrong edition or missing authorization", async () => {
  const wrongEdition = createAuthClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "token" } },
    fetchImpl: async () => ok({ ok: true, authorized: true, editionId: "OTHER", access: "read-write" }),
  });
  await assert.rejects(wrongEdition.authorizeEdition(), /validar el acceso/);

  const missingAuthorization = createAuthClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "token" } },
    fetchImpl: async () => ok({ ok: true, editionId: "ELESFIT_90", access: "read-write" }),
  });
  await assert.rejects(missingAuthorization.authorizeEdition(), /validar el acceso/);
});

test("recovery response does not reveal account existence", async () => {
  const client = createAuthClient({ fetchImpl: async () => ok({ ok: true, message: "If the account exists, recovery instructions will be sent." }) });
  assert.deepEqual(await client.recover("athlete"), { ok: true, message: "If the account exists, recovery instructions will be sent." });
});

test("client accepts the dedicated staging Worker origin", async () => {
  const calls = [];
  const client = createAuthClient({ apiBase: "https://api-staging.elesfit.com.ar", fetchImpl: async url => { calls.push(url); return ok({ ok: true, message: "ok" }); } });
  await client.recover("athlete");
  assert.equal(calls[0], "https://api-staging.elesfit.com.ar/auth/recovery");
});

test("client rejects non-HTTPS or foreign API origins", () => {
  assert.throws(() => createAuthClient({ apiBase: "http://api.elesfit.com.ar" }), /Invalid authentication API origin/);
  assert.throws(() => createAuthClient({ apiBase: "https://attacker.example" }), /Invalid authentication API origin/);
});

test("Orders checkout client only uses staging and sends no client-controlled price or UID",async()=>{
  const auth={currentUser:{uid:"test",getIdToken:async()=>"token"}};let calls=0;
  const fetchImpl=async(url,init)=>{calls++;assert.equal(url,"https://api-staging.elesfit.com.ar/v1/reto90/payment/order");assert.deepEqual(JSON.parse(init.body),{});return ok({ok:true,state:"pending",checkoutUrl:"https://www.mercadopago.com.ar/checkout/v1/redirect?order_id=ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9"});};
  await assert.rejects(createAuthClient({firebaseAuth:auth,fetchImpl}).createSandboxOrder("test"));assert.equal(calls,0);
  const client=createAuthClient({firebaseAuth:auth,apiBase:"https://api-staging.elesfit.com.ar",fetchImpl});assert.equal((await client.createSandboxOrder("test")).state,"pending");assert.equal(calls,1);
  await assert.rejects(client.createSandboxOrder("another"));assert.equal(calls,1);
});

test("weekly sync uses the API of its own build and rejects a changed UID before returning data",async()=>{
  const auth={currentUser:{uid:"uid-1",getIdToken:async()=>"fake"}};let calls=0;
  const production=createAuthClient({firebaseAuth:auth,fetchImpl:async url=>{assert.equal(new URL(url).hostname,"api.elesfit.com.ar");calls++;return ok({ok:true,enabled:false,data:null,revision:null});}});
  assert.equal((await production.getWeeklyProgress(1,"uid-1")).enabled,false);await assert.rejects(production.getWeeklyProgress(1,"otro"));assert.equal(calls,1);calls=0;
  const staging=createAuthClient({apiBase:"https://api-staging.elesfit.com.ar",firebaseAuth:auth,fetchImpl:async(url,init)=>{calls++;assert.equal(url,"https://api-staging.elesfit.com.ar/v1/reto90/weekly-progress?week=1");assert.equal(init.headers.Authorization,"Bearer fake");auth.currentUser={uid:"uid-2"};return ok({ok:true,enabled:true,data:null,revision:null});}});
  await assert.rejects(staging.getWeeklyProgress(1,"uid-1"),/sesión cambió/);assert.equal(calls,1);
  await assert.rejects(staging.getWeeklyProgress(1,"uid-1"));assert.equal(calls,1);
});
test("current goal sync uses the staging account and revision",async()=>{
  const auth={currentUser:{uid:"uid-1",getIdToken:async()=>"fake"}};let calls=0;
  const fetchImpl=async(url,init)=>{calls++;assert.equal(url,"https://api-staging.elesfit.com.ar/v1/reto90/current-goal");if(init.method==="POST")assert.deepEqual(JSON.parse(init.body),{goal:"fitness",revision:null,shareConsent:true});return ok({ok:true,goal:"fitness",revision:"2027-02-01T03:00:00Z"});};
  const client=createAuthClient({firebaseAuth:auth,apiBase:"https://api-staging.elesfit.com.ar",fetchImpl});
  assert.equal((await client.getCurrentGoal("uid-1")).goal,"fitness");assert.equal((await client.saveCurrentGoal("uid-1",{goal:"fitness",revision:null,shareConsent:true})).goal,"fitness");
  await assert.rejects(client.getCurrentGoal("otro"));assert.equal(calls,2);
});
test("assessment client sends the milestone and consent through the staging account",async()=>{
  const auth={currentUser:{uid:"uid-1",getIdToken:async()=>"fake"}},data={modality:"gym",metrics:{peso:"75"}};let calls=0;
  const fetchImpl=async(url,init)=>{calls++;assert.equal(url,"https://api-staging.elesfit.com.ar/v1/reto90/assessment?day=30");if(init.method==="POST")assert.deepEqual(JSON.parse(init.body),{data,revision:null,shareConsent:true});return ok({ok:true,data,revision:"2027-03-03T15:00:00Z"});};
  const client=createAuthClient({firebaseAuth:auth,apiBase:"https://api-staging.elesfit.com.ar",fetchImpl});assert.deepEqual((await client.getAssessment(30,"uid-1")).data,data);await client.saveAssessment(30,"uid-1",{data,revision:null,shareConsent:true});assert.equal(calls,2);
});

test("failed API responses are reduced to a generic client error", async () => {
  const client = createAuthClient({ fetchImpl: async () => ok({ ok: false, error: "private provider details" }, 401) });
  await assert.rejects(client.recover("athlete"), error => {
    assert.match(error.message, /No se pudo completar/);
    assert.equal(error.message.includes("private provider details"), false);
    return true;
  });
});

test("login requires Firebase Auth integration and never exposes API custom token", async () => {
  const client = createAuthClient({ fetchImpl: async () => ok({ ok: true, customToken: "token" }) });
  await assert.rejects(client.login({ username: "athlete", password: "password123" }), /Firebase no está inicializada/);
});


test("ranking client methods reuse Firebase ID token and never accept participant identity", async () => {
  const calls = [];
  const client = createAuthClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      if (init.method === "GET") return ok({ ok: true, entries: [], updatedAt: null });
      if (url.endsWith("/consent")) return ok({ ok: true, consent: true, displayName: "Atleta" });
      return ok({ ok: true, score: 80, eligible: true });
    },
  });
  await client.setRankingConsent({ consent: true, displayName: "Atleta" });
  await client.syncRankingProgress({
    workouts: 8, plannedWorkouts: 10, completedControls: 4,
    stepDays: 8, plannedStepDays: 10, strengthScore: 80,
  });
  const leaderboard = await client.getRankingLeaderboard();
  assert.equal(calls[0].init.headers.Authorization, "Bearer firebase-id-token");
  assert.equal(calls[1].init.headers.Authorization, "Bearer firebase-id-token");
  assert.equal(calls[2].init.method, "GET");
  assert.equal(calls[2].init.credentials, "omit");
  assert.deepEqual(leaderboard.entries, []);
  assert.equal("participantId" in JSON.parse(calls[1].init.body), false);
});


test("ranking consent lookup uses the current Firebase bearer token", async () => {
  const calls = [];
  const client = createAuthClient({
    firebaseAuth: { currentUser: { getIdToken: async () => "firebase-id-token" } },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return ok({ ok: true, consent: true, displayName: "Nombre Público" });
    },
  });
  const result = await client.getRankingConsent();
  assert.equal(result.consent, true);
  assert.equal(calls[0].url, "https://api.elesfit.com.ar/v1/ranking/consent");
  assert.equal(calls[0].init.headers.Authorization, "Bearer firebase-id-token");
});

test("register requires explicit legal acceptance and sends current legalVersion", async () => {
  const calls = [];
  const client = createAuthClient({
    fetchImpl: async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return ok({ ok: true, enrollmentStatus: "pending" }, 201);
    },
  });
  await assert.rejects(client.register({ username: "athlete", email: "a@example.invalid", password: "password123" }), /Términos y condiciones/);
  await assert.rejects(client.register({ username: "athlete", email: "a@example.invalid", password: "password123", legalAccepted: false }), /Términos y condiciones/);
  assert.equal(calls.length, 0);

  const res = await client.register({ username: "athlete", email: "a@example.invalid", password: "password123", legalAccepted: true });
  assert.equal(res.ok, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.elesfit.com.ar/auth/register");
  assert.equal(calls[0].body.legalAccepted, true);
  assert.equal(calls[0].body.legalVersion, "2026-12-e01-v1");
});

import test from "node:test";
import assert from "node:assert/strict";
import { handleApiRequest } from "../routes.js";

const origin = "https://elesfit.com.ar";
test("withdrawal form and inbox stay disabled outside exact staging and fail closed", async () => {
  const env = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging", WITHDRAWAL_FORM_ENABLED: "true" };
  const form = (host) => new Request(`https://${host}/v1/reto90/withdrawal`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: "{}" });
  const inbox = (host, auth = false) => new Request(`https://${host}/admin/withdrawals`, { headers: { Origin: origin, ...(auth ? { Authorization: `Bearer ${"a".repeat(120)}` } : {}) } });
  const staging = "api-staging.elesfit.com.ar";
  assert.equal((await handleApiRequest(form("api.elesfit.com.ar"), env)).status, 503);
  assert.equal((await handleApiRequest(inbox("api.elesfit.com.ar", true), env)).status, 503);
  for (const bad of [{ ...env, WITHDRAWAL_FORM_ENABLED: "false" }, { ...env, FIREBASE_PROJECT_ID: "elesfit-90" }, { ...env, ELESFIT_ENVIRONMENT: "production" }]) {
    assert.equal((await handleApiRequest(form(staging), bad)).status, 503);
    assert.equal((await handleApiRequest(inbox(staging, true), bad)).status, 503);
  }
  assert.equal((await handleApiRequest(inbox(staging), env)).status, 401);
  assert.equal((await handleApiRequest(inbox(staging, true), env)).status, 503);
  assert.equal((await handleApiRequest(form(staging), env)).status, 503);
  assert.equal((await handleApiRequest(form(staging), { ...env, REGISTER_LIMITER: { limit: async () => ({ success: false }) } })).status, 429);
  assert.equal((await handleApiRequest(inbox(staging, true), { ...env, ADMIN_LIMITER: { limit: async () => ({ success: false }) } })).status, 429);
});
test("commercial readiness rejects production, unauthenticated calls and missing limiter",async()=>{
  const path="/admin/payments/sandbox/readiness",env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",MP_SANDBOX_ENABLED:"false"};
  const get=(host,token)=>new Request(`https://${host}${path}`,{headers:{Origin:origin,...(token?{Authorization:`Bearer ${token}`}:{})}});
  assert.equal((await handleApiRequest(get("api.elesfit.com.ar"),env)).status,404);
  assert.equal((await handleApiRequest(get("api-staging.elesfit.com.ar"),env)).status,401);
  assert.equal((await handleApiRequest(get("api-staging.elesfit.com.ar","a".repeat(100)),env)).status,503);
});
function post(path, body = {}, headers = {}) {
  return new Request(`https://api.elesfit.com.ar${path}`, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("weekly backup route requires bearer, shared limiter and explicit bounded week",async()=>{
  const path="/v1/reto90/weekly-progress?week=1",headers={Authorization:`Bearer ${"a".repeat(100)}`};
  assert.equal((await handleApiRequest(post(path,{}),{})).status,401);
  assert.equal((await handleApiRequest(post(path,{},headers),{})).status,503);
  const env={EDITION_LIMITER:{limit:async()=>({success:true})}};
  assert.equal((await handleApiRequest(post("/v1/reto90/weekly-progress?week=14",{},headers),env)).status,400);
  assert.equal((await handleApiRequest(post(path,{},headers),env)).status,503);
});

test("unknown paths and non-POST methods are not exposed", async () => {
  const missing = await handleApiRequest(post("/admin/approve"), {});
  assert.equal(missing.status, 404);
  const get = await handleApiRequest(new Request("https://api.elesfit.com.ar/auth/login", {
    method: "GET", headers: { Origin: origin },
  }), {});
  assert.equal(get.status, 404);
});

test("requests from untrusted origins are rejected", async () => {
  const req = new Request("https://api.elesfit.com.ar/auth/login", {
    method: "POST", headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
    body: JSON.stringify({ username: "abc", password: "password123" }),
  });
  assert.equal((await handleApiRequest(req, {})).status, 403);
});

test("registration requires explicit acceptance of the current legal version", async () => {
  const resMissing = await handleApiRequest(post("/auth/register", {
    username: "test.user", email: "test@example.com", password: "password123",
  }), { FIREBASE_WEB_API_KEY: "test" });
  assert.equal(resMissing.status, 400);
  assert.equal((await resMissing.json()).reason, "legal-acceptance-required");

  const resOld = await handleApiRequest(post("/auth/register", {
    username: "test.user", email: "test@example.com", password: "password123",
    legalAccepted: true, legalVersion: "version-vieja",
  }), { FIREBASE_WEB_API_KEY: "test" });
  assert.equal(resOld.status, 400);
  assert.equal((await resOld.json()).reason, "legal-acceptance-required");
});

test("registration fails closed if shared rate limiting is not configured", async () => {
  const result = await handleApiRequest(post("/auth/register", {
    username: "test.user", email: "test@example.com", password: "password123",
    legalAccepted: true, legalVersion: "2026-12-e01-v1",
  }), { FIREBASE_WEB_API_KEY: "test" });
  assert.equal(result.status, 503);
  assert.deepEqual(await result.json(), { ok: false, error: "Service temporarily unavailable" });
});

test("login and recovery fail closed without their rate-limit bindings", async () => {
  const login = await handleApiRequest(post("/auth/login", {
    username: "test.user", password: "password123",
  }), { FIREBASE_WEB_API_KEY: "test" });
  const recovery = await handleApiRequest(post("/auth/recovery", { username: "test.user" }), {
    FIREBASE_WEB_API_KEY: "test",
  });
  assert.equal(login.status, 503);
  assert.equal(recovery.status, 503);
});

test("registration, login and recovery return 429 when a configured limiter rejects the request", async () => {
  const denied = { limit: async () => ({ success: false }) };
  const env = {
    REGISTER_LIMITER: denied,
    LOGIN_LIMITER: denied,
    RECOVERY_LIMITER: denied,
  };
  const registration = await handleApiRequest(post("/auth/register", {
    username: "test.user", email: "test@example.com", password: "password123",
    legalAccepted: true, legalVersion: "2026-12-e01-v1",
  }), env);
  const login = await handleApiRequest(post("/auth/login", {
    username: "test.user", password: "password123",
  }), env);
  const recovery = await handleApiRequest(post("/auth/recovery", {
    username: "test.user",
  }), env);
  for (const result of [registration, login, recovery]) {
    assert.equal(result.status, 429);
    assert.deepEqual(await result.json(), { ok: false, error: "Too many requests" });
  }
});

test("resending the verification email spends the login quota and its own", async () => {
  const pedir = (env, body = { username: "test.user", password: "password123" }) => handleApiRequest(post("/auth/verification", body), env);
  const claves = [], cupo = (nombre, ok) => ({ limit: async ({ key }) => { claves.push([nombre, key]); return { success: ok }; } });
  assert.equal((await pedir({})).status, 503);
  assert.equal((await pedir({ LOGIN_LIMITER: cupo("l", true) })).status, 503);
  assert.equal((await pedir({ LOGIN_LIMITER: cupo("l", true), RECOVERY_LIMITER: cupo("r", false) })).status, 429);
  assert.equal((await pedir({}, { username: "test.user" })).status, 400);
  const deLogin = claves.filter(([n]) => n === "l").map(([, k]) => k); claves.length = 0;
  await handleApiRequest(post("/auth/login", { username: "test.user", password: "password123" }), { LOGIN_LIMITER: cupo("l", false) });
  assert.ok(deLogin.includes(claves[0][1]), "comparte el cupo con el ingreso");
});

test("rate limiting checks both the client IP and the account identifier", async () => {
  let calls = 0;
  const binding = { limit: async () => ({ success: ++calls === 1 }) };
  const result = await handleApiRequest(post("/auth/login", {
    username: "test.user", password: "password123",
  }), { LOGIN_LIMITER: binding });
  assert.equal(calls, 2);
  assert.equal(result.status, 429);
});

test("limiter infrastructure errors return 503 rather than a rate-limit denial", async () => {
  const binding = { limit: async () => { throw new Error("binding unavailable"); } };
  const result = await handleApiRequest(post("/auth/login", {
    username: "test.user", password: "password123",
  }), { LOGIN_LIMITER: binding });
  assert.equal(result.status, 503);
});

test("edition authorization requires a Firebase bearer token", async () => {
  const result = await handleApiRequest(post("/edition/authorize", {}), {});
  assert.equal(result.status, 401);
  assert.deepEqual(await result.json(), { ok: false, authorized: false });
});

test("preflight permits only the configured site and POST", async () => {
  const req = new Request("https://api.elesfit.com.ar/auth/login", {
    method: "OPTIONS",
    headers: {
      Origin: origin,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type, authorization",
    },
  });
  const result = await handleApiRequest(req, {});
  assert.equal(result.status, 204);
  assert.equal(result.headers.get("Access-Control-Allow-Origin"), origin);
});


test("ranking write routes require a Firebase bearer token and fail closed without rate limiting", async () => {
  const missingToken = await handleApiRequest(post("/v1/ranking/progress", {
    workouts: 0, plannedWorkouts: 0, completedControls: 0,
    stepDays: 0, plannedStepDays: 0, strengthScore: 0,
  }), {});
  assert.equal(missingToken.status, 401);

  const token = "x".repeat(150);
  const noLimiter = await handleApiRequest(post("/v1/ranking/progress", {
    workouts: 0, plannedWorkouts: 0, completedControls: 0,
    stepDays: 0, plannedStepDays: 0, strengthScore: 0,
  }, { Authorization: "Bearer " + token }), {});
  assert.equal(noLimiter.status, 503);
  assert.deepEqual(await noLimiter.json(), { ok: false, error: "Service temporarily unavailable" });
});

test("leaderboard GET is exposed only to the canonical site origin", async () => {
  const denied = await handleApiRequest(new Request("https://api.elesfit.com.ar/v1/ranking/leaderboard", {
    method: "GET", headers: { Origin: "https://evil.example" },
  }), {});
  assert.equal(denied.status, 403);
});


test("ranking consent status requires an authenticated Firebase bearer token", async () => {
  const missingToken = await handleApiRequest(new Request("https://api.elesfit.com.ar/v1/ranking/consent", {
    method: "GET", headers: { Origin: "https://elesfit.com.ar" },
  }), {});
  assert.equal(missingToken.status, 401);
});


test("ranking reads fail closed when shared rate limiting is not configured", async () => {
  const leaderboard = await handleApiRequest(new Request("https://api.elesfit.com.ar/v1/ranking/leaderboard", {
    method: "GET", headers: { Origin: origin, Authorization: "Bearer " + "a".repeat(120) },
  }), {});
  assert.equal(leaderboard.status, 503);

  const consent = await handleApiRequest(new Request("https://api.elesfit.com.ar/v1/ranking/consent", {
    method: "GET", headers: { Origin: origin, Authorization: "Bearer " + "a".repeat(120) },
  }), {});
  assert.equal(consent.status, 503);
});
test("legacy ranking endpoints cannot read or write scores during EPS cutover", async () => {
  const allow={limit:async()=>({success:true})},env={RANKING_LIMITER:allow,ADMIN_LIMITER:allow};
  const headers={Origin:origin,Authorization:"Bearer "+"a".repeat(120)};
  for(const request of [
    new Request("https://api.elesfit.com.ar/v1/ranking/leaderboard",{headers}),
    new Request("https://api.elesfit.com.ar/admin/ranking/review?username=athlete",{headers}),
    post("/v1/ranking/progress",{workouts:1},{Authorization:headers.Authorization}),
    post("/admin/ranking/review",{username:"athlete",score:80,strengthScore:70,completedControls:4,reason:"Control revisado"},{Authorization:headers.Authorization}),
  ]){
    const response=await handleApiRequest(request,env);
    assert.equal(response.status,503);
    assert.deepEqual(await response.json(),{ok:false,error:"Service temporarily unavailable"});
  }
});


test("edition authorization fails closed when its shared limiter is missing", async () => {
  const result = await handleApiRequest(post("/edition/authorize", {}, {
    Authorization: "Bearer " + "a".repeat(120),
  }), {});
  assert.equal(result.status, 503);
  assert.deepEqual(await result.json(), { ok: false, error: "Service temporarily unavailable" });
});

test("admin routes fail closed without their dedicated rate limiter", async () => {
  const response = await handleApiRequest(post("/admin/enrollments/approve", {
    enrollmentId: "ELESFIT_90_uid-1", groupId: "ene27",
  }, { Authorization: "Bearer " + "a".repeat(120) }), {});
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, error: "Service temporarily unavailable" });
});

test("admin enrollment list requires an authenticated token and limiter", async () => {
  const missingToken = await handleApiRequest(new Request("https://api.elesfit.com.ar/admin/enrollments", {
    method: "GET", headers: { Origin: origin },
  }), { ADMIN_LIMITER: { limit: async () => ({ success: true }) } });
  assert.equal(missingToken.status, 401);
});

test("admin account and audit routes require the dedicated limiter", async () => {
  const token = "a".repeat(120);
  const suspend = await handleApiRequest(post("/admin/accounts/suspend", {
    username: "athlete", reason: "Solicitud de revisión",
  }, { Authorization: "Bearer " + token }), {});
  const audit = await handleApiRequest(new Request("https://api.elesfit.com.ar/admin/audit", {
    method: "GET", headers: { Origin: origin, Authorization: "Bearer " + token },
  }), {});
  assert.equal(suspend.status, 503);
  assert.equal(audit.status, 503);
});


test("admin ranking review endpoint is registered and fails closed without admin limiter", async () => {
  const noToken = await handleApiRequest(post("/admin/ranking/review", {
    username: "athlete", score: 80, strengthScore: 70, completedControls: 4, reason: "Control revisado",
  }), {});
  assert.equal(noToken.status, 401);

  const noLimiter = await handleApiRequest(post("/admin/ranking/review", {
    username: "athlete", score: 80, strengthScore: 70, completedControls: 4, reason: "Control revisado",
  }, { Authorization: "Bearer " + "a".repeat(120) }), {});
  assert.equal(noLimiter.status, 503);
});


test("admin ranking review endpoint enforces shared rate limiting", async () => {
  const denied = { limit: async () => ({ success: false }) };
  const result = await handleApiRequest(post("/admin/ranking/review", {
    username: "athlete", score: 80, strengthScore: 70, completedControls: 4, reason: "Control revisado",
  }, { Authorization: "Bearer " + "a".repeat(120) }), { ADMIN_LIMITER: denied });
  assert.equal(result.status, 429);
  assert.deepEqual(await result.json(), { ok: false, error: "Too many requests" });
});


test("admin ranking review rejects out-of-range values at the HTTP boundary", async () => {
  const result = await handleApiRequest(post("/admin/ranking/review", {
    username: "athlete", score: 101, strengthScore: 70, completedControls: 4, reason: "Control revisado",
  }, { Authorization: "Bearer " + "a".repeat(120) }), { ADMIN_LIMITER: { limit: async () => ({ success: true }) } });
  assert.equal(result.status, 400);
  assert.deepEqual(await result.json(), { ok: false, error: "Request could not be completed" });
});


const ADMIN_ROUTE_CASES = [
  ["GET", "/admin/enrollments", null],
  ["GET", "/admin/audit", null],
  ["GET", "/admin/capacity", null],
  ["GET", "/admin/enrollments/lookup?username=test.user", null],
  ["GET", "/admin/initial-control?username=test.user", null],
  ["GET", "/admin/initial-photo?username=test.user&pose=fr", null],
  ["GET", "/admin/ranking/review?username=test.user", null],
  ["POST", "/admin/enrollments/approve", { enrollmentId: "ELESFIT_90_uid-1", groupId: "ene27", tier: "founder" }],
  ["POST", "/admin/enrollments/reject", { enrollmentId: "ELESFIT_90_uid-1", reason: "Solicitud incompleta" }],
  ["POST", "/admin/enrollments/hold-link", { enrollmentId: "ELESFIT_90_uid-1", tier: "founder" }],
  ["POST", "/admin/enrollments/release-link", { enrollmentId: "ELESFIT_90_uid-1" }],
  ["POST", "/admin/enrollments/withdraw", { enrollmentId: "ELESFIT_90_uid-1", reason: "Devolución aprobada" }],
  ["POST", "/admin/accounts/suspend", { username: "athlete", reason: "Solicitud de revisión" }],
  ["POST", "/admin/accounts/activate", { username: "athlete", reason: "Solicitud de revisión" }],
  ["POST", "/admin/ranking/review", { username: "athlete", score: 80, strengthScore: 70, completedControls: 4, reason: "Control revisado" }],
  ["POST", "/admin/edition/status", { status: "paused", reason: "Revisión operativa" }],
];

function adminRouteRequest(method, path, body) {
  const authorization = "Bearer " + "a".repeat(120);
  if (method === "GET") return new Request("https://api.elesfit.com.ar" + path, {
    method, headers: { Origin: origin, Authorization: authorization },
  });
  return post(path, body, { Authorization: authorization });
}

test("every administrative route fails closed when ADMIN_LIMITER is missing", async () => {
  for (const [method, path, body] of ADMIN_ROUTE_CASES) {
    const result = await handleApiRequest(adminRouteRequest(method, path, body), {});
    assert.equal(result.status, 503, method + " " + path);
    assert.deepEqual(await result.json(), { ok: false, error: "Service temporarily unavailable" }, method + " " + path);
  }
});

test("every administrative route is blocked by a rejecting shared ADMIN_LIMITER", async () => {
  let calls = 0;
  const env = { ADMIN_LIMITER: { limit: async () => { calls++; return { success: false }; } } };
  for (const [method, path, body] of ADMIN_ROUTE_CASES) {
    const result = await handleApiRequest(adminRouteRequest(method, path, body), env);
    assert.equal(result.status, 429, method + " " + path);
    assert.deepEqual(await result.json(), { ok: false, error: "Too many requests" }, method + " " + path);
  }
  assert.equal(calls, ADMIN_ROUTE_CASES.length);
});

test("manual approval or link hold without a valid price tier is refused before identity or Firestore calls", async () => {
  const env = { ADMIN_LIMITER: { limit: async () => ({ success: true }) } };
  const realFetch = globalThis.fetch; let outbound = 0;
  globalThis.fetch = async () => { outbound++; throw new Error("no network in this test"); };
  try {
    for (const route of ["/admin/enrollments/approve", "/admin/enrollments/hold-link"]) {
      for (const tier of [undefined, "", "vip", null]) {
        const response = await handleApiRequest(post(route, {
          enrollmentId: "ELESFIT_90_uid-1", groupId: "ene27", ...(tier === undefined ? {} : { tier }),
        }, { Authorization: "Bearer " + "a".repeat(120) }), env);
        assert.equal(response.status, 400, route + " " + String(tier));
      }
    }
  } finally { globalThis.fetch = realFetch; }
  assert.equal(outbound, 0);
});

test("reinstate requires exact staging host, environment, project, bearer and admin limiter", async () => {
  const staging = "api-staging.elesfit.com.ar";
  const env = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging" };
  const request = (host, auth = true) => new Request(`https://${host}/admin/enrollments/reinstate`, {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json", ...(auth ? { Authorization: "Bearer " + "a".repeat(120) } : {}) },
    body: JSON.stringify({ enrollmentId: "ELESFIT_90_fixture", reason: "Prueba" }),
  });
  assert.equal((await handleApiRequest(request("api.elesfit.com.ar"), env)).status, 404);
  assert.equal((await handleApiRequest(request(staging), { ...env, ELESFIT_ENVIRONMENT: "production" })).status, 404);
  assert.equal((await handleApiRequest(request(staging), { ...env, FIREBASE_PROJECT_ID: "elesfit-90" })).status, 404);
  assert.equal((await handleApiRequest(request(staging, false), env)).status, 401);
  assert.equal((await handleApiRequest(request(staging), env)).status, 503);
  assert.equal((await handleApiRequest(request(staging), { ...env, ADMIN_LIMITER: { limit: async () => ({ success: false }) } })).status, 429);
});

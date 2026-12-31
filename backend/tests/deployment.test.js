import test from "node:test";
import assert from "node:assert/strict";
import { deploymentOf, featureEnabled, productionOpen, servedByDeployment } from "../lib/deployment.js";
import { weeklySyncEnabled } from "../lib/weekly-progress-service.js";
import { initialControlEnabled } from "../lib/initial-control-service.js";
import { initialPhotosEnabled } from "../lib/initial-photo-service.js";
import { epsRankingEnabled } from "../lib/eps-closing-service.js";
import { authorizeWeeklyProgress } from "../lib/account-service.js";
import { dailyEnabled } from "../lib/eps-daily.js";
import { queueRegistrationNotice } from "../lib/registration-notice.js";
import { webcrypto } from "node:crypto";
import { batchGetPrivateDocuments } from "../lib/firestore-rest.js";
import { handleApiRequest } from "../routes.js";

const staging = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging" };
const production = { ELESFIT_ENVIRONMENT: "production", FIREBASE_PROJECT_ID: "elesfit-90" };
const flags = { WEEKLY_SYNC_ENABLED: "true", BASELINE_SYNC_ENABLED: "true", EPS_RANKING_ENABLED: "true" };

test("only the two exact environment pairs are recognised; mixed or missing values fail closed", () => {
  assert.equal(deploymentOf(staging), "staging"); assert.equal(deploymentOf(production), "production");
  for (const env of [undefined, {}, { FIREBASE_PROJECT_ID: "elesfit-90" }, { ELESFIT_ENVIRONMENT: "production" }, { ...staging, FIREBASE_PROJECT_ID: "elesfit-90" }, { ...production, FIREBASE_PROJECT_ID: "elesfit-90-staging" }, { ELESFIT_ENVIRONMENT: "constructor", FIREBASE_PROJECT_ID: "elesfit-90" }]) {
    assert.equal(deploymentOf(env), null); assert.equal(featureEnabled({ ...env, X: "true" }, "X"), false); assert.equal(servedByDeployment(env, "api.elesfit.com.ar"), false);
  }
  assert.equal(servedByDeployment(production, "api-staging.elesfit.com.ar"), false); assert.equal(servedByDeployment(staging, "api.elesfit.com.ar"), false);
});
test("backup and ranking need their own switch in production, off by default", () => {
  for (const enabled of [weeklySyncEnabled, initialControlEnabled, epsRankingEnabled]) {
    assert.equal(enabled(production), false); assert.equal(enabled({ ...production, ...flags }), true); assert.equal(enabled({ ...staging, ...flags }), true); assert.equal(enabled({ ...flags, FIREBASE_PROJECT_ID: "elesfit-90" }), false);
  }
});
test("remote photos stay closed in production even with every switch on", () => {
  const photos = { BASELINE_PHOTOS_ENABLED: "true", PRIVATE_PHOTOS: { put() {}, get() {}, delete() {} } };
  assert.equal(initialPhotosEnabled({ ...staging, ...flags, ...photos }), true); assert.equal(initialPhotosEnabled({ ...production, ...flags, ...photos }), false);
});
test("backup routes answer on the matching host only; staging features stay out of production", async () => {
  const get = (host, path) => new Request(`https://${host}${path}`, { headers: { Origin: "https://elesfit.com.ar" } });
  for (const path of ["/v1/reto90/current-goal", "/v1/reto90/assessment?day=1", "/v1/reto90/eps/ranking", "/admin/eps/closing?groupId=ene27"]) {
    assert.equal((await handleApiRequest(get("api.elesfit.com.ar", path), { ...production, ...flags })).status, 401, path);
    assert.equal((await handleApiRequest(get("api-staging.elesfit.com.ar", path), { ...production, ...flags })).status, 404, path);
    assert.equal((await handleApiRequest(get("api.elesfit.com.ar", path), { ...staging, ...flags })).status, 404, path);
  }
  for (const path of ["/v1/reto90/community/feed", "/v1/reto90/eps/self", "/admin/community/reports"]) assert.equal((await handleApiRequest(get("api.elesfit.com.ar", path), { ...production, ...flags })).status, 404, path);
});

test("records are accepted during the day promised after day 90, and not one second more", async () => {
  const doc = (fields) => ({ fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { stringValue: v }])) });
  const docs = { "participants/u1": doc({ accountStatus: "active" }), "enrollments/ELESFIT_90_u1": doc({ uid: "u1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27", assignedGroupId: "ene27" }), "editions/ELESFIT_90": doc({ status: "active", startAt: "2027-02-01T03:00:00Z", endAt: "2027-08-31T03:00:00Z" }) };
  const at = (iso, write = true) => authorizeWeeklyProgress({ FIREBASE_WEB_API_KEY: "k" }, "t", { write, dependencies: { now: () => Date.parse(iso), verifyFirebaseIdToken: async () => ({ ok: true, uid: "u1", emailVerified: true }), getPrivateDocument: async (_e, path) => docs[path] ?? null } });
  assert.equal((await at("2027-05-02T02:59:59Z")).ok, true); assert.equal((await at("2027-05-02T03:00:00Z")).ok, true);
  assert.equal((await at("2027-05-03T02:59:59Z")).ok, true, "2 de mayo 23:59 en Argentina");
  assert.equal((await at("2027-05-03T03:00:00Z")).status, 403); assert.equal((await at("2027-05-03T03:00:00Z", false)).ok, true); assert.equal((await at("2027-01-31T12:00:00Z")).status, 403);
});
test("the batch read asks in groups of 100, keeps the project and fails when a document is not answered", async () => {
  const pair = await webcrypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const pem = Buffer.from(await webcrypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("base64");
  const env = { ...production, FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({ type: "service_account", project_id: "elesfit-90", client_email: "batch-test@elesfit-90.iam.gserviceaccount.com", private_key: `-----BEGIN PRIVATE KEY-----\n${pem}\n-----END PRIVATE KEY-----\n` }) };
  const original = globalThis.fetch, sizes = []; let skip = null;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("oauth2")) return Response.json({ access_token: "a", expires_in: 3600 });
    assert.equal(String(url), "https://firestore.googleapis.com/v1/projects/elesfit-90/databases/(default)/documents:batchGet");
    const body = JSON.parse(init.body); sizes.push(body.documents.length); assert.deepEqual(body.mask, { fieldPaths: ["data"] });
    return Response.json(body.documents.filter((n) => !n.endsWith(`/${skip}`)).map((name) => (name.endsWith("/d3") ? { missing: name } : { found: { name, fields: {} } })));
  };
  try {
    const paths = Array.from({ length: 230 }, (_, i) => `c/d${i}`), result = await batchGetPrivateDocuments(env, paths, ["data"]);
    assert.deepEqual(sizes, [100, 100, 30]); assert.equal(result.size, 230); assert.equal(result.get("c/d3"), null); assert.ok(result.get("c/d229"));
    skip = "d5"; await assert.rejects(batchGetPrivateDocuments(env, paths, ["data"]), /Incomplete/);
    await assert.rejects(batchGetPrivateDocuments(env, ["c/a", "c/a"])); await assert.rejects(batchGetPrivateDocuments(env, ["../x"])); assert.equal((await batchGetPrivateDocuments(env, [])).size, 0);
  } finally { globalThis.fetch = original; }
});

test("community, daily ranking and registration notices are ready for production but closed until their own switch", async () => {
  const get = (host, path) => new Request(`https://${host}${path}`, { headers: { Origin: "https://elesfit.com.ar" } });
  const paths = ["/v1/reto90/community/feed", "/admin/community/reports", "/admin/community/photos", "/admin/community/channel"], open = { ...production, ...flags, COMMUNITY_ENABLED: "true", COMMUNITY_PURGE_ENABLED: "true" };
  for (const path of paths) {
    for (const env of [{ ...production, ...flags }, { ...production, COMMUNITY_ENABLED: "true" }, { ...open, COMMUNITY_ENABLED: "yes" }, { ...open, FIREBASE_PROJECT_ID: "elesfit-90-staging" }]) assert.equal((await handleApiRequest(get("api.elesfit.com.ar", path), env)).status, 404, path);
    assert.equal((await handleApiRequest(get("api.elesfit.com.ar", path), open)).status, 401, path);
    assert.equal((await handleApiRequest(get("api-staging.elesfit.com.ar", path), open)).status, 404, path);
    assert.equal((await handleApiRequest(get("api-staging.elesfit.com.ar", path), staging)).status, 401, path);
  }
  assert.equal(dailyEnabled({ ...production, ...flags }), false); assert.equal(dailyEnabled({ ...production, ...flags, EPS_DAILY_ENABLED: "true" }), true); assert.equal(dailyEnabled({ ...production, EPS_DAILY_ENABLED: "true" }), false); assert.equal(dailyEnabled({ ...staging, ...flags }), true);
  const secrets = { TELEGRAM_BOT_TOKEN: "1:" + "x".repeat(30), TELEGRAM_CHAT_ID: "1" }, sent = [], tasks = [];
  const notice = (env) => queueRegistrationNotice({ ...env, ...secrets }, { waitUntil: (p) => tasks.push(p) }, async (_url, init) => { sent.push(JSON.parse(init.body).text); return new Response(null, { status: 200 }); });
  notice(production); notice({ ...production, REGISTRATION_NOTICE_ENABLED: "1" }); notice({ ...production, REGISTRATION_NOTICE_ENABLED: "true" }); await Promise.all(tasks);
  assert.deepEqual(sent, ["ELESFIT · Hay un registro nuevo."]);
  assert.equal(productionOpen(production, "constructor"), false);
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  getGoogleAuthStatus,
  confirmGoogleAccountLink,
  registerGoogleParticipant,
} from "../lib/google-account-service.js";
import { CURRENT_LEGAL_VERSION } from "../lib/account-policy.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import { handleApiRequest } from "../routes.js";

const stagingEnv = {
  ELESFIT_ENVIRONMENT: "staging",
  FIREBASE_PROJECT_ID: "elesfit-90-staging",
  FIREBASE_WEB_API_KEY: "staging-synthetic-key",
  LOGIN_LIMITER: { limit: async () => ({ success: true }) },
  REGISTER_LIMITER: { limit: async () => ({ success: true }) },
};
const prodEnv = {
  ELESFIT_ENVIRONMENT: "production",
  FIREBASE_PROJECT_ID: "elesfit-90",
  FIREBASE_WEB_API_KEY: "synthetic-prod-web-key",
  LOGIN_LIMITER: { limit: async () => ({ success: true }) },
  REGISTER_LIMITER: { limit: async () => ({ success: true }) },
};

function makeFixture() {
  const docs = new Map();
  let rev = 0;
  const now = new Date("2027-01-12T15:00:00Z");
  const put = (path, values) => {
    docs.set(path, {
      fields: firestoreFields(values),
      updateTime: `2027-01-12T15:00:0${++rev}.000000Z`,
    });
  };
  const passwords = new Map();
  const identities = new Map();

  const deps = {
    lookupFirebaseIdToken: async (_apiKey, token) => identities.get(token) || { ok: false },
    signInWithEmailAndPassword: async (_apiKey, email, password) => {
      const entry = passwords.get(email);
      if (entry && entry.password === password) {
        return { ok: true, data: { localId: entry.uid, idToken: "id-tok" } };
      }
      return { ok: false, errorCode: "INVALID_LOGIN_CREDENTIALS" };
    },
    getPrivateDocument: async (_env, path) => docs.get(path) || null,
    commitPrivateWrites: async (_env, writes) => {
      for (const w of writes) {
        const cur = docs.get(w.path);
        if (w.mode === "create" && cur) return { committed: false };
        if (w.mode === "update" && (!cur || cur.updateTime !== w.updateTime)) return { committed: false };
      }
      for (const w of writes) {
        const cur = docs.get(w.path);
        const fields = w.mode === "update" ? { ...cur.fields, ...w.fields } : w.fields;
        docs.set(w.path, { fields, updateTime: `2027-01-12T15:00:0${++rev}.000000Z` });
      }
      return { committed: true };
    },
    firestoreFields,
    now: () => now,
  };
  return { docs, put, passwords, identities, deps };
}

test("staging Google routes fail closed (404) outside staging environment", async () => {
  const { deps } = makeFixture();
  assert.equal((await getGoogleAuthStatus(prodEnv, "tok", { dependencies: deps })).status, 404);
  assert.equal((await confirmGoogleAccountLink(prodEnv, "tok", { password: "Clave-123" }, { dependencies: deps })).status, 404);
  assert.equal((await registerGoogleParticipant(prodEnv, "tok", { username: "ana.test", legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION }, { editionId: "ELESFIT_90", dependencies: deps })).status, 404);

  for (const path of ["/auth/google/status", "/auth/google/confirm-link", "/auth/google/register"]) {
    const req = new Request(`https://api.elesfit.com.ar${path}`, {
      method: "POST",
      headers: { Origin: "https://elesfit.com.ar", Authorization: "Bearer tok", "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const res = await handleApiRequest(req, prodEnv, {});
    assert.equal(res.status, 404, `${path} must return 404 in production`);
  }
});

test("existing password account ALWAYS requires current password before Google linking, even with verified Google email", async () => {
  const f = makeFixture();
  f.put("usernames/ana.clave", { uid: "uid-ana-1", createdAt: new Date("2027-01-10T12:00:00Z") });
  f.put("privateAccounts/uid-ana-1", {
    email: "ana.clave@example.invalid",
    usernameLower: "ana.clave",
    createdAt: new Date("2027-01-10T12:00:00Z"),
    legalAcceptedAt: new Date("2027-01-10T12:00:00Z"),
    legalVersion: CURRENT_LEGAL_VERSION,
  });
  f.put("participants/uid-ana-1", { usernameLower: "ana.clave", accountStatus: "active" });
  f.passwords.set("ana.clave@example.invalid", { uid: "uid-ana-1", password: "Clave-actual-123" });
  f.identities.set("google-tok-ana", {
    ok: true,
    uid: "uid-ana-1",
    emailVerified: true,
    email: "ana.clave@example.invalid",
    displayName: "Ana Clave",
    providers: ["google.com", "password"],
  });

  // 1. Antes de confirmar contraseña: exige contraseña actual (nunca entra directo)
  const before = await getGoogleAuthStatus(stagingEnv, "google-tok-ana", { dependencies: f.deps });
  assert.deepEqual(before, { ok: true, status: "requires-password-link" });

  // 2. Contraseña incorrecta: 401 y sigue exigiendo contraseña
  const wrong = await confirmGoogleAccountLink(stagingEnv, "google-tok-ana", { password: "otra-password" }, { dependencies: f.deps });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.status, 401);
  assert.equal(f.docs.get("privateAccounts/uid-ana-1").fields.googleLinkedAt, undefined);

  // 3. Contraseña actual correcta: confirma vínculo en el mismo UID
  const confirmed = await confirmGoogleAccountLink(stagingEnv, "google-tok-ana", { password: "Clave-actual-123" }, { dependencies: f.deps });
  assert.deepEqual(confirmed, { ok: true, linked: true });
  assert.ok(f.docs.get("privateAccounts/uid-ana-1").fields.googleLinkedAt?.timestampValue);

  // 4. Siguientes ingresos con Google ya entran directo al mismo UID
  const after = await getGoogleAuthStatus(stagingEnv, "google-tok-ana", { dependencies: f.deps });
  assert.deepEqual(after, { ok: true, status: "ready" });
});

test("new Google user needs username + legal acceptance, creates pending enrollment, and never overwrites an existing user", async () => {
  const f = makeFixture();
  f.identities.set("google-tok-new", {
    ok: true,
    uid: "uid-sofi-google",
    emailVerified: true,
    email: "sofi.nueva@example.invalid",
    displayName: "Sofía Nueva",
    providers: ["google.com"],
  });

  const status = await getGoogleAuthStatus(stagingEnv, "google-tok-new", { dependencies: f.deps });
  assert.deepEqual(status, {
    ok: true,
    status: "needs-registration",
    email: "sofi.nueva@example.invalid",
    displayName: "Sofía Nueva",
  });

  // Sin casilla legal: rechazado
  const noLegal = await registerGoogleParticipant(
    stagingEnv,
    "google-tok-new",
    { username: "sofi.nueva", legalAccepted: false, legalVersion: CURRENT_LEGAL_VERSION },
    { editionId: "ELESFIT_90", dependencies: f.deps }
  );
  assert.equal(noLegal.ok, false);
  assert.equal(noLegal.status, 400);

  // Registro completo: crea docs atómicos con enrollment pending y googleLinkedAt
  const created = await registerGoogleParticipant(
    stagingEnv,
    "google-tok-new",
    { username: "sofi.nueva", legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION },
    { editionId: "ELESFIT_90", dependencies: f.deps }
  );
  assert.deepEqual(created, { ok: true, enrollmentStatus: "pending" });
  assert.equal(f.docs.get("usernames/sofi.nueva").fields.uid.stringValue, "uid-sofi-google");
  assert.equal(f.docs.get("enrollments/ELESFIT_90_uid-sofi-google").fields.status.stringValue, "pending");
  assert.ok(f.docs.get("privateAccounts/uid-sofi-google").fields.googleLinkedAt.timestampValue);

  // Reintentar registrar sobre el mismo UID falla con 409 sin pisar datos
  const dup = await registerGoogleParticipant(
    stagingEnv,
    "google-tok-new",
    { username: "sofi.otra", legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION },
    { editionId: "ELESFIT_90", dependencies: f.deps }
  );
  assert.equal(dup.ok, false);
  assert.equal(dup.status, 409);

  // Ya creada, el estado devuelve ready
  const ready = await getGoogleAuthStatus(stagingEnv, "google-tok-new", { dependencies: f.deps });
  assert.deepEqual(ready, { ok: true, status: "ready" });
});

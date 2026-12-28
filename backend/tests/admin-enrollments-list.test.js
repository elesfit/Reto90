import test from "node:test";
import assert from "node:assert/strict";
import { handleApiRequest } from "../routes.js";
import { listAdminEnrollmentsDirectory } from "../lib/admin-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";

const ORIGIN = "https://elesfit.com.ar";
const PROJECT = "elesfit-90";

function makeDoc(path, values) {
  return {
    name: `projects/${PROJECT}/databases/(default)/documents/${path}`,
    fields: firestoreFields(values),
    updateTime: "2026-12-05T12:00:00.000Z",
  };
}

function createStore({ pageChunkSize = 100 } = {}) {
  const docs = new Map();
  let writes = 0;

  function seed(path, values) {
    docs.set(path, makeDoc(path, values));
  }

  // Admin autorizado + usuario común
  seed("participants/admin-uid", { usernameLower: "admin.ficticio", accountStatus: "active" });
  seed("adminAccess/admin-uid", { enabled: true });
  seed("participants/user-uid", { usernameLower: "alumno.comun", accountStatus: "active" });

  const env = {
    ELESFIT_ENVIRONMENT: "production",
    FIREBASE_PROJECT_ID: PROJECT,
    FIREBASE_WEB_API_KEY: "synthetic-api-key",
    ADMIN_UID_ALLOWLIST: "admin-uid",
    ADMIN_LIMITER: { limit: async () => ({ success: true }) },
  };

  const deps = {
    verifyFirebaseIdToken: async (_key, token) => {
      if (token === "admin-token") return { ok: true, uid: "admin-uid", emailVerified: true };
      if (token === "user-token") return { ok: true, uid: "user-uid", emailVerified: true };
      return { ok: false };
    },
    getFirebaseAdminClaim: async (_env, uid) => uid === "admin-uid",
    getPrivateDocument: async (_env, path) => docs.get(path) || null,
    batchGetPrivateDocuments: async (_env, paths) => new Map(paths.map((p) => [p, docs.get(p) || null])),
    listPrivateDocuments: async (_env, collectionPath, pageSize = 100, pageToken = "") => {
      const all = [...docs.entries()]
        .filter(([k]) => k.startsWith(collectionPath + "/") && k.split("/").length === collectionPath.split("/").length + 1)
        .map(([, d]) => d);
      const start = pageToken ? Number(pageToken) : 0;
      const limit = Math.min(pageSize, pageChunkSize);
      const slice = all.slice(start, start + limit);
      const next = start + limit < all.length ? String(start + limit) : undefined;
      return { documents: slice, ...(next ? { nextPageToken: next } : {}) };
    },
    commitPrivateWrites: async () => { writes++; return { committed: true }; },
    firestoreFields,
    now: () => new Date("2026-12-10T12:00:00Z"),
  };

  function seedStudent({
    uid,
    username,
    displayName = "",
    communityName = "",
    editionId = "ELESFIT_90",
    status = "approved",
    accountStatus = "active",
    groupId = "ene27",
    createdAt = "2026-12-01T15:00:00Z",
    email = `${username}@example.invalid`,
    linkHold = null,
  }) {
    seed(`privateAccounts/${uid}`, { email, usernameLower: username, createdAt });
    seed(`participants/${uid}`, {
      usernameLower: username,
      accountStatus,
      createdAt,
      ...(displayName ? { rankingDisplayName: displayName } : {}),
    });
    if (communityName) {
      seed(`editions/${editionId}/communityMembers/${uid}`, { communityDisplayName: communityName });
    }
    seed(`enrollments/${editionId}_${uid}`, {
      uid,
      editionId,
      status,
      createdAt,
      ...(groupId ? { groupId } : {}),
      ...(linkHold ? {
        linkHoldStatus: "active",
        linkHoldTier: linkHold.tier,
        linkHoldAt: linkHold.heldAt,
        linkHoldExpiresAt: linkHold.expiresAt,
      } : {}),
    });
  }

  return { env, deps, seed, seedStudent, getWrites: () => writes };
}

test("GET /admin/enrollments/list permite solo admins, filtra por estado, excluye otras ediciones y nunca expone correos ni escribe", async () => {
  const s = createStore();
  s.seedStudent({ uid: "u-act", username: "lucia.fit", communityName: "Lucía Activa", status: "approved", accountStatus: "active", groupId: "ene27", createdAt: "2026-12-01T10:00:00Z" });
  s.seedStudent({
    uid: "u-pen", username: "mateo.nuevo", displayName: "Mateo Pendiente", status: "pending", accountStatus: "active", groupId: "",
    createdAt: "2026-12-02T11:00:00Z",
    linkHold: { tier: "founder", heldAt: "2026-12-02T12:00:00Z", expiresAt: "2026-12-04T12:00:00Z" },
  });
  s.seedStudent({ uid: "u-ret", username: "sofia.baja", displayName: "Sofía Retiro", status: "withdrawn", accountStatus: "active", groupId: "abr27", createdAt: "2026-12-03T12:00:00Z" });
  s.seedStudent({ uid: "u-sus", username: "diego.pausa", communityName: "Diego Suspendido", status: "approved", accountStatus: "suspended", groupId: "ene27", createdAt: "2026-12-04T13:00:00Z" });
  // Otra edición: nunca debe aparecer.
  s.seedStudent({ uid: "u-e02", username: "otra.edicion", communityName: "Lucía E02", editionId: "ELESFIT_90_E02", status: "approved", accountStatus: "active", groupId: "ene27" });

  // No admin -> 403
  assert.deepEqual(await listAdminEnrollmentsDirectory(s.env, "user-token", { dependencies: s.deps }), { ok: false, status: 403 });
  assert.deepEqual(await listAdminEnrollmentsDirectory(s.env, "token-invalido", { dependencies: s.deps }), { ok: false, status: 403 });

  // Admin: todos (solo edición actual)
  const all = await listAdminEnrollmentsDirectory(s.env, "admin-token", { status: "all", dependencies: s.deps });
  assert.equal(all.ok, true);
  assert.equal(all.nextPageToken, null);
  assert.deepEqual(all.items.map((i) => i.username), ["lucia.fit", "mateo.nuevo", "sofia.baja", "diego.pausa"]);
  assert.deepEqual(all.items.map((i) => i.listState), ["active", "pending", "withdrawn", "suspended"]);
  for (const item of all.items) {
    assert.equal("email" in item, false, "el listado nunca incluye correo");
    assert.equal(JSON.stringify(item).includes("@example.invalid"), false);
  }

  // Filtros por estado (español e inglés)
  const activos = await listAdminEnrollmentsDirectory(s.env, "admin-token", { status: "activos", dependencies: s.deps });
  assert.deepEqual(activos.items.map((i) => i.username), ["lucia.fit"]);
  assert.equal(activos.items[0].displayName, "Lucía Activa");
  assert.equal(activos.items[0].groupId, "ene27");

  const pendientes = await listAdminEnrollmentsDirectory(s.env, "admin-token", { status: "pendientes", dependencies: s.deps });
  assert.deepEqual(pendientes.items.map((i) => i.username), ["mateo.nuevo"]);
  assert.equal(pendientes.items[0].linkHold?.tier, "founder");

  const retirados = await listAdminEnrollmentsDirectory(s.env, "admin-token", { status: "retirados", dependencies: s.deps });
  assert.deepEqual(retirados.items.map((i) => i.username), ["sofia.baja"]);
  assert.equal(retirados.items[0].groupId, "abr27");

  const suspendidos = await listAdminEnrollmentsDirectory(s.env, "admin-token", { status: "suspendidos", dependencies: s.deps });
  assert.deepEqual(suspendidos.items.map((i) => i.username), ["diego.pausa"]);
  assert.equal(suspendidos.items[0].accountStatus, "suspended");

  // Búsqueda por usuario o nombre visible (sin distinguir acentos ni mayúsculas, tolera @)
  const byName = await listAdminEnrollmentsDirectory(s.env, "admin-token", { q: "lucia", dependencies: s.deps });
  assert.deepEqual(byName.items.map((i) => i.username), ["lucia.fit"], "no incluye Lucía de otra edición");
  const byUser = await listAdminEnrollmentsDirectory(s.env, "admin-token", { q: "@SOFIA.b", dependencies: s.deps });
  assert.deepEqual(byUser.items.map((i) => i.username), ["sofia.baja"]);
  const byVisible = await listAdminEnrollmentsDirectory(s.env, "admin-token", { q: "Suspendido", dependencies: s.deps });
  assert.deepEqual(byVisible.items.map((i) => i.username), ["diego.pausa"]);

  assert.equal(s.getWrites(), 0, "solo lectura: cero escrituras en Firestore");
});

test("paginación completa con nextPageToken sin repetir ni omitir registros entre múltiples páginas de Firestore", async () => {
  // Simula páginas de Firestore de 4 documentos mientras pedimos pageSize=2.
  const s = createStore({ pageChunkSize: 4 });
  const expected = [];
  for (let i = 1; i <= 9; i++) {
    const uid = `u-${String(i).padStart(2, "0")}`;
    const username = `alumno.${String(i).padStart(2, "0")}`;
    const status = i % 3 === 0 ? "pending" : i % 4 === 0 ? "withdrawn" : "approved";
    s.seedStudent({ uid, username, displayName: `Alumno ${i}`, status, accountStatus: i === 8 ? "suspended" : "active" });
    expected.push(username);
    // Intercalar registros de otra edición en medio de las páginas
    if (i % 3 === 0) {
      s.seedStudent({ uid: `otra-${i}`, username: `ajeno.${i}`, editionId: "E02", status: "approved" });
    }
  }

  const collected = [];
  let pageToken = "";
  let pages = 0;
  do {
    const res = await listAdminEnrollmentsDirectory(s.env, "admin-token", {
      status: "all", pageSize: 2, pageToken, dependencies: s.deps,
    });
    assert.equal(res.ok, true);
    collected.push(...res.items.map((i) => i.username));
    pageToken = res.nextPageToken || "";
    pages++;
    assert.ok(pages <= 10, "la paginación debe terminar");
  } while (pageToken);

  assert.equal(new Set(collected).size, collected.length, "sin duplicados");
  assert.deepEqual(collected, expected, "todos los alumnos de la edición actual y ninguno de otra");

  // También paginando con filtro de estado activo
  const activeCollected = [];
  pageToken = "";
  do {
    const res = await listAdminEnrollmentsDirectory(s.env, "admin-token", {
      status: "active", pageSize: 2, pageToken, dependencies: s.deps,
    });
    assert.equal(res.ok, true);
    activeCollected.push(...res.items.map((i) => i.username));
    pageToken = res.nextPageToken || "";
  } while (pageToken);
  assert.equal(new Set(activeCollected).size, activeCollected.length);
  assert.deepEqual(activeCollected, ["alumno.01", "alumno.02", "alumno.05", "alumno.07"]);
});

test("frontera HTTP de GET /admin/enrollments/list valida token, parámetros y Cache-Control: no-store", async () => {
  const token = "a".repeat(120);
  const env = { ADMIN_LIMITER: { limit: async () => ({ success: true }) } };
  const get = (qs, auth = true) => new Request(`https://api.elesfit.com.ar/admin/enrollments/list${qs}`, {
    method: "GET",
    headers: { Origin: ORIGIN, ...(auth ? { Authorization: "Bearer " + token } : {}) },
  });

  const noToken = await handleApiRequest(get("", false), env);
  assert.equal(noToken.status, 401);
  assert.equal(noToken.headers.get("Cache-Control"), "no-store");

  const badStatus = await handleApiRequest(get("?status=inventado"), env);
  assert.equal(badStatus.status, 400);

  const badSize = await handleApiRequest(get("?pageSize=999"), env);
  assert.equal(badSize.status, 400);

  const badCursor = await handleApiRequest(get("?pageToken=no-valido"), env);
  assert.equal(badCursor.status, 400);

  const badQuery = await handleApiRequest(get("?q=" + "a".repeat(61)), env);
  assert.equal(badQuery.status, 400);
});

// Prueba de navegador para la lista de alumnos del panel (Participantes).
// Usa UI real (mapa/admin/) + Worker real (backend/cloudflare-worker.js) con
// datos ficticios en memoria. Verifica filtros, búsqueda, paginación, estados
// vacío y error con reintento, ficha con retirar/suspender, privacidad de correo
// y diseño responsivo a 360, 390 y 1200 px.
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { generateKeyPairSync } from "node:crypto";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import worker from "../backend/cloudflare-worker.js";
import { MANUAL_CAPACITY_PATH } from "../backend/lib/admin-service.js";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const shotsDir = process.env.ALUMNOS_SHOTS_DIR || "";
const PROJECT = "elesfit-90-staging";
const SITE = "https://elesfit.com.ar";
const API = "https://api-staging.elesfit.com.ar";
const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const allow = { limit: async () => ({ success: true }) };
const env = {
  ELESFIT_ENVIRONMENT: "staging",
  FIREBASE_PROJECT_ID: PROJECT,
  FIREBASE_WEB_API_KEY: "synthetic-web-key",
  FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({
    project_id: PROJECT,
    client_email: "elesfit-worker-staging@elesfit-90-staging.iam.gserviceaccount.com",
    private_key: privateKey,
  }),
  ADMIN_UID_ALLOWLIST: "admin-ficticio",
  REGISTER_LIMITER: allow,
  LOGIN_LIMITER: allow,
  RECOVERY_LIMITER: allow,
  EDITION_LIMITER: allow,
  ADMIN_LIMITER: allow,
};

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const idTokenFor = (uid) => `${b64({ alg: "none", typ: "JWT" })}.${b64({ uid, pad: "x".repeat(80) })}.ficticio`;
const uidOf = (token) => { try { return JSON.parse(Buffer.from(String(token).split(".")[1], "base64url").toString()).uid; } catch { return null; } };
const users = new Map();
const byEmail = new Map();
const docs = new Map();
let rev = 0;
let failListOnce = false;
const stamp = () => new Date(Date.UTC(2026, 11, 5) + ++rev).toISOString().replace("Z", "000Z");
const docName = (p) => `projects/${PROJECT}/databases/(default)/documents/${p}`;
const fieldsOf = (values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [
  k,
  typeof v === "string"
    ? (k.endsWith("At") && /^\d{4}-\d{2}-\d{2}T/.test(v) ? { timestampValue: v } : { stringValue: v })
    : typeof v === "boolean" ? { booleanValue: v } : { integerValue: String(v) },
]));
function putDoc(p, values) {
  docs.set(p, { name: docName(p), fields: fieldsOf(values), updateTime: stamp() });
}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  const body = init.body ? (typeof init.body === "string" ? init.body : init.body.toString()) : "";
  if (url.host === "oauth2.googleapis.com") return json({ access_token: "fake-access-token", expires_in: 3600 });
  if (url.host === "identitytoolkit.googleapis.com") {
    const op = url.pathname.split("/").pop(), b = body ? JSON.parse(body) : {};
    if (op === "accounts:signInWithPassword") {
      const uid = byEmail.get(b.email), u = users.get(uid);
      return u && u.password === b.password ? json({ localId: uid, idToken: idTokenFor(uid) }) : json({ error: { message: "INVALID_LOGIN_CREDENTIALS" } }, 400);
    }
    if (op === "accounts:lookup") {
      const uid = b.idToken ? uidOf(b.idToken) : b.localId?.[0], u = users.get(uid);
      return u ? json({ users: [{ localId: uid, emailVerified: u.emailVerified, ...(u.customAttributes ? { customAttributes: u.customAttributes } : {}) }] }) : json({ error: { message: "USER_NOT_FOUND" } }, 400);
    }
  }
  if (url.host === "firestore.googleapis.com") {
    const prefix = `/v1/projects/${PROJECT}/databases/(default)/documents`;
    const rest = decodeURIComponent(url.pathname.slice(prefix.length));
    if (rest === ":batchGet") {
      const { documents = [] } = JSON.parse(body);
      return json(documents.map((name) => {
        const p = name.split("/documents/")[1], d = docs.get(p);
        return d ? { found: d } : { missing: name };
      }));
    }
    const p = rest.replace(/^\//, ""), parts = p.split("/");
    if (parts.length % 2 === 0) {
      const d = docs.get(p);
      return d ? json(d) : json({ error: { status: "NOT_FOUND" } }, 404);
    }
    const all = [...docs.entries()].filter(([k]) => k.startsWith(p + "/") && k.split("/").length === parts.length + 1).map(([, d]) => d);
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || "100")));
    const start = Number(url.searchParams.get("pageToken") || "0");
    const slice = all.slice(start, start + pageSize);
    const next = start + pageSize < all.length ? String(start + pageSize) : undefined;
    return json({ documents: slice, ...(next ? { nextPageToken: next } : {}) });
  }
  throw new Error(`Blocked outbound request to ${url.host}`);
};

function seedBase() {
  docs.clear(); users.clear(); byEmail.clear();
  users.set("admin-ficticio", { email: "admin@example.invalid", password: "Admin-ficticio-123", emailVerified: true, customAttributes: JSON.stringify({ admin: true }) });
  byEmail.set("admin@example.invalid", "admin-ficticio");
  putDoc("usernames/admin.ficticio", { uid: "admin-ficticio" });
  putDoc("privateAccounts/admin-ficticio", { email: "admin@example.invalid", usernameLower: "admin.ficticio" });
  putDoc("participants/admin-ficticio", { accountStatus: "active", usernameLower: "admin.ficticio" });
  putDoc("adminAccess/admin-ficticio", { enabled: true });
  putDoc("editions/ELESFIT_90", { status: "upcoming", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" });
  putDoc(MANUAL_CAPACITY_PATH, { founderHeld: 1, founderSold: 12, normalHeld: 0, normalSold: 5 });
}

function seedStudent({ uid, username, displayName = "", communityName = "", editionId = "ELESFIT_90", status = "approved", accountStatus = "active", groupId = "ene27", createdAt = "2026-12-02T14:30:00Z", linkHold = null }) {
  putDoc(`usernames/${username}`, { uid, createdAt });
  putDoc(`privateAccounts/${uid}`, { email: `${username}@example.invalid`, usernameLower: username, createdAt });
  putDoc(`participants/${uid}`, {
    usernameLower: username,
    accountStatus,
    createdAt,
    ...(displayName ? { rankingDisplayName: displayName } : {}),
  });
  if (communityName) putDoc(`editions/${editionId}/communityMembers/${uid}`, { communityDisplayName: communityName });
  putDoc(`enrollments/${editionId}_${uid}`, {
    uid,
    editionId,
    status,
    createdAt,
    ...(groupId ? { groupId } : {}),
    ...(status === "approved" ? { capacityTier: "founder", reviewedAt: "2026-12-03T15:00:00Z" } : {}),
    ...(status === "withdrawn" ? { withdrawnAt: "2026-12-06T18:00:00Z", withdrawalReason: "Devolución sintética" } : {}),
    ...(linkHold ? { linkHoldStatus: "active", linkHoldTier: linkHold.tier, linkHoldAt: linkHold.heldAt, linkHoldExpiresAt: linkHold.expiresAt } : {}),
  });
}

const mime = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".css": "text/css", ".svg": "image/svg+xml" };
const sdkAuth = `const KEY="ef-fake-session";const subs=new Set();const mk=t=>t?{uid:JSON.parse(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).uid,getIdToken:async()=>t}:null;
const auth={currentUser:mk(localStorage.getItem(KEY))};const emit=()=>subs.forEach(cb=>cb(auth.currentUser));
export const getAuth=()=>auth;export const browserLocalPersistence={};export const setPersistence=async()=>{};
export const onIdTokenChanged=(a,cb)=>{subs.add(cb);queueMicrotask(()=>cb(auth.currentUser));return()=>subs.delete(cb);};
export const signInWithCustomToken=async(a,token)=>{localStorage.setItem(KEY,token);auth.currentUser=mk(token);emit();return {user:auth.currentUser};};
export const signOut=async()=>{localStorage.removeItem(KEY);auth.currentUser=null;emit();};`;

const listResponses = [];
async function wire(context) {
  await context.route("**/*", async (route) => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin === SITE) {
      if (url.pathname === "/mapa/firebase-config.js") return route.fulfill({ contentType: "text/javascript", body: `export const firebaseConfig={projectId:"${PROJECT}",apiKey:"synthetic-web-key"};export const apiBase="${API}";` });
      const file = path.join(root, url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname);
      if (!file.startsWith(root + path.sep)) return route.fulfill({ status: 404 });
      try { return route.fulfill({ contentType: mime[path.extname(file)] || "application/octet-stream", body: await readFile(file) }); } catch { return route.fulfill({ status: 404 }); }
    }
    if (url.host === "www.gstatic.com" && url.pathname.endsWith("/firebase-app.js")) return route.fulfill({ contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: "export const initializeApp=x=>x;" });
    if (url.host === "www.gstatic.com" && url.pathname.endsWith("/firebase-auth.js")) return route.fulfill({ contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: sdkAuth });
    if (url.origin === API) {
      if (url.pathname === "/admin/enrollments/list" && failListOnce) {
        failListOnce = false;
        return route.fulfill({
          status: 503,
          headers: { "content-type": "application/json", "access-control-allow-origin": SITE, "cache-control": "no-store" },
          body: JSON.stringify({ ok: false, error: "Service temporarily unavailable" }),
        });
      }
      const headers = await req.allHeaders();
      const body = ["GET", "HEAD", "OPTIONS"].includes(req.method()) ? undefined : req.postData();
      const res = await worker.fetch(new Request(req.url(), { method: req.method(), headers, body }), env, { waitUntil() {} });
      const buf = Buffer.from(await res.arrayBuffer());
      if (url.pathname === "/admin/enrollments/list" && res.status === 200) {
        listResponses.push(buf.toString("utf8"));
      }
      return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: buf });
    }
    return route.abort();
  });
}

let browser;
try {
  if (shotsDir) await mkdir(shotsDir, { recursive: true });
  seedBase();
  // Un alumno ficticio de cada estado + uno de otra edición (no debe aparecer)
  seedStudent({ uid: "f-activo", username: "lucia.activa", communityName: "Lucía Ficticia", status: "approved", accountStatus: "active", groupId: "ene27", createdAt: "2026-12-01T13:15:00Z" });
  seedStudent({
    uid: "f-pendiente", username: "mateo.espera", displayName: "Mateo Prueba", status: "pending", accountStatus: "active", groupId: "", createdAt: "2026-12-02T16:40:00Z",
    linkHold: { tier: "founder", heldAt: "2026-12-02T17:00:00Z", expiresAt: "2027-01-10T17:00:00Z" },
  });
  seedStudent({ uid: "f-retirado", username: "sofia.retiro", displayName: "Sofía Retirada", status: "withdrawn", accountStatus: "active", groupId: "abr27", createdAt: "2026-12-03T18:20:00Z" });
  seedStudent({ uid: "f-suspendido", username: "diego.pausa", communityName: "Diego Suspendido", status: "approved", accountStatus: "suspended", groupId: "ene27", createdAt: "2026-12-04T19:05:00Z" });
  seedStudent({ uid: "f-e02", username: "otra.edicion", communityName: "Ajeno E02", editionId: "ELESFIT_90_E02", status: "approved", accountStatus: "active", groupId: "ene27" });

  browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: "block" });
  await wire(ctx);
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.setDefaultTimeout(12000);

  await page.goto(`${SITE}/mapa/admin/`);
  await page.fill("#username", "admin.ficticio");
  await page.fill("#password", "Admin-ficticio-123");
  await page.click("#login-button");
  await page.locator("#count-registros", { hasText: "1" }).waitFor();

  // Abrir Alumnos y cambiar a "Todos" para ver un alumno de cada estado.
  await page.click('[data-tab="participantes"]');
  await page.locator("#student-filters [data-filter='all']").click();
  await page.locator("#items article.item").nth(3).waitFor();
  assert.equal(await page.locator("#items article.item").count(), 4);
  const listText = await page.locator("#items").innerText();
  for (const expected of [
    "@lucia.activa", "Lucía Ficticia", "Activo", "Febrero 2027", "Alta 1 dic 2026",
    "@mateo.espera", "Mateo Prueba", "Pendiente", "Alta 2 dic 2026",
    "@sofia.retiro", "Sofía Retirada", "Retirado", "Mayo 2027", "Alta 3 dic 2026",
    "@diego.pausa", "Diego Suspendido", "Suspendido", "Alta 4 dic 2026",
  ]) {
    assert.ok(listText.includes(expected), `falta en lista: ${expected}`);
  }
  assert.equal(listText.includes("otra.edicion"), false, "otra edición no debe aparecer");
  assert.equal(listText.includes("@example.invalid"), false, "correo no debe aparecer en la lista");

  // Un solo buscador en Participantes, con las pestañas debajo
  const layoutCheck = await page.evaluate(() => {
    const searchForms = document.querySelectorAll('[data-sec="participantes"] form[id*="search"], [data-sec="participantes"] form[id*="lookup"]');
    const searchRect = document.querySelector("#student-search-form").getBoundingClientRect();
    const filterRect = document.querySelector("#student-filters").getBoundingClientRect();
    const sideButtons = [...document.querySelectorAll("#admin-bar button")].filter((b) => !b.hidden);
    const missingIcons = sideButtons.filter((b) => !b.querySelector("svg")).map((b) => b.textContent.trim());
    const fontLink = document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis.com"]')?.getAttribute("href") || "";
    const titles = ["h1", "#student-list-title", ".brand"].map((sel) => ({
      sel,
      font: getComputedStyle(document.querySelector(sel)).fontFamily,
    }));
    return {
      searchFormCount: searchForms.length,
      tabsBelowSearch: filterRect.top >= searchRect.bottom - 1,
      sideButtonCount: sideButtons.length,
      missingIcons,
      fontLink,
      titles,
    };
  });
  assert.equal(layoutCheck.searchFormCount, 1, "debe haber un solo buscador");
  assert.equal(layoutCheck.tabsBelowSearch, true, "las pestañas deben estar debajo del buscador");
  assert.deepEqual(layoutCheck.missingIcons, [], "todos los ítems del menú lateral deben tener ícono");
  assert.ok(layoutCheck.sideButtonCount >= 9);
  assert.match(layoutCheck.fontLink, /family=Oswald:wght@500;600;700/);
  for (const t of layoutCheck.titles) {
    assert.match(t.font, /^"?Oswald/i, `título ${t.sel} debe usar Oswald: ${t.font}`);
  }

  // Verificar píldora bordó #A13036 en botón principal y pestaña activa
  const pillStyle = await page.evaluate(() => {
    const activeTab = document.querySelector("#student-filters [aria-selected='true']");
    const searchBtn = document.querySelector("#student-search-submit");
    return {
      tabBg: getComputedStyle(activeTab).backgroundColor,
      tabRadius: parseFloat(getComputedStyle(activeTab).borderTopLeftRadius),
      btnBg: getComputedStyle(searchBtn).backgroundColor,
      btnRadius: parseFloat(getComputedStyle(searchBtn).borderTopLeftRadius),
    };
  });
  assert.equal(pillStyle.tabBg, "rgb(161, 48, 54)");
  assert.equal(pillStyle.btnBg, "rgb(161, 48, 54)");
  assert.ok(pillStyle.tabRadius >= 99 && pillStyle.btnRadius >= 99, `botones principales deben ser píldora: ${JSON.stringify(pillStyle)}`);

  // Capturas responsivas a 360, 390 y 1200 px con un alumno de cada estado
  for (const width of [360, 390, 1200]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `desborde horizontal en ${width}px`);
    if (width === 360) {
      const header = await page.evaluate(() => {
        const brand = document.querySelector(".brand");
        const envBadge = document.querySelector("#environment");
        const brandRect = brand.getBoundingClientRect();
        const envRect = envBadge.getBoundingClientRect();
        const spanRect = brand.querySelector("span").getBoundingClientRect();
        return {
          brandH: brandRect.height,
          envH: envRect.height,
          sameLineBrand: Math.abs(spanRect.top - brandRect.top) < 12,
          noOverlap: brandRect.right <= envRect.left + 1,
        };
      });
      assert.ok(header.brandH <= 36 && header.sameLineBrand, `logo partido en 360px: ${JSON.stringify(header)}`);
      assert.ok(header.envH <= 32, `badge Prueba partido en 360px: ${JSON.stringify(header)}`);
      assert.ok(header.noOverlap, `logo y Prueba se pisan en 360px: ${JSON.stringify(header)}`);
    }
    if (shotsDir) {
      const fullH = await page.evaluate(() => Math.max(844, document.documentElement.scrollHeight));
      await page.setViewportSize({ width, height: fullH });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(shotsDir, `panel_alumnos_${width}px.png`), fullPage: false });
    }
  }
  await page.setViewportSize({ width: 1200, height: 900 });

  // Verificar filtros por cada estado
  for (const [filter, expectedUser] of [
    ["active", "@lucia.activa"],
    ["pending", "@mateo.espera"],
    ["withdrawn", "@sofia.retiro"],
    ["suspended", "@diego.pausa"],
  ]) {
    await page.locator(`#student-filters [data-filter='${filter}']`).click();
    await page.locator("#items article.item", { hasText: expectedUser }).waitFor();
    assert.equal(await page.locator("#items article.item").count(), 1, `filtro ${filter}`);
  }

  // Búsqueda por nombre visible y estado vacío exacto
  await page.locator("#student-filters [data-filter='all']").click();
  await page.locator("#items article.item").nth(3).waitFor();
  await page.fill("#student-search", "lucia");
  await page.click("#student-search-submit");
  await page.waitForFunction(() => document.querySelectorAll("#items article.item").length === 1);
  assert.match(await page.locator("#items").innerText(), /@lucia\.activa/);

  await page.fill("#student-search", "nadie.coincide");
  await page.click("#student-search-submit");
  await page.locator("#items .empty", { hasText: "No hay alumnos con ese filtro." }).waitFor();
  await page.click("#student-search-clear");
  await page.locator("#items article.item").nth(3).waitFor();

  // Estado de error + botón Reintentar
  failListOnce = true;
  await page.locator("#student-filters [data-filter='active']").click();
  await page.locator("#student-error", { hasText: "No se pudo cargar. Reintentá." }).waitFor();
  await page.click("#student-retry");
  await page.locator("#items article.item", { hasText: "@lucia.activa" }).waitFor();
  assert.equal(await page.locator("#student-error").isHidden(), true);

  // Tocar una fila aprobada abre la ficha existente con Retirar y Suspender
  await page.locator("#items button", { hasText: "@lucia.activa" }).click();
  await page.locator("#student-name", { hasText: "@lucia.activa" }).waitFor();
  await page.click("#sensitive summary");
  await page.locator("#withdraw-submit", { hasText: "Retirar de E01" }).waitFor();
  await page.locator("#account-form [value='suspend']", { hasText: "Suspender cuenta" }).waitFor();
  await page.click("#back-list");
  await page.locator("#student-list").waitFor();

  // Paginación completa con "Cargar más" sin repetir (28 alumnos en edición actual + 1 en otra)
  for (let i = 1; i <= 24; i++) {
    seedStudent({
      uid: `f-extra-${String(i).padStart(2, "0")}`,
      username: `extra.${String(i).padStart(2, "0")}`,
      displayName: `Extra ${i}`,
      status: "approved",
      accountStatus: "active",
      groupId: i % 2 === 0 ? "abr27" : "ene27",
      createdAt: `2026-12-${String(5 + (i % 20)).padStart(2, "0")}T12:00:00Z`,
    });
  }
  await page.locator("#student-filters [data-filter='all']").click();
  await page.waitForFunction(() => document.querySelectorAll("#items article.item").length === 25);
  assert.equal(await page.locator("#more").isVisible(), true);
  await page.click("#more");
  await page.waitForFunction(() => document.querySelectorAll("#items article.item").length === 28);
  assert.equal(await page.locator("#more").isHidden(), true);
  const allHandles = await page.locator("#items .student-row-top strong").allTextContents();
  assert.equal(new Set(allHandles).size, 28, "paginación en navegador sin duplicados");
  assert.equal(allHandles.includes("@otra.edicion"), false);

  // Privacidad: ningún correo en respuestas del listado ni en storage del navegador
  for (const raw of listResponses) assert.equal(raw.includes("@example.invalid"), false);
  const storageDump = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }));
  assert.equal(storageDump.includes("@example.invalid"), false, "ningún correo en storage");
  assert.equal(storageDump.includes("lucia.activa"), false, "la lista no se guarda en storage");

  assert.deepEqual(pageErrors, []);
  console.log("Panel alumnos browser test passed: filtros, búsqueda, vacío, error+reintento, ficha retirar/suspender, paginación 28/28 sin duplicados, 360/390/1200px sin desborde y cero correos en navegador.");
} finally {
  globalThis.fetch = realFetch;
  await browser?.close();
}

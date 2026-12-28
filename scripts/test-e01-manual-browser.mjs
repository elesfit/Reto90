// E01 plan B browser walkthrough with synthetic accounts only.
// Real UI (mapa/, mapa/admin/) + real Worker routes (backend/routes.js) + real
// services. Google is replaced in-process: Identity Toolkit, OAuth token and
// Firestore REST are answered from memory, so nothing leaves this machine and
// no staging/production project, payment provider or secret is used.
// Not covered here: real Firebase signature checks, real email delivery, CDN
// Firebase SDK (stubbed), Cloudflare rate limits (stubbed to allow).
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { generateKeyPairSync } from "node:crypto";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import worker from "../backend/cloudflare-worker.js";
import { ensureManualCapacityCounter } from "../backend/lib/manual-capacity-init.js";
import { MANUAL_CAPACITY_PATH } from "../backend/lib/admin-service.js";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const shotsDir = process.env.E01_SHOTS_DIR || "";
// Exact staging identifier is required by the credential boundary. All Google
// requests below are intercepted, use a generated key and an in-memory store.
const PROJECT = "elesfit-90-staging", SITE = "https://elesfit.com.ar", API = "https://api-staging.elesfit.com.ar";
const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
const allow = { limit: async () => ({ success: true }) };
const notices = [], background = [];
const env = {
  TELEGRAM_BOT_TOKEN: "1:" + "x".repeat(30), TELEGRAM_CHAT_ID: "1",
  ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: PROJECT, FIREBASE_WEB_API_KEY: "synthetic-web-key",
  FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify({ project_id: PROJECT, client_email: "elesfit-worker-staging@elesfit-90-staging.iam.gserviceaccount.com", private_key: privateKey }),
  ADMIN_UID_ALLOWLIST: "admin-ficticio",
  WITHDRAWAL_FORM_ENABLED: "true", // in-memory QA only; staging build stays disabled
  REGISTER_LIMITER: allow, LOGIN_LIMITER: allow, RECOVERY_LIMITER: allow, EDITION_LIMITER: allow, ADMIN_LIMITER: allow,
};

// ---------- in-memory Google ----------
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const idTokenFor = (uid) => `${b64({ alg: "none", typ: "JWT" })}.${b64({ uid, pad: "x".repeat(80) })}.ficticio`;
const uidOf = (token) => { try { return JSON.parse(Buffer.from(String(token).split(".")[1], "base64url").toString()).uid; } catch { return null; } };
const users = new Map(), byEmail = new Map(); let userSeq = 0;
const docs = new Map(); let rev = 0;
const stamp = () => new Date(Date.UTC(2026, 11, 5) + ++rev).toISOString().replace("Z", "000Z");
const docName = (p) => `projects/${PROJECT}/databases/(default)/documents/${p}`;
function putDoc(p, fields) { docs.set(p, { name: docName(p), fields, updateTime: stamp() }); }
const fieldsOf = (values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v } : { integerValue: String(v) }]));
const counter = () => Object.fromEntries(Object.entries(docs.get(MANUAL_CAPACITY_PATH).fields).map(([k, v]) => [k, Number(v.integerValue)]));
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
let outsideCalls = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  const body = init.body ? (typeof init.body === "string" ? init.body : init.body.toString()) : "";
  if (url.host === "api.telegram.org") {
    notices.push(JSON.parse(body));
    if (notices.length === 1) throw new Error("Sin conexión");
    return json({ok:true});
  }
  if (url.host === "oauth2.googleapis.com") return json({ access_token: "fake-access-token", expires_in: 3600 });
  if (url.host === "identitytoolkit.googleapis.com") {
    const op = url.pathname.split("/").pop(), b = body ? JSON.parse(body) : {};
    if (op === "accounts:signUp") {
      if (byEmail.has(b.email)) return json({ error: { message: "EMAIL_EXISTS" } }, 400);
      const uid = `ficticio-${++userSeq}`; users.set(uid, { email: b.email, password: b.password, emailVerified: false }); byEmail.set(b.email, uid);
      return json({ localId: uid, idToken: idTokenFor(uid) });
    }
    if (op === "accounts:sendOobCode") return json({ email: b.email || "" });
    if (op === "accounts:delete") { const uid = uidOf(b.idToken); users.delete(uid); return json({}); }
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
    assert.ok(url.pathname.startsWith(prefix), "unexpected Firestore project");
    const rest = decodeURIComponent(url.pathname.slice(prefix.length));
    if (rest === ":commit") {
      const { writes } = JSON.parse(body);
      for (const w of writes) {
        const p = w.update.name.split("/documents/")[1], cur = docs.get(p), pre = w.currentDocument || {};
        if (pre.exists === false && cur) return json({ error: { status: "ALREADY_EXISTS" } }, 409);
        if (pre.updateTime && (!cur || cur.updateTime !== pre.updateTime)) return json({ error: { status: "FAILED_PRECONDITION" } }, 400);
      }
      for (const w of writes) {
        const p = w.update.name.split("/documents/")[1];
        const fields = w.updateMask ? { ...docs.get(p).fields } : w.update.fields;
        for (const key of w.updateMask?.fieldPaths ?? []) {
          if (Object.hasOwn(w.update.fields, key)) fields[key] = w.update.fields[key];
          else delete fields[key];
        }
        putDoc(p, fields);
      }
      return json({ commitTime: stamp(), writeResults: writes.map(() => ({})) });
    }
    if (rest === ":batchGet") {
      const { documents = [] } = JSON.parse(body);
      return json(documents.map((name) => {
        const p = name.split("/documents/")[1], d = docs.get(p);
        return d ? { found: d } : { missing: name };
      }));
    }
    const p = rest.replace(/^\//, ""), parts = p.split("/");
    if (parts.length % 2 === 0) { const d = docs.get(p); return d ? json(d) : json({ error: { status: "NOT_FOUND" } }, 404); }
    return json({ documents: [...docs.entries()].filter(([k]) => k.startsWith(p + "/") && k.split("/").length === parts.length + 1).map(([, d]) => d) });
  }
  outsideCalls++;
  throw new Error(`Blocked outbound request to ${url.host}`);
};

// ---------- synthetic data ----------
users.set("admin-ficticio", { email: "admin@example.invalid", password: "Admin-ficticio-123", emailVerified: true, customAttributes: JSON.stringify({ admin: true }) });
byEmail.set("admin@example.invalid", "admin-ficticio");
putDoc("usernames/admin.ficticio", fieldsOf({ uid: "admin-ficticio" }));
putDoc("privateAccounts/admin-ficticio", fieldsOf({ email: "admin@example.invalid", usernameLower: "admin.ficticio" }));
putDoc("participants/admin-ficticio", fieldsOf({ accountStatus: "active", usernameLower: "admin.ficticio" }));
putDoc("adminAccess/admin-ficticio", fieldsOf({ enabled: true }));
putDoc("editions/ELESFIT_90", fieldsOf({ status: "upcoming", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" }));

// Counter: initializer creates it once; a prior manual sales count (29) is then
// simulated and a second run must report it untouched.
const init1 = await ensureManualCapacityCounter(env);
assert.equal(init1.created, true);
putDoc(MANUAL_CAPACITY_PATH, fieldsOf({ founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 0 }));
const before = docs.get(MANUAL_CAPACITY_PATH).updateTime;
const init2 = await ensureManualCapacityCounter(env);
assert.equal(init2.created, false);
assert.deepEqual(init2.counts, { founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 0 });
assert.equal(docs.get(MANUAL_CAPACITY_PATH).updateTime, before);

// ---------- browser ----------
const mime = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".css": "text/css", ".svg": "image/svg+xml" };
const sdkAuth = `const KEY="ef-fake-session";const subs=new Set();const mk=t=>t?{uid:JSON.parse(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).uid,getIdToken:async()=>t}:null;
const auth={currentUser:mk(localStorage.getItem(KEY))};const emit=()=>subs.forEach(cb=>cb(auth.currentUser));
export const getAuth=()=>auth;export const browserLocalPersistence={};export const setPersistence=async()=>{};
export const onIdTokenChanged=(a,cb)=>{subs.add(cb);queueMicrotask(()=>cb(auth.currentUser));return()=>subs.delete(cb);};
export const signInWithCustomToken=async(a,token)=>{localStorage.setItem(KEY,token);auth.currentUser=mk(token);emit();return {user:auth.currentUser};};
export const signOut=async()=>{localStorage.removeItem(KEY);auth.currentUser=null;emit();};`;
const apiLog = [];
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
      const headers = await req.allHeaders();
      const body = ["GET", "HEAD", "OPTIONS"].includes(req.method()) ? undefined : req.postData();
      const res = await worker.fetch(new Request(req.url(), { method: req.method(), headers, body }), env, {waitUntil: task => background.push(task)});
      if (req.method() !== "OPTIONS") apiLog.push({ method: req.method(), path: url.pathname, status: res.status, body: body ? JSON.parse(body) : null });
      return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
    }
    return route.abort();
  });
}
const shot = async (page, name) => { if (shotsDir) await page.screenshot({ path: path.join(shotsDir, name), fullPage: true }); };
async function registerAndLogin(context, username, email) {
  const page = await context.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${SITE}/mapa/`);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await page.fill("#auth-username", username); await page.fill("#auth-email", email);
  await page.fill("#auth-password", "Clave-ficticia-123"); await page.fill("#auth-confirm", "Clave-ficticia-123");
  const legalBox = page.locator("#auth-legal-accept");
  assert.equal(await legalBox.isChecked(), false, "casilla legal debe iniciar sin marcar");
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await page.getByText(/Tenés que aceptar los Términos y condiciones/).waitFor();
  assert.equal(byEmail.has(email), false, "sin casilla marcada no debe crear cuenta");
  await legalBox.check();
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await page.getByText("Cuenta creada.").waitFor();
  const uid = byEmail.get(email);
  const privDoc = docs.get(`privateAccounts/${uid}`);
  assert.equal(privDoc?.fields?.legalVersion?.stringValue, "2026-12-e01-v1");
  assert.ok(privDoc?.fields?.legalAcceptedAt?.timestampValue);
  // Simulates the participant opening the verification link (no real email).
  users.get(uid).emailVerified = true;
  await page.fill("#auth-username", username); await page.fill("#auth-password", "Clave-ficticia-123");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.locator("#open-reto").waitFor();
  return { page, errors };
}
const retoCard = async (page) => ({ text: (await page.locator("#open-reto").innerText()).replace(/\s+/g, " "), enabled: await page.locator("#open-reto").isEnabled() });
async function refresh(page) { await page.click("#platform-refresh"); await page.waitForTimeout(400); return retoCard(page); }

let browser; const realNow = Date.now;
try {
  if (shotsDir) await mkdir(shotsDir, { recursive: true });
  browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ["--no-sandbox"] });
  const vp = { viewport: { width: 390, height: 844 }, serviceWorkers: "block" };
  const [ctxA, ctxB, ctxC, ctxAdmin] = await Promise.all([browser.newContext(vp), browser.newContext(vp), browser.newContext(vp), browser.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: "block" })]);
  await Promise.all([wire(ctxA), wire(ctxB), wire(ctxC), wire(ctxAdmin)]);

  // 1. Registration -> pending
  const A = await registerAndLogin(ctxA, "prueba.fundador", "fundador@example.invalid");
  const B = await registerAndLogin(ctxB, "prueba.sincupo", "sincupo@example.invalid");
  // A third person already started a sandbox checkout (seat held elsewhere).
  const C = await registerAndLogin(ctxC, "prueba.conorden", "conorden@example.invalid");
  putDoc(`sandboxPaymentAttempts/${byEmail.get("conorden@example.invalid")}`, fieldsOf({ reference: "00000000-0000-4000-8000-000000000001" }));
  for (const p of [A.page, B.page]) assert.deepEqual(await retoCard(p), { text: (await retoCard(p)).text, enabled: false });
  assert.match((await retoCard(A.page)).text, /Inscripción pendiente de aprobación/);
  await shot(A.page, "1-participante-pendiente.png");

  // 2. Admin panel
  const admin = await ctxAdmin.newPage();
  const adminErrors = []; admin.on("pageerror", (e) => adminErrors.push(e.message));
  admin.on("dialog", d => d.accept());
  admin.setDefaultTimeout(12000);
  const viewports = [360,390,1200];
  async function panelScreens(name) {
    for (const width of viewports) {
      await admin.setViewportSize({width,height:844});
      await admin.evaluate(() => window.scrollTo(0,0));
      assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " " + width);
      assert.equal(await admin.locator("#admin-tabs button:visible").count(), 5);
      if (shotsDir) await admin.screenshot({ path: path.join(shotsDir, name + "-" + width + ".png") });
    }
  }
  await admin.goto(`${SITE}/mapa/admin/`);
  await admin.fill("#username", "admin.ficticio"); await admin.fill("#password", "Admin-ficticio-123");
  await admin.click("#login-button");
  await admin.locator("#count-registros", {hasText:"3"}).waitFor();
  await admin.locator("#home-status",{hasText:"Consulta"}).waitFor();
  await panelScreens("inicio");
  await admin.click("#go-registros");
  await admin.locator("#items article.item").first().waitFor();
  await panelScreens("alumnos");
  assert.equal(await admin.locator("#items article.item").count(), 3);
  await admin.getByText("Fundador: 29 aprobados de 30 · quedan 1").waitFor();
  const card = name => admin.locator("#student", {hasText: "@" + name}).locator("#student-decision");
  async function openStudent(name) {
    if (await admin.locator("#back-list").isVisible()) await admin.click("#back-list");
    await admin.locator("#items button", {hasText:"@" + name}).click();
    await card(name).locator("select").first().waitFor();
  }
  const groupOf = name => card(name).locator("label", { hasText:"Asignar cohorte" }).locator("select");
  const tierOf = (name) => card(name).locator("label", { hasText: "Precio pagado" }).locator("select");
  await shot(admin, "2-panel-pendientes.png");

  // 2a. Approving without a price is impossible from the panel (no request sent)
  await openStudent("prueba.fundador");
  const approvesBefore = apiLog.filter((l) => l.path === "/admin/enrollments/approve").length;
  await card("prueba.fundador").getByRole("button", { name: "Aprobar solicitud" }).click();
  await admin.getByText("Elegí el precio pagado antes de aprobar.").waitFor();
  assert.equal(apiLog.filter((l) => l.path === "/admin/enrollments/approve").length, approvesBefore);
  // 2b. ...and the API refuses a tierless approval even with a valid admin session
  const direct = await admin.evaluate(async ([api, token]) => { const r = await fetch(api + "/admin/enrollments/approve", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ enrollmentId: "ELESFIT_90_ficticio-1", groupId: "ene27" }) }); return r.status; }, [API, idTokenFor("admin-ficticio")]);
  assert.equal(direct, 400);
  assert.deepEqual(counter(), { founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 0 });

  // 3. Sending the founder link reserves the last founder seat before payment
  await tierOf("prueba.fundador").selectOption("founder");
  await card("prueba.fundador").getByRole("button", { name: "Link enviado: reservar cupo" }).click();
  await admin.getByText("Cupo reservado por 48 h. Ya podés enviar el link.").waitFor();
  assert.deepEqual(counter(), { founderHeld: 1, founderSold: 29, normalHeld: 0, normalSold: 0 });
  await admin.getByText("Fundador: 29 aprobados, 1 reservados de 30 · quedan 0").waitFor();
  await card("prueba.fundador").getByText("Cupo Fundador reservado por link").waitFor();
  await shot(admin, "3a-panel-link-reservado.png");

  // 4. Founder tier full while a link is in flight: no new founder link and no
  // founder approval for anyone else; nothing written, still pending
  const revBefore = docs.get(MANUAL_CAPACITY_PATH).updateTime;
  await admin.click("[data-tab=cupos]");
  await admin.locator("#holds", {hasText:"prueba.fundador"}).waitFor();
  await panelScreens("cupos");
  await admin.locator("#holds button").first().click();
  await admin.locator("#student-name", {hasText:"@prueba.fundador"}).waitFor();
  await admin.getByRole("button", {name:"Volver a Cupos"}).click();
  await admin.locator("#seat-grid").waitFor();
  await admin.click("[data-tab=participantes]");
  await openStudent("prueba.sincupo");
  await tierOf("prueba.sincupo").selectOption("founder");
  await groupOf("prueba.sincupo").selectOption("ene27");
  await card("prueba.sincupo").getByRole("button", { name: "Link enviado: reservar cupo" }).click();
  await admin.getByText("No quedan cupos en ese precio. No se guardó el cambio.").waitFor();
  await card("prueba.sincupo").getByRole("button", { name: "Aprobar solicitud" }).click();
  await admin.getByText("No quedan cupos en ese precio. No se guardó el cambio.").waitFor();
  assert.equal(docs.get(MANUAL_CAPACITY_PATH).updateTime, revBefore);
  assert.equal(docs.get("enrollments/ELESFIT_90_ficticio-2").fields.status.stringValue, "pending");
  await shot(admin, "3-panel-cupo-agotado.png");
  assert.match((await refresh(B.page)).text, /pendiente de aprobación/);

  // 4a. The holder pays: approval converts the held seat (29+1 -> 30), no double count
  await openStudent("prueba.fundador");
  assert.equal(await tierOf("prueba.fundador").inputValue(), "founder");
  await groupOf("prueba.fundador").selectOption("ene27");
  await card("prueba.fundador").getByRole("button", { name: "Aprobar solicitud" }).click();
  await admin.getByText("Inscripción aprobada, cupo descontado").waitFor();
  assert.deepEqual(counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 0 });
  await admin.getByText("Fundador: 30 aprobados de 30 · quedan 0").waitFor();

  // 4b. Duplicate guard: the person with a sandbox checkout attempt is refused
  await openStudent("prueba.conorden");
  await groupOf("prueba.conorden").selectOption("ene27");
  await tierOf("prueba.conorden").selectOption("normal");
  await card("prueba.conorden").getByRole("button", { name: "Aprobar solicitud" }).click();
  await admin.getByText("Esta persona tiene una orden de pago de prueba con cupo reservado").waitFor();
  assert.equal(docs.get(`enrollments/ELESFIT_90_${byEmail.get("conorden@example.invalid")}`).fields.status.stringValue, "pending");
  assert.deepEqual(counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 0 });

  // 4c. A general link that is never paid is released by the operator
  await openStudent("prueba.sincupo");
  await tierOf("prueba.sincupo").selectOption("normal");
  await card("prueba.sincupo").getByRole("button", { name: "Link enviado: reservar cupo" }).click();
  await card("prueba.sincupo").getByText("Cupo General reservado por link").waitFor();
  assert.deepEqual(counter(), { founderHeld: 0, founderSold: 30, normalHeld: 1, normalSold: 0 });
  await card("prueba.sincupo").getByRole("button", { name: "Liberar cupo (link vencido o sin pago)" }).click();
  await admin.getByText("Cupo liberado. Auditoría registrada.").waitFor();
  assert.deepEqual(counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 0 });

  // 5. Same person admitted at the general price
  await groupOf("prueba.sincupo").selectOption("ene27");
  await tierOf("prueba.sincupo").selectOption("normal");
  await card("prueba.sincupo").getByRole("button", { name: "Aprobar solicitud" }).click();
  await admin.waitForFunction(() => document.querySelectorAll("#items article.item").length === 1);
  await admin.getByText("General: 1 aprobados de 70 · quedan 69").waitFor();
  assert.deepEqual(counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 1 });
  const audits = [...docs.entries()].filter(([k]) => k.startsWith("adminAudit/")).map(([, d]) => `${d.fields.action.stringValue}:${d.fields.capacityTier?.stringValue}`).sort();
  assert.deepEqual(audits, ["enrollment.approved:founder", "enrollment.approved:normal", "enrollment.link-hold.created:founder", "enrollment.link-hold.created:normal", "enrollment.link-hold.released:normal"]);

  // 6. Correct access after approval: prelaunch before 1/2, active from 1/2
  const a1 = await refresh(A.page), b1 = await refresh(B.page);
  assert.match(a1.text, /Prepará tu inicio/); assert.equal(a1.enabled, true);
  assert.match(b1.text, /Prepará tu inicio/); assert.equal(b1.enabled, true);
  await shot(A.page, "4-participante-aprobado.png");
  Date.now = () => Date.parse("2027-02-01T04:00:00Z");
  const a2 = await refresh(A.page);
  assert.match(a2.text, /Reto activo/); assert.equal(a2.enabled, true);
  await shot(A.page, "5-participante-reto-activo.png");

  // 7. Refund approved: withdraw prueba.fundador from E01 only (account stays
  // active, history and seat untouched, no read-only mode)
  const uidA = byEmail.get("fundador@example.invalid");
  putDoc(`editions/ELESFIT_90/rankingProgress/${uidA}`, fieldsOf({ uid: uidA, groupId: "ene27", total: 12 }));
  const keep = [`participants/${uidA}`, `editions/ELESFIT_90/rankingProgress/${uidA}`, MANUAL_CAPACITY_PATH, "usernames/prueba.fundador"].map((k) => [k, docs.get(k).updateTime]);
  const withdrawCalls = () => apiLog.filter((l) => l.path === "/admin/enrollments/withdraw").length;
  await admin.locator('[data-tab="participantes"]').click();
  await admin.locator("#student-filters [data-filter='all']").click();
  await admin.fill("#student-search", "nadie.aqui"); await admin.click("#student-search-submit");
  await admin.locator("#items .empty", { hasText: "No hay alumnos con ese filtro." }).waitFor();
  assert.equal(await admin.locator("#withdraw-form").isHidden(), true);
  await admin.fill("#student-search", "prueba.fundador"); await admin.click("#student-search-submit");
  await admin.locator("#items button", { hasText: "@prueba.fundador" }).click();
  await admin.locator("#student-data",{hasText:"Aprobada"}).waitFor();
  for (const value of ["Febrero 2027", "Fundador", "Activa"]) assert.ok((await admin.locator("#student-data").innerText()).includes(value));
  await admin.locator("#student-history",{hasText:"Inscripción aprobada"}).waitFor();
  await panelScreens("ficha");
  await admin.click("#sensitive summary");
  const reinstate = admin.getByRole("button", { name: "Reincorporar a E01" });
  assert.equal(await reinstate.isVisible(), false, "approved");
  // Reason and confirmation are both mandatory: nothing is sent without them.
  await admin.getByRole("button", { name: "Retirar de E01" }).click();
  await admin.fill("#withdraw-reason", "Devolución por arrepentimiento, reintegro por el mismo medio");
  await admin.getByRole("button", { name: "Retirar de E01" }).click();
  assert.equal(withdrawCalls(), 0);
  await shot(admin, "6-panel-retiro-confirmacion.png");
  await admin.check("#withdraw-confirm");
  await admin.getByRole("button", { name: "Retirar de E01" }).click();
  await admin.getByText("@prueba.fundador quedó retirada de E01. La cuenta sigue activa y el cupo sigue ocupado.").waitFor();
  await admin.locator("#student-data", { hasText: "Retirada de E01" }).waitFor();
  assert.match(await admin.locator("#student-data").innerText(), /Activa/);
  assert.equal(await admin.locator("#withdraw-form").isHidden(), true, "no second withdrawal from the panel");
  await admin.locator('[data-tab="registro"]').click();
  await admin.locator("#audit-items", { hasText: "enrollment.withdrawn" }).waitFor();
  await shot(admin, "7-panel-retirado.png");
  assert.equal(withdrawCalls(), 1);
  assert.equal(docs.get(`enrollments/ELESFIT_90_${uidA}`).fields.status.stringValue, "withdrawn");
  for (const [k, updateTime] of keep) assert.equal(docs.get(k).updateTime, updateTime, `${k} untouched`);
  assert.deepEqual(counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 1 }, "the refunded seat is not returned to sale");
  // A second withdrawal through the API is refused without writing.
  const again = await admin.evaluate(async ([api, token, id]) => { const r = await fetch(api + "/admin/enrollments/withdraw", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ enrollmentId: id, reason: "Otra vez" }) }); return [r.status, await r.json()]; }, [API, idTokenFor("admin-ficticio"), `ELESFIT_90_${uidA}`]);
  assert.deepEqual(again, [409, { ok: false, reason: "not-approved" }]);
  // The participant keeps the session and the account, but E01 is closed.
  const a3 = await refresh(A.page);
  assert.equal(a3.enabled, false, "E01 closed for the withdrawn person");
  assert.doesNotMatch(a3.text, /Reto activo|Prepará tu inicio/);
  assert.equal(await A.page.locator("#open-reto").isVisible(), true, "still signed in to the platform");
  await shot(A.page, "8-participante-retirado.png");
  const b3 = await refresh(B.page);
  assert.match(b3.text, /Reto activo/, "others are unaffected"); assert.equal(b3.enabled, true);
  console.log("E01 withdrawal card text:", a3.text);

  // Staging only: return to the pending queue, with a separate capacity decision.
  await admin.bringToFront();
  await admin.locator('[data-tab="participantes"]').click();
  await admin.locator("#student-filters [data-filter='all']").click();
  await admin.fill("#student-search", "@prueba.fundador");
  await admin.click("#student-search-submit");
  await admin.locator("#items button", { hasText: "@prueba.fundador" }).click();
  await admin.click("#sensitive summary");
  await reinstate.waitFor();
  await admin.click("#back-list");
  assert.equal(await reinstate.isVisible(), false, "volver a la lista limpia la ficha anterior");
  await admin.fill("#student-search", "prueba.conorden");
  await admin.click("#student-search-submit");
  await admin.locator("#items button", { hasText: "@prueba.conorden" }).click();
  await admin.locator("#student-data", { hasText: "Pendiente" }).waitFor();
  assert.equal(await reinstate.isVisible(), false, "pending");
  await admin.click("#back-list");
  await admin.fill("#student-search", "prueba.fundador");
  await admin.click("#student-search-submit");
  await admin.locator("#items button", { hasText: "@prueba.fundador" }).click();
  await admin.click("#sensitive summary");
  await reinstate.waitFor();
  const reinstatePath = "/admin/enrollments/reinstate";
  const callReinstate = (uid, reason) => admin.evaluate(async ([url, token, enrollmentId, reason]) => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ enrollmentId, reason }) });
    return [r.status, (await r.json()).error];
  }, [API + reinstatePath, idTokenFor(uid), `ELESFIT_90_${uidA}`, reason]);
  await reinstate.click();
  await admin.getByText("Falta el motivo", { exact: true }).waitFor();
  assert.equal(apiLog.some(l => l.path === reinstatePath), false);
  assert.equal((await callReinstate(uidA, "Prueba sin permisos"))[0], 403);
  assert.deepEqual(await callReinstate("admin-ficticio", "   "), [400, "Falta el motivo"]);
  const profilePath = `participants/${uidA}`;
  const active = docs.get(profilePath).fields;
  putDoc(profilePath, { ...active, ...fieldsOf({ accountStatus: "suspended" }) });
  assert.deepEqual(await callReinstate("admin-ficticio", "Prueba de bloqueo"), [409, "La cuenta está suspendida"]);
  putDoc(profilePath, active);
  const enrollmentPath = `enrollments/ELESFIT_90_${uidA}`;
  const withdrawn = docs.get(enrollmentPath).fields;
  assert.equal(withdrawn.status.stringValue, "withdrawn");
  await admin.fill("#reinstate-reason", "Revisión de prueba en staging");
  assert.equal(await admin.locator("#withdraw-status").innerText(), "");
  await shot(admin, "9-panel-reincorporar.png");
  for (const width of [360, 390]) {
    await admin.setViewportSize({ width, height: 844 });
    await admin.emulateMedia({ reducedMotion: "reduce" });
    const box = await reinstate.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= width);
    if (shotsDir) await admin.locator("#withdraw-panel").screenshot({ path: path.join(shotsDir, `reincorporar-${width}.png`) });
  }
  await reinstate.click();
  await admin.locator("#withdraw-status", { hasText: "@prueba.fundador volvió a E01. La inscripción quedó pendiente de aprobación." }).waitFor();
  assert.equal(await reinstate.isVisible(), false);
  if (shotsDir) await admin.locator("#withdraw-panel").screenshot({ path: path.join(shotsDir, "pendiente-390.png") });
  await admin.setViewportSize({ width: 1100, height: 900 });
  await admin.emulateMedia({ reducedMotion: "no-preference" });
  await shot(admin, "10-panel-pendiente.png");
  const pending = docs.get(enrollmentPath).fields;
  assert.equal(pending.status.stringValue, "pending");
  assert.deepEqual(pending.previousWithdrawnAt, withdrawn.withdrawnAt);
  assert.deepEqual(pending.previousWithdrawalReason, withdrawn.withdrawalReason);
  for (const key of ["withdrawnAt", "withdrawnBy", "withdrawalReason", "groupId", "capacityTier"]) assert.ok(!Object.hasOwn(pending, key));
  assert.deepEqual(counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 1 });
  assert.deepEqual(await callReinstate("admin-ficticio", "Repetición"), [409, "La inscripción no está retirada"]);
  await admin.locator('[data-tab="registro"]').click();
  await admin.locator("#audit-items", { hasText: "enrollment.reinstated" }).waitFor();
  await admin.locator('[data-tab="participantes"]').click();
  await admin.click("#student-search-clear");
  await admin.locator("#student-filters [data-filter='pending']").click();
  await openStudent("prueba.fundador");
  assert.equal(await tierOf("prueba.fundador").inputValue(), "");
  const pendingCard = await refresh(A.page);
  assert.equal(pendingCard.enabled, false);
  assert.match(pendingCard.text, /pendiente de aprobación/);

  // 8. Public withdrawal request is distinct from the operator's refund withdrawal.
  const ctxForm = await browser.newContext(vp);
  await wire(ctxForm);
  const form = await ctxForm.newPage(), formErrors = [];
  form.on("pageerror", e => formErrors.push(e.message));
  await form.goto(`${SITE}/mapa/arrepentimiento.html`);
  await form.fill("#name", "Persona Ficticia QA");
  await form.fill("#contact", "arrepentimiento@example.invalid");
  await form.fill("#paymentDate", "2026-12-01");
  await form.fill("#reason", "Solicitud sintética");
  const capacityBeforeForm = docs.get(MANUAL_CAPACITY_PATH).updateTime;
  await form.click("#submit");
  await form.getByText(/Solicitud de prueba recibida. Número de trámite: EF-/).waitFor();
  const requests = [...docs.entries()].filter(([k]) => k.startsWith("withdrawalRequests/"));
  assert.equal(requests.length, 1);
  const receiptNumber = requests[0][1].fields.number.stringValue;
  assert.ok((await form.locator("#result").innerText()).includes(receiptNumber));
  assert.equal(docs.get(MANUAL_CAPACITY_PATH).updateTime, capacityBeforeForm);
  await ctxForm.close();
  assert.deepEqual(formErrors, []);
  await admin.bringToFront();
  await admin.locator('[data-tab="inicio"]').click();
  await admin.click("#go-retiros");
  await admin.click("#withdrawal-refresh");
  await admin.locator("#withdrawal-items", {hasText: receiptNumber}).waitFor();
  assert.match(await admin.locator("#withdrawal-items").innerText(), /Persona Ficticia QA/);
  // An ordinary participant cannot read the private inbox.
  const denied = await B.page.evaluate(async ([api, token]) => (await fetch(api + "/admin/withdrawals", {headers:{Authorization:"Bearer "+token}})).status, [API, idTokenFor(byEmail.get("sincupo@example.invalid"))]);
  assert.equal(denied, 403);
  await admin.click("#logout");
  assert.equal(await admin.locator("#withdrawal-items").innerText(), "");

  await Promise.all(background);
  assert.deepEqual(notices, Array(3).fill({
    chat_id: "1", text: "ELESFIT · PRUEBA · Hay un registro nuevo.", protect_content: true
  }), "solo las tres altas, sin datos personales ni aviso al reincorporar");
  assert.equal(outsideCalls, 0);
  assert.deepEqual([...A.errors, ...B.errors, ...C.errors, ...adminErrors], []);
  assert.match((await refresh(C.page)).text, /pendiente de aprobación/);
  console.log("E01 manual browser walkthrough passed: register -> pending -> panel link hold -> approval (capacity view, founder link reserved, full with link in flight, converted without double count, general link released, duplicate guard, general) -> prelaunch -> active; counter init idempotent; tierless approval refused; refund withdrawal closes E01 only (account active, history and seat kept) -> reinstated pending with audit and no access.");
} finally {
  Date.now = realNow; globalThis.fetch = realFetch;
  await browser?.close();
}

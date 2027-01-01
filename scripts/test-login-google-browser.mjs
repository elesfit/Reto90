// Prueba de navegador para Tarea 5 · Login con Google (solo staging, proveedor simulado).
// Verifica:
// 1. Bienvenida, Ingresar y Crear cuenta en una pantalla (390x844, 360x800 y 360x640), con Google y Rafi.
// 2. Correo existente con contraseña:
//    - Caso A: Firebase devuelve auth/account-exists-with-different-credential -> pide usuario + contraseña actual -> linkWithCredential al mismo UID (conserva avance e inscripción).
//    - Caso B: Google devuelve correo verificado directo -> Worker exige contraseña actual antes de vincular -> vincula al mismo UID.
// 3. Cuenta nueva con Google -> registro normal con nombre y correo de Google + usuario + casilla legal -> inscripción pending + aviso Telegram.
// 4. Producción y app de Android sin la pieza nativa -> Google oculto. Con la pieza nativa -> entra con la cuenta del celular.
// 5. «Olvidé mi contraseña» sigue funcionando igual.
import http from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { generateKeyPairSync } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import worker from "../backend/cloudflare-worker.js";
import { CURRENT_LEGAL_VERSION } from "../backend/lib/account-policy.js";

let chromium;
try { ({ chromium } = await import("playwright")); }
catch { ({ chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright")); }

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const file = path.resolve(root, "." + decodeURIComponent(url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname));
  try {
    if (!file.startsWith(root + path.sep)) throw Error();
    const body = await readFile(file);
    res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream");
    res.end(body);
  } catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const base = `http://127.0.0.1:${server.address().port}`;
const PROJECT = "elesfit-90-staging";
const API = "https://api-staging.elesfit.com.ar";
const SHOT_DIR = process.env.SHOT_DIR || "";
if (SHOT_DIR) await mkdir(SHOT_DIR, { recursive: true });

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const allow = { limit: async () => ({ success: true }) };
const telegramNotices = [], bgTasks = [];
const env = {
  TELEGRAM_BOT_TOKEN: "1:" + "x".repeat(30),
  TELEGRAM_CHAT_ID: "1",
  ELESFIT_ENVIRONMENT: "staging",
  FIREBASE_PROJECT_ID: PROJECT,
  FIREBASE_WEB_API_KEY: "synthetic-staging-web-key",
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

// ---------- Google / Firestore en memoria ----------
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const idTokenFor = (uid) => `${b64({ alg: "none", typ: "JWT" })}.${b64({ uid, pad: "x".repeat(90) })}.ficticio`;
const uidOf = (token) => { try { return JSON.parse(Buffer.from(String(token).split(".")[1], "base64url").toString()).uid; } catch { return null; } };
const authUsers = new Map(), byEmail = new Map(), docs = new Map();
let rev = 0;
const stamp = () => new Date(Date.UTC(2027, 0, 12) + ++rev).toISOString().replace("Z", "000Z");
const docName = (p) => `projects/${PROJECT}/databases/(default)/documents/${p}`;
const fieldsOf = (values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [
  k,
  v instanceof Date ? { timestampValue: v.toISOString() }
    : typeof v === "string" ? { stringValue: v }
      : typeof v === "boolean" ? { booleanValue: v }
        : { integerValue: String(v) },
]));
function putDoc(p, values) { docs.set(p, { name: docName(p), fields: fieldsOf(values), updateTime: stamp() }); }
const jsonRes = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
const recoveryEmails = [], verificaciones = [];

globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  const body = init.body ? (typeof init.body === "string" ? init.body : init.body.toString()) : "";
  if (url.host === "api.telegram.org") { telegramNotices.push(JSON.parse(body)); return jsonRes({ ok: true }); }
  if (url.host === "oauth2.googleapis.com") return jsonRes({ access_token: "fake-access-token", expires_in: 3600 });
  if (url.host === "identitytoolkit.googleapis.com") {
    const op = url.pathname.split("/").pop(), b = body ? JSON.parse(body) : {};
    if (op === "accounts:signInWithPassword") {
      const uid = byEmail.get(b.email), u = authUsers.get(uid);
      return u && u.password === b.password
        ? jsonRes({ localId: uid, idToken: idTokenFor(uid) })
        : jsonRes({ error: { message: "INVALID_LOGIN_CREDENTIALS" } }, 400);
    }
    if (op === "accounts:sendOobCode") {
      if (b.requestType === "PASSWORD_RESET") recoveryEmails.push(b.email);
      if (b.requestType === "VERIFY_EMAIL") verificaciones.push(uidOf(b.idToken));
      return jsonRes({ email: b.email || "" });
    }
    if (op === "accounts:lookup") {
      const uid = b.idToken ? uidOf(b.idToken) : b.localId?.[0];
      const u = authUsers.get(uid);
      return u
        ? jsonRes({
            users: [{
              localId: uid,
              email: u.email,
              displayName: u.displayName || "",
              emailVerified: u.emailVerified === true,
              providerUserInfo: (u.providers || []).map((providerId) => ({ providerId })),
            }],
          })
        : jsonRes({ error: { message: "USER_NOT_FOUND" } }, 400);
    }
  }
  if (url.host === "firestore.googleapis.com") {
    const prefix = `/v1/projects/${PROJECT}/databases/(default)/documents`;
    const rest = decodeURIComponent(url.pathname.slice(prefix.length));
    if (rest === ":commit") {
      const { writes } = JSON.parse(body);
      for (const w of writes) {
        const p = w.update.name.split("/documents/")[1], cur = docs.get(p), pre = w.currentDocument || {};
        if (pre.exists === false && cur) return jsonRes({ error: { status: "ALREADY_EXISTS" } }, 409);
        if (pre.updateTime && (!cur || cur.updateTime !== pre.updateTime)) return jsonRes({ error: { status: "FAILED_PRECONDITION" } }, 400);
      }
      for (const w of writes) {
        const p = w.update.name.split("/documents/")[1];
        const fields = w.updateMask ? { ...docs.get(p).fields } : w.update.fields;
        for (const key of w.updateMask?.fieldPaths ?? []) {
          if (Object.hasOwn(w.update.fields, key)) fields[key] = w.update.fields[key];
          else delete fields[key];
        }
        docs.set(p, { name: docName(p), fields, updateTime: stamp() });
      }
      return jsonRes({ commitTime: stamp(), writeResults: writes.map(() => ({})) });
    }
    const p = rest.replace(/^\//, "");
    const d = docs.get(p);
    return d ? jsonRes(d) : jsonRes({ error: { status: "NOT_FOUND" } }, 404);
  }
  throw new Error(`Blocked outbound request: ${url.host}`);
};

// ---------- Cuentas ficticias ----------
putDoc("editions/ELESFIT_90", { status: "active", startAt: "2027-01-11T03:00:00Z", endAt: "2027-04-12T03:00:00Z" });

// Cuenta A: existente con contraseña (simulará auth/account-exists-with-different-credential -> linkWithCredential)
authUsers.set("uid-ana-existente", {
  email: "ana.clave@example.invalid",
  displayName: "Ana Clave",
  password: "Clave-segura-2027",
  emailVerified: true,
  providers: ["password"],
});
byEmail.set("ana.clave@example.invalid", "uid-ana-existente");
putDoc("usernames/ana.clave", { uid: "uid-ana-existente", createdAt: new Date("2027-01-10T10:00:00Z") });
putDoc("privateAccounts/uid-ana-existente", {
  email: "ana.clave@example.invalid",
  usernameLower: "ana.clave",
  createdAt: new Date("2027-01-10T10:00:00Z"),
  legalAcceptedAt: new Date("2027-01-10T10:00:00Z"),
  legalVersion: CURRENT_LEGAL_VERSION,
});
putDoc("participants/uid-ana-existente", { usernameLower: "ana.clave", accountStatus: "active" });
putDoc("enrollments/ELESFIT_90_uid-ana-existente", { uid: "uid-ana-existente", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });

// Cuenta B: existente con contraseña donde Google devuelve correo verificado directo -> Worker exige contraseña igual
authUsers.set("uid-beto-existente", {
  email: "beto.clave@example.invalid",
  displayName: "Beto Clave",
  password: "Clave-beto-2027",
  emailVerified: true,
  providers: ["password", "google.com"],
});
byEmail.set("beto.clave@example.invalid", "uid-beto-existente");
putDoc("usernames/beto.clave", { uid: "uid-beto-existente", createdAt: new Date("2027-01-10T10:00:00Z") });
putDoc("privateAccounts/uid-beto-existente", {
  email: "beto.clave@example.invalid",
  usernameLower: "beto.clave",
  createdAt: new Date("2027-01-10T10:00:00Z"),
  legalAcceptedAt: new Date("2027-01-10T10:00:00Z"),
  legalVersion: CURRENT_LEGAL_VERSION,
});
putDoc("participants/uid-beto-existente", { usernameLower: "beto.clave", accountStatus: "active" });
putDoc("enrollments/ELESFIT_90_uid-beto-existente", { uid: "uid-beto-existente", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });

// Cuenta C: nueva con Google (no existe en Firestore aún)
authUsers.set("uid-sofi-google", {
  email: "sofi.nueva@example.invalid",
  displayName: "Sofía Nueva",
  emailVerified: true,
  providers: ["google.com"],
});
byEmail.set("sofi.nueva@example.invalid", "uid-sofi-google");

// Cuenta D: creada con contraseña, con el correo todavía sin confirmar
authUsers.set("uid-dani-pendiente", { email: "dani.nueva@example.invalid", displayName: "Dani", password: "Clave-dani-2027", emailVerified: false, providers: ["password"] });
byEmail.set("dani.nueva@example.invalid", "uid-dani-pendiente");
putDoc("usernames/dani.nueva", { uid: "uid-dani-pendiente", createdAt: new Date("2027-01-10T10:00:00Z") });
putDoc("privateAccounts/uid-dani-pendiente", { email: "dani.nueva@example.invalid", usernameLower: "dani.nueva", createdAt: new Date("2027-01-10T10:00:00Z") });
putDoc("participants/uid-dani-pendiente", { usernameLower: "dani.nueva", accountStatus: "active" });

let browser;
try {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: ["--no-sandbox"],
  });
  const pageErrors = [];

  async function openAuthPage({
    width = 390,
    height = 844,
    googleScenario = "none",
    projectId = PROJECT,
    apiBaseUrl = API,
    androidWebView = false,
    googleNativo = false,
    seedLocal = null,
  } = {}) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      serviceWorkers: "block",
      ...(androidWebView ? { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36" } : {}),
    });
    ctx.setDefaultTimeout(10000);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await page.addInitScript(({ androidWebView: isWv, seed, googleNativo: nativo }) => {
      const n = new Date();
      const k = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
      localStorage.setItem("elesfit-boot-day", k);
      if (isWv) {
        window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android", isPluginAvailable: (n) => nativo && n === "GoogleAcceso", Plugins: { GoogleAcceso: { entrar: async (o) => { (window.__pedidos ||= []).push(o); if (window.__nativo) throw Object.assign(new Error("x"), { code: window.__nativo }); return { idToken: "comprobante-ficticio" }; } } } };
      }
      if (seed) {
        for (const [sk, sv] of Object.entries(seed)) localStorage.setItem(sk, JSON.stringify(sv));
      }
      window.__linkedCalls = [];
    }, { androidWebView, seed: seedLocal, googleNativo });

    const firebaseStub = `
      const listeners = [];
      let currentUser = null;
      const auth = { get currentUser() { return currentUser; } };
      function notify() { for (const fn of listeners) queueMicrotask(() => fn(currentUser)); }
      export const getAuth = () => auth;
      export const setPersistence = async (_a, donde) => { (window.__sesion ||= []).push(donde.type); };
      export const browserLocalPersistence = { type: 'LOCAL' };
      export const browserSessionPersistence = { type: 'SESSION' };
      export const onIdTokenChanged = (_a, cb) => { listeners.push(cb); queueMicrotask(() => cb(currentUser)); return () => {}; };
      export const signOut = async () => { currentUser = null; notify(); };
      export const signInWithCustomToken = async (_a, customToken) => {
        const payload = JSON.parse(atob(customToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        const uid = payload.uid;
        currentUser = {
          uid,
          email: uid === "uid-ana-existente" ? "ana.clave@example.invalid" : "beto.clave@example.invalid",
          providerData: [{ providerId: "password" }],
          getIdToken: async () => window.__tokens[uid],
        };
        notify();
        return { user: currentUser };
      };
      export class GoogleAuthProvider {
        setCustomParameters(p) { this.params = p; }
        static credentialFromError(err) { return err?.__credential || null; }
        static credential(idToken) { return { providerId: "google.com", idToken }; }
      }
      export const signInWithCredential = async (_a, credencial) => {
        window.__credencial = credencial.idToken;
        currentUser = { uid: "uid-sofi-google", email: "sofi.nueva@example.invalid", displayName: "Sofía Nueva", providerData: [{ providerId: "google.com" }], getIdToken: async () => window.__tokens["uid-sofi-google"] };
        notify();
        return { user: currentUser };
      };
      export const signInWithPopup = async () => {
        const sc = ${JSON.stringify(googleScenario)};
        if (sc === "conflict-ana") {
          const err = new Error("Account exists with different credential");
          err.code = "auth/account-exists-with-different-credential";
          err.customData = { email: "ana.clave@example.invalid" };
          err.__credential = { providerId: "google.com", idToken: "sim-google-cred-ana" };
          throw err;
        }
        if (sc === "direct-beto") {
          currentUser = {
            uid: "uid-beto-existente",
            email: "beto.clave@example.invalid",
            displayName: "Beto Clave",
            providerData: [{ providerId: "google.com" }, { providerId: "password" }],
            getIdToken: async () => window.__tokens["uid-beto-existente"],
          };
          notify();
          return { user: currentUser };
        }
        if (sc === "new-sofi") {
          currentUser = {
            uid: "uid-sofi-google",
            email: "sofi.nueva@example.invalid",
            displayName: "Sofía Nueva",
            providerData: [{ providerId: "google.com" }],
            getIdToken: async () => window.__tokens["uid-sofi-google"],
          };
          notify();
          return { user: currentUser };
        }
        throw Object.assign(new Error("closed"), { code: "auth/popup-closed-by-user" });
      };
      export const linkWithCredential = async (user, credential) => {
        window.__linkedCalls.push({ uid: user.uid, providerId: credential.providerId });
        user.providerData = [...(user.providerData || []), { providerId: "google.com" }];
        return { user };
      };
    `;

    await page.addInitScript((tokens) => { window.__tokens = tokens; }, {
      "uid-ana-existente": idTokenFor("uid-ana-existente"),
      "uid-beto-existente": idTokenFor("uid-beto-existente"),
      "uid-sofi-google": idTokenFor("uid-sofi-google"),
    });

    await page.route("**/*", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.href === `${base}/mapa/firebase-config.js`) {
        return route.fulfill({ contentType: "text/javascript", body: `export const firebaseConfig={projectId:${JSON.stringify(projectId)}};export const apiBase=${JSON.stringify(apiBaseUrl)};` });
      }
      if (url.origin === base) return route.continue();
      const cors = {
        "access-control-allow-origin": base,
        "access-control-allow-headers": "authorization, content-type",
        "access-control-allow-methods": "GET, POST, OPTIONS",
      };
      if (url.pathname.endsWith("firebase-app.js")) {
        return route.fulfill({ headers: cors, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
      }
      if (url.pathname.endsWith("firebase-auth.js")) {
        return route.fulfill({ headers: cors, contentType: "text/javascript", body: firebaseStub });
      }
      if (url.pathname.endsWith("accounts:createAuthUri")) return route.fulfill({ headers: cors, status: req.method() === "OPTIONS" ? 204 : 200, contentType: "application/json", body: JSON.stringify({ authUri: "https://accounts.google.com/o/oauth2/auth?client_id=123-prueba.apps.googleusercontent.com" }) });
      if (url.origin === API) {
        if (req.method() === "OPTIONS") return route.fulfill({ headers: cors, status: 204 });
        const workerHeaders = new Headers(req.headers());
        workerHeaders.set("Origin", "https://elesfit.com.ar");
        const wReq = new Request(url.href, {
          method: req.method(),
          headers: workerHeaders,
          body: req.method() === "POST" ? req.postData() : undefined,
        });
        const wRes = await worker.fetch(wReq, env, { waitUntil: (p) => bgTasks.push(p) });
        const txt = await wRes.text();
        return route.fulfill({
          status: wRes.status,
          headers: { ...cors, "content-type": wRes.headers.get("content-type") || "application/json" },
          body: txt,
        });
      }
      return route.abort();
    });

    await page.goto(`${base}/mapa/`);
    return { ctx, page };
  }

  // ---------- 1. UI Ingresar y Crear cuenta en 390x844 y 360x640 ----------
  // Una pantalla sin desplazamiento, sin franjas a los costados, con texto legible y botones cómodos.
  const entera = async (page, nombre) => {
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
    await page.waitForTimeout(750);
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `acceso_${nombre}_${page.viewportSize().width}x${page.viewportSize().height}.png`) });
    assert.deepEqual(await page.evaluate(() => {
      const raiz = document.getElementById("access-root"), caja = raiz.querySelector(".auth-hero,.auth-limpia").getBoundingClientRect();
      const visibles = [...raiz.querySelectorAll("*")].filter((e) => e.getClientRects().length && !e.closest(".sr-only"));
      return {
        alto: raiz.scrollHeight - raiz.clientHeight, ancho: raiz.scrollWidth - raiz.clientWidth, franjas: [Math.round(caja.left), Math.round(innerWidth - caja.right)],
        chicos: visibles.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.textContent.trim()),
        toques: visibles.filter((e) => e.matches("button,.auth-field input,.auth-admin")).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.trim() || e.id),
        fondo: getComputedStyle(document.body).backgroundColor,
      };
    }), { alto: 0, ancho: 0, franjas: [0, 0], chicos: [], toques: [], fondo: "rgb(10, 10, 10)" }, nombre);
  };
  for (const [w, h, suffix] of [[390, 844, "390"], [360, 800, "800"], [360, 640, "360"]]) {
    const p = await openAuthPage({ width: w, height: h });
    await p.page.locator(".auth-hero").waitFor();
    assert.deepEqual(await p.page.locator(".auth-hero-actions button").allInnerTexts(), ["Continuar con Google", "Ingresar con usuario", "Crear cuenta"]);
    assert.equal(await p.page.locator("#qa-admin-portal").getAttribute("aria-label"), "Panel de administración");
    await entera(p.page, "bienvenida");
    await p.page.locator('[data-open-form="login"]').click();
    await p.page.locator("#auth-google").waitFor();
    assert.equal(await p.page.locator("#auth-google").innerText(), "Google");
    assert.equal(await p.page.locator(".auth-divider").innerText(), "o continuá con");
    assert.equal(await p.page.locator("#qa-admin-portal").count(), 0);
    await entera(p.page, "ingreso");
    // Rafi: reposo, mira el renglón, cierra los ojos con la contraseña tapada y da vuelta la cara si se muestra.
    const cara = (esperada) => p.page.waitForFunction((c) => document.querySelector(".auth-asoma .rafi-vivo").dataset.cara === c, esperada, { timeout: 5000 });
    const mira = () => p.page.locator(".rafi-vivo").evaluate((e) => Number(e.style.getPropertyValue("--mira")));
    await cara("calma");
    await p.page.locator("#auth-username").focus(); await cara("mirando"); assert.equal(await mira(), -1);
    await p.page.locator("#auth-username").fill("sofia.fuerte.2027"); await p.page.waitForFunction(() => Number(document.querySelector(".rafi-vivo").style.getPropertyValue("--mira")) > 0);
    if (SHOT_DIR) { await p.page.waitForTimeout(300); await p.page.screenshot({ path: path.join(SHOT_DIR, `rafi_mirando_${h}.png`) }); }
    await p.page.locator("#auth-password").focus(); await cara("cerrados");
    await p.page.locator("#auth-password").fill("clave-de-prueba");
    if (SHOT_DIR) { await p.page.waitForTimeout(300); await p.page.screenshot({ path: path.join(SHOT_DIR, `rafi_cerrados_${h}.png`) }); }
    // Teclado abierto: entran los campos y el botón, sin desplazamiento.
    await p.page.setViewportSize({ width: w, height: h - 290 });
    await p.page.waitForFunction(() => document.getElementById("access-root").classList.contains("con-teclado"));
    await p.page.waitForTimeout(350);
    if (SHOT_DIR) await p.page.screenshot({ path: path.join(SHOT_DIR, `teclado_ingreso_${h}.png`) });
    assert.deepEqual(await p.page.evaluate(() => { const r = document.getElementById("access-root"), b = r.querySelector(".auth-primary").getBoundingClientRect(); return [r.scrollHeight <= r.clientHeight, b.bottom <= innerHeight]; }), [true, true], `teclado ${h}`);
    await p.page.setViewportSize({ width: w, height: h });
    await p.page.waitForFunction(() => !document.getElementById("access-root").classList.contains("con-teclado"));
    await p.page.locator(".auth-ojo").click(); await cara("nomira");
    if (SHOT_DIR) { await p.page.waitForTimeout(450); await p.page.screenshot({ path: path.join(SHOT_DIR, `rafi_nomira_${h}.png`) }); }
    // Con la contraseña a la vista no espía en ningún momento, tampoco desde otro campo ni sin foco.
    await p.page.locator("#auth-password").focus(); await cara("nomira");
    await p.page.locator("#auth-username").focus(); await p.page.waitForTimeout(60); await cara("nomira");
    await p.page.locator("#auth-mantener").focus(); await p.page.waitForTimeout(60); await cara("nomira");
    await p.page.locator(".auth-ojo").click(); await p.page.locator("#auth-password").focus(); await cara("cerrados");
    await p.page.locator("#auth-password").fill(""); await p.page.locator("#auth-username").fill(""); await p.page.locator("#auth-mantener").focus(); await cara("calma");
    const gBox = await p.page.locator("#auth-google").boundingBox();
    const pBox = await p.page.locator(".auth-primary").boundingBox();
    assert.ok(Math.abs(gBox.width - pBox.width) <= 2, "ancho igual al botón principal");
    assert.ok(gBox.y > pBox.y, "Google debajo del formulario");
    assert.equal(await p.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `sin desborde ingreso ${suffix}`);
    // El ojito muestra y tapa la contraseña; la sesión queda abierta salvo que se saque el tilde.
    const clave = p.page.locator("#auth-password"), ojo = p.page.locator(".auth-ojo");
    await clave.fill("clave-de-prueba"); assert.equal(await clave.getAttribute("type"), "password");
    await ojo.click(); assert.equal(await clave.getAttribute("type"), "text"); assert.equal(await ojo.getAttribute("aria-label"), "Ocultar contraseña");
    assert.equal(await clave.inputValue(), "clave-de-prueba"); const cajaOjo = await ojo.boundingBox(); assert.ok(cajaOjo.width >= 44 && cajaOjo.height >= 44);
    if (SHOT_DIR) await p.page.screenshot({ path: path.join(SHOT_DIR, `t5_ojito_${suffix}.png`) });
    await ojo.click(); assert.equal(await clave.getAttribute("type"), "password"); await clave.fill("");
    assert.equal(await p.page.locator("#auth-mantener").isChecked(), true); assert.deepEqual(await p.page.evaluate(() => window.__sesion), ["LOCAL"]);
    if (SHOT_DIR) await p.page.screenshot({ path: path.join(SHOT_DIR, `t5_ingreso_${suffix}.png`) });

    await p.page.locator('[data-mode="register"]').click();
    await p.page.locator("#auth-google").waitFor();
    assert.equal(await p.page.locator("#auth-google").innerText(), "Google");
    assert.equal(await p.page.locator(".auth-divider").innerText(), "o registrate con");
    await entera(p.page, "registro");
    await p.page.locator("#auth-email").focus();
    await p.page.setViewportSize({ width: w, height: h - 290 });
    await p.page.waitForFunction(() => document.getElementById("access-root").classList.contains("con-teclado"));
    await p.page.waitForTimeout(350);
    if (SHOT_DIR) await p.page.screenshot({ path: path.join(SHOT_DIR, `teclado_registro_${h}.png`) });
    assert.deepEqual(await p.page.evaluate(() => { const r = document.getElementById("access-root"); return [r.scrollHeight, r.querySelector(".auth-primary").getBoundingClientRect().bottom <= innerHeight]; }), [h - 290, true], `teclado en registro ${h}`);
    await p.page.setViewportSize({ width: w, height: h });
    await p.page.waitForFunction(() => !document.getElementById("access-root").classList.contains("con-teclado"));
    assert.equal(await p.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `sin desborde registro ${suffix}`);
    if (SHOT_DIR) await p.page.screenshot({ path: path.join(SHOT_DIR, `t5_registro_${suffix}.png`) });

    assert.equal(await p.page.locator(".auth-ojo").count(), 1, "la contraseña se escribe una sola vez"); assert.equal(await p.page.locator("#auth-mantener").count(), 0);
    // 5. «Olvidé mi contraseña» funciona igual (sin botón Google)
    if (suffix === "390") {
      await p.page.locator('[data-mode="login"]').click();
      await p.page.locator('[data-mode="recover"]').click();
      assert.equal(await p.page.locator("#auth-google").count(), 0);
      await p.page.locator("#auth-username").fill("ana.clave");
      await p.page.locator('button[type="submit"]').click();
      await p.page.locator("#auth-message").getByText("Si la cuenta existe").waitFor();
      assert.ok(recoveryEmails.includes("ana.clave@example.invalid"), "recuperación de contraseña envía correo");
    }
    // 6. Reenviar el correo de confirmación: aparece solo cuando falla el ingreso y no cuenta qué pasó.
    if (suffix !== "390") await p.page.locator('[data-mode="login"]').click(); // en 390 la recuperación ya volvió a Ingresar
    const reenviar = p.page.locator("[data-reenviar]"), aviso = p.page.locator("#auth-message");
    assert.equal(await reenviar.isHidden(), true); verificaciones.length = 0;
    const probar = async (usuario, claveUsada) => {
      await p.page.locator("#auth-username").fill(usuario); await p.page.locator("#auth-password").fill(claveUsada);
      await p.page.locator('button[type="submit"]').click(); await aviso.getByText("todavía no confirmaste tu correo").waitFor();
      await reenviar.click(); await aviso.getByText("te lo mandamos de nuevo").waitFor();
    };
    await probar("dani.nueva", "clave-equivocada"); assert.deepEqual(verificaciones, []);
    await probar("dani.nueva", "Clave-dani-2027"); assert.deepEqual(verificaciones, ["uid-dani-pendiente"]);
    assert.ok((await reenviar.boundingBox()).height >= 44); assert.equal(await p.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    if (SHOT_DIR) await p.page.screenshot({ path: path.join(SHOT_DIR, `reenviar_${suffix}.png`) });
    await p.page.locator("#auth-password").fill(""); await reenviar.click(); await aviso.getByText("Escribí tu usuario y tu contraseña").waitFor();
    await p.ctx.close();
  }

  // ---------- 2A. Correo existente (auth/account-exists-with-different-credential -> linkWithCredential al mismo UID) ----------
  const anaKey = `elesfit-mapa-v1:${PROJECT}:uid-ana-existente:ELESFIT_90`;
  const pAna = await openAuthPage({
    width: 390,
    height: 844,
    googleScenario: "conflict-ana",
    seedLocal: { [anaKey]: { v: 1, name: "Ana", lugar: "gym", grupo: "ene27", w: { 1: { s: [1, 0, 0, 0], h: [1, 0, 0, 0, 0, 0, 0], p: [8500, 0, 0, 0, 0, 0, 0], ci: 0 } }, L: {}, sets: {}, c: {} } },
  });
  await pAna.page.locator('[data-open-form="login"]').click();
  await pAna.page.locator("#auth-google").click();
  await pAna.page.locator("#auth-google-link-form").waitFor();
  assert.ok((await pAna.page.locator(".auth-card").innerText()).includes("ana.clave@example.invalid"));
  if (SHOT_DIR) await pAna.page.screenshot({ path: path.join(SHOT_DIR, "t5_vincular_390.png") });

  // Contraseña incorrecta: no entra ni vincula
  await pAna.page.locator("#auth-username").fill("ana.clave");
  await pAna.page.locator("#auth-password").fill("clave-equivocada");
  await pAna.page.locator('#auth-google-link-form button[type="submit"]').click();
  await pAna.page.locator('#auth-message[data-state="error"]').waitFor();
  assert.equal((await pAna.page.evaluate(() => window.__linkedCalls)).length, 0);

  // Contraseña actual correcta: vincula con linkWithCredential al mismo UID y conserva el avance
  await pAna.page.locator("#auth-password").fill("Clave-segura-2027");
  await pAna.page.locator('#auth-google-link-form button[type="submit"]').click();
  await pAna.page.getByRole("heading", { name: "Tu ELESFIT." }).waitFor();
  assert.equal(await pAna.page.locator("#open-reto").isDisabled(), false, "la cuenta existente aprobada mantiene su inscripción habilitada");
  const linkedCalls = await pAna.page.evaluate(() => window.__linkedCalls);
  assert.deepEqual(linkedCalls, [{ uid: "uid-ana-existente", providerId: "google.com" }], "linkWithCredential vincula a la misma cuenta existente");
  assert.ok(docs.get("privateAccounts/uid-ana-existente").fields.googleLinkedAt?.timestampValue, "googleLinkedAt guardado en la cuenta existente");
  const anaProgress = await pAna.page.evaluate((k) => JSON.parse(localStorage.getItem(k)), anaKey);
  assert.equal(anaProgress.w[1].p[0], 8500, "se conserva todo el avance del alumno");
  await pAna.ctx.close();

  // ---------- 2B. Correo existente donde Google devuelve verificado directo -> igual exige contraseña actual ----------
  const pBeto = await openAuthPage({ width: 390, height: 844, googleScenario: "direct-beto" });
  await pBeto.page.locator('[data-open-form="login"]').click();
  await pBeto.page.locator("#auth-google").click();
  await pBeto.page.locator("#auth-google-link-form").waitFor();
  assert.equal(await pBeto.page.getByRole("heading", { name: "Tu ELESFIT." }).count(), 0, "no deja entrar sin contraseña actual");

  await pBeto.page.locator("#auth-password").fill("incorrecta");
  await pBeto.page.locator('#auth-google-link-form button[type="submit"]').click();
  await pBeto.page.locator('#auth-message[data-state="error"]').waitFor();
  assert.equal(docs.get("privateAccounts/uid-beto-existente").fields.googleLinkedAt, undefined);

  await pBeto.page.locator("#auth-password").fill("Clave-beto-2027");
  await pBeto.page.locator('#auth-google-link-form button[type="submit"]').click();
  await pBeto.page.getByRole("heading", { name: "Tu ELESFIT." }).waitFor();
  assert.equal(await pBeto.page.locator("#open-reto").isDisabled(), false);
  assert.ok(docs.get("privateAccounts/uid-beto-existente").fields.googleLinkedAt?.timestampValue);
  await pBeto.ctx.close();

  // ---------- 3. Cuenta nueva con Google -> registro normal con nombre y correo de Google ----------
  const pSofi = await openAuthPage({ width: 390, height: 844, googleScenario: "new-sofi" });
  await pSofi.page.locator('[data-open-form="register"]').click();
  await pSofi.page.locator("#auth-google").click();
  await pSofi.page.locator("#auth-google-register-form").waitFor();
  assert.equal(await pSofi.page.locator("#auth-google-name").innerText(), "Sofía Nueva");
  assert.equal(await pSofi.page.locator("#auth-google-email").innerText(), "sofi.nueva@example.invalid");
  assert.equal(await pSofi.page.locator("#auth-username").inputValue(), "sofia.nueva");
  assert.equal(await pSofi.page.locator("#auth-legal-accept").isChecked(), false);
  if (SHOT_DIR) await pSofi.page.screenshot({ path: path.join(SHOT_DIR, "t5_registro_google_390.png") });

  await pSofi.page.locator("#auth-legal-accept").check();
  await pSofi.page.locator('#auth-google-register-form button[type="submit"]').click();
  await pSofi.page.getByRole("heading", { name: "Tu ELESFIT." }).waitFor();
  await Promise.all(bgTasks);
  assert.equal(docs.get("usernames/sofia.nueva").fields.uid.stringValue, "uid-sofi-google");
  assert.equal(docs.get("enrollments/ELESFIT_90_uid-sofi-google").fields.status.stringValue, "pending");
  assert.equal(telegramNotices.length, 1, "registro con Google avisa por Telegram");
  await pSofi.ctx.close();

  // ---------- 4. App Android (WebView) y Producción ocultan el botón de Google ----------
  const pAndroid = await openAuthPage({ width: 390, height: 844, androidWebView: true });
  await pAndroid.page.locator('[data-open-form="login"]').click();
  await pAndroid.page.locator("#auth-form").waitFor();
  assert.equal(await pAndroid.page.locator("#auth-google").count(), 0, "oculto en Android WebView (ingreso)");
  assert.equal(await pAndroid.page.locator(".auth-divider").count(), 0);
  assert.equal(await pAndroid.page.locator("#qa-admin-portal").count(), 0, "sin panel de administración en la app instalada");
  assert.equal(await pAndroid.page.locator(".app-nueva").count(), 0, "sin instalador nuevo no hay aviso");
  await pAndroid.page.evaluate(async () => {
    const { avisarVersion } = await import("./ui/version-app.js");
    window.__aviso = () => avisarVersion({ document, localStorage, navigator: { userAgent: "ELESFIT-Android/5" } }, 9);
    window.__aviso();
  });
  if (SHOT_DIR) await pAndroid.page.screenshot({ path: path.join(SHOT_DIR, "app_android_390.png") });
  const caja = await pAndroid.page.locator(".app-nueva").boundingBox();
  assert.ok(caja.x >= 0 && caja.x + caja.width <= 390 && caja.height < 130, "el aviso entra en la pantalla");
  await pAndroid.page.locator(".app-nueva button").click();
  assert.equal(await pAndroid.page.evaluate(() => { window.__aviso(); return document.querySelectorAll(".app-nueva").length; }), 0, "cerrado, no vuelve a salir el mismo día");
  await pAndroid.page.locator('[data-mode="register"]').click();
  assert.equal(await pAndroid.page.locator("#auth-google").count(), 0, "oculto en Android WebView (registro)");
  await pAndroid.ctx.close();

  // ---------- 4B. Instalador con la pieza nativa: Google entra con la cuenta del celular y Rafi saluda ----------
  const pNativa = await openAuthPage({ width: 360, height: 800, androidWebView: true, googleNativo: true });
  assert.equal(await pNativa.page.locator("#auth-google").innerText(), "Continuar con Google");
  assert.equal(await pNativa.page.locator("#qa-admin-portal").count(), 0);
  await pNativa.page.evaluate(() => { window.__nativo = "CANCELADO"; }); await pNativa.page.locator("#auth-google").click();
  await pNativa.page.waitForFunction(() => window.__pedidos?.length === 1 && !document.querySelector("#auth-google").disabled);
  assert.equal(await pNativa.page.locator("#auth-message").innerText(), "");
  await pNativa.page.evaluate(() => { window.__nativo = "SIN_CUENTA"; }); await pNativa.page.locator("#auth-google").click();
  await pNativa.page.locator("#auth-message").getByText("No encontramos una cuenta de Google").waitFor();
  await pNativa.page.evaluate(() => { window.__nativo = ""; }); await pNativa.page.locator("#auth-google").click();
  await pNativa.page.locator(".auth-hola").getByText("¡Hola, Sofía!").waitFor();
  if (SHOT_DIR) { await pNativa.page.waitForTimeout(750); await pNativa.page.screenshot({ path: path.join(SHOT_DIR, "acceso_saludo_360x800.png") }); }
  await pNativa.page.getByRole("heading", { name: "Tu ELESFIT." }).waitFor();
  assert.deepEqual(await pNativa.page.evaluate(() => [window.__pedidos.at(-1), window.__credencial]), [{ clientId: "123-prueba.apps.googleusercontent.com" }, "comprobante-ficticio"]);
  await pNativa.ctx.close();

  const pProd = await openAuthPage({ width: 390, height: 844, projectId: "elesfit-90", apiBaseUrl: "https://api.elesfit.com.ar" });
  await pProd.page.locator('[data-open-form="login"]').click();
  await pProd.page.locator("#auth-form").waitFor();
  assert.equal(await pProd.page.locator("#auth-google").count(), 0, "oculto en producción");
  await pProd.ctx.close();

  assert.deepEqual(pageErrors, [], `Errores de página: ${pageErrors.join("; ")}`);
  console.log("Login con Google browser: ingreso/registro staging (390 y 360), vinculación con contraseña actual y linkWithCredential al mismo UID, registro nuevo con Google, ocultado en Android WebView y producción, y recuperación de contraseña OK");
} finally {
  await browser?.close();
  server.close();
}

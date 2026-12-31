// Auditoría de superposición, cercanía y tapado de botones/enlaces en toda la app (datos ficticios).
// Detecta:
//  1) dos botones/enlaces visibles que se pisan (> 1.5 px en ambos ejes)
//  2) dos controles a menos de 8 px cuando alguno mide menos de 44 px
//  3) la barra de abajo (.nav) o el botón «+» (.cm-mas) tapando un botón al final del desplazamiento
// Tamaños: 360x640, 390x844, 412x915, más letra grande (130%) y tema claro.
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { firestoreFields } from "../backend/lib/firestore-rest.js";
import { textQueries } from "../backend/tests/text-queries.js";
import * as svc from "../backend/lib/community-service.js";
import { readCommunityChannel, publishChannelMessage } from "../backend/lib/community-channel-service.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const AUDIT_ONLY = process.env.AUDIT_ONLY === "1";
const SHOT_DIR = process.env.SHOT_DIR || "";
if (SHOT_DIR) await mkdir(SHOT_DIR, { recursive: true });

// Servicios en memoria con personas ficticias.
const docs = new Map();
let tick = 0, seq = 0, clock = Date.parse("2027-03-15T14:00:00Z");
const put = (p, fields) => docs.set(p, { name: `x/${p}`, updateTime: `t${++tick}`, fields });
const mem = {
  firestoreFields,
  now: () => (clock += 1000),
  random: (l) => `r${++seq}`.padEnd(l, "x"),
  auditId: () => `a${++seq}`,
  authorizeAdmin: async () => "jefe",
  getPrivateDocument: async (_e, p) => (docs.get(p) ? structuredClone(docs.get(p)) : null),
  batchGetPrivateDocuments: async (_e, ps) => new Map(ps.map((p) => [p, docs.get(p) ? structuredClone(docs.get(p)) : null])),
  commitPrivateWrites: async (_e, w) => {
    for (const x of w) {
      const c = docs.get(x.path);
      if ((x.mode === "create" && c) || (x.mode === "update" && c?.updateTime !== x.updateTime)) return { committed: false };
    }
    for (const x of w) {
      if (x.mode === "delete") docs.delete(x.path);
      else put(x.path, { ...(x.mode === "update" ? docs.get(x.path).fields : {}), ...x.fields });
    }
    return { committed: true };
  },
  ...textQueries(docs),
  queryPrivateDocuments: async (_e, col, { after = "", limit = 100, equal = null } = {}) => ({
    documents: [...docs.keys()].filter((p) => p.startsWith(col + "/") && p.split("/").length === col.split("/").length + 1).sort()
      .filter((p) => (!after || p > `${col}/${after}`) && (!equal || docs.get(p).fields[equal.field]?.stringValue === equal.value))
      .slice(0, limit).map((p) => docs.get(p)),
  }),
  listPrivateDocuments: async (_e, col, size) => ({
    documents: [...docs.keys()].filter((p) => p.startsWith(col + "/") && p.split("/").length === col.split("/").length + 1).sort().slice(0, size).map((p) => docs.get(p)),
  }),
};
const asUser = (uid) => ({ dependencies: { ...mem, authorize: async () => ({ ok: true, uid, groupId: "ene27" }) } });
for (const [uid, name] of [["test-user", "Sofi"], ["ana", "Ana"], ["beto", "Beto"]]) {
  put(`participants/${uid}`, firestoreFields({ accountStatus: "active" }));
  await svc.setCommunityProfile({}, "t", { consent: true, displayName: name }, asUser(uid));
}
const p1 = (await svc.createCommunityPost({}, "t", { kind: "racha", days: 12, text: "Doce días seguidos entrenando" }, asUser("ana"))).post.id;
await svc.createCommunityPost({}, "t", { kind: "entreno", week: 5, session: 1, text: "Arrancando la semana con todo" }, asUser("beto"));
await svc.createCommunityPost({}, "t", { kind: "semana", week: 4, text: "Semana 4 completa sin faltar" }, asUser("ana"));
await svc.createCommunityPost({}, "t", { kind: "entreno", week: 4, session: 2, text: "Hoy costó arrancar pero se cumplió igual" }, asUser("beto"));
await svc.setCommunityFuerza({}, "t", p1, { on: true, kind: "fuego" }, asUser("beto"));
await svc.addCommunityComment({}, "t", p1, { text: "Tremenda constancia" }, asUser("beto"));
await svc.addCommunityComment({}, "t", p1, { text: "Gracias Beto, a seguir sumando" }, asUser("ana"));
// Chispa ficticia (sin imagen pesada, con tarjeta de logro).
await svc.createCommunityPost({}, "t", { kind: "racha", days: 12, text: "Mi chispa de hoy", chispa: true }, asUser("ana"));
await publishChannelMessage({}, "t", { text: "Mensaje de prueba del canal de Leandro." }, { dependencies: mem });

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};
const server = createServer(async (req, res) => {
  const p = new URL(req.url, "http://127.0.0.1").pathname.replace(/\/$/, "/index.html");
  try {
    const f = path.join(root, p);
    if (!f.startsWith(root + path.sep)) throw new Error("out");
    res.setHeader("content-type", mime[path.extname(f)] || "application/octet-stream");
    res.end(await readFile(f));
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;
const DATE = "2027-03-15T15:00:00Z";
const STORE = "elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90";
const wk = (s, m) => ({ s, ci: 0, ct: 0, nt: "", p: [8000, 8200, 7500, 8100, 0, 0, 0], h: [1, 1, 1, 1, 0, 0, 0], ...(m ? { sessionModalities: m } : {}) });
const z = (kg, reps) => ({ kg, reps, done: 1 });
const SEED = {
  v: 1, guiaRafi: 2, name: "Sofi Prueba", lugar: "gym", grupo: "ene27", shop: {}, bk: 0, c: { 1: { peso: "64", cin: "72", cad: "96" }, 5: { peso: "63.2", cin: "71", cad: "95.5" } }, L: {},
  sets: {
    "f2a|0|5|2": [z("40", "10"), z("40", "10"), z("40", "9")],
    "f2a|1|5|2": [z("14", "12"), z("14", "11"), z("14", "10")],
    "f2a|2|5|2": [z("35", "12"), z("35", "11"), z("35", "10")],
  },
  w: Object.fromEntries(Array.from({ length: 13 }, (_, k) => [k + 1, k === 4 ? wk([1, 1, 1, 0], ["gym", "gym", "gym", null]) : wk(k < 6 ? [1, 1, 1, 0] : [0, 0, 0, 0])])),
};

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ["--no-sandbox"],
});

async function measureScreen(page, screenName, { scopeSelector = null, scrollBottom = true } = {}) {
  const runPhase = (phase) => page.evaluate(({ screenName, scopeSelector, phase }) => {
    const SEL = 'button, a[href], summary, [role="button"], [role="tab"], input[type="submit"], input[type="checkbox"]';
    const isVisible = (el) => {
      if (!el || !el.isConnected) return false;
      if (el.closest("[hidden],[inert]")) return false;
      const det = el.closest("details:not([open])");
      if (det && !el.closest("summary")) return false;
      const st = getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) < 0.05 || st.pointerEvents === "none") return false;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
      let p = el.parentElement;
      while (p && p !== document.body) {
        const ps = getComputedStyle(p);
        if (ps.overflow === "hidden" || ps.overflow === "clip" || ps.overflowX === "hidden" || ps.overflowY === "hidden") {
          const pr = p.getBoundingClientRect();
          if (r.right <= pr.left + 1 || r.left >= pr.right - 1 || r.bottom <= pr.top + 1 || r.top >= pr.bottom - 1) return false;
        }
        p = p.parentElement;
      }
      return true;
    };
    const labelOf = (el) => {
      const id = el.id ? `#${el.id}` : "";
      const cls = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
      const txt = (el.getAttribute("aria-label") || el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 28);
      return `${el.tagName.toLowerCase()}${id}${cls}${txt ? `("${txt}")` : ""}`;
    };

    const scopeEl = scopeSelector ? document.querySelector(scopeSelector) : null;
    const base = scopeEl || document;
    const items = [...base.querySelectorAll(SEL)].filter(isVisible).map((el) => {
      const r = el.getBoundingClientRect();
      return { el, label: labelOf(el), left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    });

    const findings = [];
    const fixedGroup = (el) => el.closest(".nav") ? "nav" : el.closest(".top") ? "top" : el.closest("#v-reto > .cm-sol, #nu-box > .cm-sol") ? "pestañas" : el.closest(".cm-fijo, .cf-fijo, .dy-fijo") ? "accion fija" : el.closest(".cm-mas") ? "mas" : el.closest(".grab") ? "grab" : el.closest(".cm-sheet-hd") ? "shd" : el.closest(".cm-cform") ? "cform" : "";

    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        if (fixedGroup(a.el) !== fixedGroup(b.el)) continue;
        const interX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const interY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (interX > 1.5 && interY > 1.5) {
          findings.push({
            screen: screenName,
            phase,
            kind: "overlap",
            a: a.label,
            b: b.label,
            aSize: `${Math.round(a.width)}x${Math.round(a.height)}`,
            bSize: `${Math.round(b.width)}x${Math.round(b.height)}`,
            overlapPx: `${Math.round(interX)}x${Math.round(interY)}`,
          });
          continue;
        }
        const gapX = Math.max(0, Math.max(a.left - b.right, b.left - a.right));
        const gapY = Math.max(0, Math.max(a.top - b.bottom, b.top - a.bottom));
        const dist = Math.hypot(gapX, gapY);
        const smallA = Math.min(a.width, a.height) < 43.5;
        const smallB = Math.min(b.width, b.height) < 43.5;
        if (dist < 7.5 && (smallA || smallB)) {
          findings.push({
            screen: screenName,
            phase,
            kind: "tight",
            a: a.label,
            b: b.label,
            aSize: `${Math.round(a.width)}x${Math.round(a.height)}`,
            bSize: `${Math.round(b.width)}x${Math.round(b.height)}`,
            gapPx: +dist.toFixed(1),
          });
        }
      }
    }

    if (phase === "bottom" && !scopeEl) {
      const overlays = [".nav", ".cm-mas"].map((s) => document.querySelector(s)).filter((o) => o && isVisible(o));
      for (const ov of overlays) {
        const or = ov.getBoundingClientRect();
        const ovName = ov.classList.contains("cm-mas") ? ".cm-mas(+)" : ".nav";
        for (const item of items) {
          if (ov.contains(item.el) || fixedGroup(item.el)) continue;
          const ix = Math.min(item.right, or.right) - Math.max(item.left, or.left);
          const iy = Math.min(item.bottom, or.bottom) - Math.max(item.top, or.top);
          if (ix > 2 && iy > 2) {
            findings.push({
              screen: screenName,
              phase: "bottom",
              kind: "occluded",
              a: item.label,
              b: ovName,
              aSize: `${Math.round(item.width)}x${Math.round(item.height)}`,
              overlapPx: `${Math.round(ix)}x${Math.round(iy)}`,
            });
          }
        }
      }
    }
    return findings;
  }, { screenName, scopeSelector, phase });

  const out = await runPhase("top");
  if (scrollBottom) {
    await page.evaluate((sel) => {
      const sc = sel ? document.querySelector(sel) : (document.scrollingElement || document.documentElement);
      const target = sc && sc.scrollHeight > sc.clientHeight + 2 ? sc : (document.scrollingElement || document.documentElement);
      const maxTop = Math.max(0, target.scrollHeight - target.clientHeight);
      target.scrollTo({ top: maxTop, behavior: "instant" });
    }, scopeSelector);
    await page.waitForTimeout(160);
    out.push(...await runPhase("bottom"));
    await page.evaluate((sel) => {
      const sc = sel ? document.querySelector(sel) : (document.scrollingElement || document.documentElement);
      const target = sc && sc.scrollHeight > sc.clientHeight + 2 ? sc : (document.scrollingElement || document.documentElement);
      target.scrollTo({ top: 0, behavior: "instant" });
    }, scopeSelector);
  }
  return out;
}

async function openApp({ width, height, largeText = false, light = false, signedOut = false }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: SHOT_DIR ? 2 : 1,
    hasTouch: true,
    isMobile: true,
    serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);

  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url === origin + "/mapa/firebase-config.js") {
      return route.fulfill({ contentType: "text/javascript", body: "export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';" });
    }
    if (url.startsWith(origin + "/")) return route.continue();
    const cors = { "access-control-allow-origin": origin, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-app.js")) {
      return route.fulfill({ headers: cors, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
    }
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-auth.js")) {
      const authBody = signedOut
        ? "export const getAuth=()=>({currentUser:null});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(null));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};"
        : "const user={uid:'test-user',getIdToken:async()=> 'synthetic-token'};export const getAuth=()=>({currentUser:user});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};";
      return route.fulfill({ headers: cors, contentType: "text/javascript", body: authBody });
    }
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers: cors, status: 204 });
    if (url.endsWith("/v1/platform/access")) {
      return route.fulfill({
        headers: cors,
        json: {
          ok: true,
          serverNow: DATE,
          modules: {
            reto90: { editionId: "ELESFIT_90", state: "read-write", groupId: "ene27", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" },
            coaching: { state: "development", allowed: false },
          },
        },
      });
    }
    if (url.endsWith("/v1/reto90/eps/ranking")) {
      return route.fulfill({
        headers: cors,
        json: {
          ok: true,
          enabled: true,
          groupId: "ene27",
          updatedAt: DATE,
          entries: [
            { rank: 1, displayName: "Ana", score: 94, me: false },
            { rank: 2, displayName: "Sofi Prueba", score: 88, me: true },
            { rank: 3, displayName: "Beto", score: 81, me: false },
          ],
        },
      });
    }
    const m = /\/v1\/reto90\/community\/([a-z/-]+)/.exec(url);
    if (m) {
      const body = route.request().method() === "POST" ? route.request().postDataJSON() : undefined;
      const q = Object.fromEntries(new URL(url).searchParams.entries());
      const opt = asUser("test-user");
      const handlers = {
        profile: () => (body ? svc.setCommunityProfile({}, "t", body, opt) : svc.getCommunityProfile({}, "t", opt)),
        feed: () => svc.readCommunityFeed({}, "t", opt),
        chispas: () => svc.readCommunityChispas({}, "t", opt),
        friends: () => svc.readCommunityFriends({}, "t", opt),
        person: () => svc.readCommunityPerson({}, "t", q.who, opt),
        comments: () => (body ? svc.addCommunityComment({}, "t", q.post, body, opt) : svc.readCommunityComments({}, "t", q.post, opt)),
        channel: () => readCommunityChannel({}, "t", opt),
        post: () => svc.createCommunityPost({}, "t", body, opt),
      };
      const fn = handlers[m[1]];
      if (fn) {
        const r = await fn();
        return route.fulfill({ headers: cors, status: r.ok ? 200 : r.status || 400, json: r });
      }
    }
    if (url.includes("api-staging.elesfit.com.ar")) return route.fulfill({ headers: cors, json: { ok: true, enabled: false } });
    return route.abort();
  });

  await page.addInitScript(([k, seed, theme]) => {
    try {
      localStorage.setItem("elesfit-boot-seen", new Date().toISOString().slice(0, 10));
      if (theme) localStorage.setItem("elesfit-theme", theme);
      if (seed) localStorage.setItem(k, JSON.stringify(seed));
    } catch {}
  }, [STORE, signedOut ? null : SEED, light ? "light" : "dark"]);

  await page.goto(`${origin}/mapa/index.html`, { waitUntil: "domcontentloaded" });
  if (light) await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  if (largeText) {
    await page.addStyleTag({ content: "html{font-size:130%!important}body,button,input,select,textarea,p,small,span,a,h1,h2,h3,h4,li,summary{zoom:1}body{font-size:130%!important}" });
  }
  return { ctx, page };
}

const CONFIGS = [
  { id: "360x640", width: 360, height: 640 },
  { id: "390x844", width: 390, height: 844 },
  { id: "412x915", width: 412, height: 915 },
  { id: "360x640-grande", width: 360, height: 640, largeText: true },
  { id: "390x844-claro", width: 390, height: 844, light: true },
];

const allFindings = [];
const captured = new Set();

const CAPTURE_SCREENS = new Set((process.env.CAPTURE_SCREENS || "").split(",").filter(Boolean));

async function audit(page, cfg, screen, opts = {}) {
  await page.waitForTimeout(220);
  const found = await measureScreen(page, screen, opts);
  for (const f of found) {
    allFindings.push({ cfg: cfg.id, ...f });
  }
  const wantShot = SHOT_DIR && (found.length || CAPTURE_SCREENS.has(screen));
  if (wantShot) {
    const key = `${cfg.id}-${screen}`;
    if (!captured.has(key)) {
      captured.add(key);
      if (found.some((x) => x.phase === "bottom") && !found.some((x) => x.phase === "top")) {
        await page.evaluate((sel) => {
          const sc = sel ? document.querySelector(sel) : (document.scrollingElement || document.documentElement);
          const el = sc && sc.scrollHeight > sc.clientHeight + 2 ? sc : (document.scrollingElement || document.documentElement);
          if (el) el.scrollTo({ top: Math.max(0, el.scrollHeight - el.clientHeight), behavior: "instant" });
        }, opts.scopeSelector || null);
        await page.waitForTimeout(140);
      }
      await page.screenshot({ path: path.join(SHOT_DIR, `sup-${key}.png`) });
      await page.evaluate((sel) => {
        const sc = sel ? document.querySelector(sel) : (document.scrollingElement || document.documentElement);
        const el = sc && sc.scrollHeight > sc.clientHeight + 2 ? sc : (document.scrollingElement || document.documentElement);
        if (el) el.scrollTo({ top: 0, behavior: "instant" });
      }, opts.scopeSelector || null);
    }
  }
}

try {
  for (const cfg of CONFIGS) {
    // 1) Ingreso y Registro
    {
      const { ctx, page } = await openApp({ ...cfg, signedOut: true });
      await page.locator('[data-open-form="login"]').waitFor();
      await audit(page, cfg, "acceso-portada", { scopeSelector: "#access-root" });
      await page.locator('[data-open-form="login"]').click();
      await page.locator("#auth-form").waitFor();
      await audit(page, cfg, "ingreso", { scopeSelector: "#access-root" });
      await page.locator('[data-mode="register"]').click();
      await page.locator("#auth-legal-accept").waitFor();
      await audit(page, cfg, "registro", { scopeSelector: "#access-root" });
      await ctx.close();
    }

    // 2) App autenticada: todas las pantallas internas
    {
      const { ctx, page } = await openApp({ ...cfg, signedOut: false });
      await page.waitForFunction(() => document.body.classList.contains("authorized"));

      // Cofre de racha ganado: se revisa una vez y se cierra sin abrirlo. Si vuelve a salir, se cierra solo.
      const cofre = page.locator("dialog.cf-cer[open]");
      if (await cofre.waitFor({ timeout: 6000 }).then(() => true).catch(() => false)) {
        await audit(page, cfg, "cofre", { scopeSelector: "dialog.cf-cer[open]", scrollBottom: false });
        await cofre.locator(".cf-x").click();
      }
      await page.addLocatorHandler(cofre, async () => { await cofre.locator(".cf-x").click(); });
      // Festejo de insignia (aparece al abrir con los datos SEED).
      const cel = page.locator(".streak-cel");
      if (await cel.waitFor({ timeout: 3000 }).then(() => true).catch(() => false)) {
        await audit(page, cfg, "festejo-insignia", { scopeSelector: ".streak-cel", scrollBottom: false });
        for (let i = 0; i < 6 && await cel.count(); i++) {
          await page.locator("#sc-continue").click();
          await page.waitForTimeout(250);
        }
      }

      // Hoy
      await audit(page, cfg, "hoy");

      // Reto (Ranking, Mapa, Logros)
      await page.locator('.nav [data-v="reto"]').click();
      await page.locator("#v-reto.on").waitFor();
      await audit(page, cfg, "reto-ranking");
      await page.locator('[data-reto="mapa"]').click();
      await page.waitForTimeout(250);
      await audit(page, cfg, "reto-mapa");
      await page.locator('[data-reto="logros"]').click();
      await page.waitForTimeout(250);
      await audit(page, cfg, "reto-logros");

      // Evolución (Progreso)
      await page.locator('.nav [data-v="progreso"]').click();
      await page.locator("#v-progreso.on").waitFor();
      await audit(page, cfg, "evolucion");

      // Comunidad (muro, canal, publicar, comentarios, chispas, perfil comunidad propio y ajeno, ajustes)
      await page.locator('.nav [data-v="comunidad"]').click();
      await page.locator("#v-comunidad.on .cm-post").first().waitFor();
      await audit(page, cfg, "comunidad-muro");

      const canalTab = page.locator('#v-comunidad [data-tab="canal"], #v-comunidad button:has-text("Leandro")').first();
      if (await canalTab.count()) {
        await canalTab.click();
        await page.waitForTimeout(250);
        await audit(page, cfg, "comunidad-canal");
        const muroTab = page.locator('#v-comunidad [data-tab="todos"], #v-comunidad button:has-text("Todos")').first();
        if (await muroTab.count()) {
          await muroTab.click();
          await page.locator("#v-comunidad.on .cm-post").first().waitFor();
        }
      }

      // Publicar
      await page.locator(".cm-mas").click();
      await page.locator(".cm-panel").waitFor();
      await audit(page, cfg, "publicar", { scopeSelector: ".cm-panel" });
      await page.keyboard.press("Escape");
      await page.locator(".cm-panel").waitFor({ state: "detached" });

      // Comentarios
      await page.locator('.cm-post [data-act="comments"]').first().click();
      await page.locator(".cm-panel .cm-c").first().waitFor();
      await audit(page, cfg, "comentarios", { scopeSelector: ".cm-panel" });
      await page.keyboard.press("Escape");
      await page.locator(".cm-panel").waitFor({ state: "detached" });

      // Chispas (visor)
      const chispaBtn = page.locator("[data-chispa]").first();
      if (await chispaBtn.count()) {
        await chispaBtn.click();
        await page.locator(".cm-visor").waitFor();
        await audit(page, cfg, "chispas", { scopeSelector: ".cm-visor", scrollBottom: false });
        await page.keyboard.press("Escape");
        await page.locator(".cm-visor").waitFor({ state: "detached" });
      }

      // Perfil de otra persona en comunidad (tiene botones Volver y Más opciones en la tapa)
      const otherBtn = page.locator('.cm-post [data-act="person"]').first();
      if (await otherBtn.count()) {
        await otherBtn.click();
        await page.locator(".cm-perfil").waitFor();
        await audit(page, cfg, "perfil-otra-persona", { scopeSelector: ".cm-perfil" });
        await page.keyboard.press("Escape");
        await page.locator(".cm-perfil").waitFor({ state: "detached" });
      }

      // Perfil propio en comunidad + Ajustes
      await page.locator('.cm-cab [data-act="yo"]').click();
      await page.locator(".cm-perfil").waitFor();
      await audit(page, cfg, "perfil-comunidad", { scopeSelector: ".cm-perfil" });
      await page.locator('[data-act="ajustes"]').first().click();
      await page.locator(".cm-panel").waitFor();
      await audit(page, cfg, "ajustes", { scopeSelector: ".cm-panel" });
      await page.keyboard.press("Escape");
      await page.locator(".cm-panel").waitFor({ state: "detached" });
      await page.keyboard.press("Escape");
      await page.locator(".cm-perfil").waitFor({ state: "detached" });

      // Perfil (Mi cuenta)
      await page.locator("#me-btn").click();
      await page.locator("#v-perfil.on").waitFor();
      await audit(page, cfg, "perfil-cuenta");

      // Entrenar + Hoja de entrenamiento (con primer ejercicio desplegado)
      await page.locator('.nav [data-v="semana"]').click();
      await page.locator('#sheet.on[data-mode="train"]').waitFor();
      await page.locator("#sheet .exr-fold .exf-chev").first().click().catch(() => {});
      await audit(page, cfg, "hoja-entrenamiento", { scopeSelector: "#sheet" });

      // Reproductor (#player.on)
      await page.locator("#sheet .tr-start").click();
      await page.locator('#player.on [data-pl="ok"]').waitFor();
      await audit(page, cfg, "reproductor", { scopeSelector: "#player", scrollBottom: false });

      // ¡Entreno terminado! (completar las series del resto en la hoja, completar última en reproductor y mantener [data-mantener])
      await page.locator('#player .pl-x').click();
      await page.locator("#player.on").waitFor({ state: "detached" });
      await page.evaluate(() => {
        const btns = [...document.querySelectorAll('#sheet .exr-fold .set-done:not(.on)')];
        for (let i = 0; i < btns.length - 1; i++) btns[i].click();
      });
      await page.locator("#sheet .tr-start").click();
      await page.locator('#player.on [data-pl="ok"]').waitFor();
      await page.locator('#player [data-pl="ok"]').click();
      const fin = page.locator("#player [data-mantener]");
      if (await fin.waitFor({ timeout: 3000 }).then(() => true).catch(() => false)) {
        const fb = await fin.boundingBox();
        await page.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(1150);
        await page.mouse.up();
        await page.locator("#player .pl-fin.on").waitFor({ timeout: 4000 }).catch(() => {});
        if (await page.locator("#player .pl-fin.on").count()) {
          await audit(page, cfg, "entreno-terminado", { scopeSelector: "#player .pl-fin.on" });
          await page.locator("#player .pl-fin.on .pl-ok, #player .pl-fin.on button").last().click().catch(() => {});
          await page.waitForTimeout(600);
        }
      }

      // Festejo de racha (dialog.rf-fiesta[open] o .streak-cel tras completar entreno)
      if (await page.locator("dialog.rf-fiesta[open]").count()) {
        await audit(page, cfg, "festejo-racha", { scopeSelector: "dialog.rf-fiesta[open]", scrollBottom: false });
      } else if (await page.locator(".streak-cel").count()) {
        await audit(page, cfg, "festejo-racha", { scopeSelector: ".streak-cel", scrollBottom: false });
      }

      await ctx.close();
    }
  }

  // Casos dudosos documentados para decisión de Leandro (cambiarlos implica rediseñar el componente):
  // - Grilla compacta de 90 días en Evolución (13x7 celdas de ~21x21 px).
  const isDoubtful = (f) => f.screen === "evolucion" && f.kind === "tight" && /button\.(ok|part|miss|now|fut)(\.now)?\("Día /.test(f.a) && /button\.(ok|part|miss|now|fut)(\.now)?\("Día /.test(f.b);

  const summary = new Map();
  const doubtful = new Map();
  for (const f of allFindings) {
    const target = isDoubtful(f) ? doubtful : summary;
    const key = `${f.screen} | ${f.kind} | ${f.a} <-> ${f.b}`;
    const cur = target.get(key) || { ...f, cfgs: [] };
    if (!cur.cfgs.includes(f.cfg)) cur.cfgs.push(f.cfg);
    target.set(key, cur);
  }
  const unique = [...summary.values()];
  const doubtfulList = [...doubtful.values()];
  console.log(`Superposición: ${unique.length} caso(s) bloqueante(s), ${doubtfulList.length} par(es) en caso dudoso documentado (grilla 90 días en Evolución)`);
  for (const u of unique) {
    console.log(`- [${u.kind}] ${u.screen} (${u.cfgs.join(", ")}): ${u.a} (${u.aSize || ""}) <-> ${u.b} (${u.bSize || ""}) ${u.overlapPx ? "pisa " + u.overlapPx : "gap " + u.gapPx + "px"}`);
  }
  if (!AUDIT_ONLY) {
    assert.equal(unique.length, 0, `Quedaron ${unique.length} casos de superposición/cercanía/tapado`);
  }
} finally {
  await browser.close();
  server.close();
}

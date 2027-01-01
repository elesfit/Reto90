// Cierre de semana y de fase, e imágenes para compartir, en la app real con identidad y datos ficticios.
// PARTE=360 o 390 corre solo esa parte, para lanzarlas a la vez.
import { chromium } from "playwright";
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const root = process.cwd(), shot = process.env.SHOT_DIR, API = "https://api-staging.elesfit.com.ar", KEY = "elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90";
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer(async (req, res) => { const url = new URL(req.url, "http://x"), file = path.resolve(root, "." + decodeURIComponent(url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname));
  try { if (!file.startsWith(root + path.sep)) throw Error(); const body = await readFile(file); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(body); } catch { res.statusCode = 404; res.end(); } });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const PARTE = process.env.PARTE;
const base = `http://127.0.0.1:${server.address().port}`, errors = [];
const semana = (n = 4) => ({ s: [0, 1, 2, 3].map((i) => +(i < n)), p: Array(7).fill(9500), h: Array(7).fill(1), ci: 1 });
// `semanas` completas y, si hace falta, una cortada para que la racha actual sea menor que la mejor.
const estado = (semanas, extra = {}) => ({ v: 1, name: "Atleta de prueba", lugar: "gym", goal: "muscle", grupo: "ene27", guiaRafi: 2, w: Object.fromEntries(semanas.map((x, i) => [i + 1, semana(x)])), L: {}, sets: {}, c: {}, ...extra });
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ["--no-sandbox"] });
async function open(size, now, state, { avisos = null, quieto = false } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, serviceWorkers: "block", deviceScaleFactor: shot ? 2 : 1, reducedMotion: quieto ? "reduce" : "no-preference" }); context.setDefaultTimeout(9000);
  const page = await context.newPage(); page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    const req = route.request(), url = new URL(req.url()), headers = { "access-control-allow-origin": base, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (url.href === base + "/mapa/firebase-config.js") return route.fulfill({ contentType: "text/javascript", body: `export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='${API}';` });
    if (url.origin === base) return route.continue();
    if (url.pathname.endsWith("firebase-app.js")) return route.fulfill({ headers, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
    if (url.pathname.endsWith("firebase-auth.js")) return route.fulfill({ headers, contentType: "text/javascript", body: `const user={uid:'test-user',getIdToken:async()=>'synthetic-token'};const auth={currentUser:user};export const getAuth=()=>auth;export const setPersistence=async()=>{};export const browserLocalPersistence={};export const inMemoryPersistence={};export const onAuthStateChanged=(_,ok)=>{setTimeout(()=>ok(user));return()=>{}};export const onIdTokenChanged=(_,ok)=>{setTimeout(()=>ok(user));return()=>{}};export const signOut=async()=>{};export const signInWithEmailAndPassword=async()=>({user});export const createUserWithEmailAndPassword=async()=>({user});export const sendEmailVerification=async()=>{};export const sendPasswordResetEmail=async()=>{};export const reload=async()=>{};export const deleteUser=async()=>{};export class GoogleAuthProvider{};export const signInWithPopup=async()=>({user});export const signInWithRedirect=async()=>{};export const getRedirectResult=async()=>null;export const signInWithCredential=async()=>({user});export const reauthenticateWithCredential=async()=>({user});export class EmailAuthProvider{};` });
    if (!url.hostname.endsWith("elesfit.com.ar")) return route.abort();
    if (req.method() === "OPTIONS") return route.fulfill({ headers, status: 204 });
    if (url.pathname === "/v1/platform/access") return route.fulfill({ headers, json: { ok: true, serverNow: now, modules: { reto90: { rafiGuidePending: false, editionId: "ELESFIT_90", state: now < "2027-05-02T03" ? "read-write" : "read-only", groupId: "ene27", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" }, coaching: { state: "development", allowed: false } } } });
    return route.fulfill({ headers, json: { ok: true, enabled: false, rows: [], profile: null, posts: [], seen: true } });
  });
  await page.addInitScript(([k, s, a]) => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem(k, JSON.stringify(s)); if (a) localStorage.setItem("elesfit-streak-cel:elesfit-90-staging:test-user:ELESFIT_90:avisos", JSON.stringify(a)); }, [KEY, state, avisos]);
  await entrar(page); return page;
}
async function entrar(page) { await page.goto(base + "/mapa/"); await page.waitForFunction(() => document.body.classList.contains("authorized")); }
const AVISOS = { streak: 999, badges: [], badgeDay: null, cofres: [7, 30, 60, 90], celDay: null, celStreak: 0 };
const ci = (page) => page.locator("dialog.ci[open]"), titulo = (page) => ci(page).locator("h2").innerText();
const entra = (page) => ci(page).evaluate((e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight + 1);
async function foto(page, id) { if (shot) { await page.waitForTimeout(900); await page.screenshot({ path: path.join(shot, `${id}.png`) }); } }
async function compartir(page, id, disenos) {
  await page.locator(".cs .cs-cv").waitFor(); assert.equal(await page.locator("dialog[open]").count(), 0, "el editor queda adelante");
  await page.waitForFunction(() => document.querySelector('.cs [data-back="fase"]')?.getAttribute("aria-pressed") === "true");
  assert.deepEqual(await page.locator(".cs [data-design]").evaluateAll((l) => l.map((x) => x.dataset.design)), disenos);
  for (const d of disenos) { await page.locator(`.cs [data-design="${d}"]`).click(); if (shot) await page.locator(".cs-cv").screenshot({ path: path.join(shot, `${id}-${d}.png`) }); }
  await page.locator('.cs [data-cs="close"]').click(); await page.locator(".cs").waitFor({ state: "detached" });
}
try {
  for (const size of [[360, 640], [390, 844]].filter((s) => !PARTE || PARTE === String(s[0]))) {
    const id = size.join("x"), quieto = size[0] === 390;
    // Semana completa: sale una sola vez y se puede compartir.
    let page = await open(size, "2027-02-08T16:00:00Z", estado([4]), { avisos: { ...AVISOS, cierre: 0 }, quieto });
    await ci(page).waitFor({ timeout: 15000 }); assert.match(await titulo(page), /semana 1/i); await page.waitForFunction(() => /66\.500/.test(document.querySelector("dialog.ci[open]")?.innerText), null, { timeout: 6000 }); assert.match(await ci(page).innerText(), /3 de 3[\s\S]*66\.500|66\.500[\s\S]*3 de 3/); assert.ok(await entra(page), "entra sin desplazar " + JSON.stringify(await ci(page).evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight, fuera: [...e.querySelectorAll("*")].filter((x) => x.getBoundingClientRect().bottom > innerHeight + 1 || x.getBoundingClientRect().right > innerWidth + 1).map((x) => x.className?.baseVal ?? x.className).slice(0, 6) })))); await foto(page, `${id}-1-semana`);
    await ci(page).locator('[data-ci="compartir"]').click(); await compartir(page, `${id}-img`, ["glass", "editorial", "neon", "anillo"]);
    await page.locator(".badge-cel").waitFor(); await page.locator("#sc-continue").click();
    await entrar(page); await page.waitForTimeout(2200); assert.equal(await ci(page).count(), 0, "una vez por semana"); await page.context().close();
    // Fin de fase ganada: primero la semana, después el jefe.
    page = await open(size, "2027-03-01T16:00:00Z", estado([4, 4, 4, 4]), { avisos: { ...AVISOS, cierre: 3 }, quieto });
    await ci(page).waitFor({ timeout: 15000 }); await ci(page).locator('[data-ci="seguir"]').click();
    await page.waitForFunction(() => /Jefe derrotado/i.test(document.querySelector("dialog.ci h2")?.textContent || "")); assert.match(await ci(page).innerText(), /Fase 1 superada · \d+ % de promedio[\s\S]*El Sillón/i); assert.ok(await entra(page)); await foto(page, `${id}-2-fase`);
    await ci(page).locator('[data-ci="compartir"]').click(); await compartir(page, `${id}-img`, ["jefe", "glass", "editorial", "neon"]);
    await page.locator(".badge-cel").waitFor(); await page.locator("#sc-share").click(); await compartir(page, `${id}-img`, ["glass", "editorial", "neon"]); await page.locator("#sc-continue").click();
    await page.locator("#top-racha").click(); await page.locator('[data-share="racha"]').click(); await compartir(page, `${id}-racha`, ["glass", "editorial", "neon", "anillo"]); await page.context().close();
    // Fase sin ganar y semana parcial: sin reproche ni botón para compartir la fase.
    page = await open(size, "2027-03-01T16:00:00Z", estado([1, 1, 0, 1]), { avisos: { ...AVISOS, cierre: 3 }, quieto });
    await ci(page).waitFor({ timeout: 15000 }); assert.match(await titulo(page), /Así fue tu semana 4/i); assert.doesNotMatch(await ci(page).innerText(), /falt|perdi|incomplet|no lleg/i); await foto(page, `${id}-3-parcial`); await ci(page).locator('[data-ci="seguir"]').click();
    await page.waitForFunction(() => /Empieza la fase 2/i.test(document.querySelector("dialog.ci h2")?.textContent || "")); assert.equal(await ci(page).locator('[data-ci="compartir"]').count(), 0); assert.doesNotMatch(await ci(page).innerText(), /falt|perdi|no lleg|venci|super/i); await foto(page, `${id}-4-sigue`); await page.context().close();
    // Quien ya usaba la app antes de esta versión no recibe cierres viejos. El cofre también se comparte.
    page = await open(size, "2027-02-15T16:00:00Z", estado([4, 4]), { avisos: { ...AVISOS, cofres: [] }, quieto });
    const cofre = page.locator("dialog.cf-cer[open]"); await cofre.waitFor({ timeout: 15000 }); assert.equal(await ci(page).count(), 0);
    await cofre.locator('[data-cf="abrir"]').click(); await cofre.locator('[data-cf="compartir"]').click(); await compartir(page, `${id}-cofre`, ["glass", "editorial", "neon"]); await page.context().close();
    // Día del reto y entrenamiento sin insignias de por medio.
    page = await open(size, "2027-02-10T16:00:00Z", estado([4]), { avisos: { ...AVISOS, cierre: 1, badges: [], cofres: [7, 30, 60, 90] }, quieto });
    await page.locator(".badge-cel").waitFor({ timeout: 15000 }); await page.locator("#sc-continue").click(); await page.evaluate(() => { const b = document.createElement("button"); b.dataset.share = "progreso"; b.id = "zz"; document.querySelector("#v-inicio").prepend(b); b.click(); b.remove(); });
    await compartir(page, `${id}-dia`, ["glass", "editorial", "neon", "anillo", "mapa"]); await page.context().close();
  }
  assert.deepEqual(errors, []); console.log("Cierre de semana y de fase, e historias para compartir: OK");
} finally { await browser.close(); server.close(); }

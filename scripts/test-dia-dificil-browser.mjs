// Día Difícil, reserva de racha y «Para escribirles» del panel, con identidad y datos ficticios.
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
const base = `http://127.0.0.1:${server.address().port}`, errors = [];
const semana = (n = 4) => ({ s: [0, 1, 2, 3].map((i) => +(i < n)), p: Array(7).fill(9500), h: Array(7).fill(1), ci: 1 });
// `semanas` completas y, si hace falta, una cortada para que la racha actual sea menor que la mejor.
const estado = (semanas, extra = {}) => ({ v: 1, name: "Atleta de prueba", lugar: "gym", goal: "muscle", grupo: "ene27", guiaRafi: 1, w: Object.fromEntries(semanas.map((x, i) => [i + 1, semana(x)])), L: {}, sets: {}, c: {}, ...extra });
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
const datos = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const foto = async (page, id) => { if (shot) { await page.waitForTimeout(450); await page.screenshot({ path: path.join(shot, `${id}.png`) }); } };
const ancho = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nada desborda");
const cerrar = async (page) => { const c = page.locator("#sc-continue, dialog.cf-cer[open] .cf-x"); for (let i = 0; i < 4 && await c.first().waitFor({ timeout: 2500 }).then(() => 1, () => 0); i++) await c.first().click({ timeout: 6000 }); };
const w = (...s) => ({ s: [...s, 0], p: Array(7).fill(9500), h: Array(7).fill(0), ci: 0 });
try {
  for (const size of [[360, 640], [390, 844]]) {
    const id = size.join("x");
    // Miércoles de la semana 2: faltó el viernes anterior y hoy tiene un día difícil.
    const page = await open(size, "2027-02-10T16:00:00Z", { ...estado([]), w: { 1: w(1, 1, 0), 2: { ...w(1, 0, 0), p: [0, 0, 0, 0, 0, 0, 0] } } }); await cerrar(page);
    const b = page.locator("#h-dificil"); await b.waitFor(); assert.equal(await b.innerText(), "¿Día difícil? Hacé solo 15 minutos"); assert.ok(await b.evaluate((x) => x.getBoundingClientRect().height >= 44)); await ancho(page); await foto(page, `${id}-dificil-1-hoy`);
    const antes = +(await page.locator("#top-racha-n").innerText());
    await b.click(); await page.locator(".dif-l li").nth(2).waitFor(); assert.equal(await page.locator(".dif-l li").count(), 3); await ancho(page); await foto(page, `${id}-dificil-2-rutina`);
    await page.locator('#s-body [data-act="dificil"]').click(); await cerrar(page);
    let d = (await datos(page)).w[2]; assert.deepEqual(d.dificil, [0, 0, 1, 0, 0, 0, 0]); assert.deepEqual(d.s, [1, 0, 0, 0], "no es un entreno"); assert.equal(+(await page.locator("#top-racha-n").innerText()), antes + 1);
    assert.equal(await b.innerText(), "Día difícil hecho. Tu racha sigue"); await foto(page, `${id}-dificil-3-hecho`);
    await b.click(); await page.locator('#s-body [data-act="dificil"]').click(); await page.waitForFunction((n) => +document.querySelector("#top-racha-n").textContent === n, antes); assert.deepEqual((await datos(page)).w[2].dificil, Array(7).fill(0), "se puede deshacer");
    // Pantalla de racha: la falta del viernes la cubrió la reserva.
    for (const tema of ["dark", "light"]) { await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema); await page.locator("#top-racha").click(); await page.locator(".rk-duo").waitFor(); assert.match(await page.locator(".rk-duo").innerText(), /Usada[\s\S]*5 feb[\s\S]*7 de 10/); assert.equal(await page.locator(".rk-d.res").count(), 1); await ancho(page); await foto(page, `${id}-reserva-${tema}`); await page.locator(".rk-cal").scrollIntoViewIfNeeded(); await foto(page, `${id}-reserva-mes-${tema}`); await page.locator("#v-racha .pf-back").click(); }
    await page.context().close();
    // En casa, los mismos 3 lugares de la rutina con sus ejercicios de casa.
    const casa = await open(size, "2027-02-10T16:00:00Z", { ...estado([]), lugar: "casa", w: { 2: w(1, 0, 0) } }); await cerrar(casa); await casa.locator("#h-dificil").click(); await casa.locator(".dif-l li").nth(2).waitFor();
    assert.deepEqual(await casa.locator(".dif-l b").allInnerTexts(), ["Sentadilla goblet con mochila o mancuerna", "Flexiones inclinadas en mesa o banco", "Remo con mancuerna o banda"]); await ancho(casa); await foto(casa, `${id}-dificil-casa`); await casa.context().close();
    // Ya entrenó, ya lo usó esta semana o es un día de descanso: no se ofrece.
    for (const [now, sem] of [["2027-02-10T16:00:00Z", w(1, 1, 0)], ["2027-02-10T16:00:00Z", { ...w(0, 0, 0), dificil: [1, 0, 0, 0, 0, 0, 0] }], ["2027-02-11T16:00:00Z", w(1, 0, 0)]]) { const p = await open(size, now, { ...estado([]), w: { 2: sem } }); await p.locator("#h-tr-title").waitFor(); assert.equal(await p.locator("#h-dificil").isVisible(), false); await p.context().close(); }
  }
  // Panel del entrenador: la sección real con respuestas ficticias.
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shot ? 2 : 1 }); page.on("pageerror", (e) => errors.push(e.message));
  const html = await readFile(path.join(root, "mapa/admin/index.html"), "utf8"), sec = html.match(/<section id="followup"[\s\S]*?<\/section>/)[0].replace(" hidden", "");
  await page.route(base + "/mapa/admin/prueba", (r) => r.fulfill({ contentType: "text/html", body: html.match(/<!doctype[\s\S]*?<\/head>/i)[0].replace(/<script[\s\S]*?<\/script>/g, "").replace(/<meta http-equiv[^>]*>/gi, "") + `<body><main data-auth="1"><section>${sec}</section></main></body></html>` }));
  await page.goto(base + "/mapa/admin/prueba");
  await page.evaluate(async () => { const { mountFollowup } = await import("/mapa/admin/followup.js"); const make = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
    window.r = { ok: true, day: 24, onTrack: 21, people: [{ name: "alumna.uno", missed: 9, more: true, lastDay: null, lastSync: "2027-02-04T15:00:00Z" }, { name: "alumno.dos", missed: 3, more: false, lastDay: 15, lastSync: "2027-02-15T15:00:00Z" }, { name: "<b>tres</b>", missed: 1, more: false, lastDay: 19, lastSync: "2027-02-23T15:00:00Z" }], withoutBackup: [{ name: "alumna.cuatro", damaged: false }] };
    window.f = mountFollowup({ admin: { getFollowup: async (g) => { window.grupo = g; if (window.falla) throw Error(); return window.r; } }, make, sesion: () => "jefe" }); await window.f.load(); });
  assert.equal(await page.locator(".fu-fila").count(), 3); assert.equal(await page.locator(".fu-fila.urgente").count(), 2); assert.match(await page.locator(".fu-fila").nth(2).innerText(), /<b>tres<\/b>[\s\S]*Le falta 1 entreno[\s\S]*Último: día 19/);
  assert.match(await page.locator(".fu-wa").first().getAttribute("href"), /^https:\/\/wa\.me\/\?text=/); await ancho(page); await foto(page, "panel-seguimiento");
  await page.locator("#followup-group").selectOption("abr27"); await page.waitForFunction(() => window.grupo === "abr27"); await page.evaluate(() => { window.falla = true; return window.f.load(); }); assert.match(await page.locator("#followup-status").innerText(), /No se pudo consultar/); assert.equal(await page.locator(".fu-fila").count(), 0);
  assert.deepEqual(errors, []); console.log("Día Difícil, reserva y seguimiento: OK");
} finally { await browser.close(); server.close(); }

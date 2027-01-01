// Vistas de Rafi según la racha, avisos de racha cortada o cuidada y festejo del podio, con identidad y datos ficticios.
// PARTE=vistas1, vistas2, momentos o podio corre solo esa parte.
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
async function open(size, now, state, { avisos = null, quieto = false, tabla = () => null } = {}) {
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
    if (url.pathname === '/v1/ranking/consent') return route.fulfill({ headers, json: { ok: true, consent: true, displayName: 'Atleta' } });
    if (url.pathname === '/v1/reto90/eps/ranking' && tabla()) return route.fulfill({ headers, json: tabla() });
    return route.fulfill({ headers, json: { ok: true, enabled: false, rows: [], profile: null, posts: [], seen: true } });
  });
  await page.addInitScript(([k, s, a]) => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem(k, JSON.stringify(s)); if (a) localStorage.setItem("elesfit-streak-cel:elesfit-90-staging:test-user:ELESFIT_90:avisos", JSON.stringify(a)); }, [KEY, state, avisos]);
  await entrar(page); return page;
}
async function entrar(page) { await page.goto(base + "/mapa/"); await page.waitForFunction(() => document.body.classList.contains("authorized")); }
const guardado = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).regalos, KEY);
const ap = (page) => page.locator("dialog.rg-ap[open]");
const cabe = (page, sel, alto = 44) => page.locator(sel).evaluateAll((l, alto) => l.every((x) => { const r = x.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.height >= alto; }), alto);
async function foto(page, id) { if (shot) await page.screenshot({ path: path.join(shot, `${id}.png`) }); }
const AVISOS = { day: "2027-02-15", badges: [], badgeDay: "2027-02-15", celDay: "2027-02-15", cofres: [7, 30, 60, 90], regalos: [] };
const cofres = { abiertos: [7, 30, 60, 90], marco: null, fondo: null, titulo: null };
const ancho = async (page, que) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${que}: entra a lo ancho`);
const tinta = (page, sel) => page.locator(sel).evaluate((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 200; return n; });
async function limpiar(page) { await page.waitForTimeout(1500); for (let i = 0; i < 5; i++) { const b = page.locator("#sc-continue:visible"); if (!await b.count()) break; await b.click(); await page.waitForTimeout(400); } }
const P = (x) => !PARTE || PARTE === x;
// 100 %: entrenos lun, mié, vie. `mia` retoca la última semana.
const mia = (w, x = {}, g = {}) => { const e = estado(w, { cofres, regalos: { abiertos: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], podio: [], diasPodio: [], puesto: null, ...g } }); Object.assign(e.w[w.length], x); return e; };
const CERO = { p: Array(7).fill(0), h: Array(7).fill(0) };
const TODOS = Array.from({ length: 12 }, (_, i) => i + 1);
const CASOS = [
  ["dormida", "2027-02-01T12:00:00Z", mia([0], CERO)], ["manana", "2027-02-10T12:00:00Z", mia([4, 1], { p: [9500, 9500, 0, 0, 0, 0, 0] })], ["tarde", "2027-02-10T17:00:00Z", mia([4, 1], { p: [9500, 9500, 0, 0, 0, 0, 0] })], ["peligro", "2027-02-10T22:00:00Z", mia([4, 1])], ["ultima", "2027-02-11T01:00:00Z", mia([4, 1])],
  ["hecho", "2027-02-10T22:00:00Z", mia([4, 2])], ["sumado", "2027-02-09T17:00:00Z", mia([4, 1])], ["descanso", "2027-02-09T17:00:00Z", mia([4, 1], { p: [9500, 0, 0, 0, 0, 0, 0] }, { puesto: "auriculares" })], ["escudo", "2027-02-09T16:00:00Z", mia([4, 0], CERO)], ["cortada", "2027-02-12T16:00:00Z", mia([4, 0], CERO, { puesto: "gorro" })],
  ["hito", "2027-02-07T17:00:00Z", mia([4], {}, { puesto: "vincha" })], ["cofre", "2027-03-01T17:00:00Z", mia([4, 4, 4, 4, 1])], ["azul", "2027-03-10T22:00:00Z", mia([4, 4, 4, 4, 4, 1], {}, { puesto: "gorra" })], ["final", "2027-05-05T16:00:00Z", mia(Array(13).fill(4))]];
try {
  for (const [id, now, st] of CASOS.filter((_, i) => P(i < 7 ? "vistas1" : "vistas2"))) {
    const size = CASOS.findIndex((x) => x[0] === id) % 2 ? [390, 844] : [360, 640];
    const page = await open(size, now, st, { avisos: { ...AVISOS, graduado: true, cierre: 13, streak: 0, celDay: null, badges: null } });
    // Sin la cola de festejos: acá solo se mira Mi racha.
    await limpiar(page); for (let i = 0; i < 4 && await page.locator("dialog[open]").count(); i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(300); } await limpiar(page);
    await page.locator("#top-racha").click(); const hero = page.locator(".rk-hero"); await hero.waitFor(); const espera = id === "azul" ? "peligro" : id; assert.equal(await hero.getAttribute("data-vista-id"), espera, `${id}: ${await hero.innerText()}`);
    await ancho(page, id); assert.ok((await hero.boundingBox()).height <= 158, `${id}: ${(await hero.boundingBox()).height}`);
    const frase = page.locator(".vr-frase"), antes = await frase.innerText(); assert.ok(antes.length > 5);
    if (id !== "hecho") { await page.locator("[data-vista-rafi]").click(); assert.notEqual(await frase.innerText(), antes, "al tocarlo dice otra cosa"); await page.waitForTimeout(700); assert.ok(await page.locator("[data-vista-rafi] img").first().evaluate((x) => x.complete && x.naturalWidth > 0)); } else await page.locator(".rk-raf canvas").waitFor();
    assert.ok(await hero.evaluate((h) => { const a = h.querySelector("div").getBoundingClientRect(), b = (h.querySelector(".vr-rafi,.rk-raf")).getBoundingClientRect(); return a.right <= b.left + 30; }), `${id}: el texto no pisa a Rafi`);
    await page.waitForTimeout(500); if (shot) await hero.screenshot({ path: path.join(shot, `v-${id}.png`) }); if (id === "ultima") await foto(page, "v-pantalla"); await page.context().close();
  }
  if (P("momentos")) for (const [id, now, st, seen, titulo] of [["cortada", "2027-02-12T16:00:00Z", mia([4, 0], CERO), { streak: 7, escudo: null }, /7 días se apagó/], ["escudo", "2027-02-09T16:00:00Z", mia([4, 0], CERO), { streak: 7, escudo: null }, /Escudo cuidó la racha/]]) for (const size of [[360, 640], [390, 844]]) {
    const page = await open(size, now, st, { avisos: { ...AVISOS, regalos: TODOS, badges: ["ent-0", "rac-0", "pas-0", "hab-0", "fas-0", "ctl-0"], cierre: 1, ...seen } }), m = page.locator("dialog.vr-momento[open]"); await m.waitFor({ timeout: 15000 });
    assert.match(await m.innerText(), titulo); assert.ok(await cabe(page, "dialog.vr-momento .sc-go,dialog.vr-momento .bc-all")); assert.ok(await m.evaluate((e) => { const r = e.querySelector(".bc-all").getBoundingClientRect(), a = e.querySelector(".vr-rafi").getBoundingClientRect(), t = e.querySelector("h2").getBoundingClientRect(); return r.bottom <= innerHeight && a.top >= 0 && a.bottom <= t.top + 4; }), "entra sin desplazar"); await page.waitForTimeout(600); await foto(page, `m-${id}-${size[0]}`);
    await m.locator('[data-vr="ir"]').click(); await page.locator("#sheet.on").waitFor(); await entrar(page); await page.waitForTimeout(2500); assert.equal(await m.count(), 0, "una sola vez"); await page.context().close();
  }
  if (P("podio")) for (const size of [[360, 640], [390, 844]]) {
    let t = null; const nombres = ["Ana", "Beto", "Atleta", "Dani", "Eli"], hacer = (dia, rank) => { const o = nombres.filter((x) => x !== "Atleta"); o.splice(rank - 1, 0, "Atleta"); return { ok: true, provisional: true, throughDay: dia, mine: null, rows: o.map((name, i) => ({ name, rank: i + 1, total: 900 - i * 40, me: name === "Atleta" })) }; };
    const st = mia([4, 4, 1]); st.rankingConsent = true; t = hacer(14, 4); const page = await open(size, "2027-02-15T16:00:00Z", st, { avisos: { ...AVISOS, regalos: TODOS }, tabla: () => t });
    await limpiar(page); await page.waitForTimeout(1500); assert.equal(await ap(page).count(), 0, "cuarto puesto: sin festejo"); const otro = async () => { await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.endsWith(":podio")) localStorage.removeItem(k); }); await entrar(page); };
    t = hacer(15, 2); await otro(); await ap(page).waitFor({ timeout: 15000 }); assert.equal(await ap(page).locator("h2").innerText(), "¡Estás en el podio!"); await ap(page).locator('[data-rg="abrir"]').click(); await ap(page).locator('[data-rg="usar"]').waitFor(); await page.waitForTimeout(1300); await foto(page, `p-${size[0]}-1-entra`);
    assert.match(await ap(page).innerText(), /Puesto 2[\s\S]*Posición provisional/); assert.ok(await cabe(page, "dialog.rg-ap .rg-acts button")); { const m = await ap(page).evaluate((e) => { const r = (q) => e.querySelector(q).getBoundingClientRect(); return { abajo: r(".rg-acts").bottom, alto: innerHeight, rafi: r(".rg-rafi").top, texto: r(".rg-sub").bottom }; }); assert.ok(m.abajo <= m.alto && m.rafi >= m.texto - 30, JSON.stringify(m)); } await ap(page).locator('[data-rg="usar"]').click(); assert.equal((await guardado(page)).puesto, "laurel");
    t = hacer(16, 1); await otro(); await page.locator("#toast.on", { hasText: "Subiste al puesto 1" }).waitFor(); assert.equal(await ap(page).count(), 0);
    await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.regalos.diasPodio = [15, 16, 17, 18, 19, 20]; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
    t = hacer(21, 1); await otro(); await ap(page).waitFor({ timeout: 15000 }); assert.equal(await ap(page).locator("h2").innerText(), "¡7 días en el podio!"); await ap(page).locator('[data-rg="abrir"]').click(); await ap(page).locator('[data-rg="usar"]').waitFor(); await page.waitForTimeout(1300); await foto(page, `p-${size[0]}-2-corona`); await ap(page).locator('[data-rg="usar"]').click();
    await page.locator('.nav [data-v="reto"]').click(); await page.locator(".rg-tira").waitFor(); assert.match(await page.locator(".rg-tira").innerText(), /7 días entre los tres primeros/); await ancho(page, "ranking"); await page.waitForTimeout(700); await foto(page, `p-${size[0]}-3-tabla`);
    await page.locator(".rg-tira").click(); await page.locator('dialog.rg-ropero [data-id="corona"].mio').waitFor(); await page.locator("dialog.rg-ropero .btn").click();
    t = hacer(22, 5); await otro(); await page.waitForTimeout(2500); assert.equal(await ap(page).count(), 0); assert.equal((await guardado(page)).lugar, null); assert.deepEqual((await guardado(page)).podio, ["laurel", "corona"], "lo ganado queda"); await page.context().close();
  }
  assert.deepEqual(errors, []); console.log("Vistas y podio: OK");
} finally { await browser.close(); server.close(); }

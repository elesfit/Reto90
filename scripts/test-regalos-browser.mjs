// Regalo semanal, accesorios de Rafi y paradas intermedias del mapa, en la app real con identidad y datos ficticios.
// PARTE=360 o 390 corre solo ese tamaño.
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
const guardado = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).regalos, KEY);
const ap = (page) => page.locator("dialog.rg-ap[open]");
const cabe = (page, sel, alto = 44) => page.locator(sel).evaluateAll((l, alto) => l.every((x) => { const r = x.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.height >= alto; }), alto);
async function foto(page, id) { if (shot) await page.screenshot({ path: path.join(shot, `${id}.png`) }); }
const AVISOS = { day: "2027-02-15", badges: [], badgeDay: "2027-02-15", celDay: "2027-02-15", cofres: [7, 30, 60, 90], regalos: [] };
const cofres = { abiertos: [7, 30, 60, 90], marco: null, fondo: null, titulo: null };
const ancho = async (page, que) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${que}: entra a lo ancho`);
const tinta = (page, sel) => page.locator(sel).evaluate((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 200; return n; });
async function limpiar(page) { await page.waitForTimeout(1500); for (let i = 0; i < 5; i++) { const b = page.locator("#sc-continue:visible"); if (!await b.count()) break; await b.click(); await page.waitForTimeout(400); } }
try {
  for (const size of [[360, 640], [390, 844]].filter((s) => !PARTE || PARTE === String(s[0]))) {
    const id = size.join("x");
    // Semana 2 recién completa (la 1 ya estaba abierta): la apertura sale sola.
    const st = estado([4, 4, 1], { cofres, regalos: { abiertos: [1], podio: [], diasPodio: [], puesto: null } }); st.c = {}; 
    let page = await open(size, "2027-02-15T16:00:00Z", st, { avisos: AVISOS });
    await ap(page).waitFor({ timeout: 15000 }); assert.equal(await ap(page).locator("h2").innerText(), "¡Semana 2 completa!"); await page.waitForTimeout(500); await foto(page, `${id}-1-caja`);
    assert.deepEqual((await guardado(page)).abiertos, [1]); await ap(page).locator(".rg-caja").click(); await page.waitForTimeout(900); await foto(page, `${id}-2-salta`);
    assert.deepEqual((await guardado(page)).abiertos, [1, 2], "se guarda al tocar"); await ap(page).locator('[data-rg="usar"]').waitFor(); await page.waitForTimeout(1300); await foto(page, `${id}-3-rafi`);
    assert.equal(await ap(page).locator("h2").innerText(), "Gorra de entrenar"); assert.ok(await cabe(page, "dialog.rg-ap .rg-acts button")); assert.ok(await ap(page).evaluate((e) => [...e.querySelectorAll("h2,.rg-rafi,.rg-acts")].every((x) => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })), "entra sin desplazar");
    assert.equal(await ap(page).locator(".rg-prenda").getAttribute("src"), "assets/regalos/gorra.webp"); assert.equal(await ap(page).locator(".rg-rafi canvas").count(), 0, "sale solo la prenda, sin Rafi");
    await ap(page).locator('[data-rg="usar"]').click(); assert.equal((await guardado(page)).puesto, "gorra");
    // El aviso lleva la cara de Rafi y los paneles se pueden pedir desde cualquier archivo.
    assert.equal(await page.locator("#toast.on img").count(), 1); assert.match(await page.locator("#toast").innerText(), /Rafi ya lo lleva puesto/); await limpiar(page);
    await page.evaluate(() => ElesfitMotion.achievement({ title: "Logro de prueba", subtitle: "Con corona", outfit: "corona" })); const lg = page.locator("dialog.fs-logro[open]"); await lg.waitFor(); assert.match(await lg.innerText(), /Logro de prueba[\s\S]*Con corona/i);
    assert.equal(await lg.locator(".fs-brasas").count(), 1); assert.equal(await lg.locator('.rg-puesto[data-puesto="corona"]').count(), 1, "Rafi lleva la corona"); await page.waitForTimeout(1200); await ancho(page, "logro"); await lg.locator(".sc-go").click(); assert.equal(await lg.count(), 0);
    await entrar(page); await limpiar(page); assert.equal(await ap(page).count(), 0, "no se repite");
    // Hoy: la caja al final de la semana y qué falta.
    await page.locator('.nav [data-v="inicio"]').click(); const celda = page.locator("#v-inicio .v2-regalo"); assert.match(await celda.innerText(), /^3\/5$/); assert.ok(await page.locator("#top-racha .rg-puesto").count(), "la llama de arriba lleva la gorra"); await ancho(page, "hoy");
    assert.ok(await page.locator(".v2-days").evaluate((d) => { const r = [...d.children].map((x) => x.getBoundingClientRect()); return r.length === 8 && r.every((x, i) => Math.abs(x.top - r[0].top) < 3 && (!i || x.left >= r[i - 1].right - 1)); }), "ocho en fila sin pisarse");
    for (const tema of ["dark", "light"]) {
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema); await page.locator('.nav [data-v="inicio"]').click(); await page.waitForTimeout(400); await foto(page, `${id}-4-hoy-${tema}`);
      await celda.click(); const av = page.locator("dialog.rg-aviso[open]"); await av.waitFor(); assert.match(await av.innerText(), /Regalo de la semana 3[\s\S]*Entreno 2/); assert.ok(await cabe(page, "dialog.rg-aviso button")); await foto(page, `${id}-5-falta-${tema}`);
      await av.locator('[data-rg="ver"]').click(); const ro = page.locator("dialog.rg-ropero[open]"); await ro.waitFor(); assert.equal(await ro.locator(".mio").count(), 2); assert.equal(await ro.locator(".falta").count(), 12); await page.waitForTimeout(600); await foto(page, `${id}-6-ropero-${tema}`);
      assert.ok(await ro.evaluate((e) => e.scrollWidth <= e.clientWidth)); await ro.locator('[data-n="9"]').click(); assert.match(await ro.locator(".cf-nota").innerText(), /semana 9/); await ro.locator('[data-id="corona"]').click(); assert.match(await ro.locator(".cf-nota").innerText(), /7 días en el podio/); assert.equal((await guardado(page)).puesto, "gorra");
      await ro.locator('[data-n="1"]').click(); assert.equal((await guardado(page)).puesto, "vincha"); await ro.locator('[data-n="1"]').click(); assert.equal((await guardado(page)).puesto, null); await ro.locator('[data-n="2"]').click(); await ro.locator(".btn").click();
      await page.locator("#top-racha").click(); await page.locator(".rk-ropero").waitFor(); assert.match(await page.locator(".rk-ropero").innerText(), /2 de 14/); await ancho(page, "racha"); await page.waitForTimeout(900); await foto(page, `${id}-7-racha-${tema}`); await page.locator("#v-racha .pf-back").click();
    }
    // Mapa: entre una semana y otra, entrenos, regalo y Rafi.
    await page.locator('.nav [data-v="reto"]').click(); await page.locator('[data-reto="mapa"]').click(); await page.locator(".cam-sem.hoy").waitFor(); await page.waitForTimeout(3500); await foto(page, `${id}-8-mapa`); await ancho(page, "mapa");
    assert.equal(await page.locator(".cam-nodo.entrenos").count(), 12); assert.equal(await page.locator(".cam-nodo.regalo").count(), 12); assert.equal(await page.locator('[data-parada="3"] b').innerText(), "1/3"); assert.equal(await page.locator(".cam-nodo.regalo.abierto").count(), 2); assert.equal(await page.locator(".cam-rafi.dormida").count(), 6);
    const pisados = await page.evaluate(() => { const caja = (x) => x.getBoundingClientRect(), l = [...document.querySelectorAll(".cam-sem,.cam-nodo,.cam-rafi,.cam-ficha,.cam-jefe,.cam-fase h3")].map((x) => [x.className + (x.dataset.w || x.dataset.parada || x.dataset.regalo || x.dataset.tocar || ""), caja(x)]), m = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const [a, r] = l[i], [b, t] = l[j], w = Math.min(r.right, t.right) - Math.max(r.left, t.left), h = Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top); if (w > 4 && h > 4 && (/nodo|rafi/.test(a) || /nodo|rafi/.test(b))) m.push(`${a} / ${b} ${w | 0}x${h | 0}`); } for (const t of document.querySelectorAll(".cam-txt")) { const g = document.createRange(); g.selectNodeContents(t); const r = g.getBoundingClientRect(); for (const [a, c] of l) if (/nodo|rafi/.test(a)) { const w = Math.min(r.right, c.right) - Math.max(r.left, c.left), h = Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top); if (w > 4 && h > 4) m.push(`texto ${t.textContent.slice(0, 9)} / ${a} ${w | 0}x${h | 0}`); } } return m; }); assert.deepEqual(pisados, [], "nada encimado en el mapa");
    await page.locator('.cam-rafi[data-rafi="contenta"]').first().click(); assert.ok(await page.locator(".cam-globo").isVisible()); await page.locator('[data-parada="3"]').click(); await page.locator('#sheet.on[data-mode="week"]').waitFor(); await page.keyboard.press("Escape"); if (await page.locator("#sheet.on").count()) await page.locator("#s-close").click();
    await page.locator('.cam-nodo[data-regalo="3"]').click(); await page.locator("dialog.rg-aviso[open]").waitFor(); await page.keyboard.press("Escape"); assert.equal(await page.locator("dialog.rg-aviso").count(), 0);
    if (shot) { await page.locator("#path").screenshot({ path: path.join(shot, `${id}-9-mapa-entero.png`) }); }
    await page.context().close();
    // Movimiento reducido: Rafi lleva el accesorio sobre la foto y la semana cerrada a medias no reprocha.
    const q = estado([4, 1, 4], { cofres, regalos: { abiertos: [1], podio: [], diasPodio: [], puesto: "vincha" } }); page = await open(size, "2027-02-16T16:00:00Z", q, { quieto: true, avisos: { ...AVISOS, regalos: [1, 2, 3] } }); await limpiar(page);
    await page.locator("#top-racha").click(); await page.locator(".rk-hero .vr-rafi .rg-puesto").waitFor(); await page.waitForTimeout(500); assert.ok(await page.locator(".rk-hero .vr-rafi .rg-puesto").evaluate((x) => x.dataset.puesto === "vincha" && "listo" in x.dataset && getComputedStyle(x.previousElementSibling).visibility === "hidden"), "en Mi racha también lleva el accesorio"); await foto(page, `${id}-10-quieto`); await page.context().close();
  }
  assert.deepEqual(errors, []); console.log("Regalos: OK");
} finally { await browser.close(); server.close(); }

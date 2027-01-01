// Cofres de racha y premios del perfil, en la app real con identidad y datos ficticios.
// PARTE=360, 390 o final corre solo esa parte, para lanzarlas a la vez.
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
// «porMandar» solo dice que la comunidad todavía no confirmó lo elegido: no es parte del premio.
const guardado = (page) => page.evaluate((k) => { const { porMandar, ...c } = JSON.parse(localStorage.getItem(k)).cofres; return c; }, KEY);
const cer = (page) => page.locator("dialog.cf-cer[open]");
const cabe = (page, sel, alto = 44) => page.locator(sel).evaluateAll((l, alto) => l.every((x) => { const r = x.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.height >= alto; }), alto);
async function foto(page, id) { if (shot) await page.screenshot({ path: path.join(shot, `${id}.png`) }); }
try {
  for (const size of [[360, 640], [390, 844]].filter((s) => !PARTE || PARTE === String(s[0]))) {
    const id = size.join("x");
    // Dos metas superadas antes de esta versión: se abren en fila y después sale la insignia.
    let page = await open(size, "2027-03-16T16:00:00Z", estado([4, 4, 4, 4, 4, 4, 4]));
    await cer(page).waitFor({ timeout: 15000 }); assert.equal(await cer(page).locator("h2").innerText(), "7 días de racha"); assert.equal(await page.locator(".streak-cel").count(), 0, "de a una ventana");
    await page.waitForTimeout(900); await foto(page, `${id}-1-cerrado`);
    await cer(page).locator(".cf-caja").click(); await page.waitForTimeout(700); await foto(page, `${id}-2-abriendo`);
    await cer(page).locator('[data-cf="usar"]').waitFor(); await page.waitForTimeout(900); await foto(page, `${id}-3-premios`);
    assert.deepEqual(await guardado(page), { abiertos: [7], marco: null, fondo: null, titulo: null }, "abrir no cambia el perfil");
    assert.ok(await cabe(page, "dialog.cf-cer .cf-acts button")); assert.ok(await cer(page).evaluate((e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight + 1), "entra sin desplazar");
    await cer(page).locator('[data-cf="despues"]').click();
    await page.waitForFunction(() => document.querySelector("dialog.cf-cer h2")?.textContent === "30 días de racha"); await cer(page).locator('[data-cf="abrir"]').click(); await cer(page).locator('[data-cf="compartir"]').waitFor();
    await cer(page).locator('[data-cf="usar"]').click(); assert.deepEqual(await guardado(page), { abiertos: [7, 30], marco: 30, fondo: 30, titulo: 30 });
    await page.locator(".badge-cel").waitFor(); assert.equal(await cer(page).count(), 0); await page.locator("#sc-continue").click();
    await entrar(page); await page.waitForTimeout(2500); assert.equal(await page.locator("dialog.cf-cer,.streak-cel").count(), 0, "no se repite");
    // Otra insignia el mismo día: aviso chico, sin ventana.
    await page.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.endsWith(":avisos")), a = JSON.parse(localStorage.getItem(k)); a.badges.pop(); localStorage.setItem(k, JSON.stringify(a)); });
    await entrar(page); await page.locator("#toast.on", { hasText: "Nueva insignia:" }).waitFor(); assert.equal(await page.locator(".streak-cel").count(), 0);
    // Perfil propio y editor, en los dos temas.
    for (const tema of ["dark", "light"]) {
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema);
      await page.locator("#me-btn").click(); await page.locator("#pf-premios .cf-marco").waitFor(); await page.waitForTimeout(500); assert.equal(await page.locator("#pf-premios .cf-titulo").innerText(), "Imparable"); await foto(page, `${id}-4-perfil-${tema}`);
      await page.locator("#pf-premios [data-premios]").click(); await page.locator("dialog.cf-elegir[open]").waitFor(); await page.waitForTimeout(500); await foto(page, `${id}-5-elegir-${tema}`);
      assert.ok(await page.locator("dialog.cf-elegir").evaluate((e) => e.scrollWidth <= e.clientWidth)); assert.ok(await cabe(page, "dialog.cf-elegir button"));
      assert.ok(await page.locator("dialog.cf-elegir").evaluate((e) => { const l = () => { const r = e.querySelector(".cf-fijo .btn").getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight; }, arriba = l(); e.scrollTop = 9999; const abajo = l(); e.scrollTop = 0; return arriba && abajo && e.querySelector(".cf-vista").offsetHeight === 144; }), "«Listo» siempre a la vista y vista previa de 144 px");
      const antes = await guardado(page); await page.locator('[data-pieza="marco"][data-dias="90"]').click({ force: true }); assert.match(await page.locator(".cf-nota").innerText(), /Se gana a los 90 días de racha/); assert.deepEqual(await guardado(page), antes);
      await page.locator('[data-pieza="marco"][data-dias="7"]').click(); await page.locator('[data-pieza="titulo"][data-dias=""]').click(); assert.deepEqual(await guardado(page), { abiertos: [7, 30], marco: 7, fondo: 30, titulo: null });
      await page.locator('[data-pieza="marco"][data-dias="30"]').click(); await page.locator('[data-pieza="titulo"][data-dias="30"]').click(); await page.locator("dialog.cf-elegir .btn").click(); assert.equal(await page.locator("dialog.cf-elegir").count(), 0);
      await page.locator("#top-racha").click(); await page.locator(".rk-r.cf-abierto").first().waitFor(); await page.waitForTimeout(300); assert.equal(await page.locator(".rk-r.cf-abierto").count(), 2);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await page.locator(".rk-track").scrollIntoViewIfNeeded(); await foto(page, `${id}-6-racha-${tema}`);
    }
    await page.context().close();
    // Racha cortada, movimiento reducido y cierre sin abrir: queda esperando, con aviso en la cabecera.
    page = await open(size, "2027-03-02T16:00:00Z", estado([4, 4, 0, 1, 1]), { quieto: true });
    await cer(page).waitFor({ timeout: 15000 }); await cer(page).locator(".cf-x").click(); await page.locator(".badge-cel").waitFor(); await page.locator("#sc-continue").click();
    await page.locator("#top-racha.cf-hay").waitFor(); assert.match(await page.locator("#top-racha").getAttribute("aria-label"), /Tenés un cofre para abrir/);
    await page.locator("#top-racha").click(); await page.locator(".rk-r.cf-listo").waitFor(); assert.ok(+(await page.locator(".rk-hero b").innerText()) < 7, "la racha actual se cortó"); await page.locator(".rk-track").scrollIntoViewIfNeeded(); await foto(page, `${id}-7-esperando`);
    await page.locator(".rk-r.cf-listo").click(); await cer(page).locator('[data-cf="abrir"]').click(); await cer(page).locator('[data-cf="despues"]').click();
    await page.locator(".rk-r.cf-abierto").waitFor(); assert.equal(await page.locator("#top-racha.cf-hay").count(), 0); await page.context().close();
  }
  if (!PARTE || PARTE === "final") {
    // Reto terminado: ya no se guarda avance, pero el cofre de 90 se abre y se usa.
    const page = await open([390, 844], "2027-05-05T16:00:00Z", estado(Array(13).fill(4), { cofres: { abiertos: [7, 30, 60], marco: 7, fondo: null, titulo: null } }));
    await page.locator('dialog.gr [data-ci="seguir"]').click({ timeout: 15000 });
    await cer(page).waitFor({ timeout: 15000 }); assert.equal(await cer(page).locator("h2").innerText(), "90 días de racha"); await cer(page).locator('[data-cf="abrir"]').click(); await cer(page).locator('[data-cf="usar"]').click();
    assert.deepEqual(await guardado(page), { abiertos: [7, 30, 60, 90], marco: 90, fondo: 90, titulo: 90 }); await page.locator(".badge-cel #sc-continue").click();
    await page.locator("#me-btn").click(); await page.locator("#pf-premios .cf-brillo").waitFor(); await page.waitForTimeout(3600); await foto(page, "390x844-8-leyenda");
    await page.locator("#pf-premios [data-premios]").click(); await page.locator('[data-pieza="marco"][data-dias=""]').click(); assert.equal((await guardado(page)).marco, null); await page.locator("dialog.cf-elegir .btn").click();
  }
  if (!PARTE || PARTE === "estados") {
    // Cómo se ve la racha: en peligro, cuidada por el Escudo y con el color de cada etapa.
    const cofres = { abiertos: [7, 30, 60, 90], marco: null, fondo: null, titulo: null }, mia = (w, x = {}) => { const e = estado(w, { cofres }); Object.assign(e.w[w.length], x); return e; };
    for (const [id, now, st, esperado, color, size] of [
      ["peligro", "2027-02-10T22:00:00Z", mia([4, 1]), "peligro", "", [360, 640]], ["tarde", "2027-02-10T16:00:00Z", mia([4, 1]), "encendida", "", [360, 640]],
      ["escudo", "2027-02-09T16:00:00Z", mia([4, 0], { p: Array(7).fill(0) }), "escudo", "", [360, 640]], ["cortada", "2027-02-12T16:00:00Z", mia([4, 0], { p: Array(7).fill(0) }), "apagada", "", [390, 844]],
      ["azul", "2027-03-08T16:00:00Z", mia(Array(6).fill(4)), "encendida", "azul", [390, 844]], ["violeta", "2027-04-07T16:00:00Z", mia(Array(10).fill(4)), "encendida", "violeta", [390, 844]], ["galaxia", "2027-05-01T16:00:00Z", mia(Array(13).fill(4)), "encendida", "galaxia", [390, 844]]]) {
      const page = await open(size, now, st); await page.waitForTimeout(1200);
      if (id === "galaxia") { await page.locator("dialog.gr[open]").waitFor({ timeout: 9000 }); await page.locator('dialog.gr [data-ci="seguir"]').click(); }
      if (await page.locator(".badge-cel").waitFor({ timeout: 6000 }).then(() => true, () => false)) await page.locator("#sc-continue").click();
      for (const tema of ["dark", "light"]) {
        await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema); await page.locator("#top-racha").click(); await page.locator(".rk-hero").waitFor();
        assert.equal(await page.locator(".rk-hero").getAttribute("data-racha"), esperado, id); assert.equal(await page.locator(".rk-hero").getAttribute("data-color"), color, id); assert.equal(await page.locator("#top-racha").getAttribute("data-racha"), esperado);
        assert.equal(await page.locator(".rk-aviso").count(), ["peligro", "escudo"].includes(id) ? 1 : 0); assert.equal(await page.locator(".rk-hielo").count(), +(id === "escudo"));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id}: entra a lo ancho`); assert.ok(await cabe(page, ".rk-aviso button"));
        await page.waitForTimeout(900); await foto(page, `racha-${id}-${tema}`); await page.locator("#v-racha .pf-back").click();
      }
      if (id === "peligro") { await page.locator("#top-racha").click(); await page.locator('[data-racha-ir="dificil"]').click(); await page.locator('#sheet.on[data-mode="dificil"]').waitFor(); }
      await page.context().close();
    }
  }
  if (!PARTE || PARTE === "pantallas") for (const size of [[360, 640], [390, 844]]) {
    // Hoy, Todo, Logros y calendario: datos reales de la semana y nada cortado.
    const st = estado([4, 0, 4, 2], { cofres: { abiertos: [7], marco: null, fondo: null, titulo: null } }); Object.assign(st.w[4], { p: [9500, 9500, 6400, 0, 0, 0, 0], h: [1, 1, 0, 0, 0, 0, 0] });
    const page = await open(size, "2027-02-24T16:00:00Z", st), ancho = async (que) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), que); await page.waitForTimeout(1500);
    if (await page.locator(".badge-cel").waitFor({ timeout: 5000 }).then(() => true, () => false)) await page.locator("#sc-continue").click();
    assert.match(await page.locator("#h-steps").innerText(), /6\.400[\s\S]*Faltan 600/); await page.locator("#h-food-btn").click(); await page.waitForFunction(() => document.querySelector("#h-food-btn").getAttribute("aria-pressed") === "true");
    await page.locator("#prox-cofre").click(); await page.locator("#v-racha.on .rk-cal").waitFor(); assert.equal(await page.locator(".rk-d:not(.res) img").count(), 0, "el escudo sale solo en los días que cuidó"); assert.match(await page.locator(".dd").innerText(), /^Hoy[\s\S]*Entrenaste[\s\S]*Comida cumplida/);
    await page.locator('[data-rk-dia="7"]').click(); assert.equal(await page.locator('[data-rk-dia="7"]').getAttribute("aria-pressed"), "true"); assert.match(await page.locator(".dd").innerText(), /Lunes 8 de febrero[\s\S]*Escudo/); assert.ok(await cabe(page, "button.rk-d,.dd button")); await ancho("racha");
    await page.locator("[data-rk-abrir]").click(); await page.locator('#sheet.on[data-mode="day"]').waitFor(); await page.locator("#sheet .day-ok").click(); await page.locator("#sheet.on").waitFor({ state: "detached" }).catch(() => {});
    await page.locator('.nav [data-v="inicio"]').click(); await page.locator('.hoy-todo').click(); await page.locator("#v-todo.on").waitFor(); assert.match(await page.locator("#todo-yo").innerText(), /Atleta de prueba[\s\S]*Día 24 de 90/); assert.ok(await page.locator(".todo > *").evaluateAll((l) => l.length === 10 && l.every((x) => x.offsetHeight >= 90))); await ancho("todo");
    await page.locator('.todo [data-go="insignias"]').click(); await page.locator(".lg-c").first().waitFor(); assert.equal(await page.locator(".lg-c").count(), 24); await page.locator('[data-logros="pas"]').click(); assert.equal(await page.locator(".lg-c").count(), 4); assert.ok(await cabe(page, '.lg-chips [aria-pressed="true"]', 40)); await ancho("logros");
    await page.context().close();
  }
  assert.deepEqual(errors, []); console.log("Cofres: OK");
} finally { await browser.close(); server.close(); }

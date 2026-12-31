// Elegir los días de entreno, entrenar un día de descanso y ver el descanso en Hoy. Datos ficticios.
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
const semana = (n = 4) => ({ s: [0, 1, 2, 3].map((i) => +(i < n)), p: Array(7).fill(12000), h: Array(7).fill(1), ci: 1 });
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
async function foto(page, id) { if (shot) await page.screenshot({ path: path.join(shot, `${id}.png`) }); }
const guardado = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const saltear = async (page) => { if (await page.locator(".badge-cel").waitFor({ timeout: 5000 }).then(() => true, () => false)) await page.locator("#sc-continue").click(); };
const VISTO = { cierre: 3, streak: 99, badgeDay: null, cofres: [7, 30, 60, 90], celDay: null, celStreak: 99, badges: [] };
const abrirDias = async (page) => { await page.locator("#me-btn").click(); await page.locator("#pf-dias").evaluate((x) => { for (let d = x.closest("details"); d; d = d.parentElement.closest("details")) d.open = true; }); await page.locator("#pf-dias").scrollIntoViewIfNeeded(); };
const cero = () => ({ s: [0, 0, 0, 0], p: Array(7).fill(0), h: Array(7).fill(0), ci: 0 });
try {
  // Martes 9/2, semana 2: descanso para quien usa lunes, miércoles y viernes.
  const base2 = estado([4]); base2.w[2] = { ...cero(), s: [1, 0, 0, 0] };
  let page = await open([360, 640], "2027-02-09T14:00:00Z", base2, { avisos: VISTO }); await saltear(page);
  const hoy = page.locator("#go-week"); assert.equal(await hoy.getAttribute("data-dia"), "descanso");
  assert.match(await hoy.innerText(), /Hoy toca descansar[\s\S]*Próximo entreno: miércoles[\s\S]*Quiero entrenar igual/i); await foto(page, "dias-descanso");
  // Quiere entrenar igual: la sesión se abre y se puede marcar.
  await hoy.locator(".week-action").click(); await page.locator("#player.on [data-pl=\"ok\"]").waitFor(); await foto(page, "dias-entrenando");
  await page.locator("#player [data-pl=\"ok\"]").click();
  await page.waitForFunction(([k]) => JSON.parse(localStorage.getItem(k)).w[2].sd?.[1] === 1, [KEY]);
  await page.locator("#player [data-pl=\"skip\"]").click(); await page.locator("#player [data-pl=\"close\"]").first().click(); await page.locator("#player.on").waitFor({ state: "detached" });
  assert.equal(await page.locator("#s-body [data-dia]").inputValue(), "1", "anotó el día de hoy"); assert.equal(await page.locator("#s-body .tr-ses").getAttribute("data-editable"), "1"); await foto(page, "dias-sesion");
  // Se puede corregir el día, nunca a uno que no llegó.
  assert.deepEqual(await page.locator("#s-body [data-dia] option").allInnerTexts(), ["Lunes", "Hoy, martes"]);
  await page.context().close();
  // Ya entrenó hoy: no le ofrece empezar de nuevo, y el miércoles adelantado no cuenta como falta.
  const hecho = estado([4]); hecho.w[2] = { ...cero(), s: [1, 1, 0, 0], sd: [0, 1, null, null] };
  page = await open([390, 844], "2027-02-09T22:00:00Z", hecho, { avisos: VISTO }); await saltear(page);
  assert.equal(await page.locator("#go-week").getAttribute("data-dia"), "hecho"); assert.match(await page.locator("#go-week").innerText(), /Ya entrenaste hoy[\s\S]*Próximo entreno: viernes/); assert.doesNotMatch(await page.locator("#go-week").innerText(), /Empezar/i); await foto(page, "dias-hecho"); await page.context().close();
  page = await open([390, 844], "2027-02-10T14:00:00Z", hecho, { avisos: VISTO }); await saltear(page); assert.equal(await page.locator("#go-week").getAttribute("data-dia"), "descanso", "el miércoles ya está hecho"); assert.match(await page.locator("#go-week").innerText(), /Próximo entreno: viernes/); await page.context().close();
  page = await open([390, 844], "2027-02-11T14:00:00Z", hecho, { avisos: VISTO }); await saltear(page); assert.equal(await page.locator("#top-racha").getAttribute("data-racha"), "encendida", "adelantar el miércoles no gasta el Escudo");
  // Cambiar los días desde Mi cuenta: la semana empezada conserva los suyos.
  await abrirDias(page); const dia = (d) => page.locator(`#pf-dias [data-d="${d}"]`);
  assert.ok(await page.locator("#pf-dias button").evaluateAll((l) => l.every((b) => b.offsetHeight >= 40 && b.getBoundingClientRect().right <= innerWidth)));
  await dia(5).click(); assert.match(await page.locator("#pf-dias .de-nota").innerText(), /Son 3 días/); await dia(0).click(); await dia(5).click();
  assert.match(await page.locator("#pf-dias .de-nota").innerText(), /miércoles, viernes y sábado/); assert.match(await page.locator("#pf-dias-pie").innerText(), /Esta semana ya empezó/); await foto(page, "dias-cuenta");
  const s = await guardado(page); assert.deepEqual(s.w[2].plan, [0, 2, 4]); assert.equal(s.w[2].s[1], 1); await page.context().close();
  // Semana sin empezar: vale desde ya, y Hoy lo refleja al volver.
  const nuevo = estado([]); page = await open([360, 640], "2027-02-01T14:00:00Z", nuevo, { avisos: VISTO }); await saltear(page); assert.equal(await page.locator("#go-week").getAttribute("data-dia"), "");
  await abrirDias(page); for (const d of [0, 1]) await page.locator(`#pf-dias [data-d="${d}"]`).click(); assert.match(await page.locator("#pf-dias-pie").innerText(), /Vale desde esta semana/); assert.deepEqual((await guardado(page)).w[1].plan, [1, 2, 4]);
  await page.locator('.nav [data-v="inicio"]').click(); await page.waitForFunction(() => document.querySelector("#go-week").dataset.dia === "descanso"); await page.context().close();
  assert.deepEqual(errors, []); console.log("dias-entreno ok");
} finally { await browser.close(); server.close(); }

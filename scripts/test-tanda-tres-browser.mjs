// Aviso de Rafi según la hora, antes y después, sonidos por tipo, tarjeta del entreno y graduación. Datos y fotos ficticios.
// PARTE=rafi, fotos, compartir o graduacion corre solo esa parte, para lanzarlas a la vez.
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
const parte = (n) => !PARTE || PARTE === n;
const VISTO = { cierre: 3, streak: 99, badgeDay: null, cofres: [7, 30, 60, 90], celDay: null, celStreak: 99, badges: [] };
const ancho = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no se corre de costado");
const saltear = async (page) => { if (await page.locator(".badge-cel").waitFor({ timeout: 5000 }).then(() => true, () => false)) await page.locator("#sc-continue").click(); };
try {
  if (parte("rafi")) {
    const hoy = { ...estado([4, 4, 4, 2]) }; Object.assign(hoy.w[4], { p: [9500, 9500, 400, 0, 0, 0, 0], h: [1, 1, 0, 0, 0, 0, 0], s: [1, 0, 0, 0] });
    // 21:30 de un miércoles, sin entrenar.
    let page = await open([360, 640], "2027-02-25T00:30:00Z", hoy, { avisos: VISTO }); await saltear(page); const r = page.locator("#rafi-hora");
    assert.match(await r.innerText(), /Quedan 3 horas[\s\S]*Falta tu entreno/); assert.equal(await page.locator("#hoy-caja.junta").count(), 0, "el aviso va en su propia tarjeta"); await ancho(page); await r.scrollIntoViewIfNeeded(); await foto(page, "rafi-21-entreno");
    await r.locator("button").click(); await page.locator("#sheet.on").waitFor(); await page.context().close();
    // Mismo horario con el entreno hecho: solo falta la comida y se marca con un toque.
    hoy.w[4].s = [1, 1, 0, 0]; page = await open([390, 844], "2027-02-25T00:30:00Z", hoy, { avisos: VISTO }); await saltear(page);
    assert.equal(await page.locator("#rafi-hora button").innerText(), "Sí, marcarla"); await page.locator("#rafi-hora button").click(); await page.waitForFunction(() => document.querySelector("#rafi-hora").hidden);
    assert.equal(await page.locator("#h-food-btn").getAttribute("aria-pressed"), "true"); await page.context().close();
    // Jueves a la mañana: no hay pesas.
    page = await open([360, 640], "2027-02-25T14:00:00Z", hoy, { avisos: VISTO }); await saltear(page); assert.match(await page.locator("#rafi-hora").innerText(), /Ideas para recuperar[\s\S]*Tomá agua/); assert.equal(await page.locator("#go-week").getAttribute("data-dia"), "descanso"); assert.match(await page.locator("#go-week").innerText(), /Hoy toca descansar[\s\S]*Quiero entrenar igual/i); assert.doesNotMatch(await page.locator("#go-week").innerText(), /Empezar/);
    await page.locator("#rafi-hora").scrollIntoViewIfNeeded(); await foto(page, "rafi-descanso"); await page.locator('#rafi-hora [data-rh="dias"]').click(); await page.locator("#pf-dias").waitFor();
    // Sonidos por tipo y vibración.
    await page.locator("#me-btn").click(); await page.locator("#pf-sec-apariencia > summary").click(); await page.locator("#snd").scrollIntoViewIfNeeded(); assert.equal(await page.locator("#snd-l li").count(), 5);
    await page.locator('[data-snd="comunidad"]').click(); assert.equal(await page.locator('[data-snd="comunidad"]').getAttribute("aria-checked"), "false"); await page.locator('[data-probar="logros"]').click();
    assert.ok(await page.locator("#snd-l button").evaluateAll((l) => l.every((b) => b.offsetHeight >= 44 && b.getBoundingClientRect().right <= innerWidth))); await page.locator("#vib").evaluate((b) => b.scrollIntoView({ block: "center", behavior: "instant" })); await page.locator("#vib").click(); assert.equal(await page.evaluate(() => localStorage.getItem("elesfit-vibrar")), "no"); await page.waitForTimeout(400); await foto(page, "sonidos");
    await page.locator("#snd").click(); assert.equal(await page.locator("#snd-l").isHidden(), true); await page.context().close();
  }
  if (parte("fotos")) {
    const f = { 1: { fr: 1, pe: 1 }, 5: { fr: 1, pe: 1 }, 9: { fr: 1 } };
    const page = await open([390, 844], "2027-04-07T16:00:00Z", estado([4, 4, 4, 4, 4, 4, 4, 4, 4], { f }), { avisos: { ...VISTO, cierre: 9 } }); await saltear(page);
    await page.evaluate(async () => {
      const nombre = (await indexedDB.databases()).find((x) => x.name.startsWith("elesfit-fotos:"))?.name || "elesfit-fotos:elesfit-90-staging:test-user:ELESFIT_90";
      const db = await new Promise((ok) => { const r = indexedDB.open(nombre, 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); });
      for (const [k, luz] of [["c1-fr", 25], ["c5-fr", 38], ["c9-fr", 52], ["c1-pe", 25], ["c5-pe", 45]]) {
        const c = document.createElement("canvas"); c.width = 600; c.height = 800; const g = c.getContext("2d"); g.fillStyle = `hsl(355 45% ${luz}%)`; g.fillRect(0, 0, 600, 800); g.fillStyle = "#ddd"; g.beginPath(); g.arc(300, 210, 80, 0, 7); g.roundRect(170, 310, 260, 420, 90); g.fill();
        const b = await new Promise((r) => c.toBlob(r, "image/jpeg")); await new Promise((ok) => { const t = db.transaction("f", "readwrite"); t.objectStore("f").put(b, k); t.oncomplete = ok; });
      }
      db.close();
    });
    await page.locator('.nav [data-v="progreso"]').click(); const ad = page.locator(".ad"); await ad.waitFor(); await page.waitForFunction(() => [...document.querySelectorAll(".ad-marco img")].every((i) => i.naturalWidth === 600));
    assert.deepEqual([await ad.locator(".ad-ra").innerText(), await ad.locator(".ad-rb").innerText()], ["Día 1", "Día 60"]); await ad.locator(".ad-marco").scrollIntoViewIfNeeded(); await foto(page, "antes-despues");
    const caja = await ad.locator(".ad-marco").boundingBox(); await page.mouse.click(caja.x + caja.width * .25, caja.y + 80); const x = parseFloat(await ad.locator(".ad-marco").evaluate((e) => e.style.getPropertyValue("--x"))); assert.ok(x > 18 && x < 32, `la línea va al dedo: ${x}`);
    await ad.locator('[data-ad-con="5"]').click(); await page.waitForFunction(() => document.querySelector(".ad-rb").textContent === "Día 30"); await ad.locator('[data-ad-pose="pe"]').click(); assert.equal(await ad.locator("[data-ad-con]").count(), 0, "con dos fotos no hay nada que elegir");
    await ancho(page); await page.context().close();
  }
  if (parte("compartir")) {
    const sets = {}; for (let j = 0; j < 5; j += 1) for (const k of [`f1b|${j}|4|2`]) sets[k] = [1, 2, 3].map(() => ({ kg: "40", reps: "10", done: 1 }));
    const page = await open([390, 844], "2027-02-24T16:00:00Z", estado([4, 4, 4, 2], { sets }), { avisos: VISTO }); await saltear(page); const pedidas = []; page.on("request", (r) => pedidas.push(r.url()));
    await page.locator('.nav [data-v="semana"]').click(); await page.locator("#sheet.on").waitFor(); await page.locator('#s-body [data-act="share"]').first().evaluate((b) => b.click()); await page.locator(".cs").waitFor(); await page.waitForTimeout(1800);
    assert.ok(pedidas.some((u) => /musculos\/front-/.test(u)) && pedidas.some((u) => /musculos\/back-/.test(u)), "lleva el cuerpo de frente y de espalda");
    if (shot) await import("node:fs").then(async (fs) => fs.writeFileSync(path.join(shot, "tarjeta.png"), Buffer.from((await page.evaluate(() => document.querySelector(".cs-cv").toDataURL())).split(",")[1], "base64")));
    await page.context().close();
  }
  if (parte("finde")) {
    const sem = { ...estado([4, 1]) }; Object.assign(sem.w[2], { p: [0, 0, 0, 0, 0, 7200, 0], h: Array(7).fill(0), s: [1, 1, 1, 0] });
    // Domingo de la semana 2: falta el domingo; al cargar los pasos se gana.
    let page = await open([360, 640], "2027-02-14T18:00:00Z", sem, { avisos: VISTO }); await saltear(page); const d = page.locator("#finde");
    assert.match(await d.innerText(), /Desafío del fin de semana[\s\S]*7\.000 pasos[\s\S]*Escudo extra/); assert.equal(await d.locator(".fd-d .on").count(), 1); await ancho(page); await d.scrollIntoViewIfNeeded(); await foto(page, "finde");
    await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.w[2].p[6] = 7000; localStorage.setItem(k, JSON.stringify(s)); }, KEY); await entrar(page); await page.locator("#sc-continue").click();
    await page.locator("#h-food-btn").click(); assert.match(await d.innerText(), /Desafío cumplido[\s\S]*Ganaste un Escudo extra/); assert.equal(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).w[2].finde, KEY), 1);
    await d.scrollIntoViewIfNeeded(); await foto(page, "finde-ganado"); await page.locator("#top-racha").click(); assert.match(await page.locator(".rk-esc").innerText(), /Escudo extra/); await foto(page, "finde-racha"); await page.context().close();
    // Lunes: cumplir ahora no alcanza. Y un sábado sin desafío no muestra nada.
    sem.w[2].p[6] = 7000; page = await open([360, 640], "2027-02-15T18:00:00Z", sem, { avisos: VISTO }); await saltear(page); await page.locator("#h-food-btn").click(); assert.equal(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).w[2].finde ?? 0, KEY), 0); assert.equal(await page.locator("#finde").isHidden(), true); await page.context().close();
  }
  if (parte("graduacion")) {
    const lleno = estado(Array(13).fill(4), { sets: { "f1a|0|1": [{ kg: "50", reps: "10", done: 1 }], "f1a|0|1|0": [{ kg: "50", reps: "10", done: 1 }] }, cofres: { abiertos: [7, 30, 60], marco: null, fondo: null, titulo: null } });
    // Un día antes no aparece.
    let page = await open([360, 640], "2027-04-30T16:00:00Z", lleno, { avisos: VISTO }); await saltear(page); await page.waitForTimeout(900); assert.equal(await page.locator("dialog.gr").count(), 0); await page.context().close();
    page = await open([360, 640], "2027-05-01T23:00:00Z", lleno, { avisos: { ...VISTO, cofres: [7, 30, 60] } }); const g = page.locator("dialog.gr[open]"); await g.waitFor({ timeout: 15000 }); await page.waitForTimeout(900);
    assert.match(await g.innerText(), /llegaste al día 90[\s\S]*días cumplidos[\s\S]*se conoce después de la revisión/); assert.doesNotMatch(await g.innerText(), /puesto|ranking|puntos/i); assert.ok(await g.evaluate((e) => e.scrollWidth <= e.clientWidth)); await foto(page, "graduacion");
    await g.locator('[data-ci="seguir"]').click(); await page.locator("dialog.cf-cer[open]").waitFor(); assert.equal(await page.locator("dialog.cf-cer h2").innerText(), "90 días de racha", "sigue el cofre de 90 días");
    await entrar(page); await page.waitForTimeout(2500); assert.equal(await page.locator("dialog.gr").count(), 0, "sale una sola vez"); await saltear(page);
    if (await page.locator('dialog.cf-cer[open] [data-cf]').count()) await page.keyboard.press("Escape");
    await page.locator('.nav [data-v="progreso"]').click(); await page.locator("[data-graduacion]").click(); await page.locator('dialog.gr [data-ci="compartir"]').click(); await page.locator(".cs").waitFor(); await page.waitForTimeout(1500); assert.equal(await page.locator('[data-design][aria-pressed="true"]').getAttribute("data-design"), "diploma");
    if (shot) await import("node:fs").then(async (fs) => fs.writeFileSync(path.join(shot, "diploma.png"), Buffer.from((await page.evaluate(() => document.querySelector(".cs-cv").toDataURL())).split(",")[1], "base64")));
    await page.context().close();
  }
  assert.deepEqual(errors, []); console.log("Tanda tres correcta");
} finally { await browser.close(); server.close(); }

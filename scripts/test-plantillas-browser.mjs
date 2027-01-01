// Plantillas 9:16: estilos con un toque, foto propia, texto que se arrastra, imagen final igual a la vista previa y salida a la comunidad.
// PARTE=360 o 390 corre solo esa parte, para lanzarlas a la vez.
import { chromium } from "playwright";
import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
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
async function foto(page, id) { if (shot) { await page.waitForTimeout(900); await page.screenshot({ path: path.join(shot, `${id}.png`) }); } }
const cs = (page) => page.locator(".cs"), elegido = (page) => page.locator('.cs [data-design][aria-pressed="true"]').getAttribute("data-design");
/** Lo que se comparte, interceptado: nada sale del navegador. */
const atrapar = (page) => page.evaluate(() => { navigator.canShare = () => true; navigator.share = async ({ files }) => { const b = await createImageBitmap(files[0]), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d").drawImage(b, 0, 0); window.salio = c; }; });
const diferencia = (page) => page.evaluate(() => { const v = document.querySelector(".cs-cv"), n = 108, m = 192, leer = (x) => { const c = document.createElement("canvas"); c.width = n; c.height = m; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(x, 0, 0, n, m); return g.getImageData(0, 0, n, m).data; }, a = leer(v), b = leer(window.salio); let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; });
const guardar = async (page, id) => { if (shot) { const d = await page.evaluate(() => window.salio.toDataURL("image/jpeg", .9)); await writeFile(path.join(shot, `${id}.jpg`), Buffer.from(d.split(",")[1], "base64")); } };
try {
  for (const size of [[360, 640], [390, 844]].filter((s) => !PARTE || PARTE === String(s[0]))) {
    const id = size.join("x"), page = await open(size, "2027-02-10T16:00:00Z", estado([4, 2]), { avisos: { ...AVISOS, cierre: 1, day: "2027-02-10", badgeDay: "2027-02-10", celDay: "2027-02-10" } });
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(i ? 400 : 1800); const b = page.locator("#sc-continue:visible,[data-ci=\"seguir\"]:visible,dialog[open] .cf-x:visible"); if (await b.count()) await b.first().click(); else if (i) break; }
    await page.locator("#top-racha").click(); await page.locator('[data-share="racha"]').click(); await cs(page).waitFor(); await atrapar(page);
    await page.waitForFunction(() => document.querySelector('.cs [data-back="fase"]')?.getAttribute("aria-pressed") === "true"); assert.equal(await elegido(page), "glass"); await foto(page, `${id}-studio`);
    assert.ok(await cs(page).evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth), "entra sin desplazar");
    assert.equal(await page.locator(".cs-pub").count(), 0, "sin cuenta de comunidad no ofrece publicar");
    const cv = page.locator(".cs-cv"), caja = await cv.boundingBox(); assert.ok(Math.abs(caja.width / caja.height - 9 / 16) < .01);
    assert.ok(caja.height >= (size[1] === 640 ? 320 : 470), `se ve grande: ${caja.height}`); assert.ok(await page.evaluate(() => { const a = document.querySelector(".cs-aa").getBoundingClientRect(), b = document.querySelector(".cs-cv").getBoundingClientRect(); return a.left >= b.right || a.right > innerWidth - 20; }));
    // Un toque pasa al estilo siguiente.
    for (const d of ["editorial", "neon", "anillo", "glass"]) { await cv.click({ position: { x: caja.width / 2, y: caja.height * .3 } }); assert.equal(await elegido(page), d); }
    // Foto propia: cubre todo el lienzo. La salida mide 1080 × 1920 y es igual a la vista previa en los tres estilos.
    await page.locator(".cs-file").setInputFiles("assets/v/app/training.webp"); await page.waitForFunction(() => /Cambiar/.test(document.querySelector(".cs-mine").textContent));
    await page.locator(".cs-aa").click(); await page.locator(".cs-edit textarea").fill("Hoy no quería venir. Vine igual."); await page.locator('[data-cs="estilo"]').click(); await foto(page, `${id}-texto`); await page.locator('[data-cs="texto-ok"]').click();
    const c2 = await cv.boundingBox(), antes = await cv.evaluate((c) => c.toDataURL());
    await page.mouse.move(c2.x + c2.width / 2, c2.y + c2.height * 860 / 1920); await page.mouse.down(); await page.mouse.move(c2.x + c2.width / 2, c2.y + c2.height * .3, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(80);
    assert.notEqual(await cv.evaluate((c) => c.toDataURL()), antes, "el texto se arrastra"); assert.equal(await elegido(page), "glass", "arrastrar no cambia el estilo");
    for (const d of ["glass", "editorial", "neon"]) {
      await page.locator(`.cs [data-design="${d}"]`).click(); await page.evaluate(() => { window.salio = null; }); await page.locator('[data-cs="share"]').click(); await page.waitForFunction(() => window.salio); assert.deepEqual(await page.evaluate(() => [salio.width, salio.height]), [1080, 1920]);
      const dif = await diferencia(page); assert.ok(dif < 1.6, `${d}: lo guardado es igual a lo que se ve (${dif})`); await guardar(page, `${id}-foto-${d}`);
    }
    // Tocar el texto lo vuelve a abrir; borrarlo lo saca.
    await cv.click({ position: { x: c2.width / 2, y: c2.height * .3 } }); assert.equal(await page.locator(".cs-edit textarea").inputValue(), "Hoy no quería venir. Vine igual."); await page.locator('[data-cs="borrar"]').click(); await cv.click({ position: { x: c2.width / 2, y: c2.height * .3 } }); assert.ok(await page.locator(".cs-edit").isHidden());
    // Sin foto, sobre obsidiana.
    await page.locator('[data-back="luz"]').click();
    for (const d of ["glass", "editorial", "neon"]) { await page.locator(`.cs [data-design="${d}"]`).click(); await page.evaluate(() => { window.salio = null; }); await page.locator('[data-cs="share"]').click(); await page.waitForFunction(() => window.salio); assert.ok(await diferencia(page) < 1.6, d); await guardar(page, `${id}-obsidiana-${d}`); }
    await page.locator('.cs [data-cs="close"]').click(); await cs(page).waitFor({ state: "detached" }); await page.context().close();
  }
  assert.deepEqual(errors, []); console.log("Plantillas para compartir: OK");
} finally { await browser.close(); server.close(); }

// Atlas muscular en la app real, en formato celular: tocar un músculo en el cuerpo, elegirlo de la lista,
// llegar desde un ejercicio de la rutina y confirmar que no se descarga el modelo 3D anterior.
// También comprueba que los sonidos de verdad salen y que el interruptor los apaga.
// Respuestas de Firebase y API ficticias, sin red externa.
// Uso: node scripts/test-anatomy-atlas-browser.mjs [carpeta-de-capturas]
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const shots = process.argv[2] || process.env.ATLAS_SHOTS_DIR || "";
const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".css": "text/css", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8" };
const served = [];
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  served.push(pathname);
  const file = path.join(root, pathname.replace(/\/$/, "/index.html"));
  try { if (!file.startsWith(root + path.sep)) throw Error(); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(await readFile(file)); }
  catch { res.statusCode = 404; res.end(); }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const STORE = "elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90";
const SEED = { v: 1, guiaRafi: 2, name: "Atleta de prueba", lugar: "gym", grupo: "ene27", w: { 1: { s: [1, 0, 0, 0], p: [], h: [] } }, L: {}, shop: {}, bk: 0, sets: {}, c: {} };

async function openApp(context) {
  const page = await context.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url === base + "/mapa/firebase-config.js") return route.fulfill({ contentType: "text/javascript", body: "export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';" });
    if (url.startsWith(base + "/")) return route.continue();
    const cors = { "access-control-allow-origin": base, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-app.js")) return route.fulfill({ headers: cors, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-auth.js")) return route.fulfill({ headers: cors, contentType: "text/javascript", body: "const user={uid:'test-user',getIdToken:async()=> 'synthetic-token'};export const getAuth=()=>({currentUser:user});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};" });
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers: cors, status: 204 });
    if (url.endsWith("/v1/platform/access")) return route.fulfill({ headers: cors, json: { ok: true, serverNow: "2027-02-01T03:00:01Z", modules: { reto90: { editionId: "ELESFIT_90", state: "read-write", groupId: "ene27", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" }, coaching: { state: "development", allowed: false } } } });
    if (url.includes("api-staging.elesfit.com.ar")) return route.fulfill({ headers: cors, json: { ok: true, enabled: false } });
    return route.abort();
  });
  await page.addInitScript(([key, seed]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed)); } catch {} }, [STORE, SEED]);
  await page.goto(base + "/mapa/");
  await page.waitForFunction(() => document.body.classList.contains("authorized"));
  return { page, errors };
}
const shot = async (page, name, locator) => { if (shots) await (locator || page).screenshot({ path: path.join(shots, name), ...(locator ? {} : { fullPage: false }) }); };
const abrir = async (page) => { await page.locator('#v-inicio [data-go="anatomia"]').click(); await page.locator("#v-anatomia.on").waitFor(); await page.waitForTimeout(400); };
const encendidos = (page, c) => page.locator(`#v-anatomia .musc [data-g].${c}`).evaluateAll((l) => [...new Set(l.map((x) => x.dataset.g))].sort());

let browser;
try {
  if (shots) await mkdir(shots, { recursive: true });
  browser = await chromium.launch({ args: ["--no-sandbox", "--autoplay-policy=user-gesture-required"] });
  const ctx = await browser.newContext({ ...devices["Pixel 7"], serviceWorkers: "block" });
  await ctx.addInitScript(() => { window.sonaron = 0; window.vibro = []; navigator.vibrate = (p) => { window.vibro.push(p); return true; }; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer?.duration > .02 && this.context.state === "running") window.sonaron += 1; return s.apply(this, a); }; });
  const { page, errors } = await openApp(ctx);

  // 1. Abre con los dos lados y lo que trabajó la última sesión.
  await page.locator(".badge-cel").waitFor(); await page.locator("#sc-continue").click(); // la primera sesión ya da una insignia
  // Minutos de la semana: el cronómetro ocupa el lugar del ícono y no pisa el texto.
  const crono = await page.locator("#h-min").evaluate((b) => [b.querySelector(".obj-arte").getBoundingClientRect().bottom, b.querySelector("b").getBoundingClientRect().top, b.querySelectorAll("svg").length]);
  assert.ok(crono[0] <= crono[1] + 1, `el cronómetro pisa los minutos: ${crono}`); assert.equal(crono[2], 0);
  if (shots) for (const [n, w] of [["390", 412], ["320", 320]]) { // la tarjeta de la sesión en un día de entreno
    const v = page.viewportSize(); await page.setViewportSize({ width: w, height: v.height });
    const era = await page.evaluate(() => { const g = document.querySelector("#go-week"), d = g.dataset.dia; delete g.dataset.dia; return d; });
    await shot(page, `sesion-${n}.png`, page.locator("#go-week")); await shot(page, `accesos-${n}.png`, page.locator("#v-inicio .acc"));
    await page.evaluate((d) => { if (d) document.querySelector("#go-week").dataset.dia = d; }, era); await page.setViewportSize(v);
  }
  await page.locator("#h-min").scrollIntoViewIfNeeded(); await shot(page, "aros-oscuro.png", page.locator("#v-inicio .rings")); await shot(page, "accesos-oscuro.png", page.locator("#v-inicio .acc")); if (shots) { await page.locator('#v-inicio [data-go="todo"]').first().click(); await page.waitForTimeout(500); await page.locator('.todo .ancho').first().evaluate((b) => b.scrollIntoView({ block: "center" })); await page.waitForTimeout(200); await shot(page, "todo-oscuro.png"); await page.evaluate(() => { document.querySelector(".nav").style.visibility = "hidden"; }); await page.locator(".todo").evaluate((b) => b.scrollIntoView({ block: "end" })); await shot(page, "todo-abajo.png"); await page.evaluate(() => { document.querySelector(".nav").style.visibility = ""; }); await page.locator("#v-todo .pf-back").click(); await page.waitForTimeout(300); }
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; }); await page.waitForTimeout(300); await shot(page, "aros-claro.png", page.locator("#v-inicio .rings")); await shot(page, "accesos-claro.png", page.locator("#v-inicio .acc")); if (shots) { await page.locator('#v-inicio [data-go="todo"]').first().click(); await page.waitForTimeout(500); await page.locator('.todo .ancho').first().evaluate((b) => b.scrollIntoView({ block: "center" })); await page.waitForTimeout(200); await shot(page, "todo-claro.png"); await page.locator("#v-todo .pf-back").click(); await page.waitForTimeout(300); } await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  await abrir(page);
  assert.equal(await page.locator("#v-anatomia .at-cu .musc").count(), 2);
  const deEntrada = await encendidos(page, "a"); assert.ok(deEntrada.includes("chest") && !deEntrada.includes("calves")); assert.match(await page.locator(".at-dias li").first().innerText(), /^(Hoy|Ayer|Hace \d días)[\s\S]*echo/); await page.waitForTimeout(500); await shot(page, "0-trabajado.png");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "sin desplazamiento horizontal");

  const espera = (g) => page.waitForFunction((x) => document.querySelector(`#v-anatomia [data-g="${x}"].a`), g);
  // 2. Tocar el cuerpo: pecho de frente y glúteos de espalda. Al lado del cuerpo no elige nada.
  const tocar = async (v, x, y) => { await page.evaluate(() => scrollTo(0, 0)); const b = await page.locator(`[data-vista=${v}] .musc`).boundingBox(); await page.touchscreen.tap(b.x + b.width * x, b.y + b.height * y); await page.waitForTimeout(500); };
  await tocar("front", .03, .03); assert.deepEqual(await encendidos(page, "a"), deEntrada);
  await tocar("front", .4, .25); await espera("chest"); assert.deepEqual(await encendidos(page, "a"), ["chest"]);
  assert.equal(await page.locator(".at-in h2").innerText(), "Pecho"); assert.match(await page.locator(".at-cu-do").innerText(), /^Lo trabajaste/); assert.equal(await page.locator('[data-m="chest"]').getAttribute("aria-pressed"), "true");
  await shot(page, "1-pecho.png");
  assert.equal(await page.evaluate(() => window.vibro.at(-1)), 25, "el músculo tocado vibra");
  await tocar("back", .42, .5); await espera("glutes"); assert.deepEqual(await encendidos(page, "a"), ["glutes"]);

  // 3. De la lista, y un ejercicio de ese músculo.
  await page.locator('[data-m="lats"]').click(); assert.deepEqual(await encendidos(page, "a"), ["lats"]);
  const ej = page.locator(".at-ej button").first(), nombre = await ej.innerText(); await ej.click(); await page.waitForTimeout(500);
  assert.equal(await page.locator(".at-in h2").innerText(), nombre); assert.ok((await encendidos(page, "a")).includes("lats"));
  await shot(page, "2-ejercicio.png"); await page.locator("#an-back").click(); await page.locator("#v-inicio.on").waitFor();

  // 4. Desde un ejercicio de la rutina abre con sus músculos, y vuelve a la rutina.
  await page.locator('.nav [data-v="semana"]').click(); await page.locator("#sheet.on").waitFor();
  const boton = page.locator('#s-body [data-act="atlas"]').first(), rotulo = await boton.getAttribute("data-label"); await boton.evaluate((b) => b.click());
  await page.locator("#v-anatomia.on").waitFor(); assert.equal(await page.locator(".at-in h2").innerText(), rotulo); assert.ok((await encendidos(page, "a")).length > 0); await page.waitForTimeout(600); assert.equal(await page.evaluate(() => Math.round(scrollY)), 0, "abre desde arriba, con el cuerpo a la vista");
  await shot(page, "3-desde-rutina.png"); await page.goBack(); await page.locator("#sheet.on").waitFor(); await page.locator("#s-close").click();

  // 5. Los sonidos salen de verdad, y apagados no suenan.
  await page.locator("#me-btn").click(); await page.locator("#pf-sec-apariencia > summary").click(); const sw = page.locator("#snd"); await sw.scrollIntoViewIfNeeded(); assert.equal(await sw.getAttribute("aria-checked"), "true");
  await page.evaluate(() => { window.sonaron = 0; }); // el festejo de la insignia ya sonó
  await sw.click(); assert.equal(await sw.getAttribute("aria-checked"), "false"); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => window.sonaron), 0);
  await sw.click(); await page.waitForFunction(() => window.sonaron === 1); await sw.click();
  await page.evaluate(() => document.dispatchEvent(new CustomEvent("descanso-listo"))); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => window.sonaron), 1, "apagado no suena");
  await sw.click(); await page.waitForFunction(() => window.sonaron === 2); await page.evaluate(() => document.dispatchEvent(new CustomEvent("descanso-listo"))); await page.waitForFunction(() => window.sonaron === 3);

  assert.ok(!served.some((p) => /atlas3d|\.glb$/.test(p)), "no se descarga el modelo 3D"); assert.deepEqual(errors, []);
  await ctx.close(); console.log("Atlas muscular y sonidos: bien");
} finally { await browser?.close(); server.close(); }

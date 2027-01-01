// El fuego de Rafi está siempre encendido: en vivo en el acceso y animado en el resto de la app.
// PARTE=acceso|app para correr la mitad. SHOT_DIR guarda capturas. Datos y API ficticios.
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), shots = process.env.SHOT_DIR;
if (shots) await mkdir(shots, { recursive: true });
const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".css": "text/css" };
const server = createServer(async (req, res) => {
  const file = path.join(root, new URL(req.url, "http://localhost").pathname.replace(/\/$/, "/index.html"));
  try { if (!file.startsWith(root + path.sep)) throw Error(); const cuerpo = await readFile(file); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(cuerpo); }
  catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`, DIA = "2027-02-11T22:30:00-03:00";
const w = (s, p, h) => ({ s, ci: 0, ct: 0, nt: "", p, h, sessionModalities: ["gym", "gym", "gym", "gym"] });
const SEED = { v: 1, guiaRafi: 2, name: "Atleta de prueba", lugar: "gym", grupo: "ene27", L: {}, shop: {}, bk: 0, guias: { inicio: 1, semana: 1, reto: 1, comunidad: 1, progreso: 1, todo: 1, racha: 1 }, c: {}, f: {}, sets: {},
  w: { 1: w([1, 1, 1, 0], [9000, 9000, 9000, 9000, 9000, 9000, 9000], [1, 1, 1, 1, 1, 1, 1]), 2: w([1, 1, 0, 0], [9000, 9000, 9000, 0, 0, 0, 0], [1, 1, 1, 0, 0, 0, 0]) } };
const browser = await chromium.launch({ args: ["--no-sandbox"] });

async function abrir({ entrado, reducido = false, width = 390, height = 844, sinWebGL = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: reducido ? "reduce" : "no-preference", serviceWorkers: "block" }); ctx.setDefaultTimeout(8000);
  const page = await ctx.newPage(), errores = []; page.on("pageerror", (e) => errores.push(e.message));
  await page.addLocatorHandler(page.locator("dialog.cf-cer[open]"), () => page.locator(".cf-cer .cf-x").click(), { noWaitAfter: true });
  await page.addLocatorHandler(page.locator(".streak-cel .sc-card").first(), () => page.evaluate(() => document.querySelector(".streak-cel #sc-continue")?.click()), { noWaitAfter: true });
  const user = entrado ? "{uid:'test-user',getIdToken:async()=>'synthetic-token'}" : "null";
  await page.route("**/*", (route) => {
    const url = route.request().url(), cors = { "access-control-allow-origin": base, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" }, js = (body) => route.fulfill({ headers: cors, contentType: "text/javascript", body });
    if (url === base + "/mapa/firebase-config.js") return js("export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';");
    if (url.startsWith(base + "/")) return route.continue();
    if (url.endsWith("firebase-app.js")) return js("export const initializeApp=x=>x;");
    if (url.endsWith("firebase-auth.js")) return js(`const user=${user};export const getAuth=()=>({currentUser:user});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const browserSessionPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};export class GoogleAuthProvider{setCustomParameters(){}};export const signInWithPopup=async()=>{};export const signInWithCredential=async()=>{};export const linkWithCredential=async()=>{};`);
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers: cors, status: 204 });
    if (url.endsWith("/v1/platform/access")) return route.fulfill({ headers: cors, json: { ok: true, serverNow: new Date(DIA).toISOString(), modules: { reto90: { editionId: "ELESFIT_90", state: "read-write", groupId: "ene27", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" }, coaching: { state: "development", allowed: false } } } });
    if (url.includes("api-staging.elesfit.com.ar")) return route.fulfill({ headers: cors, json: { ok: true, enabled: false } });
    return route.abort();
  });
  await page.addInitScript(([seed, sin]) => {
    const n = new Date(), k = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
    localStorage.setItem("elesfit-boot-day", k);
    if (!localStorage.getItem("elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90")) localStorage.setItem("elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90", JSON.stringify(seed));
    const pedir = HTMLCanvasElement.prototype.getContext; window.__gl = [];
    HTMLCanvasElement.prototype.getContext = function (tipo, ...o) { if (sin && /webgl/.test(tipo)) return null; const c = pedir.call(this, tipo, ...o); if (c && /webgl/.test(tipo) && !window.__gl.includes(c)) window.__gl.push(c); return c; };
  }, [SEED, sinWebGL]);
  if (entrado) await page.clock.setFixedTime(new Date(DIA));
  await page.goto(base + "/mapa/", { waitUntil: "domcontentloaded" });
  return { page, foto: (n) => shots && page.screenshot({ path: path.join(shots, `fuego-${n}-${width}.png`) }), cerrar: async () => { assert.deepEqual(errores, []); await ctx.close(); } };
}
// Cuánto cambia el fuego entre dos momentos, en promedio por punto del tercio de arriba de la llama.
const mirar = (page) => page.evaluate(() => { const c = document.querySelector(".rafi-vivo canvas"); return c ? [...c.getContext("2d").getImageData(90, 90, 300, 180).data] : null; });
const cambio = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
const entero = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1);
const vivos = (page) => page.evaluate(() => window.__gl.filter((g) => !g.isContextLost()).length);

async function acceso() {
  for (const sinWebGL of [false, true]) {
    const { page, foto, cerrar } = await abrir({ entrado: false, sinWebGL });
    const prendido = async (n) => {
      await page.locator("#ef-boot-intro").waitFor({ state: "detached" }); await page.locator(".rafi-vivo.encendido canvas").waitFor(); assert.equal(await page.locator(".rafi-vivo canvas").count(), 1, `${n}: un solo lienzo`);
      const a = await mirar(page); await page.waitForTimeout(450); const b = await mirar(page); assert.ok(a && cambio(a, b) > 2, `${n}: la llama se mueve (${a && cambio(a, b).toFixed(1)})`);
      assert.ok(await entero(page), `${n}: sin scroll`); await foto(`${sinWebGL ? "tira" : "vivo"}-${n}`);
    };
    await prendido("bienvenida"); await page.locator('[data-open-form="login"]').tap(); await prendido("ingreso");
    await page.locator('#auth-form input[type="password"]').tap(); await page.keyboard.type("Clave-ficticia"); await page.waitForTimeout(300);
    assert.equal(await page.locator(".rafi-vivo").getAttribute("data-cara"), "cerrados"); await prendido("clave");
    assert.ok(await vivos(page) <= 1, "un solo motor de video abierto");
    await page.evaluate(() => { document.querySelector("#access-root").hidden = true; }); await page.waitForTimeout(300);
    assert.equal(await vivos(page), 0, "al salir del acceso se libera");
    await cerrar();
  }
  const { page, cerrar } = await abrir({ entrado: false, reducido: true }); await page.locator(".rafi-vivo img").waitFor(); await page.waitForTimeout(900);
  assert.equal(await page.locator(".rafi-vivo canvas").count(), 0, "con movimiento reducido queda la imagen"); await cerrar();
}
// Ningún Rafi a la vista queda con el dibujo quieto.
const quietos = (page) => page.evaluate(() => [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.width > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && !i.matches(".rk-niv .falta img") && /ui\/rafi\/fijas|ui\/rafaga\/fijas|assets\/rafi\//.test(i.getAttribute("src")); }).map((i) => i.getAttribute("src")));
async function app(reducido) {
  const { page, foto, cerrar } = await abrir({ entrado: true, reducido }); await page.waitForFunction(() => document.body.classList.contains("authorized"));
  await page.locator("#ef-boot-intro").waitFor({ state: "detached" });
  let animados = 0;
  for (const v of ["inicio", "progreso", "todo"]) {
    if (v === "todo") await page.locator('nav button[data-v="inicio"]').click(); await page.locator(v === "todo" ? '.acc [data-go="todo"]' : `nav button[data-v="${v}"]`).first().click(); await page.waitForTimeout(700);
    for (let y = 0; y < 3; y++) {
      await page.evaluate((n) => scrollTo({ top: n * innerHeight * .8, behavior: "instant" }), y); await page.waitForTimeout(450);
      const q = await quietos(page); if (!reducido) assert.deepEqual(q, [], `${v}: Rafi encendido`);
    }
    const n = await page.evaluate(() => [...document.images].filter((i) => /rafaga\/vivas/.test(i.getAttribute("src"))).length); animados += n; console.log(v, "animados:", n); await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await foto(`${reducido ? "quieto" : "app"}-${v}`);
  }
  if (reducido) assert.equal(animados, 0, "con movimiento reducido no se anima"); else assert.ok(animados >= 2, "hay Rafis animados");
  await cerrar();
}
const PARTE = process.env.PARTE;
try {
  if (!PARTE || PARTE === "acceso") await acceso();
  if (!PARTE || PARTE === "app") { await app(false); await app(true); }
  console.log("El fuego de Rafi está encendido: OK");
} finally { await browser.close(); server.close(); }

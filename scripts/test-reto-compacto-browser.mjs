// Reto 90 compacto: selector fijo en Mapa y Logros, logros ordenados con barra y última fila libre de la barra de abajo.
// Datos y API ficticios. Uso: node scripts/test-reto-compacto-browser.mjs [carpeta-de-capturas]
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shots = process.env.SHOT_DIR || process.argv[2];
if (shots) await mkdir(shots, { recursive: true });
const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".css": "text/css" };
const server = createServer(async (req, res) => {
  const file = path.join(root, new URL(req.url, "http://localhost").pathname.replace(/\/$/, "/index.html"));
  try { if (!file.startsWith(root + path.sep)) throw Error(); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(await readFile(file)); }
  catch { res.statusCode = 404; res.end(); }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const STORE = "elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90";
// Semana 2, jueves: tres semanas de registros a medio llenar, como una persona real al empezar.
const w = (s, p, h) => ({ s, ci: 0, ct: 0, nt: "", p, h, sessionModalities: ["gym", "gym", "gym", "gym"] });
const serie = (kg, reps) => [{ kg, reps, done: 1 }];
const SEED = {
  v: 1, guiaRafi: 2, name: "Atleta de prueba", lugar: "gym", grupo: "ene27", L: {}, shop: {}, bk: 0,
  guias: { inicio: 1, semana: 1, reto: 1, comunidad: 1, progreso: 1, todo: 1, racha: 1 },
  c: { 1: { peso: "80", cintura: "90" } }, f: {},
  sets: { "f1a|0|1|0": serie("115", "12"), "f1a|0|2|0": serie("123", "14"), "f1a|1|1|0": serie("60", "10"), "f1b|0|2|1": serie("114", "12") },
  w: { 1: w([1, 1, 1, 0], [4000, 0, 9000, 0, 5000, 0, 9000], [1, 0, 1, 0, 1, 0, 1]), 2: w([1, 1, 0, 0], [9000, 9000, 9000, 0, 0, 0, 0], [1, 1, 1, 1, 0, 0, 0]) }
};

async function openApp(context, date, { manifest = null, mediaRequests = null } = {}) {
  const page = await context.newPage();await page.addLocatorHandler(page.locator('dialog.cf-cer[open]'),()=>page.locator('.cf-cer .cf-x').click(),{noWaitAfter:true});await page.addLocatorHandler(page.locator('dialog.ci[open]'),()=>page.locator('.ci [data-ci=seguir]').click(),{noWaitAfter:true});page.addLocatorHandler(page.locator('.streak-cel,.rf-fiesta'),()=>page.locator('#sc-continue').click(),{noWaitAfter:true}); // el aviso de logros se cierra como lo haría la persona

  await page.clock.setFixedTime(new Date(date));
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url === base + "/mapa/firebase-config.js") return route.fulfill({ contentType: "text/javascript", body: "export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';" });
    if (manifest && url === base + "/mapa/data/exercise-media.json") return route.fulfill({ json: manifest });
    if (mediaRequests && url.startsWith(base + "/assets/exercises/")) {
      mediaRequests.push(url);
      // The hip thrust video is made unavailable on purpose: the written steps must stay.
      if (url.endsWith("/ef-reto-hip-thrust-banco/male/v1/video.mp4")) return route.fulfill({ status: 404, body: "" });
      return route.continue();
    }
    if (url.startsWith(base + "/")) return route.continue();
    const cors = { "access-control-allow-origin": base, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-app.js")) return route.fulfill({ headers: cors, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-auth.js")) return route.fulfill({ headers: cors, contentType: "text/javascript", body: "const user={uid:'test-user',getIdToken:async()=> 'synthetic-token'};export const getAuth=()=>({currentUser:user});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};" });
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers: cors, status: 204 });
    if (url.endsWith("/v1/platform/access")) return route.fulfill({ headers: cors, json: { ok: true, serverNow: new Date(date).toISOString(), modules: { reto90: { editionId: "ELESFIT_90", state: new Date(date) >= new Date("2027-05-02T03:00:00Z") ? "read-only" : "read-write", groupId: "ene27", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" }, coaching: { state: "development", allowed: false } } } });
    if (url.includes("api-staging.elesfit.com.ar")) return route.fulfill({ headers: cors, json: { ok: true, enabled: false } });
    return route.abort();
  });
  await page.addInitScript(([key, seed]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed)); } catch {} }, [STORE, SEED]);
  await page.goto(base + "/mapa/");
  await page.waitForFunction(() => document.body.classList.contains("authorized"));
  return { page, errors };
}


const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  for (const [width, height, theme] of [[390, 844, "dark"], [360, 640, "dark"], [390, 844, "light"]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce", serviceWorkers: "block" });
    const { page, errors } = await openApp(ctx, "2027-02-11T12:00:00-03:00");
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    const saltar = page.locator("#guia-rafi .gr-saltar"); if (await saltar.waitFor({ timeout: 2000 }).then(() => true, () => false)) await saltar.tap();
    const foto = async (n) => { await page.waitForTimeout(350); if (shots) await page.screenshot({ path: path.join(shots, `reto-${n}-${width}-${theme}.png`) }); };
    const ir = (y) => page.evaluate((v) => scrollTo({ top: v === "fin" ? document.documentElement.scrollHeight : v, behavior: "instant" }), y).then(() => page.waitForTimeout(150));
    // El selector pegado: debajo de la barra de arriba, entero y sin nada encima.
    const fijo = async (n) => { const r = await page.evaluate(() => { const s = document.querySelector("#v-reto > .cm-sol"), a = s.getBoundingClientRect(), t = document.querySelector(".top").getBoundingClientRect(); return { a: a.top, b: a.bottom, t: t.bottom, libre: [...s.querySelectorAll("button")].every((b) => { const c = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2)); }) }; });
      assert.ok(r.a >= r.t - 1 && r.a <= r.t + 12, `${n}: ${JSON.stringify(r)}`); assert.ok(r.libre, `${n}: algo tapa las pestañas`); };
    const activa = () => page.locator('#v-reto [data-reto][aria-selected="true"]').getAttribute("data-reto");
    const arriba = async (panel, n) => { const [p, s] = await page.evaluate((q) => [document.querySelector(q).getBoundingClientRect().top, document.querySelector("#v-reto > .cm-sol").getBoundingClientRect().bottom], panel); assert.ok(p >= s - 2 && p < s + 40, `${n}: arranca en ${p} y el selector termina en ${s}`); };
    const barraDeAbajo = () => page.locator(".nav").evaluate((e) => Math.min(...[e, ...e.querySelectorAll("*")].filter((x) => x.getBoundingClientRect().height).map((x) => x.getBoundingClientRect().top)));
    await page.locator('.nav [data-v="reto"]').tap(); await page.locator("#v-reto.on").waitFor(); await foto("ranking");
    await page.locator('[data-reto="mapa"]').tap(); await page.locator(".cam-sem").first().waitFor(); await foto("mapa");
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight) > height * 2, "el mapa sigue completo");
    for (const y of [500, 1500, "fin"]) { await ir(y); await fijo(`mapa ${y}`); }
    await foto("mapa-fin");
    // Desde el fondo del mapa se cambia de pestaña sin subir, y Logros arranca en su principio.
    await page.locator('[data-reto="logros"]').tap(); assert.equal(await activa(), "logros"); await page.locator(".lg-c").first().waitFor(); await arriba("#bd-box", "logros"); await foto("logros");
    const datos = await page.locator(".lg-c").evaluateAll((l) => l.map((e) => { const p = e.querySelector(".hp-barra"), i = p?.firstElementChild; return { n: e.querySelector("b").textContent, on: e.classList.contains("on"), prog: e.querySelector("em")?.textContent || "", ancho: p ? i.getBoundingClientRect().width / p.getBoundingClientRect().width : null, alto: p?.getBoundingClientRect().height, img: e.querySelector("img").offsetWidth }; }));
    const bloqueadas = datos.filter((x) => !x.on); assert.ok(datos.findIndex((x) => !x.on) === datos.length - bloqueadas.length, "las ganadas van primero"); assert.ok(datos.some((x) => x.on));
    for (const x of bloqueadas.filter((q) => /^[\d.]+ \/ [\d.]+$/.test(q.prog))) { const [v, t] = x.prog.replace(/\./g, "").split("/").map(Number); assert.ok(x.alto >= 5 && Math.abs(x.ancho - v / t) < .02, `${x.n}: ${x.prog} con barra de ${x.ancho}`); }
    const anchos = bloqueadas.map((x) => x.ancho || 0); assert.deepEqual(anchos.map((x, i) => i && x > anchos[i - 1] + .011), anchos.map((_, i) => i ? false : 0), "de más cerca a más lejos"); assert.ok(anchos[0] > 0);
    assert.ok(datos.every((x) => x.img <= 64));
    for (const f of ["", "ent", "ctl"]) { await ir(0); await page.locator(`[data-logros="${f}"]`).tap(); await ir("fin"); const u = await page.locator(".lg-c").last().evaluate((e) => e.getBoundingClientRect().bottom), b = await barraDeAbajo(); assert.ok(u <= b - 8, `última tarjeta ${u}, barra ${b}`); if (f !== "ctl") await foto(f ? "logros-entreno" : "logros-fin"); if (!f) await fijo("logros"); }
    // De Logros a Ranking y de vuelta al Mapa, que vuelve a centrarse en la semana actual.
    await page.locator('[data-logros=""]').tap(); await ir("fin"); await page.locator('[data-reto="ranking"]').tap(); assert.equal(await activa(), "ranking"); await arriba("#v-ranking", "ranking"); await ir("fin"); assert.ok(await page.locator("#rank-refresh").evaluate((e) => e.getBoundingClientRect().bottom) < await barraDeAbajo() - 8);
    await page.locator('[data-reto="mapa"]').tap(); await page.waitForTimeout(500); assert.ok(await page.locator(".cam-sem.hoy, .hoy .cam-sem, .cam-sem").first().isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(errors, []); await ctx.close();
  }
  console.log("Reto compacto: selector fijo, logros con barra y orden, última fila libre OK");
} finally { await browser.close(); server.close(); }

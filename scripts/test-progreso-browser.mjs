// Navegación de E01 en un teléfono chico (360×640): Entrenar abre la sesión en
// curso sin formularios ni scroll; Reto 90 abre la rutina sin pasar por el
// control; el control vive en Evolución → Controles. Datos y API ficticios.
// Uso: node scripts/test-e01-navigation-browser.mjs [carpeta-de-capturas]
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
    await page.locator('nav button[data-v="progreso"]').tap();
    await page.locator("#pg-hero .pg-chart").waitFor();
    const saltar = page.locator("#guia-rafi .gr-saltar"); if (await saltar.waitFor({ timeout: 2500 }).then(() => true, () => false)) await saltar.tap();
    const caja = (sel) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, r: r.right, b: r.bottom + scrollY, w: r.width, h: r.height }; });

    // Cabecera: Compartir al lado del título y Rafi a la derecha, sin pisarse.
    const [h1, comp, rafi, frase] = [await caja(".pg-cab h1"), await caja(".pg-cab .pg-share"), await caja(".pg-rafi"), await caja(".pg-top > p")];
    assert.ok(comp.x > h1.r && comp.y < h1.b && comp.b > h1.y, "Compartir va al lado de Progreso");
    assert.ok(rafi.x >= frase.r && (await caja(".pg-rafi img")).x >= comp.r && (rafi.x >= comp.r || (await caja(".pg-rafi em")).y >= comp.b), `Rafi no pisa el botón ni la frase: ${JSON.stringify({ rafi, comp, frase })}`);
    assert.match(await page.locator(".pg-rafi em").innerText(), /83 % cumplido/);
    assert.match(await page.locator(".pg-stats").innerText(), /5\/6[\s\S]*entrenamientos[\s\S]*días? completos?/i);

    // Regla fija de alto: gráfico de 112 px y toda la pantalla en 1,2 altos de celular.
    assert.equal((await caja(".pg-chart")).h, 112);
    if (width === 390) { const alto = await page.evaluate(() => document.documentElement.scrollHeight); assert.ok(alto <= height * 1.2, `Progreso mide ${alto}`); }

    // Controles en una línea y la tabla se abre desde el renglón del título.
    const ctl = await page.locator("#prog .ctls [data-ctl]").evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
    assert.equal(ctl.length, 4); assert.equal(new Set(ctl).size, 1);
    assert.ok((await caja(".ev-fold > summary")).x >= (await caja(".pg-sec h2")).r && (await caja(".ev-fold > summary")).b <= (await caja("#prog .ctls")).y + 4);
    await page.locator(".ev-fold > summary").tap(); assert.ok((await caja(".ev-fold-body")).y >= (await caja("#prog .ctls")).b); await page.locator(".ev-fold > summary").tap();
    const cargar = await caja("#pg-hero .pw-row-inline"), leer = await caja(".pg-read p"), sel = await caja(".pg-chips"); assert.ok(cargar.y >= sel.b && (cargar.x >= leer.r || cargar.y >= leer.b), "cargar el peso no pisa nada");

    // Tu evolución: todo adentro de la misma tarjeta, con líneas de referencia rotuladas.
    const evo = await caja(".pg-evo");
    for (const sel of [".pg-evo h2", ".pg-chips", ".pg-read", ".pg-chart", "#pg-hero [data-pw-week]"]) { const c = await caja(sel); assert.ok(c.x >= evo.x && c.r <= evo.r && c.y >= evo.y && c.b <= evo.b, `${sel} dentro de la tarjeta`); }
    const chips = await caja(".pg-chips"), h2 = await caja(".pg-evo h2"); assert.ok(chips.x >= h2.r || chips.y >= h2.b - 1, "el selector no pisa el título");
    const rot = await page.locator(".pg-chart .gn").allTextContents(); assert.ok(rot.length >= 1 && rot.every((t) => /^\d+ kg$/.test(t)), rot.join());
    assert.equal((await page.locator(".pg-read").innerText()).replace(/\s+/g, " "), "80 kg · Semana 1");
    await page.locator("[data-pw-week]").fill("79,5");
    assert.equal(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).w[2].pw, STORE), "79.5");
    if (shots) { await page.waitForTimeout(500); await page.setViewportSize({ width, height: 1420 }); await page.evaluate(() => { document.activeElement.blur(); scrollTo({ top: 0, behavior: "instant" }); }); await page.waitForTimeout(500); await page.screenshot({ path: path.join(shots, `progreso-${width}-${theme}.png`) }); await page.setViewportSize({ width, height }); }

    // Los 90 días: el detalle va debajo de la matriz, en la misma tarjeta.
    assert.equal(await page.locator(".pg-90 [data-dia]").count(), 90);
    assert.ok((await caja("#pg-dia")).y >= (await caja(".pg-90")).b);
    await page.locator('.pg-90 [data-dia="3"]').tap(); assert.match(await page.locator("#pg-dia").innerText(), /Día 4\s[\s\S]*Semana 1: 3 de 3 entrenos/);
    await page.locator('.pg-90 [data-dia="50"]').tap(); assert.match(await page.locator("#pg-dia").innerText(), /Día 51\s[\s\S]*Semana 8, fase 2/);

    // Marcas: la mejora sale solo donde hay dos registros reales; tocar una abre su curva.
    const marcas = page.locator(".pg-marcas > *"); assert.equal(await marcas.count(), 3);
    assert.match(await marcas.nth(0).innerText(), /\+8 kg[\s\S]*123/); assert.equal(await page.locator(".pg-marcas em").count(), 1);
    const nombre = await marcas.nth(0).getAttribute("data-marca"); await marcas.nth(0).tap();
    await page.locator('[data-serie="cargas"].on').waitFor(); assert.equal(await page.locator("#pg-ej").inputValue(), nombre); assert.equal(await page.locator(".pg-read b").innerText(), "123");
    await page.waitForFunction(() => { const r = document.querySelector(".pg-chart").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    for (const id of ["pasos", "fuerza"]) { await page.locator(`[data-serie="${id}"]`).tap(); if (shots && theme === "dark") await page.locator(".pg-evo").screenshot({ path: path.join(shots, `evolucion-${id}-${width}.png`) }); }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nada se sale a los costados");
    assert.deepEqual(errors, []); await ctx.close();
  }
  console.log("Progreso browser: cabecera, métricas, controles, evolución en una tarjeta, 90 días y marcas con mejora real, en 390 y 360 y en claro y oscuro OK");
} finally { await browser.close(); server.close(); }

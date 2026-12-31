// Entrenar compacto: pegado arriba, datos y día en una fila, filtros de 40 px, ejercicios de una línea y notas recién al empezar.
// Datos y API ficticios. Uso: node scripts/test-entrenar-compacto-browser.mjs [carpeta-de-capturas]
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
    await page.locator('.nav [data-v="semana"]').tap(); await page.locator('#sheet.on[data-mode="train"] .tr-start').waitFor(); await page.waitForTimeout(900);
    if (shots) await page.screenshot({ path: path.join(shots, `entrenar-${width}-${theme}.png`) });
    const caja = (sel) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; });
    // Pegado arriba, con el Atlas y el porcentaje en la cabecera.
    assert.equal((await caja("#sheet")).y, 0); const h3 = await caja("#s-title"), atlas = await caja("#s-atlas"), pct = await caja("#s-pct"); assert.ok(h3.b < 60, "el título queda arriba");
    assert.ok(atlas.x >= h3.x && atlas.r <= pct.x && pct.r <= (await caja("#s-close")).x && atlas.w >= 44); assert.equal(await page.locator("#s-title").evaluate((e) => e.scrollWidth <= e.parentElement.clientWidth), true, "el título entra entero");
    // Día y lugar a la izquierda, selector a la derecha, en la misma fila.
    const dato = await caja(".tr-meta > span"), sel = await caja(".tr-dia select"); assert.match(await page.locator(".tr-meta > span").innerText(), /Viernes · Gimnasio/); assert.ok(sel.x >= dato.r && sel.y < dato.b && sel.b > dato.y && sel.r <= width); assert.equal(await page.locator(".tr-dia select").evaluate((e) => e.selectedOptions[0].textContent), "Hoy, jueves");
    // Filtros en píldoras de 40 px.
    const pil = await page.locator(".tr-mus button").evaluateAll((l) => l.map((e) => [e.offsetHeight, Math.round(e.getBoundingClientRect().top)])); assert.ok(pil.length > 2 && pil.every((x) => x[0] === 40 && x[1] === pil[0][1]));
    // Ejercicio: series y músculo en una línea, foto de 48 y tarjeta baja.
    const filas = await page.locator(".exr-fold > summary").evaluateAll((l) => l.map((e) => { const a = e.querySelector("small").getBoundingClientRect(), b = e.querySelector(".exf-m").getBoundingClientRect(), f = e.querySelector(".exf-n").getBoundingClientRect(), t = e.querySelector("b"); return { junto: a.bottom > b.top && b.left >= a.right, foto: f.width, alto: e.offsetHeight, renglones: Math.round(t.offsetHeight / parseFloat(getComputedStyle(t).lineHeight)), pad: getComputedStyle(e).padding }; }));
    assert.ok(filas.length >= 4); for (const f of filas) { assert.ok(f.junto, JSON.stringify(filas)); assert.equal(f.foto, 48); assert.match(f.pad, width === 390 ? /^8px 12px$/ : /^8px 10px$/); assert.ok(f.alto <= (f.renglones > 1 ? 80 : 66), JSON.stringify(f)); }
    if (width === 390) assert.ok((await caja(".exr-fold:last-child")).b <= (await caja("#tr-auto-status")).y + 1, "todos los ejercicios entran sin bajar");
    assert.ok(await page.evaluate(() => document.querySelector("#sheet").scrollWidth <= innerWidth));
    // Las notas esperan a que empiece; lo que escribe queda y se vuelve a mostrar.
    assert.ok(await page.locator(".tr-notes").isHidden()); await page.locator(".tr-start").tap(); await page.locator("#player.on").waitFor();
    if (width === 390 && theme === "dark") { await page.locator('#player [data-pl="ok"]').tap(); await page.waitForTimeout(400); await page.locator('#player [data-pl="skip"]').tap().catch(() => {}); }
    await page.locator('#player [data-pl="close"]').first().tap(); await page.locator("#player.on").waitFor({ state: "detached" });
    await page.locator(".tr-notes textarea").waitFor(); await page.locator(".tr-notes textarea").fill("Buena energía");
    await page.locator(".tr-notes textarea").blur(); if (shots) { await page.locator("#sheet").evaluate((e) => e.scrollTo(0, e.scrollHeight)); await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, `entrenar-notas-${width}-${theme}.png`) }); await page.locator("#sheet").evaluate((e) => e.scrollTo(0, 0)); await page.waitForTimeout(300); await page.screenshot({ path: path.join(shots, `entrenar-empezado-${width}-${theme}.png`) }); }
    // Cambiar de sesión y volver: con la nota escrita sigue a la vista.
    await page.locator(".tr-switch button").first().tap(); await page.locator(".tr-switch button").nth(2).tap(); assert.equal(await page.locator(".tr-notes textarea").inputValue(), "Buena energía");
    // El Atlas abre desde la cabecera.
    await page.locator("#s-atlas").tap(); await page.locator("#v-anatomia.on").waitFor();
    assert.deepEqual(errors, []); await ctx.close();
  }
  console.log("Entrenar compacto browser OK");
} finally { await browser.close(); server.close(); }

// Mi día y control: con el entreno hecho, el botón dice qué falta hoy o que no queda nada; el control se ve entero y marca lo que falta.
// Datos y API ficticios. PARTE=360 o 390 corre solo ese tamaño. Uso: node scripts/test-dia-browser.mjs [carpeta-de-capturas]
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
  c: { 1: { peso: "80", cin: "90", cad: "96", flex: "60", sent: "52", pla: "160", gob: "38", gkg: "50" } }, f: {},
  sets: { "f1a|0|1|0": serie("115", "12"), "f1a|0|2|0": serie("123", "14"), "f1a|1|1|0": serie("60", "10"), "f1b|0|2|1": serie("114", "12") },
  w: { 1: w([1, 1, 1, 0], [4000, 0, 9000, 0, 5000, 0, 9000], [1, 0, 1, 0, 1, 0, 1]), 2: w([1, 1, 1, 0], [9000, 9000, 9000, 7000, 8106, 0, 0], [1, 1, 1, 1, 1, 0, 0]) }
};

async function openApp(context, date, { seed = SEED, manifest = null, mediaRequests = null } = {}) {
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
  await page.addInitScript(([key, seed]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed)); } catch {} }, [STORE, seed]);
  await page.goto(base + "/mapa/");
  await page.waitForFunction(() => document.body.classList.contains("authorized"));
  return { page, errors };
}


const browser = await chromium.launch({ args: ["--no-sandbox"] }), PARTE = process.env.PARTE;
const abrir = async (width, height, theme, seed) => {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce", serviceWorkers: "block" }), { page, errors } = await openApp(ctx, "2027-02-12T14:16:00-03:00", { seed });
  await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
  const saltar = page.locator("#guia-rafi .gr-saltar"); if (await saltar.waitFor({ timeout: 1500 }).then(() => true, () => false)) await saltar.tap();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(400);
  return { page, foto: async (n) => { if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(shots, `dia-${n}-${width}-${theme}.png`) }); } }, cerrar: async () => { assert.deepEqual(errors, []); await ctx.close(); } };
};
const lista = (page) => page.locator("#s-body .md-lista li").evaluateAll((l) => l.map((e) => [e.className, e.querySelector("b").textContent]));
try {
  for (const [width, height, theme] of [[360, 640, "dark"], [390, 844, "dark"], [390, 844, "light"]].filter((x) => !PARTE || PARTE === String(x[0]))) {
    const { page, foto, cerrar } = await abrir(width, height, theme, SEED);
    // Semana entrenada, pero faltan las fotos del control: se marca en Hoy y en la barra de abajo.
    assert.match(await page.locator("#ctl-card").innerText(), /Control del día 1\s+Te faltan 3 fotos\s+Completar/); assert.ok(await page.locator("#ctl-card .punto-falta").isVisible());
    assert.equal(await page.locator('.nav [data-v="progreso"]').getAttribute("aria-label"), "Progreso. Te falta completar un control"); await foto("hoy");
    assert.equal(await page.locator("#go-week .week-action").innerText(), "Ver qué me falta hoy"); await page.locator("#go-week").tap(); await page.locator('#sheet.on[data-mode="midia"]').waitFor();
    assert.equal(await page.locator("#s-title").innerText(), "Lo que te falta hoy"); assert.deepEqual(await lista(page), [["falta", "Control del día 1"], ["hecho", "Entreno"], ["hecho", "Comida"], ["hecho", "Pasos"]]); await foto("falta");
    assert.match(await page.locator(".md-prox").innerText(), /lunes,? 15 de febrero/);
    // De ahí al control, con todo a la vista.
    await page.locator('[data-hoy="control"]').tap(); await page.locator('#sheet[data-mode="control"] #ctl-blk').waitFor(); await foto("control");
    assert.match(await page.locator("#cst").innerText(), /Te faltan 3 fotos · 8 de 11/); assert.equal(await page.locator(".ct-part .pic.falta").count(), 3); assert.equal(await page.locator(".ct-part .fld.falta").count(), 0);
    const mal = await page.evaluate(() => { const s = document.querySelector("#sheet").getBoundingClientRect(), out = []; for (const e of document.querySelectorAll("#ctl-blk :is(label, b, span, p, input:not([type='file']), small)")) { const r = e.getBoundingClientRect(), c = e.closest(".ct-part")?.getBoundingClientRect(); if (!r.width) continue; if (r.left < s.left + 12 || r.right > s.right - 12 || (c && (r.left < c.left + 8 || r.right > c.right - 8)) || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") out.push(e.textContent || e.id); } return out; }); assert.deepEqual(mal, [], "nada se sale de su tarjeta");
    if (height === 844) assert.ok(await page.locator(".ct-part").last().evaluate((e) => e.getBoundingClientRect().bottom <= document.querySelector(".nav").getBoundingClientRect().top), "las tres partes entran sin desplazar");
    assert.equal(await page.locator(".ct-part").first().getAttribute("data-part"), "2", "lo que falta va primero");
    await page.locator('[data-c="cin"]').fill(""); assert.ok(await page.locator('.fld.falta [data-c="cin"]').count()); assert.match(await page.locator("#cst").innerText(), /Te faltan 1 dato y 3 fotos · 7 de 11/); await page.locator('[data-c="cin"]').fill("90"); assert.equal(await page.locator(".fld.falta").count(), 0);
    await page.locator("#s-close").tap(); await cerrar();
    // Todo hecho: lo dice y no manda a ninguna rutina.
    const b = await abrir(width, height, theme, { ...SEED, f: { 1: { fr: 1, pe: 1, es: 1 } } }); assert.equal(await b.page.locator("#ctl-card button").count(), 0); assert.equal(await b.page.locator(".nav .con-falta").count(), 0);
    assert.equal(await b.page.locator("#go-week .week-action").innerText(), "Día completo ✓"); await b.page.locator("#go-week").tap(); await b.page.locator(".md-listo").waitFor(); assert.match(await b.page.locator("#s-body").innerText(), /No te queda nada por hacer hoy/); await b.foto("completo"); await b.page.locator('[data-act="close-day"]').tap();
    // Si falta la comida, se marca desde la misma lista.
    await b.page.waitForTimeout(400); await b.page.locator("#h-food-btn").tap(); assert.equal(await b.page.locator("#go-week .week-action").innerText(), "Ver qué me falta hoy"); await b.page.locator("#go-week").tap(); assert.deepEqual((await lista(b.page))[0], ["falta", "Comida"]); await b.page.locator('[data-hoy="comida"]').tap(); await b.page.locator(".md-listo").waitFor(); await b.page.locator("#s-close").tap(); await b.page.waitForTimeout(400);
    if (theme === "dark") { await b.page.locator("#top-racha").tap(); await b.page.waitForTimeout(600); await b.foto("racha"); }
    await b.cerrar();
  }
  console.log("Mi día y control: OK");
} finally { await browser.close(); server.close(); }

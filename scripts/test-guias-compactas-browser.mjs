// Mi racha, Atlas y Nutrición compactos: compartir arriba, reglas plegadas, niveles en la primera vista, leyenda con Escudo,
// Atlas en una pantalla, recetas en carrusel, el plato y los cambios en tarjetas.
// Datos y API ficticios. Uso: node scripts/test-guias-compactas-browser.mjs [carpeta-de-capturas]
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
  await Promise.all([[390, 844, "dark"], [360, 640, "dark"], [390, 844, "light"]].map(async ([width, height, theme]) => {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce", serviceWorkers: "block" });
    const { page, errors } = await openApp(ctx, "2027-02-11T12:00:00-03:00");
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    const saltar = page.locator("#guia-rafi .gr-saltar"); if (await saltar.waitFor({ timeout: 2500 }).then(() => true, () => false)) await saltar.tap();
    const foto = async (n) => { await page.waitForTimeout(400); if (shots) await page.screenshot({ path: path.join(shots, `${n}-${width}-${theme}.png`) }); };
    const caja = (sel) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, h: r.height }; });
    const barra = () => page.locator(".nav").evaluate((e) => Math.min(...[e, ...e.querySelectorAll("*")].map((x) => x.getBoundingClientRect()).filter((r) => r.height).map((r) => r.top)));
    const fin = () => page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })).then(() => page.waitForTimeout(200));
    const ancho = async (n) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n);
    // Mi racha
    await page.locator("#top-racha").tap(); await page.locator("#v-racha.on .rk-hero").waitFor(); await page.waitForTimeout(500); if (await saltar.isVisible()) await saltar.tap(); await foto("racha");
    const [volver, titulo, comp] = [await caja(".rk-cab .pf-back"), await caja(".rk-cab h1"), await caja('#v-racha [data-share="racha"]')];
    assert.ok(volver.r <= titulo.x && titulo.r <= comp.x && comp.r <= width - 12, JSON.stringify([volver, titulo, comp])); assert.ok(Math.abs((volver.y + volver.b) - (comp.y + comp.b)) < 6, "en la misma fila");
    assert.equal(await page.locator('#v-racha [data-share="racha"]').count(), 1);
    const niveles = await caja(".rk-niv"), nav = await barra(); console.log(width, "niveles hasta", Math.round(niveles.b), "barra", Math.round(nav)); if (height === 844) assert.ok(niveles.b <= nav, "los 10 niveles entran en la primera vista"); assert.equal(await page.locator(".rk-niv li").count(), 10);
    assert.equal(await page.locator(".rk-rule").isVisible(), false); await page.locator(".rk-como summary").tap(); assert.match(await page.locator(".rk-rule").innerText(), /Los días de entreno suman si entrenás[\s\S]*uno extra/); await foto("racha-reglas");
    await page.locator('.rk-d[data-rk-dia]').first().tap(); assert.ok(await page.locator(".rk-rule").isVisible(), "tocar un día no cierra la explicación"); await page.locator(".rk-como summary").tap(); assert.equal(await page.locator(".rk-rule").isVisible(), false);
    assert.deepEqual((await page.locator(".rk-leg span").allInnerTexts()).map((x) => x.trim()), ["Cumplido", "Sin cumplir", "Descanso", "Escudo"]); assert.match(await page.locator(".rk-leg img").getAttribute("src"), /escudo/);
    await fin(); assert.ok((await page.locator("#rk-box > :last-child").evaluate((e) => e.getBoundingClientRect().bottom)) <= await barra() - 8, "el final queda libre"); await foto("racha-fin"); await ancho("racha");
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.locator('#v-racha [data-share="racha"]').tap(); await page.locator("canvas:visible").first().waitFor(); await page.keyboard.press("Escape"); await page.waitForTimeout(300); if (await page.locator("canvas:visible").count()) await page.goBack();
    // Atlas
    await page.locator('.nav [data-v="inicio"]').tap(); await page.locator(".hoy-todo").tap(); await page.locator('.todo [data-go="anatomia"]').tap(); await page.locator("#v-anatomia.on .at-dias").waitFor(); await page.waitForTimeout(500); await foto("atlas");
    for (const h of await page.locator(".at-cu .musc").evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height))) assert.ok(h <= 241 && h > 180, `cuerpo de ${h}`);
    const t = await page.locator(".at-in").evaluate((e) => { const c = getComputedStyle(e), h = getComputedStyle(e.querySelector("h2")); return [c.backgroundColor, c.borderRadius, c.padding, h.fontSize, h.fontWeight]; }); assert.deepEqual(t.slice(1), ["16px", "14px", "16px", "700"]); if (theme === "dark") assert.equal(t[0], "rgb(22, 22, 24)");
    const info = await caja(".at-in"); console.log(width, "tarjeta del Atlas hasta", Math.round(info.b), "barra", Math.round(await barra())); if (height === 844) assert.ok(info.b <= await barra(), "todo en una pantalla");
    await fin(); assert.ok((await caja(".at-in")).b <= await barra() - 8, "la nota nunca queda pisada"); await foto("atlas-fin");
    await page.locator('[data-m="chest"]').tap(); assert.equal(await page.locator(".at-in h2").innerText(), "Pecho"); await foto("atlas-pecho"); await ancho("atlas");
    // Nutrición
    await page.locator('.nav [data-v="inicio"]').tap(); await page.locator(".hoy-todo").tap(); await page.locator('.todo [data-go="nutricion"]').tap(); await page.locator("#v-nutricion.on .nu-car").first().waitFor(); await page.waitForTimeout(500); await foto("nu-recetas");
    const alto = async (n) => console.log(width, theme, n, (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(2), "pantallas");
    const fija = async (n) => { await fin(); const b = await caja("#nu-box > .cm-sol"), arriba = await caja(".top"); assert.ok(b.y >= arriba.b - 12 && b.y < arriba.b + 14, `${n}: la barra queda fija (${b.y} / ${arriba.b})`); assert.ok(await page.locator('[data-nu="plato"]').evaluate((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === t || e.contains(t); }), n); assert.ok((await caja("#nu-box > .nu-n")).b <= await barra() - 8, `${n}: el final queda libre`); await foto(`nu-${n}-fin`); };
    assert.equal(await page.locator(".nu-car .nu-r").count(), 10); assert.equal(await page.locator(".nu-car").count(), 3);
    const lados = await page.locator(".nu-car .nu-r").evaluateAll((l) => l.map((e) => [e.offsetWidth, e.offsetHeight])); assert.ok(lados.every(([a, b]) => a === b && a === lados[0][0] && a >= 148 && a <= 176), JSON.stringify(lados));
    const tercera = await page.locator(".nu-car").last().evaluate((e) => e.getBoundingClientRect().bottom); console.log(width, "tarjeta de", lados[0][0], "tercera comida hasta", Math.round(tercera), "barra", Math.round(await barra())); if (height === 844) assert.ok(tercera <= await barra(), "las tres comidas en una vista");
    assert.ok(await page.locator(".nu-car").last().evaluate((e) => { e.scrollLeft = 9999; return e.scrollLeft > 100; }), "se desliza"); await page.locator(".nu-car").last().evaluate((e) => { e.scrollLeft = 0; }); await alto("recetas"); await fija("recetas");
    await page.locator('[data-nu="plato"]').tap(); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => Math.round(scrollY)), 0); await foto("nu-plato"); assert.ok((await caja("#nu-box .nu-foto")).h <= 224); assert.equal(await page.locator(".nu-pl .nu-ir").count(), 4);
    const grasas = await caja(".nu-pl details:last-child"); console.log(width, "Grasas hasta", Math.round(grasas.b)); if (height === 844) assert.ok(grasas.b <= await barra(), "las cuatro proporciones en la misma pantalla");
    const tono = (sel) => page.locator(sel).evaluateAll((l) => [...new Set(l.map((e) => getComputedStyle(e).backgroundColor))]); if (theme === "dark") assert.deepEqual(await tono(".nu-pl details"), ["rgb(22, 22, 24)"]);
    await page.locator(".nu-pl summary").first().tap(); assert.match(await page.locator(".nu-pl details[open] p").innerText(), /Lechuga, tomate/); await foto("nu-plato-abierto"); await page.locator(".nu-pl summary").first().tap(); await alto("plato"); await fija("plato");
    await page.locator('[data-nu="dudas"]').tap(); await page.waitForTimeout(300); await foto("nu-cambios"); if (theme === "dark") assert.deepEqual(await tono(".nu-d, .nu-af li"), ["rgb(22, 22, 24)"]); assert.equal(await page.locator(".nu-d").count(), 8); assert.equal(await page.locator(".nu-af li").count(), 4);
    await page.locator(".nu-d summary").first().tap(); assert.match(await page.locator(".nu-d[open] p").innerText(), /Carne magra/); await alto("cambios"); await fija("cambios"); await ancho("nutrición");
    await page.locator('[data-nu="recetas"]').tap(); await page.locator(".nu-r").first().tap(); await page.locator("#v-receta.on").waitFor(); await foto("receta"); await page.goBack(); await page.locator("#v-nutricion.on").waitFor();
    // Todo
    await page.locator('.nav [data-v="inicio"]').tap(); await page.locator('.hoy-todo').tap(); await page.locator("#v-todo.on").waitFor(); await page.waitForTimeout(500); await foto("todo");
    const logros = await caja('#v-todo [data-go="insignias"]'), tope = await barra(); console.log(width, "Mis logros de", Math.round(logros.y), "a", Math.round(logros.b), "barra", Math.round(tope)); if (height === 844) assert.ok(logros.b <= tope, "Mis logros entra entera");
    assert.equal((await caja('#v-todo [data-go="nutricion"]')).h, 141); await fin(); assert.ok((await page.locator("#v-todo .todo > :last-child").evaluate((e) => e.getBoundingClientRect().bottom)) <= await barra() - 8); await ancho("todo");
    // Mi cuenta
    await page.locator("#todo-yo").tap(); await page.locator("#v-perfil.on .pf-hero").waitFor(); await page.waitForTimeout(500); await foto("cuenta");
    const av = await caja("#pf-premios .sin-marco"); assert.equal(av.h, 96); const [e1, e2] = [await caja("#pf-sec-entreno"), await caja("#pf-sec-respaldo")]; console.log(width, "Entrenamiento hasta", Math.round(e1.b), "Respaldo hasta", Math.round(e2.b)); if (height === 844) assert.ok(e2.b <= await barra(), "los dos ajustes entran");
    await fin(); await foto("cuenta-fin"); const ult = await page.locator("#v-perfil").evaluate((v) => Math.max(...[...v.children].filter((e) => e.offsetHeight).map((e) => e.getBoundingClientRect().bottom))); assert.ok(ult <= await barra() - 8, `el final de la cuenta queda libre: ${ult}`); await ancho("cuenta");
    // La barra de abajo: cambia al instante y cada pantalla sigue donde estaba; tocarla de nuevo sube.
    const ir = (v) => page.evaluate((v) => { const b = document.querySelector(`.nav button[data-v="${v}"]`), t = performance.now(); b.click(); return performance.now() - t; }, v), altura = () => page.evaluate(() => scrollY), tiempos = {};
    await ir("progreso"); await page.waitForTimeout(300); await page.evaluate(() => scrollTo({ top: 120, behavior: "instant" })); const y0 = await altura(); assert.ok(y0 > 0);
    for (const v of ["inicio", "reto", "comunidad", "progreso"]) { tiempos[v] = Math.round(await ir(v)); if (v === "progreso") assert.equal(await altura(), y0, "conserva la altura"); await page.waitForTimeout(250); }
    await ir("progreso"); assert.equal(await altura(), 0, "tocar la misma pestaña sube"); console.log("Cambio de pestaña en ms", JSON.stringify(tiempos)); await ir("inicio"); await page.waitForTimeout(400);
    // Insignia ganada: los rayos no dejan correr la pantalla de costado.
    assert.deepEqual(await page.evaluate(() => { const d = document.createElement("div"); d.className = "streak-cel badge-cel"; d.style.zIndex = 9; d.innerHTML = '<div class="sc-card"><div class="bc-stage"><i class="bc-rays"></i></div><button class="sc-go">x</button></div>'; document.body.append(d); d.scrollLeft = 80; const b = d.querySelector("button").getBoundingClientRect(), r = [d.scrollLeft, Math.abs(b.left - (innerWidth - b.right)) < 1]; d.remove(); return r; }), [0, true]);
    // Letra legible y sin mayúsculas sueltas en Progreso.
    assert.equal(await page.evaluate(() => [...document.querySelectorAll("#v-progreso *")].filter((e) => [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.outerHTML.slice(0, 90)).join()), "");
    // Tu día: «Listo» siempre a la vista, por encima de la barra
    await page.locator("#top-racha").tap(); await page.locator(".rk-d.today").tap(); await page.locator("[data-rk-abrir]").tap(); await page.locator('#sheet.on[data-mode="day"] .day-ok').waitFor(); await page.waitForTimeout(600); await foto("dia");
    const listo = () => page.locator(".day-ok").evaluate((b) => { const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.bottom <= innerHeight && (t === b || b.contains(t)); });
    assert.ok(await listo(), "Listo a la vista al abrir"); assert.equal(await page.locator("#sheet .ip-sc-rec").isVisible(), false); await page.locator("#sheet .ip-sc-mas summary").tap(); assert.ok(await page.locator("#sheet .ip-sc-rec").isVisible()); await page.locator("#sheet").evaluate((e) => { e.scrollTop = 9999; }); assert.ok(await listo(), "Listo a la vista al final"); await foto("dia-fin");
    // Semana: misma captura compacta y notas plegadas
    await page.locator(".day-week").tap(); await page.locator('#sheet.on[data-mode="week"] .wk-notas').waitFor(); await page.waitForTimeout(500); await foto("semana"); assert.equal(await page.locator("#sheet .ip-sc-mas").count(), 1); assert.equal(await page.locator("#sheet .ip-sc-rec").isVisible(), false);
    const notas = page.locator('.wk-notas textarea'); assert.equal(await notas.isVisible(), false); await page.locator(".wk-notas summary").tap(); assert.ok(await notas.isVisible()); await notas.fill("Me costó la sentadilla"); await page.waitForTimeout(500);
    await page.locator("#sheet").evaluate((e) => { e.scrollTop = 99999; }); await page.waitForTimeout(200); assert.ok((await caja(".wk-notas")).b <= await barra() - 8, "las notas no quedan tapadas"); await foto("semana-fin");
    assert.ok(await page.evaluate(() => Object.values(localStorage).some((v) => v.includes("Me costó la sentadilla"))), "la nota se guarda"); await ancho("hojas");
    assert.deepEqual(errors, []); await ctx.close();
  }));
  console.log("Mi racha, Atlas y Nutrición compactos OK");
} finally { await browser.close(); server.close(); }

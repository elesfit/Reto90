// Hoy compacto: tres bloques unidos, sin accesos repetidos, en 1,2 altos de celular.
// Datos y API ficticios. PARTE=descanso|entreno para correr la mitad. Uso: node scripts/test-hoy-browser.mjs [carpeta-de-capturas]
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


const PARTE = process.env.PARTE, parte = (n) => !PARTE || PARTE === n;
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const abrir = async (width, height, theme, date) => {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce", serviceWorkers: "block" });
  const { page, errors } = await openApp(ctx, date);
  await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
  const saltar = page.locator("#guia-rafi .gr-saltar"); if (await saltar.waitFor({ timeout: 2000 }).then(() => true, () => false)) await saltar.tap();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(500);
  const caja = (sel) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, r: r.right, b: r.bottom + scrollY, w: r.width, h: r.height }; });
  const foto = async (n) => { if (!shots) return; await page.evaluate(() => { document.activeElement?.blur(); scrollTo({ top: 0, behavior: "instant" }); }); await page.screenshot({ path: path.join(shots, `hoy-${n}-${width}-${theme}-vista.png`) }); await page.setViewportSize({ width, height: 1130 }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, `hoy-${n}-${width}-${theme}.png`) }); await page.setViewportSize({ width, height }); };
  const sano = async (n) => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n}: nada se sale a los costados`);
    // Ningún texto queda afuera de su tarjeta, cortado ni pisado por otro.
    const mal = await page.evaluate(() => { const out = []; for (const c of document.querySelectorAll("#v-inicio .rings .ring, #ctl-card .hoy-row, #hoy-caja")) { if (!c.offsetHeight) continue; const k = c.getBoundingClientRect(), l = [...c.querySelectorAll("b, small, strong, li, .hoy-act, .week-action")].filter((e) => e.offsetHeight && e.textContent.trim() && !e.querySelector("b, small, strong")).map((e) => { const g = document.createRange(); g.selectNodeContents(e); return [e.textContent.trim(), g.getBoundingClientRect()]; }); for (const [t, r] of l) if (r.left < k.left || r.right > k.right || r.top < k.top || r.bottom > k.bottom) out.push(`afuera: ${t}`); for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const [p, q] = [l[a][1], l[b][1]]; if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 7) out.push(`${l[a][0]} pisa ${l[b][0]}`); } } return out; });
    assert.deepEqual(mal, [], n);
    const alto = await page.evaluate(() => document.documentElement.scrollHeight); console.log(n, width, "alto", alto); if (width === 390) assert.ok(alto <= height * 1.2, `${n}: mide ${alto}`);
    assert.ok(await page.locator("#v-inicio .obj-arte, #prox-cofre img").evaluateAll((l) => l.every((e) => e.offsetWidth <= 64 && e.getBoundingClientRect().height <= 64)), "dibujos de 64 px como máximo");
  };
  return { page, errors, caja, foto, sano, cerrar: async () => { assert.deepEqual(errors, []); await ctx.close(); } };
};
try {
  if (parte("descanso")) for (const [width, height, theme] of [[390, 844, "dark"], [360, 640, "dark"], [390, 844, "light"]]) {
    const { page, caja, foto, sano, cerrar } = await abrir(width, height, theme, "2027-02-11T12:00:00-03:00"); await foto("descanso");
    // La racha queda solo en la barra de arriba y no hay tarjetas repetidas.
    assert.match(await page.locator("#top-racha").innerText(), /7/); assert.equal(await page.locator("#h-racha, #dia-hoy, .h-bar").count(), 0);
    assert.match(await page.locator("#h-big").innerText(), /Día 11\s+de 90 · Semana 2 · Fase 1/);
    // Descanso e ideas en la misma tarjeta, completas por encima de la barra de abajo.
    const j = await caja("#hoy-caja.junta"), ideas = await page.locator("#rafi-hora li").evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
    assert.equal(ideas.length, 3); assert.equal(new Set(ideas).size, 1, "tres ideas en una fila"); assert.ok(j.b <= (await caja(".nav")).y, "entra en la primera vista");
    assert.equal(await page.locator("#rafi-hora button").getAttribute("aria-label"), "Cambiar mis días de entreno");
    // Tres bloques: calendario con descanso; control, comida y pasos; y la barra de tres columnas.
    const c = await caja("#ctl-card .hoy-row"), rings = await caja(".rings"); const dias = await caja("#v2-home"), [b2, b3] = [await caja(".hoy-bloque"), await caja(".hoy-bloque.rings")];
    assert.ok(dias.y >= j.y && dias.b <= (await caja("#go-week")).y + 1, "el calendario está en la primera tarjeta"); assert.ok(c.y >= b2.y && Math.abs(c.b - rings.y) <= 2 && rings.b <= b2.b, "control, comida y pasos van pegados"); assert.ok(b2.y - j.b <= 12 && b3.y - b2.b <= 12);
    const col = await Promise.all(["#h-week-ring", "#h-min", "#prox-cofre"].map(caja)); assert.ok(Math.abs(col[0].r - col[1].x) < 1 && Math.abs(col[1].r - col[2].x) < 1, "tres columnas sin huecos");
    assert.equal(await page.locator("#v-inicio .acc").count(), 0); assert.ok((await caja(".hoy-todo")).h >= 44); assert.match(await page.locator("#ctl-card").innerText(), /Control del día 1[\s\S]*Te falta/);
    // Comida | Pasos, y Entrenos | Minutos | Cofre.
    const tops = async (l) => new Set(await Promise.all(l.map(async (q) => Math.round((await caja(q)).y)))).size; assert.equal(await tops(["#h-food-btn", "#h-steps"]), 1); assert.equal(await tops(["#h-week-ring", "#h-min", "#prox-cofre"]), 1);
    assert.match(await page.locator("#prox-cofre").innerText(), /Próximo cofre[\s\S]*30 días[\s\S]*23%/);
    await sano("descanso");
    // Los pasos se cargan desde la misma tarjeta y la barra acompaña.
    assert.match(await page.locator("#h-steps").innerText(), /0\s+de 7\.000 pasos[\s\S]*Faltan 7\.000[\s\S]*Cargar/); await page.locator("#h-steps").tap(); await page.locator("#sheet.on").waitFor();
    await cerrar();
  }
  if (parte("entreno")) for (const [n, date, theme, width, height] of [["entreno", "2027-02-12T10:00:00-03:00", "dark", 390, 844], ["noche", "2027-02-12T21:30:00-03:00", "dark", 390, 844], ["noche", "2027-02-12T21:30:00-03:00", "light", 360, 640], ["miercoles", "2027-02-10T12:00:00-03:00", "light", 390, 844]]) {
    const { page, caja, foto, sano, cerrar } = await abrir(width, height, theme, date); await foto(n);
    if (n === "entreno") { assert.equal(await page.locator("#go-week").getAttribute("data-dia"), ""); assert.equal(await page.locator("#hoy-caja.junta").count(), 0); }
    if (n === "noche") { assert.match(await page.locator("#rafi-hora.alerta").innerText(), /Falta tu entreno/); assert.ok((await caja("#rafi-hora")).b <= (await caja("#hoy-caja")).b); }
    if (n === "miercoles") { assert.equal(Math.round(await page.locator("#h-steps-bar").evaluate((e) => e.getBoundingClientRect().width / e.parentElement.getBoundingClientRect().width * 100)), 100); assert.match(await page.locator("#h-steps").innerText(), /Meta cumplida/); }
    await sano(n);
    // Sin próximo cofre (ya ganó todos), las otras dos ocupan la fila entera.
    if (n === "miercoles") { await page.evaluate(() => { document.querySelector("#prox-cofre").hidden = true; }); assert.ok((await caja("#h-week-ring")).w > width * .4 && (await caja("#h-min")).r > width - 20); }
    await cerrar();
  }
  console.log("Hoy browser: tres bloques unidos, ver todo y 1,2 altos OK");
} finally { await browser.close(); server.close(); }

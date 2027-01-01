// Campanita, pantalla de avisos, recordatorios del teléfono y regalos que viajan con la cuenta. Datos y API ficticios.
// Uso: node scripts/test-avisos-browser.mjs [carpeta-de-capturas]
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
const API = "https://api-staging.elesfit.com.ar", cuenta = { guardado: true, abiertos: [1], podio: [], diasPodio: [], cofres: [7], puesto: "vincha" }, mandados = [], horarios = [];
function responder(r, body) {
  if (r === "/v1/reto90/premios") { if (body) { mandados.push(body); Object.assign(cuenta, body); } return { ok: true, ...cuenta }; }
  if (r === "/v1/reto90/push") { if (body) horarios.push(body); return { ok: true, clave: Buffer.alloc(65, 4).toString("base64url") }; }
  if (r.endsWith("/community/channel")) return { ok: true, messages: [{ id: "8200000000000-aaaaaaaa", text: "Mañana subo el video de la semana 2.", createdAt: "2027-02-11T14:00:00Z", reactions: {} }] };
  if (r.endsWith("/community/friends")) return { ok: true, people: [{ who: "persona-ficticia", name: "Persona Ficticia", state: "recibida" }] };
  return null;
}
const STORE = "elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90";
// Semana 2, jueves: tres semanas de registros a medio llenar, como una persona real al empezar.
const w = (s, p, h) => ({ s, ci: 0, ct: 0, nt: "", p, h, sessionModalities: ["gym", "gym", "gym", "gym"] });
const serie = (kg, reps) => [{ kg, reps, done: 1 }];
const SEED = {
  v: 1, guiaRafi: 2, name: "Atleta de prueba", lugar: "gym", grupo: "ene27", L: {}, shop: {}, bk: 0,
  guias: { inicio: 1, semana: 1, reto: 1, comunidad: 1, progreso: 1, todo: 1, racha: 1 },
  c: { 1: { peso: "80", cintura: "90" } }, f: {},
  sets: { "f1a|0|1|0": serie("115", "12"), "f1a|0|2|0": serie("123", "14"), "f1a|1|1|0": serie("60", "10"), "f1b|0|2|1": serie("114", "12") },
  w: { 1: w([1, 1, 1, 0], [4000, 0, 9000, 0, 5000, 0, 9000], [1, 0, 1, 0, 1, 0, 1]), 2: w([1, 1, 0, 0], [9000, 9000, 9000, 0, 0, 0, 0], [1, 1, 1, 0, 0, 0, 0]) }
};

async function openApp(context, date, { manifest = null, mediaRequests = null, iphone = false } = {}) {
  const page = await context.newPage();await page.addLocatorHandler(page.locator('dialog.cf-cer[open]'),()=>page.locator('.cf-cer .cf-x').click(),{noWaitAfter:true});await page.addLocatorHandler(page.locator('dialog.ci[open]'),()=>page.locator('.ci [data-ci=seguir]').click(),{noWaitAfter:true});page.addLocatorHandler(page.locator('.streak-cel,.rf-fiesta'),()=>page.locator('#sc-continue').click(),{noWaitAfter:true}); // el aviso de logros se cierra como lo haría la persona

  await page.clock.setFixedTime(new Date(date));
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.startsWith(API) && route.request().method() !== "OPTIONS") { const r = responder(url.slice(API.length), route.request().postDataJSON()); if (r) return route.fulfill({ headers: { "access-control-allow-origin": base }, json: r }); }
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
  await page.addInitScript((iphone) => {
    const llamadas = window.__av = []; let permiso = false;
    if (iphone) { // la web agregada al inicio, sin la app de Android
      let sub = null; const reg = { scope: new URL("./", location.href).href, pushManager: { getSubscription: async () => sub, subscribe: async () => (sub = { endpoint: "https://web.push.apple.com/ficticia", unsubscribe: async () => { sub = null; } }) } };
      Object.defineProperty(navigator, "serviceWorker", { value: { ready: Promise.resolve(reg), register: async () => reg, addEventListener() {}, removeEventListener() {} } });
      window.Notification = { permission: "default", requestPermission: async () => (window.Notification.permission = "granted") }; window.PushManager ||= class {}; return;
    }
    const Avisos = { estado: async () => ({ permiso }), pedir: async () => { permiso = true; return { permiso }; }, programar: async (x) => { llamadas.push(["programar", x]); return { puestos: x.lista.length }; }, widget: async (x) => { llamadas.push(["widget", x]); }, cancelar: async () => { llamadas.push(["cancelar"]); }, destino: async () => ({ ir: "" }), addListener: async () => ({ remove() {} }) };
    window.Capacitor = { getPlatform: () => "android", isPluginAvailable: (n) => n === "Avisos", Plugins: { Avisos } };
  }, iphone);
  await page.goto(base + "/mapa/");
  await page.waitForFunction(() => document.body.classList.contains("authorized"));
  return { page, errors };
}
const b = await chromium.launch({ args: ["--no-sandbox"] });
try {
  for (const [width, height] of [[360, 640], [390, 844]].filter(([w]) => !process.env.PARTE || w === +process.env.PARTE)) {
    Object.assign(cuenta, { abiertos: [1], puesto: "vincha" }); mandados.length = 0;
    const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: "block", timezoneId: "America/Argentina/Buenos_Aires", reducedMotion: "reduce" });
    c.setDefaultTimeout(9000); const { page, errors } = await openApp(c, "2027-02-11T12:00:00-03:00"), foto = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, `${n}-${width}.png`) }); };
    await page.waitForFunction(() => document.querySelector("#top-av")?.dataset.hay === "1", null, { timeout: 9000 });
    // El celular nuevo recibe lo ganado en el anterior, con lo que Rafi llevaba puesto.
    const g = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), STORE);
    assert.equal(g.regalos.puesto, "vincha"); assert.deepEqual(g.regalos.abiertos, [1]); assert.ok(g.cofres.abiertos.includes(7));
    await page.waitForTimeout(1500);
    // La cabecera entra entera y nada se pisa.
    const cab = await page.evaluate(() => [...document.querySelectorAll(".top .wrap > *")].filter((x) => x.offsetWidth).map((x) => { const r = x.getBoundingClientRect(); return [x.id || x.className, r.left, r.right, r.width]; }));
    cab.forEach(([n, l, r], i) => { assert.ok(l >= 0 && r <= width, `${n} sale de la pantalla`); if (i) assert.ok(l >= cab[i - 1][2] - .5, `${n} pisa a ${cab[i - 1][0]}`); });
    await foto("campana"); await page.locator("#top-av").click(); await page.waitForSelector("#v-avisos.on .av-f");
    const t = await page.locator("#av-box").innerText(); assert.match(t, /Mensaje de Leandro/); assert.match(t, /Persona Ficticia te mandó una solicitud/);
    assert.equal(await page.locator("#top-av").getAttribute("data-hay"), "", "al abrir queda visto"); assert.ok(await page.locator(".av-f.nuevo").count(), "pero se ve cuáles eran nuevos");
    await foto("avisos"); assert.equal(await page.locator('[data-avq="entreno"]').count(), 0);
    await page.evaluate(() => { window.__av.length = 0; }); await page.locator('[data-avq="activo"]').click(); await page.waitForSelector('[data-avq="entreno"]');
    await page.waitForFunction(() => window.__av.some((x) => x[0] === "programar" && x[1].lista.length));
    const p = await page.evaluate(() => window.__av.filter((x) => x[0] === "programar").at(-1)[1]); assert.equal(p.grupo, "ene27"); assert.equal(p.api, API); assert.equal(p.canal, true); assert.equal(p.visto, "8200000000000-aaaaaaaa"); assert.equal(p.lista[0].titulo.startsWith("Cuidá tu racha") || p.lista[0].titulo === "¿Cargaste tu día?" || p.lista[0].titulo === "Hoy toca entrenar", true);
    const w = await page.evaluate(() => window.__av.filter((x) => x[0] === "widget").at(-1)?.[1]); assert.equal(w.dia, "2027-02-11"); assert.ok(w.texto.length <= 80);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await foto("avisos-ajustes");
    await page.locator('[data-avq="racha"]').click(); await page.waitForFunction(() => { const l = window.__av.filter((x) => x[0] === "programar").at(-1)[1].lista; return l.length && l.every((a) => a.titulo === "Hoy toca entrenar"); });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    // Comida del día: Rafi lo festeja y la curva vacía muestra dónde empieza.
    await page.evaluate(() => scrollTo(0, 0)); await page.locator('.nav [data-v="inicio"]').click(); await page.locator("#h-food-btn").scrollIntoViewIfNeeded(); await page.locator("#h-food-btn").click(); await page.waitForSelector("#toast.on[data-tono=logro] img"); assert.match(await page.locator("#toast").innerText(), /Comidas/); await foto("comida");
    await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.c = {}; localStorage.setItem(k, JSON.stringify(s)); }, STORE); await page.reload(); await page.waitForFunction(() => document.body.classList.contains("authorized"));
    await page.waitForTimeout(1500);
    await page.locator('.nav [data-v="progreso"]').click(); await page.waitForSelector(".pg-chart .pv"); assert.match(await page.locator(".pg-chart").innerText().catch(() => page.locator(".pg-chart").textContent()), /Acá empieza/); await foto("progreso-vacio");
    assert.deepEqual(errors, []); await c.close();
    // iPhone: se prenden desde la misma pantalla; al servidor van los horarios, nunca el texto.
    horarios.length = 0; const ci = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: "block", timezoneId: "America/Argentina/Buenos_Aires", reducedMotion: "reduce", colorScheme: width === 360 ? "light" : "dark" });
    ci.setDefaultTimeout(9000); const i = await openApp(ci, "2027-02-11T12:00:00-03:00", { iphone: true }); await i.page.waitForFunction(() => document.querySelector("#top-av")?.dataset.hay === "1"); await i.page.waitForTimeout(1500);
    await i.page.locator("#top-av").click(); await i.page.locator('[data-avq="activo"]').click(); await i.page.waitForSelector('[data-avq="entreno"]');
    for (let n = 0; n < 40 && !horarios.length; n++) await i.page.waitForTimeout(100);
    assert.deepEqual(Object.keys(horarios.at(-1)).sort(), ["canal", "endpoint", "horas", "visto"]); assert.ok(horarios.at(-1).horas.length); assert.doesNotMatch(JSON.stringify(horarios), /entrenar|racha|Rutina/);
    await i.page.evaluate(() => scrollTo(0, document.body.scrollHeight)); if (shots) await i.page.screenshot({ path: path.join(shots, `avisos-iphone-${width}.png`) });
    await i.page.locator('[data-avq="activo"]').click(); for (let n = 0; n < 40 && !horarios.at(-1).borrar; n++) await i.page.waitForTimeout(100); assert.deepEqual(horarios.at(-1), { borrar: true });
    assert.deepEqual(i.errors, []); await ci.close();
  }
  console.log("Avisos y regalos en la cuenta: OK");
} finally { await b.close(); server.close(); }

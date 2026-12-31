// Pruebas de navegador para Tarea 4:
// 4.1 Tu punto de partida · 4.2 Pasos a mano con captura · 4.3 Respaldo y recuperación por etapa.
// Todo en memoria con datos ficticios; no toca servicios reales ni cuentas reales.
import http from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

let chromium;
try { ({ chromium } = await import("playwright")); }
catch { ({ chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright")); }

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const file = path.resolve(root, "." + decodeURIComponent(url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname));
  try {
    if (!file.startsWith(root + path.sep)) throw Error();
    const body = await readFile(file);
    res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream");
    res.end(body);
  } catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const base = `http://127.0.0.1:${server.address().port}`;
const API = "https://api.elesfit.com.ar";
const KEY = "elesfit-mapa-v1:elesfit-90:qa-inicio-user:ELESFIT_90";
const SHOT_DIR = process.env.SHOT_DIR || "";
if (SHOT_DIR) await mkdir(SHOT_DIR, { recursive: true });

// 1x1 PNG sintético para probar la captura local de pasos.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64"
);

const docs = new Map();
let rev = 0;
let nowIso = "2027-02-02T15:00:00Z"; // Martes de semana 1 (día 1 abierto)
let remoteMeta = { editionId: "ELESFIT_90", groupId: "ene27", stage: "reto" };
let remoteWrites = 0;
let photoUploadCalls = 0;

function store(id, body, field) {
  if (!body) {
    const d = docs.get(id);
    return { ok: true, enabled: true, [field]: d?.data ?? null, revision: d?.revision ?? null, ...remoteMeta };
  }
  remoteWrites++;
  if ((docs.get(id)?.revision ?? null) !== body.revision) return null;
  docs.set(id, { data: body[field], revision: `2027-02-02T15:00:0${++rev % 10}.${String(rev).padStart(6, "0")}Z` });
  return store(id, null, field);
}

let browser;
try {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: ["--no-sandbox"],
  });
  const pageErrors = [];

  async function openPhone({ width = 390, height = 844, nativeSensor = false, seed = null } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block" });
    ctx.setDefaultTimeout(10000);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => pageErrors.push(e.message));
    await page.addInitScript(({ nativeSensor: hasNative, key, initial }) => {
      // Saltar animación de inicio en pruebas determinísticas
      const n = new Date();
      const k = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
      localStorage.setItem("elesfit-boot-day", k);
      if (initial && !localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(initial));
      }
      if (hasNative) {
        window.Capacitor = {
          isNativePlatform: () => true,
          getPlatform: () => "android",
          isPluginAvailable: (name) => name === "StepCounter",
          Plugins: {
            StepCounter: {
              prepare: async () => ({ prepared: true }),
              getToday: async () => ({ running: true, day: "2027-02-02", steps: 4200 }),
              start: async () => ({ running: true }),
              stop: async () => ({ running: false }),
            },
          },
        };
      }
    }, { nativeSensor, key: KEY, initial: seed });

    await page.route("**/*", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.href === `${base}/mapa/firebase-config.js`) {
        return route.fulfill({ contentType: "text/javascript", body: `export const firebaseConfig={projectId:'elesfit-90'};export const apiBase='${API}';` });
      }
      if (url.origin === base) return route.continue();
      const headers = {
        "access-control-allow-origin": base,
        "access-control-allow-headers": "authorization, content-type",
        "access-control-allow-methods": "GET, POST, OPTIONS",
      };
      if (url.pathname.endsWith("firebase-app.js")) {
        return route.fulfill({ headers, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
      }
      if (url.pathname.endsWith("firebase-auth.js")) {
        return route.fulfill({
          headers,
          contentType: "text/javascript",
          body: `const user={uid:'qa-inicio-user',getIdToken:async()=>'synthetic-token'};const auth={currentUser:user};export const getAuth=()=>auth;export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};`,
        });
      }
      if (!url.hostname.endsWith("elesfit.com.ar")) return route.abort();
      if (req.method() === "OPTIONS") return route.fulfill({ headers, status: 204 });
      const body = req.method() === "POST" ? req.postDataJSON() : null;
      const send = (x) => (x ? route.fulfill({ headers, json: x }) : route.fulfill({ headers, status: 409, json: { ok: false } }));

      if (url.pathname === "/v1/platform/access") {
        return send({
          ok: true,
          serverNow: nowIso,
          modules: {
            reto90: { editionId: "ELESFIT_90", state: "read-write", groupId: "ene27", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" },
            coaching: { state: "development", allowed: false },
            reto90Editions: [],
          },
        });
      }
      if (url.pathname === "/v1/ranking/consent") return send({ ok: true, consent: false, displayName: null });
      if (url.pathname === "/v1/reto90/eps/ranking") return send({ ok: true, enabled: true, published: false, rows: [] });
      if (url.pathname === "/v1/reto90/initial-photo") { photoUploadCalls++; return send({ ok: false }, 404); }
      if (url.pathname === "/v1/reto90/weekly-progress") return send(store(`week-${url.searchParams.get("week")}`, body, "data"));
      if (url.pathname === "/v1/reto90/assessment") return send(store(`control-${url.searchParams.get("day")}`, body, "data"));
      if (url.pathname === "/v1/reto90/current-goal") return send(store("goal", body, "goal"));
      if (url.pathname === "/v1/reto90/initial-control") return send({ ok: true, enabled: false, baseline: null, revision: null });
      return route.fulfill({ headers, status: 404, json: { ok: false } });
    });

    await page.addLocatorHandler(page.locator(".streak-cel,.rf-fiesta,.badge-cel"), () => page.locator("#sc-continue").click(), { noWaitAfter: true });
    await page.goto(`${base}/mapa/`);
    await page.waitForFunction(() => document.body.classList.contains("authorized"));
    return { ctx, page };
  }

  // ---------- 1. Primer ingreso: Bienvenida -> 4.1 Tu punto de partida -> 4.3 Oferta respaldo ----------
  const p1 = await openPhone({ width: 390, height: 844 });
  await p1.page.locator("#welcome.on").waitFor();
  await p1.page.locator("#w-name").fill("Sofi");
  await p1.page.locator("#w-n1").click();
  await p1.page.locator("#w-nc").click();
  await p1.page.locator("#w-n2").click(); await p1.page.locator("#w-n3").click();
  await p1.page.locator("#w-go").click();
  // La guía de Rafi se abre primero y el punto de partida espera a que se cierre.
  await p1.page.locator("#guia-rafi .gr-saltar").waitFor({ state: "visible", timeout: 20000 });
  await p1.page.locator("#guia-rafi .gr-saltar").click();

  // 4.1 Tu punto de partida aparece automáticamente
  await p1.page.locator("#inicio-partida-modal.on").waitFor();
  const partidaText = await p1.page.locator("#inicio-partida-modal").innerText();
  assert.ok(partidaText.includes("Es opcional y privado. Sirve para ver tu cambio. No se muestra en la comunidad ni en el ranking."));
  assert.doesNotMatch(partidaText, /enfermedad|lesi[oó]n|medicaci[oó]n|embarazo|documento|dni|direcci[oó]n/i);
  if (SHOT_DIR) await p1.page.screenshot({ path: path.join(SHOT_DIR, "t4_partida_390.png") });

  // Validación de límites (0 rechazado)
  await p1.page.locator("#ip-peso").fill("0");
  await p1.page.locator("#ip-partida-save").click();
  await p1.page.locator("#ip-partida-err:not([hidden])").waitFor();

  // Cargar datos válidos y guardar
  await p1.page.locator("#ip-goal").selectOption("muscle");
  await p1.page.locator("#ip-peso").fill("68,5");
  await p1.page.locator("#ip-cin").fill("78");
  await p1.page.locator("#ip-cad").fill("96");
  await p1.page.locator("#ip-partida-save").click();
  await p1.page.locator("#inicio-partida-modal.on").waitFor({ state: "detached" });

  const savedAfterStart = await p1.page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  assert.equal(savedAfterStart.goal, "muscle");
  assert.deepEqual(savedAfterStart.c[1], { peso: "68.5", cin: "78", cad: "96" });

  // 4.3 Oferta de respaldo
  // Sin entrenos todavía no se ofrece nada: recién después del primero guardado.
  await p1.page.waitForTimeout(700);
  assert.equal(await p1.page.locator("#inicio-backup-modal.on").count(), 0, "sin entrenos no ofrece respaldo");
  await p1.page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.w[1] = { h: [0,0,0,0,0,0,0], ci: 0, ct: 0, nt: "", p: [0,0,0,0,0,0,0], ...s.w[1], s: [1,0,0,0] }; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await p1.page.reload();
  await p1.page.waitForFunction(() => document.body.classList.contains("authorized"));
  await p1.page.locator("#inicio-backup-modal.on").waitFor();
  const offerText = await p1.page.locator("#inicio-backup-modal").innerText();
  assert.ok(offerText.includes("Guardar mi avance en mi cuenta"));
  assert.ok(offerText.includes("Ahora no"));
  assert.ok(offerText.includes("fotos de los controles"));
  assert.ok(offerText.includes("capturas"));
  assert.ok(offerText.includes("notas"));
  if (SHOT_DIR) await p1.page.screenshot({ path: path.join(SHOT_DIR, "t4_respaldo_oferta_390.png") });

  // Decir «Ahora no» no sube nada y pospone 1 semana
  await p1.page.locator("#ip-backup-later").click();
  await p1.page.locator("#inicio-backup-modal.on").waitFor({ state: "detached" });
  assert.equal(docs.size, 0, "Ahora no no sube nada a la cuenta");

  // Comprobar que los valores de 4.1 ya aparecen en el control inicial (Cuerpo ya queda Listo ✓ y no se piden dos veces)
  await p1.page.locator('.nav [data-v="progreso"]').click();
  await p1.page.locator("#guia-rafi .gr-saltar").click(); // recorrido corto de Progreso, la primera vez
  await p1.page.locator('#v-progreso [data-ctl="1"]').click();
  await p1.page.locator('#s-body details.ct-part[data-part="0"].ok').waitFor();
  await p1.page.locator('#s-body details.ct-part[data-part="0"] summary').click();
  await p1.page.locator('#s-body input[data-c="peso"]').waitFor();
  assert.equal(await p1.page.locator('#s-body input[data-c="peso"]').inputValue(), "68.5");
  assert.equal(await p1.page.locator('#s-body input[data-c="cin"]').inputValue(), "78");
  assert.equal(await p1.page.locator('#s-body input[data-c="cad"]').inputValue(), "96");
  await p1.page.locator("#s-close").click();

  // Recargar 2 días después: NO debe volver a ofrecer el respaldo todavía
  nowIso = "2027-02-04T15:00:00Z";
  await p1.page.reload();
  await p1.page.waitForFunction(() => document.body.classList.contains("authorized"));
  await p1.page.waitForTimeout(700);
  assert.equal(await p1.page.locator("#inicio-backup-modal.on").count(), 0, "no insiste antes de los 7 días");

  // Avanzar a +7 días desde el rechazo: vuelve a recordar una vez por semana
  nowIso = "2027-02-09T15:05:00Z";
  await p1.page.reload();
  await p1.page.waitForFunction(() => document.body.classList.contains("authorized"));
  await p1.page.locator("#inicio-backup-modal.on").waitFor();

  // Activar respaldo con el botón principal
  await p1.page.locator("#ip-backup-enable").click();
  await p1.page.locator("#inicio-backup-modal.on").waitFor({ state: "detached" });
  await p1.page.waitForFunction(() => true);
  assert.equal(docs.get("goal")?.data, "muscle");
  assert.equal(docs.get("control-1")?.data?.metrics?.peso, "68.5");

  // ---------- 2. 4.2 Pasos a mano sin sensor: guardar pasos + captura local ----------
  nowIso = "2027-02-02T15:00:00Z";
  await p1.page.reload();
  await p1.page.waitForFunction(() => document.body.classList.contains("authorized"));
  await p1.page.locator("#h-steps").click();
  await p1.page.locator("#dy-in").waitFor();
  await p1.page.locator("#dy-in").fill("8400");
  await p1.page.locator("#dy-in").blur();
  await p1.page.waitForTimeout(250);

  // Pasos guardados aunque falte la captura
  const stateSteps = await p1.page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  assert.equal(stateSteps.w[1].p[1], 8400, "pasos manuales se guardan aunque falte captura");
  const scCard = p1.page.locator('[data-sc-card="sc-1"]');
  await scCard.waitFor();
  assert.equal(await scCard.locator(".ip-sc-rec").isVisible(), false, "la explicación larga arranca plegada"); assert.match(await scCard.innerText(), /Subí una captura semanal de tu app de salud/);
  await scCard.locator(".ip-sc-mas summary").click();
  const scTextBefore = await scCard.innerText();
  assert.ok(scTextBefore.includes("Falta tu captura"));
  assert.ok(scTextBefore.includes("Podés usar la app que ya trae tu celular: Salud en iPhone, Samsung Health en Samsung o Google Fit en otros Android. Más adelante vamos a sumar la conexión automática."));
  assert.doesNotMatch(scTextBefore, /verificado/i);
  if (SHOT_DIR) await p1.page.screenshot({ path: path.join(SHOT_DIR, "t4_pasos_falta_390.png") });

  // Subir captura semanal local (no va al servidor)
  await p1.page.locator('input[data-ph="sc-1"]').setInputFiles({ name: "pasos.png", mimeType: "image/png", buffer: TINY_PNG });
  await p1.page.locator('[data-sc-status="sc-1"].ok').waitFor();
  assert.equal(await p1.page.locator('[data-sc-status="sc-1"]').innerText(), "Captura cargada");
  assert.equal(photoUploadCalls, 0, "la captura nunca se sube al servidor");
  if (SHOT_DIR) await p1.page.screenshot({ path: path.join(SHOT_DIR, "t4_pasos_cargada_390.png") });

  // Forzar sincronización del respaldo con los 8400 pasos antes de probar reinstalación
  await p1.page.locator('[data-act="close-day"]').click();
  await p1.page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.visibilityState;
  });
  await p1.page.waitForTimeout(400);
  assert.equal(docs.get("week-1")?.data?.habits?.steps?.[1], 8400);
  await p1.ctx.close();

  // ---------- 3. 4.2 Android con sensor nativo: no pide captura ----------
  const pNative = await openPhone({
    width: 390,
    height: 844,
    nativeSensor: true,
    seed: { v: 1, guiaRafi: 2, name: "Santi", lugar: "gym", w: { 1: { s: [0, 0, 0, 0], h: [0, 0, 0, 0, 0, 0, 0], p: [0, 4200, 0, 0, 0, 0, 0], ci: 0 } }, L: {}, sets: {}, c: {} },
  });
  await pNative.page.locator('.nav [data-v="reto"]').click();
  await pNative.page.locator('[data-reto="mapa"]').click();
  await pNative.page.locator('[data-w="1"]').click();
  await pNative.page.locator("#wk-habits").waitFor();
  assert.equal(await pNative.page.locator('[data-sc-card="sc-1"]').count(), 0, "Android con sensor no pide captura");
  await pNative.ctx.close();

  // ---------- 4. 4.3 Reinstalación: Empezar vacío no borra, Recuperar restaura todo ----------
  const writesBeforeEmpty = remoteWrites;
  const pEmpty = await openPhone({ width: 390, height: 844 });
  await pEmpty.page.locator("#inicio-restore-modal.on").waitFor();
  const restoreText = await pEmpty.page.locator("#inicio-restore-modal").innerText();
  assert.ok(restoreText.includes("Encontramos tu avance de esta etapa"));
  assert.ok(restoreText.includes("Recuperar mi avance"));
  assert.ok(restoreText.includes("Empezar vacío"));
  assert.ok(restoreText.includes("fotos de los controles"));
  assert.ok(restoreText.includes("capturas"));
  assert.ok(restoreText.includes("notas"));
  if (SHOT_DIR) await pEmpty.page.screenshot({ path: path.join(SHOT_DIR, "t4_recuperar_390.png") });

  await pEmpty.page.locator("#ip-restore-empty").click();
  await pEmpty.page.locator("#inicio-restore-modal.on").waitFor({ state: "detached" });
  assert.equal(remoteWrites, writesBeforeEmpty, "Empezar vacío no escribe ni borra en la cuenta");
  assert.equal(docs.get("week-1")?.data?.habits?.steps?.[1], 8400);
  await pEmpty.ctx.close();

  // Recuperar en celular limpio (vacío)
  const pRec = await openPhone({ width: 390, height: 844 });
  await pRec.page.locator("#inicio-restore-modal.on").waitFor();
  await pRec.page.locator("#ip-restore-go").click();
  await pRec.page.waitForFunction((k) => JSON.parse(localStorage.getItem(k) || "{}").w?.[1]?.p?.[1] === 8400, KEY);
  const recovered = await pRec.page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  assert.equal(recovered.w[1].p[1], 8400);
  assert.equal(recovered.c[1].peso, "68.5");
  assert.equal(recovered.goal, "muscle");
  await pRec.ctx.close();

  // ---------- 5. 4.3 Cuenta de otra edición o etapa: no ofrece nada ----------
  remoteMeta = { editionId: "ELESFIT_90_E02", groupId: "ene27", stage: "reto" };
  const pOtherEdition = await openPhone({ width: 390, height: 844 });
  await pOtherEdition.page.waitForTimeout(700);
  assert.equal(await pOtherEdition.page.locator("#inicio-restore-modal.on").count(), 0, "otra edición no ofrece recuperar");
  assert.equal(await pOtherEdition.page.locator("#bk-alert").isHidden(), true);
  await pOtherEdition.ctx.close();

  remoteMeta = { editionId: "ELESFIT_90", groupId: "ene27", stage: "beta" };
  const pOtherStage = await openPhone({ width: 390, height: 844 });
  await pOtherStage.page.waitForTimeout(700);
  assert.equal(await pOtherStage.page.locator("#inicio-restore-modal.on").count(), 0, "datos de beta no se ofrecen en el reto");
  await pOtherStage.ctx.close();
  remoteMeta = { editionId: "ELESFIT_90", groupId: "ene27", stage: "reto" };

  // ---------- 6. Capturas a 360x640 (y comprobar sin desborde horizontal) ----------
  if (SHOT_DIR) {
    const p360 = await openPhone({ width: 360, height: 640 });
    await p360.page.locator("#inicio-restore-modal.on").waitFor();
    assert.equal(await p360.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "sin desborde en recuperar 360");
    await p360.page.screenshot({ path: path.join(SHOT_DIR, "t4_recuperar_360.png") });
    await p360.page.locator("#ip-restore-empty").click();

    await p360.page.locator("#w-name").fill("Sofi");
    await p360.page.locator("#w-n1").click();
    await p360.page.locator("#w-nc").click();
    await p360.page.locator("#w-n2").click(); await p360.page.locator("#w-n3").click();
    // Personaje del mapa: se elige en la bienvenida y todo entra sin tapar el botón.
    await p360.page.locator('#w-mapa [data-quien="f"]').click();
    assert.equal(await p360.page.locator('#w-mapa [data-quien="f"]').getAttribute("aria-pressed"), "true");
    assert.equal(await p360.page.evaluate(() => localStorage.getItem("e90-hero")), "f");
    await p360.page.screenshot({ path: path.join(SHOT_DIR, "bienvenida-personaje-360.png") });
    await p360.page.locator("#w-go").click();
    // Primero saluda Rafi; el punto de partida espera a que termine.
    await p360.page.locator("#guia-rafi").getByText("Saltar", { exact: true }).click();
    await p360.page.locator("#inicio-partida-modal.on").waitFor();
    assert.equal(await p360.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "sin desborde en partida 360");
    await p360.page.screenshot({ path: path.join(SHOT_DIR, "t4_partida_360.png") });
    await p360.page.locator("#ip-partida-skip").click();

  // Sin entrenos todavía no se ofrece nada: recién después del primero guardado.
  await p360.page.waitForTimeout(700);
  assert.equal(await p360.page.locator("#inicio-backup-modal.on").count(), 0, "sin entrenos no ofrece respaldo");
  await p360.page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.w[1] = { h: [0,0,0,0,0,0,0], ci: 0, ct: 0, nt: "", p: [0,0,0,0,0,0,0], ...s.w[1], s: [1,0,0,0] }; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await p360.page.reload();
  await p360.page.waitForFunction(() => document.body.classList.contains("authorized"));
    await p360.page.locator("#inicio-backup-modal.on").waitFor();
    assert.equal(await p360.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "sin desborde en oferta respaldo 360");
    await p360.page.screenshot({ path: path.join(SHOT_DIR, "t4_respaldo_oferta_360.png") });
    await p360.page.locator("#ip-backup-later").click();

    await p360.page.locator("#h-steps").click();
    await p360.page.locator('[data-sc-card="sc-1"]').waitFor();
    await p360.page.waitForTimeout(350);
    await p360.page.locator('[data-sc-card="sc-1"]').scrollIntoViewIfNeeded();
    await p360.page.waitForTimeout(150);
    assert.equal(await p360.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "sin desborde en pasos 360");
    await p360.page.screenshot({ path: path.join(SHOT_DIR, "t4_pasos_falta_360.png") });
    await p360.ctx.close();
  }

  assert.deepEqual(pageErrors, [], `Errores de página: ${pageErrors.join("; ")}`);
  console.log("Inicio y pasos browser: punto de partida, captura manual sin sensor, silencio con sensor nativo, oferta/recordatorio semanal, reinstalación/recuperación, Empezar vacío y aislamiento de edición/etapa OK");
} finally {
  await browser?.close();
  server.close();
}

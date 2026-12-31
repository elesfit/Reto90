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
const shots = process.argv[2];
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
const week = (s) => ({ s, ci: 0, ct: 0, nt: "", p: [0, 0, 0, 0, 0, 0, 0], h: [0, 0, 0, 0, 0, 0, 0] });
const SEED = {
  v: 1, name: "Atleta de prueba", lugar: "gym", grupo: "ene27", L: { "f3a|0|11|2": "40 kg × 8" },
  sets: { "f3a|0|11|2": [{ kg: "40", reps: "8", done: 1 }] }, shop: {}, bk: 0, c: {},
  w: Object.fromEntries(Array.from({ length: 13 }, (_, k) => [k + 1, week(k < 10 ? [1, 1, 1, 0] : k === 10 ? [1, 1, 0, 0] : [0, 0, 0, 0])]))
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

// The first exercise's title and its first set row must be fully inside the viewport, with the sheet unscrolled.
async function firstExerciseVisible(page) {
  await page.locator('#sheet.on[data-mode="train"]').waitFor();
  await page.waitForTimeout(450);
  const r = await page.evaluate(() => {
    const ex = document.querySelector("#s-body .exr"), row = ex.querySelector(".set-row"), b = row.getBoundingClientRect(), t = ex.querySelector(".ex-title").getBoundingClientRect();
    return { scroll: document.querySelector("#sheet").scrollTop, top: t.top, bottom: b.bottom, vh: innerHeight, forms: document.querySelectorAll("#s-body [data-c], #s-body [data-pw], #s-body #ctl-blk, #s-body .days").length, title: document.querySelector("#s-title").textContent };
  });
  assert.equal(r.scroll, 0); assert.ok(r.top >= 0 && r.bottom <= r.vh, `primer ejercicio fuera de pantalla: ${JSON.stringify(r)}`); assert.equal(r.forms, 0, "la vista de entrenamiento no debe tener formularios de control, peso ni hábitos");
  return r;
}
const shot = async (page, name) => { if (!shots) return; await page.waitForTimeout(450); await page.screenshot({ path: path.join(shots, name + ".png") }); };

// «Mi camino» vive en Reto › Mapa; la técnica se abre con el botón ▶ de cada ejercicio.
const openCamino = async (page) => {
  await page.locator('nav button[data-v="reto"]').tap(); await page.locator('[data-reto="mapa"]').tap(); await page.locator("#path [data-w]").first().waitFor();
};
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  // Semana normal: semana 11, viernes. Sesión 3 ya tiene una carga → es la sesión en curso.
  let { page, errors } = await openApp(ctx, "2027-04-16T12:00:00-03:00");
  await page.locator('nav button[data-v="semana"]').tap();
  let r = await firstExerciseVisible(page);
  assert.match(r.title, /^Sesión 3 · Rutina A/);
  assert.deepEqual(await page.locator("#s-body .tr-switch button").allTextContents(), ["✓ Sesión 1Rutina A", "✓ Sesión 2Rutina B", "Sesión 3Rutina A", "ExtraDía C · 30 minutos"]);
  await shot(page, "entrenar-semana-normal");
  // Cambiar de rutina sin perder lo registrado.
  await page.evaluate(() => document.querySelectorAll("#s-body .exr-fold").forEach((d) => { d.open = true; })); await page.locator('#s-body [data-set="f3a|1|11|2"][data-si="0"][data-field="kg"]').fill("12");
  await page.locator('#s-body textarea[data-sn="11|2"]').fill("Buena energía");
  await page.locator('#s-body .tr-switch [data-i="0"]').tap();
  assert.match(await page.locator("#s-title").textContent(), /^Sesión 1/);
  await page.locator('#s-body .tr-switch [data-i="2"]').tap();
  assert.equal(await page.locator('#s-body [data-set="f3a|0|11|2"][data-si="0"][data-field="kg"]').inputValue(), "40");
  assert.equal(await page.locator('#s-body [data-set="f3a|1|11|2"][data-si="0"][data-field="kg"]').inputValue(), "12");
  assert.equal(await page.locator('#s-body textarea[data-sn="11|2"]').inputValue(), "Buena energía");
  // The optional Día C opens on Saturday: it can be viewed but says so.
  await page.locator('#s-body .tr-switch [data-i="3"]').tap();
  await page.getByText("Esta sesión se puede registrar desde el sábado.").waitFor();
  // Técnica del Día C: animación de fotogramas del hip thrust, sin video.
  await page.locator("#s-body .exr-fold .exf-play").first().tap();
  await page.locator('#s-body details.tech .tech-anim[data-ex="ef-reto-hip-thrust-banco"][data-ready]').first().waitFor();
  assert.equal(await page.locator("#s-body details.tech video").count(), 0);
  await page.locator("#s-close").tap(); await page.locator("#sheet:not(.on)").waitFor({ state: "attached" });
  // Reto 90 → ficha semanal → Ir a la rutina.
  await openCamino(page);
  await page.locator('#path [data-w="11"]').tap();
  await page.locator('#sheet.on[data-mode="week"]').waitFor();
  assert.equal(await page.locator("#s-body #ctl-blk").count(), 0);
  assert.deepEqual(await page.locator("#s-body .wk-links button").allTextContents(), ["Hábitos", "Pasos", "Check-in"]);
  await page.waitForTimeout(450);
  const go = await page.locator("#s-body .tr-go").boundingBox(); assert.ok(go.y + go.height <= 640, "«Ir a la rutina» debe verse sin scroll");
  await shot(page, "reto90-semana-normal");
  await page.locator("#s-body .tr-go").tap();
  await firstExerciseVisible(page);
  assert.deepEqual(errors, []);
  await page.close();

  // Semana 13: el control final no está en la lista de rutinas.
  ({ page, errors } = await openApp(ctx, "2027-04-28T12:00:00-03:00"));
  await page.evaluate((key) => { const s = JSON.parse(localStorage.getItem(key)); s.w[11].s = [1, 1, 1, 0]; s.w[12].s = [1, 1, 1, 0]; localStorage.setItem(key, JSON.stringify(s)); }, STORE);
  await page.reload(); await page.waitForFunction(() => document.body.classList.contains("authorized"));
  await page.locator('nav button[data-v="semana"]').tap();
  r = await firstExerciseVisible(page);
  assert.match(r.title, /^Sesión 1 · Rutina A/);
  assert.equal(await page.locator("#s-body .tr-switch button").count(), 2);
  await shot(page, "entrenar-semana-13");
  await page.locator("#s-close").tap();
  await openCamino(page);
  await page.locator('#path [data-w="13"]').tap();
  await page.locator('#sheet.on[data-mode="week"]').waitFor();
  assert.equal(await page.locator("#s-body .wk-r").count(), 2);
  assert.doesNotMatch(await page.locator("#s-body .wk-routines").textContent(), /Pruebas finales/);
  assert.deepEqual(await page.locator("#s-body .wk-links button").allTextContents(), ["Hábitos", "Pasos", "Check-in", "Control día 90"]);
  await shot(page, "reto90-semana-13");
  await page.locator("#s-body .tr-go").tap();
  await firstExerciseVisible(page);
  // El acceso al control abre la ficha del día 90, con autorización y botones apilados.
  await page.locator("#s-close").tap();
  await page.locator('#path [data-w="13"]').tap();
  await page.locator('#s-body .wk-links [data-act="control"]').tap();
  await page.locator('#sheet.on[data-mode="control"] #assessment-account').waitFor();
  const [label, load, save] = await Promise.all(["#assessment-account label", "#assessment-load", "#assessment-save"].map((s) => page.locator(s).boundingBox()));
  assert.ok(label.y + label.height <= save.y && save.y + save.height <= load.y, `solapamiento: ${JSON.stringify({ label, load, save })}`);
  assert.equal(await page.locator('#s-body [data-act="ses"][data-i="2"]').count(), 1);
  await page.locator("#assessment-account").scrollIntoViewIfNeeded();
  await shot(page, "control-dia-90");
  await page.locator("#s-close").tap();
  // Progreso: controles y peso semanal. El respaldo local está en Mi cuenta → Respaldo y privacidad.
  await page.locator('nav button[data-v="progreso"]').tap();
  assert.equal(await page.locator("#prog .ctls [data-ctl]").count(), 4);
  await page.locator("#prog [data-pw-week]").fill("74,5");
  assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).w[13].pw, STORE), "74.5");
  await shot(page, "evolucion-controles");
  await page.locator("#me-btn").tap();
  await page.locator("#pf-sec-respaldo > summary").tap();
  assert.ok(await page.locator("#v-perfil #bk-card #bk-wa").isVisible());
  assert.deepEqual(errors, []);
  await page.close();

  // «Ver técnica» en Semana 1 con el piloto de demostraciones (staging): gimnasio y casa.
  const playable = (loc) => loc.evaluate((v) => new Promise((ok) => { if (v.readyState >= 2) return ok(true); v.addEventListener("loadeddata", () => ok(true), { once: true }); v.addEventListener("error", () => ok(false), { once: true }); setTimeout(() => ok(v.readyState >= 1), 8000); }));
  for (const lugar of ["gym", "casa"]) {
    const mediaRequests = [];
    ({ page, errors } = await openApp(ctx, "2027-02-01T12:00:00-03:00", { mediaRequests }));
    await page.evaluate(([key, l]) => { const s = JSON.parse(localStorage.getItem(key)); s.lugar = l; s.w[1].s = [0, 0, 0, 0]; delete s.w[1].sessionModalities; for (const k of Object.keys(s.sets)) if (k.split("|")[2] === "1") delete s.sets[k]; localStorage.setItem(key, JSON.stringify(s)); }, [STORE, lugar]);
    await page.reload(); await page.waitForFunction(() => document.body.classList.contains("authorized"));
    await page.locator('nav button[data-v="semana"]').tap();
    await firstExerciseVisible(page);
    assert.deepEqual(mediaRequests, [], "no media is requested before opening «Ver técnica»");
    await page.evaluate(() => document.querySelectorAll("#s-body .exr-fold").forEach((d) => { d.open = true; })); 
    const tech = (k) => page.locator("#s-body details.tech").nth(k);
    const openTech = (k) => page.locator("#s-body .exr-fold").nth(k).locator(".exf-play").tap();
    await openTech(0);
    // Sin videos: solo las animaciones de fotogramas de ELESFIT.
    await tech(0).locator(".tech-anim[data-ready] img.on").first().waitFor();
    assert.equal(await tech(0).locator("video").count(), 0);
    assert.deepEqual(await tech(0).locator(".tech-anim").evaluateAll((fs) => fs.map((f) => f.dataset.ex)), lugar === "gym" ? ["ef-ex-1760"] : ["ef-ex-1760", "ef-reto-goblet-mochila"]);
    assert.match(await tech(0).locator(".tech-anim img").last().getAttribute("src"), lugar === "gym" ? /ejercicios\/sentadilla-goblet\/f4\.webp$/ : /ejercicios\/sentadilla-goblet-mochila\/f4\.webp$/);
    assert.match(await tech(0).locator(".tech-steps").filter({ hasText: "Sentadilla goblet con mancuerna" }).textContent(), /Empujá el piso/);
    const clipsOf = async (k, ids) => { await openTech(k); await tech(k).locator(".tech-anim[data-ready]").first().waitFor(); assert.deepEqual(await tech(k).locator(".tech-anim").evaluateAll((fs) => fs.map((f) => f.dataset.ex)), ids); assert.equal(await tech(k).locator("video").count(), 0); };
    if (lugar === "gym") {
      await clipsOf(1, ["ef-ex-0576"]);
      await clipsOf(2, ["ef-ex-0861"]);
      // Hip thrust: solo la variante en banco tiene fotogramas; la de máquina no toma otra animación.
      await clipsOf(3, ["ef-reto-hip-thrust-banco"]);
      assert.match(await tech(3).locator(".tech-steps").filter({ hasText: "Hip thrust en banco" }).textContent(), /Apoyá la parte alta de la espalda/);
      await page.locator('#s-body [data-set="f1a|3|1|0"][data-si="0"][data-field="kg"]').fill("20");
      await page.locator('#s-body [data-set="f1a|3|1|0"][data-si="0"][data-field="reps"]').fill("12");
      assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).sets["f1a|3|1|0"][0].reps, STORE), "12");
    } else {
      // Puente de glúteos y remo con mancuerna o banda muestran sus propias animaciones.
      await clipsOf(2, ["ef-ex-0292", "ef-ex-3144"]);
      await clipsOf(3, ["ef-ex-3013"]);
    }
    assert.deepEqual(mediaRequests, [], "no se pide ningún video");
    await tech(0).scrollIntoViewIfNeeded();
    await shot(page, "tecnica-semana1-" + lugar);
    assert.deepEqual(errors, []);
    await page.close();
  }
  // En consulta la línea no debe transparentarse y los cuatro cierres dejan la misma calle libre.
  for (const width of [360, 390]) {
    const final = await browser.newContext({ viewport: { width, height: width === 360 ? 640 : 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
    const { page, errors } = await openApp(final, "2027-05-12T12:00:00-03:00");
    await openCamino(page);
    await page.locator("body.read-only #path .cam-sem.actual").waitFor();
    for (const theme of ["light", "dark"]) {
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
      const opacidades = await page.locator("#path .cam-sem").evaluateAll(xs => xs.map(x => getComputedStyle(x).opacity));
      assert.deepEqual(opacidades, Array(13).fill("1"));
      for (const n of [4, 8, 12, 13]) {
        const semana = await page.locator('#path [data-w="' + n + '"]').boundingBox();
        const base = await page.locator('[data-jefe="' + n + '"] .cam-base').boundingBox();
        assert.ok(semana.x + semana.width < base.x, "Semana " + n + " sobre la plataforma a " + width);
      }
      await shot(page, "terminado-" + width + "-" + theme);
    }
    // La segunda selección tiene que partir del cuadro visible, sin que la entrada
    // lateral de la vista ensanche la pantalla y cancele el viaje de la lente.
    await page.evaluate(async () => {
      const pill = document.querySelector(".nav-pill");
      await Promise.all(pill.getAnimations().map(a => a.finished));
    });
    const viaje = await page.evaluate(async () => {
      const pill = document.querySelector(".nav-pill");
      const caja = el => { const { x, width, height } = el.getBoundingClientRect(); return [x, width, height]; };
      document.querySelector('.nav [data-v="progreso"]').click();
      await Promise.resolve();
      const primero = pill.getAnimations()[0];
      primero.pause();
      primero.currentTime = 117;
      const desde = caja(pill), ancho = innerWidth;
      document.querySelector('.nav [data-v="comunidad"]').click();
      await Promise.resolve();
      const arranque = caja(pill), segundo = pill.getAnimations()[0];
      await segundo.finished;
      return { desde, arranque, ancho, duracion: segundo.effect.getTiming().duration,
        llegada: caja(pill), destino: caja(document.querySelector(".nav button.on")) };
    });
    assert.equal(viaje.ancho, width);
    assert.equal(viaje.duracion, 350);
    for (const [a, b] of [[viaje.desde, viaje.arranque], [viaje.llegada, viaje.destino]]) {
      assert.ok(a.every((n, i) => Math.abs(n - b[i]) < 0.1), "salto al cambiar de pestaña");
    }
    // En toques táctiles reales, :active achica el botón un instante; la lente igual debe quedar clavada.
    for (const tab of ["inicio", "reto", "progreso"]) {
      await page.locator(`.nav [data-v="${tab}"]`).tap();
    }
    await page.locator('.nav [data-v="comunidad"]').tap();
    await page.evaluate(async () => {
      const pill = document.querySelector(".nav-pill");
      await Promise.all(pill.getAnimations().map(a => a.finished.catch(() => {})));
    });
    const tactil = await page.evaluate(() => {
      const p = document.querySelector(".nav-pill").getBoundingClientRect();
      const b = document.querySelector(".nav button.on").getBoundingClientRect();
      return { dx: Math.abs(p.x - b.x), dw: Math.abs(p.width - b.width), overflow: document.documentElement.scrollWidth > innerWidth };
    });
    assert.ok(tactil.dx < 0.2 && tactil.dw < 0.2, `lente desalineada tras toque táctil a ${width}px: ${JSON.stringify(tactil)}`);
    assert.equal(tactil.overflow, false, `overflow horizontal tras toque táctil a ${width}px`);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator('.nav [data-v="reto"]').tap();
    assert.equal(await page.locator(".nav-pill").evaluate(el => el.getAnimations().length), 0);
    assert.deepEqual(errors, []);
    await final.close();
  }
  console.log("Ver técnica (piloto): only ELESFIT frame animations, exact variant only, no video requested, written steps and the routine keep working.");
  console.log("E01 navigation: Entrenar opens the routine with the first exercise visible at 360×640; Reto 90 reaches the routine without the control; week 13 keeps the final control out of the routine list; controls and weekly weight live in Progreso, backup in Perfil → Avanzado.");
} finally { await browser.close(); server.close(); }

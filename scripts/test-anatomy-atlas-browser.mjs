// Atlas muscular 3D en la pantalla Anatomía: prueba local en formato móvil.
// App real (mapa/) servida desde el repo, respuestas de Firebase y API
// ficticias, sin red externa. Cubre carga bajo demanda, giro y zoom, frente y
// espalda, selección tocando y por grupo, resaltado desde un ejercicio con y
// sin datos del catálogo, y la alternativa WebP si el 3D no carga.
// Uso: node scripts/test-anatomy-atlas-browser.mjs [carpeta-de-capturas]
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const shots = process.argv[2] || process.env.ATLAS_SHOTS_DIR || "";
const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".css": "text/css", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8" };
const served = [];
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  served.push(pathname);
  const file = path.join(root, pathname.replace(/\/$/, "/index.html"));
  try { if (!file.startsWith(root + path.sep)) throw Error(); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(await readFile(file)); }
  catch { res.statusCode = 404; res.end(); }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const STORE = "elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90";
const SEED = { v: 1, name: "Atleta de prueba", lugar: "gym", grupo: "ene27", w: {}, L: {}, shop: {}, bk: 0, sets: {}, c: {} };

async function openApp(context, { breakModel = false } = {}) {
  const page = await context.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url === base + "/mapa/firebase-config.js") return route.fulfill({ contentType: "text/javascript", body: "export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';" });
    if (breakModel && url.endsWith(".glb")) return route.fulfill({ status: 404, body: "" });
    if (url.startsWith(base + "/")) return route.continue();
    const cors = { "access-control-allow-origin": base, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-app.js")) return route.fulfill({ headers: cors, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-auth.js")) return route.fulfill({ headers: cors, contentType: "text/javascript", body: "const user={uid:'test-user',getIdToken:async()=> 'synthetic-token'};export const getAuth=()=>({currentUser:user});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};" });
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers: cors, status: 204 });
    if (url.endsWith("/v1/platform/access")) return route.fulfill({ headers: cors, json: { ok: true, serverNow: "2027-02-01T03:00:01Z", modules: { reto90: { editionId: "ELESFIT_90", state: "read-write", groupId: "ene27", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" }, coaching: { state: "development", allowed: false } } } });
    if (url.includes("api-staging.elesfit.com.ar")) return route.fulfill({ headers: cors, json: { ok: true, enabled: false } });
    return route.abort();
  });
  await page.addInitScript(([key, seed]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed)); } catch {} }, [STORE, SEED]);
  await page.goto(base + "/mapa/");
  await page.locator("#open-reto").click();
  await page.waitForFunction(() => document.body.classList.contains("authorized"));
  return { page, errors };
}
const shot = async (page, name, locator) => { if (shots) await (locator || page).screenshot({ path: path.join(shots, name), ...(locator ? {} : { fullPage: false }) }); };
const atlasRequests = () => served.filter((p) => p.includes("/atlas3d/"));
const openAnatomy = async (page) => {
  await page.locator('nav button[data-v="perfil"]').click();
  await page.locator('#v-perfil [data-go="anatomia"]').first().click();
  await page.locator("#v-anatomia.on").waitFor();
};

const pickFromPanel = async (page, category, name) => {
  await page.getByRole("button", { name: "Grupos", exact: true }).click();
  await page.locator(".atlas3d-panel").waitFor();
  await page.getByRole("tab", { name: category }).click();
  await page.locator(".atlas3d-panel").getByRole("button", { name, exact: true }).click();
};

let browser;
try {
  if (shots) await mkdir(shots, { recursive: true });
  browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const phone = { ...devices["Pixel 7"], serviceWorkers: "block" };

  // 1. Nada del Atlas se pide al iniciar la app.
  const ctx = await browser.newContext(phone);
  const { page, errors } = await openApp(ctx);
  await page.locator("#v-inicio.on, #v-mapa.on").first().waitFor();
  assert.deepEqual(atlasRequests(), [], "the atlas is not loaded at startup");

  // 2. Al abrir Anatomía se carga el 3D local y se oculta el WebP.
  await openAnatomy(page);
  await page.locator('.atlas3d[data-state="ready"]').waitFor({ timeout: 60000 });
  const loaded = atlasRequests();
  for (const f of ["anatomy-screen.js", "atlas-viewer.js", "atlas3d.css", "ELESFIT_Atlas_Muscular_3D.glb", "grupos-musculares.json", "vendor/three.module.js"]) assert.ok(loaded.some((p) => p.endsWith(f)), f);
  assert.ok(loaded.some((p) => p.includes("/atlas3d/draco/")), "Draco decoder served locally");
  assert.equal(await page.locator(".anatomy-atlas-wrap").isHidden(), true, "WebP hidden while 3D works");
  assert.ok(Number(await page.locator(".atlas3d-stage").getAttribute("data-selectable")) > 300, "grouped meshes present");
  assert.equal(await page.locator(".atlas3d-credits").isVisible(), true);
  assert.match(await page.locator(".atlas3d-credits").innerText(), /Free Muscles.*Z-Anatomy.*BodyParts3D.*CC BY-SA 4\.0/s);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "no horizontal scroll");
  const stage = page.locator(".atlas3d-stage");
  await stage.scrollIntoViewIfNeeded();
  await shot(page, "1-atlas-frente.png", stage);

  // 3. Tocar un músculo en el frente selecciona su grupo.
  const box = await stage.boundingBox();
  let picked = "";
  for (const fy of [0.3, 0.33, 0.27, 0.36, 0.24]) {
    for (const fx of [0.46, 0.54, 0.5, 0.42, 0.58]) {
      await page.touchscreen.tap(box.x + box.width * fx, box.y + box.height * fy);
      picked = await page.locator(".atlas3d").getAttribute("data-selected");
      if (picked) break;
    }
    if (picked) break;
  }
  assert.ok(picked, "tapping the torso selects a muscle group");
  const pickedLabel = await page.locator(".atlas3d-selected").innerText();
  assert.ok(pickedLabel.length > 2, "selected group name is shown");
  assert.equal(await page.locator(`.atlas3d-groups [data-group="${picked}"]`).getAttribute("aria-pressed"), "true");
  await shot(page, "2-atlas-toque.png", stage);

  // 4. Elegir un grupo desde el panel, cambiar de vista, zoom y quitar selección.
  await pickFromPanel(page, "Torso", "Dorsales");
  assert.equal(await page.locator(".atlas3d").getAttribute("data-selected"), "lats");
  assert.equal(await page.locator(".atlas3d-panel").isHidden(), true, "choosing closes the panel");
  assert.equal(await page.getByRole("button", { name: "Espalda", exact: true }).getAttribute("aria-pressed"), "true", "back muscles turn the model");
  await page.getByRole("button", { name: "Frente", exact: true }).click();
  assert.equal(await page.getByRole("button", { name: "Frente", exact: true }).getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: "Espalda", exact: true }).click();
  assert.equal(await page.getByRole("button", { name: "Espalda", exact: true }).getAttribute("aria-pressed"), "true");
  assert.equal(await page.getByRole("button", { name: "Frente", exact: true }).getAttribute("aria-pressed"), "false");
  await shot(page, "3-atlas-espalda-dorsales.png", stage);
  const before = await stage.screenshot();
  await page.getByRole("button", { name: "Acercar" }).click();
  await page.getByRole("button", { name: "Acercar" }).click();
  const zoomed = await stage.screenshot();
  assert.notDeepEqual(zoomed, before, "zoom changes the view");
  await page.getByRole("button", { name: "Alejar" }).click();
  // Arrastrar gira el modelo.
  const g0 = await stage.screenshot();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.8);
  await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.8, { steps: 8 }); await page.mouse.up();
  assert.notDeepEqual(await stage.screenshot(), g0, "dragging rotates the model");
  await page.getByRole("button", { name: "Quitar selección" }).click();
  assert.equal(await page.locator(".atlas3d").getAttribute("data-selected"), "");
  await page.getByRole("button", { name: "Frente", exact: true }).click();

  // 5. Desde un ejercicio con músculos en el catálogo: se resaltan.
  await page.locator('nav button[data-v="semana"]').click();
  await page.locator("#sheet.on").waitFor();
  const session = page.locator("#s-body .ses").filter({ has: page.locator('[data-act="tog"]') }).first();
  await session.locator('[data-act="tog"]').click();
  const goblet = session.locator('.ex-atlas[data-label="Sentadilla goblet"]');
  assert.equal(await goblet.count(), 1, "routine row offers Ver músculos");
  await goblet.click();
  await page.locator("#v-anatomia.on").waitFor();
  await page.waitForFunction(() => document.querySelector(".atlas3d")?.dataset.selected === "quadriceps");
  assert.equal(await page.locator(".atlas3d-stage").getAttribute("data-secondary").then((s) => s.split(",").sort().join(",")), "calves,glutes,hamstrings");
  assert.match(await page.locator(".atlas3d-from").innerText(), /Sentadilla goblet[\s\S]*Principal: Cuádriceps[\s\S]*Secundarios: Glúteos, Isquiotibiales, Pantorrillas/);
  assert.equal(await page.locator(".atlas3d-legend").isVisible(), true);
  await page.locator(".atlas3d-from").scrollIntoViewIfNeeded();
  await shot(page, "4-desde-ejercicio-goblet.png");
  // Elegir otro grupo y volver al ejercicio.
  await pickFromPanel(page, "Torso", "Bíceps");
  assert.equal(await page.locator(".atlas3d").getAttribute("data-selected"), "biceps");
  await page.getByRole("button", { name: "Ver músculos del ejercicio" }).click();
  assert.equal(await page.locator(".atlas3d").getAttribute("data-selected"), "quadriceps");

  // 6. Desde un ejercicio sin datos en el catálogo: nada inventado.
  await page.locator('nav button[data-v="semana"]').click();
  await page.locator("#sheet.on").waitFor();
  const s2 = page.locator("#s-body .ses").filter({ has: page.locator('[data-act="tog"]') }).first();
  await s2.locator('[data-act="tog"]').click();
  await s2.locator('.ex-atlas[data-label="Plancha"]').click();
  await page.locator("#v-anatomia.on").waitFor();
  await page.getByText("Este ejercicio todavía no tiene músculos asociados en el catálogo.").waitFor();
  assert.equal(await page.locator(".atlas3d").getAttribute("data-selected"), "");
  assert.equal(await page.locator(".atlas3d-stage").getAttribute("data-secondary"), "");
  await shot(page, "5-ejercicio-sin-datos.png");
  assert.deepEqual(errors, []);
  await ctx.close();

  // 7. Alternativa: si el modelo no carga, queda el WebP original.
  const ctx2 = await browser.newContext(phone);
  const broken = await openApp(ctx2, { breakModel: true });
  await openAnatomy(broken.page);
  await broken.page.locator('.atlas3d[data-state="fallback"]').waitFor({ timeout: 30000 });
  assert.equal(await broken.page.locator(".anatomy-atlas-wrap").isVisible(), true, "WebP visible");
  assert.equal(await broken.page.locator(".anatomy-atlas").evaluate((img) => img.complete && img.naturalWidth > 0), true, "WebP loaded");
  assert.equal(await broken.page.locator(".atlas3d-stage").isHidden(), true);
  await broken.page.getByText("No se pudo abrir el modelo 3D en este dispositivo. Te mostramos la ilustración.").waitFor();
  // Con alternativa y desde un ejercicio: los músculos del catálogo como texto.
  await broken.page.locator('nav button[data-v="semana"]').click();
  await broken.page.locator("#sheet.on").waitFor();
  const s3 = broken.page.locator("#s-body .ses").filter({ has: broken.page.locator('[data-act="tog"]') }).first();
  await s3.locator('[data-act="tog"]').click();
  await s3.locator('.ex-atlas[data-label="Sentadilla goblet"]').click();
  await broken.page.locator(".atlas3d-from", { hasText: "Principal: Cuádriceps." }).waitFor();
  assert.equal(await broken.page.locator(".anatomy-atlas-wrap").isVisible(), true, "WebP still shown from an exercise");
  await broken.page.locator(".anatomy-atlas-wrap").scrollIntoViewIfNeeded();
  await shot(broken.page, "6-alternativa-webp.png");
  assert.deepEqual(broken.errors, []);
  await ctx2.close();

  // 8. Sin WebGL: también queda el WebP.
  const ctx3 = await browser.newContext(phone);
  await ctx3.addInitScript(() => { HTMLCanvasElement.prototype.getContext = function () { return null; }; });
  const noGl = await openApp(ctx3);
  await openAnatomy(noGl.page);
  await noGl.page.locator('.atlas3d[data-state="fallback"]').waitFor({ timeout: 30000 });
  assert.equal(await noGl.page.locator(".anatomy-atlas-wrap").isVisible(), true);
  await ctx3.close();

  // 9. Teléfono chico: desde «Grupos» se elige «Dorsales» y se ve el resultado sin desplazar la página.
  const small = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices["Pixel 7"].userAgent, serviceWorkers: "block" });
  const sp = (await openApp(small)).page;
  await openAnatomy(sp);
  await sp.locator('.atlas3d[data-state="ready"]').waitFor({ timeout: 60000 });
  await sp.evaluate(() => scrollTo(0, 0));
  const rect = (sel) => sp.locator(sel).first().evaluate((n) => { const r = n.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height }; });
  const vh = await sp.evaluate(() => innerHeight);
  const [st, bar, nav] = [await rect(".atlas3d-stage"), await rect(".atlas3d-bar"), await rect("nav.nav")];
  assert.ok(st.top >= 0 && st.bottom <= bar.top + 1, `viewer fits above the bar (${JSON.stringify({ st, bar })})`);
  assert.ok(st.height >= 240, "viewer keeps a usable height");
  assert.ok(Math.abs(bar.bottom - nav.top) <= 1 && nav.bottom <= vh + 1, "bar sits right above the app navigation");
  for (const name of ["Frente", "Espalda", "Grupos"]) assert.equal(await sp.locator(".atlas3d-bar").getByRole("button", { name, exact: true }).isVisible(), true, name);
  await shot(sp, "7-chico-inicio.png");
  await sp.locator(".atlas3d-bar").getByRole("button", { name: "Grupos", exact: true }).tap();
  const panel = await rect(".atlas3d-panel");
  assert.ok(panel.top > st.top + 120 && Math.abs(panel.bottom - bar.top) <= 1, "panel is compact and leaves the model in view");
  assert.equal(await sp.getByRole("tab", { name: "Torso" }).getAttribute("aria-selected"), "true");
  for (const cat of ["Torso", "Core", "Piernas"]) assert.equal(await sp.getByRole("tab", { name: cat }).isVisible(), true, cat);
  assert.equal(await sp.locator(".atlas3d-panel-body").evaluate((n) => getComputedStyle(n).overflowY), "auto", "only the panel scrolls");
  const lats = sp.locator(".atlas3d-panel").getByRole("button", { name: "Dorsales", exact: true });
  const lr = await lats.boundingBox();
  assert.ok(lr.y >= panel.top && lr.y + lr.height <= panel.bottom, "Dorsales visible inside the panel without scrolling");
  await shot(sp, "8-chico-panel-grupos.png");
  await lats.tap();
  assert.equal(await sp.locator(".atlas3d").getAttribute("data-selected"), "lats");
  assert.equal(await sp.locator(".atlas3d-stage").getAttribute("data-highlight"), "lats");
  assert.equal(await sp.locator(".atlas3d-panel").isHidden(), true);
  const label = await rect(".atlas3d-selected b");
  assert.equal(await sp.locator(".atlas3d-selected b").textContent(), "Dorsales");
  assert.ok(label.top >= 0 && label.bottom <= vh, "selected name visible");
  assert.equal(await sp.evaluate(() => scrollY), 0, "the page never scrolled");
  await shot(sp, "9-chico-dorsales.png");
  // Si hay más opciones que alto, se desplaza el panel y no la página.
  await sp.setViewportSize({ width: 360, height: 520 });
  await sp.evaluate(() => scrollTo(0, 0));
  await sp.locator(".atlas3d-bar").getByRole("button", { name: "Grupos", exact: true }).tap();
  const bodyBox = await sp.locator(".atlas3d-panel-body").boundingBox();
  await sp.mouse.move(bodyBox.x + bodyBox.width / 2, bodyBox.y + bodyBox.height / 2);
  await sp.mouse.wheel(0, 400);
  await sp.waitForTimeout(200);
  const scrolled = await sp.locator(".atlas3d-panel-body").evaluate((n) => ({ over: n.scrollHeight > n.clientHeight, top: n.scrollTop }));
  if (scrolled.over) assert.ok(scrolled.top > 0, "panel scrolls");
  assert.equal(await sp.evaluate(() => scrollY), 0, "page stays put while the panel scrolls");
  await small.close();

  console.log(`Atlas 3D OK: carga bajo demanda, toque (${picked}), grupos, frente/espalda, zoom, giro, ejercicio con datos (cuádriceps) y sin datos, alternativa WebP (modelo caído y sin WebGL), teléfono chico 360×640: Grupos → Dorsales sin desplazar la página.`);
} finally {
  await browser?.close();
  server.close();
}

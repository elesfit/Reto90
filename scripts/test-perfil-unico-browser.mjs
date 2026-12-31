// Un solo perfil: la foto elegida se ve al instante en la app y en la comunidad, con identidad y datos ficticios.
import { chromium } from "playwright";
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const root = process.cwd(), shot = process.env.SHOT_DIR, API = "https://api-staging.elesfit.com.ar", KEY = "elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90";
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer(async (req, res) => { const url = new URL(req.url, "http://x"), file = path.resolve(root, "." + decodeURIComponent(url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname));
  try { if (!file.startsWith(root + path.sep)) throw Error(); const body = await readFile(file); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(body); } catch { res.statusCode = 404; res.end(); } });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`, errors = [], now = "2027-02-10T16:00:00Z", YO = "atletaprueba";
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ["--no-sandbox"] });
/** `control`: qué contesta el control automático de fotos (200 aprobada, 422 rechazada, 503 sin servicio). */
async function open(size, { control = 503, miembro = true } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, serviceWorkers: "block", deviceScaleFactor: shot ? 2 : 1, reducedMotion: "reduce" }); context.setDefaultTimeout(8000);
  const page = await context.newPage(); page.on("pageerror", (e) => errors.push(e.message));
  const perfil = { ok: true, consent: miembro, ...(miembro ? { handle: YO } : {}), displayName: miembro ? "Atleta en comunidad" : "", audience: "comunidad", look: { avatar: "fuerza", color: "rosa" }, bio: "", instagram: "", instagramViewers: "amigos", badges: [], conPremios: true, premios: {} };
  const posts = [{ id: "propia0000000001", who: YO, mine: true, name: perfil.displayName, look: perfil.look, kind: "racha", ref: "7", text: "Una semana seguida", createdAt: "2027-02-10T12:00:00Z", reactions: {}, comments: 0, audience: "comunidad" }];
  await page.route("**/*", async (route) => {
    const req = route.request(), url = new URL(req.url()), headers = { "access-control-allow-origin": base, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (url.href === base + "/mapa/firebase-config.js") return route.fulfill({ contentType: "text/javascript", body: `export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='${API}';` });
    if (url.origin === base) return route.continue();
    if (url.pathname.endsWith("firebase-app.js")) return route.fulfill({ headers, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
    if (url.pathname.endsWith("firebase-auth.js")) return route.fulfill({ headers, contentType: "text/javascript", body: AUTH });
    if (!url.hostname.endsWith("elesfit.com.ar")) return route.abort();
    if (req.method() === "OPTIONS") return route.fulfill({ headers, status: 204 });
    const json = (x, status = 200) => route.fulfill({ headers, status, json: x }), p = url.pathname, post = req.method() === "POST";
    if (p === "/v1/platform/access") return json({ ok: true, serverNow: now, modules: { reto90: { rafiGuidePending: false, editionId: "ELESFIT_90", state: "read-write", groupId: "ene27", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" }, coaching: { state: "development", allowed: false } } });
    const com = p.split("/community/")[1];
    if (com === "face" && post) { await new Promise((r) => setTimeout(r, 900)); if (control !== 200) return json({ ok: false }, control); perfil.look = { ...perfil.look, foto: "abcdefgh" }; return json({ ok: true, look: perfil.look }); }
    if (com === "profile") { if (post) { const b = JSON.parse(req.postData()); if (b.displayName) perfil.displayName = b.displayName; if (b.look) perfil.look = b.look; } return json(perfil); }
    if (com === "person") return json({ ok: true, who: YO, name: perfil.displayName, mine: true, look: perfil.look, posts, followers: 0, following: 0, edition: "ene27", bio: "", instagram: "", premios: {} });
    if (com === "feed") return json({ ok: true, posts: posts.map((x) => ({ ...x, look: perfil.look })), next: "" });
    if (com) return json({ ok: true, people: [], posts: [], messages: [] });
    return json({ ok: true, enabled: false, rows: [], profile: null, posts: [], seen: true });
  });
  await page.addInitScript(([k, s]) => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, { v: 1, name: "Atleta de prueba", lugar: "gym", goal: "muscle", grupo: "ene27", guiaRafi: 2, w: {}, L: {}, sets: {}, c: {} }]);
  await page.goto(base + "/mapa/"); await page.waitForFunction(() => document.body.classList.contains("authorized")); return page;
}
const AUTH = (await readFile(path.join(root, "scripts/test-dia-dificil-browser.mjs"), "utf8")).match(/body: `(const user=\{uid[^`]+)`/)[1];
const foto = async (page, id) => { if (shot) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(shot, `${id}.png`) }); } };
const ancho = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nada desborda");
// Foto ficticia: un cuadrado celeste, para reconocerla por el color.
const celeste = async (page) => Buffer.from(await page.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 300; const x = c.getContext("2d"); x.fillStyle = "#3aa6e8"; x.fillRect(0, 0, 300, 300); x.fillStyle = "#fff"; x.fillRect(110, 90, 80, 120); return c.toDataURL("image/png").split(",")[1]; }), "base64");
const esMiFoto = (page, sel) => page.waitForFunction((q) => { const i = document.querySelector(q); if (!i?.complete || !i.naturalWidth) return false; const c = document.createElement("canvas"); c.width = c.height = 4; const x = c.getContext("2d"); x.drawImage(i, 0, 0, 4, 4); const [r, g, b] = x.getImageData(0, 0, 1, 1).data; return Math.abs(r - 58) < 14 && Math.abs(g - 166) < 14 && Math.abs(b - 232) < 14; }, sel);
async function elegir(page) {
  await page.locator("#me-file").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: await celeste(page) });
  const ok = page.locator('.crop-dlg [data-c]:not([data-c="no"])'); await ok.waitFor();
  // La ventana de recorte queda por encima de todo: se puede tocar de verdad.
  assert.ok(await ok.evaluate((b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b; }), "el recorte no queda detrás de la hoja");
  await page.waitForTimeout(150); await ok.click();
}
try {
  for (const size of [[360, 640], [390, 844]]) {
    const id = size.join("x"), page = await open(size);
    await page.locator('.nav [data-v="comunidad"]').click(); await page.locator('.cm-cab [data-act="yo"]').click(); await page.locator(".cm-perfil h2", { hasText: "Atleta en comunidad" }).waitFor(); await foto(page, `${id}-1-antes`);
    await page.locator(".tapa .camb").click(); await page.locator('[data-act="mifoto"]').waitFor(); await ancho(page); await foto(page, `${id}-2-elegir`);
    await elegir(page);
    // Vuelve solo al perfil y la foto ya está, sin esperar al control ni volver atrás.
    await page.locator('[data-act="mifoto"]').waitFor({ state: "detached", timeout: 850 }); await esMiFoto(page, ".cm-perfil .cm-retrato img.cara"); await page.locator(".cm-perfil .cm-flag", { hasText: "espera el control automático" }).waitFor(); await ancho(page); await foto(page, `${id}-3-perfil`);
    await page.goBack(); await page.locator(".cm-capas .cm-sheet").waitFor({ state: "detached" });
    for (const q of ["#me-img", ".cm-gente .yo img.cara", ".cm-post header img.cara"]) await esMiFoto(page, q);
    assert.equal(await page.locator(".cm-cab img").count(), 0, "la foto propia no se repite a la derecha");
    await ancho(page); await foto(page, `${id}-4-muro`);
    // Mi cuenta: la misma foto y el mismo nombre; el perfil se abre encima y Atrás vuelve.
    await page.locator("#me-btn").click(); await page.locator('#pf-premios [data-ir="editar"]').waitFor(); await esMiFoto(page, "#pf-premios .cf-foto"); assert.equal(await page.locator("#pf-nombre").isVisible(), false); assert.equal(await page.locator("#pf-premios h2").innerText(), "Atleta en comunidad", "un solo nombre"); await ancho(page); await foto(page, `${id}-5-cuenta`);
    await page.evaluate(() => { document.documentElement.dataset.theme = "light"; }); await foto(page, `${id}-5-cuenta-claro`); await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    await page.locator('#pf-premios [data-ir="editar"]').click(); await page.locator("#cm-name").fill("Nombre único"); await page.locator("#cm-save").click(); await page.locator(".cm-perfil h2", { hasText: "Nombre único" }).waitFor();
    await page.goBack(); await page.locator("#pf-premios h2", { hasText: "Nombre único" }).waitFor(); assert.ok(await page.locator("#v-perfil.on").count(), "Atrás vuelve a Mi cuenta");
    // Quitar la foto vuelve al personaje en todos lados.
    await page.locator("#me-pick").click(); await page.locator('[data-act="sinfoto"]').click(); await page.locator("#me-img").waitFor({ state: "hidden" }); assert.equal(await page.locator("#pf-premios .cf-foto").count(), 0);
    await page.context().close();
  }
  // Aprobada: sin avisos. Rechazada: lo dice sin sacar la foto propia.
  const bien = await open([390, 844], { control: 200 }); await bien.locator("#me-btn").click(); await bien.locator("#me-pick").click(); await elegir(bien); await esMiFoto(bien, "#pf-premios .cf-foto"); await bien.waitForTimeout(1100); await bien.locator('#pf-premios [data-ir="perfil"]').click(); await esMiFoto(bien, ".cm-perfil .cm-retrato img.cara"); assert.equal(await bien.locator(".cm-perfil .cm-flag", { hasText: "foto" }).count(), 0); await bien.context().close();
  const mal = await open([390, 844], { control: 422 }); await mal.locator("#me-btn").click(); await mal.locator("#me-pick").click(); await elegir(mal); await mal.waitForTimeout(1100); await mal.locator('#pf-premios [data-ir="perfil"]').click(); await mal.locator(".cm-perfil .cm-flag", { hasText: "no aprobó tu foto" }).waitFor(); await esMiFoto(mal, ".cm-perfil .cm-retrato img.cara"); await mal.context().close();
  // Sin sumarse a la comunidad también se elige foto y nombre.
  const solo = await open([360, 640], { miembro: false }); await solo.locator("#me-btn").click(); await solo.locator("#pf-name").fill("Sola"); await solo.locator("#me-pick").click(); await solo.locator('.cm-des [data-pj="crack"]').click(); await solo.locator('.cm-des [data-pj="crack"][aria-pressed="true"]').waitFor(); await foto(solo, "solo-personaje"); await elegir(solo); await esMiFoto(solo, "#me-img"); await esMiFoto(solo, "#pf-premios .cf-foto"); await foto(solo, "solo-cuenta"); await solo.context().close();
  assert.deepEqual(errors, []); console.log("Perfil único: foto al instante, mismo nombre y mismo perfil en toda la app: OK");
} finally { await browser.close(); server.close(); }

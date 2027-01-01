// App maestra: cada escena abre en la app de verdad, sin errores, sin pedir nada afuera y sin tocar la memoria real.
// Uso: node scripts/test-maestra-browser.mjs [carpeta-fotos] [filtro] [tema]
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { ESCENAS } from "../mapa/maestra/escenas.js";

const root = path.resolve(import.meta.dirname, ".."), fotos = process.argv[2], filtro = new RegExp(process.argv[3] || "."), tema = process.argv[4] || "dark";
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const server = createServer(async (req, res) => {
  const file = path.join(root, new URL(req.url, "http://localhost").pathname.replace(/\/$/, "/index.html"));
  try { if (!file.startsWith(root + path.sep)) throw Error(); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(await readFile(file)); } catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${server.address().port}`;
if (fotos) await mkdir(fotos, { recursive: true });
const browser = await chromium.launch(), fallas = [], lista = ESCENAS.filter((e) => filtro.test(e.id));
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), page = await context.newPage();
  await page.goto(`${base}/mapa/maestra/`); await page.locator("#grupos details").first().waitFor();
  const antes = await page.evaluate(() => JSON.stringify(localStorage));
  const pendientes = [...lista], recorrer = async () => { const page = await context.newPage(); let errores = []; page.on("pageerror", (e) => errores.push(e.message));
  page.on("request", (r) => { if (!r.url().startsWith(base) && /^http/.test(r.url())) errores.push(`pide afuera: ${r.url()}`); });
  page.on("response", (r) => { if (r.status() >= 400) errores.push(`${r.status()} ${r.url().replace(base, "")}`); });
  for (let e; (e = pendientes.shift());) {
    errores = []; await page.goto("about:blank"); await page.goto(`${base}/mapa/maestra/escena.html?e=${e.id}&tema=${tema}`);
    try {
      await page.waitForFunction(() => document.querySelector("#v-inicio") && !document.querySelector("#v-inicio").textContent.includes("undefined") && document.body.classList.contains("authorized"), null, { timeout: 12000 });
      await page.waitForTimeout(2600); if (fotos) await page.screenshot({ path: path.join(fotos, `${e.id}-${tema}.png`) });
    } catch (x) { errores.push(x.message.split("\n")[0]); }
    if (errores.length) fallas.push(`${e.id}: ${[...new Set(errores)].join(" | ")}`);
  } await page.close(); };
  await Promise.all([1, 2, 3].map(recorrer));
  // El visor y las notas
  await page.goto(`${base}/mapa/maestra/`); assert.equal(await page.evaluate(() => JSON.stringify(localStorage)), antes, "las escenas no tocan la memoria real");
  await page.locator("summary").first().click(); await page.locator("[data-e]").first().click();
  await page.waitForFunction(() => document.querySelector("#marco iframe")?.style.visibility === "", null, { timeout: 15000 }); await page.waitForTimeout(1800);
  if (fotos) await page.screenshot({ path: path.join(fotos, "visor.png") });
  await page.locator("#cambiar").click(); await page.locator("#nota").fill("Más fuego"); await page.locator("#guardar").click();
  await page.locator("#despues").click(); await page.locator("#gusta").click(); await page.goBack(); await page.locator("#visor").waitFor({ state: "hidden" });
  assert.match(await page.locator("#cuenta").textContent(), /^2 de /); assert.match(await page.locator("[data-e]").first().innerText(), /Más fuego/);
  if (fotos) await page.screenshot({ path: path.join(fotos, "lista.png"), fullPage: true });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(fallas, [], fallas.join("\n")); console.log(`App maestra: ${lista.length} escenas bien`);
} finally { await browser.close(); server.close(); }

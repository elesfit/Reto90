// Página de venta: dibujos y capturas cargan, nada se sale de la pantalla, los textos se leen en las dos vistas
// y cada momento de la inscripción muestra su precio y su botón. Uso: node scripts/test-venta-browser.mjs [carpeta]
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), shots = process.env.SHOT_DIR || process.argv[2];
if (shots) await mkdir(shots, { recursive: true });
const mime = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4" };
const server = createServer(async (req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/\/$/, "/index.html"));
  try { if (!file.startsWith(root + path.sep)) throw Error(); const d = await readFile(file); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(d); }
  catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const abrir = async (ancho, alto, tema, fecha) => {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, isMobile: ancho < 800, hasTouch: ancho < 800, reducedMotion: "reduce", locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
  await ctx.addInitScript((t) => localStorage.setItem("elesfit-theme", t), tema);
  const page = await ctx.newPage(), fallas = [];
  await page.clock.setFixedTime(new Date(fecha));
  page.on("pageerror", (e) => fallas.push(e.message));
  page.on("response", (r) => { if (r.url().startsWith(base) && r.status() >= 400) fallas.push(r.url()); });
  await page.route((u) => !u.href.startsWith(base), (r) => r.abort());
  await page.goto(base, { waitUntil: "load" });
  return { ctx, page, fallas };
};
const contraste = (page, sel) => page.locator(sel).first().evaluate((e) => {
  const n = (c) => (c.match(/[\d.]+/g) || []).map(Number), l = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const claro = document.documentElement.dataset.theme === "light", hot = e.closest(".plan,.fin,.hed"), a = l(n(getComputedStyle(e).color)), b = l(hot ? [130, 38, 46] : claro ? [255, 255, 255] : [30, 24, 25]);
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
});
try {
  await Promise.all([[390, 844, "dark"], [360, 640, "light"], [1440, 900, "dark"], [1440, 900, "light"]].map(async ([w, h, t]) => {
    const { ctx, page, fallas } = await abrir(w, h, t, "2027-01-02T12:00:00-03:00");
    for (const abierto of [false, true]) {
      await page.evaluate(async (o) => { document.querySelectorAll("details").forEach((d) => { d.open = o; }); document.querySelectorAll("img").forEach((i) => { i.loading = "eager"; }); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); }, abierto);
      const r = await page.evaluate(() => ({ sale: document.documentElement.scrollWidth - innerWidth, rotas: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src), app: document.querySelectorAll(".marco img").length, chicos: [...document.querySelectorAll("main *")].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && (parseFloat(getComputedStyle(e).fontSize) < 13 || (getComputedStyle(e).display !== "inline" && e.scrollWidth > e.clientWidth + 2))).map((e) => e.textContent.trim().slice(0, 40)) }));
      assert.deepEqual(r, { sale: 0, rotas: [], app: 6, chicos: [] }, `${w} ${t} ${abierto}`);
      if (shots) await page.screenshot({ path: `${shots}/venta-${w}-${t}${abierto ? "-abierto" : ""}.png`, fullPage: true });
    }
    for (const s of [".regl p", ".inc p", ".meda p", ".rec p", ".week span", ".plan .who", ".plan .ctx", ".steps span", ".guar p", ".by", ".case small", ".disc", ".arrep", ".fin .hed-free"]) { const c = await contraste(page, s); assert.ok(c >= 4.5, `${w} ${t}: "${s}" se lee mal (${c.toFixed(1)})`); }
    assert.deepEqual(fallas, []); await ctx.close();
  }));
  for (const [dia, monto, boton, titulo, mensaje] of [
    ["2027-01-02", "$30.000", "Anotarme en la lista", "Precio fundador", "lista de espera"],
    ["2027-01-10", "$30.000", "Quiero mi lugar", "Precio fundador", "precio fundador"],
    ["2027-01-20", "$39.000", "Quiero mi lugar", "Inscripción general", "inscripción general"],
    ["2027-02-03", "", "Avisame del próximo", "Próximo grupo", "próximo grupo"]]) {
    const { ctx, page, fallas } = await abrir(390, 844, "dark", `${dia}T12:00:00-03:00`);
    const txt = (s) => page.locator(s).first().textContent().then((x) => x.trim());
    assert.deepEqual([await txt(".plan .amt"), await txt(".plan .lbl"), await txt(".plan h3")], [monto, boton, titulo], dia);
    const url = new URL(await page.locator(".plan .js-join").getAttribute("href"));
    assert.equal(url.hostname, "wa.me"); assert.ok(url.searchParams.get("text").includes(mensaje), dia);
    if (shots) await page.locator("#precio").screenshot({ path: `${shots}/precio-${dia}.png` });
    assert.deepEqual(fallas, []); await ctx.close();
  }
  console.log("Página de venta: bien");
} finally { await browser.close(); server.close(); }

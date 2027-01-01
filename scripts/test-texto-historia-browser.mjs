// Textos sobre la historia: varios, con estilos, letras, colores, tamaño, giro y tacho; lo guardado es igual a lo que se ve.
// Uso: node scripts/test-texto-historia-browser.mjs [carpeta-fotos]
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve(import.meta.dirname, ".."), fotos = process.argv[2];
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = createServer(async (req, res) => {
  const file = path.join(root, new URL(req.url, "http://localhost").pathname.replace(/\/$/, "/index.html"));
  try { if (!file.startsWith(root + path.sep)) throw Error(); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(await readFile(file)); } catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${server.address().port}`;
if (fotos) await mkdir(fotos, { recursive: true });
const browser = await chromium.launch();
try {
  for (const [width, height] of [[360, 640], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: "block" }), page = await context.newPage(), errores = [];
    page.on("pageerror", (e) => errores.push(e.message)); page.on("request", (r) => { if (/^http/.test(r.url()) && !r.url().startsWith(base)) errores.push(`afuera: ${r.url()}`); });
    await page.goto(`${base}/mapa/maestra/escena.html?e=pub-racha`); const cv = page.locator(".cs-cv"); await cv.waitFor(); await page.waitForTimeout(1200);
    const foto = async (id) => { if (fotos) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(fotos, `${width}-${id}.png`) }); } };
    await page.evaluate(() => { navigator.canShare = () => true; navigator.share = async ({ files }) => { const b = await createImageBitmap(files[0]), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d").drawImage(b, 0, 0); window.salio = c; }; });
    const area = page.locator(".cs-edit textarea"), act = (x) => page.locator(`.cs-edit [data-cs="${x}"]`), caja = await cv.boundingBox(), en = (x, y) => [caja.x + caja.width * x / 1080, caja.y + caja.height * y / 1920];
    const cdp = await context.newCDPSession(page), toque = (type, ...p) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
    const marco = () => page.evaluate(() => { const m = document.querySelector(".cs-marco"), b = m.getBoundingClientRect(); return m.hidden ? null : { x: b.x + b.width / 2, y: b.y + b.height / 2, w: m.offsetWidth, giro: m.style.transform }; });
    // Una ventana alta: el lugar que deja el teclado.
    await page.locator(".cs-aa").tap(); assert.equal(await page.evaluate(() => document.activeElement.tagName), "TEXTAREA", "el teclado se abre solo");
    await area.fill("Hoy no quería venir.\nVine igual."); await foto("1-sin-fondo");
    for (const [n, que] of ["Negro", "Etiqueta", "Fuego"].entries()) { await act("estilo").tap(); assert.match(await act("estilo").getAttribute("aria-label"), new RegExp(que, "i")); await foto(`2-estilo-${n + 1}`); }
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "TEXTAREA", "tocar un control no baja el teclado");
    for (const [i, f] of ["Poppins", "Playfair Display", "Space Mono", "Oswald"].entries()) { await page.locator(`[data-fuente="${i}"]`).tap(); assert.match(await area.evaluate((e) => getComputedStyle(e).fontFamily), new RegExp(f)); assert.ok(await page.evaluate((x) => document.fonts.check(`700 40px "${x}"`), f), `${f} está guardada`); await foto(`3-letra-${i}`); }
    for (const l of ["left", "right", "center"]) { await act("lado").tap(); assert.equal(await area.evaluate((e) => e.style.textAlign), l); if (l === "left") { await act("estilo").tap(); await act("estilo").tap(); await foto("4-izquierda"); await act("estilo").tap(); await act("estilo").tap(); } }
    assert.equal(await page.locator(".cs-edit [data-color]").count(), 6);
    assert.deepEqual(await page.locator(".cs-edit button:visible").evaluateAll((l) => l.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((b) => b.outerHTML.slice(0, 60))), [], "controles cómodos");
    await page.locator('.cs-edit .cs-tam input').fill("150"); await act("texto-ok").tap(); const grande = await marco(); assert.ok(grande, "queda elegido");
    // Tamaño con la barra, sin abrir el texto.
    await page.locator('[data-tam="elegido"] input').fill("80"); await page.waitForTimeout(80); assert.ok((await marco()).w < grande.w, "la barra achica");
    // Segundo texto, independiente.
    await page.locator(".cs-aa").tap(); assert.equal(await area.inputValue(), ""); await area.fill("Día 30"); await act("estilo").tap(); await act("estilo").tap(); await page.locator('[data-color="3"]').tap(); await act("texto-ok").tap();
    const dos = await marco(); await page.mouse.move(dos.x, dos.y); await page.mouse.down(); await page.mouse.move(...en(540, 420), { steps: 6 }); assert.ok(await page.locator(".cs-tacho.on").count(), "aparece el tacho"); await foto("5-arrastrando"); await page.mouse.up(); await page.waitForTimeout(80);
    const arriba = await marco(); assert.ok(Math.abs(arriba.y - en(0, 420)[1]) < 12, "el texto se arrastra"); assert.equal(await page.locator(".cs-tacho.on").count(), 0);
    // Dos dedos: agranda y gira.
    await toque("touchStart", [arriba.x - 20, arriba.y]); await toque("touchStart", [arriba.x - 20, arriba.y], [arriba.x + 20, arriba.y]);
    for (let i = 1; i <= 6; i++) { const a = -.05 * i, r = 20 + i * 3; await toque("touchMove", [arriba.x - r * Math.cos(a), arriba.y - r * Math.sin(a)], [arriba.x + r * Math.cos(a), arriba.y + r * Math.sin(a)]); } await toque("touchEnd"); await page.waitForTimeout(120);
    const girado = await marco(); assert.ok(girado.w > arriba.w * 1.3, "dos dedos agrandan"); assert.match(girado.giro, /rotate\(-0\.[23]/, "dos dedos giran"); await foto("6-girado");
    // Lo guardado es igual a lo que se ve.
    await page.locator('[data-cs="share"]').tap(); await page.waitForFunction(() => window.salio); const dif = await page.evaluate(() => { const leer = (x) => { const c = document.createElement("canvas"); c.width = 216; c.height = 384; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(x, 0, 0, 216, 384); return g.getImageData(0, 0, 216, 384).data; }, a = leer(document.querySelector(".cs-cv")), b = leer(window.salio); let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return [window.salio.width, window.salio.height, s / a.length]; });
    assert.deepEqual(dif.slice(0, 2), [1080, 1920]); assert.ok(dif[2] < 1.6, `igual a la vista previa (${dif[2]})`);
    if (fotos) await writeFile(path.join(fotos, `${width}-final.jpg`), Buffer.from((await page.evaluate(() => window.salio.toDataURL("image/jpeg", .9))).split(",")[1], "base64"));
    // Un toque vuelve a abrir el mismo texto, sin perder nada.
    await page.touchscreen.tap(girado.x, girado.y); assert.equal(await area.inputValue(), "Día 30"); assert.ok(await page.locator(".cs-edit").isVisible()); assert.equal(await page.evaluate(() => document.activeElement.tagName), "TEXTAREA", "vuelve a subir el teclado"); await page.keyboard.press("Escape"); assert.ok(await page.locator(".cs-edit").isHidden()); assert.match((await marco()).giro, /rotate\(-0\.[23]/);
    // Al tacho.
    await page.mouse.move(girado.x, girado.y); await page.mouse.down(); const t = await page.locator(".cs-tacho").boundingBox(); await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 8 }); assert.ok(await page.locator(".cs-tacho.listo").count()); await foto("7-tacho"); await page.mouse.up(); await page.waitForTimeout(80); assert.equal(await marco(), null, "se borró");
    await page.touchscreen.tap(...en(540, 860)); assert.match(await area.inputValue(), /Vine igual/, "el otro texto sigue"); await act("borrar").tap(); await page.touchscreen.tap(...en(540, 860)); assert.ok(await page.locator(".cs-edit").isHidden());
    assert.deepEqual(errores, []); await context.close(); console.log(`Textos sobre la historia: bien en ${width}×${height}`);
  }
} finally { await browser.close(); server.close(); }

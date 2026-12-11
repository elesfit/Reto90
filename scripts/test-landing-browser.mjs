// Landing pública /Reto90/ (index.html): prueba de navegador con fechas simuladas.
// Uso: node scripts/test-landing-browser.mjs [carpeta-de-capturas]
// No envía mensajes ni paga: solo lee los href de WhatsApp y Mercado Pago.
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "", "playwright"))); }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = pathToFileURL(path.join(root, "index.html")).href;
const shots = process.argv[2] || "";
const browser = await chromium.launch();
let failures = 0;
const check = async (name, fn) => {
  try { await fn(); console.log(`ok - ${name}`); }
  catch (e) { failures++; console.log(`not ok - ${name}\n  ${e.message.split("\n")[0]}`); }
};

async function open(now, { width = 360, height = 740, theme } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  const requests = [];
  page.on("request", r => requests.push(r.url()));
  if (theme) await page.addInitScript(t => { try { localStorage.setItem("elesfit-theme", t); } catch {} }, theme);
  await page.clock.setFixedTime(new Date(now));
  await page.goto(url);
  await page.waitForTimeout(300);
  return { ctx, page, requests };
}

const state = page => page.evaluate(() => ({
  fase: document.documentElement.dataset.fase,
  hero: [document.querySelector(".hed .js-join .lbl").textContent, document.querySelector(".hed .js-join").href],
  now: [document.querySelector(".js-now .lbl").textContent, document.querySelector(".js-now").href],
  tag: document.querySelector("[data-now-tag]").textContent,
  title: document.querySelector("[data-now-title]").textContent,
  ctx: document.querySelector("[data-ctx-title]").textContent,
  free: [...document.querySelectorAll(".hed-free")].map(e => !e.hidden),
  amtNow: document.querySelector("[data-now-amt]")?.textContent || "",
  date: document.querySelector('[data-cfg="inicio-largo"]').textContent
}));

const WA = "https://wa.me/5491169128457?text=";
const cases = [
  ["2026-12-10T12:00:00-03:00", "lista", "Anotarme en la lista de espera", WA, "Anotarme en la lista de espera", "Precio fundador", true],
  ["2027-01-04T23:59:59-03:00", "lista", "Anotarme en la lista de espera", WA, "Anotarme en la lista de espera", "Precio fundador", true],
  ["2027-01-05T00:00:00-03:00", "preventa", "Consultar preventa exclusiva", WA, "Ya estoy en la lista de espera", "Precio fundador", false],
  ["2027-01-18T23:59:59-03:00", "preventa", "Consultar preventa exclusiva", WA, "Ya estoy en la lista de espera", "Precio fundador", false],
  ["2027-01-19T00:00:00-03:00", "abierto", "Quiero entrar al reto", WA, "Quiero entrar al reto", "Inscripción general", false],
  ["2027-01-31T23:59:59-03:00", "abierto", "Quiero entrar al reto", WA, "Quiero entrar al reto", "Inscripción general", false],
  ["2027-02-01T00:00:00-03:00", "cerrado", "Anotarme para el próximo grupo", WA, "Anotarme para el próximo grupo", "Próximo grupo", false]
];
for (const [now, fase, heroLbl, heroHref, nowLbl, title, free] of cases) {
  await check(`fase ${fase} en ${now}`, async () => {
    const { ctx, page, requests } = await open(now);
    const s = await state(page);
    assert.equal(s.fase, fase);
    assert.equal(s.hero[0], heroLbl); assert.ok(s.hero[1].startsWith(heroHref), s.hero[1]);
    assert.equal(s.now[0], nowLbl); assert.ok(s.now[1].startsWith(heroHref), s.now[1]);
    assert.equal(s.title, title);
    assert.deepEqual(s.free, [free, free], "«Anotarte es gratis» solo en lista");
    assert.equal(s.date, "lunes 1 de febrero de 2027");
    if (fase === "lista" || fase === "preventa") assert.match(s.amtNow, /\$30\.000/);
    if (fase === "abierto") { assert.match(s.amtNow, /\$39\.000/); assert.equal(s.ctx, "Precio fundador"); assert.ok(!/mpago\.la|mercadopago/.test(await page.content()), "E01 plan B: sin link de Mercado Pago en la página"); }
    if (fase === "cerrado") assert.equal(s.amtNow, "");
    assert.ok(!requests.some(r => /wa\.me|mpago\.la|mercadopago/.test(r)), "no se abre WhatsApp ni Mercado Pago al cargar");
    await ctx.close();
  });
}

for (const [width, height] of [[360, 640], [390, 844], [1280, 800]]) {
  await check(`portada y desborde a ${width}px`, async () => {
    const { ctx, page } = await open("2026-12-10T12:00:00-03:00", { width, height });
    const r = await page.evaluate(() => {
      const b = document.querySelector(".hed .js-join").getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, iw: innerWidth, ctaBottom: b.bottom, ih: innerHeight };
    });
    assert.ok(r.sw <= r.iw, `scrollWidth ${r.sw} > ${r.iw}`);
    assert.ok(r.ctaBottom <= r.ih, `CTA principal fuera de la primera pantalla (${r.ctaBottom} > ${r.ih})`);
    // Solo la foto de portada y el logo se piden antes de desplazar.
    const imgs = await page.evaluate(() => performance.getEntriesByType("resource").filter(e => e.initiatorType === "img" || /\.(webp|png)$/.test(e.name)).map(e => e.name.split("/").pop()));
    assert.ok(!imgs.some(n => /entrenar|mapa-|evolucion|resultados|antes|despues/.test(n)), "capturas y resultados cargan diferido: " + imgs.join(","));
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
    await page.waitForTimeout(500);
    const sw2 = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(sw2 <= width, "sin desborde tras desplazar");
    if (shots) await page.evaluate(() => scrollTo(0, 0)), await page.screenshot({ path: path.join(shots, `landing-${width}-inicio.png`) });
    await ctx.close();
  });
}

await check("demo: enlace, pestañas con mouse y teclado", async () => {
  const { ctx, page } = await open("2026-12-10T12:00:00-03:00", { width: 360, height: 740 });
  await page.click('.hed a[href="#por-dentro"]');
  await page.waitForTimeout(400);
  const top = await page.evaluate(() => document.getElementById("por-dentro").getBoundingClientRect().top);
  assert.ok(Math.abs(top) < 80, "«Ver el reto por dentro» baja a la demo");
  const sel = () => page.evaluate(() => ({ tab: document.querySelector('[role="tab"][aria-selected="true"]').id, vis: [...document.querySelectorAll('[role="tabpanel"]')].filter(p => !p.hidden).map(p => p.id) }));
  assert.deepEqual(await sel(), { tab: "t-entrenar", vis: ["p-entrenar"] });
  await page.click("#t-mapa");
  assert.deepEqual(await sel(), { tab: "t-mapa", vis: ["p-mapa"] });
  await page.focus("#t-mapa"); await page.keyboard.press("ArrowRight");
  assert.deepEqual(await sel(), { tab: "t-evolucion", vis: ["p-evolucion"] });
  assert.equal(await page.evaluate(() => document.activeElement.id), "t-evolucion");
  await page.keyboard.press("ArrowRight");
  assert.equal((await sel()).tab, "t-entrenar", "las flechas dan la vuelta");
  await page.keyboard.press("End"); assert.equal((await sel()).tab, "t-evolucion");
  await page.keyboard.press("Home"); assert.equal((await sel()).tab, "t-entrenar");
  // La captura visible se lee a escala 1:1 en 360 px.
  await page.evaluate(() => document.querySelector("#p-entrenar img").scrollIntoView());
  await page.waitForTimeout(400);
  const img = await page.evaluate(() => { const i = document.querySelector("#p-entrenar img"); return { w: i.getBoundingClientRect().width, n: i.naturalWidth, alt: i.alt }; });
  assert.ok(img.w >= 356 && img.n > 0, `captura a ${img.w}px`);
  assert.match(img.alt, /Rutina A/);
  if (shots) await page.screenshot({ path: path.join(shots, "landing-360-demo.png") });
  await ctx.close();
});

await check("resultados, acordeones y CTA fijo", async () => {
  const { ctx, page } = await open("2026-12-10T12:00:00-03:00", { width: 360, height: 740 });
  const barShown = () => page.evaluate(() => document.getElementById("mbar").classList.contains("show"));
  assert.equal(await barShown(), false, "el CTA fijo no aparece en la portada");
  await page.evaluate(() => document.getElementById("resultados").scrollIntoView()); await page.waitForTimeout(500);
  assert.equal(await barShown(), true, "el CTA fijo aparece después de la portada");
  const loaded = await page.evaluate(async () => { const imgs = [...document.querySelectorAll("#resultados img")]; for (const i of imgs) { i.scrollIntoView(); await new Promise(r => setTimeout(r, 120)); } return imgs.map(i => i.complete && i.naturalWidth > 0); });
  assert.ok(loaded.every(Boolean), "fotos de resultados cargadas");
  assert.equal(await page.evaluate(() => [...document.querySelectorAll("#resultados .pair span")].map(s => s.textContent).join(",")), "Antes,Después,Antes,Después,Antes,Después");
  await page.evaluate(() => document.getElementById("plan-now").scrollIntoView({ block: "center" })); await page.waitForTimeout(1200);
  assert.equal(await barShown(), false, "el CTA fijo se oculta junto al botón de precio");
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".wa")).display), "none", "en celular WhatsApp va dentro de la barra, no flotando");
  // Acordeón con teclado
  await page.focus("#incluye summary"); await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.querySelector("#incluye details").open), true);
  await page.click("#q-garantia summary");
  assert.match(await page.locator("#q-garantia").innerText(), /8 de mayo de 2027/);
  // Enlaces discretos y legales siguen presentes.
  const links = await page.evaluate(() => [...document.querySelectorAll("footer a")].map(a => a.getAttribute("href")));
  for (const h of ["https://elesfit.com.ar/", "https://elesfit.com.ar/recetario/", "mapa/"]) assert.ok(links.includes(h), h);
  assert.ok(links.some(h => h.includes("arrepentimiento")), "botón de arrepentimiento");
  await ctx.close();
});

await check("modo claro: portada oscura y texto legible", async () => {
  const { ctx, page } = await open("2027-01-19T12:00:00-03:00", { width: 390, height: 844, theme: "light" });
  const c = await page.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, hero: getComputedStyle(document.querySelector(".hed")).backgroundColor, theme: document.documentElement.dataset.theme }));
  assert.equal(c.theme, "light"); assert.equal(c.bg, "rgb(255, 255, 255)"); assert.equal(c.hero, "rgb(0, 0, 0)");
  if (shots) { await page.evaluate(() => document.getElementById("precio").scrollIntoView({behavior:"instant"})); await page.waitForTimeout(600); await page.screenshot({ path: path.join(shots, "landing-390-precio-claro-general.png") }); }
  await ctx.close();
});

await check("movimiento reducido: contenido visible sin animaciones", async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date("2026-12-10T12:00:00-03:00"));
  await page.goto(url);
  const op = await page.evaluate(() => [...document.querySelectorAll("main h2")].map(h => getComputedStyle(h).opacity));
  assert.ok(op.every(o => o === "1"));
  await ctx.close();
});

await browser.close();
console.log(failures ? `\n${failures} prueba(s) fallaron` : "\nTodas las pruebas pasaron");
process.exit(failures ? 1 : 0);

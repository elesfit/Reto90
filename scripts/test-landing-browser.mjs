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
  botones: [...document.querySelectorAll(".js-join")].map(a => [a.querySelector(".lbl").textContent, decodeURIComponent(a.href)]),
  montos: [...document.querySelectorAll('[data-f="monto"]')].filter(e => !e.hidden).map(e => e.textContent),
  titulo: document.querySelector('[data-f="titulo"]').textContent,
  contexto: document.querySelector('[data-f="contexto"]').hidden ? "" : document.querySelector('[data-f="contexto"]').textContent,
  nota: document.querySelector('.hed [data-f="nota"]').textContent,
  fecha: document.querySelector('[data-cfg="inicio-corto"]').textContent
}));

const WA = "https://wa.me/5491169128457?text=";
const cases = [
  ["2026-12-10T12:00:00-03:00", "lista", "Anotarme en la lista", /lista de espera/, "Precio fundador", "$30.000"],
  ["2027-01-04T23:59:59-03:00", "lista", "Anotarme en la lista", /lista de espera/, "Precio fundador", "$30.000"],
  ["2027-01-05T00:00:00-03:00", "preventa", "Quiero mi lugar", /precio fundador/, "Precio fundador", "$30.000"],
  ["2027-01-18T23:59:59-03:00", "preventa", "Quiero mi lugar", /precio fundador/, "Precio fundador", "$30.000"],
  ["2027-01-19T00:00:00-03:00", "abierto", "Quiero mi lugar", /inscripción general/, "Inscripción general", "$39.000"],
  ["2027-01-31T23:59:59-03:00", "abierto", "Quiero mi lugar", /inscripción general/, "Inscripción general", "$39.000"],
  ["2027-02-01T00:00:00-03:00", "cerrado", "Avisame del próximo", /próximo grupo/, "Próximo grupo", ""]
];
for (const [now, fase, label, msj, titulo, monto] of cases) {
  await check(`fase ${fase} en ${now}`, async () => {
    const { ctx, page, requests } = await open(now);
    const s = await state(page);
    assert.equal(s.fase, fase);
    assert.equal(s.botones.length, 4, "portada, precio, cierre y barra fija");
    for (const [l, h] of s.botones) { assert.equal(l, label, "un solo botón en toda la página"); assert.ok(h.startsWith(WA), h); assert.match(h, msj); }
    assert.equal(s.titulo, titulo);
    assert.deepEqual(s.montos, monto ? [monto, monto, monto] : [], "mismo precio en portada, tarjeta y barra");
    assert.equal(/gratis/.test(s.nota), fase === "lista", "«Anotarte es gratis» solo en lista");
    assert.equal(s.fecha, "lunes 1 de febrero");
    if (fase === "lista" || fase === "preventa") assert.match(s.contexto, /\$39\.000/); else assert.equal(s.contexto, "");
    const html = await page.content();
    assert.ok(!/mpago\.la|mercadopago\./.test(html), "E01 plan B: sin link de Mercado Pago en la página");
    assert.ok(!requests.some(r => /wa\.me|mpago\.la|mercadopago/.test(r)), "no se abre WhatsApp ni Mercado Pago al cargar");
    await ctx.close();
  });
}

// Cupos completos antes de la fecha: se simula el cambio de una línea en CONFIG.
for (const [now, clave, fase, label, msj, titulo, montos] of [
  ["2027-01-08T12:00:00-03:00", "agotadoFundador", "preventa-agotada", "Anotarme para la general", /inscripción general/, "Inscripción general", ["$39.000", "$39.000", "$39.000"]],
  ["2027-01-25T12:00:00-03:00", "agotadoGeneral", "general-agotada", "Avisame si hay lugar", /se libera un lugar/, "Cupos completos", []]
]) {
  await check(`cupos agotados: ${fase}`, async () => {
    const { ctx, page } = await open(now);
    await page.evaluate(k => { CONFIG[k] = true; pintar(faseEn(Date.now())); }, clave);
    const s = await state(page);
    assert.equal(s.fase, fase); assert.equal(s.titulo, titulo); assert.deepEqual(s.montos, montos);
    for (const [l, h] of s.botones) { assert.equal(l, label); assert.match(h, msj); }
    assert.ok(!/\$30\.000/.test(await page.locator("#inicio").innerText() + await page.locator("#plan-now").innerText()), "no ofrece el precio fundador");
    await ctx.close();
  });
}

await check("portada en preventa aclara para quién es y los pasos incluyen la cuenta", async () => {
  const { ctx, page } = await open("2027-01-06T12:00:00-03:00", { width: 360, height: 640 });
  assert.match((await state(page)).nota, /lista de espera/);
  assert.ok(await page.evaluate(() => document.querySelector('.hed .js-join').getBoundingClientRect().bottom <= innerHeight), "botón en la primera pantalla");
  const pasos = await page.locator(".steps li").allTextContents();
  assert.equal(pasos.length, 4); assert.match(pasos[1], /Creás tu cuenta/); assert.match(pasos[2], /Pagás/);
  await ctx.close();
});

await check("la etapa cambia sola con la página abierta", async () => {
  const { ctx, page } = await open("2027-01-18T23:59:59-03:00");
  await page.evaluate(() => pintar(faseEn(new Date("2027-01-19T00:00:00-03:00"))));
  const s = await state(page);
  assert.equal(s.fase, "abierto"); assert.deepEqual(s.montos, ["$39.000", "$39.000", "$39.000"]);
  await ctx.close();
});

for (const [width, height] of [[360, 640], [390, 844], [1280, 800]]) {
  await check(`portada y desborde a ${width}px`, async () => {
    const { ctx, page } = await open("2026-12-10T12:00:00-03:00", { width, height });
    const r = await page.evaluate(() => {
      const b = document.querySelector(".hed .js-join").getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, iw: innerWidth, ctaBottom: b.bottom, ih: innerHeight };
    });
    assert.ok(r.sw <= r.iw, `scrollWidth ${r.sw} > ${r.iw}`);
    const pr = await page.evaluate(() => { const b = document.querySelector(".hed-pr").getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; });
    assert.ok(pr, "el precio se ve en la primera pantalla");
    assert.ok(r.ctaBottom <= r.ih, `CTA principal fuera de la primera pantalla (${r.ctaBottom} > ${r.ih})`);
    // Solo la foto de portada y el logo se piden antes de desplazar.
    const imgs = await page.evaluate(() => performance.getEntriesByType("resource").filter(e => e.initiatorType === "img" || /\.(webp|png)$/.test(e.name)).map(e => e.name.split("/").pop()));
    assert.ok(!imgs.some(n => /hoy|serie|progreso|antes|despues/.test(n)), "capturas y resultados cargan diferido: " + imgs.join(","));
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
    await page.waitForTimeout(500);
    const sw2 = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(sw2 <= width, "sin desborde tras desplazar");
    if (shots) await page.evaluate(() => scrollTo(0, 0)), await page.screenshot({ path: path.join(shots, `landing-${width}-inicio.png`) });
    await ctx.close();
  });
}

await check("pantallas de la app: tira deslizable", async () => {
  const { ctx, page } = await open("2026-12-10T12:00:00-03:00", { width: 360, height: 740 });
  await page.evaluate(() => document.getElementById("por-dentro").scrollIntoView({ behavior: "instant" }));
  const r = await page.evaluate(async () => {
    const t = document.querySelector(".shots"), im = [...t.querySelectorAll("img")];
    for (const i of im) { i.scrollIntoView({ behavior: "instant" }); await new Promise(r => setTimeout(r, 150)); }
    return { desliza: t.scrollWidth > t.clientWidth, movio: t.scrollLeft > 0, ok: im.every(i => i.complete && i.naturalWidth > 0 && i.alt), n: im.length };
  });
  assert.deepEqual(r, { desliza: true, movio: true, ok: true, n: 3 });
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
  assert.equal(await page.locator(".wa").count(), 0, "sin WhatsApp flotante: un solo botón");
  // Acordeón con teclado
  await page.focus("#incluye summary"); await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.querySelector("#incluye details").open), true);
  await page.click('a[href="#q-garantia"]');
  assert.equal(await page.evaluate(() => document.getElementById("q-garantia").open), true, "«Ver condiciones» abre la garantía");
  assert.match(await page.locator("#q-garantia").innerText(), /8 de mayo de 2027/);
  // Vivos y corrección: lo que decidió Leandro el 26/12.
  const todo = await page.evaluate(() => document.body.textContent);
  assert.match(todo, /3 vivos con Leandro, uno por fase \(semanas 2, 6 y 10\)/); assert.ok(!/\bmapa\b/i.test(todo), "el mapa viejo ya no va"); assert.ok(!/una corrección de técnica por video en cada fase/.test(todo), "no se promete corrección individual");
  // No se perdió ninguna pregunta ni condición al ordenar.
  assert.equal(await page.locator("#preguntas details").count(), 17, "16 preguntas y «Ver más preguntas»");
  assert.ok(!/video(s)? de técnica|en producción/i.test(await page.evaluate(() => document.body.textContent)), "no se prometen videos de técnica");
  // Enlaces discretos y legales siguen presentes.
  const links = await page.evaluate(() => [...document.querySelectorAll("footer a")].map(a => a.getAttribute("href")));
  for (const h of ["https://elesfit.com.ar/", "https://elesfit.com.ar/recetario/"]) assert.ok(links.includes(h), h);
  // Hasta que la app nueva esté en producción (3/1), la landing no enlaza a la app.
  assert.ok(!links.includes("mapa/"), "sin enlace a la app vieja");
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

await check("«¿Cuánto cuesta?» dice el precio de cada etapa en la primera línea", async () => {
  for (const [now, si, no] of [
    ["2026-12-30T12:00:00-03:00", [/^\$30\.000 en la preventa, del 5 al 18 de enero \(30 cupos\)/, /\$39\.000 en la inscripción general, del 19 al 31 de enero/], null],
    ["2027-01-06T12:00:00-03:00", [/^\$30\.000/, /\$39\.000/], null],
    ["2027-01-20T12:00:00-03:00", [/^\$39\.000/], /30\.000/],
    ["2027-02-02T12:00:00-03:00", [/ya cerró/], /\$/]
  ]) {
    const { ctx, page } = await open(now);
    const t = await page.evaluate(() => document.querySelector("#q-precio b").textContent);
    for (const re of si) assert.match(t, re); if (no) assert.doesNotMatch(t, no);
    if (now.startsWith("2027-01-06")) for (const [k, re] of [["agotadoFundador", /^\$39\.000.*ya se agotaron/], ["agotadoGeneral", null]]) if (re) {
      await page.evaluate(k => { CONFIG[k] = true; pintar(faseEn(Date.now())); }, k);
      assert.match(await page.evaluate(() => document.querySelector("#q-precio b").textContent), re);
    }
    await ctx.close();
  }
});

await check("imagen para compartir y dirección oficial", async () => {
  const { ctx, page } = await open("2026-12-30T12:00:00-03:00");
  const m = await page.evaluate(() => ({ img: document.querySelector('[property="og:image"]').content, w: document.querySelector('[property="og:image:width"]').content, h: document.querySelector('[property="og:image:height"]').content, can: document.querySelector('[rel="canonical"]').href }));
  assert.equal(m.can, "https://elesfit.com.ar/Reto90/");
  const file = path.join(root, m.img.replace("https://elesfit.com.ar/Reto90/", ""));
  const jpg = (await import("node:fs")).readFileSync(file);
  assert.ok(jpg.length < 300000, "liviana para WhatsApp");
  const real = await page.evaluate(async b => { const i = new Image(); i.src = "data:image/jpeg;base64," + b; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, jpg.toString("base64"));
  assert.deepEqual(real, [Number(m.w), Number(m.h)]);
  await ctx.close();
});

await check("letras propias: cargan y nada sale hacia Google", async () => {
  const { ctx, page, requests } = await open("2026-12-10T12:00:00-03:00", { width: 390, height: 844 });
  const loaded = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === "loaded").map(f => f.family.replace(/"/g, "") + f.weight); });
  for (const f of ["Oswald700", "Poppins400", "Poppins600"]) assert.ok(loaded.includes(f), f + " en " + loaded.join(","));
  assert.ok(!requests.some(r => /^https?:/.test(r)), "pedidos externos: " + requests.filter(r => /^https?:/.test(r)).join(","));
  await ctx.close();
});

await browser.close();
console.log(failures ? `\n${failures} prueba(s) fallaron` : "\nTodas las pruebas pasaron");
process.exit(failures ? 1 : 0);

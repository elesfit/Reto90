// Guía de inicio de Rafi en navegador real: bienvenida -> guía -> Hoy, usuario existente, cambio de teléfono,
// Mi cuenta, accesibilidad, botón Atrás, letra grande, fallback sin WebGL / sin JSON, reducir movimiento y WebGL cleanup.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

const server = createServer(async (req, res) => {
  const p = new URL(req.url, "http://127.0.0.1").pathname.replace(/\/$/, "/index.html");
  try {
    const f = path.join(root, p);
    if (!f.startsWith(root + path.sep)) throw new Error("out");
    res.setHeader("content-type", mime[path.extname(f)] || "application/octet-stream");
    res.end(await readFile(f));
  } catch {
    res.statusCode = 404;
    res.end();
  }
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;
// PARTE=1..9 corre solo ese caso, para lanzarlos a la vez.
const toca = (n) => !process.env.PARTE || process.env.PARTE.split(",").includes(String(n));
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function mountAppPage({
  viewport = { width: 390, height: 844 },
  reducedMotion = false,
  existingState = null,
  remoteGuideSeen = false,
  blockRafiJson = false,
  disableWebGL = false,
  uid = "usuario-prueba-1",
  visita = null,
  miembro = false,
} = {}) {
  const ctx = await browser.newContext({
    viewport,
    reducedMotion: reducedMotion ? "reduce" : "no-preference",
    deviceScaleFactor: process.env.SHOT_DIR ? 2 : 1,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  let guideSaves = 0;
  let guideReads = 0;
  page.on("pageerror", (e) => errors.push(e.message));

  await page.addInitScript(({ uid, existingState, disableWebGL, visita }) => {
    window.__webglTracker = { created: 0, lost: 0 };
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === "webgl" || type === "experimental-webgl") {
        if (disableWebGL) return null;
        const gl = origGetContext.call(this, type, ...args);
        if (gl) {
          window.__webglTracker.created += 1;
          const origExt = gl.getExtension.bind(gl);
          gl.getExtension = (name) => {
            const ext = origExt(name);
            if (name === "WEBGL_lose_context" && ext) {
              return {
                loseContext() {
                  window.__webglTracker.lost += 1;
                  ext.loseContext();
                },
              };
            }
            return ext;
          };
        }
        return gl;
      }
      return origGetContext.call(this, type, ...args);
    };
    const key = `elesfit-mapa-v1:elesfit-90-staging:${uid}:ELESFIT_90`;
    if (existingState) localStorage.setItem(key, JSON.stringify(existingState));
    if (visita !== null && !localStorage.getItem(`${key}:visita`)) localStorage.setItem(`${key}:visita`, String(visita));
    localStorage.setItem("elesfit-boot-seen", new Date().toISOString().slice(0, 10));
  }, { uid, existingState, disableWebGL, visita });

  await page.exposeFunction("__guideRead", () => {
    guideReads += 1;
    return { ok: true, seen: remoteGuideSeen, seenAt: remoteGuideSeen ? "2027-02-01T12:00:00Z" : null };
  });
  await page.exposeFunction("__guideSave", () => {
    guideSaves += 1;
    remoteGuideSeen = true;
    return { ok: true, seen: true, seenAt: "2027-02-02T12:00:00Z" };
  });

  await page.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== origin) return route.abort();
    if (blockRafiJson && u.pathname.endsWith("rafi-fuego.json")) return route.fulfill({ status: 404, body: "not found" });
    if (u.pathname === "/mapa/auth-entry.js") {
      return route.fulfill({
        contentType: "text/javascript; charset=utf-8",
        body: `
          import { mountLegacyApp } from "./legacy-app.js";
          import { bootIntro } from "./boot-intro.js";
          const serverNow = Date.parse("2027-02-05T15:00:00Z");
          const client = {
            getGuideState: () => window.__guideRead(),
            saveGuideState: () => window.__guideSave(),
            getWeeklyProgress: async () => ({ enabled: false, data: null, revision: null }),
            saveWeeklyProgress: async () => ({ enabled: false }),
            getAssessment: async () => ({ enabled: false, data: null, revision: null }),
            saveAssessment: async () => ({ enabled: false }),
            getCurrentGoal: async () => ({ goal: null, revision: null }),
            saveCurrentGoal: async () => ({ goal: null, revision: null }),
            community: async (que) => {
              const look = { avatar: "fuerza", color: "rosa" }, a = String(que);
              if (!${miembro}) return { ok: true, profile: null, posts: [], chispas: [], messages: [] };
              if (a.startsWith("profile")) return { ok: true, consent: true, chispas: true, handle: "abcdefghijkl", displayName: "Sofi", audience: "comunidad", look, bio: "", badges: [], conPremios: true, premios: {} };
              if (a.startsWith("feed")) return { ok: true, next: "", posts: [{ id: "ajena0000000001", who: "mnopqrstuvwx", name: "Persona ficticia", look, kind: "racha", ref: "7", text: "Una semana seguida", createdAt: "2027-02-05T12:00:00Z", reactions: {}, comments: 0, audience: "comunidad" }] };
              return { ok: true, people: [], posts: [], chispas: [], messages: [] };
            },
          };
          document.getElementById("access-root").hidden = true;
          bootIntro.dismiss();
          document.body.classList.add("authorized");
          window.__cleanup = mountLegacyApp({
            uid: ${JSON.stringify(uid)},
            firebaseProjectId: "elesfit-90-staging",
            authorization: { authorized: true, editionId: "ELESFIT_90", groupId: "ene27", access: "read-write", serverNow },
            getServerNow: () => serverNow,
            isCurrentSession: () => true,
            authClient: client,
          });
        `,
      });
    }
    return route.continue();
  });

  await page.goto(`${origin}/mapa/index.html`, { waitUntil: "domcontentloaded" });
  return { ctx, page, errors, stats: () => ({ guideReads, guideSaves }) };
}

/** Desde el primer paso con foco hasta el último: pantalla correcta, foco sobre el elemento real y tarjeta adentro y sin taparlo. */
async function recorrer(page) {
  const { width, height } = page.viewportSize();
  for (const [i, [titulo, foco, vista]] of [["Tu día empieza acá", "#go-week", "inicio"], ["Tu racha me enciende", "#top-racha", "inicio"], ["Entrená paso a paso", '.nav [data-v="semana"]', "semana"], ["Seguí tu camino", '.nav [data-v="reto"]', "reto"], ["El grupo te acompaña", '.nav [data-v="comunidad"]', "comunidad"], ["Mirá cuánto cambiaste", '.nav [data-v="progreso"]', "progreso"]].entries()) {
    if (i) await page.locator("#guia-rafi .gr-ir").click();
    assert.equal(await page.locator("#gr-titulo").textContent(), titulo);
    assert.equal(await page.locator("#guia-rafi .gr-paso").textContent(), `${i + 1} de 6`);
    assert.equal(await page.locator(vista === "semana" ? '#sheet.on[data-mode="train"]' : `#v-${vista}.on`).count(), 1, vista); assert.equal(await page.locator("#sheet.on").count(), vista === "semana" ? 1 : 0);
    // La pestaña explicada queda encendida, también Entrenar.
    assert.equal(await page.locator(`.nav [data-v="${vista}"].on`).count(), 1);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "gr-titulo");
    await page.waitForTimeout(process.env.SHOT_DIR ? 2300 : 1050);
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/${width}-${i + 1}.png` });
    const m = await page.evaluate((f) => { const c = (e) => { const { left, top, right, bottom } = e.getBoundingClientRect(); return { left, top, right, bottom }; }; return { t: c(document.querySelector(f)), f: c(document.querySelector(".gr-foco")), c: c(document.querySelector(".gr-tarjeta")) }; }, foco);
    assert.ok(m.f.left <= m.t.left + 1 && m.f.right >= m.t.right - 1 && m.f.top <= m.t.top + 1 && m.f.bottom >= m.t.bottom - 1, `${titulo}: ilumina el elemento ${JSON.stringify(m)}`);
    assert.ok(m.c.top >= 0 && m.c.bottom <= height && m.c.left >= 0 && m.c.right <= width, `${titulo}: la tarjeta entra ${JSON.stringify(m)}`);
    assert.ok(m.c.bottom <= m.t.top + 1 || m.c.top >= m.t.bottom - 1, `${titulo}: la tarjeta no tapa lo que explica ${JSON.stringify(m)}`);
  }
}

try {
  // 1) Usuario nuevo: bienvenida (4 pasos) -> #w-go -> guía (6 pasos) -> Ir a Hoy -> Hoy.
  if (toca(1)) {
    const { ctx, page, errors, stats } = await mountAppPage({ viewport: { width: 390, height: 844 } });
    await page.locator("#welcome.on").waitFor();
    assert.match(await page.locator("#w-rafi").getAttribute("src"), /cara-calma/);
    await page.locator("#w-name").fill("Sofi");
    assert.match(await page.locator("#w-rafi").getAttribute("src"), /cara-risa/, "Rafi reacciona al nombre");
    if (process.env.SHOT_DIR) { await page.waitForFunction(() => !document.querySelector(".ef-boot")); await page.waitForTimeout(900); await page.screenshot({ path: `${process.env.SHOT_DIR}/390-w.png` }); }
    await page.locator("#w-n1").click();
    await page.locator("#w-nc").click();
    await page.locator("#w-n2").click(); await page.locator("#w-n3").click();
    await page.locator("#w-go").click();

    const dlg = page.locator("#guia-rafi");
    await dlg.waitFor();
    assert.equal(await dlg.getAttribute("role"), "dialog");
    assert.equal(await dlg.getAttribute("aria-modal"), "true");
    assert.equal(await dlg.getAttribute("aria-labelledby"), "gr-titulo");
    assert.equal(await page.locator("#gr-titulo").textContent(), "¿Damos una vuelta, Sofi?");
    assert.equal(await page.locator("#guia-rafi .gr-ir").textContent(), "Empezar");
    assert.equal(await page.locator("#guia-rafi .gr-saltar").isVisible(), true);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "gr-titulo");
    assert.equal(await page.locator("#guia-rafi canvas").getAttribute("aria-hidden"), "true");
    assert.equal(await page.locator("#guia-rafi .gr-fija").getAttribute("aria-hidden"), "true");

    if (process.env.SHOT_DIR) { await page.waitForTimeout(2000); await page.screenshot({ path: `${process.env.SHOT_DIR}/390-0.png` }); }
    // Trampa de foco: Tab no sale del diálogo.
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.getElementById("guia-rafi").contains(document.activeElement)), true);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.getElementById("guia-rafi").contains(document.activeElement)), true);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.getElementById("guia-rafi").contains(document.activeElement)), true);

    // Esperar a que cargue WebGL (1 solo contexto).
    await page.waitForFunction(() => window.__webglTracker.created - window.__webglTracker.lost === 1 && !document.querySelector("#guia-rafi canvas").hidden);

    // Seis pasos: cada uno abre su pantalla, ilumina el elemento real y no lo tapa.
    await page.locator("#guia-rafi .gr-ir").click();
    assert.equal(await page.locator("#guia-rafi .gr-antes").isVisible(), true);
    await recorrer(page);
    assert.equal(await page.locator("#guia-rafi .gr-ir").textContent(), "Ir a Hoy");
    assert.equal(await page.locator("#guia-rafi .gr-saltar").isVisible(), false);
    assert.equal(await page.evaluate(() => window.__webglTracker.created - window.__webglTracker.lost), 1, "un solo contexto WebGL");

    // «Anterior» y el botón Atrás del teléfono vuelven un paso; en el primero no hay «Anterior».
    await page.locator("#guia-rafi .gr-antes").click();
    assert.equal(await page.locator("#gr-titulo").textContent(), "El grupo te acompaña");
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("#gr-titulo")?.textContent === "Seguí tu camino");
    assert.equal(await page.locator("#v-reto.on").count(), 1);
    for (let i = 0; i < 4; i += 1) await page.locator("#guia-rafi .gr-antes").click();
    assert.equal(await page.locator("#gr-titulo").textContent(), "¿Damos una vuelta, Sofi?");
    assert.equal(await page.locator("#guia-rafi .gr-antes").isVisible(), false);
    for (let i = 0; i < 6; i += 1) await page.locator("#guia-rafi .gr-ir").click();

    // Ir a Hoy cierra la guía, libera WebGL y muestra Hoy.
    await page.locator("#guia-rafi .gr-ir").click();
    await dlg.waitFor({ state: "detached" });
    assert.equal(await page.locator("#v-inicio.on").count(), 1);
    assert.equal(await page.evaluate(() => window.__webglTracker.created - window.__webglTracker.lost), 0, "libera el contexto WebGL al cerrar");
    assert.ok(stats().guideSaves >= 1, "guarda en servidor que ya vio la guía");

    // En Mi cuenta, «Ver la guía de Rafi» la vuelve a abrir y Atrás en pantalla 1 la cierra.
    // Después de la guía, a cada persona nueva se le ofrece cargar su punto de partida: acá lo deja para después.
    await page.locator("#inicio-partida-modal").waitFor();
    await page.locator("#ip-partida-skip").click();
    await page.locator("#me-btn").click();
    await page.locator("#v-perfil.on").waitFor();
    // La primera vez, la pantalla se explica sola.
    await dlg.waitFor();
    assert.equal(await page.locator("#gr-titulo").textContent(), "Este es tu perfil");
    await page.locator("#guia-rafi .gr-saltar").click();
    await dlg.waitFor({ state: "detached" });
    await page.locator("#pf-sec-ayuda").evaluate((d) => { d.open = true; });
    await page.locator("#pf-guia-rafi").click();
    await dlg.waitFor();
    assert.equal(await page.locator("#gr-titulo").textContent(), "¿Damos una vuelta, Sofi?");
    // Saltar a mitad de camino vuelve a la pantalla de donde salió, y Atrás sigue llevando a Hoy.
    for (let i = 0; i < 4; i += 1) await page.locator("#guia-rafi .gr-ir").click();
    await page.locator("#v-reto.on").waitFor();
    await page.locator("#guia-rafi .gr-saltar").click();
    await dlg.waitFor({ state: "detached" });
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#v-perfil.on").count(), 1);
    await page.locator("#pf-guia-rafi").click();
    await page.goBack();
    await dlg.waitFor({ state: "detached" });
    assert.equal(await page.locator("#v-perfil.on").count(), 1);
    await page.goBack();
    await page.locator("#v-inicio.on").waitFor();

    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 2) Usuario existente (ya tiene nombre en localStorage): NO le aparece la guía sola.
  if (toca(2)) {
    const { ctx, page, errors } = await mountAppPage({
      viewport: { width: 360, height: 640 },
      existingState: { v: 1, name: "Mateo", lugar: "gym", grupo: "ene27", w: {}, L: {}, shop: {}, bk: 0 },
    });
    await page.locator("#v-inicio.on").waitFor();
    await page.waitForTimeout(450);
    assert.equal(await page.locator("#welcome.on").count(), 0);
    assert.equal(await page.locator("#guia-rafi").count(), 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 3) Usuario existente que cambia de teléfono (localStorage vacío, servidor dice seen: true): NO le aparece la guía sola.
  if (toca(3)) {
    const { ctx, page, errors } = await mountAppPage({
      viewport: { width: 360, height: 640 },
      existingState: null,
      remoteGuideSeen: true,
    });
    await page.locator("#welcome.on").waitFor();
    await page.locator("#w-name").fill("Mateo");
    await page.locator("#w-n1").click();
    await page.locator("#w-nc").click();
    await page.locator("#w-n2").click(); await page.locator("#w-n3").click();
    await page.locator("#w-go").click();
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#guia-rafi").count(), 0, "no reaparece al cambiar de teléfono");
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 4) Fallback sin WebGL + letra grande a 360x640: textos inmediatos, imagen de fijas/, texto con scroll y botón visible.
  if (toca(4)) {
    const { ctx, page, errors } = await mountAppPage({
      viewport: { width: 360, height: 640 },
      disableWebGL: true,
      existingState: { v: 1, name: "Luna", lugar: "gym", grupo: "ene27", w: {}, L: {}, shop: {}, bk: 0, guiaRafi: 2 },
    });
    await page.locator("#me-btn").click();
    await page.locator("#pf-sec-ayuda").evaluate((d) => { d.open = true; });
    await page.locator("#pf-guia-rafi").click();
    await page.locator("#guia-rafi").waitFor();
    await page.waitForTimeout(250);
    assert.equal(await page.locator("#guia-rafi .gr-fija").isVisible(), true, "muestra imagen fija sin WebGL");
    assert.match(await page.locator("#guia-rafi .gr-fija").getAttribute("src"), /ui\/rafi\/fijas\/.+\.webp$/);
    // Simular letra muy grande (200%) en pantalla 2 (texto más largo).
    await page.locator("#guia-rafi .gr-ir").click();
    await page.addStyleTag({ content: "#guia-rafi .gr-texto h1{font-size:64px!important}#guia-rafi .gr-texto p{font-size:36px!important;line-height:1.5!important}" });
    await page.waitForTimeout(700);
    const geom = await page.evaluate(() => {
      const btn = document.querySelector("#guia-rafi .gr-ir").getBoundingClientRect();
      const txt = document.querySelector("#guia-rafi .gr-texto");
      return { btnTop: btn.top, btnBottom: btn.bottom, innerH: innerHeight, scrollH: txt.scrollHeight, clientH: txt.clientHeight };
    });
    assert.ok(geom.btnBottom <= geom.innerH + 1 && geom.btnTop >= 0, "botón sigue a la vista con letra grande");
    assert.ok(geom.scrollH > geom.clientH, "el texto se desplaza cuando no entra con letra grande");
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 5) Fallback si falta rafi-fuego.json (404) y con prefers-reduced-motion: reduce.
  if (toca(5)) {
    const { ctx, page, errors } = await mountAppPage({
      viewport: { width: 360, height: 640 },
      blockRafiJson: true,
      reducedMotion: true,
      existingState: { v: 1, name: "Nico", lugar: "casa", grupo: "ene27", w: {}, L: {}, shop: {}, bk: 0, guiaRafi: 2 },
    });
    await page.locator("#me-btn").click();
    await page.locator("#pf-sec-ayuda").evaluate((d) => { d.open = true; });
    await page.locator("#pf-guia-rafi").click();
    await page.locator("#guia-rafi").waitFor();
    await page.waitForTimeout(250);
    assert.equal(await page.locator("#gr-titulo").textContent(), "¿Damos una vuelta, Nico?");
    assert.equal(await page.locator("#guia-rafi .gr-fija").isVisible(), true);
    await page.locator("#guia-rafi .gr-ir").click();
    await recorrer(page);
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 6) Después de varios días sin entrar, Rafi recibe a la persona una sola vez y sin reproches.
  if (toca(6)) {
    const semana = { s: [1, 1, 0, 0], h: [0, 0, 0, 0, 0, 0, 0], p: [0, 0, 0, 0, 0, 0, 0], ci: 0, ct: 0, nt: "" };
    const { ctx, page, errors } = await mountAppPage({ viewport: { width: 390, height: 844 }, visita: 0,
      existingState: { v: 1, name: "Sofi", lugar: "gym", grupo: "ene27", w: { 1: semana }, L: {}, shop: {}, bk: 0, guiaRafi: 2 } });
    // La insignia pendiente tiene prioridad: el saludo no se encima.
    await page.locator(".badge-cel").waitFor({ timeout: 12000 });
    assert.equal(await page.locator("#guia-rafi").count(), 0);
    await page.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.endsWith(":visita")); localStorage.setItem(k, "0"); });
    await page.reload();
    await page.locator("#guia-rafi").waitFor();
    assert.equal(await page.locator("#gr-titulo").textContent(), "Qué bueno verte, Sofi");
    assert.match(await page.locator("#gr-desc").textContent(), /2 entrenos/);
    if (process.env.SHOT_DIR) { await page.waitForTimeout(1600); await page.screenshot({ path: `${process.env.SHOT_DIR}/volver.png` }); }
    await page.locator("#guia-rafi .gr-saltar").click();
    await page.locator("#guia-rafi").waitFor({ state: "detached" });
    await page.reload();
    await page.waitForTimeout(700);
    assert.equal(await page.locator("#guia-rafi").count(), 0, "el mismo día no se repite");
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 7) y 8) Recorrido corto de cada pantalla: aparece solo la primera vez, ilumina lo que explica, entra en la pantalla y no lo tapa.
  for (const [parte, viewport, miembro = false] of [[7, { width: 390, height: 844 }], [8, { width: 360, height: 640 }], [9, { width: 360, height: 640 }, true]]) if (toca(parte)) {
    const { ctx, page, errors } = await mountAppPage({ viewport, miembro,
      existingState: { v: 1, name: "Sofi", lugar: "gym", grupo: "ene27", w: {}, L: {}, shop: {}, bk: 0, guiaRafi: 1 } });
    const dlg = page.locator("#guia-rafi"), { width, height } = viewport;
    const abrir = {
      inicio: async () => {},
      semana: () => page.locator('.nav [data-v="semana"]').click(),
      reto: () => page.locator('.nav [data-v="reto"]').click(),
      comunidad: () => page.locator('.nav [data-v="comunidad"]').click(),
      progreso: () => page.locator('.nav [data-v="progreso"]').click(),
      todo: () => page.locator('.acc [data-go="todo"]').click(),
      racha: () => page.locator("#top-racha").click(),
      perfil: () => page.locator("#me-btn").click(),
    };
    for (const [vista, ir] of Object.entries(abrir)) {
      if (miembro && !["inicio", "comunidad"].includes(vista)) continue;
      if (vista === "todo") await page.locator('.nav [data-v="inicio"]').click();
      await ir();
      await dlg.waitFor().catch(async (e) => { throw new Error(`${vista}: no aparece. ${await page.evaluate(() => JSON.stringify({ vista: document.querySelector(".view.on")?.id, hoja: document.querySelector("#sheet").className, modales: [...document.querySelectorAll('.ef-boot, [aria-modal="true"]:not(#sheet), dialog[open]')].map((x) => x.id || x.className), puntos: document.querySelectorAll("#rank-list .rt-puntos").length }))}`, { cause: e }); });
      let pasos = 0;
      for (let i = 0; ; i += 1) {
        pasos += 1;
        await page.waitForTimeout(process.env.SHOT_DIR ? 1700 : 1000);
        if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/r-${width}${miembro ? "m" : ""}-${vista}-${i}.png` });
        const m = await page.evaluate(async () => {
          const { RECORRIDOS } = await import("./ui/recorridos.js"), titulo = document.querySelector("#gr-titulo").textContent;
          const paso = Object.values(RECORRIDOS).flatMap((x) => x.pasos).find((x) => x.titulo === titulo);
          const c = (e) => { const { left, top, right, bottom } = e.getBoundingClientRect(); return { left, top, right, bottom }; };
          const nodo = [...document.querySelectorAll(paso.foco)].find((x) => x.getClientRects().length);
          return { titulo, n: document.querySelector(".gr-paso").textContent, t: nodo && c(nodo), f: c(document.querySelector(".gr-foco")), c: c(document.querySelector(".gr-tarjeta")), boton: document.querySelector(".gr-ir").textContent };
        });
        const d = `${width} ${vista}: ${JSON.stringify(m)}`;
        assert.ok(m.t, d);
        assert.ok(m.f.top >= 0 && m.f.top <= m.t.top + 1 && (m.f.bottom >= m.t.bottom - 1 || m.f.bottom - m.f.top >= height * 0.3), `ilumina ${d}`);
        assert.ok(m.c.top >= 0 && m.c.bottom <= height && m.c.left >= 0 && m.c.right <= width, `entra ${d}`);
        assert.ok(m.c.bottom <= m.f.top + 1 || m.c.top >= m.f.bottom - 1, `no tapa ${d}`);
        await page.locator("#guia-rafi .gr-ir").click();
        if (m.boton === "Listo") break;
      }
      await dlg.waitFor({ state: "detached" });
      if (vista === "comunidad") assert.equal(pasos, miembro ? 4 : 1, "quien ya participa ve cómo se usa");
      assert.equal(await page.locator(vista === "semana" ? '#sheet.on[data-mode="train"]' : `#v-${vista}.on`).count(), 1, `sigue en ${vista}`);
    }
    if (miembro) { assert.deepEqual(errors, []); await ctx.close(); continue; }
    // La segunda vez no vuelve; desde Ayuda se puede pedir de nuevo.
    await page.locator('.nav [data-v="progreso"]').click();
    await page.waitForTimeout(1300);
    assert.equal(await dlg.count(), 0);
    await page.locator("#me-btn").click();
    await page.locator("#pf-sec-ayuda").evaluate((x) => { x.open = true; });
    await page.locator("#pf-guia-tabs").click();
    await page.locator('.nav [data-v="progreso"]').click();
    await dlg.waitFor();
    assert.equal(await page.locator("#gr-titulo").textContent(), "Cómo venís");
    // El botón Atrás del teléfono lo cierra sin salir de la pantalla.
    await page.goBack();
    await dlg.waitFor({ state: "detached" });
    assert.equal(await page.locator("#v-progreso.on").count(), 1);
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  console.log("Guía de inicio de Rafi: flujo nuevo, existente, cambio de teléfono, Mi cuenta, a11y, Atrás, letra grande, fallback y WebGL OK");
} finally {
  await browser.close();
  server.close();
}

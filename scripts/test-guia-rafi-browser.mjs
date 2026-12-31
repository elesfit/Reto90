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
} = {}) {
  const ctx = await browser.newContext({
    viewport,
    reducedMotion: reducedMotion ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  let guideSaves = 0;
  let guideReads = 0;
  page.on("pageerror", (e) => errors.push(e.message));

  await page.addInitScript(({ uid, existingState, disableWebGL }) => {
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
    localStorage.setItem("elesfit-boot-seen", new Date().toISOString().slice(0, 10));
  }, { uid, existingState, disableWebGL });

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
            community: async () => ({ ok: true, profile: null, posts: [], chispas: [], messages: [] }),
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

try {
  // 1) Usuario nuevo: bienvenida (4 pasos) -> #w-go -> guía (6 pasos) -> Ir a Hoy -> Hoy.
  {
    const { ctx, page, errors, stats } = await mountAppPage({ viewport: { width: 390, height: 844 } });
    await page.locator("#welcome.on").waitFor();
    await page.locator("#w-name").fill("Sofi");
    await page.locator("#w-n1").click();
    await page.locator("#w-nc").click();
    await page.locator("#w-n2").click();
    await page.locator("#w-go").click();

    const dlg = page.locator("#guia-rafi");
    await dlg.waitFor();
    assert.equal(await dlg.getAttribute("role"), "dialog");
    assert.equal(await dlg.getAttribute("aria-modal"), "true");
    assert.equal(await dlg.getAttribute("aria-labelledby"), "gr-titulo");
    assert.equal(await page.locator("#gr-titulo").textContent(), "Hola, soy Rafi");
    assert.equal(await page.locator("#guia-rafi .gr-ir").textContent(), "Empezar");
    assert.equal(await page.locator("#guia-rafi .gr-saltar").isVisible(), true);
    assert.equal(await page.locator("#guia-rafi .gr-ayuda").isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "gr-titulo");
    assert.equal(await page.locator("#guia-rafi canvas").getAttribute("aria-hidden"), "true");
    assert.equal(await page.locator("#guia-rafi .gr-fija").getAttribute("aria-hidden"), "true");

    // Trampa de foco: Tab no sale del diálogo.
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.getElementById("guia-rafi").contains(document.activeElement)), true);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.getElementById("guia-rafi").contains(document.activeElement)), true);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.getElementById("guia-rafi").contains(document.activeElement)), true);

    // Esperar a que cargue WebGL (1 solo contexto).
    await page.waitForFunction(() => window.__webglTracker.created - window.__webglTracker.lost === 1 && !document.querySelector("#guia-rafi canvas").hidden);

    // Pantalla 2
    await page.locator("#guia-rafi .gr-ir").click();
    assert.equal(await page.locator("#gr-titulo").textContent(), "Tu racha me enciende");
    assert.equal(await page.locator("#guia-rafi .gr-ir").textContent(), "Siguiente");
    assert.equal(await page.locator("#guia-rafi .gr-antes").isVisible(), true);
    assert.equal(await page.locator("#guia-rafi .gr-ayuda").isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "gr-titulo");

    // Pasos 3 a 6: cada uno marca su pestaña; el último señala también Mi cuenta.
    for (const [titulo, tab] of [["Todo empieza en Hoy", "Hoy"], ["Entrená paso a paso", "Entrenar"], ["Mirá cómo vas", "RetoProgreso"], ["El grupo te acompaña", "Comunidad"]]) {
      await page.locator("#guia-rafi .gr-ir").click();
      assert.equal(await page.locator("#gr-titulo").textContent(), titulo);
      assert.equal((await page.locator("#guia-rafi .gr-barra .gr-tab.on").allTextContents()).join(""), tab);
    }
    assert.equal(await page.locator("#guia-rafi .gr-ir").textContent(), "Ir a Hoy");
    assert.equal(await page.locator("#guia-rafi .gr-saltar").isVisible(), false);
    assert.equal(await page.locator("#guia-rafi .gr-ayuda").isVisible(), true);
    assert.equal(await page.locator("#guia-rafi .gr-barra .gr-tab").count(), 5);
    assert.equal(await page.evaluate(() => window.__webglTracker.created - window.__webglTracker.lost), 1, "un solo contexto WebGL");

    // «Anterior» y el botón Atrás del teléfono vuelven un paso; en el primero no hay «Anterior».
    await page.locator("#guia-rafi .gr-antes").click();
    assert.equal(await page.locator("#gr-titulo").textContent(), "Mirá cómo vas");
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("#gr-titulo")?.textContent === "Entrená paso a paso");
    for (let i = 0; i < 3; i += 1) await page.locator("#guia-rafi .gr-antes").click();
    assert.equal(await page.locator("#gr-titulo").textContent(), "Hola, soy Rafi");
    assert.equal(await page.locator("#guia-rafi .gr-antes").isVisible(), false);
    for (let i = 0; i < 5; i += 1) await page.locator("#guia-rafi .gr-ir").click();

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
    await page.locator("#pf-sec-ayuda").evaluate((d) => { d.open = true; });
    await page.locator("#pf-guia-rafi").click();
    await dlg.waitFor();
    assert.equal(await page.locator("#gr-titulo").textContent(), "Hola, soy Rafi");
    await page.goBack();
    await dlg.waitFor({ state: "detached" });

    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 2) Usuario existente (ya tiene nombre en localStorage): NO le aparece la guía sola.
  {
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
  {
    const { ctx, page, errors } = await mountAppPage({
      viewport: { width: 360, height: 640 },
      existingState: null,
      remoteGuideSeen: true,
    });
    await page.locator("#welcome.on").waitFor();
    await page.locator("#w-name").fill("Mateo");
    await page.locator("#w-n1").click();
    await page.locator("#w-nc").click();
    await page.locator("#w-n2").click();
    await page.locator("#w-go").click();
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#guia-rafi").count(), 0, "no reaparece al cambiar de teléfono");
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 4) Fallback sin WebGL + letra grande a 360x640: textos inmediatos, imagen de fijas/, texto con scroll y botón visible.
  {
    const { ctx, page, errors } = await mountAppPage({
      viewport: { width: 360, height: 640 },
      disableWebGL: true,
      existingState: { v: 1, name: "Luna", lugar: "gym", grupo: "ene27", w: {}, L: {}, shop: {}, bk: 0, guiaRafi: 1 },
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
    await page.addStyleTag({ content: "#guia-rafi .gr-texto h1{font-size:48px!important}#guia-rafi .gr-texto p{font-size:28px!important;line-height:1.5!important}" });
    await page.waitForTimeout(100);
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
  {
    const { ctx, page, errors } = await mountAppPage({
      viewport: { width: 360, height: 640 },
      blockRafiJson: true,
      reducedMotion: true,
      existingState: { v: 1, name: "Nico", lugar: "casa", grupo: "ene27", w: {}, L: {}, shop: {}, bk: 0, guiaRafi: 1 },
    });
    await page.locator("#me-btn").click();
    await page.locator("#pf-sec-ayuda").evaluate((d) => { d.open = true; });
    await page.locator("#pf-guia-rafi").click();
    await page.locator("#guia-rafi").waitFor();
    await page.waitForTimeout(250);
    assert.equal(await page.locator("#gr-titulo").textContent(), "Hola, soy Rafi");
    assert.equal(await page.locator("#guia-rafi .gr-fija").isVisible(), true);
    assert.deepEqual(errors, []);
    await ctx.close();
  }

  console.log("Guía de inicio de Rafi: flujo nuevo, existente, cambio de teléfono, Mi cuenta, a11y, Atrás, letra grande, fallback y WebGL OK");
} finally {
  await browser.close();
  server.close();
}

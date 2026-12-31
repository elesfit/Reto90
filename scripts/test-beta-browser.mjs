// Prueba de navegador de la beta anticipada (Tarea 3):
// bienvenida + casilla opcional, barra fija en Hoy con hora del servidor,
// avisos a 7/3/1 días sin tapar entreno, compartir @elesfit.ar,
// pantalla al terminar (1/2 00:00 AR) y vista en el panel de administración.
// Todo con datos y cuentas ficticias.
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const SHOT_DIR = process.env.SHOT_DIR || "";
if (SHOT_DIR) await mkdir(SHOT_DIR, { recursive: true });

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
const STORE = "elesfit-mapa-v1:elesfit-90-staging:beta-u1:ELESFIT_90";
const SEED = { v: 1, guiaRafi: 2, name: "Sofi Prueba", lugar: "gym", grupo: "ene27", shop: {}, bk: 0, c: {}, L: {}, w: {} };
const BETA_END_ISO = "2027-02-01T03:00:00.000Z";

let serverConsent = { allowed: false, acceptedAt: null };
const consentCalls = [];

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ["--no-sandbox"],
});

async function openContext({ width, height, serverNow, state = "read-write", daysLeft = 15, ended = false, seedExtra = {} }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: SHOT_DIR ? 2 : 1,
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url === origin + "/mapa/firebase-config.js") {
      return route.fulfill({ contentType: "text/javascript", body: "export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';" });
    }
    if (url.startsWith(origin + "/")) return route.continue();
    const cors = { "access-control-allow-origin": origin, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-app.js")) {
      return route.fulfill({ headers: cors, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
    }
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-auth.js")) {
      return route.fulfill({ headers: cors, contentType: "text/javascript", body: "const user={uid:'beta-u1',getIdToken:async()=> 'synthetic-token'};export const getAuth=()=>({currentUser:user});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};" });
    }
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers: cors, status: 204 });
    if (url.endsWith("/v1/platform/access")) {
      return route.fulfill({
        headers: cors,
        json: {
          ok: true,
          serverNow,
          modules: {
            reto90: {
              editionId: "ELESFIT_90",
              state,
              groupId: "ene27",
              startAt: "2027-01-11T03:00:00.000Z",
              endAt: "2027-04-11T03:00:00.000Z",
              beta: { active: !ended, ended, endsAt: BETA_END_ISO, daysLeft },
              betaSocialConsent: serverConsent,
            },
            coaching: { state: "development", allowed: false },
          },
        },
      });
    }
    if (url.endsWith("/v1/reto90/beta/social-consent")) {
      if (route.request().method() === "POST") {
        const body = route.request().postDataJSON();
        consentCalls.push(body);
        serverConsent = body.allow ? { allowed: true, acceptedAt: serverNow } : { allowed: false, acceptedAt: null };
      }
      return route.fulfill({ headers: cors, json: { ok: true, ...serverConsent } });
    }
    if (url.includes("api-staging.elesfit.com.ar")) {
      if (ended) return route.fulfill({ headers: cors, status: 403, json: { ok: false } });
      return route.fulfill({ headers: cors, json: { ok: true, enabled: false } });
    }
    return route.abort();
  });

  await page.addInitScript(([k, seed, extra]) => {
    try {
      localStorage.setItem("elesfit-boot-seen", new Date().toISOString().slice(0, 10));
      localStorage.setItem(k, JSON.stringify(seed));
      for (const [ek, ev] of Object.entries(extra)) localStorage.setItem(ek, ev);
    } catch {}
  }, [STORE, SEED, seedExtra]);
  await page.goto(`${origin}/mapa/index.html`, { waitUntil: "domcontentloaded" });
  return { ctx, page };
}

try {
  // 1) Primer ingreso (390 y 360): bienvenida + casilla desmarcada + barra fija en Hoy + Ajustes + compartir @elesfit.ar
  for (const [w, h] of [[390, 844], [360, 640]]) {
    serverConsent = { allowed: false, acceptedAt: null };
    consentCalls.length = 0;
    const { ctx, page } = await openContext({ width: w, height: h, serverNow: "2027-01-16T15:00:00.000Z", daysLeft: 15 });
    await page.waitForFunction(() => document.body.classList.contains("authorized"));
    await page.locator("#beta-modal").waitFor();
    const modalText = await page.locator("#beta-modal").innerText();
    assert.match(modalText, /Estás probando la app antes que nadie\./);
    assert.match(modalText, /La usás completa y gratis hasta el 31 de enero\./);
    assert.match(modalText, /Permito que ELESFIT comparta en sus redes lo que publique en la comunidad durante esta prueba\. Puedo retirar el permiso cuando quiera\./);
    assert.equal(await page.locator("#beta-welcome-consent").isChecked(), false, "casilla desmarcada por defecto");
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `beta-bienvenida-${w}.png`) });

    await page.locator("#beta-welcome-consent").check();
    await page.locator("#beta-welcome-ok").click();
    await page.locator("#beta-modal").waitFor({ state: "detached" });
    assert.deepEqual(consentCalls, [{ allow: true }]);

    const bar = await page.locator("#beta-bar").innerText();
    assert.equal(bar.trim(), "Prueba gratis · te quedan 15 días");
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `beta-hoy-${w}.png`) });

    // Ajustes en Mi cuenta: aparece marcada y se puede retirar y volver a activar.
    await page.locator("#me-btn").click();
    await page.locator("#v-perfil.on").waitFor();
    await page.locator("#pf-sec-respaldo > summary").click();
    await page.locator("#beta-consent-card").waitFor({ state: "visible" });
    await page.locator("#beta-consent-card").evaluate((el) => el.scrollIntoView({ block: "center" }));
    assert.equal(await page.locator("#beta-consent-chk").isChecked(), true);
    await page.locator("#beta-consent-chk").uncheck();
    await page.waitForFunction(() => document.querySelector("#beta-consent-status")?.textContent?.includes("retirado"));
    assert.equal(serverConsent.allowed, false);
    await page.locator("#beta-consent-chk").check();
    await page.waitForFunction(() => document.querySelector("#beta-consent-status")?.textContent?.includes("guardado"));
    assert.equal(serverConsent.allowed, true);

    // Compartir un logro ofrece copiar @elesfit.ar
    if (w === 390) {
      await page.locator('.nav [data-v="progreso"]').click();
      await page.locator("#v-progreso.on").waitFor();
      await page.getByRole("button", { name: "Compartir mi progreso" }).click();
      await page.locator('.cs [data-cs="copy"]').waitFor();
      assert.match(await page.locator(".cs .cs-tag").innerText(), /@elesfit\.ar/);
    }
    await ctx.close();
  }

  // 2) Recordatorio a 7 días (una sola vez) y a 1 día ("mañana"), más último día en Hoy.
  {
    const prefix = `${STORE}:ene27`;
    const { ctx, page } = await openContext({
      width: 390, height: 844,
      serverNow: "2027-01-24T15:00:00.000Z", daysLeft: 7,
      seedExtra: { [`${prefix}:beta-welcome-seen`]: "1" },
    });
    await page.waitForFunction(() => document.body.classList.contains("authorized"));
    await page.locator("#beta-modal").waitFor();
    const txt = await page.locator("#beta-modal").innerText();
    assert.match(txt, /Tu prueba termina en 7 días\./);
    assert.match(txt, /El 1 de febrero todos arrancan de cero\. Si querés seguir, asegurá tu lugar\./);
    assert.equal(await page.locator("#beta-rem-go").getAttribute("href"), "https://elesfit.com.ar/Reto90/");
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, "beta-aviso-7d-390.png") });
    await page.locator("#beta-rem-later").click();
    await page.locator("#beta-modal").waitFor({ state: "detached" });
    // Al recargar en el mismo día, no se repite.
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.body.classList.contains("authorized"));
    await page.waitForTimeout(700);
    assert.equal(await page.locator("#beta-modal").count(), 0);
    await ctx.close();
  }
  {
    const prefix = `${STORE}:ene27`;
    const { ctx, page } = await openContext({
      width: 390, height: 844,
      serverNow: "2027-01-30T15:00:00.000Z", daysLeft: 1,
      seedExtra: { [`${prefix}:beta-welcome-seen`]: "1" },
    });
    await page.waitForFunction(() => document.body.classList.contains("authorized"));
    await page.locator("#beta-modal").waitFor();
    assert.match(await page.locator("#beta-modal").innerText(), /Tu prueba termina mañana\./);
    await ctx.close();
  }
  {
    const prefix = `${STORE}:ene27`;
    const { ctx, page } = await openContext({
      width: 390, height: 844,
      serverNow: "2027-01-31T22:00:00.000Z", daysLeft: 0,
      seedExtra: { [`${prefix}:beta-welcome-seen`]: "1" },
    });
    await page.waitForFunction(() => document.body.classList.contains("authorized"));
    assert.equal((await page.locator("#beta-bar").innerText()).trim(), "Prueba gratis · hoy es el último día");
    await ctx.close();
  }

  // 3) Pantalla al terminar (1/2 00:00 AR) a 390 y 360
  for (const [w, h] of [[390, 844], [360, 640]]) {
    const { ctx, page } = await openContext({
      width: w, height: h,
      serverNow: "2027-02-01T03:00:00.000Z", state: "beta-ended", daysLeft: 0, ended: true,
    });
    await page.locator("#beta-ended-copy").waitFor();
    assert.equal((await page.locator("#beta-ended-copy").innerText()).trim(), "La prueba terminó. ¡Gracias por ser de los primeros! El reto arranca el 1 de febrero.");
    assert.equal(await page.locator("#beta-continue").getAttribute("href"), "https://elesfit.com.ar/Reto90/");
    assert.match(await page.locator("#beta-whatsapp").getAttribute("href"), /^https:\/\/wa\.me\/5491169128457/);
    assert.equal(await page.evaluate(() => document.body.classList.contains("authorized")), false);
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `beta-fin-${w}.png`) });
    await ctx.close();
  }

  // 4) Panel de administración: muestra quién aceptó y la fecha (listado + ficha)
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT_DIR ? 2 : 1, serviceWorkers: "block" });
    const page = await ctx.newPage();
    page.setDefaultTimeout(7000);
    await page.route("**/*", async (route) => {
      const url = route.request().url();
      if (url === origin + "/mapa/firebase-config.js") {
        return route.fulfill({ contentType: "text/javascript", body: "export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';" });
      }
      if (url.startsWith(origin + "/")) return route.continue();
      const cors = { "access-control-allow-origin": origin, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
      if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-app.js")) return route.fulfill({ headers: cors, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
      if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-auth.js")) {
        return route.fulfill({ headers: cors, contentType: "text/javascript", body: "const user={uid:'admin-1',getIdToken:async()=> 'admin-tok'};export const getAuth=()=>({currentUser:user});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};" });
      }
      if (route.request().method() === "OPTIONS") return route.fulfill({ headers: cors, status: 204 });
      if (url.includes("/admin/beta/social-consents")) {
        return route.fulfill({ headers: cors, json: { ok: true, items: [{ username: "sofi.beta", acceptedAt: "2027-01-16T15:00:00.000Z" }] } });
      }
      if (url.includes("/admin/enrollments/lookup")) {
        return route.fulfill({
          headers: cors,
          json: {
            ok: true, enrollmentId: "ELESFIT_90_beta-u1", username: "sofi.beta",
            status: "approved", accountStatus: "active", groupId: "ene27", capacityTier: "founder",
            reviewedAt: "2027-01-10T18:00:00.000Z", betaSocialConsent: true, betaSocialConsentAt: "2027-01-16T15:00:00.000Z",
          },
        });
      }
      if (url.includes("/admin/capacity")) {
        return route.fulfill({ headers: cors, json: { ok: true, founder: { limit: 20, used: 1, holds: 0, remaining: 19 }, normal: { limit: 80, used: 0, holds: 0, remaining: 80 } } });
      }
      if (url.includes("api-staging.elesfit.com.ar")) return route.fulfill({ headers: cors, json: { ok: true, items: [], entries: [], reports: [], photos: [], messages: [] } });
      return route.abort();
    });
    await page.goto(`${origin}/mapa/admin/index.html`, { waitUntil: "domcontentloaded" });
    await page.locator('#admin-tabs [data-tab="participantes"]').waitFor();
    await page.locator('#admin-tabs [data-tab="participantes"]').click();
    await page.locator("#beta-consents-items .item").waitFor();
    assert.match(await page.locator("#beta-consents-panel").innerText(), /@sofi\.beta/i);
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, "beta-admin-390.png") });
    await page.locator("#withdraw-username").fill("sofi.beta");
    await page.locator("#withdraw-lookup").click();
    await page.locator("#student-data").waitFor({ state: "visible" });
    assert.match(await page.locator("#student-data").innerText(), /Permiso redes \(beta\)[\s\S]*Aceptó/);
    await ctx.close();
  }

  console.log("Beta browser: bienvenida, casilla opcional, barra fija, avisos 7/1 días, @elesfit.ar, pantalla final y panel admin OK");
} finally {
  await browser.close();
  server.close();
}

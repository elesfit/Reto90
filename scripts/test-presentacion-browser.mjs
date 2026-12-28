// Inicio real de mapa/ con sesión ficticia, sin red ni credenciales.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = "https://reto.invalid/mapa/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"],
});
try {
  for (const [width, height] of [[390, 844], [360, 640]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, serviceWorkers: "block" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    let session = "espera", missing = false;
    await page.route("**/*", async route => {
      const url = route.request().url();
      const js = body => route.fulfill({ contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body });
      if (url.endsWith("/firebase-app.js")) return js("export function initializeApp() {}");
      if (url.endsWith("/firebase-auth.js")) return js(`
        export const getAuth=()=>({}), setPersistence=async()=>{}, browserLocalPersistence={},
          signInWithCustomToken=()=>{}, signOut=()=>{};
        export function onIdTokenChanged(auth, signedIn, error) {
          ${session === "error" ? "error()" : session === "rápida" ? "signedIn(null)" : ""}
        }
      `);
      if (url === base + "firebase-config.js") return js('export const firebaseConfig={projectId:"prueba"}, apiBase="https://api-staging.elesfit.com.ar"');
      if (!url.startsWith(base)) return route.abort();
      if (missing && url.endsWith("dia-7.svg")) return route.fulfill({ status: 404 });
      const file = new URL(url).pathname.slice("/mapa/".length) || "index.html";
      return route.fulfill({ path: fileURLToPath(new URL("../mapa/" + file, import.meta.url)) });
    });
    const open = async () => {
      await page.evaluate(() => localStorage.removeItem("elesfit-boot-day"));
      await page.reload({ waitUntil: "domcontentloaded" });
    };
    const boot = page.locator(".ef-boot");
    const ready = page.locator(".ef-boot-ready");
    const fixed = () => boot.evaluate(el => el.getAnimations({ subtree: true }).length === 0 &&
      getComputedStyle(el.querySelector(".ef-boot-logo-wrap")).transform === "none");

    await page.goto(base, { waitUntil: "domcontentloaded" });
    await ready.waitFor();
    const frames = await ready.evaluate(el => {
      const animations = el.getAnimations({ subtree: true });
      const seek = ms => animations.forEach(a => { a.pause(); a.currentTime = ms; });
      const box = q => el.querySelector(q).getBoundingClientRect();
      seek(900);
      const eye = box(".ef-rf-eye-l ellipse:last-child");
      const face = { y: eye.y + eye.height / 2, w: box("[data-pose]>use").width, smile: box(".ef-rf-smile").bottom };
      seek(1200);
      face.wink = box(".ef-rf-wink-r").width;
      seek(2400);
      const logo = box(".ef-boot-logo-wrap").toJSON();
      seek(2800);
      return { face, logo, final: box(".ef-boot-logo-wrap").toJSON() };
    });
    assert.ok(Math.abs(frames.face.w - 1.3 * width) < 1);
    assert.ok(Math.abs(frames.face.y - .68 * height) < 1);
    assert.ok(frames.face.smile > frames.face.y && frames.face.smile < height && frames.face.wink > 0);
    assert.deepEqual(frames.logo, frames.final);
    assert.ok(frames.logo.width > 0 && Math.abs(frames.logo.y + frames.logo.height / 2 - height / 2) < 1);
    await page.touchscreen.tap(100, 120);
    await page.waitForSelector(".ef-boot-skipped");
    assert.ok(await fixed());
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.ok(await fixed(), "segunda apertura del día");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open();
    assert.ok(await fixed(), "movimiento reducido");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    missing = true;
    await open();
    await page.waitForSelector(".ef-boot-skipped");
    assert.ok(await fixed(), "SVG ausente");
    missing = false;
    session = "rápida";
    await open();
    await ready.waitFor();
    await page.touchscreen.tap(100, 120);
    await boot.waitFor({ state: "detached" });
    assert.ok(await page.locator("[data-open-form=login]").isVisible());
    await open();
    await ready.waitFor();
    await boot.waitFor({ state: "detached", timeout: 3200 });
    session = "error";
    await open();
    await page.locator("#auth-retry").waitFor();
    assert.equal(await boot.count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, height, "OK");
  }
} finally {
  await browser.close();
}

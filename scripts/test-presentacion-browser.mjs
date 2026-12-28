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
    // Medir el dibujo en Chromium, incluyendo la subida y el acercamiento.
    // La base de cada SVG está en (260,461) dentro del lienzo original.
    for (const stage of [7, 0, 1, 14, 30, 60, 90]) {
      if (stage !== 7) {
        await page.evaluate(day => localStorage.setItem("elesfit-boot-streak", day), stage);
        await open();
        await ready.waitFor();
      }
      const frames = await ready.evaluate(el => {
        const animations = el.getAnimations({ subtree: true });
        animations.forEach(a => a.pause());
        const duration = animations[0].effect.getTiming().duration;
        const seek = ms => animations.forEach(a => { a.currentTime = ms * duration / 2800; });
        const box = q => el.querySelector(q).getBoundingClientRect();
        const lower = el.querySelector(".ef-boot-lower");
        const upper = el.querySelector(".ef-boot-body");
        const base = new DOMPoint(260, 461);
        let margin = Infinity, previousY = Infinity, ascending = true;
        for (let frame = 0; frame <= 168; frame++) {
          seek(frame * 1000 / 60);
          const edge = lower.getBoundingClientRect().bottom;
          const projected = base.matrixTransform(lower.getScreenCTM()).y;
          margin = Math.min(margin, edge - innerHeight, projected - edge);
          if (frame <= 30) {
            const y = box(".ef-boot-rafaga-mover").top;
            if (y > previousY + .01) ascending = false;
            previousY = y;
          }
        }
        const clipped = [lower, upper].every(svg => {
          const view = svg.viewBox.baseVal;
          return view.y + view.height < base.y && getComputedStyle(svg).overflow === "hidden";
        });
        seek(500);
        const closed = box(".ef-rf-lid-l").height;
        seek(825);
        const blink = box(".ef-rf-eye-l").height;
        seek(1000);
        const eye = box(".ef-rf-eye-l ellipse:last-child");
        seek(1500);
        const wink = box(".ef-rf-wink-r").width;
        seek(1700);
        const smile = box(".ef-rf-smile").bottom;
        seek(2400);
        const logo = box(".ef-boot-logo-wrap").toJSON();
        seek(2800);
        return { stage: Number(el.dataset.rafagaStage), margin, clipped, ascending, closed, blink,
          center: eye.y + eye.height / 2, wink, smile, logo, final: box(".ef-boot-logo-wrap").toJSON() };
      });
      assert.equal(frames.stage, stage);
      assert.ok(frames.clipped && frames.margin > 0, JSON.stringify(frames));
      assert.ok(frames.ascending && frames.closed > 0 && frames.blink < 1);
      assert.ok(Math.abs(frames.center - .57 * height) < 1);
      assert.ok(frames.smile > frames.center && frames.smile < height && frames.wink > 0);
      assert.deepEqual(frames.logo, frames.final);
      assert.ok(frames.logo.width > 0 && Math.abs(frames.logo.y + frames.logo.height / 2 - height / 2) < 1);
    }
    await page.evaluate(() => localStorage.removeItem("elesfit-boot-streak"));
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

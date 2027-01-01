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
    page.setDefaultTimeout(6000);
    let session = "espera", missing = false;
    let desbloquear;
    const firebase = new Promise(resolve => { desbloquear = resolve; });
    const tiras = [];
    await page.addInitScript(() => {
      window.fotogramas = [];
      const contexto = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(tipo, ...args) {
        if (tipo === "webgl" && sessionStorage.getItem("sinGL")) return null;
        const ctx = contexto.call(this, tipo, ...args);
        if (tipo === "webgl" && ctx) {
          window.inicioGL = true;
          this.addEventListener("webglcontextlost", () => { window.liberado = true; });
        }
        return ctx;
      };
      const raf = window.requestAnimationFrame;
      window.requestAnimationFrame = fn => raf.call(window, t => {
        fn(t);
        const el = document.querySelector("#ef-boot-intro canvas");
        if (!el || fn.name !== "cuadro") return;
        const ctx = el.getContext("2d");
        const fila = ctx.getImageData(0, el.height - 1, el.width, 1).data;
        let min = 255;
        for (let i = 3; i < fila.length; i += 4) min = Math.min(min, fila[i]);
        // Antes de mostrar el PNG, los rasgos ya deben formar el EF sobre negro.
        const caja = document.querySelector(".ef-boot-logo-wrap");
        let rojos = 0;
        if (min === 255 && fila[0] === 0 && caja.getBoundingClientRect().width === 0) {
          const pix = ctx.getImageData(el.width/2 - 90, el.height/2 - 50, 180, 100).data;
          for (let i = 0; i < pix.length; i += 4) {
            if (pix[i] > 190 && pix[i+1] < 120 && pix[i+2] < 120) rojos++;
          }
        }
        window.fotogramas.push({ t, min, rojos });
      });
    });
    await page.route("**/*", async route => {
      const url = route.request().url();
      const js = body => route.fulfill({ contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body });
      if (url.endsWith("/firebase-app.js")) await firebase;
      if (url.includes("/tiras/")) tiras.push(url);
      if (url.endsWith("/firebase-app.js")) return js("export function initializeApp() {}");
      if (url.endsWith("/firebase-auth.js")) return js(`
        export const getAuth=()=>({}), setPersistence=async()=>{}, browserLocalPersistence={},
          signInWithCustomToken=()=>{}, signOut=()=>{};
        export function onIdTokenChanged(auth, signedIn, error) {
          ${session === "error" ? "error()" : session === "rápida" ? "signedIn(null)" : ""}
        }
      `);
      if (url === base + "firebase-config.js") return js('export const firebaseConfig={projectId:"prueba"}, apiBase="https://api-staging.elesfit.com.ar"');
      if (url === new URL("../assets/logo-elesfit.png", base).href) {
        return route.fulfill({ path: fileURLToPath(new URL("../assets/logo-elesfit.png", import.meta.url)) });
      }
      if (!url.startsWith(base)) return route.abort();
      if (missing && url.includes("/ui/rafaga/") && !url.endsWith(".js")) return route.fulfill({ status: 404 });
      const file = new URL(url).pathname.slice("/mapa/".length) || "index.html";
      return route.fulfill({ path: fileURLToPath(new URL("../mapa/" + file, import.meta.url)) });
    });
    const open = async () => {
      await page.evaluate(() => localStorage.removeItem("elesfit-boot-day"));
      await page.reload({ waitUntil: "domcontentloaded" });
    };
    const boot = page.locator(".ef-boot");
    const ready = page.locator(".ef-boot-ready");
    const fixed = () => boot.evaluate(el => getComputedStyle(el).backgroundImage === "none" &&
      getComputedStyle(el).backgroundColor === "rgb(0, 0, 0)" &&
      el.getAnimations({ subtree: true }).length === 0 &&
      getComputedStyle(el.querySelector(".ef-boot-logo-wrap")).transform === "none");

    await page.goto(base, { waitUntil: "commit" });
    await ready.waitFor();
    // La animación ya arrancó, aunque Firebase todavía no haya respondido.
    await page.waitForFunction(() => window.fotogramas.length > 2);
    desbloquear();
    const medir = async () => {
      await page.waitForFunction(() => window.fotogramas.length &&
        getComputedStyle(document.querySelector(".ef-boot-logo-wrap")).transform === "none");
      const datos = await ready.evaluate(el => {
        const f = window.fotogramas;
        const estable = f.filter(x => x.t - f[0].t >= 650);
        const logo = el.querySelector(".ef-boot-logo-wrap").getBoundingClientRect();
        return { n: estable.length, trazos: estable.filter(x => x.rojos > 3500).length, borde: Math.min(...estable.map(x => x.min)),
          w: logo.width, cy: logo.y + logo.height/2, motor: !!window.inicioGL };
      });
      assert.ok(datos.n > 8 && datos.borde > 240, JSON.stringify(datos));
      assert.ok(datos.trazos > 0, "falta el EF formado por los trazos de Rafi " + JSON.stringify(datos));
      assert.ok(datos.w > 0 && Math.abs(datos.cy - height/2) < 1);
      const ef = ready.locator(".ef-boot-logo img");
      assert.equal(await ef.count(), 1);
      assert.ok(await ef.evaluate(im => im.naturalWidth === 960 && im.naturalHeight === 468 &&
        getComputedStyle(im).filter === "none" && Math.abs(im.width / im.height - 240/117) < .03));
      await page.waitForTimeout(420);
      assert.ok(await fixed(), "logo en reposo");
      if (datos.motor) await page.waitForFunction(() => window.liberado);
    };
    await medir();
    // Los trazos de Rafi tienen que coincidir con el logo que queda en reposo, píxel a píxel.
    const calce = await page.evaluate(async () => {
      const { seccionesEF } = await import("./boot-intro.js");
      const im = document.querySelector(".ef-boot-logo img"), lienzos = [0, 1].map(() => Object.assign(document.createElement("canvas"), { width: 240, height: 117 }).getContext("2d"));
      lienzos[0].drawImage(im, 0, 0, 240, 117);
      const b = seccionesEF(im), g = lienzos[1];
      b.slice(0, 5).forEach(([p, q]) => { g.beginPath(); g.moveTo(p[0], p[2]); g.lineTo(p[1], p[3] ?? p[2]); g.lineTo(q[1], q[3] ?? q[2]); g.lineTo(q[0], q[2]); g.fill(); });
      const [[c, d, y], [e, f, z]] = b[5]; g.beginPath(); g.moveTo(c, y - 4); g.lineTo(d, y - 4); g.lineTo(f, z + 4); g.lineTo(e, z + 4); g.fill();
      const [uno, dos] = lienzos.map(l => l.getImageData(0, 0, 240, 117).data);
      let total = 0, mal = 0;
      for (let i = 3; i < uno.length; i += 4) { const m = uno[i] > 127, n = dos[i] > 127; total += m; mal += m !== n; }
      return mal / total;
    });
    assert.ok(calce < .04, "el EF de la animación no calza con el logo: " + calce);
    for (const day of [0,1,3,7,14,21,30,60,75,90]) {
      const medidas = await page.evaluate(async d => {
        const { rafagaStageSrc, RAFAGA_BODY_BOUNDS } = await import("./boot-intro.js");
        const im = new Image();
        im.src = rafagaStageSrc(d);
        await im.decode();
        const canvas = document.createElement("canvas");
        canvas.width = im.width; canvas.height = im.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(im,0,0);
        const pix = ctx.getImageData(0,0,480,600).data;
        let top = 600, bottom = 0, left = 480, right = 0;
        for (let i=0; i<480*600; i++) if (pix[4*i+3]>210) {
          const y = Math.floor(i/480);
          top = Math.min(top,y); bottom = Math.max(bottom,y+1);
          left = Math.min(left,i%480); right = Math.max(right,i%480);
        }
        const { eyesCy, ancho, ...cuerpo } = RAFAGA_BODY_BOUNDS[d], esperado = { ...cuerpo, w: ancho ?? cuerpo.w };
        return { esperado, real:{ top, bottom, w:right-left+1 } };
      }, day);
      assert.deepEqual(medidas.real, medidas.esperado);
    }
    await page.evaluate(() => sessionStorage.setItem("sinGL", "1"));
    await open();
    await medir();
    assert.ok(tiras.length && tiras.every(src => src.endsWith("/tiras/vivo.webp")));
    await page.evaluate(() => sessionStorage.removeItem("sinGL"));
    await open();
    await ready.waitFor();
    await page.touchscreen.tap(100, 120);
    await page.waitForSelector(".ef-boot-skipped");
    assert.ok(await fixed());
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.ok(await fixed(), "segunda apertura del día");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open();
    assert.ok(await fixed(), "movimiento reducido");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    session = "rápida";
    missing = true;
    await open();
    await boot.waitFor({ state:"detached", timeout: 1800 });
    assert.ok(await page.locator("[data-open-form=login]").isVisible(), "sin dibujos tampoco se bloquea el acceso");
    missing = false;
    await open();
    await ready.waitFor();
    await page.touchscreen.tap(100, 120);
    await boot.waitFor({ state: "detached" });
    assert.ok(await page.locator("[data-open-form=login]").isVisible());
    await open();
    await ready.waitFor();
    await boot.waitFor({ state: "detached", timeout: 4000 }); // 2,8 s de presentación más la carga del acceso
    assert.equal(await page.locator("img.auth-hero-logo[src$='logo-elesfit.png']").count(), 1);
    assert.equal(await page.locator(".auth-hero-tag").textContent(), "ELESFIT");
    assert.equal(await page.locator(".ef-boot").count(), 0);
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

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../ui/premium.css", import.meta.url), "utf8");

test("premium.css se carga al final, después de diseno-v2", () => {
  const a = html.indexOf('href="ui/diseno-v2.css"'), b = html.indexOf('href="ui/premium.css"');
  assert.ok(a > 0 && b > a);
});

test("carga inicial: negro, logo 90+EF con trazo SVG, dibujos de camino, sin video ni porcentajes", () => {
  const bootCss = readFileSync(new URL("../ui/boot-intro.css", import.meta.url), "utf8");
  assert.match(html, /<div class="auth-status ef-boot" role="status" aria-busy="true">/);
  assert.match(html, /href="ui\/boot-intro\.css"/);
  assert.match(css, /#access-root:has\(\.ef-boot\)[^{]*\{background:#000!important/);
  assert.match(html, /href="#m90"/);
  assert.match(html, /assets\/camino\/plataforma-jefe\.webp/);
  assert.match(css, /--pm-red:#E6454D/);
  assert.doesNotMatch(html.slice(html.indexOf('id="access-root"'), html.indexOf('<div class="orb a"')), /<video|%/);
  assert.doesNotMatch(bootCss, /\binfinite\b/);
});

test("carga: respeta prefers-reduced-motion", () => {
  const bootCss = readFileSync(new URL("../ui/boot-intro.css", import.meta.url), "utf8");
  assert.match(bootCss, /@media \(prefers-reduced-motion: reduce\)\{?[\s\S]*\.ef-boot-path[\s\S]*display:\s*none/);
});

test("calendario: lo completado no usa rojo y tiene leyenda con texto", () => {
  assert.match(css, /\.ev-dots i\.ok\{background:var\(--pm-done\)\}/);
  assert.match(css, /\.v2-day\.ok i\{background:var\(--pm-done\)\}/);
  const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
  assert.match(app, /class="ev-key"[^`]*Completo[^`]*Parcial[^`]*Sin registro[^`]*Hoy/);
});

test("sin verde en el sistema premium", () => {
  assert.doesNotMatch(css, /#5BC98A|green|#0f0|#00ff/i);
});

test("detalles de referencia: anillo, series kg × reps, miniaturas y descanso", () => {
  const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
  const rest = readFileSync(new URL("../ui/descanso.js", import.meta.url), "utf8");
  assert.match(css, /\.sheet \.hd \.tk::before\{[^}]*conic-gradient\(var\(--pm-red\) calc\(var\(--p\)/);
  assert.match(app, /e\.style\.setProperty\("--p", v\)/);
  assert.match(app, /<i class="set-x" aria-hidden="true">×<\/i>/);
  assert.match(app, /function markCurSet\(f\)/);
  assert.match(app, /async function paintThumbs\(root\)/);
  assert.match(app, /if\(z\.done&&!allDone\)window\.ElesfitRest\.start\(\)/);
  assert.ok(html.indexOf('src="ui/descanso.js"') > 0, "descanso.js cargado");
  // El descanso no toca el estado del reto: solo guarda su duración en este dispositivo.
  assert.doesNotMatch(rest, /elesfit-reto|S\.w|S\.sets|save\(/);
  assert.match(rest, /navigator\.vibrate/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.rest-bar>i/);
  // «.rest» es el día de descanso del calendario de racha: el temporizador usa su propia clase.
  assert.match(rest, /el\.className = "rest-timer"/);
  assert.doesNotMatch(css, /(^|[}\s,])\.rest[{\[,:\s]/m);
});

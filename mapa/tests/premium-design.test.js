import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../ui/premium.css", import.meta.url), "utf8");

test("premium.css se carga al final, después de diseno-v2", () => {
  const a = html.indexOf('href="ui/diseno-v2.css"'), b = html.indexOf('href="ui/premium.css"');
  assert.ok(a > 0 && b > a);
});

test("carga inicial: negro, isotipo EF original en blanco, indicador rojo, sin video ni porcentajes", () => {
  assert.match(html, /<div class="auth-status ef-boot" role="status" aria-busy="true">/);
  assert.match(css, /#access-root:has\(\.ef-boot\)[^{]*\{background:#000!important/);
  assert.match(css, /url\("\.\.\/\.\.\/assets\/logo-elesfit\.png"\)[^}]*filter:brightness\(0\) invert\(1\)/);
  assert.match(css, /aspect-ratio:240\/117/);
  assert.match(css, /--pm-red:#E6454D/);
  assert.doesNotMatch(html.slice(html.indexOf('id="access-root"'), html.indexOf('id="access-root"') + 400), /<video|%/);
});

test("carga: respeta prefers-reduced-motion", () => {
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\s*#access-root \.auth-status::after\{animation:none/);
});

test("calendario: lo completado no usa rojo y tiene leyenda con texto", () => {
  assert.match(css, /\.ev-dots i\.ok\{background:var\(--pm-done\)\}/);
  assert.match(css, /\.v2-day\.ok i\{background:var\(--pm-done\)\}/);
  assert.match(css, /html \.cal-day\.complete[^{]*\{[^}]*border-color:var\(--pm-done\)/);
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
  assert.match(app, /if\(z\.done&&window\.ElesfitRest\)window\.ElesfitRest\.start\(\)/);
  assert.ok(html.indexOf('src="ui/descanso.js"') > 0, "descanso.js cargado");
  // El descanso no toca el estado del reto: solo guarda su duración en este dispositivo.
  assert.doesNotMatch(rest, /elesfit-reto|S\.w|S\.sets|save\(/);
  assert.match(rest, /navigator\.vibrate/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.rest-bar>i/);
  // «.rest» es el día de descanso del calendario de racha: el temporizador usa su propia clase.
  assert.match(rest, /el\.className = "rest-timer"/);
  assert.doesNotMatch(css, /(^|[}\s,])\.rest[{\[,:\s]/m);
});

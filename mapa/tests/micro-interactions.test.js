import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
const rest = readFileSync(new URL("../ui/descanso.js", import.meta.url), "utf8");
const navJs = readFileSync(new URL("../ui/diseno-v2.js", import.meta.url), "utf8");
const auth = readFileSync(new URL("../auth-entry.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../ui/premium.css", import.meta.url), "utf8");
const accessCss = readFileSync(new URL("../ui/access.css", import.meta.url), "utf8");

test("cabecera sin signos '?': ícono de ayuda SVG y perfil con inicial o silueta", () => {
  assert.doesNotMatch(html, /id="top-help"[^>]*>\?</);
  assert.doesNotMatch(html, /id="me-ini">\?</);
  assert.doesNotMatch(html, /id="me-big-ini">\?</);
  assert.match(html, /id="top-help"[^>]*><svg /);
  assert.match(html, /id="me-ini"><svg class="me-ico"/);
  assert.match(html, /id="me-big-ini"><svg class="me-ico"/);
  assert.match(app, /const PERSON_ICO = '<svg class="me-ico"/);
  assert.doesNotMatch(app, /\(S\.name \|\| "\?"\)/);
});

test("1. temporizador de descanso: anillo rojo 90s, Pausa, +15 s, Saltar, vibración y cierre automático sin guardar datos", () => {
  assert.match(rest, /var DEF = 90/);
  assert.match(rest, /class="rest-arc"/);
  assert.match(rest, /data-act="pause"[^>]*>Pausa</);
  assert.match(rest, /data-act="add"[^>]*>\+15 s</);
  assert.match(rest, /data-act="skip"[^>]*>Saltar</);
  assert.match(rest, /navigator\.vibrate/);
  assert.doesNotMatch(rest, /localStorage|elesfit-reto|S\.w|S\.sets|save\(/);
  // Cada serie hecha reinicia el descanso; se apaga al desmarcar o al terminar la sesión.
  assert.match(app, /if\(z\.done&&!allDone\)window\.ElesfitRest\.start\(\);else window\.ElesfitRest\.stop\(\)/);
  assert.match(css, /\.rest-arc\{[^}]*stroke:#E6454D/);
});

test("2. tick con rebote: resorte en palomita, vibración de 10 ms y contador animado", () => {
  assert.match(app, /b\.classList\.add\("pop"\)/);
  assert.match(app, /navigator\.vibrate\(10\)/);
  assert.match(app, /ck\.classList\.add\("bump"\)/);
  assert.match(css, /\.set-done\.pop\{animation:ef-tick-btn/);
  assert.match(css, /\.set-done\.pop svg\{animation:ef-tick-svg/);
  assert.match(css, /\.exf-ck\.bump em,\.exf-ck\.bump svg\{[^}]*animation:ef-count-up/);
});

test("3. festejo de racha: llama crece, número cambia, 7 días con tilde, botón Seguir y una vez por día", () => {
  assert.match(app, /function isTodayComplete\(\)/);
  assert.match(app, /function maybeCelebrateStreak\(/);
  assert.match(app, /elesfit-streak-cel:/);
  assert.match(app, /class="sc-flame" aria-hidden="true">\$\{rafagaImg\(st, false\)\}/);
  assert.match(app, /class="sc-prev"/);
  assert.match(app, /class="sc-cur"/);
  assert.match(app, /id="sc-continue">Seguir</);
  assert.match(css, /\.sc-flame\{[^}]*animation:ef-flame-grow/);
  assert.match(css, /\.sc-week\{[^}]*grid-template-columns:repeat\(7,1fr\)/);
});

test("4. barra de abajo: cinco pestañas con ícono y nombre siempre a la vista, y píldora blanca en la activa", () => {
  assert.match(html, /<button data-v="inicio" class="on" aria-label="Hoy"><svg[\s\S]*?<span class="nav-lb">Hoy<\/span>/);
  assert.match(html, /<span class="nav-lb">Entrenar<\/span>/);
  assert.match(html, /<span class="nav-lb">Progreso<\/span>/);
  assert.deepEqual([...html.match(/<nav class="nav"[\s\S]*?<\/nav>/)[0].matchAll(/data-v="(\w+)"/g)].map((m) => m[1]), ["inicio", "semana", "reto", "comunidad", "progreso"]);
  const social = readFileSync(new URL("../ui/social.css", import.meta.url), "utf8");
  assert.doesNotMatch(social, /\.nav-lb\{[^}]*(max-width:0|opacity:0)/);
  assert.match(social, /\.nav \.nav-pill[^{]*\{[^}]*background:#fff/);
  assert.match(navJs, /ResizeObserver/);
  assert.match(navJs, /prefers-reduced-motion: reduce/);
});

test("5. pantalla de acceso a pantalla completa: gear.webp, logo arriba y píldoras Ingresar (rojo) y Crear cuenta (gris)", () => {
  assert.match(auth, /function renderWelcomeAccess\(\)/);
  assert.match(auth, /class="auth-pill auth-pill-primary" data-open-form="login">Ingresar</);
  assert.match(auth, /class="auth-pill auth-pill-secondary" data-open-form="register">Crear cuenta</);
  assert.match(auth, /renderForm\(button\.dataset\.openForm\)/);
  assert.match(accessCss, /url\("\.\.\/\.\.\/assets\/v\/app\/gear\.webp"\)/);
  assert.match(accessCss, /\.auth-pill-primary\{background:#E6454D/);
  assert.match(accessCss, /\.auth-pill-secondary\{background:rgba\(140,140,140/);
  assert.match(accessCss, /border-radius:999px/);
});

test("reglas de estilo: sin verde ni amarillo y respeto total a prefers-reduced-motion", () => {
  assert.doesNotMatch(css, /#5BC98A|green|yellow|#ff0|#ffff00|#0f0|#00ff/i);
  assert.doesNotMatch(accessCss, /#5BC98A|green|yellow|#ff0|#ffff00|#0f0|#00ff/i);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\s*\.rest-timer,\.set-done\.pop/);
  assert.match(accessCss, /@media \(prefers-reduced-motion:reduce\)\{\.auth-hero-bottom\{animation:none\}/);
});

test("racha: entreno los días de entreno, pasos los de descanso; la comida no cuenta", () => {
  const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
  assert.match(app, /const dayHit = j => planDay\(j\) \? dayTrained\(j\) : \(dayTrained\(j\) \|\| dayStepsOk\(j\)\);/);
  // El festejo usa la misma regla que la racha.
  assert.match(app, /function isTodayComplete\(\)\{[\s\S]{0,200}return dayHit\(\(t\.n - 1\) \* 7 \+ t\.i\);/);
});

test("cada pestaña conserva los dos SVG de assets/nav con su geometría, color heredado y nombre accesible", () => {
  const bar = html.match(/<nav class="nav"[\s\S]*?<\/nav>/)[0];
  const tabs = [...bar.matchAll(/<button data-v="(\w+)"[^>]*aria-label="([^"]+)">([\s\S]*?)<\/button>/g)];
  assert.deepEqual(tabs.map(m => m[2]), ["Hoy", "Entrenar", "Reto", "Comunidad", "Progreso"]);
  for (const [, , label, body] of tabs) {
    const svgs = body.match(/<svg [\s\S]*?<\/svg>/g);
    assert.equal(svgs.length, 2);
    for (const [i, state] of ["inactivo", "activo"].entries()) {
      const url = new URL("../../assets/nav/nav-" + label.toLowerCase() + "-" + state + ".svg", import.meta.url);
      const source = readFileSync(url, "utf8").trim();
      const attrs = 'class="nav-' + state + '" aria-hidden="true" focusable="false" ';
      assert.ok(svgs[i].includes(attrs));
      assert.equal(svgs[i].replace(attrs, ""), source);
      if (state === "activo") {
        assert.match(source, /<circle [^>]*fill="#E6454D"/);
        assert.match(source, /<path [^>]*fill="currentColor"/);
        assert.doesNotMatch(source, /stroke-width=/);
      }
    }
  }
});

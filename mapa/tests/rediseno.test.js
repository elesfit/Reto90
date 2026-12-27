import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const html = read("../index.html"), app = read("../legacy-app.js"), css = read("../ui/rediseno.css");
const home = html.slice(html.indexOf('id="v-inicio"'), html.indexOf('id="v-progreso"'));

test("el rediseño se carga después de premium.css", () => {
  assert.ok(html.indexOf('href="ui/rediseno.css"') > html.indexOf('href="ui/premium.css"'));
  assert.match(html, /<script src="ui\/rediseno.js" defer><\/script>/);
});

test("Hoy conserva entreno, pasos, comida, control y semana", () => {
  for (const id of ["go-week", "h-week-ring", "h-steps", "h-min", "h-food-btn", "ctl-card", "v2-home", "bk-alert"]) {
    assert.equal(home.split(`id="${id}"`).length, 2, id);
  }
  assert.match(home, /data-go="nutricion"/);
});

test("la llama de arriba usa la misma racha y abre Mi racha", () => {
  assert.match(html, /id="top-racha" data-go="racha"/);
  assert.match(app, /function paintTopStreak\(\)\{[\s\S]*?streakDays\(currentWeek\(\)\)/);
});

test("la paleta es la de ELESFIT y se respeta la reducción de movimiento", () => {
  assert.doesNotMatch(css, /gold|yellow|green|#D4AF37/i);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

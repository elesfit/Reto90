import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const html = read("index.html");
const app = read("legacy-app.js");

test("90-day calendar: Completado is green #5BC98A with a drawn check, not brand red", () => {
  assert.match(html, /\.cal-day\.complete,\.cal-legend i\.complete\{background:rgba\(91,201,138,\.16\);border-color:#5BC98A\}/);
  assert.match(html, /\.cal-day\.complete::after,\.cal-legend i\.complete::after\{[^}]*border:solid #5BC98A/);
  assert.doesNotMatch(html, /\.cal-(day|legend i)\.complete\{[^}]*(var\(--r\)|230,69,77)/, "no brand red on Completado");
  assert.match(html, /\.cal-day\.partial,\.cal-legend i\.partial\{[^}]*rgba\(212,175,55/, "Parcial stays amber");
  assert.match(html, /--r:#E6454D/i, "brand red unchanged");
});

test("legend uses the same marks as the cells; days and sessions are labelled separately", () => {
  assert.match(app, /<b>Días · pasos y alimentación<\/b><span><i class="complete" aria-hidden="true"><\/i>Completado<\/span><span><i class="partial" aria-hidden="true"><\/i>Parcial<\/span><span><i class="pending" aria-hidden="true"><\/i>Pendiente/);
  assert.match(app, /<i class="cal-slot done" aria-hidden="true"><\/i>Completada<\/span><span><i class="cal-slot partial" aria-hidden="true"><\/i>Parcial<\/span><span><i class="cal-slot todo" aria-hidden="true"><\/i>Falta<\/span><span><i class="cal-slot missed" aria-hidden="true"><\/i>No hecha \(semana cerrada\)<\/span><span><i class="cal-slot extra" aria-hidden="true"><\/i>Extra/);
  for (const sel of [".cal-slot.done::after", ".cal-slot.partial::after", ".cal-slot.missed::before", ".cal-slot.extra{border-style:dashed"]) assert.ok(html.includes(sel), sel);
  assert.match(app, /<p class="cal-note" role="status"/, "the note sits below the grid, not over the numbers");
});

test("empty past days are never red; only missing mandatory sessions of a closed week are", () => {
  assert.doesNotMatch(app, /missed:"No completado/);
  assert.doesNotMatch(html, /\.cal-day\.missed/);
  assert.match(app, /st==="past"\?"past":"empty"/);
  assert.ok(app.includes('past:"Sin registro · día cerrado"'));
  // Sesiones: completada, parcial (cargas de esa sesión exacta, no cuenta), extra nunca en rojo, rojo solo con semana cerrada.
  assert.match(app, /cls=ok\?"done":started\?"partial":s\.opt\?"extra":st==="closed"\?"missed":"todo";if\(ok&&!s\.opt\)done\+\+;/);
  assert.match(app, /return k\.length===4&&\+k\[2\]===n&&\+k\[3\]===i/, "legacy keys without a session number are not attributed");
});

test("calendar states only read existing records and deadlines", () => {
  assert.match(app, /const dayState = \(n,i\) => \{ const t = today\(\), a = dayAbs\(n,i\); return a >= 90 \|\| a > t \? "fut" : t - a > 1 \? "past" : "open"; \};/);
  assert.match(app, /const weekState = n => \{ const t = today\(\), a = dayAbs\(n,0\); return t < a \? "fut" : t > a \+ 8 \? "closed" : "open"; \};/);
  assert.match(app, /const dayOk = \(w,i,n\) => \(w\.p && w\.p\[i\] >= PASOS\[phaseOf\(n\)-1\]\) && !!w\.h\[i\];/);
  assert.match(app, /if \(p === 3\) out\.push\(\{d:"Sábado · opcional", t:"Día C · 30 minutos", r:"fc", opt:1\}\);/);
});

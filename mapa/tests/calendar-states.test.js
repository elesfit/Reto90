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

test("legend uses the same marks as the cells and every day names its state on tap", () => {
  assert.match(app, /<i class="complete" aria-hidden="true"><\/i>Completado<\/span><span><i class="partial" aria-hidden="true"><\/i>Parcial<\/span><span><i class="pending" aria-hidden="true"><\/i>Pendiente<\/span><span><i class="missed" aria-hidden="true"><\/i>No completado/);
  for (const sel of [".cal-legend i.pending::after", ".cal-legend i.missed::before", ".cal-day.missed::before"]) assert.ok(html.includes(sel), sel);
  assert.match(app, /aria-label="'\+when\+': '\+note\+'" data-cal-note="'\+when\+' · '\+note\+'"/);
  for (const text of ['"partial closed":"Parcial · día cerrado"', 'future:"Próximo"', 'missed:"No completado · día cerrado"']) assert.ok(app.includes(text), text);
  assert.match(app, /<p class="cal-note" role="status"/, "note sits below the grid, not over the numbers");
});

test("calendar states only read existing records and deadlines", () => {
  // Cumplimiento y plazo sin cambios.
  assert.match(app, /const dayState = \(n,i\) => \{ const t = today\(\), a = dayAbs\(n,i\); return a >= 90 \|\| a > t \? "fut" : t - a > 1 \? "past" : "open"; \};/);
  assert.match(app, /const dayOk = \(w,i,n\) => \(w\.p && w\.p\[i\] >= PASOS\[phaseOf\(n\)-1\]\) && !!w\.h\[i\];/);
  assert.match(app, /ok=dayOk\(w,i,n\),partial=!!\(\(w\.p\|\|\[\]\)\[i\]\|\|\(\(w\.h\|\|\[\]\)\[i\]\)\),st=dayState\(n,i\)/);
  assert.match(app, /cls=ok\?"complete":partial\?\(st==="past"\?"partial closed":"partial"\):future\?"future":st==="past"\?"missed":"empty"/);
});

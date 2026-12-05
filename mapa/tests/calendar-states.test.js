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

test("legend uses the same marks as the cells and every cell names its state", () => {
  assert.match(app, /<i class="complete" aria-hidden="true"><\/i>Completado<\/span><span><i class="partial" aria-hidden="true"><\/i>Parcial<\/span><span><i class="pending" aria-hidden="true"><\/i>Pendiente/);
  assert.match(html, /\.cal-legend i\.pending::after/);
  assert.match(app, /role="img" aria-label="'\+d\.getDate\(\)\+': '\+CAL_STATE\[cls\]\+'"/);
  // La lógica de cumplimiento no cambia.
  assert.match(app, /ok=dayOk\(w,i,n\),partial=!!\(\(w\.p\|\|\[\]\)\[i\]\|\|\(\(w\.h\|\|\[\]\)\[i\]\)\),future=dayState\(n,i\)==="fut"/);
  assert.match(app, /cls=ok\?"complete":partial\?"partial":future\?"future":"empty"/);
});

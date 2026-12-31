import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const html = read("index.html");
const app = read("legacy-app.js");

test("Progreso tiene un solo calendario: la grilla de los 90 días", () => {
  for (const x of ["activityCalendar", "calendar-card", "Ver calendario y sesiones"]) assert.ok(!app.includes(x), x);
  assert.equal(app.split("Tus 90 días</h2>").length, 2);
  assert.match(html, /--r:#E6454D/i, "brand red unchanged");
});

test("calendar states only read existing records and deadlines", () => {
  assert.match(app, /const dayState = \(n,i\) => \{ const t = today\(\), a = dayAbs\(n,i\); return a >= 90 \|\| a > t \? "fut" : t - a > 1 \? "past" : "open"; \};/);
  assert.match(app, /const weekState = n => \{ const t = today\(\), a = dayAbs\(n,0\); return t < a \? "fut" : t > a \+ 8 \? "closed" : "open"; \};/);
  assert.match(app, /const dayOk = \(w,i,n\) => \(w\.p && w\.p\[i\] >= PASOS\[phaseOf\(n\)-1\]\) && !!w\.h\[i\];/);
  assert.match(app, /if \(p === 3\) out\.push\(\{d:plan\.includes\(5\) \? "Extra · opcional" : "Sábado · opcional", t:"Día C · 30 minutos", r:"fc", opt:1\}\);/);
});

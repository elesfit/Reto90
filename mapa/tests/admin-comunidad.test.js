import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("el panel tiene la sección de reportes de la comunidad, oculta por defecto", () => {
  const html = read("admin/index.html");
  assert.match(html, /<section id="community-reports" class="panel" hidden>/);
  assert.match(html, /id="cm-reports-items"/);
  assert.match(html, /id="cm-reports-refresh"/);
});

test("la revisión de reportes no usa innerHTML y pide motivo", () => {
  const js = read("admin/admin.js");
  const start = js.indexOf("function renderCommunityReport");
  const end = js.indexOf("async function loadCommunityReports");
  assert.ok(start > 0 && end > start);
  const block = js.slice(start, end);
  assert.doesNotMatch(block, /innerHTML/);
  assert.match(block, /textContent/);
  assert.match(block, /restaurar/);
  assert.match(block, /ocultar/);
  assert.match(block, /borrar/);
  assert.match(js, /api-staging/);
});

test("admin-client expone las dos llamadas de moderación", () => {
  const client = read("admin-client.js");
  assert.match(client, /listCommunityReports/);
  assert.match(client, /resolveCommunityReport/);
  assert.match(client, /\/admin\/community\/reports/);
  assert.match(client, /\/admin\/community\/resolve/);
});

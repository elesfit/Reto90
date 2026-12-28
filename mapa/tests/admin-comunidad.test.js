import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("el panel tiene la sección de reportes de la comunidad, oculta por defecto", () => {
  const html = read("admin/index.html");
  assert.match(html, /<section id="community-reports" class="panel" data-sec="comunidad" hidden>/);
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

test("el panel solo exige motivo al rechazar fotos y evita innerHTML", () => {
  const html = read("admin/index.html"), js = read("admin/admin.js"), client = read("admin-client.js");
  assert.match(html, /<section id="community-photos" class="panel" data-sec="comunidad" hidden>/);
  const block = js.slice(js.indexOf("function renderCommunityPhoto"), js.indexOf("async function loadCommunityPhotos"));
  assert.ok(block.length > 100);
  assert.doesNotMatch(block, /innerHTML/);
  assert.match(block, /aprobar/); assert.match(block, /rechazar/); assert.match(block, /decision === "rechazar" && text\.length < 3/);
  for (const path of ["/admin/community/photos", "/admin/community/photo?", "/admin/community/photo-decision"]) assert.ok(client.includes(path), path);
});

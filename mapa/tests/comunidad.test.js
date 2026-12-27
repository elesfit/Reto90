import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kindLine, ago, editionLabel, badgeSrc, badgeWins } from "../ui/comunidad.js";

test("comunidad: textos de lo compartido", () => {
  assert.equal(kindLine("entreno", "S3-E2"), "Completó el entreno 2 de la semana 3");
  assert.equal(kindLine("semana", "S5"), "Cerró la semana 5 completa");
  assert.equal(kindLine("racha", "R1"), "Lleva 1 día de racha");
  assert.equal(kindLine("racha", "R12"), "Lleva 12 días de racha");
  assert.equal(kindLine("mensaje", ""), "");
  const now = Date.parse("2027-02-10T12:00:00Z");
  assert.equal(ago("2027-02-10T11:59:30Z", now), "recién");
  assert.equal(ago("2027-02-10T11:15:00Z", now), "hace 45 min");
  assert.equal(ago("2027-02-09T11:00:00Z", now), "ayer");
});

test("comunidad: conectada en la app, escapa todo y no guarda nada local", () => {
  const ui = readFileSync(new URL("../ui/comunidad.js", import.meta.url), "utf8");
  const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(app, /import \{ mountCommunity \} from "\.\/ui\/comunidad\.js"/);
  assert.match(app, /if\(v==="comunidad"\)community\.refresh\(\)/);
  assert.match(html, /<section class="view" id="v-comunidad">[\s\S]*?<div id="cm-box"><\/div><\/section>/);
  // Todo lo que viene de otras personas pasa por esc(); sin localStorage ni innerHTML con datos crudos.
  assert.doesNotMatch(ui, /localStorage|sessionStorage/);
  assert.doesNotMatch(ui, /\$\{(?:p|k|x)\.(?:name|text|who|id)\}/);
  // El ejemplo está marcado y no se envía.
  assert.match(ui, /EJEMPLO · Así se va a ver/);
  assert.match(ui, /if \(st\.example\) \{ toast\("Es un ejemplo/);
});

test("comunidad v2: toda la comunidad, fotos privadas, destacados, edición e insignias", () => {
  const ui = readFileSync(new URL("../ui/comunidad.js", import.meta.url), "utf8");
  assert.equal(editionLabel("ene27"), "Edición febrero 2027");
  assert.equal(editionLabel("otra"), "");
  // La audiencia ya no es «Mi edición»: lo publicado lo ven también las ediciones siguientes.
  assert.doesNotMatch(ui, /data-aud="edicion"|Mi edición/);
  assert.match(ui, /también quienes se sumen en próximas ediciones/);
  // Las fotos se piden con la sesión y se muestran como blob local: nunca una URL pública.
  assert.match(ui, /api\("photo", \{ query: \{ post: id \} \}\)/);
  assert.match(ui, /URL\.createObjectURL\(new Blob/);
  assert.match(ui, /se ven recién cuando ELESFIT las aprueba/);
  // Se achica y se vuelve a codificar en el teléfono (sin datos de ubicación).
  assert.match(ui, /canvas\.toBlob\(r, "image\/jpeg"/);
  // Comentarios: editar, fuerza, destacado; insignias sin puntos.
  assert.match(ui, /api\("comments\/edit"/);
  assert.match(ui, /comment: k\.id/);
  assert.match(ui, /Comentario destacado/);
  assert.match(ui, /Destacada de la semana/);
  assert.match(ui, /no suman puntos al ranking/);
});

test("comunidad: cada acción que usa la pantalla está habilitada en el cliente y en el servidor", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  const used = new Set([...read("../ui/comunidad.js").matchAll(/\bapi\("([a-z/]+)"/g)].map((m) => m[1]));
  const allowed = read("../auth-client.js").match(/const routes = \{([^}]*profile: 1[^}]*)\}/)[1], server = read("../../backend/routes.js");
  assert.ok(used.has("photo") && used.has("comments/edit"));
  for (const a of used) { assert.match(allowed, new RegExp(`(?:^|[ "])${a}"?: 1`), `cliente: ${a}`); assert.match(server, new RegExp(`"${a}:(?:GET|POST)"`), `servidor: ${a}`); }
});

test("comunidad: insignias con dibujo y un aviso por nivel, con el servidor anterior y el nuevo", () => {
  const old = { id: "primera", name: "Primer paso", detail: "Tu primera publicación", goal: 1, progress: 1, earned: true };
  assert.equal(badgeSrc(old), "../assets/v/insignias/comunidad/insignia-publicar-1.webp");
  assert.deepEqual(badgeWins([old, { ...old, id: "voz", earned: false }]).map((x) => [x.key, x.how]), [["com-primera-0", "Bronce · Tu primera publicación"]]);
  const wins = badgeWins([{ id: "voz", art: "voz", name: "Voz del grupo", detail: "Comentarios", level: 2, tiers: [3, 10, 25, 50], earned: true }]);
  assert.deepEqual(wins.map((x) => [x.key, x.how]), [["com-voz-0", "Bronce · Comentarios: 3"], ["com-voz-1", "Plata · Comentarios: 10"]]);
  assert.deepEqual(badgeWins([{ id: "x", art: "../otro", name: "?", level: 9 }]), []);
  assert.deepEqual(badgeWins(undefined), []);
  for (const id of ["primera", "voz", "alentador", "comentario", "semana", "conexion", "foto"]) for (let n = 1; n <= 4; n++) readFileSync(new URL(badgeSrc({ id }, n), new URL("../", import.meta.url)));
});

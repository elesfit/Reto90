import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kindLine, ago, editionLabel } from "../ui/comunidad.js";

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

test("reacciones: los datos viejos sin tipo se ven como Fuerza y lo propio no se puede tocar", async () => {
  const { reactionBar } = await import("../ui/comunidad.js");
  const old = reactionBar({ fuerza: 3, myFuerza: true });
  assert.match(old, /aria-pressed="true"/); assert.match(old, /<span>Fuerza<\/span><b>3<\/b>/); assert.doesNotMatch(old, /cm-mix/);
  assert.match(reactionBar({ fuerza: 3, reactions: { fuerza: 1, fuego: 2 }, myReaction: "fuego" }), /aria-label="Fuerza: 1, Fuego: 2"/);
  const own = reactionBar({ fuerza: 1, reactions: { crack: 1 } }, { disabled: true });
  assert.match(own, / disabled/); assert.doesNotMatch(own, /data-act="pick"/);
  assert.doesNotMatch(reactionBar({ fuerza: '<img src=x>', myReaction: '"><script>' }), /<img|<script/);
});

test("canal: el texto se escapa y solo los enlaces https se pueden tocar", async () => {
  const { linkify } = await import("../ui/comunidad.js");
  assert.equal(linkify("Vivo: https://a.com/x?y=1&z=2."), 'Vivo: <a href="https://a.com/x?y=1&amp;z=2" target="_blank" rel="noopener noreferrer">https://a.com/x?y=1&amp;z=2</a>.');
  assert.equal(linkify("<b>javascript:alert(1)</b> http://a.com"), "&lt;b&gt;javascript:alert(1)&lt;/b&gt; http://a.com");
  assert.doesNotMatch(linkify('https://a.com/"onmouseover="alert(1)'), /"onmouseover="/);
});

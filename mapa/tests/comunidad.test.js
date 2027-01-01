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
  assert.match(app, /if\(v==="comunidad"\)community\.entrar\(\)/);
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
  assert.match(ui, /control automático revisa cada foto/);
  // Se achica y se vuelve a codificar en el teléfono (sin datos de ubicación).
  assert.match(readFileSync(new URL("../ui/encuadre.js", import.meta.url), "utf8"), /toBlob\(ok, "image\/jpeg", q\)/);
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
  assert.match(old, /aria-pressed="true"/); assert.match(old, /aria-label="Fuerza\. 3 reacciones"[\s\S]*<b>3<\/b>/); assert.doesNotMatch(old, /cm-mix/);
  assert.match(reactionBar({ fuerza: 3, reactions: { fuerza: 1, fuego: 2 }, myReaction: "fuego" }), /Fuerza: 1, Cometa: 2"/);
  const own = reactionBar({ fuerza: 1, reactions: { crack: 1 } }, { disabled: true });
  assert.doesNotMatch(own, /<button/); assert.doesNotMatch(own, /data-act="pick"/);
  assert.doesNotMatch(reactionBar({ fuerza: '<img src=x>', myReaction: '"><script>' }), /<img|<script/);
});

test("canal: el texto se escapa y solo los enlaces https se pueden tocar", async () => {
  const { linkify } = await import("../ui/comunidad.js");
  assert.equal(linkify("Vivo: https://a.com/x?y=1&z=2."), 'Vivo: <a href="https://a.com/x?y=1&amp;z=2" target="_blank" rel="noopener noreferrer">https://a.com/x?y=1&amp;z=2</a>.');
  assert.equal(linkify("<b>javascript:alert(1)</b> http://a.com"), "&lt;b&gt;javascript:alert(1)&lt;/b&gt; http://a.com");
  assert.doesNotMatch(linkify('https://a.com/"onmouseover="alert(1)'), /"onmouseover="/);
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

test("reacciones: las seis tienen dibujo propio y dos copias no comparten identificadores", async () => {
  const { reactionBar, REACCIONES } = await import("../ui/comunidad.js"), { REACCIONES_CHICAS } = await import("../ui/reacciones.js"), { REACTIONS } = await import("../../backend/lib/community-policy.js");
  assert.deepEqual(REACCIONES.map(([id]) => id), Object.keys(REACCIONES_CHICAS));
  assert.deepEqual(REACCIONES.map(([id]) => id), [...REACTIONS]);
  assert.equal(Object.fromEntries(REACCIONES).fuego, "Cometa");
  const rxSource = readFileSync(new URL("../ui/reacciones.js", import.meta.url), "utf8");
  assert.doesNotMatch(rxSource, /filter|blur|drop-shadow/i);
  const html = REACCIONES.map(([id]) => reactionBar({ fuerza: 2, myReaction: id, reactions: { [id]: 1, fuerza: 1 } })).join("");
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]); assert.ok(ids.length > 6); assert.equal(new Set(ids).size, ids.length);
  for (const [, ref] of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref), ref);
});

test("comentarios: las respuestas van bajo su comentario, en un solo nivel y en orden", async () => {
  const { hilos } = await import("../ui/comunidad.js"), c = (id, m, reply) => ({ id, createdAt: `2027-02-01T10:0${m}:00Z`, reply: reply ? { id: reply, name: "x" } : null });
  const out = hilos([c("a", 1), c("d", 4, "b"), c("b", 2, "a"), c("e", 5)]).map(([k, h]) => [k.id, h.map((x) => x.id)]);
  assert.deepEqual(out, [["a", ["b", "d"]], ["e", []]]);
  assert.deepEqual(hilos([{ ...c("z", 1), reply: { gone: true } }]).map(([k]) => k.id), ["z"]);
  assert.equal(hilos([c("p", 1, "q"), c("q", 2, "p")]).flatMap(([k, h]) => [k, ...h]).length, 2, "un ciclo no cuelga ni pierde comentarios");
});
test("personajes y colores son los mismos que acepta el servidor, y quien no eligió siempre ve el mismo", async () => {
  const m = await import("../ui/personajes.js"), p = await import("../../backend/lib/community-policy.js");
  assert.deepEqual(m.PERSONAJES.map(([k]) => k), [...p.COMMUNITY_AVATARS]); assert.deepEqual(m.COLORES.map(([k]) => k), [...p.COMMUNITY_COLORS]);
  assert.equal(Object.fromEntries(m.PERSONAJES).rafaga, "Rafi");
  assert.equal(Object.fromEntries(m.PERSONAJES).fuego, "Cometa");
  assert.match(m.avatar({ avatar: "rafaga", color: "hueso" }), /ui\/rafaga\/fijas\/dia-14\.webp/);
  assert.match(m.avatar({ avatar: "rafaga", color: "hueso" }, "", "sm"), /ui\/rafi\/fijas\/chico-calma\.webp/);
  assert.deepEqual(Object.keys(m.INSIGNIA_COM), p.COMMUNITY_BADGES.map((b) => b.id)); for (const b of p.COMMUNITY_BADGES) assert.deepEqual(m.INSIGNIA_COM[b.id], [b.art, b.name]);
  assert.deepEqual(m.aspecto(null, "abc"), m.aspecto(null, "abc")); assert.deepEqual(m.aspecto({ avatar: "<x>", color: "rosa" }, "abc"), m.aspecto(null, "abc"));
  assert.doesNotMatch(m.tarjetita({ kind: "mensaje", text: "<img onerror=1>" }).html, /<img/);
});

test("perfil: Instagram solo como usuario y marcas solo de entrenos con los pesos a la vista", async () => {
  const { usuarioDeInstagram, marcasDe } = await import("../ui/comunidad.js");
  for (const v of ["@Caro.Entrena", "https://www.instagram.com/caro.entrena/?hl=es", "instagram.com/caro.entrena", " caro.entrena "]) assert.equal(usuarioDeInstagram(v), "caro.entrena");
  assert.equal(usuarioDeInstagram("https://estafa.com/x"), "https:"); // no pasa la validación del usuario
  const m = marcasDe([{ kind: "entreno", detail: "f2a.gym.0x3@40,1x3" }, { kind: "entreno", detail: "f2a.gym.0x3@42.5!,1x3" }, { kind: "racha", detail: "f2a.gym.0x3@90" }]);
  assert.equal(m.length, 1); assert.equal(m[0][1], 42.5);
});

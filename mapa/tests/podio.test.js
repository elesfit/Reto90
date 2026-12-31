import test from "node:test";
import assert from "node:assert/strict";
import { podioDe, proximoPuesto, tabla } from "../ui/podio.js";
const f = (rank, total, extra = {}) => ({ name: `P${rank}-${total}`, me: false, rank, total, ...extra });

test("podio: tres lugares; con un empate que no entra no se elige a nadie por orden de lista", () => {
  assert.equal(podioDe([f(1, 900), f(2, 800), f(3, 700), f(4, 600)]).length, 3);
  assert.equal(podioDe([f(1, 900), f(1, 900), f(3, 700)]).length, 3);
  assert.equal(podioDe([f(1, 900), f(2, 800), f(3, 700), f(3, 700)]).length, 0);
  assert.equal(podioDe([f(1, 146), f(1, 146), f(1, 146), f(1, 146)]).length, 0);
  assert.equal(podioDe([{ name: "A", rank: null, total: null }]).length, 0);
  assert.equal(podioDe([f(1, 20000)]).length, 0, "un puntaje imposible no entra");
});
test("cuánto falta: contra el puesto de arriba más cercano", () => {
  assert.deepEqual(proximoPuesto([f(1, 900), f(2, 800), f(3, 700, { me: true })]), { puesto: 2, faltan: 100 });
  assert.equal(proximoPuesto([f(1, 900, { me: true }), f(2, 800)]), null);
  assert.equal(proximoPuesto([f(1, 900), { name: "Yo", me: true, rank: null, total: null }]), null);
  assert.match(tabla([f(1, 701), f(2, 700, { me: true })]), /Te falta <b>1 punto<\/b> para alcanzar el puesto 1/);
});
test("sin los dos permisos va la inicial y no se puede tocar; sin comunidad no hay filtro", () => {
  const a = tabla([f(1, 900, { name: "<b>Eva" }), f(2, 800), f(3, 700), f(4, 600)]);
  assert.doesNotMatch(a, /<button|data-persona|data-rk|<b>Eva/); assert.match(a, /&#60;b&#62;Eva/);
  assert.deepEqual(a.match(/marco-\d/g), ["marco-1", "marco-2", "marco-3"], "un marco por puesto"); assert.deepEqual(a.match(/podio-\d/g), ["podio-1", "podio-2", "podio-3"]);
  assert.match(tabla([f(1, 900), f(2, 800), f(3, 700), f(4, 600, { me: true })]), /class="propio"[\s\S]*marco-0/, "la fila propia lleva el marco de grafito");
  assert.match(tabla([f(1, 900, { me: true })], {}, "Ana", { cara: () => "<i>mi foto</i>" }), /mi foto/, "mi foto se ve aunque el servidor no mande perfil");
  assert.doesNotMatch(a, /racha|▲|▼|↑|↓/);
  const b = tabla([f(1, 900, { who: "aaaaaaaaaaaa", look: null, relation: "enviada" }), f(2, 800)]);
  assert.equal((b.match(/data-persona/g) || []).length, 1); assert.match(b, /data-rk="siguiendo"/);
});
test("«Siguiendo» deja mi fila y a quienes sigo, con su puesto real; el podio no cambia", () => {
  const rows = [f(1, 900, { who: "a".repeat(12), relation: "recibida" }), f(2, 800, { who: "b".repeat(12), relation: "amigo" }), f(3, 700), f(4, 600, { me: true, who: "c".repeat(12), relation: null })];
  const h = tabla(rows, { filtro: "siguiendo" }, "Ana");
  const lista = h.slice(h.indexOf("<tbody")); assert.match(h, /rk-pod/); assert.doesNotMatch(lista, /P1-900|P3-700/); assert.match(lista, /2º/); assert.match(h, /4º/); assert.match(h, /Ana · vos/);
  assert.match(tabla([rows[0], rows[3]], { filtro: "siguiendo" }), /Nadie de los que seguís/);
});
test("con mucha gente se ven los primeros y mi fila; el resto se pide", () => {
  const rows = Array.from({ length: 60 }, (_, i) => f(i + 1, 9000 - i * 10, { me: i === 50 }));
  const h = tabla(rows); assert.equal((h.match(/<tr/g) || []).length, 1 + 10 + 1); assert.match(h, /51º/); assert.match(h, /Ver a los 60/);
  assert.equal((tabla(rows, { todo: true }).match(/<tr/g) || []).length, 1 + 57);
});

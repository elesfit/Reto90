import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { numeros, silueta, recordDe, queda, escena } from "../ui/chispas.js";
import { cleanPost } from "../../backend/lib/community-policy.js";

const p = { kind: "entreno", ref: "S7-E2", detail: "f2a.gym.0x3@42.5!,1x3@30", minutes: 52, volume: 4380 };
test("silueta: tres números, sin inventar los que faltan", () => {
  assert.deepEqual(numeros(p), [["52", "minutos"], ["6", "series"], ["4.380", "kg movidos"]]);
  assert.deepEqual(numeros({ ...p, volume: 0 }), [["52", "minutos"], ["2", "ejercicios"], ["6", "series"]]);
  assert.deepEqual(numeros({ detail: "f2a.gym.0x1" }), [["1", "ejercicio"], ["1", "serie"]]);
  assert.match(silueta(p), /Entreno 2<small>Semana 7 de 13/); assert.match(silueta(p), /data-g="glutes" class="a"/);
  for (const x of [{ ...p, detail: "" }, { ...p, detail: "f2a.gym.<b>" }, { ...p, kind: "racha", ref: "R3" }, { kind: "mensaje", ref: "" }]) assert.equal(silueta(x), "", "sin ejercicios no hay silueta");
});
test("chispas: récord de un solo ejercicio, texto escapado y cuenta regresiva", () => {
  assert.equal(recordDe({ ...p, chispa: true }), null); assert.equal(recordDe({ ...p, chispa: true, detail: "f2a.gym.0x3@42.5!" }).kg, 42.5); assert.equal(recordDe({ ...p, detail: "f2a.gym.0x3@42.5!" }), null, "en el muro es un entreno");
  assert.match(escena({ kind: "mensaje", photo: true, text: "<img src=x>" }, "FOTO"), /FOTO[\s\S]*&#60;img/); assert.match(escena({ kind: "racha", ref: "R12" }, ""), /sin-foto f-hueso/);
  const t = Date.parse("2027-02-10T12:00:00Z"); assert.equal(queda("2027-02-11T11:00:00Z", t), "Se apaga en 23 h"); assert.equal(queda("2027-02-10T12:09:30Z", t), "Se apaga en 10 min"); assert.equal(queda("2027-02-10T11:00:00Z", t), "Ya venció");
  assert.equal(cleanPost({ kind: "entreno", week: 7, session: 2, detail: p.detail, minutes: 52, volume: 4380, chispa: true }).chispa, true);
});
test("chispas: lo que vence y lo que se guarda está dicho en los textos", () => {
  const legal = readFileSync(new URL("../legal.html", import.meta.url), "utf8");
  assert.match(legal, /<strong>Chispas:<\/strong>[^<]*<strong>se ven durante 24 horas<\/strong>/); assert.match(legal, /Las Chispas dejan de verse a las 24 horas y después se borran/);
});

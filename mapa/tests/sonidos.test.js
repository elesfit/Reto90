import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const store = new Map(), sonaron = [], pedidos = [];
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
globalThis.fetch = async (u) => { pedidos.push(String(u)); return { ok: !globalThis.sinRed, arrayBuffer: async () => String(u) }; };
class Ctx { state = "suspended"; destination = {}; async resume() { this.state = "running"; } async decodeAudioData(b) { return b; }
  createGain() { return { gain: {}, connect: () => {} }; } createBufferSource() { const s = { connect: (g) => g, start: () => sonaron.push(s.buffer) }; return s; } }
const { sonar, ponerSonidos, sonidosActivos, NOMBRES } = await import("../ui/sonidos.js");

test("sin soporte de audio no rompe nada", async () => { assert.equal(await sonar("descanso"), false); });
test("suena su archivo, y apagado no suena ni al volver a abrir", async () => {
  globalThis.AudioContext = Ctx; assert.equal(sonidosActivos(), true, "viene prendido");
  assert.equal(await sonar("serie"), true); assert.match(sonaron.at(-1), /mapa\/sonidos\/serie\.mp3$/);
  ponerSonidos(false); assert.equal(await sonar("serie"), false); assert.equal(sonaron.length, 1); assert.equal(store.get("elesfit-sonidos"), "no");
  ponerSonidos(true); assert.equal(await sonar("like"), true); assert.equal(await sonar("nada"), false);
  assert.equal(pedidos.length, NOMBRES.length, "cada archivo se baja una sola vez");
});
test("si un toque dispara varios, suena solo el más importante", async () => {
  const antes = sonaron.length; const r = await Promise.all([sonar("serie"), sonar("record"), sonar("entreno")]);
  assert.deepEqual(r, [false, false, true]); assert.equal(sonaron.length, antes + 1); assert.match(sonaron.at(-1), /record\.mp3$/);
  assert.equal(await sonar("serie"), true, "el siguiente toque suena normal");
});
test("cada sonido existe y tiene su crédito", () => {
  const c = readFileSync(new URL("../sonidos/CREDITS.md", import.meta.url), "utf8");
  assert.equal(NOMBRES.length, 10); for (const n of NOMBRES) { assert.ok(readFileSync(new URL(`../sonidos/${n}.mp3`, import.meta.url)).length > 1000); assert.ok(c.includes(`${n}.mp3`)); }
});

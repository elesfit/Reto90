import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const store = new Map(), sonaron = [], pedidos = [];
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
globalThis.fetch = async (u) => { pedidos.push(String(u)); return { ok: !globalThis.sinRed, arrayBuffer: async () => String(u) }; };
class Ctx { state = "suspended"; destination = {}; async resume() { this.state = "running"; } async decodeAudioData(b) { return b; }
  createGain() { return { gain: {}, connect: () => {} }; } createBufferSource() { const s = { connect: (g) => g, start: () => sonaron.push(s.buffer) }; return s; } }
const { sonar, ponerSonidos, sonidosActivos } = await import("../ui/sonidos.js");

test("sin soporte de audio no rompe nada", async () => { assert.equal(await sonar("aviso"), false); });
test("suena su archivo, y apagado no suena ni al volver a abrir", async () => {
  globalThis.AudioContext = Ctx; assert.equal(sonidosActivos(), true, "viene prendido");
  assert.equal(await sonar("confirmar"), true); assert.match(sonaron.at(-1), /mapa\/sonidos\/confirmar\.mp3$/);
  ponerSonidos(false); assert.equal(await sonar("confirmar"), false); assert.equal(sonaron.length, 1); assert.equal(store.get("elesfit-sonidos"), "no");
  ponerSonidos(true); assert.equal(await sonar("cambio"), true); assert.equal(await sonar("nada"), false);
  assert.equal(pedidos.length, 3, "cada archivo se baja una sola vez");
});
test("cada sonido existe y tiene su crédito", () => {
  const c = readFileSync(new URL("../sonidos/CREDITS.md", import.meta.url), "utf8");
  for (const n of ["confirmar", "cambio", "aviso"]) { assert.ok(readFileSync(new URL(`../sonidos/${n}.mp3`, import.meta.url)).length > 2000); assert.ok(c.includes(`${n}.mp3`)); }
});

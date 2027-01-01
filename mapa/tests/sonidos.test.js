import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const store = new Map(), sonaron = [], pedidos = [];
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
globalThis.fetch = async (u) => { pedidos.push(String(u)); return { ok: !globalThis.sinRed, arrayBuffer: async () => String(u) }; };
class Ctx { state = "suspended"; destination = {}; async resume() { this.state = "running"; } async decodeAudioData(b) { return b; }
  createGain() { return { gain: {}, connect: () => {} }; } createBufferSource() { const s = { connect: (g) => g, start: () => sonaron.push(s.buffer) }; return s; } }
const { sonar, sonarInicio, sonarToque, ponerSonidos, sonidosActivos, NOMBRES } = await import("../ui/sonidos.js");

test("sin soporte de audio no rompe nada", async () => { assert.equal(await sonar("descanso"), false); });
test("suena su archivo, y apagado no suena ni al volver a abrir", async () => {
  globalThis.AudioContext = Ctx; assert.equal(sonidosActivos(), true, "viene prendido");
  assert.equal(await sonar("serie"), true); assert.match(sonaron.at(-1), /mapa\/sonidos\/serie\.mp3$/);
  ponerSonidos(false); assert.equal(await sonar("serie"), false); assert.equal(sonaron.length, 1); assert.equal(store.get("elesfit-sonidos"), "no");
  ponerSonidos(true); assert.equal(await sonar("like"), true); assert.equal(await sonar("nada"), false);
  assert.equal(pedidos.length, new Set(NOMBRES).size, "cada archivo se baja una sola vez");
});
test("si un toque dispara varios, suena solo el más importante", async () => {
  const antes = sonaron.length; const r = await Promise.all([sonar("serie"), sonar("record"), sonar("entreno")]);
  assert.deepEqual(r, [false, false, true]); assert.equal(sonaron.length, antes + 1); assert.match(sonaron.at(-1), /record\.mp3$/);
  assert.equal(await sonar("serie"), true, "el siguiente toque suena normal");
});
test("cada sonido existe y tiene su crédito", () => {
  const c = readFileSync(new URL("../sonidos/CREDITS.md", import.meta.url), "utf8");
  assert.equal(NOMBRES.length, 24); for (const n of NOMBRES) { assert.ok(readFileSync(new URL(`../sonidos/${n}.mp3`, import.meta.url)).length > 1000); assert.ok(c.includes(`${n}.mp3`)); }
});

test("la racha tiene su archivo, se baja una vez y respeta el silencio", async () => {
  assert.equal(await sonar("racha"), true);
  assert.match(sonaron.at(-1), /racha\.mp3$/);
  assert.equal(pedidos.filter(url => url.endsWith("/racha.mp3")).length, 1);
  ponerSonidos(false);
  for (const nombre of ["entreno","racha","insignia"]) assert.equal(await sonar(nombre), false);
  ponerSonidos(true);
});

test("aunque tarde en cargar la racha, la insignia empieza cuando termina el audio", async () => {
  const agenda = [];
  let resolver;
  const demora = new Promise(resolve => { resolver = resolve; });
  class Lento extends Ctx {
    currentTime = 3;
    async decodeAudioData(url) {
      if (url.endsWith("/racha.mp3")) await demora;
      return { url, duration: .5 };
    }
    createBufferSource() {
      const s = { connect: g => g, start: t => agenda.push([s.buffer.url.split("/").pop(), t]) };
      return s;
    }
  }
  globalThis.AudioContext = Lento;
  try {
    const audio = await import("../ui/sonidos.js?orden");
    const racha = audio.sonar("racha");
    await new Promise(resolve => setImmediate(resolve));
    const insignia = audio.sonar("insignia");
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(agenda, []);
    resolver();
    await Promise.all([racha, insignia]);
    assert.deepEqual(agenda, [["racha.mp3", 3], ["insignia.mp3", 3.5]]);
  } finally { resolver(); globalThis.AudioContext = Ctx; }
});

test("los efectos del mapa se generan sin archivos y respetan el silencio", async () => {
  const notas = [];
  class Osc extends Ctx { createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    createOscillator() { return { frequency: { setValueAtTime: (f) => notas.push(f), exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } }
  globalThis.AudioContext = Osc; const audio = await import("../ui/sonidos.js?efectos"), bajados = pedidos.length;
  assert.equal(await audio.sonarEfecto("sillon"), true); assert.deepEqual(notas, [190, 120]);
  assert.equal(await audio.sonarEfecto("nada"), false);
  audio.ponerTipo("toques", false); assert.equal(await audio.sonarEfecto("sillon"), false); assert.equal(await audio.probarTipo("toques"), true, "Probar suena igual"); audio.ponerTipo("toques", true);
  audio.ponerSonidos(false); assert.equal(await audio.sonarEfecto("toque"), false); audio.ponerSonidos(true);
  assert.ok(!pedidos.slice(bajados).some((u) => /sillon|estancado/.test(u))); globalThis.AudioContext = Ctx;
});

test("los botones no frenan a los festejos y el inicio suena solo en la app instalada", async () => {
  const antes = sonaron.length, r = await Promise.all([sonarToque(), sonar("racha")]);
  assert.deepEqual(r, [true, true]); assert.equal(sonaron.length, antes + 2);
  assert.equal(await sonarInicio(), false); globalThis.Capacitor = { isNativePlatform: () => true };
  assert.equal(await sonarInicio(), true); assert.match(sonaron.at(-1), /inicio\.mp3$/); delete globalThis.Capacitor;
});

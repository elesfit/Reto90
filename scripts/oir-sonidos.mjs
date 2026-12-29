// Anota en window.oidos el nombre de cada sonido que sale de verdad por Web Audio.
export const oirSonidos = () => {
  window.oidos = []; window.audioAgenda = []; const bytes = new WeakMap(), pistas = new WeakMap(), pedir = window.fetch;
  window.fetch = async (...a) => {
    const r = await pedir.apply(window, a), n = /\/sonidos\/(\w+)\.mp3/.exec(String(a[0]?.url || a[0]))?.[1];
    if (n) { const leer = r.arrayBuffer.bind(r); r.arrayBuffer = async () => { const b = await leer(); bytes.set(b, n); return b; }; }
    return r;
  };
  const abrir = BaseAudioContext.prototype.decodeAudioData, tocar = AudioBufferSourceNode.prototype.start;
  BaseAudioContext.prototype.decodeAudioData = async function (b, ...r) { const n = bytes.get(b), p = await abrir.call(this, b, ...r); if (n) pistas.set(p, n); return p; };
  AudioBufferSourceNode.prototype.start = function (...a) { const n = pistas.get(this.buffer); if (n && this.context.state === "running") {
      window.oidos.push(n);
      const inicio = Math.max(this.context.currentTime, a[0] || 0);
      window.audioAgenda.push({ n, inicio, fin: inicio + this.buffer.duration });
    } return tocar.apply(this, a); };
};
/** Espera a que suenen esos, en ese orden, desde la última vez que se preguntó. */
export async function oyo(page, esperados, assert) {
  await page.waitForFunction((n) => window.oidos.length >= n, esperados.length, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(120);
  assert.deepEqual(await page.evaluate(() => window.oidos.splice(0)), esperados);
}

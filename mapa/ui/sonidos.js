/* Sonidos cortos de la app. Van por Web Audio y no por <audio>: así suenan al instante, no cortan la
   música que la persona está escuchando y en iPhone respetan el modo silencio. Si algo falla, no pasa nada. */
const NOMBRES = ["confirmar", "cambio", "aviso"], CLAVE = "elesfit-sonidos", VOLUMEN = .8;
let ctx = null, listos = new Map();
const guardado = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };

export const sonidosActivos = () => guardado() !== "no";
export function ponerSonidos(si) { try { localStorage.setItem(CLAVE, si ? "si" : "no"); } catch { /* sin almacenamiento */ } }

/** Se llama en el primer toque: los navegadores no dejan sonar antes. */
export function prepararSonidos() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (ctx || !AC || !sonidosActivos()) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = "ambient";
    ctx = new AC();
    for (const n of NOMBRES) listos.set(n, fetch(new URL(`../sonidos/${n}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw Error("sin sonido"); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch(() => null));
  } catch { ctx = null; }
}
/** Devuelve si llegó a sonar. */
export async function sonar(nombre) {
  if (!NOMBRES.includes(nombre) || !sonidosActivos()) return false;
  prepararSonidos(); if (!ctx) return false;
  try {
    if (ctx.state !== "running") await ctx.resume();
    const audio = await listos.get(nombre); if (!audio) return false;
    const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = VOLUMEN; s.buffer = audio; s.connect(g).connect(ctx.destination); s.start(); return true;
  } catch { return false; }
}

/* Sonidos cortos de la app. Van por Web Audio y no por <audio>: así suenan al instante, no cortan la
   música que la persona está escuchando y en iPhone respetan el modo silencio. Si algo falla, no pasa nada. */
// De menor a mayor: si un mismo toque dispara varios (por ejemplo, una serie que es récord), suena solo el último.
export const NOMBRES = ["boton", "campana", "puntos", "like", "rafi-contento", "rafi-triste", "rafi-animo", "cuenta", "serie", "chispa", "error", "bien", "meta", "descanso", "entreno", "record", "racha-perdida", "racha", "nivel", "podio", "insignia", "regalo", "cofre", "inicio"];
/** Los tipos que se apagan por separado. `error` acompaña a todos. */
export const TIPOS = [
  ["entreno", "Entreno", "Series y récords", ["serie", "entreno", "record"]],
  ["descanso", "Descanso", "Cuenta y final", ["cuenta", "descanso"]],
  ["logros", "Logros", "Racha, regalos, cofres y metas", ["puntos", "bien", "meta", "racha-perdida", "racha", "nivel", "podio", "regalo", "cofre", "insignia"]],
  ["comunidad", "Comunidad", "Reacciones, chispas y avisos", ["like", "campana", "chispa"]],
  ["toques", "Rafi, mapa y botones", "Rafi, personajes, botones e inicio", ["boton", "inicio", "rafi-contento", "rafi-triste", "rafi-animo", "sinTiempo", "estancado", "versionAnterior", "sillon", "personaje"]],
];
/** Efectos generados por código, sin archivos: [onda, Hz inicial, Hz final, comienzo, duración, volumen]. */
export const EFECTOS = {
  personaje: [["sawtooth", 220, 580, 0, .14, .1], ["triangle", 440, 880, .1, .16, .1]],
  sillon: [["sine", 190, 75, 0, .25, .3], ["sine", 120, 62, .16, .26, .2]],
  sinTiempo: [["square", 950, 950, 0, .04, .07], ["square", 760, 760, .09, .04, .07], ["square", 950, 950, .24, .04, .07], ["square", 760, 760, .33, .04, .07]],
  estancado: [["sawtooth", 110, 42, 0, .24, .24], ["square", 1870, 1500, .02, .07, .035], ["square", 2430, 1900, .09, .06, .03], ["square", 1640, 1300, .16, .08, .03]],
  versionAnterior: [["sawtooth", 140, 320, 0, .22, .15], ["sawtooth", 143, 327, 0, .3, .1]],
};
const CLAVE = "elesfit-sonidos", CLAVE_NO = "elesfit-sonidos-apagados", VOLUMEN = .8;
const listos = new Map(), fuentes = new Set();
let ctx = null, pedido = null, fin = 0, rachaPendiente;
const guardado = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };

const apagados = () => { try { const l = JSON.parse(localStorage.getItem(CLAVE_NO) || "[]"); return Array.isArray(l) ? l : []; } catch { return []; } };
export const tipoActivo = (id) => !apagados().includes(id);
export function ponerTipo(id, si) { const l = apagados().filter((x) => x !== id); try { localStorage.setItem(CLAVE_NO, JSON.stringify(si ? l : [...l, id])); } catch { /* sin almacenamiento */ } }
const permitido = (nombre) => { const t = TIPOS.find((x) => x[3].includes(nombre)); return !t || tipoActivo(t[0]); };
/** Para «Probar»: suena aunque ese tipo esté apagado. */
export const probarTipo = (id) => { const n = TIPOS.find((x) => x[0] === id)[3].at(-1); return EFECTOS[n] ? generar(n) : reproducir(n); };
export const sonidosActivos = () => guardado() !== "no";
export function ponerSonidos(si) {
  try { localStorage.setItem(CLAVE, si ? "si" : "no"); } catch { /* sin almacenamiento */ }
  if (!si) {
    for (const fuente of fuentes) fuente.stop?.();
    fuentes.clear();
    fin = 0;
  }
}

/** Se llama en el primer toque: los navegadores no dejan sonar antes. */
export function prepararSonidos() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (ctx || !AC || !sonidosActivos()) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = "ambient";
    ctx = new AC();
    for (const n of new Set(NOMBRES)) listos.set(n, fetch(new URL(`../sonidos/${n}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw Error("sin sonido"); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch(() => null));
  } catch { ctx = null; }
}
/** Devuelve si llegó a sonar. */
export async function sonar(nombre) {
  // Sin un toque previo el navegador lo guardaría y sonaría más tarde, fuera de lugar.
  if (!NOMBRES.includes(nombre) || !sonidosActivos() || !permitido(nombre) || globalThis.navigator?.userActivation?.hasBeenActive === false) return false;
  // Un toque rápido en Seguir puede llegar antes de decodificar racha.mp3.
  // Esperamos la programación, sin demorar la apertura de ninguna pantalla.
  if (nombre === "racha") {
    rachaPendiente = reproducir(nombre);
    return rachaPendiente;
  }
  if (nombre === "insignia") await rachaPendiente;
  const mio = pedido = { n: Math.max(NOMBRES.indexOf(nombre), pedido?.n ?? -1) };
  await null; if (pedido !== mio) return false;
  pedido = null;
  return reproducir(NOMBRES[mio.n]);
}

/** Botones y Rafi: no compite con los demás ni les corre el turno. */
export async function sonarToque(nombre = "boton") {
  if (!NOMBRES.includes(nombre) || !sonidosActivos() || !permitido(nombre) || globalThis.navigator?.userActivation?.hasBeenActive === false) return false;
  return reproducir(nombre, false);
}
/** La presentación, solo en la app instalada: en la web el navegador no deja sonar antes del primer toque. */
export async function sonarInicio() {
  if (!globalThis.Capacitor?.isNativePlatform?.() || !sonidosActivos() || !permitido("inicio")) return false;
  return reproducir("inicio", false);
}
/** Toque corto en el mapa o en la barra. No pisa a los sonidos importantes: van por su cuenta y duran menos de medio segundo. */
export async function sonarEfecto(nombre) {
  if (!Object.hasOwn(EFECTOS, nombre) || !sonidosActivos() || !permitido(nombre) || globalThis.navigator?.userActivation?.hasBeenActive === false) return false;
  return generar(nombre);
}
async function generar(nombre) {
  prepararSonidos(); if (!ctx) return false;
  try {
    if (ctx.state !== "running") await ctx.resume();
    if (!sonidosActivos()) return false;
    const ya = ctx.currentTime || 0;
    for (const [onda, de, a, desde, dura, vol] of EFECTOS[nombre]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ya + desde;
      o.type = onda; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(a, t + dura);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dura);
      o.connect(g); g.connect(ctx.destination);
      fuentes.add(o); o.onended = () => fuentes.delete(o); o.start(t); o.stop(t + dura);
    }
    return true;
  } catch { return false; }
}

async function reproducir(nombre, turno = true) {
  prepararSonidos(); if (!ctx) return false;
  try {
    if (ctx.state !== "running") await ctx.resume();
    const audio = await listos.get(nombre); if (!audio || !sonidosActivos()) return false;
    const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = VOLUMEN; s.buffer = audio; s.connect(g).connect(ctx.destination);
    // La insignia aparece sola después de otro festejo: espera a que termine.
    const ya = ctx.currentTime || 0, cuando = nombre === "insignia" ? Math.max(ya, fin) : ya;
    s.onended = () => fuentes.delete(s);
    s.start(cuando);
    fuentes.add(s);
    if (turno) fin = Math.max(fin, cuando + (audio.duration || 0));
    return true;
  } catch { return false; }
}

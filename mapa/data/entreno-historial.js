// Qué hizo la persona antes en cada ejercicio, para mostrar la última vez y avisar un récord.
// Solo lectura y sin DOM: el formato guardado (S.sets → {kg, reps, done}) no cambia.
import { RUTINA_MUSCULOS } from "./rutina-musculos.js";

export const kilos = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return n > 0 ? n : 0; };
const hechas = (l) => (Array.isArray(l) ? l : []).map((z) => (z && z.done ? { kg: String(z.kg ?? ""), reps: String(z.reps ?? "") } : null));
const datos = (r, modo, j) => (Object.hasOwn(RUTINA_MUSCULOS, r) ? RUTINA_MUSCULOS[r][modo]?.[j] : null) || null;

/** Sesiones anteriores del mismo ejercicio (por nombre y lugar), de la más nueva a la más vieja. */
function anteriores(S, { rutina, ejercicio, semana, sesion, modo, porSesion }) {
  const nombre = datos(rutina, modo, ejercicio)?.[0], out = [];
  if (!nombre) return out;
  for (const [clave, series] of Object.entries(S.sets || {})) {
    const [r, j, n, s] = clave.split("|"), sem = +n, ses = s === undefined ? -1 : +s;
    if (porSesion ? s === undefined || !(sem < semana || (sem === semana && ses < sesion)) : s !== undefined || sem >= semana) continue;
    const lugar = porSesion ? S.w?.[sem]?.sessionModalities?.[ses] : modo;
    if (lugar !== modo || datos(r, lugar, +j)?.[0] !== nombre) continue;
    const l = hechas(series); if (l.some(Boolean)) out.push({ sem, ses, l });
  }
  return out.sort((a, b) => b.sem - a.sem || b.ses - a.ses);
}
/** Grupo principal de cada ejercicio, con su dibujo en assets/musculos. */
export const GRUPOS = Object.freeze({ pecho: "Pecho", espalda: "Espalda", hombros: "Hombros", brazos: "Brazos", core: "Core", piernas: "Piernas" });
const GRUPO_DE = { chest: "pecho", "middle back": "espalda", lats: "espalda", traps: "espalda", "lower back": "espalda", shoulders: "hombros", biceps: "brazos", triceps: "brazos", forearms: "brazos", abdominals: "core", quadriceps: "piernas", glutes: "piernas", hamstrings: "piernas", calves: "piernas", adductors: "piernas", abductors: "piernas" };
export const grupoPrincipal = (rutina, lugar, j) => GRUPO_DE[datos(rutina, lugar, j)?.[1][0]] || null;
/** Los kilos más altos de cada semana, por ejercicio. Primero los que tienen más semanas cargadas. */
export function cargasPorEjercicio(S, { modo, porSesion }) {
  const por = new Map();
  for (const [clave, series] of Object.entries(S.sets || {})) {
    const [r, j, n, s] = clave.split("|"), sem = +n; if (!(sem >= 1 && sem <= 13) || porSesion !== (s !== undefined)) continue;
    const lugar = porSesion ? S.w?.[sem]?.sessionModalities?.[+s] : modo, nombre = lugar === "gym" || lugar === "casa" ? datos(r, lugar, +j)?.[0] : null; if (!nombre) continue;
    const kg = Math.max(0, ...hechas(series).filter(Boolean).map((z) => kilos(z.kg))); if (!kg) continue;
    const semanas = por.get(nombre) || new Map(); semanas.set(sem, Math.max(kg, semanas.get(sem) || 0)); por.set(nombre, semanas);
  }
  return [...por].map(([nombre, m]) => ({ nombre, puntos: [...m].sort((a, b) => a[0] - b[0]).map(([sem, kg]) => ({ sem, kg })) }))
    .sort((a, b) => b.puntos.length - a.puntos.length || b.puntos.at(-1).kg - a.puntos.at(-1).kg || a.nombre.localeCompare(b.nombre, "es"));
}
/** `ultima`: series de la última vez, en orden. `marcas`: las repeticiones más altas de antes con cada peso; vacío si no hay historia. */
export function historial(S, donde) {
  const antes = anteriores(S, donde), marcas = {};
  for (const z of antes.flatMap((x) => x.l.filter(Boolean))) { const kg = kilos(z.kg), reps = Math.floor(kilos(z.reps)); if (reps) marcas[kg] = Math.max(marcas[kg] || 0, reps); }
  return { ultima: antes[0]?.l || [], marcas };
}
/** Récord: más peso que nunca, o más repeticiones que nunca con un peso que ya usaste (o uno mayor). Sin historia no hay récord. */
export function esRecord(marcas, kg, reps) {
  const k = kilos(kg), r = Math.floor(kilos(reps)), pesos = Object.keys(marcas || {}).map(Number); if (!r || !pesos.length) return null;
  const tope = Math.max(...pesos); if (tope && k > tope) return { tipo: "kg", kg: k, reps: r, antes: tope };
  if (!marcas[k]) return null;
  const antes = Math.max(...pesos.filter((p) => p >= k).map((p) => marcas[p]));
  return r > antes ? { tipo: "reps", kg: k, reps: r, antes } : null;
}

/** Resumen de una sesión: solo ejercicios con alguna serie hecha. */
export function resumenSesion(S, { rutina, semana, sesion, modo, porSesion, clave }) {
  const lista = Object.hasOwn(RUTINA_MUSCULOS, rutina) ? RUTINA_MUSCULOS[rutina][modo] || [] : [];
  return lista.map(([nombre, a, b], ejercicio) => {
    const l = hechas(S.sets?.[clave(ejercicio)]).filter(Boolean); if (!l.length) return null;
    const kg = Math.max(0, ...l.map((z) => kilos(z.kg))), { marcas } = historial(S, { rutina, ejercicio, semana, sesion, modo, porSesion });
    return { ejercicio, nombre, a, b, series: l.length, kg, record: l.some((z) => esRecord(marcas, z.kg, z.reps)) };
  }).filter(Boolean);
}

/* Duración: del primer tilde al último de la sesión. Vive solo en este teléfono (S.dur) y no entra en el respaldo.
   Un tilde después de un corte largo no cuenta, así corregir algo al otro día no suma horas. */
const CORTE = 90 * 60_000, MINIMO = 5;
export function marcarHora(S, semana, sesion, ahora = Date.now()) {
  const d = (S.dur ??= {}), k = `${semana}|${sesion}`, t = d[k];
  if (!Array.isArray(t) || (ahora - t[1] > CORTE && t[1] - t[0] < MINIMO * 60_000)) d[k] = [ahora, ahora];
  else if (ahora >= t[1] && ahora - t[1] <= CORTE) t[1] = ahora;
}
/** Segundos desde la primera serie tildada, o null si no hay un entreno en curso: media hora sin tildar nada lo corta. */
export function enCurso(S, semana, sesion, ahora = Date.now()) {
  const t = S.dur?.[`${semana}|${sesion}`];
  return Array.isArray(t) && ahora >= t[0] && ahora - t[1] <= 30 * 60_000 ? Math.floor((ahora - t[0]) / 1000) : null;
}
/** Minutos, o 0 si no se pudo medir: tildar todo junto al final no es una duración. */
export function minutosDe(S, semana, sesion) {
  const t = S.dur?.[`${semana}|${sesion}`], n = Array.isArray(t) ? Math.round((t[1] - t[0]) / 60_000) : 0;
  return n >= MINIMO && n <= 300 ? n : 0;
}
/** Kilos × repeticiones de las series hechas. «Por lado» se hace dos veces; por tiempo no se suma. */
export function kilosMovidos(series, { kind, perSide } = {}) {
  return kind !== "load" ? 0 : hechas(series).filter(Boolean).reduce((n, z) => n + kilos(z.kg) * Math.floor(kilos(z.reps)) * (perSide ? 2 : 1), 0);
}

/* Lo que viaja al compartir: «f2a.gym.0x3@42.5!,1x3» = ejercicio × series @ kilos ! récord.
   Es un dato acotado, nunca texto libre; los kilos van solo si la persona elige mostrarlos. */
export function escribirDetalle(rutina, modo, resumen, conPesos) {
  if (!resumen.length) return "";
  return `${rutina}.${modo}.${resumen.map((x) => `${x.ejercicio}x${Math.min(9, x.series)}${conPesos && x.kg ? `@${Math.min(999, Math.round(x.kg * 100) / 100)}` : ""}${x.record ? "!" : ""}`).join(",")}`;
}
export function leerDetalle(texto) {
  const m = /^([a-z0-9]{2,8})\.(gym|casa)\.([0-9x@.!,]{3,160})$/.exec(texto || ""); if (!m) return null;
  const out = [];
  for (const parte of m[3].split(",")) {
    const p = /^(\d{1,2})x([1-9])(?:@(\d{1,3}(?:\.\d{1,2})?))?(!)?$/.exec(parte), d = p && datos(m[1], m[2], +p[1]);
    if (!d) return null;
    out.push({ ejercicio: +p[1], nombre: d[0], a: d[1], b: d[2], series: +p[2], kg: kilos(p[3]), record: !!p[4] });
  }
  return out;
}

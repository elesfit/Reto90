/* Regla de la racha, la misma en la app y en el servidor.
   Los tres días de entreno los elige cada persona y quedan anotados en la semana; sin elegir son lunes, miércoles y viernes.
   Día de entreno → cuenta si entrenaste (los pasos solos no alcanzan) o si hiciste el Día Difícil, uno por semana.
   Día de descanso → cuenta si llegaste a la meta de pasos o hiciste una sesión extra; sin pasos no suma ni corta.
   Si ya hizo antes los entrenos que pedía el plan hasta ese día, no corta ni suma.
   Faltar a un día de entreno corta, salvo el primero de cada 30 días: lo cubre la reserva. Ese día no suma.
   Un desafío de fin de semana cumplido da un Escudo extra: se guarda de a uno y se usa después del de los 30 días.
   Los días van de 0 a 90. `leer(semana)` devuelve { s: sesiones, p: pasos, dificil: días, h: comidas, finde: 0|1, plan: días elegidos, sd: día en que hizo cada sesión } o nada. */
export const PLAN_BASE = Object.freeze([0, 2, 4]);
export const PASOS_META = Object.freeze([7000, 8000, 9000, 9000]);
export const faseDe = (n) => (n <= 4 ? 1 : n <= 8 ? 2 : n <= 12 ? 3 : 4);
const semana = (j) => Math.floor(j / 7) + 1;
/** Días 1 a 30, 31 a 60 y 61 a 90: una reserva en cada tramo. */
export const tramoDe = (j) => Math.min(2, Math.floor(j / 30));
export const planValido = (p) => Array.isArray(p) && p.length === 3 && p.every((d, i) => Number.isInteger(d) && d >= 0 && d <= 6 && (!i || d > p[i - 1]));
/** En la semana 13 el viernes son las pruebas finales: los otros dos entrenos van antes. */
export function planSemana(plan, n) {
  const p = planValido(plan) ? plan : PLAN_BASE; if (n !== 13) return [...p];
  const antes = p.filter((d) => d < 4).slice(0, 2);
  for (const d of [0, 2, 3, 1]) if (antes.length < 2 && !antes.includes(d)) antes.push(d);
  return [...antes.sort((a, b) => a - b), 4];
}
export const planDe = (leer, n) => planSemana(leer(n)?.plan, n);
/** Qué día de la semana se hizo la sesión `x`; si no quedó anotado, el que le tocaba. La cuarta es la opcional. */
export function diaDeSesion(leer, n, x) {
  const d = leer(n)?.sd?.[x]; if (Number.isInteger(d)) return d;
  const plan = planDe(leer, n); return x < 3 ? plan[x] : [5, 6, 3, 1].find((v) => !plan.includes(v));
}
/** La sesión opcional nunca corta. */
export const esDiaDeEntreno = (leer, j) => j >= 0 && j <= 90 && planDe(leer, semana(j)).includes(j % 7);
/** La sesión hecha ese día, o -1. */
export const sesionDe = (leer, j) => [0, 1, 2, 3].findIndex((x) => leer(semana(j))?.s?.[x] && diaDeSesion(leer, semana(j), x) === j % 7);
export const entreno = (leer, j) => sesionDe(leer, j) >= 0;
/** El Día Difícil reemplaza un entreno con rutina. El último viernes son las pruebas finales. */
export const puedeSerDificil = (leer, j) => j < 88 && esDiaDeEntreno(leer, j);
export const dificil = (leer, j) => puedeSerDificil(leer, j) && !!leer(semana(j))?.dificil?.[j % 7];
/** Día de entreno sin entrenar, pero con los entrenos del plan hechos antes en la misma semana. */
export function adelantado(leer, j) {
  const n = semana(j), i = j % 7, w = leer(n); if (!w || !esDiaDeEntreno(leer, j)) return false;
  const hechos = [0, 1, 2].filter((x) => w.s?.[x] && diaDeSesion(leer, n, x) <= i).length + [0, 1, 2, 3, 4, 5, 6].filter((d) => d <= i && dificil(leer, j - i + d)).length;
  return hechos >= planDe(leer, n).filter((d) => d <= i).length;
}
export function pasosOk(leer, j) { const k = semana(j); return k <= 13 && +(leer(k)?.p?.[j % 7] ?? 0) >= PASOS_META[faseDe(k) - 1]; }
export const cuenta = (leer, j) => entreno(leer, j) || dificil(leer, j) || ((!esDiaDeEntreno(leer, j) || adelantado(leer, j)) && pasosOk(leer, j));
/** Desafíos: sábado y domingo de estas semanas. Sin puntos: solo dan el Escudo extra. */
export const DESAFIOS = Object.freeze({ 2: "pasos", 4: "comida", 6: "pasos", 8: "comida", 10: "pasos", 12: "comida" });
export const diaDesafio = (leer, n, i) => DESAFIOS[n] === "pasos" ? pasosOk(leer, (n - 1) * 7 + i) : DESAFIOS[n] === "comida" && !!leer(n)?.h?.[i];
export const cumpleDesafio = (leer, n) => diaDesafio(leer, n, 5) && diaDesafio(leer, n, 6);
/** `finde` se anota solo entre el sábado y el domingo: lo que se carga después no cuenta. */
export const desafioGanado = (leer, n) => !!leer(n)?.finde && cumpleDesafio(leer, n);
/** Recorre los días hasta `pos`. Hoy todavía no corta. La reserva se usa sola y solo si hay una racha que cuidar. */
export function recorrido(leer, pos) {
  let racha = 0, mejor = 0, cumplidos = 0; const reservas = [null, null, null], extras = []; let extra = false;
  for (let j = 0; j <= pos; j++) {
    if (cuenta(leer, j)) { racha++; cumplidos++; }
    else if (esDiaDeEntreno(leer, j) && j !== pos && !adelantado(leer, j)) { if (racha && reservas[tramoDe(j)] === null) reservas[tramoDe(j)] = j; else if (racha && extra) { extra = false; extras.push(j); } else racha = 0; }
    if (j % 7 === 6 && desafioGanado(leer, semana(j))) extra = true;
    mejor = Math.max(mejor, racha);
  }
  return { racha, mejor, cumplidos, reservas, extra, extras };
}
export const rachaEn = (leer, pos) => recorrido(leer, pos).racha;
export const mejorRacha = (leer, pos) => recorrido(leer, pos).mejor;

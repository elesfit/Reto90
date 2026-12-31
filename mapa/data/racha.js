/* Regla de la racha, la misma en la app y en el servidor.
   Día de entreno → cuenta si entrenaste (los pasos solos no alcanzan) o si hiciste el Día Difícil, uno por semana.
   Día de descanso → cuenta si llegaste a la meta de pasos o hiciste una sesión extra; sin pasos no suma ni corta.
   Faltar a un día de entreno corta, salvo el primero de cada 30 días: lo cubre la reserva. Ese día no suma.
   Los días van de 0 a 90. `leer(semana)` devuelve { s: sesiones, p: pasos, dificil: días } o nada. */
export const DIA_DE_SESION = Object.freeze([0, 2, 4, 5]);
export const PASOS_META = Object.freeze([7000, 8000, 9000, 9000]);
export const faseDe = (n) => (n <= 4 ? 1 : n <= 8 ? 2 : n <= 12 ? 3 : 4);
const semana = (j) => Math.floor(j / 7) + 1;
/** Días 1 a 30, 31 a 60 y 61 a 90: una reserva en cada tramo. */
export const tramoDe = (j) => Math.min(2, Math.floor(j / 30));
/** Lunes, miércoles y viernes. El sábado es opcional y nunca corta. */
export const esDiaDeEntreno = (j) => j >= 0 && j <= 90 && [0, 2, 4].includes(j % 7);
export function entreno(leer, j) { const x = DIA_DE_SESION.indexOf(j % 7); return x >= 0 && !!leer(semana(j))?.s?.[x]; }
/** El Día Difícil reemplaza un entreno con rutina. El último viernes son las pruebas finales. */
export const puedeSerDificil = (j) => esDiaDeEntreno(j) && j < 88;
export const dificil = (leer, j) => puedeSerDificil(j) && !!leer(semana(j))?.dificil?.[j % 7];
export function pasosOk(leer, j) { const k = semana(j); return k <= 13 && +(leer(k)?.p?.[j % 7] ?? 0) >= PASOS_META[faseDe(k) - 1]; }
export const cuenta = (leer, j) => entreno(leer, j) || dificil(leer, j) || (!esDiaDeEntreno(j) && pasosOk(leer, j));
/** Recorre los días hasta `pos`. Hoy todavía no corta. La reserva se usa sola y solo si hay una racha que cuidar. */
export function recorrido(leer, pos) {
  let racha = 0, mejor = 0, cumplidos = 0; const reservas = [null, null, null];
  for (let j = 0; j <= pos; j++) {
    if (cuenta(leer, j)) { racha++; cumplidos++; }
    else if (esDiaDeEntreno(j) && j !== pos) { if (racha && reservas[tramoDe(j)] === null) reservas[tramoDe(j)] = j; else racha = 0; }
    mejor = Math.max(mejor, racha);
  }
  return { racha, mejor, cumplidos, reservas };
}
export const rachaEn = (leer, pos) => recorrido(leer, pos).racha;
export const mejorRacha = (leer, pos) => recorrido(leer, pos).mejor;

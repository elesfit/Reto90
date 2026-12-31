/* Regla de la racha, la misma en la app y en el servidor (aprobada por Leandro el 26/12):
   día de entreno → cuenta si entrenaste (los pasos solos no alcanzan);
   día de descanso → cuenta si llegaste a la meta de pasos o hiciste una sesión extra;
   un descanso sin pasos no suma ni corta; solo corta faltar a un día de entreno.
   Los días van de 0 a 90. `leer(semana)` devuelve { s: sesiones, p: pasos } o nada. */
export const DIA_DE_SESION = Object.freeze([0, 2, 4, 5]);
export const PASOS_META = Object.freeze([7000, 8000, 9000, 9000]);
export const faseDe = (n) => (n <= 4 ? 1 : n <= 8 ? 2 : n <= 12 ? 3 : 4);
const semana = (j) => Math.floor(j / 7) + 1;
/** Lunes, miércoles y viernes. El sábado es opcional y nunca corta. */
export const esDiaDeEntreno = (j) => j >= 0 && j <= 90 && [0, 2, 4].includes(j % 7);
export function entreno(leer, j) { const x = DIA_DE_SESION.indexOf(j % 7); return x >= 0 && !!leer(semana(j))?.s?.[x]; }
export function pasosOk(leer, j) { const k = semana(j); return k <= 13 && +(leer(k)?.p?.[j % 7] ?? 0) >= PASOS_META[faseDe(k) - 1]; }
export const cuenta = (leer, j) => entreno(leer, j) || (!esDiaDeEntreno(j) && pasosOk(leer, j));
/** La racha que llega hasta `pos`. Hoy todavía no corta. */
export function rachaEn(leer, pos) {
  let st = 0;
  for (let j = pos; j >= 0; j--) { if (cuenta(leer, j)) st++; else if (j !== pos && esDiaDeEntreno(j)) break; }
  return st;
}
export function mejorRacha(leer, pos) {
  let best = 0, cur = 0;
  for (let j = 0; j <= pos; j++) { if (cuenta(leer, j)) cur++; else if (esDiaDeEntreno(j) && j !== pos) cur = 0; best = Math.max(best, cur); }
  return best;
}

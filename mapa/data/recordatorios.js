// Recordatorios con la app cerrada: qué se avisa y cuándo. Sin DOM: lo usa la app y se prueba aparte.
export const HORAS = Object.freeze([7, 8, 9, 10, 12, 14, 16, 17, 18, 19, 20]);
export const CIERRE = 21, DIAS = 8;
export const OPCIONES = Object.freeze([
  ["entreno", "Entrenamiento", "Los días que te toca entrenar"],
  ["racha", "Cuidar la racha", "A las 21, solo si te falta cargar el día"],
  ["leandro", "Mensajes de Leandro", "Cuando escribe en su canal. Puede tardar una hora"],
]);
const DIA = 864e5, HORA = 36e5;
export function leerAjustes(x) {
  return { activo: x?.activo === true, hora: HORAS.includes(x?.hora) ? x.hora : 18, ...Object.fromEntries(OPCIONES.map(([k]) => [k, x?.[k] !== false])) };
}
/**
 * `dia(j)` cuenta cómo está el día j (0 = primer lunes): { entreno, hecho, cuenta, rutina }.
 * Un día ya cargado no avisa. `ahora` es la hora del servidor; `corre`, cuánto adelanta la del teléfono.
 */
export function recordatorios({ ajustes, inicio, ahora, corre = 0, dia, racha = 0, fin = 89 }) {
  const a = leerAjustes(ajustes), lista = []; if (!a.activo) return lista;
  const hoy = Math.floor((ahora - inicio) / DIA);
  const poner = (j, hora, titulo, texto, ir) => { const at = inicio + j * DIA + hora * HORA; if (at > ahora + 6e4) lista.push({ at: Math.round(at + corre), titulo, texto, ir }); };
  for (let j = Math.max(0, hoy); j <= Math.min(fin, hoy + DIAS - 1); j++) {
    const d = dia(j);
    if (a.entreno && d.entreno && !d.hecho) poner(j, a.hora, "Hoy toca entrenar", d.rutina ? `${d.rutina}. Cuando termines, marcala en la app.` : "Cuando termines, marcalo en la app.", "semana");
    // Más adelante no se sabe si va a cargar el día: el texto lo dice sin dar nada por perdido.
    if (a.racha && !d.cuenta) poner(j, CIERRE, j === hoy && racha > 0 ? `Cuidá tu racha de ${racha} ${racha === 1 ? "día" : "días"}` : "¿Cargaste tu día?",
      d.entreno ? "Hoy cuenta si entrenás. Si ya lo hiciste, marcalo." : "Hoy cuenta si llegás a tus pasos. Cargalos antes de dormir.", "inicio");
  }
  return lista.sort((x, y) => x.at - y.at).slice(0, 24);
}

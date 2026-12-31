/* Cuerpo de frente y de espalda hecho con capas: se encienden los músculos trabajados.
   Son imágenes (no el Atlas 3D), así abre al instante en cualquier teléfono. */
const CAPAS = {
  front: ["quadriceps", "chest", "abdominals", "shoulders", "biceps", "forearms", "calves", "adductors", "abductors", "triceps", "neck", "lats", "traps"],
  back: ["glutes", "hamstrings", "calves", "lats", "middle back", "lower back", "traps", "shoulders", "triceps", "forearms", "adductors", "abductors", "neck", "quadriceps", "abdominals"],
};
// Dónde se ve mejor cada grupo, para elegir una sola vista en las tarjetas.
const DE_FRENTE = ["quadriceps", "chest", "abdominals", "biceps"], DE_ESPALDA = ["glutes", "hamstrings", "lats", "middle back", "lower back", "traps", "triceps"];
export const MUSCULO = { quadriceps: "cuádriceps", glutes: "glúteos", hamstrings: "isquiotibiales", calves: "pantorrillas", chest: "pecho", triceps: "tríceps", shoulders: "hombros", "middle back": "espalda media", biceps: "bíceps", forearms: "antebrazos", traps: "trapecio", abdominals: "abdominales", abductors: "abductores", adductors: "aductores", lats: "dorsales", "lower back": "zona lumbar", neck: "cuello" };
const BASE = "../assets/v/musculos/";

/** Músculos de varios ejercicios juntos. Lo principal en uno no vuelve a contar como secundario en otro. */
export function juntar(lista) {
  const a = new Set(lista.flatMap((x) => x.a));
  return { a: [...a], b: [...new Set(lista.flatMap((x) => x.b))].filter((g) => !a.has(g)) };
}
export function nombres(l) { const n = l.map((g) => MUSCULO[g] || g); return n.length > 1 ? `${n.slice(0, -1).join(", ")} y ${n.at(-1)}` : n[0] || ""; }
export const mejorVista = ({ a, b }) => { const n = (l) => a.filter((g) => l.includes(g)).length * 3 + b.filter((g) => l.includes(g)).length; return n(DE_ESPALDA) > n(DE_FRENTE) ? "back" : "front"; };
/** Con `todas` trae cada capa, para poder encenderlas de a una. Sin eso, solo las que hacen falta. */
export function cuerpo(vista, { a = [], b = [] } = {}, todas = null) {
  const usar = CAPAS[vista].filter((g) => (todas || [...a, ...b]).includes(g));
  const img = (n, extra) => `<img src="${BASE}${vista}-${n.replace(" ", "_")}.webp" alt="" decoding="async"${extra}>`;
  return `<span class="musc" aria-hidden="true">${img("base", "")}${usar.map((g) => img(g, ` data-g="${g}" class="${a.includes(g) ? "a" : b.includes(g) ? "b" : ""}"`)).join("")}</span>`;
}
/** Las mismas capas para dibujar en una imagen: dirección y cuánta luz lleva cada una. */
export const capasCuerpo = (vista, { a = [], b = [] }) => [{ src: `${BASE}${vista}-base.webp`, luz: 1 }, ...CAPAS[vista].filter((g) => a.includes(g) || b.includes(g)).map((g) => ({ src: `${BASE}${vista}-${g.replace(" ", "_")}.webp`, luz: a.includes(g) ? 1 : .42 }))];
export function encender(raiz, { a, b }) { for (const x of raiz.querySelectorAll("[data-g]")) x.className = a.includes(x.dataset.g) ? "a" : b.includes(x.dataset.g) ? "b" : ""; }

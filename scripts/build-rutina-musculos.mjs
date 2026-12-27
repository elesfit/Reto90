// Genera mapa/data/rutina-musculos.js: nombre y músculos de cada ejercicio de las rutinas.
// Sale del catálogo; lo que el catálogo no trae está en PROPUESTA y lo confirma Leandro.
import { readFileSync, writeFileSync } from "node:fs";
import { musclesForOccurrence, ATLAS_GROUP_IDS } from "../mapa/atlas3d/muscle-map.js";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const inventory = JSON.parse(read("mapa/data/reto-production-inventory.json"));
const catalog = new Map(JSON.parse(read("mapa/data/exercise-catalog.json")).exercises.map((x) => [x.id, x]));
export const PROPUESTA = {
  "Hip thrust en máquina o banco": [["glutes"], ["hamstrings"]],
  "Hip thrust": [["glutes"], ["hamstrings"]],
  "Plancha": [["abdominals"], ["shoulders"]],
  "Plancha lateral": [["abdominals"], ["shoulders", "abductors"]],
  "Peso muerto rumano con mochila": [["hamstrings"], ["glutes", "lower back"]],
  "Peso muerto rumano a una pierna": [["hamstrings"], ["glutes", "lower back"]],
  "Sentadilla búlgara": [["quadriceps"], ["glutes", "hamstrings"]],
  "Zancadas hacia atrás": [["quadriceps"], ["glutes", "hamstrings"]],
  "Curl femoral deslizante con toalla": [["hamstrings"], ["glutes", "calves"]],
  "Elevaciones laterales con banda o botellas": [["shoulders"], ["traps"]],
  "Elevaciones laterales con banda": [["shoulders"], ["traps"]],
  "Curl de bíceps con banda o mochila": [["biceps"], ["forearms"]],
  "Flexiones lentas (3 segundos al bajar)": [["chest"], ["triceps", "shoulders"]],
  "Igual, con banda": [["biceps", "triceps"], ["forearms"]],
};
const NOMBRE = { "Igual, con banda": "Curl de bíceps + extensión de tríceps con banda" };
const out = {};
for (const o of inventory.occurrences) {
  const m = musclesForOccurrence(o, catalog), [a, b] = m?.primary.length ? [m.primary, m.secondary] : PROPUESTA[o.label] || [];
  if (!a || [...a, ...b].some((g) => !ATLAS_GROUP_IDS.includes(g))) throw Error(`Faltan músculos: ${o.label}`);
  ((out[o.routine] ??= {})[o.context === "home" ? "casa" : "gym"] ??= [])[o.slot - 1] = [NOMBRE[o.label] || o.label, [...a], [...b]];
}
const code = `// Generado por scripts/build-rutina-musculos.mjs. No editar a mano.\n// rutina → lugar → [nombre, músculos principales, músculos secundarios]\nexport const RUTINA_MUSCULOS = Object.freeze({\n${Object.entries(out).map(([r, v]) => `  ${r}: {\n${Object.entries(v).map(([k, l]) => `    ${k}: [\n${l.map((x) => `      ${JSON.stringify(x)},`).join("\n")}\n    ],`).join("\n")}\n  },`).join("\n")}\n});\n`;
const file = new URL("../mapa/data/rutina-musculos.js", import.meta.url);
if (process.argv.includes("--check")) { if (readFileSync(file, "utf8") !== code) throw Error("mapa/data/rutina-musculos.js está desactualizado"); } else writeFileSync(file, code);
console.log("rutina-musculos: ok");

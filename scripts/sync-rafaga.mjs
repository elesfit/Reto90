// Vuelve a generar los dibujos quietos de Ráfaga desde mapa/ui/rafaga.js.
// Correr después de reemplazar ese archivo: node scripts/sync-rafaga.mjs
import { mkdir, readFile, writeFile } from "node:fs/promises";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ui = new URL("../mapa/ui/", import.meta.url);
export async function dibujos() {
  const sandbox = {}; vm.runInNewContext(await readFile(new URL("rafaga.js", ui), "utf8"), sandbox);
  const { svgRafaga, hitos } = sandbox.exportarRafaga, out = {};
  for (const dia of [0, ...hitos]) for (const chica of [false, true]) {
    const name = `dia-${dia}${chica ? "-chica" : ""}`, lado = chica ? 34 : 520;
    // Con medidas propias, el dibujo también entra en la imagen para compartir.
    out[`${name}.svg`] = svgRafaga(dia, chica, name).replace("<svg ", `<svg width="${lado}" height="${lado}" `) + "\n";
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await mkdir(new URL("rafaga/", ui), { recursive: true });
  for (const [name, svg] of Object.entries(await dibujos())) await writeFile(new URL(`rafaga/${name}`, ui), svg);
  console.log("Dibujos de Ráfaga actualizados.");
}

// Copia el paquete aprobado sin rasterizarlo de nuevo. Usar con la carpeta descomprimida.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { etapas } from "../mapa/ui/rafaga/rafi.js";

const destino = fileURLToPath(new URL("../mapa/ui/rafaga/", import.meta.url));
export async function dibujos(origen = destino) {
  const archivos = {};
  async function agregar(nombre, ancho, alto) {
    const datos = await readFile(join(origen, nombre + ".webp"));
    if (datos.toString("ascii", 8, 16) !== "WEBPVP8X" ||
        datos.readUIntLE(24, 3) + 1 !== ancho || datos.readUIntLE(27, 3) + 1 !== alto) {
      throw new Error("Revisá las dimensiones de " + nombre);
    }
    archivos[nombre + ".webp"] = datos;
  }
  for (const dia of etapas) {
    await agregar("fijas/dia-" + dia, 480, 600);
    await agregar("fijas/chico-dia-" + dia, 192, 208);
    if (dia) await agregar("tiras/dia-" + dia, 2160, 2400);
  }
  await agregar("tiras/vivo", 2160, 2400);
  for (const cara of ["calma","cerrados","triste","risa","decidido","sorpresa","medio","guino"]) {
    await agregar("fijas/cara-" + cara, 480, 600);
    if (["calma","cerrados","triste","risa"].includes(cara)) await agregar("fijas/chico-" + cara, 192, 208);
  }
  return archivos;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const archivos = await dibujos(process.argv[2]);
  if (process.argv[2]) {
    for (const dir of ["fijas", "tiras"]) await mkdir(join(destino,dir), { recursive: true });
    for (const [nombre, datos] of Object.entries(archivos)) await writeFile(join(destino,nombre), datos);
  }
  console.log(Object.keys(archivos).length, "WebP verificados");
}

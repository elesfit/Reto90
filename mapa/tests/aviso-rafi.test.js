import test from "node:test";
import assert from "node:assert/strict";
import { tonoAviso } from "../ui/aviso-rafi.js";
test("Rafi reacciona según el aviso", () => {
  for (const [t, x] of [["No se pudo guardar la foto.", "error"], ["Esta semana ya cerró", "error"], ["Completá las repeticiones", "falta"], ["¡Semana 3 completa!", "racha"], ["¡Control completo!", "racha"], ["Nueva insignia: Semana 1", "racha"], ["Listo. Rafi ya lo lleva puesto", "logro"], ["Foto guardada", "logro"], ["Arranca el día 1 del reto", "info"]]) assert.equal(tonoAviso(t), x, t);
});

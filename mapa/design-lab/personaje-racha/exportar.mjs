// Ejecutar con node exportar.mjs desde esta carpeta.
import fs from 'node:fs';
import './rafaga.js';
const { svgRafaga, hitos } = globalThis.exportarRafaga;
fs.mkdirSync('svg', {recursive: true});
for (const dia of [0, ...hitos]) {
  for (const chica of [false,true]) {
    const nombre = (dia ? 'dia-'+dia : 'sin-racha') + (chica ? '-chica' : '');
    fs.writeFileSync('svg/'+nombre+'.svg', svgRafaga(dia,chica,nombre)+'\n');
  }
}

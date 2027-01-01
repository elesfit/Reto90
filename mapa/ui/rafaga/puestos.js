// Accesorios de Rafi: dónde va cada uno y cómo acompaña a la cara. Solo datos y cuentas, sin imágenes cargadas.
// Medidas en distancias entre ojos, desde el punto medio de los ojos: [ancho, corrimiento x, corrimiento y].
export const PUESTOS = Object.freeze({
  vincha: [2.72, 0, -0.95],
  gorra: [2.8, 0, -1.45],
  lentes: [2.55, 0, 0.05],
  auriculares: [3.7, 0, -0.6],
  gorro: [2.8, 0, -1.7],
  antiparras: [2.55, 0, -0.12],
  cabezal: [3.45, 0, -0.55],
  panuelo: [3.0, 0.22, -0.72],
  casco: [2.85, 0, -1.15],
  anteojos: [2.5, 0, 0],
  vikingo: [3.1, 0, -0.5],
  astronauta: [3.5, 0, -0.3],
  laurel: [3.0, 0, -0.2],
  corona: [2.1, 0, -1.5],
});
export const puestoSrc = (id) => `assets/regalos/${id}.webp`;

// Distancia entre ojos, altura de los ojos y escala del movimiento en cada etapa (cuadro de 240 × 300).
const CARA = { 1: [27.1, 228.5, .57], 3: [29.7, 226, .63], 7: [32.6, 223.1, .69], 14: [35.4, 220.2, .75], 21: [38.5, 216.9, .82], 30: [41.8, 213.7, .89], 60: [45.2, 210.4, .96], 75: [48.3, 206.8, 1.03], 90: [52.6, 202.5, 1.11] };
// Los 72 cuadros del ciclo: corrimiento x, corrimiento y, giro. En décimas.
const MOVER = [-7,1,-4,0,-7,-2,8,-16,-1,15,-23,1,22,-30,3,28,-35,5,33,-38,7,37,-41,9,39,-41,11,41,-40,12,43,-39,14,43,-36,15,43,-33,16,42,-29,18,42,-25,19,41,-20,20,41,-16,20,41,-11,21,41,-8,22,42,-4,22,43,-1,22,45,2,22,47,5,22,49,8,21,51,10,21,52,13,20,53,15,19,53,17,18,52,19,17,49,21,16,46,23,15,42,24,13,36,25,11,30,25,10,23,24,8,15,22,6,7,20,4,0,16,2,-8,11,1,-15,5,-1,-22,-1,-3,-28,-9,-5,-32,-16,-7,-36,-24,-9,-39,-31,-11,-41,-38,-12,-42,-44,-14,-43,-48,-15,-43,-51,-16,-42,-52,-18,-42,-52,-19,-41,-48,-20,-41,-44,-20,-41,-37,-21,-41,-29,-22,-42,-20,-22,-44,-10,-22,-45,0,-22,-47,10,-22,-49,20,-21,-51,29,-21,-52,36,-20,-53,42,-19,-53,46,-18,-51,48,-17,-49,47,-16,-46,45,-15,-42,41,-13,-36,35,-11,-30,27,-10,-23,20,-8,-15,10,-6];

/** Dibuja el accesorio sobre el cuadro `i` de la etapa `dia` (sobre un lienzo de 240 × 300). */
export function dibujarPuesto(ctx, img, id, dia, i) {
  const p = PUESTOS[id], c = CARA[dia]; if (!p || !c || !img?.naturalWidth) return;
  const [d, y, k] = c, m = i % 72 * 3, ancho = p[0] * d, alto = ancho * img.naturalHeight / img.naturalWidth;
  ctx.save(); ctx.translate(120 + MOVER[m] / 10 * k, y + MOVER[m + 1] / 10 * k); ctx.rotate(MOVER[m + 2] / 10 * Math.PI / 180);
  ctx.drawImage(img, p[1] * d - ancho / 2, p[2] * d - alto / 2, ancho, alto); ctx.restore();
}

// En los dibujos chicos de 96 × 104 alcanza con ubicarlo: la cara se mueve menos de un píxel en pantalla.
const CHICA = { "chico-dia-1": [30, 64.6], "chico-dia-3": [30, 65.6], "chico-dia-7": [29.7, 67.9], "chico-dia-30": [24.7, 71.7], "chico-dia-90": [24.5, 71.5] };
/** Estilo en porcentajes para ubicarlo encima de un dibujo chico de Rafi. */
export function lugarChico(id, nombre = "chico-calma") {
  const p = PUESTOS[id]; if (!p) return "";
  const [d, y] = CHICA[nombre] || [25.5, 68.6], pc = (v, t) => (v / t * 100).toFixed(1) + "%";
  return `left:${pc(48 + p[1] * d, 96)};top:${pc(y + p[2] * d, 104)};width:${pc(p[0] * d, 96)}`;
}

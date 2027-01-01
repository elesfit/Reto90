// Los atuendos de Rafi. La prenda manda: la llama toma su forma en cada cuadro, así nunca asoma por un costado.
// Medidas en distancias entre ojos, con el cero en el medio de los ojos: negativo es arriba.
const LADO = 4.8, OX = 2.4, OY = 3.2;
/**
 * flex: cuánto acompaña la tela el vaivén de la llama (0 = rígido).
 * forma: [altura, medio ancho del cuerpo ahí, cuánto manda la prenda]. Sin `forma`, Rafi queda igual.
 * tapa: desde esa altura la llama queda adentro y no se ve.
 * punta: [desde, hasta]: el fuego que asoma llega siempre hasta ahí, para que no quede estirado. Con `dentro`, entra completo en el casco.
 * bocas: el casco tiene más de un hueco arriba; por cada uno sale una lengua: [lado, medio ancho, altura].
 * sale: altura y medio ancho de la abertura por donde pasa la llama.
 */
const CERRADO = [[-3, .3, 1], [-1.6, .5, 1], [-1, 1, 1]];
export const PUESTOS = Object.freeze({
  vincha: { flex: .6, atras: 1, forma: [[-1.25, .7, 1], [-1.05, 1.02, 1], [-.35, 1.26, 1], [.1, 1.33, 0]], sale: [-1.25, .8], punta: [-1, -1.78] },
  panuelo: { flex: .6, forma: [[-1.25, .7, 1], [-1.05, 1.02, 1], [-.35, 1.26, 1], [.1, 1.33, 0]], sale: [-1.25, .8], punta: [-1, -1.78] },
  gorro: { flex: .5, atras: 1, tapa: -.75, forma: [...CERRADO, [-.3, 1.32, 1], [.1, 1.33, 0]] },
  gorra: { flex: 0, tapa: -.7, forma: [...CERRADO, [-.3, 1.3, 1], [.1, 1.33, 0]] },
  casco: { flex: 0, atras: 1, tapa: -.8, forma: [...CERRADO, [-.5, 1.3, 1], [0, 1.33, 0]] },
  vikingo: { flex: 0, tapa: -.7, forma: [[-3, .3, 1], [-1.3, .5, 1], [-.5, 1.06, 1], [.2, 1.12, 1], [.55, 1.1, 0]] },
  corona: { flex: 0, atras: 1, forma: [[-1.1, .66, 1], [-.92, .74, 1], [-.7, .97, .95], [-.4, 1.19, .6], [0, 1.33, 0]], sale: [-.95, .62], punta: [-.9, -1.95] },
  cabezal: { flex: 0, atras: 1, forma: [[-1.55, .5, 1], [-1.3, .86, 1], [-.6, 1.14, 1], [.5, 1.1, 1], [1, .7, 1], [1.4, .3, 1], [2.3, .3, 0]], sale: [-1.4, .8], punta: [-.9, -1.95], bocas: [[-.5, .34, 1], [.56, .3, .68]] },
  astronauta: { flex: 0, atras: 1, dentro: true, forma: [[-1.6, .5, 1], [-1, .92, 1], [-.4, 1.12, 1], [.5, 1.1, 1], [1, .7, 1]], sale: [-.9, .85], punta: [-.45, -1.55] },
  auriculares: { flex: .25, atras: 1, forma: [[-1.25, .6, 1], [-1, .86, 1], [-.6, 1.1, 1], [-.1, 1.21, 1], [.5, 1.14, 0]], sale: [-1.25, .7], punta: [-1, -1.8] },
  laurel: { flex: 0, atras: 1 }, lentes: { flex: 0 }, anteojos: { flex: 0 }, antiparras: { flex: 0, atras: 1 },
});
const es = (id) => typeof id === "string" && Object.hasOwn(PUESTOS, id);
/** El dibujo suelto, para tarjetas y listas. */
export const puestoSrc = (id) => `assets/regalos/${id}.webp`;
/** El dibujo ubicado en el marco de Rafi y su parte de atrás. */
export const puestaSrc = (id) => `assets/regalos/puesto/${id}.webp`;
export const atrasSrc = (id) => PUESTOS[id].atras ? `assets/regalos/puesto/${id}-atras.webp` : "";

// Cada dibujo de Rafi: medio de los ojos (x, y), distancia entre ellos y altura media de la punta de la llama.
const CARAS = { "dia-1": [120, 228.5, 27.1, -1.45], "dia-3": [120, 226, 29.7, -1.57], "dia-7": [120, 223.1, 32.6, -1.73], "dia-14": [120, 220.2, 35.4, -1.92], "dia-21": [120, 216.9, 38.5, -2.17], "dia-30": [120, 213.7, 41.8, -2.3], "dia-60": [120, 210.4, 45.2, -2.4], "dia-75": [120, 206.8, 48.3, -2.46], "dia-90": [120, 202.5, 52.6, -2.46], "chico-calma": [48, 64.7, 29.7, -1.92], "chico-cerrados": [48, 65.4, 29.2, -1.98], "chico-risa": [48, 64.7, 29.5, -1.93], "chico-triste": [48.1, 65.4, 29, -1.99], "chico-dia-1": [48.2, 64.4, 29.8, -1.5], "chico-dia-3": [48.4, 65.7, 29.8, -1.6], "chico-dia-7": [48.6, 67.7, 29.4, -1.76], "chico-dia-14": [48.7, 69.1, 27.7, -1.96], "chico-dia-21": [48.7, 70.1, 26.3, -2.16], "chico-dia-30": [48.8, 71, 25.2, -2.2], "chico-dia-60": [49, 71.9, 24.1, -2.35], "chico-dia-75": [49, 72.6, 23.4, -2.49], "chico-dia-90": [49.5, 72.5, 23.4, -2.62], alerta: [104.2, 192.3, 69.4, -1.74], celebra: [123, 187.1, 68.6, -2.03], enfocado: [121.2, 197.4, 67.7, -1.74] };
const caraDe = (nombre) => CARAS[nombre] || (/^cara-(calma|cerrados|guino|risa|sorpresa|triste)$/.test(nombre) ? [120.1, 209.8, 45.8, -2.5] : null);
const medidaDe = (nombre) => nombre.startsWith("chico-") ? [96, 104] : [240, /^(alerta|celebra|enfocado)$/.test(nombre) ? 288 : 300];
// Los 72 cuadros del ciclo: corrimiento x, corrimiento y, giro. En décimas.
const MOVER = [-7,1,-4,0,-7,-2,8,-16,-1,15,-23,1,22,-30,3,28,-35,5,33,-38,7,37,-41,9,39,-41,11,41,-40,12,43,-39,14,43,-36,15,43,-33,16,42,-29,18,42,-25,19,41,-20,20,41,-16,20,41,-11,21,41,-8,22,42,-4,22,43,-1,22,45,2,22,47,5,22,49,8,21,51,10,21,52,13,20,53,15,19,53,17,18,52,19,17,49,21,16,46,23,15,42,24,13,36,25,11,30,25,10,23,24,8,15,22,6,7,20,4,0,16,2,-8,11,1,-15,5,-1,-22,-1,-3,-28,-9,-5,-32,-16,-7,-36,-24,-9,-39,-31,-11,-41,-38,-12,-42,-44,-14,-43,-48,-15,-43,-51,-16,-42,-52,-18,-42,-52,-19,-41,-48,-20,-41,-44,-20,-41,-37,-21,-41,-29,-22,-42,-20,-22,-44,-10,-22,-45,0,-22,-47,10,-22,-49,20,-21,-51,29,-21,-52,36,-20,-53,42,-19,-53,46,-18,-51,48,-17,-49,47,-16,-46,45,-15,-42,41,-13,-36,35,-11,-30,27,-10,-23,20,-8,-15,10,-6];

const entre = (a, b, t) => a + (b - a) * t;
function enForma(forma, r) {
  if (r <= forma[0][0]) return forma[0].slice(1);
  for (let n = 1; n < forma.length; n++) if (r <= forma[n][0]) { const [a, b] = [forma[n - 1], forma[n]], t = (r - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t); return [entre(a[1], b[1], t), entre(a[2], b[2], s)]; }
  return [0, 0];
}
/** De qué altura del dibujo sale lo que se ve a la altura `r`. Estira o junta la punta de la llama. */
export function alturaDe(id, r, punta) {
  const g = PUESTOS[id]; if (!g.punta || r >= g.punta[0]) return r;
  const [desde, hasta] = g.punta, fin = hasta; return desde + (r - desde) * (punta - desde) / (fin - desde);
}
/** Dónde queda el cuerpo a la altura `r`. Entra centro y medio ancho del dibujo; sale centro, ensanche y cuánto mandó la prenda. */
export function moldear(id, r, centro, medio, enSalida = 0, vaiven = centro) {
  const g = PUESTOS[id]; if (!g.forma) return [centro, 1, 0];
  if (g.sale && r < g.sale[0]) { const aire = .08 + (g.sale[0] - r) * .6; return [Math.max(-aire, Math.min(aire, centro - enSalida)) + vaiven * g.flex, medio ? Math.min(1, g.sale[1] / medio) : 1, 1]; }
  const [t, w] = enForma(g.forma, r); return [entre(centro, vaiven * g.flex, w), medio > .05 ? entre(1, Math.min(2.2, Math.max(.3, t / medio)), w) : 1, w];
}

// El borde de la llama en cada cuadro, leído del propio dibujo. Se mide una sola vez.
const bordes = new Map(), PASO = .025, ALTO = -3.6, FILAS = 200;
let regla, aparte;
function bordeDe(clave, dibujar, W, H, cx, cy, d) {
  if (bordes.has(clave)) return bordes.get(clave);
  regla ||= document.createElement("canvas").getContext("2d", { willReadFrequently: true }); if (!regla) return null;
  regla.canvas.width = W; regla.canvas.height = H; dibujar(regla, 0, 0, 1);
  let a; try { a = regla.getImageData(0, 0, W, H).data; } catch { return null; }
  const b = new Float32Array(FILAS * 2), lleno = (x, y) => x >= 0 && x < W && a[(y * W + x) * 4 + 3] > 200;
  for (const sentido of [-1, 1]) {
    let x = cx;
    for (let n = Math.round(-ALTO / PASO) + (sentido > 0 ? 1 : 0); n >= 0 && n < FILAS; n += sentido) {
      const y = Math.round(cy + (ALTO + n * PASO) * d); if (y < 0 || y >= H) break;
      let p = Math.round(x); for (let k = 0; k < d * .7 && !lleno(p, y); k++) p = Math.round(x) + (k % 2 ? -1 : 1) * (k >> 1);
      if (!lleno(p, y)) { if (sentido < 0) for (let m = n; m >= 0; m--) b[m * 2] = b[(n + 1) * 2]; break; }
      let i = p, j = p; while (lleno(i - 1, y)) i--; while (lleno(j + 1, y)) j++;
      x = (i + j) / 2; b[n * 2] = (x - cx) / d; b[n * 2 + 1] = (j - i + 1) / 2 / d;
    }
  }
  const p = (Math.round(cy) * W + Math.round(cx + (leer(b, 0, 0) - leer(b, 0, 1) * .93) * d)) * 4; b.color = `${a[p]},${a[p + 1]},${a[p + 2]}`;
  // El vaivén de la tela: el centro promediado, para que un pico de la llama no la corte.
  b.vaiven = Float32Array.from({ length: FILAS }, (_, n) => { let t = 0, k = 0; for (let m = Math.max(0, n - 16); m <= Math.min(FILAS - 1, n + 16); m++) { t += b[m * 2]; k++; } return t / k; });
  bordes.set(clave, b); return b;
}
const correr = (b, r) => b.vaiven[Math.min(FILAS - 1, Math.max(0, Math.round((r - ALTO) / PASO)))];
const leer = (b, r, c) => { const h = Math.min(FILAS - 1.001, Math.max(0, (r - ALTO) / PASO)), n = Math.floor(h); return entre(b[n * 2 + c], b[n * 2 + 2 + c], h - n); };

/**
 * Dibuja a Rafi vestido. `dibujar(ctx, x, y, escala)` pinta el cuadro `i` de `nombre` sin ropa.
 * `margen` corre el dibujo dentro del lienzo y `esc` lo agranda. Devuelve false si falta algo.
 */
export function dibujarVestido(ctx, arte, id, nombre, i, dibujar, { margen = [0, 0], esc = 1 } = {}) {
  const c = caraDe(nombre); if (!es(id) || !c || !arte?.frente.naturalWidth || (arte.atras && !arte.atras.naturalWidth)) return false;
  const g = PUESTOS[id], [W, H] = medidaDe(nombre), m = i % 72 * 3, k = .00211 * c[2], x = c[0] + MOVER[m] * k, y = c[1] + MOVER[m + 1] * k, giro = MOVER[m + 2] / 10 * Math.PI / 180, punta = c[3];
  const { width: AN, height: AL } = ctx.canvas, d = c[2] * esc, X = margen[0] + x * esc, Y = margen[1] + y * esc, b = g.forma ? bordeDe(`${nombre}/${i % 72}`, dibujar, W, H, x, y, c[2]) : null;
  const capa = (img) => {
    const lado = LADO * d; let de = img, dx = 0;
    if (g.flex && b) {
      // La tela se corre fila por fila con la llama, en un lienzo aparte para que no se noten las uniones.
      const [, , tela] = aparte, alto = Math.ceil(lado), aire = Math.ceil(d * .6); tela.canvas.width = alto + aire * 2; tela.canvas.height = alto; dx = aire;
      for (let n = 0; n < alto; n++) tela.drawImage(img, 0, n / alto * img.naturalHeight, img.naturalWidth, img.naturalHeight / alto, aire + correr(b, Math.max(-1.1, (n + .5) / d - OY)) * g.flex * d, n, lado, 1);
      de = tela.canvas;
    }
    ctx.save(); ctx.translate(X, Y); ctx.rotate(giro);
    if (de === img) ctx.drawImage(img, -OX * d, -OY * d, lado, lado); else ctx.drawImage(de, -OX * d - dx, -OY * d); ctx.restore();
  };
  if (b) aparte ||= [0, 1, 2, 3].map(() => document.createElement("canvas").getContext("2d"));
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, AN, AL);
  if (!b) { if (arte.atras) capa(arte.atras); dibujar(ctx, margen[0], margen[1], esc); }
  else {
    const [liso, moldeado, , lados] = aparte, w = Math.ceil(W * esc), h = Math.ceil(H * esc);
    liso.canvas.width = w; liso.canvas.height = h; dibujar(liso, 0, 0, esc);
    for (const x of [moldeado, lados]) { x.canvas.width = AN; x.canvas.height = AL; }
    const enSalida = g.sale ? leer(b, alturaDe(id, g.sale[0], punta), 0) : 0, seno = Math.sin(giro);
    for (let n = 0; n < AL; n += 2) for (const boca of g.bocas && (n + 1 - Y) / d < g.sale[0] ? g.bocas : [null]) {
      const r = (n + 1 - Y) / d, baja = (q) => boca ? g.sale[0] + (q - g.sale[0]) / boca[2] : q, r0 = alturaDe(id, baja(r), punta), sy = r0 * d + y * esc, paso = Math.abs(alturaDe(id, baja(r + 2 / d), punta) - r0) * d; if (sy < 0 || sy >= h) continue;
      const apaga = g.tapa === undefined ? 1 : Math.min(1, Math.max(0, 1 - (g.tapa - r) / .45)); if (!apaga) continue;
      const centro = leer(b, r0, 0), medio = leer(b, r0, 1), molde = moldear(id, r, centro, medio, enSalida, correr(b, Math.max(-1.1, r)));
      const manda = molde[2], lugar = boca ? boca[0] + molde[0] * .5 : molde[0], an = boca && medio ? Math.min(1, boca[1] / medio) : molde[1];
      // Solo se ensancha el cuerpo. El resplandor de los costados se corre con el borde, sin estirarse.
      const de = Math.max(0, sy - paso / 2), alto = Math.max(.5, Math.min(paso, h - de)), cx = X + (lugar - r * seno * manda) * d, fx = (x + centro * c[2]) * esc, m0 = Math.min(medio * d + .11 * d, fx - 1, w - fx - 1), m1 = m0 * an;
      // Donde manda la prenda, el resplandor lo rehace la sombra de abajo. En el resto queda el del dibujo, con sus chispas.
      const arriba = g.sale && r < g.sale[0], aire = arriba ? Math.min(1, Math.max(0, (g.sale[0] - .45 - r) / .6)) * .6 : 1 - manda;
      if (aire > .02) {
        const x = arriba ? lados : moldeado; x.globalAlpha = aire * apaga;
        if (m0 < 3 * esc) x.drawImage(liso.canvas, 0, de, w, alto, cx - fx, n, w, 2);
        else { x.drawImage(liso.canvas, 0, de, fx - m0, alto, cx - m1 - fx + m0, n, fx - m0, 2); x.drawImage(liso.canvas, fx + m0, de, w - fx - m0, alto, cx + m1, n, w - fx - m0, 2); }
      }
      if (m0 < 3 * esc) continue;
      moldeado.globalAlpha = apaga; moldeado.drawImage(liso.canvas, fx - m0, de, m0 * 2, alto, cx - m1, n, m1 * 2, 2);
    }
    if (g.dentro) { moldeado.globalAlpha = 1; moldeado.globalCompositeOperation = "destination-in"; moldeado.translate(X, Y); moldeado.rotate(giro); moldeado.drawImage(arte.atras, -OX * d, -OY * d, LADO * d, LADO * d); moldeado.setTransform(1, 0, 0, 1, 0, 0); moldeado.globalCompositeOperation = "source-over"; }
    ctx.save(); if (!g.dentro) { ctx.shadowColor = `rgba(${b.color},.55)`; ctx.shadowBlur = d * .55; ctx.shadowOffsetX = AN * 2; ctx.drawImage(moldeado.canvas, -AN * 2, 0); } ctx.restore(); if (!g.dentro) ctx.drawImage(lados.canvas, 0, 0);
    if (arte.atras) capa(arte.atras); ctx.drawImage(moldeado.canvas, 0, 0);
  }
  capa(arte.frente); return true;
}

/** El lugar de la ropa sobre un dibujo quieto de Rafi. Va justo después de su `<img>`; lo pinta `vestidos.js`. */
export function puestoEn(id, nombre) {
  if (!es(id) || !caraDe(nombre)) return "";
  const [W, H] = medidaDe(nombre), e = nombre.startsWith("chico-") ? 2 : 1.5;
  return `<canvas class="rg-puesto" data-puesto="${id}" data-dibujo="${nombre}" width="${W * 1.5 * e}" height="${H * 1.5 * e}" aria-hidden="true"></canvas>`;
}

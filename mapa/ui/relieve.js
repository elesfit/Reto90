/* El acabado de los objetos que acompañan a Rafi, todo en 2D y por código: cada pieza que dibujan las escenas recibe, del lado
   contrario a la luz, una sombra de borde duro (como un dibujo animado) y, del lado de la luz, un brillo que sigue su contorno.
   La luz viene siempre de arriba a la izquierda de la pantalla: cuando algo gira, la sombra le corre por encima.
   Recetas tomadas de los estilos 136 y 625 de github.com/petergpt/cpp-3d-styles (MIT). Solo la idea: no se copió código. */
const LUZ = [-.55, -.835], TRAZA = ["moveTo", "lineTo", "quadraticCurveTo", "bezierCurveTo", "arc", "ellipse", "rect", "roundRect", "closePath"];
let apagado = 0;
/** Lo que pasa adentro queda sin acabado: Rafi, sus brasas, los destellos y los fondos. */
export function liso(pinta) { apagado++; try { return pinta(); } finally { apagado--; } }
/** Algo mullido, hecho de bolitas que se pisan (nubes, humo): un solo bulto, con la sombra abajo a la derecha. `traza` dibuja el contorno. */
export function bulto(c, color, oscuro, d, traza) {
  liso(() => { c.save(); c.fillStyle = oscuro; c.beginPath(); traza(); c.fill(); c.clip(); c.translate(LUZ[0] * d, LUZ[1] * d); c.fillStyle = color; c.beginPath(); traza(); c.fill(); c.restore(); });
}
/** Cuánto brilla cada color: lo oscuro refleja menos. */
const reflejo = (color) => { const n = /^#[0-9a-f]{6}$/i.test(color) ? parseInt(color.slice(1), 16) : 0x808080; return .14 + .3 * ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255 + (n >> 16 > 150 ? .08 : 0); };

export function conRelieve(c) {
  if (typeof Path2D !== "function" || !c.getTransform) return c;
  const llena = c.fill.bind(c), traza = c.stroke.bind(c), empieza = c.beginPath.bind(c); let P = null, caja = null;
  const punto = (x, y, rx = 0, ry = rx) => { if (x - rx < caja[0]) caja[0] = x - rx; if (y - ry < caja[1]) caja[1] = y - ry; if (x + rx > caja[2]) caja[2] = x + rx; if (y + ry > caja[3]) caja[3] = y + ry; };
  c.beginPath = () => { empieza(); P = apagado ? null : new Path2D(); caja = [9, 9, -9, -9]; };
  for (const k of TRAZA) { const de = c[k]?.bind(c); if (de) c[k] = (...n) => { de(...n); if (!P) return; P[k](...n); if (k === "arc") punto(n[0], n[1], n[2]); else if (k === "ellipse") punto(n[0], n[1], n[2], n[3]); else if (k === "rect" || k === "roundRect") { punto(n[0], n[1]); punto(n[0] + n[2], n[1] + n[3]); } else for (let i = 0; i + 1 < n.length; i += 2) punto(n[i], n[i + 1]); }; }
  // Hacia dónde queda la luz para algo que puede estar girado, espejado o estirado.
  const luz = () => { const { a, b, c: x, d } = c.getTransform(), e = a * d - b * x || 1, s = Math.sqrt(Math.abs(e)); return [(d * LUZ[0] - x * LUZ[1]) / e * s, (a * LUZ[1] - b * LUZ[0]) / e * s]; };
  const corre = (x, y) => { const q = new Path2D(); q.addPath(P, { a: 1, b: 0, c: 0, d: 1, e: x, f: y }); return q; };
  const fuera = (q) => { const g = new Path2D(); g.rect(caja[0] - .3, caja[1] - .3, caja[2] - caja[0] + .6, caja[3] - caja[1] + .6); g.addPath(q); return g; };
  c.fill = (...n) => {
    llena(...n); if (n.length || !P || apagado) return; const m = Math.min(caja[2] - caja[0], caja[3] - caja[1]); if (!(m > .03)) return;
    const [x, y] = luz(), d = Math.min(.045, m * .2), k = reflejo(c.fillStyle); c.save(); c.clip(P);
    c.fillStyle = "rgba(20,4,16,.3)"; llena(fuera(corre(x * d, y * d)), "evenodd");
    if (m > .05) { c.clip(corre(-x * d * .42, -y * d * .42)); c.fillStyle = `rgba(255,255,255,${k})`; llena(fuera(corre(-x * d * .8, -y * d * .8)), "evenodd"); }
    c.restore();
  };
  c.stroke = (...n) => {
    traza(...n); const g = c.lineWidth; if (n.length || !P || apagado || g < .014) return;
    const [x, y] = luz(), k = reflejo(c.strokeStyle); c.save(); c.translate(x * g * .2, y * g * .2); c.lineWidth = g * .26; c.strokeStyle = `rgba(255,255,255,${k})`; traza(P); c.restore();
  };
  return c;
}

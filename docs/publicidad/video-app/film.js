// Reto ELESFIT 90, presentación de la app. Función pura del tiempo; u = pulsos (ver docs/shotlist.md).
import * as M from './lib/motion.js';
import * as G from './lib/gl.js';
import { celular } from './sets/celular.js';
const { W, H, E, prog, lerp, clamp, spring, springU, SPRING, font, layout } = M;
const ENT = 7, PES = 14, PAS = 21, RAC = 27, LUG = 34, FIN = 39, P = 0.5;
let CEL;
const HITS = [
  [0, '90 días', 'impact'], ...Array.from({ length: 9 }, (_, i) => [0.4 + i * 0.55, 'semana ' + (i + 1), 'tok', { pitch: ['A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'][i], gain: 0.16 }]), [5.6, 'hoy', 'bell', { pitch: 'A5' }],
  [ENT, 'Tu entrenamiento', 'impact', { gain: 0.45 }], [12, 'serie lista', 'thud', { gain: 0.5 }],
  [PES, 'Tus pesos', 'impact', { gain: 0.45 }], ...Array.from({ length: 10 }, (_, i) => [15.2 + i * 0.4, 'kg ' + (41 + i), 'tick', { gain: 0.3 }]), [19.2, '50 kg', 'thud', { gain: 0.45 }],
  [PAS, 'Tus pasos', 'impact', { gain: 0.45 }], [25, 'bolita llega', 'pop', { pitch: 'E6' }],
  [RAC, 'Tu racha', 'impact', { gain: 0.45 }], [29, 'racha 7', 'pop', { pitch: 'A5' }], [31, 'racha 14', 'pop', { pitch: 'E6' }], [32, 'racha 17', 'bell', { pitch: 'A5' }],
  [LUG, 'Todo en un lugar', 'whoosh', { len: 1 }], [FIN, 'cierre', 'impact'], [FIN + 2, 'dirección', 'pop', { pitch: 'A5' }],
];
const res = (u, u0, c) => spring((u - u0) * P, c);
const mez = (a, b, p) => a.map((v, i) => lerp(v, b[i], p));

// Palabras que suben desde un corte, una por vez
function titulo(ctx, u, palabras, u0, u1, y, tam = 168) {
  ctx.font = font(tam, 700, 'Display'); tam = Math.min(tam, (tam * 930) / (palabras.reduce((a, q) => a + ctx.measureText(q[0]).width, 0) + tam * 0.23 * (palabras.length - 1)));
  const f = font(tam, 700, 'Display'), sale = E.inCubic(prog(u, u1 - 0.45, u1));
  ctx.font = f; const esp = tam * 0.23, an = palabras.map((p) => ctx.measureText(p[0]).width); let x = (W - an.reduce((a, b) => a + b, 0) - esp * (an.length - 1)) / 2;
  palabras.forEach(([p, du, c], i) => {
    const k = u0 + du <= 0 ? 1 : E.outQuint(prog(u, u0 + du - 0.12, u0 + du + 0.7));
    if (k > 0 && sale < 1) { ctx.save(); ctx.beginPath(); ctx.rect(0, y - tam * 1.18, W, tam * 1.5); ctx.clip(); ctx.font = f; ctx.fillStyle = c ?? '#fff'; ctx.shadowColor = '#000c'; ctx.shadowBlur = 40; ctx.fillText(p, x, y + (1 - k) * tam * 1.6 - sale * tam * 1.7); ctx.restore(); }
    x += an[i] + esp;
  });
}

function toma(u) {
  if (u < ENT) {
    const p = E.inOutSine(prog(u, -1, ENT + 0.5));
    return { modo: 'a', fov: 44, ojo: mez([-2.9, -3.0, 0.75], [1.9, -4.3, 2.3], p), mira: mez([-0.9, 0.1, 0.1], [0.12, 0.05, 0.1], p),
      dia: (i, k, n) => (k === 'now' ? res(u, 5.6, { stiffness: 210, damping: 11 }) : res(u, -0.6 + (i / n) * 5.4, { stiffness: 230, damping: 13 })) };
  }
  if (u < PES) {
    // El atleta se levanta, hace una repetición y al subir se aprieta «Serie 1 lista»
    const v = u - ENT, p = E.inOutSine(prog(v, -1, 8)), q = E.inOutCubic(prog(v, 3.2, 5));
    const rep = v < 2.4 ? E.inOutSine(prog(v, 0.8, 2.4)) : 1 - E.inOutSine(prog(v, 2.5, 4));
    return { modo: 'e', fov: 44, ojo: mez(mez([-3.0, -5.6, 1.9], [0.2, -6.4, 2.5], p), [0.9, -9.3, 5.4], q), mira: mez([0, 0.38, 1.75], [0, -0.75, 1.15], q), kg: 40, regla: 0.02, pose: rep * 3, atleta: res(u, ENT - 0.7, { stiffness: 120, damping: 12 }), boton: 1 - 0.85 * M.bump(v, 5, 0.42) };
  }
  if (u < PAS) {
    const v = u - PES, p = E.inOutSine(prog(v, -1, 8)), kg = 40 + E.inOutSine(prog(v, 1, 5.2)) * 10;
    return { modo: 'd', fov: 40, ojo: mez([-1.9, -5.4, 1.5], [1.5, -5.7, 2.6], p), mira: mez([0, -1.6, 0.42], [0, -1.6, 0.35], p), kg, regla: res(u, PES - 0.6, { stiffness: 130, damping: 11 }), pose: 0, atleta: 0, boton: 1 };
  }
  if (u < RAC) {
    const v = u - PAS, p = E.inOutSine(prog(v, -1.5, 7));
    return { modo: 'b', fov: 46, ojo: mez([-2.9, -4.2, 1.2], [1.6, -6.4, 3.0], p), mira: [lerp(-1.0, 0.42, E.inOutSine(prog(v, -0.6, 3.6))), -0.15, 0.74], curva: Math.max(0.02, E.inOutSine(prog(v, -0.8, 4))), alza: res(u, PAS - 0.7, { stiffness: 90, damping: 11 }) };
  }
  if (u < LUG) {
    const v = u - RAC, p = E.inOutSine(prog(v, -1, 8)), dias = v < 2 ? 1 + Math.floor(prog(v, 0.2, 2) * 6) : v < 4 ? 7 + Math.floor(prog(v, 2, 4) * 7) : 14 + Math.min(3, Math.floor(prog(v, 4, 5) * 3));
    const etapa = dias >= 14 ? 2 : dias >= 7 ? 1 : 0, salto = [0, 2, 4][etapa];
    return { modo: 'c', fov: 44, ojo: mez([2.6, -4.6, 2.2], [-0.7, -6.3, 3.6], p), mira: mez([0.6, 0.7, 1.0], [0.12, 0.8, 0.95], p), dias, etapa, raf: [0.8, 0.92, 1.06][etapa] * lerp(etapa ? 0.72 : 0.2, 1, res(u, RAC + salto - (etapa ? 0 : 0.6), { stiffness: 260, damping: 11 })) };
  }
  const p = E.inOutCubic(prog(u, LUG - 1.2, FIN - 0.6)), q = prog(u, FIN, 46);
  const z = Math.exp(lerp(Math.log(2.6), Math.log(22.5), p)) + q * 1.2, inc = lerp(1.0, 0.16, p);   // la distancia crece en escala logarítmica
  const mira = mez([0.15, 1.95, 0], [0, 1.42, 0], p);
  return { modo: 'a', plato: true, fov: 36, mira, ojo: [mira[0] + lerp(-1.2, 1.4, p) * (1 - q * 0.5), mira[1] - z * Math.sin(inc), z * Math.cos(inc)], arriba: [lerp(0.25, 0.04, p), 1, 0], dia: () => 1, escala: lerp(0.8, 0.45, p) };
}

M.film({
  fonts: [font(100, 700, 'Display'), font(40, 600, 'UI'), font(40, 600, 'Teko')], images: { a: 'assets/a.png', b: 'assets/b.png', c: 'assets/c.png', d: 'assets/d.png', e: 'assets/e.png', lleno: 'assets/d-lleno.png', ...Object.fromEntries(Array.from({ length: 18 }, (_, i) => ['f' + i, `assets/pose-${String(i).padStart(2, '0')}.jpg`])), r1: 'assets/dia-1.svg', r7: 'assets/dia-7.svg', r14: 'assets/dia-14.svg' }, hits: HITS, samples: (t) => { const u = M.U(t); if ((u > ENT + 3.3 && u < ENT + 4.9) || (u > LUG + 0.2 && u < LUG + 2.6)) return 9; return [ENT, PES, PAS, RAC, LUG].some((c) => u >= c - 0.1 && u < c + 1.2) || (u > LUG && u < LUG + 4) || (u > 28.9 && u < 29.6) || (u > 30.9 && u < 31.6) ? 4 : 2; },
  async init(_, IMG) { await G.initGL({ font: 'fonts/display.ttf', exposure: 1.05 }); CEL = await celular(IMG, await (await fetch('assets/g.json')).json(), await (await fetch('assets/g2.json')).json()); },
  draw(ctx, u, t) { M.fill(ctx, '#000'); G.renderSet(ctx, CEL, t, u, toma(u)); },
  post(ctx, u) {
    // Profundidad de campo: lo lejano (arriba) y lo muy cercano (abajo) se desenfocan
    const cerca = u >= ENT && u < PES ? 0.3 : u < LUG ? 1 : 0.6 - 0.6 * E.inOutCubic(prog(u, LUG, FIN - 1.5));
    if (cerca > 0.02) {
      const c = new OffscreenCanvas(W, H), x = c.getContext('2d'); x.filter = `blur(${11 * cerca}px)`; x.drawImage(ctx.canvas, 0, 0); x.filter = 'none';
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0.2, '#000'); g.addColorStop(0.42, '#0000'); g.addColorStop(0.74, '#0000'); g.addColorStop(0.95, '#000'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, W, H); ctx.drawImage(c, 0, 0);
    }
    const s = ctx.createLinearGradient(0, 0, 0, 760); const os = u < LUG ? 1 : 1 - 0.45 * prog(u, LUG + 2, FIN); s.addColorStop(0, `rgba(0,0,0,${0.93 * os})`); s.addColorStop(0.55, `rgba(0,0,0,${0.7 * os})`); s.addColorStop(1, '#0000'); ctx.fillStyle = s; ctx.fillRect(0, 0, W, 760);
    if (u < FIN) { ctx.save(); ctx.shadowColor = '#000'; ctx.shadowBlur = 24; M.text(ctx, 'Datos de ejemplo', W / 2, 500, font(32, 600, 'UI'), '#b4b4b4', 'center'); ctx.restore(); }
    titulo(ctx, u, [['90', -1], ['días.', 0.5]], 0, ENT, 430, 210);
    titulo(ctx, u, [['Tu', 0], ['entrenamiento.', 0.5]], ENT, PES, 430, 210);
    titulo(ctx, u, [['Tus', 0], ['pesos.', 0.5]], PES, PAS, 430, 210);
    titulo(ctx, u, [['Tu', 0], ['racha.', 0.5]], RAC, LUG, 430, 210);
    titulo(ctx, u, [['Tus', 0], ['pasos.', 0.5]], PAS, RAC, 430, 210);
    titulo(ctx, u, [['Todo', 0], ['en', 0.5], ['un', 0.75], ['lugar.', 1]], LUG, FIN, 420, 170);
    titulo(ctx, u, [['Reto', 0], ['ELESFIT', 0.25], ['90', 0.5, '#E6454D']], FIN, 99, 350, 170);
    const k = E.outQuint(prog(u, FIN + 1, FIN + 1.8)); if (k > 0) { ctx.save(); ctx.globalAlpha = k; M.text(ctx, 'Empieza el 1 de febrero', W / 2, 432 + (1 - k) * 30, font(46, 600, 'UI'), '#d0d0d0', 'center'); ctx.restore(); }
    const k2 = E.outQuint(prog(u, FIN + 2, FIN + 2.8)); if (k2 > 0) { ctx.save(); ctx.globalAlpha = k2; ctx.shadowColor = '#000'; ctx.shadowBlur = 50; M.text(ctx, 'elesfit.com.ar/Reto90', W / 2, 508 + (1 - k2) * 30, font(54, 600, 'UI'), '#fff', 'center'); ctx.restore(); }
  },
});

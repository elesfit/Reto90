// Rafi con fuego vivo: 72 cuadros a 24 por segundo (bucle de 3 s). Sin dependencias.
// capasRafi(seg, {cara, llama, apagado}) devuelve los trazos y transformaciones de ese instante.
// Este módulo se importa solo para el inicio. El JSON y el shader provienen del paquete aprobado.
const F = await fetch(new URL("./rafi-fuego.json", import.meta.url)).then(r => r.json());
const TAU2 = Math.PI * 2, DUR = F.cuadros.length / F.fps;
// etapa de la racha: baja la llama sin tocar la cara
const bajar = (d, k) => k === 1 ? d : d.replace(/(-?\d+) (-?\d+)/g, (_, x, y) => `${x} ${y < 1000 ? Math.round(1000 - (1000 - y) * k) : y}`);
// punta de la llama en cada cuadro, suavizada: de ahi sale la luz
const PUNTAS = (() => {
  const p = F.cuadros.map(c => { let m = [1023, 9999]; for (const s of c[0].split('Z')) { if (s.length < 400) continue; for (const [, x, y] of s.matchAll(/(-?\d+) (-?\d+)/g)) if (+y < m[1]) m = [+x, +y]; } return m; }), n = p.length;
  return p.map((_, i) => { let x = 0, y = 0, w = 0; for (let k = -4; k <= 4; k++) { const g = 5 - Math.abs(k), q = p[(i + k + n) % n]; x += q[0] * g; y += q[1] * g; w += g; } return [x / w, y / w]; });
})();
// brasas: puntos encendidos que salen de la llama, suben con el aire y se apagan. Mismo bucle que la llama.
const BRASAS = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); r();
  return [...Array(26)].map((_, i) => ({ v: i % 3 ? 1 : 2, f: r(), x: (r() * 2 - 1), y: r(), sube: 560 + 520 * r(), ola: 26 + 50 * r(), fase: r() * 6.28, giros: 1 + Math.floor(r() * 2), r: 9 + 13 * r() * r() + (i % 5 === 0 ? 8 : 0) })); })();
function brasas(u, llama) {
  const n = Math.round(6 + 20 * Math.max(0, (llama - 0.4) / 0.6));
  return BRASAS.slice(0, n).map(b => {
    const k = (u / DUR * b.v + b.f) % 1, y0 = 1000 - (520 * b.y) * llama, w = 430 - 300 * b.y;
    const viva = Math.min(1, k * 8) * Math.pow(1 - k, 0.8), chispa = 0.82 + 0.18 * Math.sin(TAU2 * k * 5 + b.fase);
    return { x: Math.round(1023 + b.x * w * (1 + 0.35 * k) + b.ola * Math.sin(TAU2 * k * b.giros + b.fase) * (0.3 + k)), y: Math.round(y0 - b.sube * (0.45 + 0.55 * llama) * Math.pow(k, 0.85)),
      r: +(b.r * (1 - 0.55 * k)).toFixed(1), color: k < 0.3 ? '#FFD6CF' : k < 0.6 ? '#FF9C9C' : k < 0.82 ? '#E6454D' : '#A13036', opacidad: +(viva * chispa).toFixed(2) };
  });
}
export function capasRafi(seg, { cara = 'calma', llama = 1 } = {}) {
  const u = ((seg % DUR) + DUR) % DUR, c = F.cuadros[Math.floor(u * F.fps + 1e-6) % F.cuadros.length], a = TAU2 * u / DUR;
  // rebote: sube, cae y se aplasta; la cara llega un poco despues
  const b = Math.sin(a * 2 - 0.5) + 0.35 * Math.sin(a * 3 + 1), b2 = Math.sin(a * 2 - 1.2) + 0.35 * Math.sin(a * 3 + 0.4), v = Math.cos(a * 2 - 0.5);
  const gx = 20 * Math.sin(a - 0.4) + 10 * Math.sin(a * 3), n = x => x.toFixed(3);
  // luz: crece cuando la llama crece, con un titileo suave (nunca parpadeo brusco)
  const [px, py0] = PUNTAS[Math.floor(u * F.fps + 1e-6) % F.cuadros.length], py = py0 < 1000 ? 1000 - (1000 - py0) * llama : py0;
  const fuerza = (0.72 + 0.28 * llama) * (0.84 + 0.26 * (640 - py0) / 400 + 0.05 * Math.sin(a * 7) + 0.03 * Math.sin(a * 11 + 1));
  return {
    luzAmbiente: { cx: 1023, cy: Math.round(1180 - 130 * llama), r: Math.round(1010 * (0.9 + 0.1 * fuerza)), opacidad: +(Math.max(0, Math.min(1, 0.55 + 1.7 * (fuerza - 0.86)))).toFixed(3) },
    luzPunta: { cx: Math.round(px), cy: Math.round(py + 130), r: Math.round(520 * (0.85 + 0.12 * fuerza)), opacidad: +Math.max(0, Math.min(1, 0.5 + 1.5 * (fuerza - 0.86))).toFixed(3) },
    capucha: F.capucha, caraPath: F.cara, brasas: brasas(u, llama), fuegoMedio: bajar(c[4], llama), fuegoCentro: bajar(c[5], llama),
    borde: +(1.15 * fuerza).toFixed(3),
    calor: +Math.min(0.5, 0.12 * fuerza).toFixed(3),
    contorno: bajar(c[0], llama), llama: bajar(c[1], llama), sombra: bajar(c[2], llama), luz: bajar(c[3], llama), expresion: F.expresiones[cara],
    cuerpo: `translate(${n(1023 + 10 * Math.sin(a + 0.5))} ${n(1735 - 26 * b)}) rotate(${n(2.2 * Math.sin(a - 0.2))}) scale(${n(1 - 0.028 * v)} ${n(1 + 0.034 * v)}) translate(-1023 -1735)`,
    rasgos: `translate(${n(gx)} ${n(-9 * (b2 - b) - 8 * b2)})`
  };
}

// Reto ELESFIT 90 · medio animado. Pure function of time: window.seek(t) paints frame t.
// Timing in beats (u, 120 bpm → 2 u per second). Plan: docs/shotlist.md.
import * as M from './lib/motion.js';

const { W, H, E, prog, lerp, clamp, springU, SPRING, wobble, font, layout, glyph, text, fill, cover, rrect, shake } = M;

const C = { bg: '#000000', ink: '#FFFFFF', red: '#E6454D', mute: '#8A8A8A', card: '#121212', line: '#2A2A2A' };
const DISPLAY = 'Display', UI = 'UI';
// Brand safe zone for this Reel: y 250..1440, right 230 px free.
const S = { x: 72, y: 250, r: 850, b: 1440 };
S.w = S.r - S.x; S.cx = S.x + S.w / 2;

const D = (size) => font(size, 700, DISPLAY);
const Ui = (size, w = 600) => font(size, w, UI);

// Scene starts (u)
const T = { logo: 0, fecha: 5.4, semana: 15.4, fases: 27, app: 35.4, gana: 50, gratis: 60, precio: 64.6, end: 76.2 };

const HITS = [
  [0, 'logo', 'impact'],
  [1.2, 'reto elesfit 90', 'tick'],
  [5.6, 'lunes', 'thud'], [6.4, '1 de', 'pop', { pitch: 'A5' }], [7.2, 'febrero', 'impact'],
  [11.6, 'whip foto', 'whoosh', { len: 0.4 }], [12.4, 'todos el mismo dia', 'thud'],
  [15.6, '3', 'impact'], [17.2, 'lun', 'pop', { pitch: 'E5' }], [17.8, 'mie', 'pop', { pitch: 'A5' }], [18.4, 'vie', 'pop', { pitch: 'C6' }],
  [19.4, '45-60', 'tick'], [21.8, 'split', 'whoosh', { len: 0.5 }],
  [27.4, 'base', 'thud'], [28.4, 'construccion', 'thud'], [29.4, 'intensidad', 'impact'], [34.4, 'zoom', 'whoosh', { len: 0.5 }],
  [35.6, 'celular', 'thud'], [40.6, 'entrenar', 'whoosh', { len: 0.3 }], [45.2, 'check-in', 'whoosh', { len: 0.3 }],
  [53.2, 'tachado', 'whoosh', { len: 0.3 }], [55, 'gana quien cumple', 'impact'],
  [60.4, 'gratis', 'impact'],
  [64.8, '5 de enero', 'thud'], [67, 'tachado precio', 'whoosh', { len: 0.25 }], [67.6, '$30.000', 'impact'], [69, 'cupos', 'tick'],
];

// ------------------------------------------------------------ helpers
// Words drop in with a spring, one after the other. Returns nothing; draws at baseline y.
function dropWord(ctx, str, x, y, size, color, u, u0, { align = 'left', track = 0 } = {}) {
  const f = D(size), L = layout(ctx, str, f, track);
  const x0 = align === 'center' ? x - L.width / 2 : x;
  L.glyphs.forEach((g, j) => {
    const k = springU(u, u0 + j * 0.035, SPRING.bouncy);
    if (k <= 0.001) return;
    glyph(ctx, g.ch, x0 + g.cx, y + (1 - k) * 180, f, color, 1, clamp(k, 0, 1.2));
  });
  return L.width;
}
// Masked rise: the word comes up from behind its own baseline.
function riseWord(ctx, str, x, y, size, color, u, u0, { align = 'left', dur = 0.7 } = {}) {
  const f = D(size), L = layout(ctx, str, f, 0);
  const p = E.outQuint(prog(u, u0, u0 + dur));
  if (p <= 0) return L.width;
  const x0 = align === 'center' ? x - L.width / 2 : x;
  ctx.save(); ctx.beginPath(); ctx.rect(0, y - L.asc - 20, W, L.asc + L.desc + 40); ctx.clip();
  text(ctx, str, x0, y + (1 - p) * (L.asc + 40), f, color);
  ctx.restore();
  return L.width;
}
function strike(ctx, x, y, w, p, color = C.red, th = 14) {
  if (p <= 0) return;
  ctx.fillStyle = color; ctx.fillRect(x - 10, y - th / 2, (w + 20) * p, th);
}
function arrow(ctx, x, y, len, th, color) {
  ctx.save(); ctx.fillStyle = color; ctx.beginPath();
  const hd = th * 2.6;
  ctx.moveTo(x, y - th / 2); ctx.lineTo(x + len - hd, y - th / 2); ctx.lineTo(x + len - hd, y - hd * 0.6);
  ctx.lineTo(x + len, y); ctx.lineTo(x + len - hd, y + hd * 0.6); ctx.lineTo(x + len - hd, y + th / 2); ctx.lineTo(x, y + th / 2);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function check(ctx, cx, cy, s, p, color) {
  if (p <= 0) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const a = [cx - s * 0.32, cy + s * 0.02], b = [cx - s * 0.08, cy + s * 0.26], c = [cx + s * 0.34, cy - s * 0.24];
  const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), d = (l1 + l2) * p;
  ctx.beginPath(); ctx.moveTo(...a);
  if (d <= l1) ctx.lineTo(a[0] + (b[0] - a[0]) * d / l1, a[1] + (b[1] - a[1]) * d / l1);
  else { ctx.lineTo(...b); const q = (d - l1) / l2; ctx.lineTo(b[0] + (c[0] - b[0]) * q, b[1] + (c[1] - b[1]) * q); }
  ctx.stroke(); ctx.restore();
}
const kicker = (ctx, str, x, y, color = C.mute, size = 34) => text(ctx, str.toUpperCase(), x, y, Ui(size, 600), color, 'left', size * 0.16);

// ------------------------------------------------------------ 1 · logo   (u 0..5.4)
function sLogo(ctx, u, I) {
  const out = E.inBack(prog(u, 4.7, 5.4), 1.6);
  const k = springU(u, -0.15, SPRING.bouncy);
  const lw = 560, lh = lw * I.logo.height / I.logo.width;
  const y = 470 + (1 - k) * 700 - out * 1300;
  const sq = 0.05 * wobble(u * 0.5 - 0.35, 2.2, 6);
  ctx.save(); ctx.translate(S.cx, y + lh); ctx.scale(1 + sq, 1 - sq); ctx.translate(-S.cx, -(y + lh));
  ctx.drawImage(I.logo, S.cx - lw / 2, y, lw, lh);
  ctx.restore();
  const ty = 1170 - out * 1300;
  const f = D(118), L = layout(ctx, 'RETO ELESFIT 90', f, 2);
  L.glyphs.forEach((g, j) => {
    const p = E.outBack(prog(u, 1.0 + j * 0.06, 1.5 + j * 0.06), 1.8);
    if (p <= 0) return;
    glyph(ctx, g.ch, S.cx - L.width / 2 + g.cx, ty + (1 - p) * 60, f, j >= 13 ? C.red : C.ink, 1, p);
  });
}

// ------------------------------------------------------------ 2 · fecha   (u 5.4..15.4)
function sFecha(ctx, u, I) {
  const whip = E.inOutCubic(prog(u, 11.6, 12.4));          // A slides out left while B slides in
  const dx = -whip * W;
  if (whip < 1) {
    ctx.save(); ctx.translate(dx, 0);
    dropWord(ctx, 'LUNES', S.x, 640, 230, C.ink, u, 5.15);
    dropWord(ctx, '1 DE', S.x, 880, 230, C.ink, u, 6.3);
    dropWord(ctx, 'FEBRERO', S.x, 1120, 205, C.red, u, 7.1);
    const kp = E.outQuint(prog(u, 8.4, 9.2));
    if (kp > 0) { ctx.globalAlpha = kp; kicker(ctx, 'arranca el primer grupo', S.x + (1 - kp) * 40, 1230, C.ink, 40); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  if (whip > 0) {
    const x = W + dx;
    // the photo keeps drifting after landing (slow push in log space)
    const z = 1.08 * (1.18 / 1.08) ** prog(u, 11.6, 15.4);
    cover(ctx, I.coaching, x, 0, W, H, { fx: 0.5, fy: 0.35, zoom: z });
    const g = ctx.createLinearGradient(0, 300, 0, H); g.addColorStop(0, 'rgba(0,0,0,0.15)'); g.addColorStop(0.55, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0.92)');
    ctx.fillStyle = g; ctx.fillRect(x, 0, W, H);
    ctx.save(); ctx.translate(x, 0);
    riseWord(ctx, 'TODOS EL', S.x, 1130, 170, C.ink, u, 12.3);
    riseWord(ctx, 'MISMO DÍA', S.x, 1320, 170, C.red, u, 12.6);
    ctx.restore();
  }
}

// ------------------------------------------------------------ 3 · semana   (u 15.4..27)
function sSemana(ctx, u, I) {
  const sp = E.inOutCubic(prog(u, 21.6, 22.6));            // split screen opens from the centre line
  const mid = 845;
  if (sp < 1) {
    ctx.save(); ctx.translate(0, -sp * 260); ctx.globalAlpha = 1 - sp;
    const k3 = springU(u, 15.1, SPRING.bouncy);
    glyph(ctx, '3', S.x + 120, 830 + (1 - k3) * 300, D(560), C.red, 1, clamp(k3, 0, 1.2));
    riseWord(ctx, 'POR', S.x + 290, 560, 120, C.ink, u, 16.0);
    riseWord(ctx, 'SEMANA', S.x + 290, 700, 120, C.ink, u, 16.2);
    const days = ['LUN', 'MIÉ', 'VIE'], bw = 230, gap = (S.w - 3 * bw) / 2;
    days.forEach((d, i) => {
      const x = S.x + i * (bw + gap), y = 920;
      const a = springU(u, 16.6 + i * 0.2, SPRING.gentle); if (a <= 0) return;
      const on = prog(u, 17.2 + i * 0.6, 17.5 + i * 0.6);
      ctx.save(); ctx.globalAlpha *= clamp(a);
      rrect(ctx, x, y + (1 - a) * 60, bw, 150, 6); ctx.fillStyle = on > 0 ? C.red : C.card; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = on > 0 ? C.red : C.line; ctx.stroke();
      text(ctx, d, x + 26, y + 62 + (1 - a) * 60, D(48), C.ink);
      check(ctx, x + bw - 60, y + 105 + (1 - a) * 60, 70, E.outCubic(on), C.ink);
      ctx.restore();
    });
    const mp = prog(u, 19.2, 20.6);
    if (mp > 0) {
      const n = 45;
      const pk = springU(u, 19.2, SPRING.snappy);
      text(ctx, `${n}–60`, S.x, 1300 + (1 - clamp(pk)) * 50, D(190), C.ink);
      text(ctx, 'MIN', S.x + layout(ctx, '45–60', D(190), 0).width + 24, 1300 + (1 - clamp(pk)) * 50, D(90), C.red);
    }
    ctx.restore();
  }
  if (sp > 0) {
    const hTop = (mid - S.y + 250) * sp, hBot = (S.b + 50 - mid) * sp;   // top photo goes up to the frame edge
    const z = 1.05 * (1.15 / 1.05) ** prog(u, 21.6, 27);
    cover(ctx, I.training, 0, mid - hTop, W, hTop, { fx: 0.3, fy: 0.35, zoom: z });
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, mid - hTop, W, hTop);
    ctx.fillStyle = C.card; ctx.fillRect(0, mid, W, hBot);
    ctx.fillStyle = C.red; ctx.fillRect(0, mid - 4, W * sp, 8);
    if (sp > 0.6) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, mid - hTop, W, hTop + hBot); ctx.clip();
      riseWord(ctx, 'GIMNASIO', S.x, mid - 50, 120, C.ink, u, 22.4);
      riseWord(ctx, 'O EN CASA', S.x, mid + 175, 120, C.red, u, 23.0);
      const cp = E.outQuint(prog(u, 23.8, 24.6));
      if (cp > 0) {
        ctx.globalAlpha = cp;
        text(ctx, 'Cada ejercicio tiene su versión', S.x, mid + 270, Ui(40, 400), C.ink);
        text(ctx, 'con mochila, mancuerna o tu cuerpo.', S.x, mid + 325, Ui(40, 400), C.ink);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }
}

// ------------------------------------------------------------ 4 · fases   (u 27..35.4)
const PHASES = [['BASE', 'SEM 1–4', 260], ['CONSTRUCCIÓN', 'SEM 5–8', 470], ['INTENSIDAD', 'SEM 9–12', 700]];
function sFases(ctx, u) {
  const zp = prog(u, 34.4, 35.4), zoom = 1 * (9 / 1) ** E.inCubic(zp);
  const bw = 230, gap = (S.w - 3 * bw) / 2, base = 1290;
  const rx = S.x + 2 * (bw + gap) + bw / 2, ry = base - 350;
  ctx.save(); ctx.translate(rx, ry); ctx.scale(zoom, zoom); ctx.translate(-rx, -ry);
  // title: TÉCNICA → CARGAS
  const tw = riseWord(ctx, 'TÉCNICA', S.x, 420, 120, C.ink, u, 26.8);
  const ap = E.outCubic(prog(u, 27.6, 28.1));
  if (ap > 0) arrow(ctx, S.x + tw + 24, 380, 110 * ap, 16, C.ink);
  riseWord(ctx, 'CARGAS', S.x + tw + 160, 420, 120, C.red, u, 28.0);
  PHASES.forEach(([name, wk, h], i) => {
    const k = springU(u, 27.4 + i, SPRING.bouncy); if (k <= 0) return;
    const x = S.x + i * (bw + gap), hh = h * k;
    ctx.fillStyle = i === 2 ? C.red : i === 1 ? '#3A3A3A' : '#262626';
    ctx.fillRect(x, base - hh, bw, hh);
    const a = clamp(k);
    ctx.globalAlpha = a;
    text(ctx, wk, x + 18, base - hh + 50, Ui(28, 600), i === 2 ? C.ink : '#CFCFCF');
    text(ctx, name, x, base - hh - 22, D(Math.min(52, Math.floor(52 * bw / layout(ctx, name, D(52), 0).width))), i === 2 ? C.red : C.ink);
    ctx.globalAlpha = 1;
  });
  ctx.fillStyle = '#444'; ctx.fillRect(S.x, base, S.w, 3);
  ctx.restore();
  if (zp > 0.75) { ctx.fillStyle = C.red; ctx.globalAlpha = (zp - 0.75) / 0.25; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

// ------------------------------------------------------------ 5 · app   (u 35.4..50)
const SCREENS = [
  { at: 35.4, img: 'mapa', label: 'MAPA DE 90 DÍAS', fy: 0.0, z: 1 },
  { at: 40.6, img: 'entrenar', label: 'CADA ENTRENAMIENTO', fy: 0.0, z: 1 },
  { at: 45.2, img: 'mapa', label: 'CHECK-IN DE 2 MIN', fy: 0.0, z: 1, zoomTo: [581 / 720, 453 / 1120] },
];
function sApp(ctx, u, I) {
  // red carried in from the zoom fades to black as the phone lands
  const rb = 1 - E.outCubic(prog(u, 35.4, 36.4));
  if (rb > 0) { ctx.fillStyle = C.red; ctx.globalAlpha = rb; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  const pw = 700, ph = 960;
  const k = springU(u, 35.5, SPRING.gentle);
  const out = E.inBack(prog(u, 49.4, 50), 1.4);
  const px = S.cx - pw / 2, py = 410 + (1 - k) * 900 + out * 1300;
  const rot = (1 - clamp(k)) * 0.12;
  ctx.save(); ctx.translate(S.cx, py + ph / 2); ctx.rotate(rot); ctx.translate(-S.cx, -(py + ph / 2));
  rrect(ctx, px - 14, py - 14, pw + 28, ph + 28, 54); ctx.fillStyle = '#1C1C1C'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#3A3A3A'; ctx.stroke();
  ctx.save(); rrect(ctx, px, py, pw, ph, 42); ctx.clip();
  ctx.fillStyle = C.bg; ctx.fillRect(px, py, pw, ph);
  // push transition between screens: both on screen, A slides up as B comes in
  let cur = 0; for (let i = 0; i < SCREENS.length; i++) if (u >= SCREENS[i].at) cur = i;
  SCREENS.forEach((s, i) => {
    const pin = i === 0 ? 1 : E.inOutCubic(prog(u, s.at, s.at + 0.6));
    const next = SCREENS[i + 1], pout = next ? E.inOutCubic(prog(u, next.at, next.at + 0.6)) : 0;
    if (pin <= 0 || pout >= 1) return;
    const y = py + (1 - pin) * ph - pout * ph;
    let zoom = 1, fx = 0.5, fy = 0;
    if (s.zoomTo) {
      const zp = E.inOutCubic(prog(u, s.at + 0.8, s.at + 2.6)); zoom = 1 * (1.9 / 1) ** zp;
      // centre the target point: solve fx/fy so that the point lands at the card centre
      const img = I[s.img], sc = Math.max(pw / img.width, ph / img.height) * zoom, dw = img.width * sc, dh = img.height * sc;
      const tx = s.zoomTo[0] * dw, ty = s.zoomTo[1] * dh;
      const fxT = clamp((tx - pw / 2) / (dw - pw || 1)), fyT = clamp((ty - ph / 2) / (dh - ph || 1));
      fx = lerp(0.5, fxT, zp); fy = lerp(0, fyT, zp);
    } else { fy = 0.08 * prog(u, s.at, s.at + 5); }
    cover(ctx, I[s.img], px, y, pw, ph, { fx, fy, zoom });
  });
  ctx.restore(); ctx.restore();
  // labels above the phone (inside the safe zone)
  SCREENS.forEach((s, i) => {
    const next = SCREENS[i + 1];
    if (u < s.at + 0.2 || (next && u >= next.at + 0.3)) return;
    const lw = layout(ctx, s.label, D(84), 0).width;
    riseWord(ctx, s.label, S.cx - Math.min(lw, S.w) / 2, 365, Math.min(84, Math.floor(84 * S.w / lw)), i === 2 ? C.red : C.ink, u, s.at + 0.2, { dur: 0.5 });
  });
  const dp = clamp((1 - out) * prog(u, 36.4, 37.2));
  if (dp > 0) { ctx.globalAlpha = dp; text(ctx, 'Versión de prueba · datos ficticios', S.cx, py + ph + 52, Ui(28, 400), '#B3B3B3', 'center'); ctx.globalAlpha = 1; }
}

// ------------------------------------------------------------ 6 · gana   (u 50..60)
function sGana(ctx, u) {
  const push = E.inOutCubic(prog(u, 54.6, 55.6));
  const sc = lerp(1, 0.55, push), oy = lerp(0, -330, push);
  ctx.save(); ctx.translate(S.x, 700 + oy); ctx.scale(sc, sc); ctx.translate(-S.x, -700);
  const col = push > 0 ? M.mix(C.ink, '#6E6E6E', push) : C.ink;
  const w1 = dropWord(ctx, 'NO GANA EL', S.x, 640, 150, col, u, 49.85);
  const w2 = dropWord(ctx, 'MEJOR FÍSICO', S.x, 820, 150, col, u, 50.8);
  strike(ctx, S.x, 590, w1, E.inOutCubic(prog(u, 53.0, 53.5)));
  strike(ctx, S.x, 770, w2, E.inOutCubic(prog(u, 53.3, 53.8)));
  ctx.restore();
  if (push > 0) {
    riseWord(ctx, 'GANA QUIEN', S.x, 900, 140, C.ink, u, 55.0);
    const k = springU(u, 55.5, SPRING.bouncy);
    const f = D(Math.min(330, Math.floor(330 * S.w / layout(ctx, 'CUMPLE', D(330), 0).width)));
    if (k > 0) glyph(ctx, 'CUMPLE', S.x + layout(ctx, 'CUMPLE', f, 0).width / 2, 1200, f, C.red, clamp(k, 0, 1.15), clamp(k, 0, 1.15));
    riseWord(ctx, 'SU PLAN', S.x, 1370, 140, C.ink, u, 56.2);
  }
}

// ------------------------------------------------------------ 7 · gratis   (u 60..64.6)
function sGratis(ctx, u) {
  const out = E.inCubic(prog(u, 64.0, 64.6));
  riseWord(ctx, 'LISTA DE', S.x, 640, 150, C.ink, u, 59.75);
  riseWord(ctx, 'ESPERA', S.x, 820, 150, C.ink, u, 59.9);
  const size = Math.floor(300 * S.w / layout(ctx, 'GRATIS', D(300), 0).width);
  const k = springU(u, 60.4, SPRING.bouncy);
  if (k > 0) {
    ctx.save(); shake(ctx, u, 60.6, 10);
    const s = clamp(k, 0, 1.2) * (1 - 0.55 * out);
    const f = D(size), L = layout(ctx, 'GRATIS', f, 0);
    glyph(ctx, 'GRATIS', S.x + L.width / 2, 1160 - out * 520, f, C.red, s, s);
    ctx.restore();
  }
}

// ------------------------------------------------------------ 8 · precio   (u 64.6..76.2)
function sPrecio(ctx, u) {
  riseWord(ctx, '5 DE ENERO', S.x, 420, 130, C.red, u, 64.35);
  riseWord(ctx, 'PREVENTA FUNDADOR', S.x, 540, Math.floor(100 * Math.min(1, S.w / layout(ctx, 'PREVENTA FUNDADOR', D(100), 0).width)), C.ink, u, 65.2);
  const op = E.outQuint(prog(u, 66.0, 66.6));
  if (op > 0) {
    ctx.globalAlpha = op;
    const L = layout(ctx, '$39.000', D(90), 0);
    text(ctx, '$39.000', S.x, 680, D(90), '#7A7A7A');
    strike(ctx, S.x, 648, L.width, E.inOutCubic(prog(u, 67.0, 67.4)), C.red, 10);
    ctx.globalAlpha = 1;
  }
  const k = springU(u, 67.6, SPRING.bouncy);
  if (k > 0) {
    const f = D(250), L = layout(ctx, '$30.000', f, 0);
    glyph(ctx, '$30.000', S.x + L.width / 2, 940, f, C.ink, clamp(k, 0, 1.15), clamp(k, 0, 1.15));
  }
  // 30 cupos
  const cols = 10, sq = 60, g = (S.w - cols * sq) / (cols - 1), y0 = 1010;
  for (let i = 0; i < 30; i++) {
    const p = springU(u, 69 + i * 0.07, SPRING.snappy); if (p <= 0) continue;
    const c = i % cols, r = Math.floor(i / cols), s = sq * clamp(p, 0, 1.15);
    const x = S.x + c * (sq + g) + (sq - s) / 2, y = y0 + r * (sq + 16) + (sq - s) / 2;
    rrect(ctx, x, y, s, s, 6); ctx.fillStyle = C.red; ctx.fill();
  }
  const lp = E.outQuint(prog(u, 71.6, 72.4));
  if (lp > 0) {
    ctx.globalAlpha = lp;
    text(ctx, '30 CUPOS', S.x, 1330, D(110), C.ink);
    text(ctx, 'SOLO PARA LA LISTA DE ESPERA', S.x, 1400, Ui(40, 600), C.red, 'left', 4);
    ctx.globalAlpha = 1;
  }
}

M.film({
  fonts: [D(100), Ui(40, 400), Ui(40, 600)],
  images: {
    logo: 'assets/logo90.png', coaching: 'assets/leandro-coaching.webp', training: 'assets/leandro-training.webp',
    mapa: 'assets/mapa-720.webp', entrenar: 'assets/entrenar-720.webp',
  },
  hits: HITS,
  draw(ctx, u, t, I) {
    fill(ctx, C.bg);
    if (u < T.fecha) sLogo(ctx, u, I);
    else if (u < T.semana) sFecha(ctx, u, I);
    else if (u < T.fases) sSemana(ctx, u, I);
    else if (u < T.app) sFases(ctx, u);
    else if (u < T.gana) sApp(ctx, u, I);
    else if (u < T.gratis) sGana(ctx, u);
    else if (u < T.precio) sGratis(ctx, u);
    else sPrecio(ctx, u);
  },
});

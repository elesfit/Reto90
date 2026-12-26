// Llama de racha animada · Reto ELESFIT 90
// Módulo ES sin dependencias externas: WebGL con alfa premultiplicado para tamaños
// grandes (112×140 con chispas, 104×130 completo), SVG liviano en 22×27 y contorno
// gris #8C8C8C sin animación cuando lit es false.

const PRESETS = {
  celebration: { width: 112, height: 140, webgl: true, sparks: true },
  festejo:     { width: 112, height: 140, webgl: true, sparks: true },
  lg:          { width: 112, height: 140, webgl: true, sparks: true },
  "112x140":   { width: 112, height: 140, webgl: true, sparks: true },
  streak:      { width: 104, height: 130, webgl: true, sparks: false },
  racha:       { width: 104, height: 130, webgl: true, sparks: false },
  md:          { width: 104, height: 130, webgl: true, sparks: false },
  "104x130":   { width: 104, height: 130, webgl: true, sparks: false },
  topbar:      { width: 22,  height: 27,  webgl: false, sparks: false },
  barra:       { width: 22,  height: 27,  webgl: false, sparks: false },
  sm:          { width: 22,  height: 27,  webgl: false, sparks: false },
  "22x27":     { width: 22,  height: 27,  webgl: false, sparks: false }
};

export const STREAK_INTENSITY = Object.freeze({
  0: 0,
  1: 0.15,
  7: 0.35,
  30: 0.55,
  60: 0.75,
  90: 1.0
});

export function intensityForDays(days) {
  const d = Number(days) || 0;
  if (d <= 0) return 0;
  if (d < 7) return 0.15;
  if (d < 30) return 0.35;
  if (d < 60) return 0.55;
  if (d < 90) return 0.75;
  return 1.0;
}

function resolveSize(size) {
  if (typeof size === "string" && PRESETS[size]) return { ...PRESETS[size] };
  if (typeof size === "number") {
    if (size <= 40) return { width: size, height: Math.round(size * 1.23), webgl: false, sparks: false };
    return { width: size, height: Math.round(size * 1.25), webgl: true, sparks: size >= 110 };
  }
  if (size && typeof size === "object") {
    const w = Math.max(12, Number(size.width) || 104);
    const h = Math.max(15, Number(size.height) || Math.round(w * 1.25));
    const webgl = typeof size.webgl === "boolean" ? size.webgl : w > 40;
    const sparks = typeof size.sparks === "boolean" ? size.sparks : w >= 110;
    return { width: w, height: h, webgl, sparks };
  }
  return { ...PRESETS.streak };
}

function clamp01(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.15;
}

// Misma silueta alta y elegante en SVG (22×27, racha 0 y fallback sin WebGL).
// Solo usa #A13036, #E6454D, #FFFFFF y #8C8C8C.
let svgIdSeq = 0;
function buildFlameSvg({ lit, intensity, width, height }) {
  const id = "ef-fl-" + (++svgIdSeq);
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 64 80");
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.style.display = "block";
  svg.style.width = "100%";
  svg.style.height = "100%";
  svg.style.overflow = "visible";

  const outerPath =
    "M35.5 2.5C37.2 15.5 46.8 22.8 52.6 33.4c3.4 6.2 4.6 13.4 3.4 20.6C54 67.6 44.8 77 32 77S10 68.4 8.2 54.8c-1.1-8.5 1.8-15.6 5.8-22.2 2.4-4 4.1-8.1 5-12.6 2.8 4.4 4.8 8.7 5.2 13.4 5.7-7.4 9.9-18 11.3-30.9Z";

  if (!lit) {
    const strokeW = width <= 32 ? "4.8" : "3.2";
    svg.innerHTML =
      `<path d="${outerPath}" fill="none" stroke="#8C8C8C" stroke-width="${strokeW}" stroke-linejoin="round" stroke-linecap="round"/>`;
    return svg;
  }

  const coreScale = (0.76 + 0.24 * intensity).toFixed(3);
  const midPath =
    "M35.2 21.5C36.6 31.8 46.2 38.8 48.2 51.8c1.1 11.6-6.2 21.4-16.2 21.4S15.2 64.2 16 52.2c.6-7.8 4.6-12.5 7.4-18.8 1.9 3.3 3.2 6.2 3.3 9.4 4.8-5.9 7.8-13.2 8.5-21.3Z";
  const corePath =
    "M33.2 44.5c1.1 6.4 7.4 10 7.4 18.2 0 6.5-3.9 10.6-8.6 10.6s-8.6-4.1-8.6-10.3c0-6.8 6.4-10.4 9.8-18.5Z";

  svg.innerHTML =
    `<defs>` +
      `<linearGradient id="${id}-a" x1="0" y1="1" x2="0" y2="0">` +
        `<stop offset="0%" stop-color="#A13036"/>` +
        `<stop offset="56%" stop-color="#E6454D"/>` +
        `<stop offset="100%" stop-color="#E6454D" stop-opacity=".9"/>` +
      `</linearGradient>` +
      `<linearGradient id="${id}-b" x1="0" y1="1" x2="0" y2="0">` +
        `<stop offset="0%" stop-color="#E6454D"/>` +
        `<stop offset="100%" stop-color="#FFFFFF"/>` +
      `</linearGradient>` +
    `</defs>` +
    `<path d="${outerPath}" fill="url(#${id}-a)"/>` +
    `<path d="${midPath}" fill="#E6454D"/>` +
    `<path d="${corePath}" fill="url(#${id}-b)" transform="translate(32 74) scale(${coreScale}) translate(-32 -74)"/>`;
  return svg;
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Fragment shader:
// - highp cuando está disponible, mediump de respaldo.
// - Hash y ruido sin sin() (estable en Adreno / Mali / PowerVR).
// - Corriente ascendente con tiro central: 3 lenguas nacen en la base, se elevan,
//   se afinan hacia adentro y se separan/apagan en las puntas a ritmos distintos.
// - Alfa premultiplicado estricto: cero borde negro sobre vidrio.
// - Paleta exclusiva: #A13036, #E6454D, #FFFFFF y transparencia.
const FRAG_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;

uniform float uTime;
uniform float uIntensity;
uniform float uSparks;

// Hash sin sin(): seguro en GPUs móviles.
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// Ruido suave con interpolación quíntica.
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// // 2 octavas rotadas: liviano para lenguas individuales.
float fbm2(vec2 p) {
  const mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  float v = 0.62 * vnoise(p);
  p = rot * p * 2.06 + vec2(17.13, 9.27);
  v += 0.38 * vnoise(p);
  return v;
}

// 3 octavas rotadas para el flujo convectivo principal.
float fbm3(vec2 p) {
  const mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  float v = 0.54 * vnoise(p);
  p = rot * p * 2.04 + vec2(17.13, 9.27);
  v += 0.29 * vnoise(p);
  p = rot * p * 2.07 + vec2(5.41, 23.89);
  v += 0.17 * vnoise(p);
  return v;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Lengua ascendente fluida: base casi quieta, puntas que cambian de forma suavemente,
// se afinan, se separan y se apagan a ritmos propios (sin ruido dentado ni péndulo).
float tongue(vec2 p, float xBase, float xTip, float y0, float h, float w, float spd, float seed, float turb, float sharedFlow, float t) {
  float ny = (p.y - y0) / max(h, 0.001);
  if (ny < -0.22 || ny > 1.35) return 0.0;

  float nyCl = clamp(ny, 0.0, 1.0);
  // Base prácticamente quieta; el movimiento nace arriba de la cuna térmica.
  float lift    = smoothstep(0.12, 0.68, nyCl);
  float topLift = smoothstep(0.32, 1.02, clamp(ny, 0.0, 1.15));

  // Ondulación fluida advectada hacia arriba (puntas que cambian de forma con limpieza).
  float nSmooth = fbm2(vec2(p.x * 2.15 + seed, p.y * 1.95 - t * spd)) - 0.5;
  float nDetail = vnoise(vec2(p.x * 3.85 - seed * 0.63, p.y * 3.45 - t * spd * 1.53)) - 0.5;

  float dx = (sharedFlow * 0.16 + nSmooth * 0.22 + nDetail * 0.05) * lift * turb;
  float dy = (sharedFlow * 0.09 + nSmooth * 0.16) * topLift * turb;

  // Cada lengua respira en altura y curvatura a su propio ritmo inconmensurable.
  float rhythm = vnoise(vec2(t * spd * 0.62 + seed, seed * 0.43));
  float swayTip = (vnoise(vec2(t * spd * 0.47 + seed * 1.7, 4.19)) - 0.5) * 0.14 * turb;
  float lifeHeight = 0.84 + 0.30 * rhythm;

  float nyW = (ny - dy) / lifeHeight;
  float nyWC = clamp(nyW, 0.0, 1.0);

  // Eje alto y elegante que converge suavemente hacia arriba.
  float spineX = mix(xBase, xTip + swayTip, smoothstep(0.05, 0.95, nyWC));
  float px = p.x - spineX - dx;

  // Perfil fluido: base redondeada y llena, cintura estilizada y punta fina que se apaga.
  float belly = smoothstep(-0.10, 0.26, nyW);
  float taper = pow(max(0.0, 1.0 - nyWC), 1.38);
  float radius = max(0.011, w * (0.30 + 0.70 * belly) * (0.06 + 0.94 * taper));

  float dist = abs(px) / radius;

  // Esculpido suave en las puntas (se estiran, se bifurcan y se disuelven limpiamente).
  float sculpt = (nSmooth * 0.58 + nDetail * 0.32) * (0.16 + 0.82 * topLift) * turb;
  float field = 1.0 - dist + sculpt * 0.46;

  float baseSoft = smoothstep(-0.14, 0.24, nyW);
  float tipFade  = 1.0 - smoothstep(0.72, 1.06, nyW);

  return clamp(field, 0.0, 1.0) * baseSoft * tipFade;
}

// Chispas muy finas (sin sin()): puntitos nítidos que nacen junto a los hombros y
// puntas de la llama, ascienden con deriva delicada y se apagan antes del borde.
vec2 evalSparks(vec2 p, float hScale, float I, float t) {
  float sparkA = 0.0;
  float sparkCore = 0.0;
  float activeCount = mix(4.0, 12.0, I);

  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float enabled = smoothstep(fi - 0.15, fi + 0.4, activeCount);
    if (enabled <= 0.001) continue;

    float period = 1.85 + hash21(vec2(fi, 3.17)) * 1.75;
    float phaseOffset = hash21(vec2(fi, 9.41)) * period;
    float ageRaw = (t * mix(0.76, 1.12, I) + phaseOffset) / period;
    float cycle = floor(ageRaw);
    float u = fract(ageRaw);

    vec2 rnd  = hash22(vec2(fi * 7.31 + 1.1, cycle * 13.17 + 2.3));
    vec2 rnd2 = hash22(vec2(fi * 11.03 + 4.7, cycle * 5.89 + 6.1));

    // Nacen cerca del contorno medio-alto de la llama.
    float side = (rnd.x - 0.5) * 2.0;
    float startX = side * mix(0.10, 0.24, rnd2.y);
    float startY = hScale * (0.34 + rnd.y * 0.46);

    float rise = hScale * (0.32 + rnd2.x * 0.36) * pow(u, 0.84);
    float driftN = vnoise(vec2(fi * 3.7 + cycle * 1.9, u * 2.6 - t * 0.38)) - 0.5;
    float sx = startX + side * 0.10 * u + driftN * 0.13 * u;
    float sy = startY + rise;

    vec2 d = p - vec2(sx, sy);
    d.y *= 0.84;
    float dist = length(d);

    float life = smoothstep(0.0, 0.16, u) * (1.0 - smoothstep(0.54, 1.0, u));
    // Chispas muy finas y delicadas.
    float sz = mix(0.0055, 0.0102, rnd2.x) * (1.0 - 0.42 * u);
    float halo = smoothstep(sz * 3.1, 0.0, dist) * life * enabled;
    float core = smoothstep(sz * 1.05, 0.0, dist) * life * enabled;

    sparkA = max(sparkA, halo * 0.92);
    sparkCore = max(sparkCore, core);
  }
  return vec2(sparkA, sparkCore);
}

void main() {
  // Canvas expandido (190% × 175%) mapeado a la caja nominal fx [-0.5, 0.5], fy [0.0, 1.0].
  vec2 p = vec2((vUv.x - 0.5) * 1.90, vUv.y * 1.75 - 0.25);

  // Todo llega a 0.0 exacto bastante antes del borde del canvas.
  float edgeX = smoothstep(0.02, 0.17, vUv.x) * smoothstep(0.98, 0.83, vUv.x);
  float edgeY = smoothstep(0.02, 0.15, vUv.y) * smoothstep(0.98, 0.82, vUv.y);
  float edgeMask = edgeX * edgeY;

  float I = clamp(uIntensity, 0.0, 1.0);
  // 0.15 ya es alta, luminosa y viva; 0.35 / 0.55 / 0.75 / 1.0 escalan con claridad.
  float hScale = mix(0.68, 1.15, pow(I, 0.82));
  float wScale = mix(0.84, 1.05, I);
  float speed  = mix(0.98, 1.56, I);
  float turb   = mix(0.54, 0.98, I);
  float t = uTime;

  // Flujo convectivo común ascendente (3 octavas, 1 sola evaluación por píxel).
  float sharedFlow = fbm3(vec2(p.x * 1.95 + 1.7, p.y * 1.75 - t * speed * 0.90)) - 0.5;

  // 3 lenguas altas y fluidas con ritmos inconmensurables (1.0, 1.43, 1.87):
  float t1 = tongue(p,  0.02,  0.05, 0.04, 1.00 * hScale, 0.31 * wScale, speed * 1.00,  3.17, turb,        sharedFlow, t);
  float t2 = tongue(p, -0.12, -0.04, 0.06, mix(0.62, 0.84, I) * hScale, 0.21 * wScale, speed * 1.43, 17.53, turb * 1.06, sharedFlow, t);
  float t3 = tongue(p,  0.12,  0.09, 0.08, mix(0.48, 0.73, I) * hScale, 0.17 * wScale, speed * 1.87, 31.29, turb * 1.10, sharedFlow, t);

  // Fusión fluida en la base; puntas independientes arriba que cambian de forma.
  float fused = 1.0 - smin(smin(1.0 - t1, 1.0 - t2, 0.24), 1.0 - t3, 0.20);

  // Cuna térmica inferior serena y fundida (sin corte duro abajo).
  vec2 baseP = vec2(p.x / (0.30 * wScale), (p.y - 0.20 * hScale) / (0.20 * hScale));
  float cradle = smoothstep(1.18, 0.12, length(baseP)) * smoothstep(-0.02, 0.22, p.y);
  float baseEnvelope = smoothstep(0.00, 0.22, p.y);

  // Volutas delicadas que se desprenden arriba de las puntas y se apagan.
  float wispY = smoothstep(0.54 * hScale, 0.86 * hScale, p.y) * (1.0 - smoothstep(0.95 * hScale, 1.25 * hScale, p.y));
  float wispX = exp(-pow((p.x - 0.02) / (0.21 * wScale), 2.0));
  float wispN = fbm2(vec2(p.x * 4.1 + 11.2, p.y * 3.8 - t * speed * 1.78));
  float wisps = smoothstep(0.60, 0.86, wispN) * wispY * wispX * mix(0.20, 0.50, I);

  // Campo de calor fluido y continuo.
  float rawHeat = max(max(fused, cradle * 0.78), wisps * 0.68);
  float innerFlow = 0.5 + sharedFlow * 0.85 + 0.28 * (vnoise(vec2(p.x * 3.6 + 2.4, p.y * 3.2 - t * speed * 1.28)) - 0.5);
  float heat = clamp(rawHeat * (0.86 + 0.24 * innerFlow), 0.0, 1.0) * baseEnvelope;

  // Luz que irradia desde adentro hacia afuera:
  // Un núcleo incandescente en la parte baja-media ilumina suavemente todo el interior
  // de las lenguas, sin corte brusco ni forma rígida.
  float coreDrift = (innerFlow - 0.5) * 0.12 * smoothstep(0.08, 0.60, p.y / hScale);
  vec2 innerP = vec2((p.x - 0.01 - coreDrift) / (0.26 * mix(0.86, 1.14, I)), (p.y - 0.26 * hScale) / (0.46 * hScale));
  float innerLight = exp(-dot(innerP, innerP) * 1.65) * smoothstep(0.04, 0.22, p.y);
  float hotCore = exp(-dot(innerP * vec2(1.45, 1.35), innerP * vec2(1.45, 1.35)) * 2.2) * smoothstep(0.05, 0.20, p.y);

  // Radiancia interna continua (0 en el borde exterior, 1 en el corazón blanco).
  float radiance = clamp(
    heat * (0.45 + 0.55 * innerLight * mix(0.88, 1.25, I)) +
    hotCore * heat * mix(0.42, 0.68, I),
    0.0, 1.0
  );

  // Sutil brillo luminoso del borde interno (efecto luz saliendo desde adentro).
  float softRim = smoothstep(0.14, 0.34, heat) * (1.0 - smoothstep(0.36, 0.64, heat)) * innerLight * 0.16;

  // Paleta estricta ELESFIT (#A13036, #E6454D, #FFFFFF; B > G en toda la rampa = cero amarillo/naranja).
  const vec3 C_DEEP  = vec3(0.6314, 0.1882, 0.2118); // #A13036
  const vec3 C_RED   = vec3(0.9020, 0.2706, 0.3020); // #E6454D
  const vec3 C_WHITE = vec3(1.0000, 1.0000, 1.0000); // #FFFFFF

  float bodyA = smoothstep(0.05, 0.42, heat);
  // De afuera hacia adentro: rojo profundo → rojo vivo → resplandor blanco desde el centro.
  vec3 flameCol = mix(C_DEEP, C_RED, smoothstep(0.10, 0.54, heat + innerLight * 0.22));
  flameCol = mix(flameCol, C_WHITE, smoothstep(0.44, 0.96, radiance) + softRim);
  flameCol = clamp(flameCol, 0.0, 1.0);

  // Halo rojo tenue y amplio irradiado por el corazón hacia el fondo (sin parpadeo).
  vec2 haloP = vec2(p.x / (0.76 * mix(0.86, 1.15, I)), (p.y - 0.34 * hScale) / (0.76 * hScale + 0.14));
  float haloBreath = 0.97 + 0.03 * vnoise(vec2(t * 0.44, 2.71));
  float haloA = pow(max(0.0, 1.0 - smoothstep(0.0, 1.06, length(haloP))), 2.2) * mix(0.24, 0.46, I) * haloBreath;
  vec3 haloCol = mix(C_DEEP, C_RED, 0.50);

  // Composición Porter-Duff con alfa premultiplicado (cero borde oscuro sobre vidrio).
  vec3 outRGB = haloCol * haloA;
  float outA = haloA;

  outRGB = flameCol * bodyA + outRGB * (1.0 - bodyA);
  outA   = bodyA + outA * (1.0 - bodyA);

  if (uSparks > 0.5) {
    vec2 sp = evalSparks(p, hScale, I, t);
    float sA = sp.x;
    vec3 sCol = mix(C_RED, C_WHITE, clamp(sp.y * 1.2, 0.0, 1.0));
    outRGB = sCol * sA + outRGB * (1.0 - sA);
    outA   = sA + outA * (1.0 - sA);
  }

  outRGB *= edgeMask;
  outA   *= edgeMask;

  gl_FragColor = vec4(outRGB, outA);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

/**
 * Monta la llama de racha dentro de `elemento`.
 *
 * @param {HTMLElement} elemento Contenedor destino.
 * @param {Object} [options]
 * @param {"celebration"|"streak"|"topbar"|"112x140"|"104x130"|"22x27"|number|{width:number,height:number,webgl?:boolean,sparks?:boolean}} [options.size="streak"]
 * @param {number} [options.intensity=0.15] Valor de 0 a 1 (1-6d: 0.15, 7d: 0.35, 30d: 0.55, 60d: 0.75, 90d: 1).
 * @param {boolean} [options.lit=true] Si es false (racha 0), muestra solo el contorno gris #8C8C8C sin animación.
 * @returns {{ setIntensity: (value: number) => void, destroy: () => void }}
 */
export function mountFlame(elemento, { size = "streak", intensity = 0.15, lit = true } = {}) {
  if (!elemento) throw new Error("mountFlame requiere un elemento DOM válido.");

  const cfg = resolveSize(size);
  let targetIntensity = clamp01(intensity);
  let currentIntensity = targetIntensity;
  let destroyed = false;

  const wrapper = document.createElement("span");
  wrapper.className = "ef-flame-host";
  wrapper.setAttribute("aria-hidden", "true");
  wrapper.style.position = "relative";
  wrapper.style.display = "inline-block";
  wrapper.style.width = cfg.width + "px";
  wrapper.style.height = cfg.height + "px";
  wrapper.style.flexShrink = "0";
  wrapper.style.overflow = "visible";
  wrapper.style.verticalAlign = "middle";
  elemento.replaceChildren(wrapper);

  let fallbackSvg = null;
  function renderSvgOnly() {
    if (destroyed) return;
    fallbackSvg = buildFlameSvg({ lit, intensity: targetIntensity, width: cfg.width, height: cfg.height });
    wrapper.replaceChildren(fallbackSvg);
  }

  // Racha en 0 o tamaño chico (22×27): SVG liviano sin WebGL.
  if (!lit || !cfg.webgl) {
    renderSvgOnly();
    return {
      setIntensity(next) {
        if (destroyed) return;
        targetIntensity = clamp01(next);
        currentIntensity = targetIntensity;
        if (lit) renderSvgOnly();
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        wrapper.remove();
        fallbackSvg = null;
      }
    };
  }

  // Canvas WebGL expandido sin alterar el flujo de la pantalla.
  const canvas = document.createElement("canvas");
  canvas.style.position = "absolute";
  canvas.style.left = "-45%";
  canvas.style.top = "-50%";
  canvas.style.width = "190%";
  canvas.style.height = "175%";
  canvas.style.pointerEvents = "none";
  canvas.style.display = "block";

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(2, Math.round(cfg.width * 1.9 * dpr));
  canvas.height = Math.max(2, Math.round(cfg.height * 1.75 * dpr));

  const glAttrs = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: "default"
  };

  let gl = null;
  try {
    gl = canvas.getContext("webgl", glAttrs) || canvas.getContext("experimental-webgl", glAttrs);
  } catch {
    gl = null;
  }

  let program = null;
  let buffer = null;
  let uTime = null;
  let uIntensity = null;
  let uSparks = null;
  let rafId = 0;
  let io = null;
  let inView = true;
  let docVisible = document.visibilityState !== "hidden";
  let reduceMotion = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  // El tiempo arranca en 0 al montar para no degradarse con la app abierta mucho rato.
  let elapsed = 0;
  let lastFrameMs = 0;
  const FRAME_MS = 1000 / 30;
  const STILL_TIME = 2.15;

  function teardownWebGL() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (io) {
      io.disconnect();
      io = null;
    }
    document.removeEventListener("visibilitychange", onVisibility);
    if (motionQuery) {
      if (motionQuery.removeEventListener) motionQuery.removeEventListener("change", onMotionChange);
      else if (motionQuery.removeListener) motionQuery.removeListener(onMotionChange);
    }
    canvas.removeEventListener("webglcontextlost", onContextLost, false);
    if (gl) {
      try {
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
        const loseExt = gl.getExtension("WEBGL_lose_context");
        if (loseExt) loseExt.loseContext();
      } catch {
        // Ignorar si el contexto ya se había perdido.
      }
    }
    gl = null;
    program = null;
    buffer = null;
    canvas.width = 0;
    canvas.height = 0;
    if (canvas.parentNode) canvas.remove();
  }

  function switchToSvgFallback() {
    teardownWebGL();
    renderSvgOnly();
  }

  function renderFrame(timeSec) {
    if (!gl || destroyed || gl.isContextLost()) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.uniform1f(uTime, timeSec);
    gl.uniform1f(uIntensity, currentIntensity);
    gl.uniform1f(uSparks, cfg.sparks ? 1.0 : 0.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function shouldRun() {
    return !destroyed && !!gl && inView && docVisible && !reduceMotion;
  }

  function schedule() {
    if (!shouldRun()) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (reduceMotion && gl && !destroyed) {
        currentIntensity = targetIntensity;
        renderFrame(STILL_TIME);
      }
      return;
    }
    if (!rafId) {
      lastFrameMs = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function loop(now) {
    rafId = 0;
    if (!shouldRun()) return;
    if (!lastFrameMs) {
      lastFrameMs = now;
      renderFrame(elapsed);
      rafId = requestAnimationFrame(loop);
      return;
    }
    const deltaMs = now - lastFrameMs;
    if (deltaMs >= FRAME_MS - 1.5) {
      lastFrameMs = now;
      const dt = Math.min(deltaMs / 1000, 0.1);
      elapsed += dt;
      if (elapsed > 3600) elapsed -= 3600;
      currentIntensity += (targetIntensity - currentIntensity) * Math.min(1, dt * 6.5);
      renderFrame(elapsed);
    }
    rafId = requestAnimationFrame(loop);
  }

  function onVisibility() {
    docVisible = document.visibilityState !== "hidden";
    schedule();
  }

  function onMotionChange(e) {
    reduceMotion = Boolean(e.matches);
    schedule();
  }

  function onContextLost(e) {
    e.preventDefault();
    switchToSvgFallback();
  }

  if (gl) {
    program = createProgram(gl);
    if (program) {
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      uTime = gl.getUniformLocation(program, "uTime");
      uIntensity = gl.getUniformLocation(program, "uIntensity");
      uSparks = gl.getUniformLocation(program, "uSparks");
    }
  }

  if (!gl || !program) {
    switchToSvgFallback();
    return {
      setIntensity(next) {
        if (destroyed) return;
        targetIntensity = clamp01(next);
        currentIntensity = targetIntensity;
        renderSvgOnly();
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        wrapper.remove();
        fallbackSvg = null;
      }
    };
  }

  wrapper.appendChild(canvas);
  canvas.addEventListener("webglcontextlost", onContextLost, false);
  document.addEventListener("visibilitychange", onVisibility);
  if (motionQuery) {
    if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionChange);
    else if (motionQuery.removeListener) motionQuery.addListener(onMotionChange);
  }
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        inView = entry.isIntersecting;
      }
      schedule();
    }, { threshold: 0.01 });
    io.observe(wrapper);
  }

  renderFrame(reduceMotion ? STILL_TIME : 0);
  schedule();

  return {
    setIntensity(next) {
      if (destroyed) return;
      targetIntensity = clamp01(next);
      if (!gl) {
        currentIntensity = targetIntensity;
        renderSvgOnly();
        return;
      }
      if (reduceMotion) {
        currentIntensity = targetIntensity;
        renderFrame(STILL_TIME);
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      teardownWebGL();
      wrapper.remove();
      fallbackSvg = null;
    }
  };
}

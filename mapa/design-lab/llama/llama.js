// Llama de racha animada · Reto ELESFIT 90 (v2 · estilo esculpido rubí-vidrio vivo)
// Módulo ES sin dependencias externas: WebGL con alfa premultiplicado y relieve 3D
// animado para tamaños grandes (112×140 con chispas, 104×130 completo), SVG liviano
// con la misma silueta en 22×27 y contorno gris #8C8C8C sin animación cuando lit=false.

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

// Misma silueta esculpida con cresta curva hacia la derecha, muesca izquierda y corazón blanco
// (22×27 sin WebGL, racha en 0 con contorno #8C8C8C y fallback ante pérdida de WebGL).
// Paleta estricta: #000, #A13036, #E6454D, #FFFFFF y #8C8C8C.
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

  // Silueta icónica: base redonda llena, muesca izquierda y cresta superior barrida a la derecha.
  const outerPath =
    "M42.5 3.5C33.5 9.2 26.8 16.5 23.2 25.4c-.7 1.7-.4 3.4.4 4.8-1.6 3.5-4.3 5.2-6.8 4.4-.6-2.4-.6-5.2-.1-7.8C11.4 33.8 7.5 42.6 7.5 51.6c0 14.2 10.9 25.2 24.7 25.2 13.8 0 24.5-10.9 24.5-25 0-11.2-6.3-19.6-13.2-25.2-3.4-2.8-5.1-6.8-3.8-11.8.8-3.2 2.4-7 2.8-11.3Z";

  if (!lit) {
    const strokeW = width <= 32 ? "4.6" : "3.2";
    svg.innerHTML =
      `<path d="${outerPath}" fill="none" stroke="#8C8C8C" stroke-width="${strokeW}" stroke-linejoin="round" stroke-linecap="round"/>`;
    return svg;
  }

  const coreScale = (0.80 + 0.22 * intensity).toFixed(3);
  // Pliegue interior en S (sombra rubí profunda que da volumen).
  const foldPath =
    "M36.8 29.8c-4.5 6.4-12.5 9.6-16.8 16.4-3.3 5.2-3.6 12.2-.2 18.2 3.2 5.6 9.8 8.2 15.8 7.2 7.6-1.2 12.2-7.5 11.4-15.4-.7-7.2-4.8-16.4-10.2-26.4Z";
  // Corazón blanco con curva suave en la base.
  const corePath =
    "M35.2 46.8c-5.8 4.2-10.4 9.6-10.4 16.2 0 5.6 3.6 9.6 7.6 10.6 3.2.8 6.4-1.8 6.4-5.4 0-4.2-3.2-6.2-3.8-10.8-.4-3.4.6-7.2.2-10.6Z";
  // Reflejos especulares de vidrio sobre el lomo izquierdo y la cresta.
  const specTop =
    "M37.4 9.4c-5.2 4.2-9.4 9.4-11.8 15.4 2.4-1.2 5.4-4.2 8.2-8.2 1.8-2.6 3-5.2 3.6-7.2Z";
  const specLeft =
    "M17.2 36.2c-4.2 5.8-5.8 12.4-4.6 19.2.6-5.4 3.4-10.8 7.2-14.8-1.1-1.6-1.9-3-2.6-4.4Z";

  svg.innerHTML =
    `<defs>` +
      `<linearGradient id="${id}-body" x1="0.2" y1="0" x2="0.85" y2="1">` +
        `<stop offset="0%" stop-color="#E6454D"/>` +
        `<stop offset="52%" stop-color="#E6454D"/>` +
        `<stop offset="100%" stop-color="#A13036"/>` +
      `</linearGradient>` +
      `<linearGradient id="${id}-fold" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0%" stop-color="#6B1D22"/>` +
        `<stop offset="100%" stop-color="#A13036"/>` +
      `</linearGradient>` +
      `<linearGradient id="${id}-core" x1="0.3" y1="0" x2="0.6" y2="1">` +
        `<stop offset="0%" stop-color="#FFFFFF"/>` +
        `<stop offset="78%" stop-color="#FFFFFF"/>` +
        `<stop offset="100%" stop-color="#F2B8BB"/>` +
      `</linearGradient>` +
    `</defs>` +
    `<path d="${outerPath}" fill="url(#${id}-body)" stroke="#6B1D22" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="${foldPath}" fill="url(#${id}-fold)" opacity=".82"/>` +
    `<path d="${specTop}" fill="#FFFFFF" opacity=".68"/>` +
    `<path d="${specLeft}" fill="#FFFFFF" opacity=".52"/>` +
    `<path d="${corePath}" fill="url(#${id}-core)" transform="translate(32 73) scale(${coreScale}) translate(-32 -73)"/>`;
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

// Fragment shader v2: llama esculpida de rubí-vidrio vivo.
// - highp cuando está disponible, mediump de respaldo.
// - Hash y ruido sin sin() (estable en Adreno / Mali / PowerVR).
// - Base redonda anclada y serena; cresta superior en S, muesca izquierda y pliegue
//   interno esculpido que fluyen hacia arriba con relieve 3D, reflejos especulares
//   de vidrio líquido, corazón blanco vivo y chispas muy finas.
// - Alfa premultiplicado estricto: cero borde negro sobre vidrio.
// - Paleta exclusiva: #000 (solo sombra interna del volumen), #A13036, #E6454D, #FFFFFF.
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

// Hash sin sin(): estable en GPUs móviles.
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

// Ruido de valor suave con interpolación quíntica.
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

float fbm2(vec2 p) {
  const mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  float v = 0.62 * vnoise(p);
  p = rot * p * 2.05 + vec2(17.13, 9.27);
  v += 0.38 * vnoise(p);
  return v;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

// Distancia a segmento (para esculpir la cresta curva en S y el pliegue interno).
float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

// Arco suave en [0, 1] sin usar sin(): 4*x*(1-x).
float sin_free_arch(float x) {
  return 4.0 * x * (1.0 - x);
}

// Evalúa la geometría animada de la llama esculpida (recibe el flujo precalculado para 3x más velocidad):
// x = SDF exterior (< 0 adentro), y = espesor/relieve 3D, z = profundidad del surco S, w = SDF del corazón blanco.
vec4 flameScene(vec2 p, float hScale, float wScale, float I, float speed, float t, vec3 flow) {
  vec2 q = vec2(p.x / wScale, (p.y - 0.04) / hScale);

  // Base redonda casi quieta; el movimiento sube por las cintas y esculpe las puntas.
  float lift = smoothstep(0.16, 0.78, clamp(q.y, 0.0, 1.15));
  float tipLift = smoothstep(0.42, 1.04, clamp(q.y, 0.0, 1.25));
  float turb = mix(0.48, 0.96, I);

  float fA = flow.x;
  float fB = flow.y;
  float fC = flow.z;

  // Deformación fluida ascendente (nunca balanceo péndulo ni escalado uniforme).
  vec2 qw = q;
  qw.x -= (fA * 0.12 + fB * 0.055) * lift * turb;
  qw.y -= (fA * 0.08 + fB * 0.045) * tipLift * turb;

  // 1) Panza redonda y voluptuosa en la base (proporción fiel a la referencia).
  vec2 bellyC = vec2(0.01, 0.30);
  float dBelly = length((qw - bellyC) / vec2(0.385, 0.315)) - 1.0;
  dBelly *= 0.31;

  // 2) Cresta principal alta barrida en S elegante hacia arriba-derecha (sin cuerno derecho extra).
  float tipStretch = 0.95 + 0.13 * vnoise(vec2(t * speed * 0.58, 4.71)) * turb;
  float tipCurl = 0.21 + (vnoise(vec2(t * speed * 0.46, 11.3)) - 0.5) * 0.11 * turb;
  float ny1 = clamp((qw.y - 0.24) / (0.80 * tipStretch), 0.0, 1.0);
  // Curva S limpia: cintura levemente a la izquierda, punta afilada barrida hacia la derecha.
  float spineX = -0.075 * sin_free_arch(ny1) + tipCurl * pow(ny1, 1.48);
  float rCrest = mix(0.285, 0.008, pow(ny1, 0.86)) * (1.0 - 0.18 * pow(ny1, 2.0));
  float yCap1 = max(0.0, qw.y - (0.24 + 0.80 * tipStretch));
  float yLow1 = max(0.0, 0.22 - qw.y);
  float dCrest = length(vec2(qw.x - spineX, yCap1 + yLow1)) - rCrest;

  // 3) Lengua lateral izquierda icónica (hombro izquierdo afilado con ritmo propio).
  float leftPulse = 0.92 + 0.20 * vnoise(vec2(t * speed * 0.77, 21.9)) * turb;
  float ny2 = clamp((qw.y - 0.28) / (0.40 * leftPulse), 0.0, 1.0);
  float leftX = mix(-0.245, -0.255 + fC * 0.07 * turb, smoothstep(0.0, 1.0, ny2));
  float rLeft = mix(0.140, 0.006, pow(ny2, 0.82));
  float yCap2 = max(0.0, qw.y - (0.28 + 0.40 * leftPulse));
  float yLow2 = max(0.0, 0.26 - qw.y);
  float dLeft = length(vec2(qw.x - leftX, yCap2 + yLow2)) - rLeft;

  // 4) Muesca esculpida limpia entre la lengua izquierda y la cresta principal.
  float notchY = 0.61 + fB * 0.055 * turb;
  float dNotch = length((qw - vec2(-0.185, notchY)) / vec2(0.088, 0.125)) - 1.0;
  dNotch *= 0.088;

  // Unión limpia: flanco derecho 100% continuo y voluptuoso como la referencia; izquierda con muesca viva.
  float dOuter = smin(dBelly, dCrest, 0.095);
  dOuter = smin(dOuter, dLeft, 0.042);
  dOuter = smax(dOuter, -dNotch, 0.024);

  // Micro-ondulación ascendente solo en la parte superior para puntas vivas.
  dOuter += (fB * 0.018 + fC * 0.012) * tipLift * turb;

  // Relieve 3D abombado tipo joya/vidrio líquido.
  float bevel = smoothstep(0.0, -0.15, dOuter);
  float dome = pow(clamp(bevel, 0.0, 1.0), 0.52);

  // Surco interior en S profundo (separa la cinta superior-izquierda de la cuna central).
  vec2 fP1 = vec2(-0.19, 0.20);
  vec2 fP2 = vec2(-0.02 + fA * 0.035 * turb, 0.43 + fB * 0.025 * turb);
  vec2 fP3 = vec2( 0.11 + fC * 0.035 * turb, 0.64);
  float dFold = smin(sdSegment(qw, fP1, fP2), sdSegment(qw, fP2, fP3), 0.075);

  // Segundo pliegue curvo abrazando el corazón por la derecha (abrazo rubí inferior derecho).
  vec2 rP1 = vec2(0.06, 0.16);
  vec2 rP2 = vec2(0.18 + fB * 0.022 * turb, 0.36);
  vec2 rP3 = vec2(0.12 + fA * 0.025 * turb, 0.58);
  float dFoldR = smin(sdSegment(qw, rP1, rP2), sdSegment(qw, rP2, rP3), 0.065);

  float creaseL = exp(-pow(dFold  / 0.062, 2.0)) * smoothstep(0.12, 0.26, qw.y) * smoothstep(0.82, 0.56, qw.y);
  float creaseR = exp(-pow(dFoldR / 0.048, 2.0)) * smoothstep(0.10, 0.24, qw.y) * smoothstep(0.68, 0.44, qw.y);
  float foldDepth = clamp(max(creaseL * 1.0, creaseR * 0.85), 0.0, 1.0);

  // Relieve combinado (dos cintas rubí abombadas con valle esculpido en S).
  float relief = dome * (1.0 - 0.64 * foldDepth) + 0.045 * fA * lift * dome;

  // Corazón blanco esculpido en gota redonda que apunta suavemente hacia arriba-derecha.
  float coreScale = mix(0.86, 1.06, I);
  float coreTip = 0.46 * coreScale + (vnoise(vec2(t * speed * 0.84, 53.1)) - 0.5) * 0.055 * turb;
  float nyC = clamp((qw.y - 0.06) / max(coreTip - 0.06, 0.1), 0.0, 1.0);
  float coreX = mix(-0.015, 0.075 + fC * 0.035 * turb, pow(nyC, 1.45)) - 0.042 * sin_free_arch(nyC);
  float rCore = mix(0.145, 0.005, pow(nyC, 0.90)) * coreScale * (0.45 + 0.55 * smoothstep(0.0, 0.26, nyC));
  float yCapC = max(0.0, qw.y - coreTip);
  float yLowC = max(0.0, 0.06 - qw.y);
  float dCore = length(vec2((qw.x - coreX) / 0.96, yCapC + yLowC)) - rCore;

  return vec4(dOuter, relief, foldDepth, dCore);
}

// Chispas muy finas (sin sin()): nacen junto a la cresta y se apagan antes del borde.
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

    float side = (rnd.x - 0.5) * 2.0;
    float startX = side * mix(0.08, 0.26, rnd2.y) + 0.05;
    float startY = hScale * (0.48 + rnd.y * 0.42);

    float rise = hScale * (0.30 + rnd2.x * 0.34) * pow(u, 0.84);
    float driftN = vnoise(vec2(fi * 3.7 + cycle * 1.9, u * 2.6 - t * 0.38)) - 0.5;
    float sx = startX + side * 0.09 * u + driftN * 0.12 * u;
    float sy = startY + rise;

    vec2 d = p - vec2(sx, sy);
    d.y *= 0.85;
    float dist = length(d);

    float life = smoothstep(0.0, 0.16, u) * (1.0 - smoothstep(0.54, 1.0, u));
    float sz = mix(0.0052, 0.0095, rnd2.x) * (1.0 - 0.42 * u);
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

  // Máscara de borde: halo y chispas llegan a 0.0 exacto antes del borde del canvas.
  float edgeX = smoothstep(0.02, 0.17, vUv.x) * smoothstep(0.98, 0.83, vUv.x);
  float edgeY = smoothstep(0.02, 0.15, vUv.y) * smoothstep(0.98, 0.82, vUv.y);
  float edgeMask = edgeX * edgeY;

  float I = clamp(uIntensity, 0.0, 1.0);
  // Con 0.15 ya es una joya viva y proporcionada; 0.35 / 0.55 / 0.75 / 1.0 escalan con claridad.
  float hScale = mix(0.68, 1.14, pow(I, 0.80));
  float wScale = mix(0.80, 1.08, I);
  float speed  = mix(0.92, 1.50, I);
  float t = uTime;

  // Flujo ascendente evaluado UNA sola vez por píxel (3x más liviano para Android gama media).
  vec2 q0 = vec2(p.x / wScale, (p.y - 0.04) / hScale);
  vec3 flow = vec3(
    fbm2(vec2(q0.x * 2.10 + 3.17, q0.y * 1.95 - t * speed * 1.00)) - 0.5,
    fbm2(vec2(q0.x * 3.40 + 17.5, q0.y * 3.10 - t * speed * 1.43)) - 0.5,
    vnoise(vec2(q0.x * 2.40 + 29.3, q0.y * 2.20 - t * speed * 1.87)) - 0.5
  );

  vec4 sc = flameScene(p, hScale, wScale, I, speed, t, flow);
  float dOuter    = sc.x;
  float relief    = sc.y;
  float foldDepth = sc.z;
  float dCore     = sc.w;

  // Normales 3D suaves sobre el relieve esculpido (sin serrucho en las puntas finas).
  vec2 eps = vec2(0.017, 0.0);
  float rx = flameScene(p + eps.xy, hScale, wScale, I, speed, t, flow).y;
  float ry = flameScene(p + eps.yx, hScale, wScale, I, speed, t, flow).y;
  float nWeight = mix(2.4, 4.4, smoothstep(0.0, -0.055, dOuter));
  vec3 N = normalize(vec3((relief - rx) * nWeight, (relief - ry) * nWeight, 0.56));

  // Iluminación de estudio sobre rubí-vidrio: luz principal arriba-izquierda + contraluces.
  vec3 L1 = normalize(vec3(-0.56, 0.66, 0.50));
  vec3 L2 = normalize(vec3( 0.68,  0.18, 0.48));
  vec3 V  = vec3(0.0, 0.0, 1.0);
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);

  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  // Brillos especulares nítidos y estrechos (vidrio líquido pulido, sin lavar el rojo a rosa).
  float specSharp1 = pow(max(dot(N, H1), 0.0), 46.0);
  float specSharp2 = pow(max(dot(N, H2), 0.0), 36.0);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

  // Paleta estricta ELESFIT (solo #000 en sombra interna, #A13036, #E6454D y #FFFFFF; cero amarillo/naranja).
  const vec3 C_SHADOW = vec3(0.2000, 0.0480, 0.0560); // #A13036 sombreado con #000 (solo interior)
  const vec3 C_DEEP   = vec3(0.6314, 0.1882, 0.2118); // #A13036
  const vec3 C_RED    = vec3(0.9020, 0.2706, 0.3020); // #E6454D
  const vec3 C_WHITE  = vec3(1.0000, 1.0000, 1.0000); // #FFFFFF

  // Silueta esculpida limpia con base suavemente fundida abajo (sin corte recto).
  float baseSoft = smoothstep(-0.05, 0.09, p.y);
  float bodyA = smoothstep(0.015, -0.018, dOuter) * baseSoft;

  // Sombreado rubí profundo y saturado: surco S oscuro → rojo profundo #A13036 → rojo vivo #E6454D.
  float shade = clamp(0.18 + 0.86 * diff1 + 0.36 * diff2 - 0.72 * foldDepth, 0.0, 1.0);
  vec3 bodyCol = mix(C_SHADOW, C_DEEP, smoothstep(0.04, 0.44, shade));
  bodyCol = mix(bodyCol, C_RED, smoothstep(0.38, 0.86, shade));

  // Borde biselado en rojo profundo hacia la silueta exterior (emula el canto pulido de la referencia,
  // pero en rojo profundo puro para nunca crear aro negro sobre tarjetas de vidrio).
  float rimBevel = smoothstep(-0.065, -0.008, dOuter);
  bodyCol = mix(bodyCol, mix(C_SHADOW, C_DEEP, 0.58), rimBevel * 0.52);

  // Luz roja interna que irradia desde el corazón blanco hacia las paredes rubí cercanas.
  float innerDist = max(0.0, dCore);
  float innerGlow = exp(-innerDist * 10.0) * mix(0.38, 0.70, I);
  bodyCol = mix(bodyCol, C_RED, clamp(innerGlow * 0.65, 0.0, 0.75));

  // Filo luminoso fino en el pliegue derecho junto al corazón (en blanco/rojo, cero dorado).
  float rightLip = smoothstep(0.09, 0.02, abs(dCore - 0.045)) * smoothstep(0.0, 0.14, q0.x) * smoothstep(0.22, 0.48, q0.y) * smoothstep(0.66, 0.44, q0.y);
  bodyCol = mix(bodyCol, mix(C_RED, C_WHITE, 0.82), clamp(rightLip * 0.65, 0.0, 0.70));

  // Reflejos especulares cristalinos nítidos corriendo por la cresta izquierda y la mejilla derecha.
  float gloss = (specSharp1 * 1.15 + specSharp2 * 0.52) * (1.0 - 0.65 * foldDepth);
  bodyCol = mix(bodyCol, C_WHITE, clamp(gloss * mix(0.75, 1.0, I), 0.0, 0.94));
  // Sutil brillo Fresnel rojo en el canto interno para vida sobre fondo oscuro.
  bodyCol = mix(bodyCol, C_RED, clamp(fresnel * smoothstep(0.0, -0.08, dOuter) * 0.28, 0.0, 0.35));

  // Corazón blanco esculpido en gota llena: blanco puro al centro, borde suave rosado-rojo.
  float coreA = smoothstep(0.014, -0.018, dCore) * bodyA;
  float coreInner = smoothstep(0.0, -0.072, dCore);
  float coreSpec = pow(max(dot(N, H1), 0.0), 22.0);
  vec3 coreCol = mix(mix(C_RED, C_WHITE, 0.58), C_WHITE, smoothstep(0.06, 0.62, coreInner + coreSpec * 0.35));
  bodyCol = mix(bodyCol, coreCol, coreA);

  // Volutas sutiles de fuego que se desprenden de la punta superior y se apagan.
  float wispY = smoothstep(0.74 * hScale, 1.04 * hScale, p.y) * (1.0 - smoothstep(1.06 * hScale, 1.32 * hScale, p.y));
  float wispX = exp(-pow((p.x - 0.18 * wScale) / (0.14 * wScale), 2.0));
  float wispN = fbm2(vec2(p.x * 4.6 + 9.2, p.y * 4.2 - t * speed * 1.75));
  float wispA = smoothstep(0.58, 0.86, wispN) * wispY * wispX * mix(0.18, 0.52, I);
  vec3 wispCol = mix(C_DEEP, C_RED, smoothstep(0.58, 0.85, wispN));

  // Halo rojo tenue y amplio alrededor de la llama (sin parpadeo, cero corte contra el borde).
  vec2 haloP = vec2((p.x - 0.02) / (0.76 * mix(0.86, 1.15, I)), (p.y - 0.38 * hScale) / (0.76 * hScale + 0.16));
  float haloBreath = 0.97 + 0.03 * vnoise(vec2(t * 0.44, 2.71));
  float haloA = pow(max(0.0, 1.0 - smoothstep(0.0, 1.06, length(haloP))), 2.2) * mix(0.24, 0.48, I) * haloBreath;
  vec3 haloCol = mix(C_DEEP, C_RED, 0.50);

  // Composición Porter-Duff con alfa premultiplicado (cero borde oscuro sobre vidrio).
  vec3 outRGB = haloCol * haloA;
  float outA = haloA;

  outRGB = wispCol * wispA + outRGB * (1.0 - wispA);
  outA   = wispA + outA * (1.0 - wispA);

  outRGB = bodyCol * bodyA + outRGB * (1.0 - bodyA);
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
    else if (motionQuery.removeListener) motionQuery.removeListener(onMotionChange);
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

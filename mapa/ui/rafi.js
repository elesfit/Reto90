/* Módulo reutilizable de Rafi (mascota ELESFIT 90).
   Separado de la racha, la animación de inicio y la guía para que todos usen el mismo dibujo.
   - Fuego en vivo en WebGL 1 (bucle exacto de 3 s): crearRafi(lado) + capasRafi(seg, opts)
   - Imágenes quietas en ui/rafi/fijas/: dia-0..90.webp, cara-*.webp y chico-*.webp (<= 40 px). */

export const RAFI_ETAPAS = Object.freeze([0, 1, 7, 14, 30, 60, 90]);
export const RAFI_CARAS = Object.freeze(["calma", "medio", "cerrados", "guino", "risa", "triste", "sorpresa", "decidido"]);
export const RAFI_CHICOS = Object.freeze(["calma", "cerrados", "risa", "triste"]);
export const RAFI_DURACION = 3;

const CARA_A_CHICO = {
  calma: "calma",
  medio: "cerrados",
  cerrados: "cerrados",
  guino: "calma",
  risa: "risa",
  triste: "triste",
  sorpresa: "calma",
  decidido: "calma",
};

/** Hito de racha correspondiente a una cantidad de días. */
export function etapaRafi(dias = 0) {
  const n = Number(dias);
  if (!Number.isFinite(n) || n <= 0) return 0;
  let etapa = 0;
  for (const d of RAFI_ETAPAS) if (d <= n) etapa = d;
  return etapa;
}

/** Ruta de la imagen fija de Rafi (.webp). Para 40 px o menos usar { chico: true }. */
export function rafiFijaSrc({ dia, cara, chico = false, base = "ui/rafi/fijas/" } = {}) {
  const prefijo = base.endsWith("/") ? base : `${base}/`;
  if (chico) {
    const c = Object.hasOwn(CARA_A_CHICO, cara) ? CARA_A_CHICO[cara] : "calma";
    return `${prefijo}chico-${c}.webp`;
  }
  if (cara && RAFI_CARAS.includes(cara)) return `${prefijo}cara-${cara}.webp`;
  if (dia !== undefined) return `${prefijo}dia-${etapaRafi(dia)}.webp`;
  return `${prefijo}cara-calma.webp`;
}

// Datos de cuadros y brasas (72 cuadros a 24 fps = bucle de 3 s).
const TAU2 = Math.PI * 2;
const BRASAS = (() => {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  r(); r();
  return [...Array(26)].map((_, i) => ({
    v: i % 3 ? 1 : 2,
    f: r(),
    x: r() * 2 - 1,
    y: r(),
    sube: 560 + 520 * r(),
    ola: 26 + 50 * r(),
    fase: r() * 6.28,
    giros: 1 + Math.floor(r() * 2),
    r: 9 + 13 * r() * r() + (i % 5 === 0 ? 8 : 0),
  }));
})();

const bajar = (d, k) => (k === 1 ? d : d.replace(/(-?\d+) (-?\d+)/g, (_, x, y) => `${x} ${y < 1000 ? Math.round(1000 - (1000 - y) * k) : y}`));

function calcularPuntas(F) {
  const p = F.cuadros.map((c) => {
    let m = [1023, 9999];
    for (const s of c[0].split("Z")) {
      if (s.length < 400) continue;
      for (const [, x, y] of s.matchAll(/(-?\d+) (-?\d+)/g)) if (+y < m[1]) m = [+x, +y];
    }
    return m;
  });
  const n = p.length;
  return p.map((_, i) => {
    let x = 0, y = 0, w = 0;
    for (let k = -4; k <= 4; k++) {
      const g = 5 - Math.abs(k), q = p[(i + k + n) % n];
      x += q[0] * g; y += q[1] * g; w += g;
    }
    return [x / w, y / w];
  });
}

function brasas(u, llama, dur) {
  const n = Math.round(6 + 20 * Math.max(0, (llama - 0.4) / 0.6));
  return BRASAS.slice(0, n).map((b) => {
    const k = (u / dur * b.v + b.f) % 1;
    const y0 = 1000 - (520 * b.y) * llama;
    const w = 430 - 300 * b.y;
    const viva = Math.min(1, k * 8) * Math.pow(1 - k, 0.8);
    const chispa = 0.82 + 0.18 * Math.sin(TAU2 * k * 5 + b.fase);
    return {
      x: Math.round(1023 + b.x * w * (1 + 0.35 * k) + b.ola * Math.sin(TAU2 * k * b.giros + b.fase) * (0.3 + k)),
      y: Math.round(y0 - b.sube * (0.45 + 0.55 * llama) * Math.pow(k, 0.85)),
      r: +(b.r * (1 - 0.55 * k)).toFixed(1),
      color: k < 0.3 ? "#FFD6CF" : k < 0.6 ? "#FF9C9C" : k < 0.82 ? "#E6454D" : "#A13036",
      opacidad: +(viva * chispa).toFixed(2),
    };
  });
}

let datosCache = null;
let puntasCache = null;
let cargaEnCurso = null;

/** Permite inyectar datos ya cargados (útil en pruebas o entornos con JSON precargado). */
export function establecerDatosRafi(datos) {
  if (!datos || !Array.isArray(datos.cuadros) || !datos.cuadros.length || !datos.expresiones) {
    throw new TypeError("Datos de Rafi no válidos");
  }
  datosCache = datos;
  puntasCache = calcularPuntas(datos);
  return datosCache;
}

export function datosRafiListos() {
  return Boolean(datosCache);
}

/** Carga una sola vez ui/rafi/rafi-fuego.json y lo cachea para todos los usos de Rafi. */
export function cargarDatosRafi(url = new URL("./rafi/rafi-fuego.json", import.meta.url)) {
  if (datosCache) return Promise.resolve(datosCache);
  if (globalThis.RAFI_FUEGO?.cuadros?.length) return Promise.resolve(establecerDatosRafi(globalThis.RAFI_FUEGO));
  if (!cargaEnCurso) {
    cargaEnCurso = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`No se pudo cargar Rafi (${res.status})`);
        return res.json();
      })
      .then((json) => establecerDatosRafi(json))
      .catch((err) => {
        cargaEnCurso = null;
        throw err;
      });
  }
  return cargaEnCurso;
}

/** Calcula forma, luz, brasas, cuerpo, rasgos y expresión para el instante `seg`. */
export function capasRafi(seg, { cara = "calma", llama = 1 } = {}, datos = datosCache) {
  const F = datos || (globalThis.RAFI_FUEGO?.cuadros?.length ? establecerDatosRafi(globalThis.RAFI_FUEGO) : null);
  if (!F) throw new Error("Falta cargar los datos de Rafi (cargarDatosRafi)");
  const PUNTAS = F === datosCache && puntasCache ? puntasCache : calcularPuntas(F);
  const DUR = F.cuadros.length / F.fps;
  const u = ((seg % DUR) + DUR) % DUR;
  const idx = Math.floor(u * F.fps + 1e-6) % F.cuadros.length;
  const c = F.cuadros[idx];
  const a = TAU2 * u / DUR;
  // rebote: sube, cae y se aplasta; la cara llega un poco después
  const b = Math.sin(a * 2 - 0.5) + 0.35 * Math.sin(a * 3 + 1);
  const b2 = Math.sin(a * 2 - 1.2) + 0.35 * Math.sin(a * 3 + 0.4);
  const v = Math.cos(a * 2 - 0.5);
  const gx = 20 * Math.sin(a - 0.4) + 10 * Math.sin(a * 3);
  const n = (x) => x.toFixed(3);
  // luz: crece cuando la llama crece, con un titileo suave (nunca parpadeo brusco)
  const [px, py0] = PUNTAS[idx];
  const py = py0 < 1000 ? 1000 - (1000 - py0) * llama : py0;
  const fuerza = (0.72 + 0.28 * llama) * (0.84 + 0.26 * (640 - py0) / 400 + 0.05 * Math.sin(a * 7) + 0.03 * Math.sin(a * 11 + 1));
  return {
    luzAmbiente: { cx: 1023, cy: Math.round(1180 - 130 * llama), r: Math.round(1010 * (0.9 + 0.1 * fuerza)), opacidad: +(Math.max(0, Math.min(1, 0.55 + 1.7 * (fuerza - 0.86)))).toFixed(3) },
    luzPunta: { cx: Math.round(px), cy: Math.round(py + 130), r: Math.round(520 * (0.85 + 0.12 * fuerza)), opacidad: +Math.max(0, Math.min(1, 0.5 + 1.5 * (fuerza - 0.86))).toFixed(3) },
    capucha: F.capucha,
    caraPath: F.cara,
    brasas: brasas(u, llama, DUR),
    fuegoMedio: bajar(c[4], llama),
    fuegoCentro: bajar(c[5], llama),
    borde: +(1.15 * fuerza).toFixed(3),
    calor: +Math.min(0.5, 0.12 * fuerza).toFixed(3),
    contorno: bajar(c[0], llama),
    llama: bajar(c[1], llama),
    sombra: bajar(c[2], llama),
    luz: bajar(c[3], llama),
    expresion: F.expresiones[cara] || F.expresiones.calma,
    cuerpo: `translate(${n(1023 + 10 * Math.sin(a + 0.5))} ${n(1735 - 26 * b)}) rotate(${n(2.2 * Math.sin(a - 0.2))}) scale(${n(1 - 0.028 * v)} ${n(1 + 0.034 * v)}) translate(-1023 -1735)`,
    rasgos: `translate(${n(gx)} ${n(-9 * (b2 - b) - 8 * b2)})`,
  };
}

// Fuego de Rafi calculado punto por punto en la placa de video (WebGL 1). Bucle exacto de 3 s.
export const FUEGO_FRAG = `precision highp float;
uniform vec2 res; uniform float t, llama; uniform vec2 mira; uniform mat3 inv;
const float P = 4.0;
float h1(vec2 p){ p = fract(p*vec2(.1031,.1130)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y*3.7); }
vec2 g2(vec2 c, float per){ c.y = mod(c.y, per); float a = 6.2831*h1(c+vec2(17.3,5.1)); return vec2(cos(a), sin(a)); }
float gn(vec2 p, float per){ vec2 i=floor(p), f=fract(p), u=f*f*f*(f*(f*6.-15.)+10.);
  return 1.5*mix(mix(dot(g2(i,per),f), dot(g2(i+vec2(1,0),per),f-vec2(1,0)),u.x), mix(dot(g2(i+vec2(0,1),per),f-vec2(0,1)), dot(g2(i+vec2(1,1),per),f-vec2(1,1)),u.x),u.y); }
// ruido que sube: v = periodos enteros por bucle
float sube(vec2 p, float v){ p.y -= t*P*v; return gn(p,P) + .5*gn(p*2.+vec2(3.7,0.),P*2.) + .25*gn(p*4.+vec2(9.1,0.),P*4.); }
float lento(vec2 p, float v){ p.y -= t*P*v; return gn(p,P); }
float suave(float a,float b,float x){ return smoothstep(a,b,x); }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
void main(){
  vec2 v = vec2(gl_FragCoord.x, res.y-gl_FragCoord.y)/res*vec2(1900.,2375.)+vec2(73.,-300.);
  v = (inv*vec3(v,1.)).xy;
  float x = (v.x-1023.)/400., y = (1735.-v.y)/400.;           // y=0 base, cara centrada en y=1
  float k = clamp((llama-.42)/.58,0.,1.), H = 2.12 + 1.33*k;                                  // altura de la llama
  float s = clamp((y-.9)/(H-.9),0.,1.6), alto = suave(.0,.55,s);
  // el aire: ondula mas cuanto mas arriba
  float w1 = lento(vec2(x*.55, y*.62), 1.), w2 = lento(vec2(x*1.3+5., y*1.1+2.), 1.);
  float xx = x + mix(.6,1.,k)*(.56*w1+.08*w2)*suave(.12,1.,s);
  float pulso = .14*sin(6.2831*t*2.+.6)+.09*sin(6.2831*t*3.+2.);
  // cuerpo redondo + llama que se afina, unidos sin costura
  float cuerpo = (1.-length(vec2(x/1.25,(y-1.1)/(y<1.1?1.10:1.12))))*1.10;
  float q = clamp((y-1.0)/(H+pulso-1.0),0.,1.);
  float cono = smin(1.06*pow(max(1.-q,1e-4),.90)*(1.-.22*sin(3.1416*q))-sqrt(xx*xx+.006), (H+pulso-y)*.55, .16);
  cono = smin(cono, (y-1.30)*1.0, .30);
  float m0 = clamp(.5+.5*(cuerpo-cono)/.40,0.,1.), d = mix(cono,cuerpo,m0)+.40*m0*(1.-m0);
  // lenguas: muerden el borde y se desprenden
  float l1 = lento(vec2(xx*1.55, y*.80+1.), 1.), l2 = lento(vec2(xx*3.1+2., y*1.35), 1.);
  float lados = suave(.25,1.5,y);
  float n = .70*l1+.03*l2; n = n<0. ? n*(1.-.85*suave(.10,.34,d)) : n;   // nunca abre agujeros en el medio
  float I = d + n*(.09*lados+mix(.32,.46,k)*alto) - .04*alto;
  float a = suave(-.012, mix(.022,.05,alto), I);
  // un solo cuerpo: rojo vivo, filo de luz que se apaga hacia adentro y centro que se oscurece de a poco (la cara no tiene borde)
  float dentro = max(I,0.), arriba = suave(.2,1.7,y);
  vec3 c = mix(vec3(.80,.03,.07), vec3(1.,.07,.11), suave(.0,1.1,y));
  vec2 pc = vec2((x-mira.x*.20)*(1.+.30*max(y-1.,0.)), y-1.0+mira.y*.13);   // mira: la sombra acompaña a los ojos
  float rc = length(vec2(pc.x/.92, pc.y/(pc.y>0.?1.02:.84)));
  c = mix(c, vec3(1.,.30,.31), .62*exp(-pow(length(vec2(xx*1.5,(y-2.02)*.95))/.62,2.))*mix(.6,1.,k));   // corazon claro de la llama
  c = mix(c, vec3(.55,.02,.06), 1.-suave(.62,1.22,rc));
  c = mix(c, vec3(.135,.025,.05), 1.-suave(.18,.98,rc));
  c = mix(c, vec3(1.,.55,.52), (.30+.45*arriba)*exp(-dentro*9.)*(1.-.35*alto));
  // resplandor: nace en el cuerpo y se derrama
  float f = max(0.,-mix(I,d,.75)+.02), late = .90+.07*sin(6.2831*t*5.)+.05*sin(6.2831*t*8.+1.);
  float lejos = max(0., length(vec2(x,(y-1.35)*.72))-.9);
  float g = ((.34*exp(-f*4.2)*exp(-max(0.,y-H-.15)*2.5))+.20*exp(-f*2.0)*exp(-lejos*1.3))*late*mix(.62,1.08,k);
  vec2 m = gl_FragCoord.xy/res; g *= suave(0.,.10,m.x)*suave(1.,.90,m.x)*suave(0.,.05,m.y)*suave(1.,.93,m.y);
  vec3 gc = vec3(.95,.03,.07);
  float A = a+(1.-a)*g; gl_FragColor = vec4(c*a+gc*g*(1.-a), A);
}`;

/** Crea un dibujante de Rafi en WebGL 1. Devuelve `null` si el dispositivo no tiene WebGL.
 *  Llamá `destruir()` al cerrar para liberar el contexto WebGL. */
export function crearRafi(lado = 480) {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = lado;
  cv.height = Math.round(lado * 1.25);
  let gl = null;
  try {
    gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
  } catch {
    gl = null;
  }
  if (!gl) return null;

  let destroyed = false;
  let vs = null, fs = null, p = null, buf = null;
  try {
    const sh = (type, src) => {
      const o = gl.createShader(type);
      gl.shaderSource(o, src);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || "Error de shader");
      return o;
    };
    vs = sh(gl.VERTEX_SHADER, "attribute vec2 q;void main(){gl_Position=vec4(q,0.,1.);}");
    fs = sh(gl.FRAGMENT_SHADER, FUEGO_FRAG);
    p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, "q");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "Error al enlazar programa");
    gl.useProgram(p);
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, "q");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  } catch {
    try { gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch {}
    cv.width = 0; cv.height = 0;
    return null;
  }

  const U = (n) => gl.getUniformLocation(p, n);
  const ur = U("res"), ut = U("t"), ul = U("llama"), ui = U("inv"), um = U("mira");
  gl.viewport(0, 0, cv.width, cv.height);
  gl.uniform2f(ur, cv.width, cv.height);

  const cache = new Map();
  const P2 = (d) => {
    let q = cache.get(d);
    if (!q) cache.set(d, (q = new Path2D(d)));
    return q;
  };

  function pintar(ctx, c, seg, { llama = 1, lado: L = lado, mira = [0, 0] } = {}) {
    if (destroyed) return;
    const n = c.cuerpo.match(/-?[\d.]+/g).map(Number);
    const M = new DOMMatrix().translate(n[0], n[1]).rotate(n[2]).scale(n[3], n[4]).translate(-1023, -1735);
    const I = M.inverse();
    const e = L / 1900;
    gl.uniform1f(ut, ((seg / 3) % 1 + 1) % 1);
    gl.uniform1f(ul, llama);
    gl.uniform2f(um, mira[0], mira[1]);
    gl.uniformMatrix3fv(ui, false, [I.a, I.b, 0, I.c, I.d, 0, I.e, I.f, 1]);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    ctx.save();
    ctx.scale(e, e);
    ctx.translate(-73, 300);
    // brasas: chispas alargadas que se enfrían
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const b of c.brasas.filter((_, i) => i % 5 === 0)) {
      const col = { "#FFD6CF": "#ff9a92", "#FF9C9C": "#ff4b50", "#E6454D": "#ff1a26", "#A13036": "#a00812" }[b.color] || b.color;
      const R = b.r * 4.5;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, col);
      g.addColorStop(0.13, col);
      g.addColorStop(0.24, "rgba(255,26,38,.5)");
      g.addColorStop(1, "rgba(200,0,16,0)");
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(0.82, 1.25);
      ctx.globalAlpha = b.opacidad;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, 7);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.drawImage(cv, 73, -300, 1900, 2375);

    ctx.transform(M.a, M.b, M.c, M.d, M.e, M.f);
    ctx.lineJoin = "round";
    const r = c.rasgos.match(/-?[\d.]+/g).map(Number);
    ctx.translate(r[0] + mira[0] * 118, r[1] + mira[1] * 62);
    if (mira[0]) {
      ctx.translate(1023, 0);
      ctx.scale(1 - 0.07 * Math.abs(mira[0]), 1);
      ctx.translate(-1023, 0);
    }
    const x = c.expresion;
    const ojos = P2(x.ojos);
    ctx.fillStyle = "#fff";
    ctx.fill(ojos, "evenodd");
    ctx.fill(P2(x.blanco));
    ctx.fill(P2(x.boca), "evenodd");
    ctx.fillStyle = "#ff1f2b";
    ctx.fill(P2(x.lengua));
    ctx.restore();
  }

  function destruir() {
    if (destroyed) return;
    destroyed = true;
    cache.clear();
    try {
      if (buf) gl.deleteBuffer(buf);
      if (p) gl.deleteProgram(p);
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { /* ya liberado */ }
    cv.width = 0;
    cv.height = 0;
  }

  return { pintar, lienzo: cv, destruir };
}

/** Carga datos y crea un dibujante WebGL en un solo paso. Si WebGL no existe, `rafi` es `null`. */
export async function prepararRafi(lado = 480, { url } = {}) {
  const datos = await cargarDatosRafi(url);
  const rafi = crearRafi(lado);
  return {
    rafi,
    capas: (seg, opciones) => capasRafi(seg, opciones, datos),
    destruir() { rafi?.destruir(); },
  };
}

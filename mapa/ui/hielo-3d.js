/* La llama congelada: el hielo toma la forma de Rafi, con grosor, y él queda dormido adentro. Ya nace partido en trozos irregulares
   (chicos cerca del golpe, grandes lejos), así al romperse se separan de verdad y dejan ver su fuego. WebGL propio, sin librerías.
   La idea del hielo que aclara en lo fino y se hunde en azul en lo grueso sale de la receta 212 de github.com/petergpt/cpp-3d-styles (MIT); no se copió código. */
import { FORMAS } from "./rafi-plano.js";
const { sin, cos, PI, hypot, max, min, sqrt, abs, sign } = Math, TAU = PI * 2, azar = (n) => abs(sin(n * 127.1 + 3.7) * 43758.5) % 1, LADO = 900, DENTRO = 512;
const area = (P) => P.reduce((s, [x, y], i) => { const [a, b] = P[(i + 1) % P.length]; return s + x * b - a * y; }, 0) / 2;
/** Arma los trozos una sola vez: silueta engordada, cortada en celdas alrededor del golpe, cada una con frente, dorso y canto. */
export function trozos() {
  const A = FORMAS.llama, s0 = sign(area(A)), S = A.map(([x, y], i) => { const a = A[(i + 95) % 96], b = A[(i + 1) % 96], tx = b[0] - a[0], ty = b[1] - a[1], l = hypot(tx, ty) || 1, g = .07 + .012 * sin(i * .33 + 1); return [x + ty / l * g * s0, y - tx / l * g * s0]; });
  const borde = (x, y) => { let d = 9; for (let i = 0; i < 96; i++) { const [a, b] = S[i], [c, e] = S[(i + 1) % 96], u = c - a, v = e - b, k = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); d = min(d, hypot(x - a - u * k, y - b - v * k)); } return d; };
  const alto = (x, y) => { const q = min(1, borde(x, y) / .3); return .3 * sqrt(1 - (1 - q) ** 2) + .016 * sin(x * 8 + 1) * sin(y * 7 + .5) * q * q; };
  const golpe = [.1, -.76], sitios = [golpe]; [[.15, 5], [.36, 7], [.66, 8], [.92, 7]].forEach(([r, n], j) => { for (let i = 0; i < n; i++) { const a = TAU * (i + .7 * azar(j * 20 + i)) / n + j, q = r * (.85 + .3 * azar(j * 31 + i + 5)); sitios.push([golpe[0] + cos(a) * q, golpe[1] + sin(a) * q]); } });
  const corta = (P, nx, ny, k) => { const r = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], da = a[0] * nx + a[1] * ny - k, db = b[0] * nx + b[1] * ny - k; if (da <= 0) r.push(a); if (da * db < 0) { const t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return r; };
  const parejo = (P) => P.flatMap((a, i) => { const b = P[(i + 1) % P.length], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / .03)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
  return sitios.map((s, i) => {
    let P = S; sitios.forEach((o, j) => { if (i === j) return; const x = o[0] - s[0], y = o[1] - s[1], l = hypot(x, y); P = corta(P, x / l, y / l, ((s[0] + o[0]) * x + (s[1] + o[1]) * y) / 2 / l); }); if (P.length < 3 || abs(area(P)) < .0015) return null; P = parejo(P);
    const M = P.length, c = P.reduce((q, p) => [q[0] + p[0] / M, q[1] + p[1] / M], [0, 0]), zc = alto(...c) * .3, v = [], sg = sign(area(P)), e = .012;
    const red = [1, .9, .6, .3, 0].map((k) => P.map((p) => { const dx = p[0] - c[0], dy = p[1] - c[1], x = c[0] + dx * k, y = c[1] + dy * k, a = (alto(x + e, y) - alto(x - e, y)) / (2 * e), b = (alto(x, y + e) - alto(x, y - e)) / (2 * e), l = hypot(a, b, 1), q = k === 1 ? hypot(dx, dy) || 1 : Infinity; return [x - c[0], y - c[1], alto(x, y), -a / l, -b / l, 1 / l, dx / q, dy / q]; }));
    const pon = (...p) => { for (const q of p) for (const x of q) v.push(x); }, cara = (q, l) => [q[0], q[1], q[2] * (l > 0 ? 1 : -.35) - zc, q[3], q[4], q[5] * l, q[6], q[7], 0];
    for (const l of [1, -1]) for (let g = 0; g < 4; g++) for (let m = 0; m < M; m++) { const n = (m + 1) % M, a = cara(red[g][m], l), b = cara(red[g][n], l), d = cara(red[g + 1][m], l), f = cara(red[g + 1][n], l); pon(a, b, d, b, f, d); }
    for (let m = 0; m < M; m++) { const n = (m + 1) % M, x = (P[n][1] - P[m][1]) * sg, y = -(P[n][0] - P[m][0]) * sg, w = hypot(x, y) || 1, canto = (q, l) => { const k = cara(q, l); return [k[0], k[1], k[2], x / w, y / w, 0, 0, 0, 1]; }, a = canto(red[0][m], 1), b = canto(red[0][n], 1), d = canto(red[0][m], -1), f = canto(red[0][n], -1); pon(a, b, d, b, f, d); }
    return { c, zc, v: new Float32Array(v), lejos: hypot(s[0] - golpe[0], s[1] - golpe[1]), r: azar(i) };
  }).filter(Boolean);
}
const VERT = `attribute vec3 p,n,b;uniform mat3 g;uniform vec3 o;uniform float q,esc;varying vec3 N,L;varying vec2 U;varying float W,E;
void main(){vec3 m=p;m.xy+=b.xy*(.005-.011*q);vec3 w=g*m+o;N=g*normalize(n+vec3(b.xy*q*1.1,0.));L=p+o*0.;W=b.z;E=length(b.xy);float f=1./(1.-w.z*.42);vec2 s=(w.xy-vec2(0.,-.43))*f+vec2(0.,-.43);U=s;gl_Position=vec4(s.x*esc,-(s.y+.25)*esc,-w.z*.3,1.);}`;
const FRAG = `precision highp float;varying vec3 N,L;varying vec2 U;varying float W,E;uniform sampler2D T;uniform vec2 cel;uniform vec3 o;uniform float q,fuego,al,esc;
float pn(vec2 a,vec2 c,vec2 t,float b){vec2 d=abs(a-c)-t;return 1.-smoothstep(0.,b,length(max(d,0.)));}
float rn(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5);}
float ru(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(rn(i),rn(i+vec2(1,0)),f.x),mix(rn(i+vec2(0,1)),rn(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 n=normalize(N);if(n.z<0.)n=-n;vec2 loc=L.xy+cel;float fr=pow(1.-n.z,2.2);
vec2 d=U+n.xy*.085*(1.-.3*W);vec2 uv=vec2(d.x*esc*.5+.5,(-(d.y+.25)*esc)*.5+.5);vec2 k=n.xy*.008;
vec4 a=texture2D(T,uv);vec3 den=vec3(texture2D(T,uv+k).r,a.g,texture2D(T,uv-k).b);float hay=a.a;
float luzA=clamp(dot(n,normalize(vec3(-.5,-.72,.6)))*.6+.4,0.,1.);
vec3 hondo=mix(vec3(.05,.3,.62),vec3(.36,.76,.97),luzA);
vec3 c=mix(hondo,mix(den*vec3(.78,.94,1.)+hondo*.2,den+hondo*.07,fuego),hay*(.9-.45*fr));
float nube=ru(loc*5.)*.6+ru(loc*11.+3.)*.4;float esc2=smoothstep(.52,.9,nube+.55*smoothstep(-.28,.06,loc.y));c=mix(c,vec3(.84,.95,1.),esc2*.55*(1.-W));
c+=vec3(.75,.93,1.)*fr*.95;c=mix(c,vec3(.93,.985,1.),smoothstep(.55,.95,1.-n.z)*.75);
vec2 r=vec2(2.*n.z*n.x,-2.*n.z*n.y)/(1.15+2.*n.z*n.z-1.);c+=vec3(1.)*pn(r,vec2(-.42,.44),vec2(.1,.17),.06)*.85+vec3(.85,.95,1.)*pn(r,vec2(.62,-.3),vec2(.03,.22),.1)*.4;
c=mix(c,mix(vec3(.16,.58,.88),vec3(.62,.89,1.),luzA),W*.9);
c+=vec3(.9,.98,1.)*smoothstep(.55,1.,E)*q*.38;
float cerca=exp(-dot(U-vec2(0.,-.38),U-vec2(0.,-.38))*5.);c+=vec3(1.,.22,.06)*fuego*(W*.75+smoothstep(.6,1.,E)*q*.3+.05)*cerca;
c=min(c,vec3(1.));gl_FragColor=vec4(c,1.)*al*mix(.97,1.,fr);}`;
const gira = (a, b, c) => { const [A, B, C, D, E, G] = [cos(a), sin(a), cos(b), sin(b), cos(c), sin(c)]; return [C * E, C * G, -D, B * D * E - A * G, B * D * G + A * E, B * C, A * D * E + B * G, A * D * G - B * E, A * C]; };
let motor; function enciende() {
  if (motor !== undefined) return motor && !motor.gl.isContextLost() ? motor : null; motor = null; if (typeof document === "undefined") return null;
  try {
    const cv = document.createElement("canvas"); cv.width = cv.height = LADO; const gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
    const pr = gl.createProgram(); for (const [tipo, txt] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); gl.attachShader(pr, s); }
    ["p", "n", "b"].forEach((a, i) => gl.bindAttribLocation(pr, i, a)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    const u = Object.fromEntries(["g", "o", "q", "esc", "cel", "fuego", "al"].map((x) => [x, gl.getUniformLocation(pr, x)])), T = trozos(); for (const t of T) { t.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t.b); gl.bufferData(gl.ARRAY_BUFFER, t.v, gl.STATIC_DRAW); t.n = t.v.length / 9; t.v = null; }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const d = document.createElement("canvas"); d.width = d.height = DENTRO; motor = { cv, gl, u, d, T };
  } catch { motor = null; } return motor;
}
/** Lo arma de antemano, para que no se trabe al aparecer. */
export const preparaHielo = () => !!enciende();
/** Dibuja el hielo en medidas de Rafi. `dentro(c)`: lo que se ve adentro (`null` si ya salió). `pose(trozo)`: { x, y, z, a, b, g, q, al }: dónde está, cómo
    giró, `q` 1 si ya se separó. `fuego`: cuánto lo ilumina él. `abarca`: más chico, entran trozos más lejos. Devuelve false si el teléfono no puede. */
export function hielo(c, dentro, pose, fuego = 0, abarca = 1.15) {
  if (!enciende()) return false; const { cv, gl, u, d, T } = motor, q = d.getContext("2d"), s = DENTRO / 2 * abarca; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, DENTRO, DENTRO); if (dentro) { q.setTransform(s, 0, 0, s, DENTRO / 2, DENTRO / 2 + .25 * s); dentro(q); }
  if (dentro || motor.lleno !== false) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); motor.lleno = !!dentro; }
  gl.viewport(0, 0, LADO, LADO); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1f(u.esc, abarca); gl.uniform1f(u.fuego, fuego);
  for (const t of T) { const o = { x: 0, y: 0, z: 0, a: 0, b: 0, g: 0, q: 0, al: 1, ...pose(t) }; if (o.al <= 0) continue; gl.bindBuffer(gl.ARRAY_BUFFER, t.b); for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); gl.uniformMatrix3fv(u.g, false, gira(o.a, o.b, o.g)); gl.uniform3f(u.o, t.c[0] + o.x, t.c[1] + o.y, t.zc + o.z); gl.uniform2f(u.cel, t.c[0], t.c[1]); gl.uniform1f(u.q, o.q); gl.uniform1f(u.al, o.al); gl.drawArrays(gl.TRIANGLES, 0, t.n); }
  c.drawImage(cv, -1 / abarca, -.25 - 1 / abarca, 2 / abarca, 2 / abarca); return true;
}

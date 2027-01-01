// Fuego de Rafi calculado punto por punto en la placa de video (WebGL 1). Bucle exacto de 3 s.
// crearRafi(lado) -> { pintar(ctx, capas, segundos, { llama, lado, mira }) }
// mira: [x, y] de -1 a 1; [0, 0] mira al frente y dibuja exactamente lo aprobado.
const FUEGO_FRAG = `precision highp float;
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
export function crearRafi(lado) {
  const cv = document.createElement('canvas'); cv.width = lado; cv.height = Math.round(lado * 1.25);
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const liberar = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
  try {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 q;void main(){gl_Position=vec4(q,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FUEGO_FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("WebGL"); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'q'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'q'), 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(p, n), ur = U('res'), ut = U('t'), ul = U('llama'), ui = U('inv'), um = U('mira');
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(ur, cv.width, cv.height);
    function reducir(ancho) {
      cv.width = ancho;
      cv.height = Math.round(ancho * 1.25);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(ur, cv.width, cv.height);
    }
    function pintar(ctx, c, seg, { llama = 1, lado: L = lado, mira = [0, 0] } = {}) {
      const M = matrizCuerpo(c), I = M.inverse(), e = L / 1900;
      gl.uniform1f(ut, (seg / 3) % 1); gl.uniform1f(ul, llama); gl.uniform2f(um, mira[0], mira[1]); gl.uniformMatrix3fv(ui, false, [I.a, I.b, 0, I.c, I.d, 0, I.e, I.f, 1]); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.save(); ctx.scale(e, e); ctx.translate(-73, 300);
      // brasas: chispas alargadas que se enfrian
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const b of c.brasas.filter((_, i) => i % 5 === 0)) { const col = { '#FFD6CF': '#ff9a92', '#FF9C9C': '#ff4b50', '#E6454D': '#ff1a26', '#A13036': '#a00812' }[b.color] || b.color, R = b.r * 4.5, g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, col); g.addColorStop(.13, col); g.addColorStop(.24, 'rgba(255,26,38,.5)'); g.addColorStop(1, 'rgba(200,0,16,0)'); ctx.save(); ctx.translate(b.x, b.y); ctx.scale(.82, 1.25); ctx.globalAlpha = b.opacidad; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.restore(); }
      ctx.restore();
      ctx.drawImage(cv, 73, -300, 1900, 2375);

      pintarRasgos(ctx, c, M, mira);
    }
    return { pintar, lienzo: cv, liberar, reducir, perdido: () => gl.isContextLost() };
  } catch {
    liberar();
    return null;
  }
}

function matrizCuerpo(c) {
  const [x, y, giro, sx, sy] = c.cuerpo.match(/-?[\d.]+/g).map(Number);
  return new DOMMatrix().translate(x, y).rotate(giro).scale(sx, sy).translate(-1023, -1735);
}

export const SIN_RASGOS = { ojos: "", blanco: "", boca: "", lengua: "" };
/** Cuánto se corre y gira la cara en este instante, en % del cuadro, para dibujarla por fuera. */
export function lugarCara(c) {
  const M = matrizCuerpo(c), [dx, dy] = c.rasgos.match(/-?[\d.]+/g).map(Number), p = M.transformPoint({ x: 1023 + dx, y: 1327 + dy });
  return { x: ((p.x - 1023) / 19).toFixed(3), y: ((p.y - 1327) / 23.75).toFixed(3), giro: (Math.atan2(M.b, M.a) * 180 / Math.PI).toFixed(2) };
}

// El encuadre modifica los rasgos originales alrededor de su centro, sin alterar el fuego.
export function colocarRasgos(c, { escala, giro, foco, desplazamiento, trazar }) {
  const centro = matrizCuerpo(c).inverse().transformPoint({ x: 1023, y: 411 * 1900 / 480 - 300 });
  const [dx, dy] = c.rasgos.match(/-?[\d.]+/g).map(Number);
  const origen = 1380 + desplazamiento;
  c.gesto = {
    x: 1023 + (centro.x - dx - 1023) * foco,
    y: origen + (centro.y - dy - origen) * foco,
    giro, escala, trazar,
  };
}

const cache = new Map(), P2 = d => { let q = cache.get(d); if (!q) cache.set(d, q = new Path2D(d)); return q; };
function pintarRasgos(ctx, c, M, mira = [0, 0]) {
  ctx.transform(M.a, M.b, M.c, M.d, M.e, M.f); ctx.lineJoin = 'round';
  const r = c.rasgos.match(/-?[\d.]+/g).map(Number);
  ctx.translate(r[0] + mira[0] * 118, r[1] + mira[1] * 62); if (mira[0]) { ctx.translate(1023, 0); ctx.scale(1 - .07 * Math.abs(mira[0]), 1); ctx.translate(-1023, 0); }
  if (c.gesto) {
    const { escala, giro, x, y } = c.gesto;
    ctx.translate(x, y);
    ctx.rotate(giro);
    ctx.scale(escala, escala);
    ctx.translate(-1023, -1380);
    if (c.gesto.trazar) {
      c.gesto.trazar(ctx, c.expresion);
      ctx.restore();
      return;
    }
  }
  const x = c.expresion, ojos = P2(x.ojos);
  ctx.fillStyle = '#fff'; ctx.fill(ojos, 'evenodd'); ctx.fill(P2(x.blanco)); ctx.fill(P2(x.boca), 'evenodd'); ctx.fillStyle = '#ff1f2b'; ctx.fill(P2(x.lengua)); ctx.restore();
}

// La tira ya trae los ojos pintados. Para cambiar de expresión sin WebGL,
// restituir solo los píxeles de abajo, grabados con el mismo shader sin rasgos.
export function rasgosSobreTira(ctx, fondo, i, c) {
  ctx.drawImage(fondo, i % 9 * 92, Math.floor(i / 9) * 52, 92, 52, 148, 368, 184, 104);
  ctx.save();
  ctx.scale(480 / 1900, 480 / 1900);
  ctx.translate(-73, 300);
  pintarRasgos(ctx, c, matrizCuerpo(c));
}

/* Efectos grandes para las escenas: fuego, portales, estallidos, humo y hielo, calculados por la placa de video.
   Se dibujan chicos y se estiran sobre el lienzo de la escena. Sin placa, `pintar` no hace nada y la escena sigue. */
const V = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
const F = `precision highp float;varying vec2 v;uniform float t,a,f;uniform int m;uniform vec3 k;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
float b(vec2 p){float s=0.,w=.5;for(int i=0;i<4;i++){s+=w*n(p);p=p*2.03+vec2(7.1,3.7);w*=.5;}return s;}
vec3 fuego(float x){x=clamp(x,0.,1.);return k*min(1.,x*2.4)*.95+vec3(.85,.42,.1)*smoothstep(.4,.82,x)+vec3(.25,.5,.62)*smoothstep(.82,1.,x);}
void main(){vec2 p=v;vec3 c=vec3(0);float al=-1.;float borde=smoothstep(1.,.78,abs(p.x))*smoothstep(1.,.82,abs(p.y));
if(m==0){ // aura de llamas en punta que suben; f: altura
 float y=p.y*.5+.5,x=p.x+(b(vec2(p.x*2.,y*2.5-t*1.9))-.47)*.5*y;
 float l=n(vec2(x*4.5+3.,t*1.3))*.6+n(vec2(x*9.,t*2.1+9.))*.4;
 float alto=sqrt(max(0.,1.-x*x*1.9))*(.34+.66*l)*f;
 float d=alto-y*.92;float s=b(vec2(x*7.,y*3.2-t*3.6));
 float q=smoothstep(0.,.3,d)*(.45+.75*s)+.3*smoothstep(-.1,.04,d)*smoothstep(.14,.02,d);
 c=fuego(q*.9)*smoothstep(.02,.26,y-.75*x*x)*(.55+.45*smoothstep(.0,.4,alto));
}else if(m==1){ // portal: anillo con filamentos hacia afuera; f: radio
 float r=length(p),g=atan(p.y,p.x);vec2 u=p/max(r,.001);
 float w=b(u*2.6+vec2(t*.9,-t*.6))-.47;float d=r-f-w*.13;
 float aro=exp(-abs(d)*34.)*1.25+exp(-abs(d+.025)*90.);
 float pu=b(u*6.+vec2(0.,t*.5)+p*.8-u*t*1.6);float fi=smoothstep(.42,.8,pu)*exp(-max(d,0.)*6.5)*step(0.,d)*1.5;
 float den=exp(-max(-d,0.)*9.)*step(d,0.)*.42*b(p*5.+t);
 c=fuego(aro*.8+fi*.72+den);
}else if(m==2){ // estallido de rayos de luz; f: 0 a 1, cuánto se abrió
 float r=length(p);vec2 u=p/max(r,.001);
 float z=pow(n(u*5.+vec2(3.,t*.25)),2.2)*1.3+pow(n(u*13.+vec2(t*.5,1.)),4.)*1.5;
 float ab=smoothstep(f*1.05,f*.35,r);c=fuego(z*ab*(1.05-r)+exp(-r*r*(34.-16.*f))*.55);
}else if(m==3){ // humo o niebla; f: 0 a 1, cuánto se abrió
 vec2 q=p*1.5;q+=vec2(b(q*1.7+t*.25),b(q*1.7+5.-t*.2))-.5;float r=length(q);
 float s=b(q*2.2+vec2(t*.15,-t*.3));al=smoothstep(.34,.86,s+.42-r*(1.15-.35*f))*.85;c=mix(k*.42,k,smoothstep(.3,.7,s+p.y*.18))*al;
}else if(m==4){ // columna de fuego; f: ancho
 float y=p.y*.5+.5,x=p.x/f+(b(vec2(p.x*3.,y*4.-t*6.))-.47)*.55;
 float s=b(vec2(x*5.,y*2.2-t*7.))*.7+n(vec2(x*14.,y*1.2-t*9.))*.4;float q=exp(-x*x*3.)*(.45+.95*s);
 c=fuego(q)*(1.+.5*exp(-x*x*16.));
}else{ // hielo: caras, vetas y escarcha
 vec2 q=p*vec2(2.1,2.6);float d1=9.,d2=9.;vec2 ce=vec2(0);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 g=floor(q)+vec2(float(i),float(j));vec2 o=g+vec2(h(g),h(g+9.3))*.9;float d=length(q-o);if(d<d1){d2=d1;d1=d;ce=g;}else if(d<d2)d2=d;}
 float ve=smoothstep(.07,0.,d2-d1),ca=h(ce+2.7),es=b(p*9.)*b(p*3.+4.);
 float ba=dot(p-vec2(.1,0.),vec2(.5,.86)),br=smoothstep(.05,0.,abs(fract(ba*1.3+ca*.25)-.5)-.07);
 float ma=smoothstep(.45,1.,max(abs(p.x),abs(p.y)));
 al=.2+.2*ca+.3*ve+.5*es+.2*br+.35*ma;c=mix(vec3(.2,.5,.7),vec3(.9,.98,1.),clamp(.15+ca*.38+ve*.6+es*1.1+br*.3+ma*.25,0.,1.))*al;borde=1.;
}
c*=borde*a;gl_FragColor=vec4(min(c,1.),al<0.?max(min(c.r,1.),max(min(c.g,1.),min(c.b,1.))):min(al*borde*a,1.));}`;
export const MODO = Object.freeze({ aura: 0, portal: 1, estallido: 2, humo: 3, columna: 4, hielo: 5 });

export function crearEnergia(ancho = 288, alto = 360) {
  const lienzo = document.createElement("canvas"); lienzo.width = ancho; lienzo.height = alto;
  let gl = lienzo.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  const nada = { pintar() {}, reducir() {}, liberar() {} }; if (!gl) return nada;
  const pieza = (tipo, texto) => { const s = gl.createShader(tipo); gl.shaderSource(s, texto); gl.compileShader(s); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, pieza(gl.VERTEX_SHADER, V)); gl.attachShader(prog, pieza(gl.FRAGMENT_SHADER, F)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return nada; }
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p");
  const lugar = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(lugar); gl.vertexAttribPointer(lugar, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(["t", "a", "f", "m", "k"].map((x) => [x, gl.getUniformLocation(prog, x)])); gl.viewport(0, 0, ancho, alto);
  return {
    /** Pinta el efecto centrado en (x, y), de w × h. `suma`: se suma como luz; si no, tapa como el humo. */
    pintar(c, modo, x, y, w, h, t, { fuerza = 1, forma = 1, color = [1, .2, .08], suma = true } = {}) {
      if (!gl || fuerza <= .004 || w <= 0 || h <= 0) return; if (gl.isContextLost()) { gl = null; return; }
      gl.uniform1f(u.t, t % 60); gl.uniform1f(u.a, fuerza); gl.uniform1f(u.f, forma); gl.uniform1i(u.m, modo); gl.uniform3fv(u.k, color);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      c.save(); if (suma) c.globalCompositeOperation = "lighter"; c.drawImage(lienzo, x - w / 2, y - h / 2, w, h); c.restore();
    },
    reducir() { if (!gl || lienzo.width <= 144) return; lienzo.width = 144; lienzo.height = 180; gl.viewport(0, 0, 144, 180); },
    liberar() { gl?.getExtension("WEBGL_lose_context")?.loseContext(); gl = null; },
  };
}

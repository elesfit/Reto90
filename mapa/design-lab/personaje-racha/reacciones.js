// Los dos juegos de SVG y los gestos se pueden usar sin cargar otros archivos.
// Cada dibujo tiene su propio prefijo. Al montarlo se agrega el de la instancia.
const rojo = '#ff303b';
const blanco = '#fff';
const colores = {
  cara: ['#520b13','#200407','#30060c','#740f18'],
  brasa: [rojo,rojo,'#e41520','#9c0710'],
  rubi: [rojo,'#cf1721','#850c16','#4c060c'],
  roca: ['#bcbcbc','#808080','#484848','#212121'],
  filo: [blanco,'#eee','#ccc','#888'],
  luz: [blanco,blanco,'#fafafa','#dcdcdc']
};

function degradado(id, nombre) {
  if (nombre==='halo' || nombre==='calor') {
    const c=nombre==='halo' ? blanco : rojo;
    return `<radialGradient id="${id}"><stop stop-color="${c}"/><stop offset=".44" stop-color="${c}" stop-opacity=".38"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  }
  const pasos=colores[nombre].map((c,i)=>`<stop offset="${[0,.38,.7,1][i]}" stop-color="${c}"/>`);
  return `<linearGradient id="${id}" x1=".4" y1="0" x2=".6" y2="1">${pasos.join('')}</linearGradient>`;
}

const grupo = (parte, contenido) => `<g data-rx="${parte}">${contenido}</g>`;
const reflejo = contenido => `<g transform="translate(64 0) scale(-1 1)">${contenido}</g>`;
const ambos = contenido => contenido+reflejo(contenido);
const relleno = c => c.startsWith('#') || c==='none' ? c : `url(#@${c})`;
const borde = (color,ancho) => color ? ` stroke="${relleno(color)}" stroke-width="${ancho}"` : '';
const forma = (d,c,s,w=.75) => `<path d="${d}" fill="${relleno(c)}"${borde(s,w)}/>`;
const trazo = (d,c,w) => forma(d,'none',c,w);
const elipse = (x,y,rx,ry,c,angulo=0,opacidad=1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${relleno(c)}"${angulo ? ` transform="rotate(${angulo} ${x} ${y})"` : ''}${opacidad<1 ? ` opacity="${opacidad}"` : ''}/>`;
const halo = (x,y,r) => elipse(x,y,r,r,'halo',0,.73);
const ojo = (x,y,rx,ry,a,chica) => (chica ? '' : halo(x,y,ry+4))+elipse(x,y,rx,ry,blanco,a);
const piso = (x,y,ancho) => elipse(x,y,ancho,3,'calor',0,.49);
const destello = (x,y,r) => `<g transform="translate(${x} ${y}) scale(${r})">`+
  forma('M0-1.2Q.12-.14 1 0Q.12.14 0 1.2Q-.12.14-1 0Q-.12-.14 0-1.2Z',blanco)+'</g>';

function miga(chica) {
  const piedra=chica
    ? forma('M2 17L11 6L28 2L34 8L47 5L62 17L56 25L38 22L24 25L6 23Z','roca','#eee',1.6)
      +forma('M29 4L31 13L24 18L26 24L22 17L28 12Z',rojo)
    : forma('M3 18L8 9L22 7L28 2L39 5L43 11L52 9L61 17L58 25L44 24L36 22L23 26L6 23Z','roca','filo',.85)
      +forma('M4 18L9 10L22 8L16 14Z','#cdcdcd')
      +forma('M22 8L28 3L38 5.5L31 13L16 14Z','#999')
      +forma('M39 6L42 12L36 20L32 14Z','#454545')
      +forma('M43 12L52 10L60 17L49 16Z','#aaa')
      +forma('M4 18L16 14L30 16L38 20L50 16L60 17L57.6 24L44 23L36 21L23 25L7 22.5Z','#292929')
      +forma('M28 2.4L32 12L27 16L30 21L46 22.5L30 23L23 25L9 23L22 23L28 21L24 16L30 11Z',rojo)
      +elipse(28,22,21,5,'calor',0,.65);
  const brazo=chica
    ? 'M21 46L8 36Q6 34 7 30L9 23Q9 19 15 20Q20 21 17 26L16 31L26 37Z'
    : 'M22 45L10 36Q7 34 8 30L9.8 23Q10 20 14 20L17 20.5Q20 21 18 24L15.5 26L15 31L25 37Z';
  const cuerpo=chica
    ? forma('M14 45Q14 32 32 32Q50 32 50 45L49 52Q57 62 47 62H42Q38 62 32 56Q26 62 22 62H17Q7 62 15 52Z',blanco,'#a13036',1.65)
      +forma('M16 45Q16 36 27 36L34 33Q36 36 43 36Q49 39 48 46Q48 54 32 54Q16 54 16 45Z','cara')
    : forma('M16 44Q16 35 28 34L34 32L38 34Q48 35 48 44Q46 50 51 56Q54 61 46 61H41Q38 61 35 56Q32 53 29 56Q26 61 23 61H18Q10 61 13 56Q18 50 16 44Z','luz','#a13036',.65)
      +forma('M18 44Q18 38 25 38Q31 38 34 34Q36 38 41 38Q47 40 46 46Q45 53 32 53Q19 53 18 44Z','cara');
  return (chica ? '' : piso(32,61,24))+grupo('roca',piedra)+grupo('brazos',ambos(forma(brazo,blanco,'#a13036',chica?1.65:.7)))+
    grupo('miga',cuerpo+ambos(chica ? ojo(25.2,44.8,4.55,5.7,-7,true) : ojo(26.4,45,3.4,4.2,-6)));
}

function mecha(chica) {
  const estela=chica
    ? forma('M2 2Q18 9 33 24L26 8L52 28C69 40 61 62 42 62Q31 62 22 52L6 33L22 40Q12 30 2 2Z','brasa','#a13036',1)
      +forma('M7 9L32 31L25 32Z',blanco)
    : forma('M2 2C12 9 25 12 35 26L26 9C36 13 38 23 48 26C59 29 64 39 60 49C56 62 39 66 28 56L8 37L22 43C16 34 6 29 2 2Z','brasa','#e6454d',.8)
      +forma('M4 6Q25 16 36 33Q18 27 4 6Z',blanco)
      +forma('M4 7Q19 17 33 30Q18 25 4 7Z','#e6454d')
      +forma('M8 22L30 40L24 39L28 45Q17 36 8 22Z','#a30b13')
      +forma('M29 13L47 29L39 27Z','#780a12')
      +forma('M15 2Q24 4 25 11Q19 10 15 2ZM3 24Q10 27 11 33Q5 32 3 24Z',rojo);
  const cara=chica
    ? forma('M23 42Q23 31 36 30Q47 27 55 34C65 45 54 60 41 59Q24 59 23 42Z','cara')
      +ojo(34.8,46,5.6,6.6,-25,true)+ojo(51,40,5.1,6.5,-23,true)
    : forma('M25 42C24 35 35 36 39 29Q41 32 47 31C59 31 63 48 51 55C40 62 26 56 25 42Z','cara')
      +ojo(36.2,46,4.65,5.7,-24)+ojo(51,40.7,4.2,5.4,-21);
  const aura=chica ? '' : elipse(40,40,24,24,'calor',0,.58);
  return grupo('vuelo',aura+estela+cara);
}

function mellis(chica) {
  const exterior=chica
    ? 'M1 39Q1 30 6 27L5 19Q12 21 15 25Q27 24 27 38Q28 52 13 53L2 58L4 48Z'
    : 'M2 41Q0 34 6 27Q9 24 7 18Q14 20 16 25Q23 24 25.5 32Q29 41 22 47Q17 51 11 50Q6 52 3 55L5 46Z';
  const cara=chica
    ? 'M3 38Q3 29 12 29L16 26Q25 28 25 39Q23 48 14 49Q3 49 3 38Z'
    : 'M4.7 37Q4 31 11 29Q15 29 16 26.5C29 31 24 45 14 45.5Q5 46 4.7 37Z';
  const ojos=chica
    ? trazo('M6.2 41Q7.2 33 11.6 38.5M15.3 38Q16.2 30 21 35.7',blanco,3.45)
    : halo(9.8,36.3,6)+halo(19,34,5.5)+trazo('M7 38.7Q8.4 32 12.5 36.8M16.2 36Q17 29.6 21.2 34.4',blanco,2.45);
  const palma=chica
    ? 'M19 47Q26 38 25 25Q24 17 29 17Q32 17 32 23V29Q31 39 24 48Q20 52 19 47Z'
    : 'M19.5 43.5Q25 39 25 27Q24 19 28 18Q32 17 32 23V27Q31 39 24 46Q19 50 19.5 43.5Z';
  const gota=forma(exterior,chica?blanco:'luz','#e6454d',chica?1.9:1.02)+forma(cara,'cara')+ojos+
    grupo('palma',forma(palma,blanco,rojo,chica?1.85:1.1));
  const choque=trazo('M22 16L18 12M42 16L46 12',rojo,chica?3.5:2.1)+
    forma('M32 4Q33 11 39 12Q33 13 32 20Q31 13 25 12Q31 11 32 4Z',blanco,rojo,chica?1.7:.65);
  return (chica ? '' : piso(32,57,28))+grupo('izq',gota)+grupo('der',reflejo(gota))+grupo('choque',choque);
}

function filo(chica) {
  const w=chica?2.4:1.05;
  const patas=forma('M28 50Q9 58 3 33Q11 38 18 36L29 40Z','rubi',blanco,w)
    +forma('M19 44Q20 49 16 54Q14 58 20 58Q25 58 30 53L38 54Q43 60 49 58Q52 57 48 53L44 40Z','rubi',blanco,w);
  const oreja=forma('M34 20L54 3Q56 2 56 6L52 27L39 27Z','rubi',blanco,w)
    +forma(chica?'M53 8L50 23L41 19Z':'M53.5 7L49 23L40 19Z',blanco);
  const cabeza=forma('M13 37Q10 31 13 25L8 10Q8 8 11 9L28 18L37 17L51 22Q58 30 56 37L60 36Q54 47 36 50Q22 52 10 41L15 40Z','rubi')
    +trazo('M37 17L28 18L11 9Q8 8 8 10L13 25Q10 31 13 37L15 40L10 41Q22 52 36 50Q54 47 60 36L56 37Q58 30 52 23',blanco,w)
    +forma('M12 13L25 20L17 26Z',blanco);
  const cara=forma(chica
    ? 'M14 34Q13 22 28 22L36 18Q38 21 45 21Q56 22 55 34Q53 46 34 48Q16 49 14 34Z'
    : 'M17 32Q18 25 29 25L36 20Q36 24 44 23.5C59 25 56 41 43 44Q27 50 19 42L15 37L20 38Z','cara');
  const guino=chica
    ? trazo('M36.5 35Q42 23 51 33',blanco,4.65)
    : halo(44.5,33,9)+trazo('M38 35Q42.5 24.3 51 33',blanco,3.6);
  return (chica ? '' : piso(32,58.5,23)+elipse(34,32,30,29,'calor',0,.36))+patas+grupo('oreja',oreja)+cabeza+cara+
    (chica ? ojo(25.5,35,5.6,7,-11,true) : ojo(27,35.5,4.55,5.9,-12))+
    grupo('guino',guino)+(chica?'':grupo('reflejo',halo(57,17,6)+destello(57,17,4.5)));
}

const dibujos={fuerza:miga,fuego:mecha,aplauso:mellis,crack:filo};
function serie(chica) {
  const archivos={};
  for (const [nombre,dibujar] of Object.entries(dibujos)) {
    const prefijo='rx-'+nombre+(chica?'-c-':'-g-');
    const gradientes=new Set();
    const contenido=dibujar(chica).replace(/#@(\w+)/g,(_,tinta)=>{
      gradientes.add(tinta);
      return '#'+prefijo+tinta;
    });
    const defs=Array.from(gradientes,c=>degradado(prefijo+c,c)).join('');
    archivos[nombre]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><defs>${defs}</defs>${contenido}</svg>`;
  }
  return Object.freeze(archivos);
}

export const REACCIONES = serie(false);
export const REACCIONES_CHICAS = serie(true);

// Transformaciones en coordenadas del viewBox. Los gestos no dejan estilos al terminar.
const giro = a => `rotate(${a}deg)`;
const mover = (x,y) => `translate(${x}px,${y}px)`;
const escala = (x,y=x) => `scale(${x},${y})`;
const pose = (offset,transform,opacity) => {
  const cuadro={offset,transform,easing:'cubic-bezier(.35,0,.3,1)'};
  if (opacity!==undefined) cuadro.opacity=opacity;
  return cuadro;
};
const normal = 'none';

function levantar(animar) {
  const pasos=[[0,0],[.19,4],[.39,-10],[.55,-8],[.69,-8],[.86,1.4],[1,0]];
  animar('roca',32,24,pasos.map(([t,y])=>pose(t,mover(0,y))));
  // El hombro queda fijo y la punta de cada brazo acompaña el peso.
  animar('brazos',32,43,pasos.map(([t,y])=>pose(t,escala(1,1-y/21))));
  animar('miga',32,60,pasos.map(([t,y])=>pose(t,escala(1+y*.01,1-y*.018))));
}

function volar(animar) {
  animar('vuelo',32,32,[
    pose(0,normal,1), pose(.17,mover(-5,-5)+escala(.9),1),
    pose(.34,mover(7,7)+escala(.88),1), pose(.47,mover(19,19)+escala(.48),0),
    pose(.48,mover(-20,-20)+escala(.45),0), pose(.69,mover(-6,-6)+escala(.86),1),
    pose(.83,mover(2,2)+escala(1.04),1),pose(1,normal,1)
  ]);
  for (let i=0;i<3;i++) {
    const t=.28+i*.08;
    animar('chispa'+i,0,0,[
      pose(0,normal,0),pose(t,escala(.3),0),pose(t+.12,escala(1.2),1),
      pose(t+.42,mover(-10,-13)+escala(.3),0),pose(1,normal,0)
    ]);
  }
}

function aplaudir(animar) {
  for (const [lado,dir] of [['izq',-1],['der',1]]) {
    animar(lado,32+dir*16,52,[
      pose(0,normal),pose(.2,mover(dir*2,3)+escala(1.04,.84)),
      pose(.42,mover(dir*1,-8)+giro(dir*4)),pose(.51,mover(0,-9)),
      pose(.66,mover(dir*2,-4)),pose(.83,mover(0,1)+escala(1.04,.94)),pose(1,normal)
    ]);
  }
  // La segunda palma está dentro del reflejo de la primera.
  animar('palma',21,44,[
    pose(0,normal),pose(.22,giro(-21)),pose(.51,normal),pose(.68,giro(-11)),pose(1,normal)
  ]);
  animar('choque',32,14,[
    pose(0,normal,1),pose(.15,escala(.1),0),pose(.46,mover(0,-9)+escala(.1),0),
    pose(.54,mover(0,-9)+escala(1.5),1),pose(.74,mover(0,-5)+escala(.72),.3),pose(1,normal,1)
  ]);
}

function guinar(animar) {
  animar('oreja',45,22,[
    pose(0,normal),pose(.16,giro(12)),pose(.41,giro(-16)+escala(1,1.1)),
    pose(.6,giro(-11)),pose(.83,giro(4)),pose(1,normal)
  ]);
  animar('guino',44,33,[
    pose(0,normal,1),pose(.10,escala(1,.36),1),pose(.15,escala(1,.36),0),
    pose(.32,escala(1,.36),0),pose(.38,escala(1,.36),1),
    pose(.49,escala(1.13,1.32),1),pose(.73,escala(.96,.9),1),pose(1,normal,1)
  ]);
  animar('abierto',44,33,[
    pose(0,escala(1,.2),0),pose(.09,escala(1,.2),0),pose(.13,escala(1,.26),1),pose(.21,normal,1),
    pose(.29,normal,1),pose(.36,escala(1,.23),1),pose(.4,escala(1,.2),0),pose(1,normal,0)
  ]);
  animar('reflejo',57,17,[
    pose(0,normal,1),pose(.32,escala(.1),0),pose(.56,escala(1.5)+giro(90),1),pose(1,normal,1)
  ]);
}

const gestos={fuerza:levantar,fuego:volar,aplauso:aplaudir,crack:guinar};
let instancia=0;

// Montar sobre un botón existente conserva su contador y sus eventos de la app.
// El dueño del botón controla los votos. destroy() retira solo el dibujo y su gesto.
export function montarReaccion(boton,tipo,{chica=false}={}) {
  if (!Object.hasOwn(gestos,tipo)) throw new RangeError('Reacción desconocida');
  const dibujo=(chica?REACCIONES_CHICAS:REACCIONES)[tipo];
  const plantilla=document.createElement('template');
  plantilla.innerHTML=dibujo.replaceAll('rx-'+tipo+'-', 'rx-'+(++instancia)+'-'+tipo+'-');
  const svg=plantilla.content.firstElementChild;
  svg.style.cssText='display:block;overflow:visible;pointer-events:none;flex:none';
  svg.setAttribute('width',chica?28:96);
  svg.setAttribute('height',chica?28:96);
  if (tipo==='fuego') {
    const punto=(i,x,y)=>`<g transform="translate(${x} ${y})"><g data-rx="chispa${i}" opacity="0">`+
      forma('M-5-6Q6-3 3 3Q-2 5-5-6Z',rojo,blanco,.6)+'</g></g>';
    svg.insertAdjacentHTML('afterbegin',punto(0,16,24)+punto(1,36,21)+punto(2,28,42));
  }
  if (tipo==='crack') {
    svg.insertAdjacentHTML('beforeend','<g data-rx="abierto" opacity="0">'+ojo(44,33,4.5,6,6,chica)+'</g>');
  }
  boton.prepend(svg);
  const menos=matchMedia('(prefers-reduced-motion: reduce)');
  const activos=new Set();
  function cancelar() {
    for (const a of activos) a.cancel();
    activos.clear();
  }
  function animar(parte,x,y,cuadros) {
    for (const pieza of svg.querySelectorAll('[data-rx="'+parte+'"]')) {
      pieza.style.transformBox='view-box';
      pieza.style.transformOrigin=x+'px '+y+'px';
      const a=pieza.animate(cuadros,{duration:680,easing:'linear'});
      activos.add(a);
      a.onfinish=()=>activos.delete(a);
    }
  }
  function tocar() {
    cancelar();
    if (!menos.matches && svg.isConnected && svg.animate) gestos[tipo](animar);
  }
  boton.addEventListener('click',tocar);
  menos.addEventListener('change',cancelar);
  return {destroy(){
    cancelar();
    boton.removeEventListener('click',tocar);
    menos.removeEventListener('change',cancelar);
    svg.remove();
  }};
}

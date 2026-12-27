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

function nido(chica) {
  const w=chica?1.45:.85;
  const grande=forma('M6 38C4 24 11 14 22 11Q29 9 32 4Q34 8 32 11C50 12 55 30 48 44C46 65 8 60 6 38Z','rubi',rojo,w)
    +forma(chica?'M6 30Q6 19 20 18L28 14Q28 17 36 19C47 24 36 42 23 42Q7 42 6 30Z'
      :'M9 30C10 18 25 21 30 14C30 18 44 17 44 30C44 46 7 48 9 30Z','cara')
    +grupo('calma',(chica?'':halo(16,28,7)+halo(29,29,7))+
      trazo('M12 25Q15 33 20 27M24 26Q27 34 32 28',blanco,chica?3.9:2.8));
  const chico=forma('M32 39Q29 29 41 26Q48 24 49 19Q56 22 56 28C66 38 56 51 43 50Q35 49 32 39Z','luz',rojo,w)
    +forma(chica?'M32 36Q31 29 44 28L49 25Q50 28 55 29C63 36 55 44 44 44Q32 44 32 36Z'
      :'M34 36Q34 30 44 29L49 26Q50 29 54 30C61 37 53 43 45 43Q34 44 34 36Z','cara')
    +grupo('ojitos',trazo('M37.5 36Q40 41 43 35M48 34.5Q51 39 53 33',blanco,chica?3.2:2.15));
  const fondo=forma('M25 50Q53 46 62 29Q65 56 38 58Z','rubi',rojo,w);
  const pliegue=forma('M3 30C14 45 27 38 41 44Q51 47 57 41C55 53 45 60 29 60Q2 60 3 30Z','rubi',rojo,w)
    +(chica?'':forma('M5 35C18 47 32 39 48 48Q20 47 13 43Z',rojo))
    +forma('M28 59Q48 53 56 43Q53 59 28 59Z','#970c15',rojo,w);
  return (chica?'':piso(32,60,25))+grupo('nido',grupo('grande',grande)+grupo('fondo',fondo)+
    grupo('chico',chico)+grupo('pliegue',pliegue));
}

function puf(chica) {
  const w=chica?1.6:.9;
  const cuerpo=forma('M11 36Q10 33 12 30L5 24Q7 20 15 21Q12 16 14 11L24 15Q27 7 36 5Q36 10 39 13Q45 10 51 12L48 19Q57 18 60 23L53 29Q55 33 53 36C59 50 48 57 37 56L30 60L28 56C13 58 6 48 11 36Z','brasa',rojo,w)
    +forma(chica?'M9 36Q8 23 25 22L32 16Q34 20 43 21Q56 22 56 35Q56 53 32 54Q8 53 9 36Z'
      :'M11 35Q11 25 23 24Q30 23 33 17Q35 21 42 22C59 24 58 52 32 53Q11 53 11 35Z','cara');
  const ojos=ambos((chica?'':halo(22,31,8))+trazo('M18 27L26 31L17 35',blanco,chica?4.2:3.2));
  const boca=forma('M20 37Q32 40 44 37Q42 51 32 51Q22 51 20 37Z','#100103')
    +forma('M23.5 46Q32 41 40.5 46Q32 56 23.5 46Z',rojo)
    +forma('M20 37Q32 40 44 37L42 41Q32 44 22 41Z',blanco);
  const lagrima=forma('M9 32C8 36 8 42 4 42C-2 41 1 35 9 32Z',blanco,rojo,w);
  return (chica?'':piso(32,59,25))+grupo('puf',cuerpo+grupo('apretados',ojos)+grupo('boca',boca))+
    grupo('lagrimaI',lagrima)+grupo('lagrimaD',reflejo(lagrima));
}

const dibujos={fuerza:miga,fuego:mecha,aplauso:mellis,crack:filo,abrazo:nido,risa:puf};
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

// Sólo se articulan las copias montadas. Los SVG exportados siguen siendo estáticos.
const {sin,cos,PI}=Math;
const limitar=x=>Math.max(0,Math.min(1,x));
function paso(a,b,t) {
  const u=limitar((t-a)/(b-a));
  return u*u*(3-2*u);
}
const pulso=(t,a,b,c)=>paso(a,b,t)*(1-paso(b,c,t));
const tramo=(t,a,b,c,d)=>paso(a,b,t)*(1-paso(c,d,t));
const parte=(el,id)=>el.querySelector('[data-rx="'+id+'"]');

function envolver(id,nodos) {
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');
  g.dataset.rx=id;
  nodos[0].before(g);
  g.append(...nodos);
  return g;
}
function agregar(el,id,contenido) {
  el.insertAdjacentHTML('beforeend',grupo(id,contenido));
  const g=parte(el,id);
  g.setAttribute('opacity',0);
  return g;
}

// Pivote fijo en unidades del viewBox. Sólo escribimos transform y opacity.
function pivote(el,x,y) {
  let anterior;
  return (dx=0,dy=0,angulo=0,sx=1,sy=sx)=>{
    const a=angulo*PI/180, c=cos(a), s=sin(a);
    const m=c*sx,n=s*sx,p=-s*sy,q=c*sy;
    const valor=`matrix(${m} ${n} ${p} ${q} ${x+dx-m*x-p*y} ${y+dy-n*x-q*y})`;
    if (valor!==anterior) el.setAttribute('transform',valor);
    anterior=valor;
  };
}
function opacidad(el,v) {
  const valor=String(limitar(v));
  if(el.getAttribute('opacity')!==valor) el.setAttribute('opacity',valor);
}

// f es la fase continua del ciclo, a su intensidad, h la atención y t el gesto (0..1).
function animarMiga(svg,chica) {
  const base=parte(svg,'miga');
  const ojos=envolver('ojos',[...base.children].slice(2));
  const esfuerzo=agregar(base,'esfuerzo',ambos(trazo('M23 42L28 45L23 48',blanco,chica?3.4:2.5)));
  const feliz=agregar(base,'feliz',ambos(trazo('M22 47Q25.6 39 29 47',blanco,chica?3.4:2.6)));
  const cuerpo=pivote(base,32,61),mirar=pivote(ojos,32,45);
  const peso=pivote(parte(svg,'roca'),32,22),brazos=pivote(parte(svg,'brazos'),32,43);
  return (f,a,h,t)=>{
    const respirar=a*sin(f),preparar=tramo(t,0,.18,.32,.44);
    const tiritar=sin(2*PI*18*t)*tramo(t,.12,.19,.32,.38);
    const alzar=tramo(t,.32,.46,.69,.825);
    const arriba=pulso(t,.37,.46,.57);
    const caer=pulso(t,.76,.835,.935)-.27*pulso(t,.855,.927,1);
    const fuerza=paso(.08,.16,t)*(1-paso(.37,.43,t))+pulso(t,.76,.83,.9);
    const alegria=tramo(t,.43,.49,.66,.75);
    const flexion=preparar*.27+caer*.34-alzar*.13-arriba*.08-.04*respirar-.07*h;
    const hombro=18*flexion, mano=8*preparar-10*alzar-3*arriba+10*caer-1.6*respirar-3*h+.64*tiritar;
    const x=tiritar*1.1;
    peso(x,mano,1.8*tiritar+1.7*arriba-1.8*caer);
    brazos(x,hombro,0,1+.03*flexion,1+(hombro-mano)/21);
    cuerpo(x,0,tiritar,1+flexion*.52,1-flexion);
    mirar(0,-h,0,1+.09*h,1+.12*h-.84*(fuerza+alegria));
    opacidad(ojos,1-fuerza-alegria);
    opacidad(esfuerzo,fuerza);
    opacidad(feliz,alegria);
  };
}

function animarMecha(svg,chica) {
  const base=parte(svg,'vuelo'),contenido=[...base.children];
  const i=chica?0:1, j=chica?2:7;
  const raya=pivote(envolver('raya',contenido.slice(i+1,j)),37,34);
  const cola=pivote(envolver('estela',[contenido[i],parte(svg,'raya')]),43,43);
  const ojos=pivote(envolver('ojos',contenido.slice(j+1)),43,43);
  const volar=pivote(base,34,34);
  const diagonal=envolver('diagonal',[...base.children]);
  // Alinear un eje con la trayectoria permite estirar la brasa en el sentido del vuelo.
  diagonal.setAttribute('transform','rotate(-45 34 34)');
  const estirar=pivote(envolver('impulso',[diagonal]),34,34);
  const chispas=[[18,26],[32,16],[34,43],[14,40]].map(([x,y],i)=>{
    const g=agregar(svg,'chispa'+i,forma(`M${x-4} ${y-6}q10 4 7 9q-6 1-7-9Z`,rojo,blanco,.6));
    svg.prepend(g);
    return {g,mover:pivote(g,x,y)};
  });
  return (f,a,h,t)=>{
    const juntar=pulso(t,0,.23,.43),salida=pulso(t,.21,.375,.52);
    const freno=pulso(t,.48,.57,.72),rebote=pulso(t,.58,.72,.87);
    const envion=paso(.235,.54,t)*(1-paso(.54,.77,t));
    const x=-9*juntar+10*envion-4*rebote+1.6*pulso(t,.75,.86,1);
    const y=-8*juntar+5*envion-4*rebote;
    const onda=a*sin(f)+2*salida-1.8*freno+rebote;
    volar(x+a*.9*cos(f)+h*2,y+a*1.9*sin(f)-h*2,-9*juntar+6*envion+a*2*cos(f));
    const largo=.27*salida-.19*juntar-.23*freno+.1*rebote+.035*a*sin(f);
    estirar(0,0,45,1+largo,1-largo*.61);
    cola(0,0,6.3*onda,1+.035*onda,1-.025*onda);
    raya(0,0,5*a*sin(f-.9)+6*salida-8*freno);
    ojos(h*1.3,-h,0,1+.07*h,1+.13*h-.86*pulso(t,.1,.175,.28)-.74*freno);
    chispas.forEach(({g,mover},i)=>{
      const u=limitar((t-.27-i*.043)/.36);
      opacidad(g,pulso(u,0,.23,1));
      if(u>0&&u<1) mover(-14*u,-12*u+(i%2?5:-4)*sin(PI*u),25*u,1.2-.95*u);
      else mover();
    });
  };
}

function animarMellis(svg,chica) {
  const hermanas=['izq','der'].map((nombre,i)=>{
    const base=parte(svg,nombre),mano=parte(base,'palma'),gota=mano.parentNode;
    const arcos=envolver('arcos',[...gota.children].slice(2,-1));
    const pupilas=agregar(gota,'mirada',ojo(9,38,2.55,3.4,-12,true)+ojo(17,35,2.35,3.4,-12,true));
    return {dir:i?1:-1, cuerpo:pivote(base,i?49:15,43),palma:pivote(mano,21,43),
      pupilas,arcos,mirar:pivote(pupilas,15,37),reir:pivote(arcos,15,37)};
  });
  const brillo=parte(svg,'choque'),chocar=pivote(brillo,32,14);
  return (f,a,h,t)=>{
    const miradas=tramo(t,0,.1,.27,.39);
    const carga=pulso(t,.11,.25,.38),impulso=pulso(t,.23,.34,.45);
    const u=limitar((t-.27)/.49),salto=4*u*(1-u);
    const golpe=pulso(t,.42,.505,.61),separar=pulso(t,.5,.62,.79);
    const apoyo=pulso(t,.69,.77,.87),bote=pulso(t,.79,.88,1);
    const abrir=tramo(t,.035,.21,.36,.49);
    for (const {dir,cuerpo,palma,pupilas,arcos,mirar,reir} of hermanas) {
      const onda=sin(f+dir*.45)*a;
      const alto=1+.047*onda-.21*carga+.14*impulso-.12*golpe-.2*apoyo+.065*bote;
      const ancho=1-.55*(alto-1)-.14*golpe;
      const x=dir*(abrir*2+separar*2.7-1.35*golpe+.44*onda);
      const y=1.15*onda-1.9*h+2*carga-11*salto+2*apoyo-2.3*bote;
      cuerpo(x,y,dir*(2*onda+7*abrir-2*golpe+9*separar),ancho,alto);
      palma(0,0,-12*abrir-9*separar-4*h+2*onda);
      const ver=paso(.18,.82,miradas+h);
      opacidad(arcos,1-ver);
      opacidad(pupilas,ver);
      mirar(.45*ver,-.5*ver,0,1,1+.12*ver);
      reir(0,0,0,1+.1*golpe,1+.23*golpe+.13*bote);
    }
    opacidad(brillo,1-tramo(t,0,.08,.43,.5)-.8*pulso(t,.54,.69,.95));
    chocar(0,-11*salto-2*h,5*a*sin(f),1+.12*a*cos(f)+.5*golpe-.34*separar);
  };
}

function animarFilo(svg,chica) {
  const oreja=parte(svg,'oreja'),cola=oreja.previousElementSibling.previousElementSibling;
  const patas=oreja.previousElementSibling;
  const cabeza=envolver('cabeza',[...svg.children].slice([...svg.children].indexOf(oreja)));
  const cuerpo=envolver('cuerpo',[cola,patas,cabeza]);
  const guino=parte(cabeza,'guino');
  const abierto=agregar(cabeza,'abierto',ojo(44,33,4.5,6,6,chica));
  const reflejo=parte(cabeza,'reflejo')||agregar(cabeza,'reflejo',destello(57,16,6));
  const girar=pivote(cuerpo,32,33),inclinar=pivote(cabeza,33,43);
  const patear=pivote(patas,33,48),abanicar=pivote(cola,23,44);
  const escuchar=pivote(oreja,45,22),picar=pivote(guino,44,33);
  const mirar=pivote(abierto,44,33),chispa=pivote(reflejo,57,17);
  return (f,a,h,t)=>{
    const respirar=a*sin(f),agachar=pulso(t,0,.16,.26);
    const u=limitar((t-.17)/.46),salto=4*u*(1-u);
    const vuelta=paso(.19,.61,t);
    const caer=pulso(t,.59,.655,.74),bote=pulso(t,.655,.73,.81);
    const flexion=.24*agachar+.21*caer-.09*bote-.035*respirar;
    const escala=1-.16*salto;
    girar(0,25*flexion-10*salto-2*h,360*vuelta-10*agachar+5*caer,
      escala*(1+.45*flexion),escala*(1-flexion));
    const gesto=pulso(t,.65,.779,1);
    inclinar(h*1.3,-h-.8*respirar,-2*respirar+6*h+12*gesto-5*salto);
    patear(0,-1.7*salto,25*sin(2*PI*u)*salto,1+.24*salto,1-.25*salto);
    abanicar(0,0,15*a*sin(f-.68)+19*agachar-38*pulso(t,.22,.42,.69)+30*pulso(t,.55,.72,.94));
    escuchar(0,0,6*a*sin(f-.92)-9*h+14*agachar+18*salto-16*pulso(t,.67,.83,1));
    const ver=tramo(t,.03,.13,.75,.82)+h;
    opacidad(abierto,ver);
    opacidad(guino,1-ver);
    mirar(h,-h,0,1,1+.14*h-.8*pulso(t,.6,.65,.75));
    const guiñar=pulso(t,.77,.85,.99);
    picar(0,0,0,1+.11*guiñar,1+.43*guiñar-.74*ver);
    opacidad(reflejo,chica?guiñar:1-tramo(t,0,.13,.774,.85));
    chispa(0,0,80*guiñar,1+.62*guiñar+.17*respirar);
  };
}

function animarNido(svg,chica) {
  const base=parte(svg,'nido'),peque=parte(base,'chico');
  const juntos=pivote(base,32,54),grande=pivote(parte(base,'grande'),23,44);
  const abrir=pivote(parte(base,'fondo'),39,52),abrazar=pivote(parte(base,'pliegue'),10,42);
  const saltar=pivote(peque,45,44),ojos=parte(peque,'ojitos');
  const contento=agregar(peque,'contento',trazo('M37 39Q39 32 43 37M48 37Q50 30 54 35',blanco,chica?3.3:2.3));
  const calma=parte(base,'calma');
  const mirar=agregar(parte(base,'grande'),'mirar',ojo(16,27,3.1,4,-8,chica)+ojo(29,29,3.1,4,-8,chica));
  return (f,a,h,t)=>{
    const aire=a*sin(f),balanceo=a*sin(f-.65);
    const recibir=tramo(t,0,.17,.33,.49);
    const u=limitar((t-.16)/.28),salto=4*u*(1-u);
    const apretar=tramo(t,.38,.51,.69,.83),golpe=pulso(t,.38,.47,.58);
    const mecer=sin(2*PI*(t-.48)/.32)*tramo(t,.45,.53,.73,.87);
    const asomar=pulso(t,.73,.85,1);
    juntos(0,0,2.7*balanceo-5*recibir+10*mecer,1+.09*golpe,1+.034*aire+.055*h-.12*golpe);
    grande(-3*recibir-1.2*apretar,-apretar,3*apretar-8*recibir+2*aire,1,1+.04*h);
    abrir(0,0,24*recibir-5*apretar+2*aire);
    abrazar(0,1.5*recibir,19*recibir-2.5*apretar-1.4*aire,1-.34*recibir,1-.35*recibir);
    saltar(10*recibir-2.5*apretar+3*asomar,4*recibir-21*salto+1.2*apretar-7*asomar-2*h-.9*balanceo,
      14*recibir-21*salto-8*apretar+3*balanceo,1+.12*golpe,1+.1*salto-.14*golpe+.1*asomar);
    const ver=paso(.3,.7,h+recibir);
    opacidad(mirar,ver);
    opacidad(calma,1-ver);
    const reir=limitar(tramo(t,.18,.24,.31,.41)+tramo(t,.72,.79,.93,1)+h);
    opacidad(ojos,1-reir);
    opacidad(contento,reir);
  };
}

function animarPuf(svg) {
  const cuerpo=pivote(parte(svg,'puf'),32,55);
  const ojos=pivote(parte(svg,'apretados'),32,31),boca=pivote(parte(svg,'boca'),32,39);
  const gotas=['lagrimaI','lagrimaD'].map((id,i)=>{
    const g=parte(svg,id);
    return {g,dir:i?1:-1,mover:pivote(g,i?54:10,36)};
  });
  return (f,a,h,t)=>{
    const aire=a*sin(f),contener=tramo(t,0,.25,.3,.4);
    const temblar=sin(2*PI*19*t)*tramo(t,.08,.19,.3,.37);
    const risa=tramo(t,.29,.37,.7,.84);
    const sacudir=sin(2*PI*(t-.32)/.15)*risa;
    const soltar=pulso(t,.72,.83,1),giro=risa*sin(2*PI*(t-.3)/.3);
    const alto=1+.038*aire+.07*h+.12*contener+.08*risa+.135*sacudir-.12*soltar;
    cuerpo(1.2*temblar,-3*risa-2*sacudir,2*aire+1.3*temblar+9*giro-4*soltar,
      1+.15*contener-.1*sacudir-.02*aire+.05*soltar,alto);
    ojos(0,1.5*contener,0,1+.07*h,1-.48*contener+.1*sacudir);
    boca(0,2*contener,0,1-.55*contener+.04*h,1-.91*contener+.13*aire+.17*risa-.62*soltar);
    for(const {g,dir,mover} of gotas) {
      // Dos disparos escalonados. Se reubican junto al ojo con opacidad cero.
      const u=limitar((t-.29-(dir>0?.045:0))/.24);
      const v=limitar((t-.54-(dir>0?.045:0))/.24);
      const viaje=v>0?v:u;
      const vuelo=viaje*(1-paso(.8,1,viaje));
      opacidad(g,limitar(1-tramo(t,0,.13,.87,1)+tramo(viaje,0,.14,.57,.79)));
      mover(dir*(17*vuelo+.45*aire),-17*sin(PI*vuelo)+9*vuelo+1.4*aire,
        dir*(-45*vuelo+6*aire),1+.1*h-.43*vuelo);
    }
  };
}

const gestos={
  fuerza:{crear:animarMiga,ciclo:2.24,duracion:1.18},
  fuego:{crear:animarMecha,ciclo:1.68,duracion:.98},
  aplauso:{crear:animarMellis,ciclo:1.92,duracion:1.06},
  crack:{crear:animarFilo,ciclo:2.12,duracion:1.16},
  abrazo:{crear:animarNido,ciclo:2.4,duracion:1.2},
  risa:{crear:animarPuf,ciclo:1.72,duracion:1.14}
};
let instancia=0;

// Todas las instancias visibles comparten un reloj. No se acumula tiempo a oscuras.
const activos=new Set();
let raf=0,anterior=null;
function cuadro(ms) {
  const dt=anterior===null?0:Math.min(.05,(ms-anterior)/1000);
  anterior=ms;
  for(const dibujar of activos) dibujar(dt);
  raf=activos.size?requestAnimationFrame(cuadro):0;
}
function programar(dibujar,activar) {
  if (activar) activos.add(dibujar);
  else activos.delete(dibujar);
  if (activos.size && !raf) {
    anterior=null;
    raf=requestAnimationFrame(cuadro);
  } else if (!activos.size && raf) {
    cancelAnimationFrame(raf);
    raf=0;
  }
}

// Por defecto respira y responde al puntero y al clic. En modo manual arranca
// quieta y el dueño del botón decide cuándo pasar a reposo, encima o elegida.
// El gesto se completa una vez y vuelve al último modo indicado. El contador
// y los demás hijos del botón se conservan, incluso al llamar a destroy().
export function montarReaccion(boton,tipo,{chica=false,automatico=true}={}) {
  if (!Object.hasOwn(gestos,tipo)) throw new RangeError('Reacción desconocida');
  const dibujo=(chica?REACCIONES_CHICAS:REACCIONES)[tipo];
  const plantilla=document.createElement('template');
  plantilla.innerHTML=dibujo.replaceAll('rx-'+tipo+'-', 'rx-'+(++instancia)+'-'+tipo+'-');
  const svg=plantilla.content.firstElementChild;
  svg.style.cssText='display:block;overflow:visible;pointer-events:none;flex:none';
  svg.setAttribute('width',chica?28:96);
  svg.setAttribute('height',chica?28:96);
  const {crear,ciclo,duracion}=gestos[tipo];
  const pintar=crear(svg,chica);
  pintar(0,0,0,0);
  boton.prepend(svg);
  const menos=matchMedia('(prefers-reduced-motion: reduce)');
  const eventos=new AbortController();
  const opciones={signal:eventos.signal};
  let modo=automatico?'reposo':'quieta',visible=true,destruida=false;
  let fase=0,actividad=0,atencion=0,tiempo=null;
  function actualizar() {
    if (destruida) return;
    if (menos.matches) {
      tiempo=null;
      actividad=atencion=0;
      pintar(0,0,0,0);
    }
    const moviendo=modo!=='quieta'||actividad>0||tiempo!==null;
    programar(avanzar,moviendo && visible && !menos.matches && !document.hidden);
  }
  function avanzar(dt) {
    // Interpolar la energía y no reiniciar la fase al pasar el dedo entre botones.
    const k=1-Math.exp(-dt*18);
    actividad+=((modo==='quieta'?0:1)-actividad)*k;
    atencion+=((modo==='encima'?1:0)-atencion)*k;
    if (modo==='quieta' && actividad<.01) actividad=atencion=0;
    fase=(fase+2*PI*dt*(1+.58*atencion)/ciclo)%(2*PI);
    if (tiempo!==null) {
      tiempo+=dt;
      if (tiempo>=duracion) tiempo=null;
    }
    const t=tiempo===null?0:tiempo/duracion;
    const mezcla=1-tramo(t,0,.115,.9,1);
    pintar(fase,actividad*(1+.55*atencion)*mezcla,atencion*mezcla,t);
    if (!actividad && tiempo===null && modo==='quieta') actualizar();
  }
  function cambiar(nuevo) {
    modo=nuevo;
    actualizar();
  }
  const reposo=()=>cambiar('reposo');
  const encima=()=>cambiar('encima');
  const quieta=()=>cambiar('quieta');
  function elegida() {
    // Un toque repetido no interrumpe el salto ni reinicia el giro a mitad de camino.
    if (tiempo===null && !menos.matches) tiempo=0;
    actualizar();
  }
  if (automatico) {
    boton.addEventListener('pointerenter',encima,opciones);
    boton.addEventListener('pointerleave',reposo,opciones);
    boton.addEventListener('pointercancel',reposo,opciones);
    boton.addEventListener('click',elegida,opciones);
  }
  const observador=new IntersectionObserver(([entrada])=>{
    visible=entrada.isIntersecting;
    actualizar();
  });
  observador.observe(boton);
  document.addEventListener('visibilitychange',actualizar,opciones);
  menos.addEventListener('change',actualizar,opciones);
  actualizar();
  return {reposo,encima,elegida,quieta,destroy(){
    destruida=true;
    programar(avanzar,false);
    eventos.abort();
    observador.disconnect();
    svg.remove();
  }};
}

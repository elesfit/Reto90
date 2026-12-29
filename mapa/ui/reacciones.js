// Familia de Rafi: un solo cuerpo que se oscurece hacia la cara, sin contornos.
// Cada reacción tiene su color. Los gestos y la forma de montarlas no cambian.
const blanco = '#fff';
// n: centro de la cara, m: transición, c: color, p: sombra, l: luz del borde
export const TINTAS = {
  azul:     {n:'#07102b',m:'#143a9c',c:'#2f7dff',p:'#1c55d6',l:'#a9d0ff'},
  naranja:  {n:'#2a0b02',m:'#a83a00',c:'#ff7a1a',p:'#e65400',l:'#ffd3a3'},
  turquesa: {n:'#02211f',m:'#067a70',c:'#17d1b8',p:'#0aa593',l:'#b5fff1'},
  violeta:  {n:'#160733',m:'#5320ad',c:'#9a5bff',p:'#7436de',l:'#dcc6ff'},
  rosa:     {n:'#2e0518',m:'#ab2262',c:'#ff62a5',p:'#e03e84',l:'#ffd0e4'},
  claro:    {n:'#3b0a22',m:'#c9568a',c:'#ffb3d3',p:'#f58ab8',l:'#ffeaf3'},
  amarillo: {n:'#2b1500',m:'#a86a00',c:'#ffc629',p:'#f0a000',l:'#fff0b0'}
};
const defs = new Map();
const def = (nombre, hacer) => { defs.set(nombre, hacer); return nombre; };
const grupo = (parte, contenido) => `<g data-rx="${parte}">${contenido}</g>`;
const reflejo = contenido => `<g transform="translate(64 0) scale(-1 1)">${contenido}</g>`;
const ambos = contenido => contenido+reflejo(contenido);
const relleno = c => c.startsWith('#') || c==='none' ? c : `url(#@${c})`;
const forma = (d,c,op=1) => `<path d="${d}" fill="${relleno(c)}"${op<1?` opacity="${op}"`:''}/>`;
const trazo = (d,c,w,op=1) => `<path d="${d}" fill="none" stroke="${relleno(c)}" stroke-width="${w}"${op<1?` opacity="${op}"`:''}/>`;
const elipse = (x,y,rx,ry,c,angulo=0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${relleno(c)}"${angulo ? ` transform="rotate(${angulo} ${x} ${y})"` : ''}/>`;
const ojo = (x,y,rx,ry,a=0) => elipse(x,y,rx,ry,blanco,a);
const destello = (x,y,r,c=blanco) => `<g transform="translate(${x} ${y}) scale(${r})">`+
  forma('M0-1.2Q.12-.14 1 0Q.12.14 0 1.2Q-.12.14-1 0Q-.12-.14 0-1.2Z',c)+'</g>';
// El resplandor termina siempre dentro del cuadro: como imagen no se puede salir.
const resplandor = (t,chica) => chica ? '' : elipse(32,34,32,30,def('luz'+t,id =>
  `<radialGradient id="${id}"><stop offset=".4" stop-color="${TINTAS[t].c}" stop-opacity=".2"/><stop offset=".74" stop-color="${TINTAS[t].c}" stop-opacity=".09"/><stop offset="1" stop-color="${TINTAS[t].c}" stop-opacity="0"/></radialGradient>`));
let corte = 0;
// La silueta se guarda una sola vez: relleno, recorte y luz la usan con <use>, así al ondularla cambia todo junto.
function silueta(d,parte) { return def('forma'+(++corte),id=>`<path id="${id}" data-blando="${parte}" d="${d}"/>`); }
function luzDeBorde(k,t,chica) {
  if (chica) return '';
  const c=def('corte'+k,id=>`<clipPath id="${id}"><use href="#${id.replace('corte'+k,k)}"/></clipPath>`);
  // Trazos anchos y tenues recortados a la silueta: la luz se apaga hacia adentro.
  return `<g clip-path="url(#@${c})" fill="none" stroke="${TINTAS[t].l}">`+
    [[7.4,.06],[5.4,.09],[3.7,.12],[2.4,.16],[1.3,.2]].map(([w,o])=>`<use href="#@${k}" stroke-width="${w}" stroke-opacity="${o}"/>`).join('')+'</g>';
}
const pieza = (d,tinta,t,chica,parte) => { const k=silueta(d,parte); return `<g><use href="#@${k}" fill="${relleno(tinta)}"/>${luzDeBorde(k,t,chica)}</g>`; };
// Cuerpo con la cara fundida: la oscuridad nace en (x,y) y se vuelve color hacia el borde.
function cuerpo(d,t,x,y,r,chica,alto=.86,parte='cuerpo') {
  const T=TINTAS[t], g=def('cara'+t+String(x+'_'+y).replace(/\W/g,'_'),id=>
    `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}" gradientTransform="translate(${x} ${y}) scale(1 ${alto})">`+
    [[0,T.n],[.44,T.n],[.7,T.m],[.93,T.c]].map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')+'</radialGradient>');
  return pieza(d,g,t,chica,parte);
}
const pleno = (d,t,chica,parte) => pieza(d,def('piel'+t,id=>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${TINTAS[t].c}"/><stop offset="1" stop-color="${TINTAS[t].p}"/></linearGradient>`),t,chica,parte);
const miembro = (d,t,w) => `<g>${trazo(d,TINTAS[t].c,w)}${trazo(d,TINTAS[t].l,w*.3,.3)}</g>`;

// Brazo con músculo: antebrazo con puño y, encima, el bíceps como un volumen aparte.
const musculo = chica => pleno('M15.5 15.5Q19 13 22 16Q24.5 19.5 21.5 22.5Q19 26 16.5 31Q14 38 9.5 42.5Q4.5 45.5 2.5 40.5Q1 35 5 29Q9 23.5 14 19.5Q14 17 15.5 15.5Z','azul',chica,'antebrazo')+
  pleno('M2.5 41Q3 36 7.5 33.5Q13 28.5 18 32Q22.5 36.5 21 44Q19 51 12 49.5Q3.5 48 2.5 41Z','azul',chica,'biceps')+(chica?'':trazo('M8 37Q11.5 33 15.5 34',TINTAS.azul.l,1.5,.6));

// Fuerza: levanta una mancuerna de su misma materia.
function miga(chica) {
  const azul=TINTAS.azul, mango=def('mango',id=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="13" x2="0" y2="21"><stop stop-color="${azul.c}"/><stop offset=".5" stop-color="${azul.m}"/><stop offset="1" stop-color="${azul.c}"/></linearGradient>`);
  // En chico los discos van llenos: con el centro oscuro se perderían sobre negro.
  const disco=x=>{ const d=`M${x-6} 17Q${x-6} 5 ${x-1.5} 4.6Q${x} 4.4 ${x+1.5} 4.6Q${x+6} 5 ${x+6} 17Q${x+6} 29 ${x+1.5} 29.4Q${x} 29.6 ${x-1.5} 29.4Q${x-6} 29 ${x-6} 17Z`; return chica?pleno(d,'azul',true,'peso'):cuerpo(d,'azul',x,17,7.4,false,1.75,'peso'); };
  const barra=pieza('M3 13.8L10.25 13.8L17.5 13.8L24.75 13.8L32 13.8L39.25 13.8L46.5 13.8L53.75 13.8L61 13.8Q63.5 14 63.5 17Q63.5 20 61 20.2L53.75 20.2L46.5 20.2L39.25 20.2L32 20.2L24.75 20.2L17.5 20.2L10.25 20.2L3 20.2Q.5 20 .5 17Q.5 14 3 13.8Z',mango,'azul',chica,'peso')+disco(9.5)+disco(54.5)
    +pieza('M14 13.5L18.5 13.5L23 13.5L27.5 13.5L32 13.5L36.5 13.5L41 13.5L45.5 13.5L50 13.5Q52 14 52 17Q52 20 50 20.5L45.5 20.5L41 20.5L36.5 20.5L32 20.5L27.5 20.5L23 20.5L18.5 20.5L14 20.5Q12 20 12 17Q12 14 14 13.5Z',mango,'azul',chica,'peso');
  const d='M33 27Q35 33 41 35Q52 38 52 49Q52 62 40 62Q36 62 32 61.5Q28 62 24 62Q12 62 12 49Q12 38 23 35.5Q31 33 33 27Z';
  return resplandor('azul',chica)+grupo('roca',barra)+
    grupo('brazos',ambos(musculo(chica)))+
    grupo('miga',cuerpo(d,'azul',32,49,20,chica)+(chica?'<g/>':trazo('M29.5 54.5Q32 56.2 34.5 54.5',blanco,1.3))+
      ambos(ojo(25.3,48.5,chica?4.5:3.7,chica?5.8:4.9,-4)));
}

// Fuego: una brasa que pasa volando.
function mecha(chica) {
  const d='M3 3Q21 7 32 19Q31 12 27 6Q43 11 51 24C68 38 61 62 42 62Q30 62 22 52Q11 46 5 33Q13 38 20 37Q10 25 3 3Z';
  return grupo('vuelo',resplandor('naranja',chica)+cuerpo(d,'naranja',43,43.5,19.5,chica,.95)+
    trazo('M11 11Q22 18 28 27',TINTAS.naranja.l,chica?3:2.4,.75).replace('<path','<path data-blando="cuerpo"')+
    (chica?'<g/>':trazo('M44.6 51.2Q47.6 51.4 48.9 48.9',blanco,1.3))+
    ojo(37.5,46.5,chica?5:4.1,chica?6.2:5.4,-22)+ojo(50.3,41.3,chica?4.7:3.8,chica?6:5.2,-20));
}

// Aplauso: dos hermanas que chocan las palmas.
function mellis(chica) {
  const d='M1.5 43C1.5 33 10 31 11 20Q20 25 24 33C30 45 25 57 13.5 57C5.5 57 1.5 51 1.5 43Z';
  const ojos=trazo('M6 44Q8.3 38 11 43M15.5 42.5Q18 36.5 20.5 41.5',blanco,chica?3.2:2.2);
  const gota=cuerpo(d,'turquesa',13.3,44,14.5,chica,1)+(chica?'<g/>':trazo('M11.8 48.2Q14 50 16 47.8',blanco,1.2))+ojos+
    grupo('palma',miembro('M22 47Q28 38 28.8 20','turquesa',chica?6.4:5.4));
  const choque=trazo('M21 13L17.5 8.5M43 13L46.5 8.5','#7df0de',chica?3.4:2.1)+destello(32,8,chica?8:6.5,'#7df0de');
  return resplandor('turquesa',chica)+
    grupo('izq',gota)+grupo('der',reflejo(gota))+grupo('choque',choque);
}

// Crack: se la sabe toda y guiña el ojo.
function filo(chica) {
  const cola=pleno('M23 53Q3 58 3 36Q10 44 21 39Z','violeta',chica,'cola');
  const patas=pleno('M19 46Q16 60 24 60Q30 60 31 54L37 54Q38 60 44 60Q52 60 49 46Z','violeta',chica,'patas');
  const oreja=pleno('M36 24Q42 8 52 3.5Q57 2 57 8Q57 20 53 31Z','violeta',chica,'oreja');
  const cabeza=cuerpo('M13 32Q7 18 8 8Q9 3 14 6Q22 11 27 19Q34 16.5 41 19Q56 22 57 36Q57 52 34 53Q10 52 10 38Q10 35 13 32Z','violeta',34,37,21,chica);
  const guino=trazo('M38.5 37.5Q43.5 30 49 36.5',blanco,chica?4.4:3.1);
  return resplandor('violeta',chica)+cola+patas+grupo('oreja',oreja)+cabeza+
    (chica?'':trazo('M32.5 44.5Q36 46.5 39 43.3',blanco,1.4))+ojo(26.5,37,chica?5:4.1,chica?6.4:5.6,-6)+
    grupo('guino',guino)+(chica?'':grupo('reflejo',destello(58.5,15,5.5,'#ffd84d')));
}

// Abrazo: la grande envuelve a la chica.
function nido(chica) {
  const cierre=(d,w)=>trazo(d,blanco,w);
  const grande=cuerpo('M5 38C4 24 11 15 22 11Q29 9 31 3Q35 8 33 12C51 14 55 31 49 45C46 64 8 62 5 38Z','rosa',22,30,20,chica)
    +grupo('calma',cierre('M11.5 28Q15 33.5 18.8 28.5M24 29Q27.5 34.5 31.3 29.5',chica?3.6:2.4)+(chica?'':trazo('M19.3 35.5Q21.3 37.3 23.3 35.7',blanco,1.2)));
  const chico=cuerpo('M32 41Q32 30 43 27Q49 25 50 19Q56 23 56.5 29C66 38 58 52 45 52Q33 51 32 41Z','claro',46,39,14.5,chica,.86,'chico')
    +grupo('ojitos',cierre('M38.5 38.5Q41 42.7 43.8 38.7M48.2 38Q51 42 53.6 37.5',chica?3:2));
  const fondo=pleno('M25 52Q53 48 62 30Q65 57 38 59Z','rosa',chica,'fondo');
  const pliegue=pleno('M3 34C13 46 27 43 40 46.5Q51 49 58 43C56 55 45 62 29 62Q2 61 3 34Z','rosa',chica,'pliegue');
  return resplandor('rosa',chica)+grupo('nido',grupo('grande',grande)+grupo('fondo',fondo)+grupo('chico',chico)+grupo('pliegue',pliegue));
}

// Risa: no puede más.
function puf(chica) {
  const d='M10 40Q9 33 13 29Q7 27 6 21Q12 23 17 22Q15 16 18 10Q24 13 28 15Q31 8 38 4Q38 11 41 15Q46 12 51 12Q49 18 50 22Q56 21 60 24Q57 28 52 30Q56 36 55 43Q52 60 32 60Q13 60 10 40Z';
  const ojos=ambos(trazo('M17.5 28.5L25.5 32.5L17.5 36.5',blanco,chica?4:2.9));
  const boca=forma('M20 40Q32 43.5 44 40Q43 54 32 54Q21 54 20 40Z','#170a00')
    +forma('M24 49.5Q32 44.5 40 49.5Q36.5 54 32 54Q27.5 54 24 49.5Z','#ff4d5e')
    +forma('M20 40Q32 43.5 44 40L43.3 43.6Q32 47 20.7 43.6Z',blanco);
  const lagrima=forma('M8.5 33C8.5 37 8 43 4 43C-1.5 42.5.5 36 8.5 33Z','#8fdcff')+(chica?'':trazo('M5.5 38Q3.5 39.5 3.7 41',blanco,1,.8));
  return resplandor('amarillo',chica)+grupo('puf',cuerpo(d,'amarillo',32,40,24,chica,.88)+grupo('apretados',ojos)+grupo('boca',boca))+
    grupo('lagrimaI',lagrima)+grupo('lagrimaD',reflejo(lagrima));
}

const dibujos={fuerza:miga,fuego:mecha,aplauso:mellis,crack:filo,abrazo:nido,risa:puf};
function serie(chica) {
  const archivos={};
  for (const [nombre,dibujar] of Object.entries(dibujos)) {
    const prefijo='rx-'+nombre+(chica?'-c-':'-g-');
    defs.clear(); corte=0;
    const contenido=dibujar(chica).replaceAll('#@','#'+prefijo);
    const d=[...defs].map(([k,hacer])=>hacer(prefijo+k)).join('');
    archivos[nombre]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><defs>${d}</defs>${contenido}</svg>`;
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

// Siluetas vivas: la curva se parte en muchos puntos y cada uno se mueve por su cuenta.
// campo(x,y) devuelve [corrimiento en x, en y, cuánto se hincha hacia afuera].
function puntosDe(d) {
  const t=d.match(/[A-Z]|-?\d*\.?\d+/g),P=[]; let i=0,c='',x=0,y=0;
  const n=()=>+t[i++];
  while (i<t.length) {
    if (t[i]>='A') c=t[i++];
    if (c==='Z') break;
    if (c==='M') { x=n(); y=n(); P.push([x,y]); c='L'; continue; }
    const q=[[x,y]]; for (let k=0;k<(c==='C'?3:c==='Q'?2:1);k++) q.push([n(),n()]);
    const [fx,fy]=q[q.length-1],largo=q.slice(1).reduce((s,p,k)=>s+Math.hypot(p[0]-q[k][0],p[1]-q[k][1]),0),pasos=Math.max(1,Math.round(largo/2.6));
    for (let k=1;k<=pasos;k++) {
      let r=q; const u=k/pasos;
      while (r.length>1) r=r.slice(1).map((p,j)=>[r[j][0]+(p[0]-r[j][0])*u,r[j][1]+(p[1]-r[j][1])*u]);
      P.push(r[0]);
    }
    x=fx; y=fy;
  }
  const cerrada=d.includes('Z');
  if (cerrada && Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1])<.1) P.pop();
  // Normal hacia afuera, suavizada para que las puntas no se abran.
  const N=P.length,area=P.reduce((s,p,k)=>{ const o=P[(k+1)%N]; return s+p[0]*o[1]-o[0]*p[1]; },0),signo=area>0?1:-1;
  return {cerrada,P:P.map(([px,py],k)=>{
    const a=P[(k-1+N)%N],b=P[(k+1)%N],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=l>2.6?signo/l:0;
    return [px,py,cerrada?(b[1]-a[1])*m:0,cerrada?-(b[0]-a[0])*m:0];
  })};
}
// Con más de dos figuras a la vez, cada silueta se recalcula cuadro por medio y por turnos.
let turno=0,turnar=false,siluetas=0;
function blandas(svg) {
  const yo=siluetas++;
  const partes={};
  for (const el of svg.querySelectorAll('[data-blando]')) (partes[el.dataset.blando] ||= []).push({el,...puntosDe(el.getAttribute('d'))});
  const f2=n=>Math.round(n*100)/100;
  return (nombre,campo)=>{
    if (turnar && (turno+yo)%2) return;
    for (const {el,P,cerrada} of partes[nombre]||[]) {
      const N=P.length,X=new Array(N),Y=new Array(N);
      for (let k=0;k<N;k++) { const [x,y,nx,ny]=P[k],[dx,dy,b=0]=campo(x,y); X[k]=x+dx+nx*b; Y[k]=y+dy+ny*b; }
      const mx=k=>f2((X[k]+X[(k+1)%N])/2),my=k=>f2((Y[k]+Y[(k+1)%N])/2);
      let d=cerrada?`M${mx(N-1)} ${my(N-1)}`:`M${f2(X[0])} ${f2(Y[0])}`;
      for (let k=cerrada?0:1;k<(cerrada?N:N-1);k++) d+=`Q${f2(X[k])} ${f2(Y[k])} ${mx(k)} ${my(k)}`;
      el.setAttribute('d',cerrada?d+'Z':d+`L${f2(X[N-1])} ${f2(Y[N-1])}`);
    }
  };
}
// Resorte: sigue al cuerpo con retraso y se pasa un poco. Devuelve cuánto quedó atrás.
function resorte(rigidez=190,freno=13) {
  let x=0,v=0;
  return (meta,dt)=>{
    if (!dt) { x=meta; v=0; return 0; }
    for (let q=0;q<4;q++) { v+=((meta-x)*rigidez-v*freno)*dt/4; x+=v*dt/4; }
    return Math.max(-9,Math.min(9,x-meta));
  };
}
// Como una bandera: una sola onda lenta nace en la base (s=0) y viaja hasta la punta (s=1).
// Los dos costados se corren lo mismo, así el cuerpo se mece sin cambiar de ancho ni de silueta.
const altura=(base,punta,y)=>limitar((base-y)/(base-punta));
function bandera(f,s,fase=0) {
  const p=s*Math.sqrt(s);
  return {mece:p*(.82*sin(f-2.1*s+fase)+.13*sin(2*f-3.4*s+fase)),estira:p*.2*sin(2*f+.9+fase)};
}
// f es la fase continua del ciclo, a su intensidad, h la atención y t el gesto (0..1).
function animarMiga(svg,chica) {
  const base=parte(svg,'miga');
  const ojos=envolver('ojos',[...base.children].slice(2));
  const esfuerzo=agregar(base,'esfuerzo',ambos(trazo('M22 45L27.5 48.5L22 52',blanco,chica?3.4:2.5)));
  const feliz=agregar(base,'feliz',ambos(trazo('M21.5 50.5Q25 42.5 28.5 50.5',blanco,chica?3.4:2.6)));
  const cuerpo=pivote(base,32,61),mirar=pivote(ojos,32,45);
  const blando=blandas(svg),rx=resorte(),ry=resorte(150,10),rb=resorte(210,9);
  const peso=pivote(parte(svg,'roca'),32,17),brazos=pivote(parte(svg,'brazos'),32,43);
  return (f,a,h,t,dt,v)=>{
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
    const alto=-33*flexion,atrasX=rx(x,dt),atrasY=ry(-alto,dt),curva=1.5*v*(.6+.4*sin(f-.8))+.62*rb(mano,dt)+2.2*preparar;
    // El peso dobla la mancuerna: las puntas bajan y rebotan después que las manos.
    blando('peso',(px)=>{ const u=(px-32)/30; return [-.35*curva*u*Math.abs(u),curva*(u*u-.12)]; });
    blando('cuerpo',(px,py)=>{ const s=altura(56,27,py),F=bandera(f,s); return [v*4.6*F.mece+atrasX*s*s,v*2.6*F.estira+.45*atrasY*s*s]; });
    mirar(0,-h,0,1+.09*h,1+.12*h-.84*(fuerza+alegria));
    opacidad(ojos,1-fuerza-alegria);
    opacidad(esfuerzo,fuerza);
    opacidad(feliz,alegria);
  };
}

function animarMecha(svg,chica) {
  const base=parte(svg,'vuelo'),contenido=[...base.children];
  const i=chica?0:1, j=chica?2:3;
  const raya=pivote(envolver('raya',contenido.slice(i+1,j)),37,34);
  const cola=pivote(envolver('estela',[contenido[i],parte(svg,'raya')]),43,43);
  const ojos=pivote(envolver('ojos',contenido.slice(j+1)),43,43);
  const volar=pivote(base,34,34),blando=blandas(svg),rx=resorte(120,10),ry=resorte(120,10);
  const diagonal=envolver('diagonal',[...base.children]);
  // Alinear un eje con la trayectoria permite estirar la brasa en el sentido del vuelo.
  diagonal.setAttribute('transform','rotate(-45 34 34)');
  const estirar=pivote(envolver('impulso',[diagonal]),34,34);
  const chispas=[[18,26],[32,16],[34,43],[14,40]].map(([x,y],i)=>{
    const g=agregar(svg,'chispa'+i,forma(`M${x-4} ${y-6}q10 4 7 9q-6 1-7-9Z`,TINTAS.naranja.l));
    svg.prepend(g);
    return {g,mover:pivote(g,x,y)};
  });
  return (f,a,h,t,dt,v)=>{
    const juntar=pulso(t,0,.23,.43),salida=pulso(t,.21,.375,.52);
    const freno=pulso(t,.48,.57,.72),rebote=pulso(t,.58,.72,.87);
    const envion=paso(.235,.54,t)*(1-paso(.54,.77,t));
    const x=-9*juntar+10*envion-4*rebote+1.6*pulso(t,.75,.86,1);
    const y=-8*juntar+5*envion-4*rebote;
    const onda=a*sin(f)+2*salida-1.8*freno+rebote;
    volar(x+a*.9*cos(f)+h*2,y+a*1.9*sin(f)-h*2,-9*juntar+6*envion+a*2*cos(f));
    const ax=rx(x,dt),ay=ry(y,dt),lado=(ax-ay)*.5,atras=(ax+ay)*.5;
    blando('cuerpo',(px,py)=>{
      const s=limitar((52-px+52-py)/98),q=px-py,F=bandera(f,s,q*.012),p=s*s;
      const o=v*6.4*F.mece+lado*p*1.5,e=v*3.6*F.estira+atras*p;
      return [(o+e)*.71,(e-o)*.71];
    });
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
    const pupilas=agregar(gota,'mirada',ojo(8.7,42.5,2.6,3.6,-8)+ojo(18,41,2.5,3.6,-8));
    return {dir:i?1:-1, cuerpo:pivote(base,i?49:15,43),palma:pivote(mano,21,43),
      pupilas,arcos,mirar:pivote(pupilas,13.5,42),reir:pivote(arcos,13.5,42)};
  });
  const blando=blandas(svg),rx=resorte(),ry=resorte(150,10);
  const brillo=parte(svg,'choque'),chocar=pivote(brillo,32,14);
  return (f,a,h,t,dt,v)=>{
    const miradas=tramo(t,0,.1,.27,.39);
    const carga=pulso(t,.11,.25,.38),impulso=pulso(t,.23,.34,.45);
    const u=limitar((t-.27)/.49),salto=4*u*(1-u);
    const golpe=pulso(t,.42,.505,.61),separar=pulso(t,.5,.62,.79);
    const apoyo=pulso(t,.69,.77,.87),bote=pulso(t,.79,.88,1);
    const abrir=tramo(t,.035,.21,.36,.49);
    const ax=rx(-(abrir*2+separar*2.7-1.35*golpe),dt),ay=ry(2*carga-11*salto-2.3*bote,dt);
    blando('cuerpo',(px,py)=>{ const s=altura(55,20,py),F=bandera(f,s),p=s*s; return [v*5*F.mece+(ax*1.3-separar*2)*p,v*2.8*F.estira+ay*.45*p]; });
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
  const abierto=agregar(cabeza,'abierto',ojo(44,36,4.1,5.6,6));
  const reflejo=parte(cabeza,'reflejo')||agregar(cabeza,'reflejo',destello(57,16,6,'#ffd84d'));
  const girar=pivote(cuerpo,32,33),inclinar=pivote(cabeza,33,43);
  const patear=pivote(patas,33,48),abanicar=pivote(cola,23,44);
  const escuchar=pivote(oreja,46,25),picar=pivote(guino,44,35);
  const blando=blandas(svg),rg=resorte(150,10),ry=resorte(150,10);
  const mirar=pivote(abierto,44,36),chispa=pivote(reflejo,57,17);
  return (f,a,h,t,dt,v)=>{
    const respirar=a*sin(f),agachar=pulso(t,0,.16,.26);
    const u=limitar((t-.17)/.46),salto=4*u*(1-u);
    const vuelta=paso(.19,.61,t);
    const caer=pulso(t,.59,.655,.74),bote=pulso(t,.655,.73,.81);
    const flexion=.24*agachar+.21*caer-.09*bote-.035*respirar;
    const escala=1-.16*salto;
    girar(0,25*flexion-10*salto-2*h,360*vuelta-10*agachar+5*caer,
      escala*(1+.45*flexion),escala*(1-flexion));
    const gesto=pulso(t,.65,.779,1);
    const giro=rg(-10*agachar+5*caer+12*gesto-5*salto+6*h,dt)+7*sin(2*PI*vuelta)*salto,ay=ry(25*flexion-10*salto,dt);
    const orejas=fase=>(px,py)=>{ const s=altura(34,4,py),F=bandera(f,s,fase),p=s*s; return [v*3.9*F.mece-.42*giro*p,v*2.2*F.estira+.5*ay*p]; };
    blando('cuerpo',orejas(0));
    blando('oreja',orejas(-.3));
    blando('cola',(px,py)=>{ const s=limitar((25-px)/22),F=bandera(f,s,.6),p=s*s; return [v*2.6*F.estira-.15*giro*p,v*5.6*F.mece+.6*giro*p+.4*ay*p]; });
    blando('patas',(px,py)=>[v*.3*sin(f+px*.1),0]);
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
  const blando=blandas(svg),rx=resorte(),ry=resorte(130,9),rm=resorte(140,9);
  const saltar=pivote(peque,45,44),ojos=parte(peque,'ojitos');
  const contento=agregar(peque,'contento',trazo('M38 40.5Q40.8 35 43.8 39.8M48 39.5Q50.8 34 53.8 38.5',blanco,chica?3:2));
  const calma=parte(base,'calma');
  const mirar=agregar(parte(base,'grande'),'mirar',ojo(15,29,3.3,4.4,-6)+ojo(27.7,30,3.3,4.4,-6));
  return (f,a,h,t,dt,v)=>{
    const aire=a*sin(f),balanceo=a*sin(f-.65);
    const recibir=tramo(t,0,.17,.33,.49);
    const u=limitar((t-.16)/.28),salto=4*u*(1-u);
    const apretar=tramo(t,.38,.51,.69,.83),golpe=pulso(t,.38,.47,.58);
    const mecer=sin(2*PI*(t-.48)/.32)*tramo(t,.45,.53,.73,.87);
    const asomar=pulso(t,.73,.85,1);
    const am=rm(10*mecer-5*recibir,dt),ax=rx(10*recibir-2.5*apretar,dt),ay=ry(-21*salto-7*asomar,dt);
    blando('cuerpo',(px,py)=>{ const s=altura(40,3,py),F=bandera(f,s),p=s*s; return [v*5.2*F.mece+.45*am*p,v*2.8*F.estira-2*golpe*p]; });
    blando('chico',(px,py)=>{ const s=altura(46,19,py),F=bandera(f,s,1.3),p=s*s; return [v*3.8*F.mece+(.6*ax+.3*am)*p,v*2.2*F.estira+.45*ay*p]; });
    blando('pliegue',(px,py)=>{ const u=limitar((46-py)/12); return [v*.4*sin(f+px*.1),v*1.1*sin(f-px*.11)*u+.3*am*u*(px-30)/28]; });
    blando('fondo',(px,py)=>{ const s=altura(50,30,py),F=bandera(f,s,.8),p=s*s; return [v*3*F.mece+.4*am*p,v*1.8*F.estira]; });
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
  const blando=blandas(svg),rx=resorte(),ry=resorte(150,9);
  const cuerpo=pivote(parte(svg,'puf'),32,55);
  const ojos=pivote(parte(svg,'apretados'),32,32.5),boca=pivote(parte(svg,'boca'),32,42);
  const gotas=['lagrimaI','lagrimaD'].map((id,i)=>{
    const g=parte(svg,id);
    return {g,dir:i?1:-1,mover:pivote(g,i?54:10,36)};
  });
  return (f,a,h,t,dt,v)=>{
    const aire=a*sin(f),contener=tramo(t,0,.25,.3,.4);
    const temblar=sin(2*PI*19*t)*tramo(t,.08,.19,.3,.37);
    const risa=tramo(t,.29,.37,.7,.84);
    const sacudir=sin(2*PI*(t-.32)/.15)*risa;
    const soltar=pulso(t,.72,.83,1),giro=risa*sin(2*PI*(t-.3)/.3);
    const alto=1+.038*aire+.07*h+.12*contener+.08*risa+.135*sacudir-.12*soltar;
    cuerpo(1.2*temblar,-3*risa-2*sacudir,2*aire+1.3*temblar+9*giro-4*soltar,
      1+.15*contener-.1*sacudir-.02*aire+.05*soltar,alto);
    const ax=rx(1.2*temblar+.55*(1.3*temblar+9*giro-4*soltar),dt),ay=ry(-55*(alto-1)-3*risa-2*sacudir,dt);
    // Cada mechón ondula a su tiempo y sacude con la carcajada.
    blando('cuerpo',(px,py)=>{ const s=altura(48,5,py),F=bandera(f,s,px*.02),p=s*s; return [v*5*F.mece+ax*p,v*4*F.estira+.45*ay*p]; });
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
// Brasas que se sueltan de las puntas, como en Rafi. Sólo en la versión grande y en movimiento.
const BRASAS={fuerza:['azul',[[32,26],[35,28]]],fuego:['naranja',[[6,8],[24,8],[8,30]]],aplauso:['turquesa',[[12,20],[52,20]]],crack:['violeta',[[10,8],[54,8],[6,36]]],abrazo:['rosa',[[31,6],[51,20]]],risa:['amarillo',[[20,12],[38,6],[50,14]]]};
function crearBrasas(svg,tipo) {
  const [tinta,origen]=BRASAS[tipo],T=TINTAS[tinta],n=origen.length*2;
  const capa=document.createElementNS('http://www.w3.org/2000/svg','g');
  capa.innerHTML=Array.from({length:n},(_,i)=>`<g opacity="0"><circle r="${1.9-i%3*.35}" fill="${T.c}" opacity=".32"/><circle r="${.85-i%3*.16}" fill="${T.l}"/></g>`).join('');
  svg.querySelector('defs').after(capa);
  const chispas=[...capa.children];
  return (f,v)=>chispas.forEach((g,i)=>{
    const u=(f/(2*PI)+i/n+(i%2)*.13)%1,[x,y]=origen[i%origen.length],d=tipo==='fuego'?1:0;
    g.setAttribute('opacity',(v*Math.min(1,u*7)*(1-u)**1.2).toFixed(3));
    g.setAttribute('transform',`translate(${(x+(i%2?1:-1)*2.6*sin(5*u+i)-d*11*u).toFixed(2)} ${(y+2-(d?9:15)*u).toFixed(2)}) scale(${(1.1-.7*u).toFixed(2)})`);
  });
}
let instancia=0;

// Todas las instancias visibles comparten un reloj. No se acumula tiempo a oscuras.
const activos=new Set();
let raf=0,anterior=null;
function cuadro(ms) {
  const dt=anterior===null?0:Math.min(.05,(ms-anterior)/1000);
  anterior=ms;
  turno++; turnar=activos.size>2;
  for(const dibujar of activos) dibujar(dt);
  turnar=false;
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
  const mover=crear(svg,chica),mecer=tipo==='fuego'?null:envolver('mecer',[...svg.children].slice(1)),brasas=chica?null:crearBrasas(svg,tipo);
  const pintar=(f,a,h,t,dt,v)=>{ mover(f,a,h,t,dt,v); brasas?.(f,v);
    // Todo el cuerpo se inclina apenas, con la cara incluida; las puntas llegan después.
    if (mecer) { const k=.045*v*sin(f+.35); mecer.setAttribute('transform',`matrix(1 0 ${(-k).toFixed(4)} 1 ${(k*60).toFixed(3)} 0)`); } };
  pintar(0,0,0,0,0,0);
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
      pintar(0,0,0,0,0,0);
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
    pintar(fase,actividad*(1+.55*atencion)*mezcla,atencion*mezcla,t,dt,actividad);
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

// Ráfaga · Ilustración SVG sin dependencias. Cada pose apoya en (160,304).
(function () {
  'use strict';
  const etapas = [
    {
      dia: 0,
      escala: 0.86,
      cima: 138,
      cara: [158, 230, 34],
      cuerpo: 'M160 304 C91 304 56 276 56 230 C56 172 169 189 175 138 C199 155 190 174 211 188 Q230 199 242 180 C239 199 264 206 264 236 C264 284 221 304 160 304Z',
      interior: 'M56 250 C68 186 165 210 181 158 Q181 189 210 202 Q227 207 240 195 Q241 204 247 211 C264 240 253 302 162 304 C112 304 63 290 56 250Z',
      frente: 'M75 241 C83 203 147 213 172 180 C178 197 192 199 209 207 Q219 214 231 207 Q227 216 232 221 C268 271 213 294 160 294 C111 294 68 278 75 241Z',
    },
    {
      dia: 1,
      escala: 0.52,
      cima: 96,
      cara: [158, 222, 36],
      cuerpo: 'M160 304 C102 304 63 270 63 216 C63 182 85 154 119 144 C132 140 141 138 151 134 Q156 132 159 131 C176 125 189 111 186 96 C212 116 198 144 216 156 C222 161 229 166 234 173 C246 185 256 201 256 219 C256 271 214 304 160 304Z',
      interior: 'M67 229 C64 171 171 163 190 115 C184 148 242 162 245 221 L230 286 L148 309 L87 274Z',
      frente: 'M79 230 C79 184 153 180 168 152 C175 169 164 175 165 184 C179 171 226 184 234 216 Q237 229 234 233 Q241 229 242 221 C245 261 216 295 159 295 C103 295 79 268 79 230Z',
      ojos: [20, 22],
    },
    {
      dia: 7,
      escala: 0.67,
      cima: 79,
      cara: [158, 222, 35],
      cuerpo: 'M160 304 C102 304 63 270 63 216 C63 166 102 148 136 138 C174 127 208 115 203 79 C246 125 197 152 213 178 Q237 175 249 144 C246 178 256 191 256 218 C256 270 215 304 160 304Z',
      interior: 'M67 223 C76 165 180 165 211 115 C207 144 181 156 195 193 Q232 188 244 172 C237 192 259 244 221 288 L144 306 L90 273Z',
      frente: 'M80 233 C82 181 148 185 173 146 C184 165 164 179 169 189 C185 179 207 194 231 172 Q228 186 219 195 C231 204 241 221 234 238 Q240 235 243 227 C242 266 214 296 159 296 C103 296 74 267 80 233Z',
      ojos: [18.4, 21.6],
    },
    {
      dia: 14,
      escala: 0.83,
      cima: 66,
      cara: [157, 224, 34],
      cuerpo: 'M160 304 C103 304 64 271 64 218 C64 179 88 153 116 137 C131 129 141 120 143 105 Q156 113 154 131 C185 107 226 110 226 66 C261 117 201 141 213 178 C224 167 246 171 260 146 C261 176 251 181 255 216 C258 269 215 304 160 304Z',
      interior: 'M65 228 C69 183 121 166 137 140 Q142 148 139 152 C168 122 210 132 231 94 C214 130 185 143 199 192 Q237 185 256 160 C240 183 260 242 223 287 L153 307 L83 274Z',
      frente: 'M79 235 C72 185 164 179 174 144 C186 166 161 181 167 192 C184 181 206 194 231 174 Q227 187 218 197 C246 218 226 226 237 245 Q241 240 242 231 C244 268 212 296 157 296 C97 296 77 259 79 235Z',
      ojos: [16.8, 21],
      chispas: [[66, 99, 'M166 99 C158 85 178 82 178 66 C193 79 180 95 166 99Z']],
    },
    {
      dia: 30,
      escala: 1,
      cima: 40,
      cara: [156, 225, 32],
      cuerpo: 'M160 304 C105 304 64 273 64 218 C64 185 84 152 119 131 C138 119 145 107 144 89 Q161 100 157 122 C183 85 243 97 238 40 C285 111 191 127 203 176 C213 154 251 172 273 130 C277 168 253 180 254 214 C257 270 217 304 160 304Z',
      interior: 'M67 242 C64 197 89 173 125 152 Q148 139 153 125 Q155 136 151 144 C170 118 228 119 245 75 C227 122 186 128 192 188 C207 170 249 187 270 142 C262 180 247 187 247 222 C247 277 205 304 154 304 Q81 304 67 242Z',
      frente: 'M78 231 C79 175 160 181 178 135 C189 158 162 174 166 192 C185 178 215 192 234 169 Q231 187 216 197 C245 217 223 234 237 248 Q244 240 245 228 C249 273 199 295 159 295 C111 295 74 267 78 231Z',
      ojos: [15, 20.7],
      chispas: [[36, 84, 'M177 84 C171 56 197 63 199 36 C218 62 191 79 177 84Z']],
    },
    {
      dia: 60,
      escala: 1.17,
      cima: 14,
      cara: [156, 224, 32],
      cuerpo: 'M160 304 C96 304 60 267 60 218 C60 190 75 171 64 145 Q82 151 86 167 C94 134 141 121 127 65 Q153 86 148 113 C180 65 255 82 237 14 C301 96 174 109 199 169 C214 137 264 150 281 95 C293 154 251 165 259 213 C266 272 215 304 160 304Z',
      interior: 'M65 217 Q78 194 75 165 Q83 173 84 188 C101 141 129 152 143 97 Q149 113 144 131 C181 90 218 102 249 51 C239 110 160 125 189 180 C215 157 261 152 274 127 Q245 185 251 221 Q255 285 168 305 Q76 297 65 217Z',
      frente: 'M74 231 C73 182 160 174 179 119 C192 155 152 169 166 192 C186 173 218 190 241 157 Q234 186 216 196 C241 212 224 232 239 246 Q247 238 248 226 C250 269 206 294 159 294 C103 294 71 267 74 231Z',
      ojos: [14.8, 21.4],
      chispas: [[16, 76, 'M168 76 C159 46 193 46 187 16 C219 48 182 58 168 76Z'], [74, 112, 'M247 112 C241 94 264 93 262 74 C283 94 256 101 247 112Z']],
    },
    {
      dia: 90,
      escala: 1.34,
      cima: -19,
      cara: [156, 223, 33],
      cuerpo: 'M160 304 C89 304 55 264 54 222 C54 182 24 171 42 118 Q48 152 72 158 C64 107 127 94 101 30 C125 47 141 76 130 103 C167 38 264 61 228 -19 C335 68 153 92 193 154 C214 100 272 132 290 56 C307 110 256 142 256 174 Q278 169 290 140 C295 177 266 185 266 220 C266 272 218 304 160 304Z',
      interior: 'M56 201 Q58 177 48 152 Q60 172 76 178 C78 139 129 119 117 76 Q132 100 121 128 C154 74 230 73 254 25 C248 87 141 121 182 171 C209 135 264 131 281 97 Q248 132 247 192 Q269 185 282 163 C254 214 278 281 160 304 C82 304 60 266 56 201Z',
      frente: 'M69 235 C54 205 89 191 87 168 Q95 175 93 191 C109 164 156 163 166 106 C191 149 140 164 161 190 C194 161 214 187 249 138 Q241 171 216 193 C249 207 222 233 242 247 Q252 232 250 207 C271 253 219 294 159 294 C96 294 74 261 69 235Z',
      ojos: [14.6, 22],
      chispas: [[-6, 58, 'M150 58 C146 26 184 28 174 -6 C215 29 168 38 150 58Z'], [32, 83, 'M255 83 C244 61 278 59 275 32 C301 63 265 63 255 83Z'], [70, 111, 'M69 111 C47 100 66 87 54 70 C83 83 64 97 69 111Z']],
    },
  ];
  const hitos = etapas.slice(1).map(e => e.dia);
  const etapaDe = dia => etapas.filter(e => e.dia <= dia).pop();

  // A 34 px se reserva más superficie para la cara y se agrupan las puntas laterales.
  function modelo(dia, chica) {
    const base = etapaDe(dia);
    if (!chica || dia < 60) return base;
    const ultima = dia >= 90;
    return {
      ...base,
      cima: ultima ? 26 : 40,
      cuerpo: ultima
        ? 'M160 304 C91 304 48 267 48 217 C48 149 119 142 104 65 Q136 86 135 118 C166 64 245 86 229 26 C291 97 179 115 196 166 C214 130 262 157 288 97 C303 146 268 173 270 217 C271 272 220 304 160 304Z'
        : 'M160 304 C93 304 55 267 55 218 C55 145 132 143 126 81 Q150 93 149 124 C178 82 241 98 238 40 C285 112 184 123 202 173 C216 151 253 165 278 121 C278 164 260 181 263 215 C267 272 216 304 160 304Z',
      interior: etapaDe(30).interior,
      frente: 'M69 227 C69 173 149 175 175 125 Q188 149 165 184 Q214 167 234 150 Q234 173 226 184 C276 252 219 294 160 294 C90 294 69 254 69 227Z',
      ojos: [17,22],
      chispas: ultima ? [base.chispas[0]] : etapaDe(30).chispas
    };
  }

  function svgRafaga(dia, chica = false, id = 'r') {
    const e = modelo(dia,chica);
    const gris = !dia;
    const [x, y, distancia] = e.cara;
    const nombre = gris ? 'Ráfaga sin racha' : `Ráfaga, día ${dia}`;
    const ref = key => `url(#${id}-${key})`;
    const tono = (key, colores) => {
      const tipo = key.startsWith('halo') ? 'radialGradient' : 'linearGradient';
      const eje = tipo === 'linearGradient' ? ' x1="0" y1="0" x2="0" y2="1"' : '';
      const stops = colores.map(([p,c,a=1]) =>
        `<stop offset="${p}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
      return `<${tipo} id="${id}-${key}"${eje}>${stops}</${tipo}>`;
    };
    const gradientes = [
      tono('fuego', gris ? [[0,'#858585'],[1,'#393939']] :
        [[0,'#ff535b'],[.32,'#ff303b'],[.63,'#fa1226'],[1,'#c80620']]),
      tono('medio', gris ? [[0,'#565656'],[.65,'#383838'],[1,'#606060']] :
        [[0,'#ff303b'],[.42,'#e0081f'],[.75,'#bd041e'],[1,'#ff303b']]),
      tono('cara', gris ? [[0,'#232323'],[.54,'#121212'],[1,'#292929']] :
        [[0,'#a60821'],[.32,'#4a0717'],[.55,'#310611'],[.82,'#500919'],[1,'#861025']]),
      tono('filo', gris ? [[0,'#dedede'],[1,'#aaa']] :
        [[0,'#ffbfc3'],[.45,'#ff6974'],[1,'#ff4855']]),
      tono('haloRojo',[[0,'#ff303b',.72],[.5,'#ff303b',.36],[.75,'#ff303b',.09],[1,'#ff303b',0]]),
      tono('haloOjo',[[0,'#fff'],[.4,'#fff',.65],[.6,'#ffcccf',.15],[1,'#ffcccf',0]]),
      tono('haloPiso',gris ? [[0,'#888',.35],[1,'#888',0]] :
        [[0,'#ff9399',.85],[.4,'#ff303b',.38],[1,'#ff303b',0]])
    ].join('\n    ');
    const luz = (cx,cy,rx,ry,clave) =>
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${ref('halo'+clave)}"/>`;
    const escala = chica ? Math.min(30/(304-e.cima),.146) : e.escala;
    const centro = chica ? 17 : 260;
    const pie = chica ? 32 : 461;
    const lado = chica ? 34 : 520;
    const filo = chica && !gris ? 'none' : ref('filo');
    const piso = chica ? '' : `<g data-piso="">${gris ? '' : luz(160,310,180,28,'Rojo')}${luz(160,310,126,13,'Piso')}</g>`;
    const halo = gris || chica ? '' : luz(160,178,192,174,'Rojo') + luz(198,e.cima+65,116,85,'Rojo');
    const chispas = (e.chispas || []).map(([a,b,d]) => {
      const cx = Number(d.match(/\d+/)[0])+11;
      return `<g data-chispa="">${chica ? '' : luz(cx,(a+b)/2,34,48,'Rojo')}<path d="${d}" fill="${ref('fuego')}" stroke="${filo}"/></g>`;
    }).join('\n      ');
    const ojos = [-1,1].map(signo => {
      const grande = dia >= 60;
      const cx = x+signo*(distancia+(chica ? (grande ? 7 : 2) : 0));
      if (gris) return `<path d="M${cx-15} ${y} c5 12 25 12 30 0" fill="none" stroke="#dedede" stroke-width="7" stroke-linecap="round"/>`;
      const rx = e.ojos[0]*(chica ? (grande ? 1.56 : 1.28) : 1);
      const ry = e.ojos[1]*(chica ? (grande ? 1.34 : 1.18) : 1);
      return `<g transform="rotate(${signo*6} ${cx} ${y})">${chica ? '' : luz(cx,y,rx+20,ry+20,'Ojo')}<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}" fill="white"/></g>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" role="img" aria-label="${nombre}">
  <title>${nombre}</title>
  <defs>
    ${gradientes}
    <path id="${id}-forma" data-fuego="" d="${e.cuerpo}"/>
    <clipPath id="${id}-clip"><use href="#${id}-forma"/></clipPath>
  </defs>
  <g transform="translate(${centro} ${pie}) scale(${escala}) translate(-160 -304)">
    ${piso}
    <g data-pose="">
      <g data-halo="">${halo}</g>
      <use href="#${id}-forma" fill="${ref('fuego')}"/>
      <g clip-path="${ref('clip')}">
        <path data-interior="" d="${e.interior}" fill="${ref('medio')}"/>
        <path data-frente="" d="${e.frente}" fill="${ref('cara')}"/>
        <use href="#${id}-forma" fill="none" stroke="${filo}" stroke-width="${gris ? (chica ? 10 : 3.6) : 1.9}"/>
      </g>
      ${chispas}
      <g data-ojos="">${ojos}</g>
    </g>
  </g>
</svg>`;
  }

  if (typeof window === 'undefined') {
    globalThis.exportarRafaga = {svgRafaga, hitos};
    return;
  }

  const limitar = x => Math.min(1,Math.max(0,x));
  const diasValidos = n => Number.isFinite(+n) ? Math.max(0,Math.floor(+n)) : 0;
  const mezclar = (a,b,t) => a+(b-a)*t;
  function paso(a,b,x) {
    const u = limitar((x-a)/(b-a));
    return u*u*(3-2*u);
  }
  const pulso = (a,b,c,x) => paso(a,b,x)*(1-paso(b,c,x));
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let secuencia = 0;
  // El diálogo cubre también a las otras instancias visibles de la misma página.
  const instancias = new Set();
  const sincronizar = () => instancias.forEach(actualizar => actualizar());

  // Solo cambia la parte alta de las curvas. Cada punto sigue la onda con
  // un retardo vertical y con frecuencias distintas en el centro y los lados.
  function corriente(nodo, amplitud) {
    const partes = nodo.getAttribute('d').split(/(-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?)/);
    const puntos = [];
    for (let i=1; i<partes.length; i+=2) {
      const [x,y] = partes[i].split(/\s+/).map(Number);
      const peso = limitar((207-y)/145)*amplitud;
      if (peso) puntos.push({i,x,y,peso, fase:y*.028+x*.019, frecuencia: x<148 ? 4.8 : x>250 ? 6.6 : 5.5});
    }
    return (t, energia) => {
      for (const {i,x,y,peso,fase,frecuencia} of puntos) {
        const onda = frecuencia*t+fase;
        const k = peso*energia;
        const dx = k*(9*Math.sin(onda)+4*Math.sin(t*8+y*.053));
        const dy = k*(11*Math.cos(onda*.82)+4*Math.sin(t*9+x*.1));
        partes[i] = (x+dx).toFixed(1)+' '+(y+dy).toFixed(1);
      }
      nodo.setAttribute('d',partes.join(''));
    };
  }

  // Las poses se crean una vez por cambio de día. Nunca se reemplaza el SVG por cuadro.
  function crearFigura(el,dia,chica) {
    const e = modelo(dia,chica);
    const [x,y,sep] = e.cara;
    const svg = new DOMParser().parseFromString(svgRafaga(dia,chica,'rafaga'+(++secuencia)),'image/svg+xml').documentElement;
    svg.style.cssText = 'display:block;width:100%;height:100%;overflow:visible';
    el.replaceChildren(svg);
    const buscar = nombre => svg.querySelector('[data-'+nombre+']');
    const pose = buscar('pose'), ojos = buscar('ojos'), halo = buscar('halo');
    const chispas = [...svg.querySelectorAll('[data-chispa]')];
    const mover = [corriente(buscar('fuego'),1), corriente(buscar('interior'),.94),
      corriente(buscar('frente'),.34)];
    const parpados = document.createElementNS(svg.namespaceURI,'path');
    for (const [k,v] of Object.entries({fill:'none',stroke:'white','stroke-linecap':'round','stroke-width':7,opacity:0})) parpados.setAttribute(k,v);
    pose.append(parpados);
    const escala = chica ? 1 : crecimiento(dia);
    function cuadro(t, {alto=1, ancho=1, subida=0, apertura=1, gesto=0, mirada=0, energia=1, luz=1}={}) {
      const sx = escala*ancho, sy = escala*alto;
      pose.setAttribute('transform',`translate(160 ${304-subida}) scale(${sx} ${sy}) translate(-160 -304)`);
      if (!dia) return;
      for (const actualizar of mover) actualizar(t,energia);
      halo.setAttribute('opacity',.91+.09*Math.sin(t*4.3));
      chispas.forEach((n,i) => {
        const f = t*(.66+i*.14)+.33*i+.28;
        const u = f-Math.floor(f);
        n.setAttribute('transform',`translate(${5*Math.sin(f*6.28+i)} ${(0.38-u)*38})`);
        n.setAttribute('opacity',pulso(0,.27,1,u));
      });
      const cierre = Math.abs(gesto);
      const altoOjos = Math.max(.055,apertura*(1-paso(0,.52,cierre)));
      ojos.setAttribute('transform',`translate(${x+mirada} ${y}) scale(1 ${altoOjos}) translate(${-x} ${-y})`);
      const curva = paso(.36,.55,cierre);
      ojos.setAttribute('opacity',1-curva);
      parpados.setAttribute('opacity',curva);
      if (gesto) {
        const dy = -gesto*21;
        parpados.setAttribute('d',[-1,1].map(s=>`M${x+s*sep-15} ${y+gesto*5} q15 ${dy} 30 0`).join(' '));
      }
      svg.style.filter = luz>=1 ? '' : `grayscale(${1-luz}) brightness(${.62+.38*luz})`;
    }
    function reposo(t,golpe=Infinity,despertar=Infinity) {
      const respiro = Math.sin(t*(dia ? 2.5 : 1.53))*(dia ? .012 : .033);
      const sorpresa = pulso(0,.095,.225,golpe);
      const carga = pulso(.085,.23,.36,golpe);
      const salto = pulso(.23,.43,.66,golpe);
      const apoyo = pulso(.56,.66,.77,golpe)-.35*pulso(.67,.77,.9,golpe);
      const volver = paso(.2,.62,despertar);
      const ajuste = chica ? 1 : mezclar(.86/(e.escala*escala),1,paso(.15,.76,despertar));
      const rebote = pulso(.17,.52,.91,despertar);
      const margen = dia >= 90 && !chica ? .42 : 1;
      const aplaste = .32*carga+.14*apoyo-.13*margen*pulso(.24,.335,.46,golpe)-respiro;
      const paseo = (t+1.1)%11;
      const mirada = 9*(pulso(3.3,3.55,4.6,paseo)-pulso(8.1,8.4,9.6,paseo));
      const parpadeo = pulso(1.4,1.49,1.61,t%3.87);
      cuadro(t,{
        alto:ajuste*(1-aplaste+margen*(.08*sorpresa+.08*rebote)-.16*(1-volver)),
        ancho:ajuste*(1+aplaste*.65), subida:margen*(salto*(chica?10:46)+rebote*21),
        mirada, apertura:(1-parpadeo)*(1+.39*sorpresa)*volver,
        gesto:dia ? -1+volver+limitar(pulso(.32,.47,.84,golpe)+pulso(.55,.8,1.32,despertar)) : 0,
        luz:paso(0,.66,despertar), energia:(chica ? .53 : 1)*(.6+.4*volver)
      });
    }
    return { svg, cuadro, reposo, piso:buscar('piso'), escala:e.escala*escala, y };
  }

  function crecimiento(dia) {
    if (!dia || dia>=90) return 1;
    const actual = etapaDe(dia), proxima = etapas[etapas.indexOf(actual)+1];
    const u = (dia-actual.dia)/(proxima.dia-actual.dia);
    return mezclar(1,proxima.escala/actual.escala,u*.65);
  }

  // Encuadre del festejo. El zoom se aplica alrededor del piso del SVG original.
  const escalaFiesta = [1.035, 1.12, 1.18, 1.23, 1.28, 1.34];
  function protagonista(el,dia) {
    const figura = crearFigura(el,dia,false);
    const etapa = etapaDe(dia);
    const i = hitos.indexOf(etapa.dia);
    let escala = dia===0 ? .94 : escalaFiesta[i];
    if (dia>0 && dia<90) {
      const avance = (dia-etapa.dia)/(hitos[i+1]-etapa.dia);
      escala = mezclar(escala,escalaFiesta[i+1],.65*avance);
    }
    figura.svg.style.transformOrigin = '50% '+(461/520*100)+'%';
    figura.svg.style.transform = `scale(${escala/figura.escala})`;
    // Girar en torno al centro de la silueta evita barrer el borde con la punta.
    figura.centro = (461-(304-etapa.cima)*escala/2)/520;
    return figura;
  }

  const estilo = `
    dialog.rf-fiesta{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;
      --rf-piso:min(48dvh,calc(72dvh - 142px - env(safe-area-inset-bottom)));
      border:0;padding:0;overflow:hidden;background:#000;color:white;text-align:center;font:600 16px/1.25 system-ui,sans-serif;
      touch-action:manipulation;overscroll-behavior:contain}
    .rf-fiesta::backdrop{background:black}
    .rf-fiesta *{box-sizing:border-box}
    .rf-fondo{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 36%,#7d1a23,#4d0f16 52%,#26070b)}
    .rf-aire{position:absolute;width:min(90vw,48dvh,500px);aspect-ratio:1;top:var(--rf-piso);left:50%;transform:translate(-50%,-88.653846%)}
    .rf-actor,.rf-destello,.rf-bola,.rf-onda,.rf-aire i{position:absolute;pointer-events:none}
    .rf-actor{inset:0;transform-origin:50% 88.653846%;z-index:1}
    .rf-bola,.rf-destello{z-index:2}
    .rf-bola,.rf-onda,.rf-destello,.rf-aire i{top:42%;left:50%;border-radius:50%}
    .rf-bola{width:20%;aspect-ratio:1;background:radial-gradient(circle,#4d0f16,#7d1a23 46%,#ff303b 65%,#fff 75%);box-shadow:0 0 27px #ff303b,0 0 50px #ff303b}
    .rf-bola svg{width:100%}
    .rf-onda{width:100%;aspect-ratio:1;border:2px solid #fff}
    .rf-destello{width:165%;aspect-ratio:1;background:radial-gradient(circle,#fff 0%,#fff9 20%,#fff0 65%)}
    .rf-aire i{width:1.7%;height:1.7%;background:#fff}
    .rf-num{position:absolute;top:calc(var(--rf-piso) + 2.4dvh);width:100%;font-size:clamp(48px,11.5dvh,108px);line-height:1;letter-spacing:-.045em}
    .rf-texto{position:absolute;top:calc(var(--rf-piso) + 14.7dvh);width:100%;font-size:clamp(15px,2.65dvh,24px)}
    .rf-semana{display:flex;justify-content:center;gap:min(3vw,24px);margin-top:2.5dvh;font-size:clamp(12px,1.8dvh,16px)}
    .rf-semana span::after{content:"";display:block;width:min(7vw,3.5dvh,32px);aspect-ratio:1;border-radius:50%;margin-top:.7dvh;background:#0004}
    .rf-semana .hecho::after{background:white}
    .rf-fin{position:absolute;left:50%;bottom:max(3.5dvh,env(safe-area-inset-bottom));width:min(90%,420px);transform:translateX(-50%);
      display:flex;flex-direction:column;gap:10px;min-height:102px}
    .rf-fin button{font:inherit;color:#4d0f16;border:0;background:white;cursor:pointer;min-height:46px;width:100%;border-radius:32px}
    .rf-fiesta[data-animando] .rf-fin,.rf-fiesta[data-animando] .rf-fin *{pointer-events:none}
    @media(max-height:530px){
      dialog.rf-fiesta{--rf-piso:45dvh}.rf-aire{width:min(90vw,44dvh)}
      .rf-semana{display:none}.rf-num{font-size:10dvh}.rf-fin{min-height:0}.rf-fin button{min-height:36px}
    }
  `;

  function fiesta(desde,corta,alCerrar) {
    const hasta = desde+1;
    const duracion = corta ? 2 : 4.4;
    const efectos = corta ? '' : `<div class="rf-bola"><svg viewBox="0 0 100 100"><path d="M20 42L34 51L20 60M80 42L66 51L80 60" stroke="white" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></div>
      <div class="rf-onda"></div><div class="rf-destello"></div>`;
    const dialog = document.createElement('dialog');
    dialog.className = 'rf-fiesta';
    dialog.setAttribute('aria-label',`Racha de ${hasta} ${hasta===1?'día':'días'}`);
    dialog.innerHTML = `<style>${estilo}</style>
      <div class="rf-fondo"></div>
      <div class="rf-aire">
        <div class="rf-actor"></div>
        ${efectos}
      </div>
      <div class="rf-num"></div>
      <div class="rf-texto">${hasta===1?'día':'días'} de racha<div class="rf-semana"></div></div>
      <div class="rf-fin"><button type="button" disabled>Seguir</button></div>`;
    const ver = nombre => dialog.querySelector('.rf-'+nombre);
    const fondo=ver('fondo'), aire=ver('aire'), actor=ver('actor'), bola=ver('bola');
    const num=ver('num'), texto=ver('texto'), semana=ver('semana'), fin=ver('fin');
    const onda=ver('onda'), flash=ver('destello'), boton=fin.querySelector('button');
    const hoy = (new Date().getDay()+6)%7;
    semana.innerHTML = [...'LMMJVSD'].map((d,i)=>
      `<span class="${(hoy-i+7)%7<hasta?'hecho':''}">${d}</span>`).join('');
    const particulas = Array.from({length:corta ? 0 : 27},(_,i)=>{
      const n = document.createElement('i');
      aire.append(n);
      const a=i*2.4;
      return {n,dx:Math.cos(a),dy:Math.sin(a),v:.45+(i%7)*.085};
    });
    const inicio = corta ? null : protagonista(actor,Math.max(1,desde));
    const destino = protagonista(corta ? actor : document.createElement('div'),hasta);
    const dormida = !corta && desde===0 ? protagonista(document.createElement('div'),0) : null;
    if (dormida) {
      dormida.svg.style.position='absolute';
      dormida.svg.style.inset='0';
      actor.append(dormida.svg);
    }
    let final = false, tiempo = 0, inicioReposo = 0;
    dialog.setAttribute('data-animando','');
    fin.inert = true;
    document.body.append(dialog);
    dialog.addEventListener('cancel',e=>{e.preventDefault();alCerrar()});
    // Consumir el clic completo en captura, incluso en la zona de los botones.
    // Si se habilitara Seguir en pointerdown, ese mismo toque podría cerrarlo.
    dialog.addEventListener('click',e=>{
      if (final) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      terminar();
    },true);
    boton.onclick = alCerrar;
    dialog.showModal();

    function terminar() {
      final = true;
      // Al saltear, volver a los ojos abiertos. Al terminar, conservar la fase del fuego.
      inicioReposo = tiempo<duracion ? tiempo : 0;
      actor.replaceChildren(destino.svg);
      aire.replaceChildren(actor);
      actor.style.transform = 'none';
      actor.style.opacity = 1;
      destino.piso.style.opacity = 1;
      destino.reposo(tiempo-inicioReposo);
      fondo.style.clipPath = 'none';
      num.textContent = hasta;
      num.style.color = '#fff';
      num.style.transform = semana.style.transform = 'none';
      num.style.opacity = texto.style.opacity = semana.style.opacity = fin.style.opacity = 1;
      dialog.removeAttribute('data-animando');
      fin.inert = false;
      boton.disabled = false;
    }

    function cuadro(segundos, quieta) {
      tiempo = segundos;
      if (quieta) {
        if (!final) terminar();
        destino.cuadro(0,{energia:0});
      } else if (final) destino.reposo(tiempo-inicioReposo);
      else if (tiempo>=duracion) terminar();
      else if (corta) saltito(tiempo);
      else hito(tiempo);
    }

    function saltito(t) {
      // Un solo impulso, con el parpadeo en el despegue y la sonrisa al aterrizar.
      const vuelo = limitar((t-.32)/.58);
      const salto = 4*vuelo*(1-vuelo);
      const grande = hasta>=90;
      const carga = .19*pulso(.06,.31,.46,t);
      const aterrizaje = .13*pulso(.84,.94,1.13,t)-.045*pulso(.97,1.12,1.36,t);
      const aplaste = carga+aterrizaje-(grande ? .025 : .09)*pulso(.3,.46,.72,t);
      destino.cuadro(t,{
        ancho:1+aplaste*.65, alto:1-aplaste,
        apertura:1-pulso(.19,.27,.38,t), gesto:pulso(.73,1.02,1.61,t),
        energia:1+.28*salto
      });
      actor.style.transform = `translateY(${-salto*(grande ? 6 : 14)}%) rotate(${-5*salto}deg)`;
      destino.piso.style.opacity = 1-salto;
      const nuevo = t>=.84;
      const numero = String(nuevo ? hasta : desde);
      if (num.textContent!==numero) num.textContent = numero;
      const cambio = nuevo ? paso(.84,1.17,t) : paso(.57,.84,t);
      num.style.opacity = nuevo ? cambio : 1-cambio;
      const y = nuevo ? 18*(1-cambio) : -22*cambio;
      num.style.transform = `translateY(${y}%) scale(${1+.105*pulso(.96,1.18,1.43,t)})`;
      texto.style.opacity = paso(1.13,1.39,t);
      semana.style.opacity = paso(1.25,1.61,t);
      fin.style.opacity = paso(1.64,2,t);
    }

    function centro(el,s) {
      el.style.transform = `translate(-50%,-50%) scale(${s})`;
    }
    function hito(t) {
      const encendido = paso(.5,.94,t);
      const impulso = pulso(.38,.67,.81,t);
      const salto = 1-(1-limitar((t-.68)/.84))**2;
      const carga = paso(1.07,1.54,t);
      const abrir = paso(2.04,2.41,t);
      const caida = limitar((t-2.52)/.48)**2;
      const vuelo = salto*(1-caida);
      const golpe = Math.max(0,t-3);
      const rebote = t<3 ? 0 : .235*Math.exp(-golpe*8)*Math.sin(golpe*23);
      // El cambio de etapa ocurre mientras la esfera tapa ambas siluetas.
      const nueva = t>=1.78;
      if (nueva && !destino.svg.isConnected) actor.replaceChildren(destino.svg);
      const figura = nueva ? destino : inicio;
      const altura = (figura.centro-.42)*vuelo;
      const compacto = carga*(1-abrir);
      const expandir = (hasta>=90 ? .035 : hasta>=60 ? .115 : .19)*pulso(2.19,2.41,2.7,t);
      const recoger = desde>=60 ? .18 : .08;
      const giroCompacto = recoger*paso(.7,.95,t)*(1-paso(1.1,1.52,t));
      const zoom = (1-compacto*.89)*(1+expandir)*(1-giroCompacto);
      const giro = 360*paso(.72,1.52,t);
      actor.style.transformOrigin = '50% '+figura.centro*100+'%';
      actor.style.transform = `translateY(${-altura*100}%) rotate(${giro}deg) scale(${zoom})`;
      actor.style.opacity = 1-paso(.79,.99,compacto);
      figura.piso.style.opacity = 1-paso(0,.25,vuelo);
      const aplaste = .13*(1-encendido)+.27*impulso-.17*pulso(.68,.87,1.25,t)+rebote;
      if (dormida && !nueva) {
        dormida.cuadro(t,{alto:1-.27*impulso,ancho:1+.2*impulso});
        const despertar = paso(.49,.76,t);
        dormida.svg.style.opacity = 1-despertar;
        inicio.svg.style.opacity = despertar;
      }
      figura.cuadro(t,{
        alto:1-aplaste, ancho:1+aplaste*.82, energia:encendido*(1+expandir*5),
        luz:encendido, apertura:encendido*(1+.22*pulso(.67,.91,1.13,t)),
        gesto:encendido-1+pulso(2.9,3.12,4.4,t)
      });
      bola.style.opacity = paso(.36,.88,compacto);
      centro(bola,.94+.19*compacto+.06*Math.sin(t*23)-.28*paso(1.63,2.04,t));
      const inundar = paso(1.96,2.38,t);
      fondo.style.clipPath = inundar===1 ? 'none' : `circle(${inundar*110}vmax at 50% 31%)`;
      const estallido = limitar((t-2.08)/.78);
      flash.style.opacity = pulso(2,2.18,2.49,t);
      centro(flash,.2+estallido*2);
      onda.style.opacity = .75*pulso(2.09,2.2,2.8,t);
      // La onda se disipa dentro del escenario, por encima del contador.
      centro(onda,.1+.86*(1-(1-estallido)**2));
      const conParticulas = t>=1.26 && t<2.87;
      if (conParticulas || aire.dataset.particulas !== 'inactivas') {
        aire.dataset.particulas = conParticulas ? 'activas' : 'inactivas';
        for (const {n,dx,dy,v} of particulas) {
          const juntando = t<2.09;
          const u = juntando ? limitar((t-1.26)/.83) : limitar(estallido/v);
          const dist = juntando ? 2100*v*(1-u)+430 : 2620*v*(1-(1-u)**2);
          n.style.opacity = pulso(0,.25,1,u);
          n.style.transform = `translate(${dx*dist}%,${dy*dist+(juntando?0:600*u*u)}%) scale(${v*(juntando ? .72 : 1.3)})`;
        }
      }
      const numero = String(t>=3.08 ? hasta : desde);
      if (num.textContent!==numero) num.textContent = numero;
      num.style.color = t>=3.08 ? '#fff' : inundar ? '#ffffff88' : '#777';
      num.style.opacity = 1-pulso(1.1,1.42,2.99,t);
      num.style.transform = `scale(${1-.63*pulso(2.93,3.08,3.26,t)+.14*pulso(3.13,3.27,3.5,t)})`;
      texto.style.opacity = paso(3.22,3.57,t);
      semana.style.opacity = paso(3.54,3.98,t);
      semana.style.transform = `translateY(${14*(1-paso(3.54,3.98,t))}px)`;
      fin.style.opacity = paso(3.98,4.4,t);
    }
    return {duracion, cuadro, get animando(){return !final}, cerrar(){dialog.close();dialog.remove()}};
  }

  // celebrar() suma uno al valor actual. También acepta celebrar(desde, {corta})
  // para repetir un paso determinado en la demostración.
  function mountRafaga(el,{dias=1,chica=false}={}) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.style.cssText = 'display:block;position:relative;cursor:pointer;background:none;border:0;margin:0;padding:0;color:inherit;width:100%;aspect-ratio:1;touch-action:manipulation';
    el.append(boton);
    let dia=diasValidos(dias), figura, toque=-10, despertar=-10, reloj=0;
    let visible=false, destruida=false, raf=0, anterior=null, evento=null, inicio=0;

    let apagada = null;
    function reposo() {
      if (apagada) {
        const u=paso(0,.26,reloj-despertar);
        apagada.style.opacity=1-u;
        figura.svg.style.opacity=u;
        if (u===1) {
          apagada.remove();
          apagada=null;
        }
      }
      figura.reposo(reloj,reloj-toque,reloj-despertar);
    }
    function cargar() {
      apagada=null;
      figura=crearFigura(boton,dia,chica);
      boton.setAttribute('aria-label',dia ? `Tocar a Ráfaga, día ${dia}` : 'Ráfaga duerme sin racha');
    }
    let proximo = 0;
    function ejecutar(ms) {
      raf=0;
      if (anterior===null || ms>=proximo-1) {
        // Conservá la fase del refresco aunque el navegador redondee los tiempos.
        const periodo=1000/(evento?.animando ? 60 : 30);
        if (anterior===null || ms-proximo>=periodo) proximo=ms;
        proximo+=periodo;
        if (anterior!==null) reloj+=(ms-anterior)/1000;
        anterior=ms;
        if (evento) evento.cuadro(reloj-inicio,false);
        else reposo();
      }
      raf=requestAnimationFrame(ejecutar);
    }
    function actualizar() {
      cancelAnimationFrame(raf);
      anterior=null;
      if (destruida) return;
      const modal = document.querySelector('dialog.rf-fiesta[open]');
      if (modal && !evento) return;
      if (media.matches) {
        if (evento) evento.cuadro(0,true);
        else cargar();
      } else if (!document.hidden && (visible || evento)) {
        raf=requestAnimationFrame(ejecutar);
      }
    }
    const observador = new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      actualizar();
    });
    function salir() {
      if (!evento) return;
      evento.cerrar();
      evento=null;
      sincronizar();
    }
    function cambiar(n,animar) {
      if (destruida) return;
      salir();
      const valor=diasValidos(n);
      const durmiendo=animar && dia===0 && valor>0 && !media.matches ? figura.svg : null;
      despertar=durmiendo ? reloj : -10;
      dia=valor;
      toque=-10;
      cargar();
      if (durmiendo) {
        apagada=durmiendo;
        apagada.style.position='absolute';
        apagada.style.inset='0';
        boton.append(apagada);
        reposo();
      }
    }
    function setDias(n) {
      cambiar(n,true);
    }
    function celebrar(desde=dia,{corta}={}) {
      if (destruida) return;
      desde=diasValidos(desde);
      cambiar(desde+1,false);
      inicio=reloj;
      evento=fiesta(desde,corta ?? !hitos.includes(desde+1),salir);
      if (!media.matches) evento.cuadro(0,false);
      sincronizar();
      return evento.duracion;
    }
    function destroy() {
      destruida=true;
      instancias.delete(actualizar);
      salir();
      cancelAnimationFrame(raf);
      observador.disconnect();
      document.removeEventListener('visibilitychange',actualizar);
      media.removeEventListener('change',actualizar);
      boton.remove();
    }
    cargar();
    boton.onclick=()=>{ if (!media.matches && !evento) toque=reloj };
    instancias.add(actualizar);
    observador.observe(boton);
    document.addEventListener('visibilitychange',actualizar);
    media.addEventListener('change',actualizar);
    return {setDias,celebrar,destroy};
  }
  window.mountRafaga = mountRafaga;
})();

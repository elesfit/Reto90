// Interacción de la racha y coreografía del festejo. El dibujo vive en rafaga/rafi.js.
import { etapas, etapa, fija, figuraRafi } from "./rafaga/rafi.js";

if (typeof window !== "undefined") {
  const hitos = etapas.slice(1);
  const limitar = x => Math.min(1,Math.max(0,x));
  const diasValidos = n => Number.isFinite(+n) ? Math.max(0,Math.floor(+n)) : 0;
  function paso(a,b,x) {
    const u = limitar((x-a)/(b-a));
    return u*u*(3-2*u);
  }
  const pulso = (a,b,c,x) => paso(a,b,x)*(1-paso(b,c,x));
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  // El diálogo cubre también a las otras instancias visibles de la misma página.
  const instancias = new Set();
  const sincronizar = () => instancias.forEach(actualizar => actualizar());


  function crearFigura(el, dia, chica, anterior = false, puesto) {
    const { nodo, pintar } = figuraRafi(dia, chica, puesto);
    el.replaceChildren(nodo);
    function cuadro(t, {alto=1, ancho=1, subida=0}={}) {
      // Durante el cambio de etapa, la anterior es una foto. Solo se pide la tira actual.
      pintar(t, anterior || media.matches);
      nodo.style.transform = `translateY(${-subida}%) scale(${ancho},${alto})`;
    }
    function reposo(t, golpe=Infinity, despertar=Infinity) {
      const carga = pulso(.085,.23,.36,golpe);
      const salto = pulso(.23,.43,.66,golpe);
      const apoyo = pulso(.56,.66,.77,golpe)-.35*pulso(.67,.77,.9,golpe);
      const rebote = pulso(.17,.52,.91,despertar);
      const aplaste = .32*carga+.14*apoyo-.13*pulso(.24,.335,.46,golpe);
      cuadro(t, {alto:1-aplaste+.08*rebote, ancho:1+aplaste*.65, subida:salto*9+rebote*4});
    }
    return {nodo, cuadro, reposo};
  }

  function protagonista(el,dia,anterior = false) {
    const figura = crearFigura(el,dia,false,anterior);
    const ancho = [84,86,88,90,92,95,97,100,103,108][etapas.indexOf(etapa(dia))];
    const caja = document.createElement("div");
    caja.style.cssText = `position:absolute;left:${(100-ancho)/2}%;width:${ancho}%;aspect-ratio:4/5;top:${88.65-ancho*508/480}%`;
    caja.append(figura.nodo);
    el.replaceChildren(caja);
    return {...figura, nodo:caja, centro:.8865-ancho*.0033};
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
    .rf-bola{width:28%}
    .rf-onda{width:100%;aspect-ratio:1;border:2px solid #fff}
    .rf-destello{width:165%;aspect-ratio:1;background:radial-gradient(circle,#fff 0%,#fff9 20%,#fff0 65%)}
    .rf-aire i{width:1.7%;height:1.7%;background:#fff}
    .rf-num{position:absolute;top:calc(var(--rf-piso) + 2.4dvh);width:100%;font-size:clamp(48px,11.5dvh,108px);line-height:1;letter-spacing:-.045em}
    .rf-texto{position:absolute;top:calc(var(--rf-piso) + 14.7dvh);width:100%;font-size:clamp(15px,2.65dvh,24px)}
    .rf-semana{display:flex;justify-content:center;gap:min(3vw,24px);margin-top:2.5dvh;font-size:clamp(12px,1.8dvh,16px)}
    .rf-semana span::after{content:"";display:block;width:min(7vw,3.5dvh,32px);aspect-ratio:1;border-radius:50%;margin-top:.7dvh;background:#0004}
    .rf-semana .hecho::after{background:white}
    .rf-semana .rf-regalo::after{content:none}.rf-regalo img{display:block;width:min(8.4vw,4.2dvh,38px);margin:.3dvh auto 0}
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
    const efectos = corta ? '' : `<img class="rf-bola" src="${fija(90,true,'cerrados')}" alt="">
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
    const inicio = corta ? null : protagonista(actor,Math.max(1,desde),true);
    const destino = protagonista(corta ? actor : document.createElement('div'),hasta);
    const dormida = !corta && desde===0 ? protagonista(document.createElement('div'),0) : null;
    if (dormida) {
      actor.append(dormida.nodo);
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
      // Al terminar, conservar la fase del fuego.
      inicioReposo = tiempo<duracion ? tiempo : 0;
      actor.replaceChildren(destino.nodo);
      aire.replaceChildren(actor);
      actor.style.transform = 'none';
      actor.style.opacity = 1;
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
        destino.cuadro(0);
      } else if (final) destino.reposo(tiempo-inicioReposo);
      else if (tiempo>=duracion) terminar();
      else if (corta) saltito(tiempo);
      else hito(tiempo);
    }

    function saltito(t) {
      // Un solo impulso con el bucle de la etapa actual.
      const vuelo = limitar((t-.32)/.58);
      const salto = 4*vuelo*(1-vuelo);
      const grande = hasta>=90;
      const carga = .19*pulso(.06,.31,.46,t);
      const aterrizaje = .13*pulso(.84,.94,1.13,t)-.045*pulso(.97,1.12,1.36,t);
      const aplaste = carga+aterrizaje-(grande ? .025 : .09)*pulso(.3,.46,.72,t);
      destino.cuadro(t,{
        ancho:1+aplaste*.65, alto:1-aplaste
      });
      actor.style.transform = `translateY(${-salto*(grande ? 6 : 14)}%) rotate(${-5*salto}deg)`;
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
      if (nueva && !destino.nodo.isConnected) actor.replaceChildren(destino.nodo);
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
      const aplaste = .13*(1-encendido)+.27*impulso-.17*pulso(.68,.87,1.25,t)+rebote;
      if (dormida && !nueva) {
        dormida.cuadro(t,{alto:1-.27*impulso,ancho:1+.2*impulso});
        const despertar = paso(.49,.76,t);
        dormida.nodo.style.opacity = 1-despertar;
        inicio.nodo.style.opacity = despertar;
      }
      figura.cuadro(t,{
        alto:1-aplaste, ancho:1+aplaste*.82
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
  function mountRafaga(el,{dias=1,chica=false,puesto}={}) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.style.cssText = 'display:block;position:relative;cursor:pointer;background:none;border:0;margin:0;padding:0;color:inherit;width:100%;aspect-ratio:4/5;touch-action:manipulation';
    el.append(boton);
    let dia=diasValidos(dias), figura, toque=-10, despertar=-10, reloj=0;
    let visible=false, destruida=false, raf=0, anterior=null, evento=null, inicio=0;

    let apagada = null;
    function reposo() {
      if (apagada) {
        const u=paso(0,.26,reloj-despertar);
        apagada.style.opacity=1-u;
        figura.nodo.style.opacity=u;
        if (u===1) {
          apagada.remove();
          apagada=null;
        }
      }
      figura.reposo(reloj,reloj-toque,reloj-despertar);
    }
    function cargar() {
      apagada=null;
      figura=crearFigura(boton,dia,chica,false,puesto);
      boton.setAttribute('aria-label',dia ? `Tocar a Rafi, día ${dia}` : 'Rafi duerme sin racha');
    }
    let proximo = 0;
    function ejecutar(ms) {
      raf=0;
      if (anterior===null || ms>=proximo-1) {
        // Conservá la fase del refresco aunque el navegador redondee los tiempos.
        const periodo=1000/(evento?.animando || reloj-toque<1 ? 60 : 24);
        if (anterior===null || ms-proximo>=periodo) proximo=ms;
        proximo+=periodo;
        if (anterior!==null) reloj+=(ms-anterior)/1000;
        anterior=ms;
        if (evento) evento.cuadro(reloj-inicio,false);
        else reposo();
      }
      if (evento || (dia && !chica) || reloj-toque<1) raf=requestAnimationFrame(ejecutar);
    }
    function actualizar() {
      cancelAnimationFrame(raf);
      anterior=null;
      if (destruida) return;
      const modal = document.querySelector('dialog.rf-fiesta[open]');
      if (modal && !evento) return;
      if (media.matches) {
        if (evento) evento.cuadro(0,true);
        else { apagada?.remove(); apagada=null; figura.nodo.style.opacity=1; figura.cuadro(0); }
      } else if (!document.hidden && (evento || (visible && (dia || reloj-toque<1)))) {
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
      const durmiendo=animar && dia===0 && valor>0 && !media.matches ? figura.nodo : null;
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
      actualizar();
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
    boton.onclick=()=>{ if (!media.matches && !evento) { toque=reloj; actualizar(); } };
    instancias.add(actualizar);
    observador.observe(boton);
    document.addEventListener('visibilitychange',actualizar);
    media.addEventListener('change',actualizar);
    return {setDias,celebrar,destroy};
  }
  window.mountRafaga = mountRafaga;
}

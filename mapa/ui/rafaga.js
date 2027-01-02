// Interacción de la racha y coreografía del festejo. El dibujo vive en rafaga/rafi.js.
import { etapas, etapa, figuraRafi } from "./rafaga/rafi.js";
import { montarEscena } from "./escenas-racha.js";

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
    .rf-fondo{position:absolute;inset:0;background:radial-gradient(ellipse 78% 46% at 50% 36%,rgba(220,38,38,.24),rgba(220,38,38,.1) 45%,rgba(220,38,38,.03) 75%,transparent),radial-gradient(ellipse 52% 30% at 50% 40%,rgba(245,158,11,.12),rgba(245,158,11,.04) 60%,transparent),#09090D}
    .rf-aire{position:absolute;width:min(90vw,48dvh,500px);aspect-ratio:1;top:var(--rf-piso);left:50%;transform:translate(-50%,-88.653846%)}
    .rf-escena{position:absolute;left:0;top:0;z-index:1;pointer-events:none}
    .rf-num,.rf-texto,.rf-fin{z-index:2}.rf-escena~.rf-num,.rf-escena~.rf-texto{text-shadow:none}
    .rf-actor{position:absolute;pointer-events:none}
    .rf-actor{inset:0;transform-origin:50% 88.653846%;z-index:1}
    .rf-num{position:absolute;top:calc(var(--rf-piso) + 2.4dvh);width:100%;font-size:clamp(48px,11.5dvh,108px);line-height:1;letter-spacing:-.045em}
    .rf-texto{position:absolute;top:calc(var(--rf-piso) + 14.7dvh);width:100%;font-size:clamp(15px,2.65dvh,24px)}
    .rf-semana{display:flex;justify-content:center;gap:min(3vw,24px);margin-top:2.5dvh;font-size:clamp(12px,1.8dvh,16px)}
    .rf-semana span::after{content:"";display:block;width:min(7vw,3.5dvh,32px);aspect-ratio:1;border-radius:50%;margin-top:.7dvh;background:#0004}
    .rf-escena~.rf-texto .rf-semana span:not(.hecho)::after{background:rgba(70,70,74,.75)}
    .rf-semana .hecho::after{background:white;transform:var(--sello,none);box-shadow:var(--onda,none)}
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
    let duracion = corta ? 2 : 3.3;
    const dialog = document.createElement('dialog');
    dialog.className = 'rf-fiesta';
    dialog.setAttribute('aria-label',`Racha de ${hasta} ${hasta===1?'día':'días'}`);
    dialog.innerHTML = `<style>${estilo}</style>
      <div class="rf-fondo"></div>
      <div class="rf-aire">
        <div class="rf-actor"></div>
      </div>
      <div class="rf-num"></div>
      <div class="rf-texto">${hasta===1?'día':'días'} de racha<div class="rf-semana"></div></div>
      <div class="rf-fin"><button type="button" disabled>Seguir</button></div>`;
    const ver = nombre => dialog.querySelector('.rf-'+nombre);
    const fondo=ver('fondo'), aire=ver('aire'), actor=ver('actor');
    const num=ver('num'), texto=ver('texto'), semana=ver('semana'), fin=ver('fin');
    const boton=fin.querySelector('button');
    const hoy = (new Date().getDay()+6)%7;
    semana.innerHTML = [...'LMMJVSD'].map((d,i)=>
      `<span class="${(hoy-i+7)%7<hasta?'hecho':''}">${d}</span>`).join('');
    const inicio = corta ? null : protagonista(actor,Math.max(1,desde),true);
    const destino = protagonista(corta ? actor : document.createElement('div'),hasta);
    const dormida = !corta && desde===0 ? protagonista(document.createElement('div'),0) : null;
    if (dormida) {
      actor.append(dormida.nodo);
    }
    let final = false, saltada = null, tiempo = 0, inicioReposo = 0;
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
    // El día puede tener su escena. Si no llega a cargar enseguida, queda el festejo de siempre.
    let escena = media.matches ? null : montarEscena(hasta,dialog,aire), arranque = 0;
    if (escena) actor.style.visibility = 'hidden';
    function sinEscena() {
      escena.soltar(); escena = null; actor.style.visibility = '';
    }

    function terminar() {
      final = true;
      if (escena && escena.estado!=='listo') sinEscena();
      // Al terminar, conservar la fase del fuego.
      inicioReposo = tiempo<duracion ? tiempo : 0;
      actor.replaceChildren(destino.nodo);
      actor.style.transform = 'none';
      actor.style.opacity = 1;
      actor.style.filter = 'none';
      destino.reposo(tiempo-inicioReposo);
      fondo.style.opacity = 1;
      num.textContent = hasta;
      if (escena) tintaNumero(true); else num.style.color = '#fff';
      num.style.transform = semana.style.transform = 'none';
      semana.querySelectorAll('span').forEach(d=>{ d.style.transform = 'none'; });
      encender(Infinity);
      num.style.opacity = texto.style.opacity = semana.style.opacity = fin.style.opacity = 1;
      sellar(0,1,0);
      dialog.removeAttribute('data-animando');
      fin.inert = false;
      boton.disabled = false;
    }

    function cuadro(segundos, quieta) {
      if (escena && !quieta) {
        if (escena.estado==='falla' || (escena.estado==='espera' && segundos>1.8)) { sinEscena(); arranque = segundos; }
        else if (escena.estado==='espera') { entrar(segundos); num.textContent = desde; num.style.opacity = paso(.1,.4,segundos); return; }
        else if (!arranque) { arranque = segundos || .001; duracion = escena.dura; }
      }
      tiempo = segundos = Math.max(0,segundos-arranque);
      if (escena && !quieta) {
        // Si la saltean, sigue desde el final: Rafi no se corta.
        if (final && saltada===null) saltada = Math.max(0,escena.dura-tiempo);
        if (!escena.pinta(tiempo+(saltada||0))) { sinEscena(); duracion = tiempo; }
        else if (!final) {
          if (tiempo>=escena.dura) terminar();
          else { entrar(tiempo+.4); numeroSube(tiempo,escena.numero); cierre(tiempo,escena.numero+.2); encender(tiempo); }
          return;
        } else return;
      }
      if (quieta) {
        if (!final) terminar();
        destino.cuadro(0);
      } else if (final) destino.reposo(tiempo-inicioReposo);
      else if (tiempo>=duracion) terminar();
      else if (corta) saltito(tiempo);
      else hito(tiempo);
    }

    // El número toma el color de la llama de ese día; a los 90, todos.
    function tintaNumero(nuevo) {
      const todos = nuevo && escena.numeral.galaxia;
      num.style.color = todos ? 'transparent' : nuevo ? escena.numeral.color : escena.antes || 'rgba(255,255,255,.3)';
      num.style.background = todos ? 'linear-gradient(100deg,#3FA9FF 38%,#A45BFF 46%,#FF4FB4 54%,#FFA23A 62%) text' : '';
    }
    function numeroSube(t, t0) {
      const nuevo = t>=t0, numero = String(nuevo ? hasta : desde);
      if (num.textContent!==numero) num.textContent = numero;
      num.style.opacity = nuevo ? paso(t0,t0+.16,t) : 1-paso(t0-.2,t0,t);
      if (escena) tintaNumero(nuevo);
      const y = nuevo ? (escena?.enciende ? 14 : 46)*(1-paso(t0,t0+.24,t)) : -46*paso(t0-.2,t0,t);
      num.style.transform = `translateY(${y}%) scale(${1+.2*pulso(t0+.1,t0+.26,t0+.52,t)})`;
    }
    function sellar(y, escala, onda) {
      const ultimo = [...semana.querySelectorAll('.hecho')].pop(); if (!ultimo) return;
      ultimo.style.setProperty('--sello',`translateY(${y}px) scale(${escala})`);
      ultimo.style.setProperty('--onda',y<0 || !onda ? 'none' : `0 0 0 ${10*(1-onda)}px rgba(255,138,60,${.7*onda})`);
    }
    function cierre(t, t0) {
      texto.style.opacity = paso(t0,t0+.3,t);
      semana.style.opacity = paso(t0+.1,t0+.4,t);
      semana.querySelectorAll('span').forEach((d,i)=>{ d.style.transform = `scale(${paso(t0+.1+i*.05,t0+.3+i*.05,t)+.25*pulso(t0+.2+i*.05,t0+.32+i*.05,t0+.5+i*.05,t)})`; });
      // El día de hoy cae desde arriba y queda sellado.
      const u = limitar((t-t0-.4)/.24), cae = t0+.64;
      sellar(-52*(1-u*u),paso(0,.3,u)*(1+.9*(1-u*u)+.35*pulso(cae,cae+.07,cae+.28,t)),1-paso(cae,cae+.5,t));
      fin.style.opacity = paso(t0+.65,t0+.95,t);
    }
    // Algunas escenas encienden los últimos días de a uno, al ritmo de Rafi: la semana se ve desde el principio.
    // Solo días cumplidos de esta semana: si son menos que los golpes, se prenden con los últimos.
    let prendidos = null;
    function encender(t) {
      const golpes = escena?.enciende; if (!golpes) return;
      if (!prendidos?.[0]?.isConnected) prendidos = [...semana.querySelectorAll('.hecho')].slice(-golpes.length);
      texto.style.opacity = semana.style.opacity = t===Infinity ? 1 : paso(0,.3,t);
      golpes.slice(-prendidos.length).forEach((g,i)=>{
        const d = prendidos[i]; if (!d) return;
        d.classList.toggle('hecho',t>=g);
        d.style.setProperty('--sello',`scale(${1+.5*pulso(g,g+.08,g+.3,t===Infinity ? 1e6 : t)})`);
        d.style.setProperty('--onda','none');
      });
      if (t!==Infinity) semana.querySelectorAll('span').forEach(d=>{ d.style.transform = 'none'; });
    }
    function entrar(t) {
      fondo.style.opacity = paso(0,.3,t);
    }

    // Un día más: Rafi toma aire.
    function saltito(t) {
      entrar(t);
      const aviva = pulso(.8,1.02,1.4,t);
      const llega = paso(0,.34,t);
      destino.cuadro(t,{alto:.55+.45*llega+.13*aviva,ancho:.7+.3*llega-.03*aviva});
      actor.style.opacity = llega;
      numeroSube(t,.95);
      cierre(t,1.1);
    }

    // Etapa nueva: Rafi se achica a una brasa y vuelve a prender más grande, sin moverse del lugar.
    function hito(t) {
      entrar(t);
      const nueva = t>=1.78;
      if (nueva && !destino.nodo.isConnected) actor.replaceChildren(destino.nodo);
      const figura = nueva ? destino : inicio;
      const baja = paso(1.5,1.78,t), sube = paso(1.78,2.12,t);
      const tamano = nueva ? .22+.78*sube+.2*pulso(1.96,2.14,2.5,t) : 1-.78*baja;
      const tiembla = pulso(.9,1.45,1.6,t)*Math.sin(t*64)*.018;
      figura.cuadro(t,{alto:tamano*(1+.1*pulso(1.9,2.1,2.4,t))+tiembla,ancho:tamano-tiembla});
      if (dormida && !nueva) {
        dormida.cuadro(t,{alto:tamano,ancho:tamano});
        const despertar = paso(.49,.76,t);
        dormida.nodo.style.opacity = 1-despertar;
        inicio.nodo.style.opacity = despertar;
      }
      actor.style.opacity = paso(0,.3,t);
      actor.style.filter = `brightness(${1+1.6*pulso(1.6,1.84,2.3,t)})`;
      numeroSube(t,2.05);
      cierre(t,2.35);
    }
    return {duracion, cuadro, get animando(){return !final}, cerrar(){escena?.soltar();dialog.close();dialog.remove()}};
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
        const periodo=1000/(evento?.animando || reloj-toque<1 ? 60 : evento ? 30 : 24);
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

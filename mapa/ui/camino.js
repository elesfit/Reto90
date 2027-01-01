/** Mapa del reto: un solo camino de 13 semanas, con tu personaje en la semana actual y un jefe al cierre de cada fase. */
import { PERSONAJES, fraseDe, fraseRafi } from "../data/frases-mapa.js";
import { cajaSrc, encima } from "./regalos.js";
import { puestoSrc } from "./rafaga/puestos.js";
const D = "assets/camino/";
const LADOS = [43, 69, 43, 25];
export const FASES = [
  { n: 1, titulo: "Base", semanas: [1, 2, 3, 4] }, { n: 2, titulo: "Construcción", semanas: [5, 6, 7, 8] },
  { n: 3, titulo: "Intensidad", semanas: [9, 10, 11, 12] }, { n: 4, titulo: "Cierre", semanas: [13] },
];
export const JEFES = {
  4: { id: "fase1", voz: "sillon", nombre: "El Sillón", frase: "«Cinco minutos más y arranco.»", nivel: 1 },
  8: { id: "fase2", voz: "sinTiempo", nombre: "El Sin Tiempo", frase: "Siempre tiene una excusa con horario.", nivel: 2 },
  12: { id: "fase3", voz: "estancado", nombre: "El Estancado", frase: "Pesa más cuando dejás de avanzar.", nivel: 3 },
  13: { id: "final", voz: "versionAnterior", nombre: "Tu versión anterior", frase: "Te conoce mejor que nadie.", nivel: 4 },
};
// Dejá sitio para tocar al jefe sin pisar la parada anterior, y para su ficha debajo.
// Entre una semana y la siguiente van los entrenos, el regalo y Rafi: por eso el tramo es largo.
const BANDA = 118, PASO = 276, APOYO_JEFE = 165, PASO_JEFE = APOYO_JEFE + 321 + 128;

/** Posición de cada parada: `x` en % del ancho, `y` en px. */
export function trazado() {
  const paradas = [], bandas = []; let y = 0;
  for (const f of FASES) {
    bandas.push({ ...f, y }); y += BANDA;
    for (const n of f.semanas) {
      const jefe = Boolean(JEFES[n]), alto = jefe ? PASO_JEFE : PASO;
      paradas.push({ n, x: jefe ? LADOS[3] : LADOS[(n - 1) % 4], y: y + (jefe ? APOYO_JEFE : alto / 2), jefe }); y += alto;
    }
  }
  return { paradas, bandas, alto: y + 56 };
}
/** Lo que hay después de cada semana: los entrenos, el regalo y, del lado libre, Rafi. La 13 no tiene: ahí termina. */
export function entremedio(paradas = trazado().paradas) {
  return paradas.slice(0, -1).map((a, i) => {
    const b = paradas[i + 1], [d1, d2, dr] = a.jefe ? [306, 368, 336] : [90, 145, 144];
    const en = (dy) => { let t0 = 0, t1 = 1; for (let k = 0; k < 24; k++) { const t = (t0 + t1) / 2; if (pasoEntre(a, b, t).y < a.y + dy) t0 = t; else t1 = t; } return { x: +pasoEntre(a, b, t0).x.toFixed(2), y: a.y + dy }; };
    return { n: a.n, entrenos: en(d1), regalo: en(d2), rafi: b.jefe ? null : { x: a.jefe ? 78 : a.x < b.x && a.x > 30 ? 15 : 85, y: a.y + dr } };
  });
}
const curva = (ps) => ps.map((b, i) => { if (!i) return `M${b.x},${b.y}`; const a = ps[i - 1], m = (a.y + b.y) / 2; return `C${a.x},${m} ${b.x},${m} ${b.x},${b.y}`; }).join(" ");

/** El último jefe sos vos: usa el mismo personaje que elegiste. */
const nombreJefe = (j, quien) => j.id === "final" ? `jefe-final${quien === "mujer" ? "-f" : ""}` : `jefe${j.nivel}`;
/** Las poses sueltas viven aparte de las tiras: "poses/jefe1-toque". */
const ruta = nombre => nombre.startsWith("poses/") ? `assets/${nombre}.webp` : `${D}${nombre}.webp`;
const fondo = nombre => `url("${ruta(nombre)}")`;
const paradasWebp = { lista: "superada", pasada: "incompleta", actual: "actual", futura: "pendiente" };

export const estrellas = pct => [30, 65, 90].filter(min => pct >= min).length;

/** El aro de la plataforma se enciende en 16 tramos, en sentido horario. Con algo hecho hay uno, y el último espera al 100 %. */
const BLOQUES = 16;
export const bloquesDe = pct => pct >= 100 ? BLOQUES : pct <= 0 ? 0 : Math.max(1, Math.min(BLOQUES - 1, Math.round(pct / 100 * BLOQUES)));
/** Ángulo real donde termina el tramo `n`: el aro está en perspectiva (100 de ancho por 54 de alto). */
export const anguloDe = n => { const a = n / BLOQUES * 2 * Math.PI; return n >= BLOQUES ? 360 : (Math.atan2(100 * Math.sin(a), 54 * Math.cos(a)) * 180 / Math.PI + 360) % 360; };
function bloques(pct, hoy) {
  const n = bloquesDe(pct);
  return n ? `<i class="cam-bloques" data-n="${n}" data-dibujo="semana-aro${hoy ? "-oro" : ""}" style="--hasta:${anguloDe(n).toFixed(1)}deg" aria-hidden="true"></i>` : "";
}
function logros(pct) {
  const cantidad = estrellas(pct);
  const estrella = '<svg viewBox="0 0 24 24"><path d="M12 1 15.4 8l7.6 1-5.5 5.4 1.3 7.6L12 18.4 5.2 22l1.3-7.6L1 9l7.6-1Z"/></svg>';
  return cantidad ? `<span class="cam-estrellas">${estrella.repeat(cantidad)}</span>` : "";
}

export function detalleJefe(n, estado, diferir = false, quien) {
  const j = JEFES[n];
  return `<img class="cara" alt="" ${diferir ? `data-dibujo="${nombreJefe(j, quien)}-retrato"` : `src="${D}${nombreJefe(j, quien)}-retrato.webp"`}><div><b>${j.nombre}</b><p>${j.frase}</p><small>Dificultad ${j.nivel} de 4<span aria-hidden="true">${[1, 2, 3, 4].map(x => `<i${x <= j.nivel ? ' class="on"' : ""}></i>`).join("")}</span></small><em>${estado}</em></div>`;
}

/** El jefe en su ficha: al abrirla o tocarlo se sobresalta y después ataca. Si ya le ganaste, queda derrotado. */
export function poseJefe(n, vencido, quien) {
  const j = JEFES[n], img = pose => `<img class="${pose}" src="${ruta(`poses/${nombreJefe(j, quien)}-${pose}`)}" alt="" width="320" height="320">`;
  return `<button type="button" class="cam-pose${vencido ? " vencido" : ""}" data-pose aria-label="Tocar a ${j.nombre}">${img("toque")}${img(vencido ? "derrotado" : "ataque")}</button>`;
}
export function tocarJefe(boton) {
  boton.classList.remove("toca"); void boton.offsetWidth; boton.classList.add("toca");
  clearTimeout(boton.espera); boton.espera = setTimeout(() => boton.classList.remove("toca"), 900);
}

/** Vida del jefe: empieza en 100 y llega a 0 cuando la fase está ganada. Baja con el promedio, contra la meta de 80 %. */
export const vidaJefe = (promedio, vencido = false) => vencido ? 0 : Math.max(5, Math.min(100, Math.round(100 - promedio / 80 * 100)));
export const barraVida = (vida, nombre) => `<div class="cam-vida${vida ? "" : " cero"}" role="img" aria-label="Vida de ${nombre}: ${vida} por ciento"><p><span>Vida del jefe</span><b>${vida} %</b></p><i><u style="width:${vida}%"></u></i></div>`;

// El mismo Bézier que dibuja el SVG, en porcentajes de ancho y píxeles de alto.
export function pasoEntre(a, b, t) {
  const x = t * t * (3 - 2 * t), y = t * (1.5 - t * (1.5 - t));
  return { x: a.x + (b.x - a.x) * x, y: a.y + (b.y - a.y) * y };
}

/** La app maneja las visitas y los toques en data-w. Pintar no registra una visita. */
export function montarCamino(el, { leerQuien, guardarQuien, registrarVisita, alTocar }) {
  const { paradas, bandas, alto } = trazado();
  const reducir = matchMedia("(prefers-reduced-motion: reduce)");
  const quienSoy = () => (leerQuien() === "f" ? "mujer" : "hombre");
  let actual, atleta, cerca, visible, entrada, avance;
  const pose = (nombre, clase = "") => `<i class="cam-quieta ${clase}" data-dibujo="poses/${nombre}" aria-hidden="true"></i>`;
  const tira = nombre => `<i class="tira" data-dibujo="${nombre}" aria-hidden="true"></i>`;

  function cargar(target) {
    if (target.tagName === "IMG") target.src = ruta(target.dataset.dibujo);
    else target.style.backgroundImage = fondo(target.dataset.dibujo);
  }

  function observar() {
    cerca = new IntersectionObserver(xs => {
      for (const { target, isIntersecting } of xs) {
        if (!isIntersecting || !el.contains(target)) continue;
        cargar(target);
        cerca.unobserve(target);
      }
    }, { rootMargin: "160px 0px" });
    visible = new IntersectionObserver(xs => {
      for (const { target, isIntersecting } of xs) target.classList.toggle("visible", isIntersecting);
    }, { rootMargin: "-60px 0px -75px 0px" });
    el.querySelectorAll("[data-dibujo]").forEach(x => cerca.observe(x));
    el.querySelectorAll(".tira, .cam-sem.hoy").forEach(x => visible.observe(x));
  }

  /** Ya entrenó hoy: festeja. Semana casi completa (80 %) o reto terminado: muestra fuerza. Si no, espera en movimiento. Nunca se lo ve cansado. */
  let gesto = "";
  const figura = () => gesto ? pose(`${quienSoy()}-${gesto}`) : tira(quienSoy() + "-quieto");
  function pintar({ semanas, actual: semana, antes, terminado = false, vencidos = [], entrenoHoy = false, regalos = [], entrenos = [], puesto = null }, centrar = false) {
    limpiar();
    gesto = antes ? "" : terminado || semanas[semana - 1].pct === 100 ? "fuerza" : entrenoHoy ? "celebra" : semanas[semana - 1].pct >= 80 ? "fuerza" : "";
    actual = semana;
    const pct = (n) => semanas[n - 1].pct, aca = paradas[actual - 1];
    const estadoDe = (n) => (pct(n) === 100 ? "lista" : !antes && n < actual ? "pasada" : n === actual ? "actual" : "futura");
    const estadoTexto = (n,e) => {
      const k = semanas[n-1].faltan;
      if (e === "lista") return "Completa";
      if (e === "futura") return "Por venir";
      if (terminado || (e === "pasada" && semanas[n-1].cerrada)) return `Parcial · ${pct(n)} %`;
      if (e === "pasada") return k === 1 ? "Parcial · falta 1 cosa" : `Parcial · faltan ${k} cosas`;
      return antes ? "Primera parada" : `Estás acá · ${pct(n)} %`;
    };
    const jefeDice = n => vencidos.includes(n) ? "Vencido" : "Meta · 80 % de promedio de fase";
    el.style.height = `${alto}px`;
    el.innerHTML = `${bandas.map((f, i) => {
      const v = Math.floor(f.semanas.reduce((a, n) => a + pct(n), 0) / f.semanas.length);
      return `<div class="cam-suelo" aria-hidden="true" data-dibujo="suelo-${JEFES[f.semanas.at(-1)].id}" style="top:${f.y}px;height:${(bandas[i+1]?.y ?? alto) - f.y}px"></div>
        <header class="cam-fase" style="top:${f.y}px"><h3>${f.n < 4 ? `Fase ${f.n}: ${f.titulo}` : f.titulo}</h3><span>${v} %</span></header>`;
    }).join("")}
      <svg class="cam-linea" viewBox="0 0 100 ${alto}" preserveAspectRatio="none" aria-hidden="true"><path class="pendiente" d="${curva(paradas.slice(actual - 1))}"/><path class="hecho" d="${curva(paradas.slice(0, actual))}"/></svg>
      ${paradas.map(p => {
        const n = p.n, e = estadoDe(n), j = JEFES[n], lado = p.x > 50 ? "izq" : "der";
        const hoy = n === actual && !antes, avance = pct(n);
        const dicho = estadoTexto(n,e);
        const texto = e === "futura" ? "" : `<span>${dicho}</span>`;
        return `${j ? `<button type="button" class="cam-jefe${vencidos.includes(n) ? " lista" : ""}" data-tocar="${n}" style="top:${p.y}px" aria-label="Tocar a ${j.nombre}"><i class="cam-base" data-dibujo="plataforma-jefe" aria-hidden="true"></i>${vencidos.includes(n) ? pose(nombreJefe(j, quienSoy()) + "-derrotado") : tira(nombreJefe(j, quienSoy()) + "-quieto")}</button>` : ""}
        <button type="button" class="cam-sem ${e}${hoy ? " hoy" : ""}" data-w="${n}"${hoy ? "" : ` data-dibujo="semana-${paradasWebp[e]}"`} style="left:${p.x}%;top:${p.y}px"${hoy ? ' aria-current="step"' : ""} aria-label="Semana ${n}, ${avance} por ciento. ${dicho}${j ? `. Jefe: ${j.nombre}` : ""}">
          ${hoy ? '<i class="cam-centro" data-dibujo="semana-actual" aria-hidden="true"></i>' : ""}${hoy || e === "pasada" ? bloques(avance, hoy) : ""}${e === "pasada" ? n : ""}
        </button>
        <p class="cam-txt ${j ? "jefe" : lado} ${e}" style="top:${p.y}px;--x:${p.x}%" aria-hidden="true"><b>Semana ${n}</b>${semanas[n - 1].fecha}${texto}${n < actual || terminado ? logros(avance) : ""}</p>
        ${j ? `<aside class="cam-ficha" data-ficha="${n}" style="top:${p.y + 154}px">${detalleJefe(n, jefeDice(n), true, quienSoy())}<button type="button" data-jefe="${n}" aria-label="Jefe de la semana ${n}, ${j.nombre}. Ver desafío"><span aria-hidden="true">›</span></button></aside>` : ""}`;
      }).join("")}
      ${entremedio(paradas).map(({ n, entrenos: e, regalo: g, rafi }) => {
        const k = entrenos[n - 1] || 0, caja = regalos[n - 1], est = caja?.estado || "cerrado", llegue = !antes && n <= actual, animo = !llegue ? "dormida" : pct(n) === 100 ? "contenta" : "despierta";
        const cara = { dormida: "dia-0", contenta: "risa", despierta: "calma" }[animo], dice = { listo: "listo para abrir", abierto: "abierto", pasado: "no se abrió", cerrado: "cerrado" }[est];
        return `<button type="button" class="cam-nodo entrenos${k >= 3 ? " lleno" : ""}${llegue ? "" : " futura"}" data-parada="${n}" style="left:${e.x}%;top:${e.y}px;--k:${k}" aria-label="Entrenos de la semana ${n}: ${k} de 3"><img src="assets/habitos/mancuerna.webp" alt="" loading="lazy" decoding="async"><b>${k}/3</b></button>
        <button type="button" class="cam-nodo regalo ${est}${llegue ? "" : " futura"}" data-regalo="${n}" style="left:${g.x}%;top:${g.y}px" aria-label="Regalo de la semana ${n}: ${dice}"><img src="${est === "abierto" ? puestoSrc(caja.id) : cajaSrc()}" alt="" loading="lazy" decoding="async">${est === "listo" ? "<b>¡Abrir!</b>" : ""}</button>
        ${rafi ? `<button type="button" class="cam-rafi ${animo}" data-rafi="${animo}" style="left:${rafi.x}%;top:${rafi.y}px" aria-label="Tocar a Rafi"><span><img src="ui/rafaga/fijas/${llegue ? `cara-${cara}` : `chico-${cara}`}.webp" alt="" width="${llegue ? 480 : 96}" height="${llegue ? 600 : 104}" loading="lazy" decoding="async">${llegue && puesto ? encima(puesto, `cara-${cara}`) : ""}</span></button>` : ""}`;
      }).join("")}
      <div class="cam-yo" style="left:${aca.x}%;top:${aca.y}px">${figura()}</div>
      <button type="button" class="cam-tocar" data-tocar="yo" style="left:${aca.x}%;top:${aca.y}px" aria-label="Tocar a tu personaje"></button>
      <p class="cam-globo" role="status" hidden></p>`;
    atleta = el.querySelector(".cam-yo");
    // Pedir solo los fondos, retratos y tiras próximos a la zona visible.
    entrada = requestAnimationFrame(() => {
      if (!el.getClientRects().length) return;
      if (centrar && !document.hidden) entrar();
      observar();
    });
  }

  function ubicar(p) {
    atleta.style.left = p.x + "%";
    atleta.style.top = p.y + "px";
  }
  function detener() {
    if (!avance) return;
    clearTimeout(avance.espera);
    cancelAnimationFrame(avance.id);
    avance.eventos.abort();
    avance.salida?.classList.remove("en-paso");
    if (avance.gesto) { atleta.innerHTML = figura(); atleta.querySelectorAll("[data-dibujo]").forEach(cargar); }
    avance = null;
    ubicar(paradas[actual - 1]);
    atleta.classList.remove("camina", "reflejo", "festeja");
    atleta.style.removeProperty("--pasos");
  }
  function llegar() {
    detener();
    const salto = document.createElement("i"); salto.className = "cam-quieta cam-salto"; salto.setAttribute("aria-hidden", "true");
    salto.style.backgroundImage = fondo(`poses/${quienSoy()}-celebra`);
    atleta.append(salto); atleta.classList.add("festeja"); const de = atleta;
    setTimeout(() => { salto.remove(); de.classList.remove("festeja"); }, 1900);
  }
  function caminar(desde) {
    const viaje = avance = { eventos: new AbortController() };
    if (gesto) { atleta.innerHTML = tira(quienSoy() + "-quieto"); viaje.gesto = true; }
    new Image().src = ruta(`poses/${quienSoy()}-celebra`);
    const pasos = actual - desde, salida = paradas[desde - 1], llegada = paradas[actual - 1];
    const inicioMapa = el.getBoundingClientRect().top + scrollY;
    const medio = alturaObjetivo(llegada);
    // Si entran ambas paradas, la cámara se queda fija. Si no, sigue los pies.
    const recorrido = llegada.y - salida.y;
    const margen = llegada.jefe ? 0 : Math.min(recorrido / 2, innerHeight * .12);
    const enfocar = y => scrollTo({ top: inicioMapa + y - medio, behavior: "instant" });
    ubicar(salida);
    enfocar(salida.y + margen);
    for (const tipo of ["pointerdown", "wheel", "keydown", "touchstart"]) {
      window.addEventListener(tipo, detener, { passive: true, signal: viaje.eventos.signal });
    }
    // Mostrar la salida antes del primer paso, incluso en la primera carga.
    const imagen = new Image();
    imagen.src = D + quienSoy() + "-camina.webp";
    const inicio = el.querySelector(`[data-w="${desde}"]`);
    const suelo = el.querySelectorAll(".cam-suelo")[FASES.findIndex(f => f.semanas.includes(desde))];
    const listos = [inicio, suelo, atleta.firstElementChild].map(target => {
      cargar(target);
      const dibujo = new Image();
      dibujo.src = D + target.dataset.dibujo + ".webp";
      return dibujo.decode();
    });
    Promise.all([imagen.decode(), ...listos]).then(() => {
      if (viaje !== avance) return;
      atleta.style.setProperty("--pasos", `url("${imagen.src}")`);
      let tiempo;
      function mover(ahora) {
        tiempo ??= ahora;
        const pos = (ahora - tiempo) / (pasos === 1 ? 1350 : 820);
        if (pos >= pasos && atleta.getClientRects().length) return llegar();
        if (pos >= pasos || !atleta.getClientRects().length) return detener();
        const i = Math.floor(pos), a = paradas[desde - 1 + i], b = paradas[desde + i];
        if (viaje.tramo !== i) {
          viaje.salida?.classList.remove("en-paso");
          viaje.tramo = i;
          viaje.salida = el.querySelector(`[data-w="${a.n}"]`).nextElementSibling;
          atleta.classList.add("camina");
          atleta.classList.toggle("reflejo", b.x < a.x);
        }
        const p = pasoEntre(a, b, pos - i);
        viaje.salida.classList.toggle("en-paso", pos - i < .7);
        ubicar(p);
        if (recorrido > 2 * margen) enfocar(salida.y + margen + (p.y - salida.y) * (1 - 2 * margen / recorrido));
        viaje.id = requestAnimationFrame(mover);
      }
      viaje.espera = setTimeout(() => { viaje.id = requestAnimationFrame(mover); }, 350);
    }).catch(() => { if (viaje === avance) detener(); });
  }
  // Dejar aire para el nombre de la semana y la ficha fija en pantallas bajas.
  const alturaObjetivo = p => p.jefe ? Math.max(228, Math.min(innerHeight * .51, innerHeight - 374)) : innerHeight * .51;
  function entrar() {
    const desde = registrarVisita?.(actual);
    if (Number.isInteger(desde) && desde > 0 && desde < actual && !reducir.matches) {
      caminar(desde);
    } else {
      const nodo = el.querySelector(`[data-w="${actual}"]`);
      // Dejar a la vista también la ficha del jefe en teléfonos bajos.
      if (JEFES[actual]) nodo.style.scrollMarginBottom = Math.max(0, innerHeight - 2 * alturaObjetivo(paradas[actual - 1]) + 18) + "px";
      nodo.scrollIntoView({ behavior: reducir.matches ? "instant" : "smooth", block: "center" });
    }
  }
  /** Tocar a un personaje: se sobresalta, dice algo y vuelve solo a lo suyo. Solo hay uno hablando a la vez. */
  let habla = null;
  function callar() {
    if (!habla) return;
    clearTimeout(habla.paso); clearTimeout(habla.fin); habla.dibujo?.remove(); habla.quien.classList.remove("habla");
    el.querySelector(".cam-globo").hidden = true; habla = null;
  }
  function tocar(boton) {
    detener(); callar();
    const yo = boton.dataset.tocar === "yo", n = yo ? actual : +boton.dataset.tocar, j = JEFES[n], voz = yo ? "personaje" : j.voz;
    const quien = yo ? atleta : boton, vencido = !yo && boton.classList.contains("lista"), base = yo ? quienSoy() : nombreJefe(j, quienSoy());
    const poses = yo ? ["fuerza"] : vencido ? ["derrotado"] : ["toque", "ataque"];
    poses.forEach(p => { new Image().src = ruta(`poses/${base}-${p}`); });
    const dibujo = document.createElement("i"); dibujo.className = "cam-quieta cam-reaccion"; dibujo.setAttribute("aria-hidden", "true");
    dibujo.style.backgroundImage = fondo(`poses/${base}-${poses[0]}`);
    quien.append(dibujo); quien.classList.add("habla");
    decir(quien, fraseDe(voz, vencido), yo ? .02 : .08);
    habla = { quien, dibujo, paso: poses[1] && setTimeout(() => { dibujo.style.backgroundImage = fondo(`poses/${base}-${poses[1]}`); }, 900), fin: setTimeout(callar, 2800) };
    alTocar?.(voz, PERSONAJES[voz].vibra);
  }
  function decir(quien, frase, alto) {
    const globo = el.querySelector(".cam-globo"), caja = quien.getBoundingClientRect(), marco = el.getBoundingClientRect();
    globo.hidden = false; globo.textContent = frase;
    const medio = caja.left - marco.left + caja.width / 2, mitad = globo.offsetWidth / 2, x = Math.max(mitad + 8, Math.min(marco.width - mitad - 8, medio));
    globo.style.left = x + "px"; globo.style.top = caja.top - marco.top + caja.height * alto + "px"; globo.style.setProperty("--pico", medio - x + "px");
  }
  function tocarRafi(boton) {
    detener(); callar(); boton.classList.add("habla"); decir(boton, fraseRafi(boton.dataset.rafi), .1);
    habla = { quien: boton, fin: setTimeout(callar, 2800) }; alTocar?.("personaje", [25]);
  }
  const alClic = e => { const b = e.target.closest("[data-tocar]"), r = e.target.closest("[data-rafi]"); if (b) tocar(b); else if (r) tocarRafi(r); };
  el.addEventListener("click", alClic);
  function cambiarQuien() {
    detener();
    guardarQuien(leerQuien() === "f" ? "m" : "f");
    atleta.querySelector(".cam-salto")?.remove(); atleta.classList.remove("festeja");
    callar();
    for (const x of el.querySelectorAll('[data-dibujo*="jefe-final"]')) {
      const antes = ruta(x.dataset.dibujo); x.dataset.dibujo = x.dataset.dibujo.replace(/jefe-final(-f)?/, nombreJefe(JEFES[13], quienSoy()));
      if (x.getAttribute("src") === antes || x.style.backgroundImage) cargar(x);
    }
    const t = atleta.firstElementChild;
    t.dataset.dibujo = gesto ? `poses/${quienSoy()}-${gesto}` : quienSoy() + "-quieto";
    if (gesto || t.classList.contains("visible")) t.style.backgroundImage = fondo(t.dataset.dibujo);
    else cerca?.observe(t);
  }
  function limpiar() {
    callar();
    cancelAnimationFrame(entrada);
    detener();
    cerca?.disconnect(); visible?.disconnect();
  }
  function visibilidad() {
    el.classList.toggle("pausado", document.hidden);
    if (document.hidden) detener();
  }
  document.addEventListener("visibilitychange", visibilidad);
  reducir.addEventListener("change", detener);
  return { pintar, cambiarQuien, quitar() {
    limpiar();
    el.removeEventListener("click", alClic);
    document.removeEventListener("visibilitychange", visibilidad);
    reducir.removeEventListener("change", detener);
  } };
}

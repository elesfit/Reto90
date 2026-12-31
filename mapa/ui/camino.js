/** Mapa del reto: un solo camino de 13 semanas, con tu personaje en la semana actual y un jefe al cierre de cada fase. */
const D = "assets/camino/";
const LADOS = [43, 69, 43, 25];
export const FASES = [
  { n: 1, titulo: "Base", semanas: [1, 2, 3, 4] }, { n: 2, titulo: "Construcción", semanas: [5, 6, 7, 8] },
  { n: 3, titulo: "Intensidad", semanas: [9, 10, 11, 12] }, { n: 4, titulo: "Cierre", semanas: [13] },
];
export const JEFES = {
  4: { id: "fase1", nombre: "El Sillón", frase: "«Cinco minutos más y arranco.»", nivel: 1 },
  8: { id: "fase2", nombre: "El Sin Tiempo", frase: "Siempre tiene una excusa con horario.", nivel: 2 },
  12: { id: "fase3", nombre: "El Estancado", frase: "Pesa más cuando dejás de avanzar.", nivel: 3 },
  13: { id: "final", nombre: "Tu versión anterior", frase: "Te conoce mejor que nadie.", nivel: 4 },
};
// Dejá sitio para tocar al jefe sin pisar la parada anterior, y para su ficha debajo.
const BANDA = 118, PASO = 146, APOYO_JEFE = 165, PASO_JEFE = APOYO_JEFE + 321;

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
const curva = (ps) => ps.map((b, i) => { if (!i) return `M${b.x},${b.y}`; const a = ps[i - 1], m = (a.y + b.y) / 2; return `C${a.x},${m} ${b.x},${m} ${b.x},${b.y}`; }).join(" ");

const nombreJefe = j => j.id === "final" ? "jefe-final" : `jefe${j.nivel}`;
const fondo = nombre => `url("${D}${nombre}.webp")`;
const paradasWebp = { lista: "superada", pasada: "incompleta", actual: "actual", futura: "pendiente" };

export const estrellas = pct => [30, 65, 90].filter(min => pct >= min).length;

/** El borde de la plataforma tiene 16 bloques: se encienden en sentido horario. Con algo hecho hay uno, y el último espera al 100 %. */
const BLOQUES = 16;
export const bloquesDe = pct => pct >= 100 ? BLOQUES : pct <= 0 ? 0 : Math.max(1, Math.min(BLOQUES - 1, Math.round(pct / 100 * BLOQUES)));
/** Ángulo real de la junta que cierra `n` bloques: la plataforma está en perspectiva (107 × 74 px en un dibujo de 256). */
export const anguloDe = n => { const a = n / BLOQUES * 2 * Math.PI; return n >= BLOQUES ? 360 : (Math.atan2(107 * Math.sin(a), 74 * Math.cos(a)) * 180 / Math.PI + 360) % 360; };
function bloques(pct) {
  const n = bloquesDe(pct);
  return n ? `<i class="cam-bloques" data-n="${n}" data-dibujo="semana-superada" style="--hasta:${anguloDe(n).toFixed(1)}deg" aria-hidden="true"></i>` : "";
}
function logros(pct) {
  const cantidad = estrellas(pct);
  const estrella = '<svg viewBox="0 0 24 24"><path d="M12 1 15.4 8l7.6 1-5.5 5.4 1.3 7.6L12 18.4 5.2 22l1.3-7.6L1 9l7.6-1Z"/></svg>';
  return cantidad ? `<span class="cam-estrellas">${estrella.repeat(cantidad)}</span>` : "";
}

export function detalleJefe(n, estado, diferir = false) {
  const j = JEFES[n];
  return `<img class="cara" alt="" ${diferir ? `data-dibujo="${nombreJefe(j)}-retrato"` : `src="${D}${nombreJefe(j)}-retrato.webp"`}><div><b>${j.nombre}</b><p>${j.frase}</p><small>Dificultad ${j.nivel} de 4<span aria-hidden="true">${[1, 2, 3, 4].map(x => `<i${x <= j.nivel ? ' class="on"' : ""}></i>`).join("")}</span></small><em>${estado}</em></div>`;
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
export function montarCamino(el, { leerQuien, guardarQuien, registrarVisita, candado }) {
  const { paradas, bandas, alto } = trazado();
  const reducir = matchMedia("(prefers-reduced-motion: reduce)");
  const quienSoy = () => (leerQuien() === "f" ? "mujer" : "hombre");
  let actual, atleta, cerca, visible, entrada, avance;
  const tira = nombre => `<i class="tira" data-dibujo="${nombre}" aria-hidden="true"></i>`;

  function cargar(target) {
    if (target.tagName === "IMG") target.src = D + target.dataset.dibujo + ".webp";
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

  function pintar({ semanas, actual: semana, antes, terminado = false, vencidos = [] }, centrar = false) {
    limpiar();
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
        return `${j ? `<button type="button" class="cam-jefe${vencidos.includes(n) ? " lista" : ""}" data-jefe="${n}" style="top:${p.y}px" aria-label="Jefe de la semana ${n}, ${j.nombre}. Ver desafío"><i class="cam-base" data-dibujo="plataforma-jefe" aria-hidden="true"></i>${tira(nombreJefe(j) + "-quieto")}</button>` : ""}
        <button type="button" class="cam-sem ${e}${hoy ? " hoy" : ""}" data-w="${n}" data-dibujo="semana-${hoy ? "pendiente" : paradasWebp[e]}" style="left:${p.x}%;top:${p.y}px"${hoy ? ' aria-current="step"' : ""} aria-label="Semana ${n}, ${avance} por ciento. ${dicho}${j ? `. Jefe: ${j.nombre}` : ""}">
          ${hoy ? '<i class="cam-centro" data-dibujo="semana-actual" aria-hidden="true"></i>' : ""}${hoy || e === "pasada" ? bloques(avance) : ""}${e === "lista" || n === actual ? "" : n}
          ${e === "futura" ? `<span class="cam-candado" aria-hidden="true">${candado}</span>` : ""}
        </button>
        <p class="cam-txt ${j ? "jefe" : lado} ${e}" style="top:${p.y}px;--x:${p.x}%" aria-hidden="true"><b>Semana ${n}</b>${semanas[n - 1].fecha}${texto}${n < actual || terminado ? logros(avance) : ""}</p>
        ${j ? `<aside class="cam-ficha" data-ficha="${n}" style="top:${p.y + 154}px">${detalleJefe(n, jefeDice(n), true)}</aside>` : ""}`;
      }).join("")}
      <div class="cam-yo" style="left:${aca.x}%;top:${aca.y}px">${tira(quienSoy() + "-quieto")}</div>`;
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
    avance = null;
    ubicar(paradas[actual - 1]);
    atleta.classList.remove("camina", "reflejo");
    atleta.style.removeProperty("--pasos");
  }
  function caminar(desde) {
    const viaje = avance = { eventos: new AbortController() };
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
  function cambiarQuien() {
    detener();
    guardarQuien(leerQuien() === "f" ? "m" : "f");
    const t = atleta.firstElementChild;
    t.dataset.dibujo = quienSoy() + "-quieto";
    if (t.classList.contains("visible")) t.style.backgroundImage = fondo(t.dataset.dibujo);
    else cerca?.observe(t);
  }
  function limpiar() {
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
    document.removeEventListener("visibilitychange", visibilidad);
    reducir.removeEventListener("change", detener);
  } };
}

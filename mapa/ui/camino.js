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
const BANDA = 118, PASO = 146, PASO_JEFE = 250;

/** Posición de cada parada: `x` en % del ancho, `y` en px. */
export function trazado() {
  const paradas = [], bandas = []; let y = 0;
  for (const f of FASES) {
    bandas.push({ ...f, y }); y += BANDA;
    for (const n of f.semanas) {
      const jefe = Boolean(JEFES[n]), alto = jefe ? PASO_JEFE : PASO;
      paradas.push({ n, x: jefe ? LADOS[3] : LADOS[(n - 1) % 4], y: y + (jefe ? 105 : alto / 2), jefe }); y += alto;
    }
  }
  return { paradas, bandas, alto: y + 235 };
}
const curva = (ps) => ps.map((b, i) => { if (!i) return `M${b.x},${b.y}`; const a = ps[i - 1], m = (a.y + b.y) / 2; return `C${a.x},${m} ${b.x},${m} ${b.x},${b.y}`; }).join(" ");

const nombreJefe = j => j.id === "final" ? "jefe-final" : `jefe${j.nivel}`;
const fondo = nombre => `url("${D}${nombre}.webp")`;
const paradasWebp = { lista: "superada", pasada: "incompleta", actual: "actual", futura: "pendiente" };

// El mismo Bézier que dibuja el SVG, en porcentajes de ancho y píxeles de alto.
export function pasoEntre(a, b, t) {
  const x = t * t * (3 - 2 * t), y = t * (1.5 - t * (1.5 - t));
  return { x: a.x + (b.x - a.x) * x, y: a.y + (b.y - a.y) * y };
}

/** La app maneja las visitas y los toques en data-w. Pintar no registra una visita. */
export function montarCamino(el, { leerQuien, guardarQuien, registrarVisita }) {
  const { paradas, bandas, alto } = trazado();
  const reducir = matchMedia("(prefers-reduced-motion: reduce)");
  const quienSoy = () => (leerQuien() === "f" ? "mujer" : "hombre");
  let actual, atleta, cerca, visible, mira, entrada, avance;
  const tira = nombre => `<i class="tira" data-dibujo="${nombre}" aria-hidden="true"></i>`;

  function ficha(n, estado) {
    const j = JEFES[n], caja = el.querySelector(".cam-ficha"); if (!caja) return;
    caja.classList.toggle("on", Boolean(j)); if (!j || caja.dataset.n === String(n)) return;
    caja.dataset.n = n;
    caja.innerHTML = `<img class="cara" alt="" src="${D}${nombreJefe(j)}-retrato.webp"><div><b>${j.nombre}</b><p>${j.frase}</p><small>Dificultad ${j.nivel} de 4<span aria-hidden="true">${[1, 2, 3, 4].map((x) => `<i${x <= j.nivel ? ' class="on"' : ""}></i>`).join("")}</span></small><em>${estado}</em></div>`;
  }

  function cargar(target) {
    target.style.backgroundImage = fondo(target.dataset.dibujo);
  }

  function observar(jefeDice) {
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
    let visto = 0;
    mira = new IntersectionObserver(xs => {
      for (const x of xs) {
        const n = +x.target.dataset.jefe;
        if (x.intersectionRatio >= .55) { visto = n; ficha(n, jefeDice(n)); }
        else if (visto === n) { visto = 0; ficha(0); }
      }
    }, { rootMargin: "-64px 0px -240px 0px", threshold: .55 });
    el.querySelectorAll("[data-dibujo]").forEach(x => cerca.observe(x));
    el.querySelectorAll(".tira").forEach(x => visible.observe(x));
    el.querySelectorAll("[data-jefe]").forEach(x => mira.observe(x));
  }

  function pintar({ semanas, actual: semana, antes }, centrar = false) {
    limpiar();
    actual = semana;
    const pct = (n) => semanas[n - 1].pct, aca = paradas[actual - 1];
    const estadoDe = (n) => (pct(n) === 100 ? "lista" : !antes && n < actual ? "pasada" : n === actual ? "actual" : "futura");
    const dicho = { lista: "Completa", pasada: "Incompleta", actual: antes ? "Primera parada" : "Estás acá", futura: "" };
    const jefeDice = (n) => ({ lista: "Vencido", pasada: "Quedó en pie", actual: "Lo vencés si completás esta semana", futura: `Te espera en la semana ${n}` })[estadoDe(n)];
    el.style.height = `${alto}px`;
    el.innerHTML = `${bandas.map((f, i) => {
      const v = Math.round(f.semanas.reduce((a, n) => a + pct(n), 0) / f.semanas.length);
      return `<div class="cam-suelo" aria-hidden="true" data-dibujo="suelo-${JEFES[f.semanas.at(-1)].id}" style="top:${f.y}px;height:${(bandas[i+1]?.y ?? alto) - f.y}px"></div>
        <header class="cam-fase" style="top:${f.y}px"><h3>${f.n < 4 ? `Fase ${f.n}: ${f.titulo}` : f.titulo}</h3><span>${v} %</span></header>`;
    }).join("")}
      <svg class="cam-linea" viewBox="0 0 100 ${alto}" preserveAspectRatio="none" aria-hidden="true"><path d="${curva(paradas)}"/><path class="hecho" d="${curva(paradas.slice(0, actual))}"/></svg>
      ${paradas.map((p) => { const e = estadoDe(p.n), j = JEFES[p.n], lado = p.x > 50 ? "izq" : "der";
        return `${j ? `<div class="cam-jefe ${e}" data-jefe="${p.n}" style="top:${p.y}px"><i class="cam-base" data-dibujo="plataforma-jefe" aria-hidden="true"></i>${tira(nombreJefe(j) + "-quieto")}</div>` : ""}
        <button type="button" class="cam-sem ${e}" data-w="${p.n}" data-dibujo="semana-${paradasWebp[e]}" style="left:${p.x}%;top:${p.y}px" aria-label="Semana ${p.n}, ${pct(p.n)} por ciento${dicho[e] ? `. ${dicho[e]}` : ""}${j ? `. Jefe: ${j.nombre}` : ""}">${e === "lista" || p.n === actual ? "" : p.n}</button>
        <p class="cam-txt ${j ? "jefe" : lado}" style="top:${p.y}px;--x:${p.x}%" aria-hidden="true"><b>Semana ${p.n}</b>${semanas[p.n - 1].fecha}${dicho[e] ? `<br>${dicho[e]}` : ""}${e !== "futura" && e !== "lista" ? ` · ${pct(p.n)} %` : ""}</p>`; }).join("")}
      <div class="cam-yo" style="left:${aca.x}%;top:${aca.y}px">${tira(quienSoy() + "-quieto")}</div>
      <aside class="cam-ficha" aria-live="polite"></aside>`;
    atleta = el.querySelector(".cam-yo");
    // Esperar al centrado antes de pedir los fondos y las tiras de la zona visible.
    entrada = requestAnimationFrame(() => {
      if (!el.getClientRects().length) return;
      if (centrar && !document.hidden) entrar();
      observar(jefeDice);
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
      const p = paradas[actual - 1];
      scrollBy({ top: el.getBoundingClientRect().top + p.y - alturaObjetivo(p), behavior: "instant" });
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
    cerca?.disconnect(); visible?.disconnect(); mira?.disconnect();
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

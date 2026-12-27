/** Mapa del reto: un solo camino de 13 semanas, con tu personaje en la semana actual y un jefe al cierre de cada fase. */
const D = "prototipos/mapa-sprites/";
const LADOS = [50, 72, 50, 28];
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
const BANDA = 132, PASO = 104, PASO_JEFE = 214;

/** Posición de cada parada: `x` en % del ancho, `y` en px. */
export function trazado() {
  const paradas = [], bandas = []; let y = 0;
  for (const f of FASES) {
    bandas.push({ ...f, y }); y += BANDA;
    for (const n of f.semanas) {
      const jefe = Boolean(JEFES[n]), alto = jefe ? PASO_JEFE : PASO;
      paradas.push({ n, x: jefe ? 27 : LADOS[(n - 1) % 4], y: y + (jefe ? 92 : alto / 2), jefe }); y += alto;
    }
  }
  return { paradas, bandas, alto: y + 110 };
}
const curva = (ps) => ps.map((b, i) => { if (!i) return `M${b.x},${b.y}`; const a = ps[i - 1], m = (a.y + b.y) / 2; return `C${a.x},${m} ${b.x},${m} ${b.x},${b.y}`; }).join(" ");

/**
 * semanas: [{ n, pct, fecha }] · actual: semana en curso · antes: el reto todavía no empezó.
 * Solo dibuja: tocar una semana lo resuelve la app con `data-w`.
 */
export function montarCamino(el, { leerQuien, guardarQuien }) {
  const { paradas, bandas, alto } = trazado();
  let mira = null, visto = 0;

  const quienSoy = () => (leerQuien() === "f" ? "mujer" : "hombre");
  const tira = (nombre, clase, extra = "") => `<i class="tira ${clase}" style="background-image:url(${D}${nombre}.webp)${extra}" aria-hidden="true"></i>`;

  function ficha(n, estado) {
    const j = JEFES[n], caja = el.querySelector(".cam-ficha"); if (!caja) return;
    caja.classList.toggle("on", Boolean(j)); if (!j || caja.dataset.n === String(n)) return;
    caja.dataset.n = n;
    caja.innerHTML = `${tira(`jefe-${j.id}-quieto`, "cara")}<div><b>${j.nombre}</b><p>${j.frase}</p><small>Dificultad ${j.nivel} de 4<span aria-hidden="true">${[1, 2, 3, 4].map((x) => `<i${x <= j.nivel ? ' class="on"' : ""}></i>`).join("")}</span></small><em>${estado}</em></div>`;
  }

  function pintar({ semanas, actual, antes }) {
    const pct = (n) => semanas[n - 1].pct, aca = paradas[actual - 1];
    const estadoDe = (n) => (pct(n) === 100 ? "lista" : !antes && n < actual ? "pasada" : n === actual ? "actual" : "futura");
    const dicho = { lista: "Completa", pasada: "Incompleta", actual: antes ? "Primera parada" : "Estás acá", futura: "" };
    const jefeDice = (n) => ({ lista: "Vencido", pasada: "Quedó en pie", actual: "Lo vencés si completás esta semana", futura: `Te espera en la semana ${n}` })[estadoDe(n)];
    mira?.disconnect();
    el.style.height = `${alto}px`;
    el.innerHTML = `${bandas.map((f) => {
      const v = Math.round(f.semanas.reduce((a, n) => a + pct(n), 0) / f.semanas.length);
      return `<header class="cam-fase" style="top:${f.y}px;background-image:linear-gradient(#0000 30%,#0b0506),url(${D}fondo-${JEFES[f.semanas.at(-1)].id}-lejana.webp)"><h3>${f.n < 4 ? `Fase ${f.n}: ${f.titulo}` : f.titulo}</h3><span>${v} %</span></header>`;
    }).join("")}
      <svg class="cam-linea" viewBox="0 0 100 ${alto}" preserveAspectRatio="none" aria-hidden="true"><path d="${curva(paradas)}"/><path class="hecho" d="${curva(paradas.slice(0, actual))}"/></svg>
      ${paradas.map((p) => { const e = estadoDe(p.n), j = JEFES[p.n], lado = p.x > 50 ? "izq" : "der";
        return `${j ? `<div class="cam-jefe ${e}" data-jefe="${p.n}" style="top:${p.y}px">${tira(`jefe-${j.id}-${e === "lista" ? "derrotado" : "quieto"}`, e === "lista" ? "fin" : "quieta")}</div>` : ""}
        <button type="button" class="cam-sem ${e}" data-w="${p.n}" style="left:${p.x}%;top:${p.y}px" aria-label="Semana ${p.n}, ${pct(p.n)} por ciento${dicho[e] ? `. ${dicho[e]}` : ""}${j ? `. Jefe: ${j.nombre}` : ""}">${e === "lista" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>' : p.n}</button>
        <p class="cam-txt ${j ? "jefe" : lado}" style="top:${p.y}px;--x:${p.x}%" aria-hidden="true"><b>Semana ${p.n}</b>${semanas[p.n - 1].fecha}${dicho[e] ? `<br>${dicho[e]}` : ""}${e !== "futura" && e !== "lista" ? ` · ${pct(p.n)} %` : ""}</p>`; }).join("")}
      <div class="cam-yo" style="left:${aca.x}%;top:${aca.y}px">${tira(`${quienSoy()}-idle`, "yo")}</div>
      <aside class="cam-ficha" aria-live="polite"></aside>`;
    // La ficha acompaña al jefe que está a la vista, por si en el mapa no se aprecia.
    mira = new IntersectionObserver((xs) => { for (const x of xs) { const n = +x.target.dataset.jefe; if (x.isIntersecting) { visto = n; ficha(n, jefeDice(n)); } else if (visto === n) { visto = 0; ficha(0); } } }, { rootMargin: "-22% 0px -30% 0px" });
    el.querySelectorAll("[data-jefe]").forEach((x) => mira.observe(x));
  }
  /** Al entrar al mapa, la semana actual queda a la vista. */
  function centrar() { el.querySelector(".cam-yo")?.scrollIntoView({ block: "center", behavior: "instant" }); }
  function cambiarQuien() { guardarQuien(leerQuien() === "f" ? "m" : "f"); const t = el.querySelector(".cam-yo .tira"); if (t) t.style.backgroundImage = `url(${D}${quienSoy()}-idle.webp)`; }
  return { pintar, centrar, cambiarQuien, quitar: () => mira?.disconnect() };
}

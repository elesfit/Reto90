/* Cierre de semana y de fase: una pantalla por vez, con lo que se hizo y sin reproches.
   La semana 13 no tiene cierre propio: el resultado final sigue siendo sorpresa hasta la revisión. */
import { FASES, JEFES } from "./camino.js";

const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const nf = (n) => n.toLocaleString("es-AR"), uno = (n, a, b) => `${n === 1 ? a : b}`;

/** Lo que se muestra de una semana ya terminada. `null` si no hay nada cargado: ahí no se interrumpe. */
export function resumenCierre({ n, entrenos, meta, pasos, dias, pct }) {
  const total = pasos.reduce((a, b) => a + (+b || 0), 0);
  if (!entrenos && !total && !dias) return null;
  const max = Math.max(...pasos.map((x) => +x || 0)), cual = pasos.findIndex((x) => +x === max);
  return {
    n, completa: pct >= 100, titulo: pct >= 100 ? `Semana ${n} completa` : `Así fue tu semana ${n}`,
    filas: [[`${entrenos} de ${meta}`, uno(meta, "entreno", "entrenos")], [nf(total), "pasos"], [String(dias), uno(dias, "día completo", "días completos")]],
    mejor: max > 0 ? `Lo mejor: el ${DIAS[cual]}, con ${nf(max)} pasos.` : "",
  };
}

/** Qué cierre toca al entrar en la semana `actual`, y qué queda anotado. `vista` es la última semana ya cerrada. */
export function cierrePendiente(actual, vista) {
  const ultima = Math.max(0, Math.min(12, actual - 1));
  if (!Number.isInteger(vista)) return { mostrar: 0, vista: ultima };
  return { mostrar: ultima > vista ? ultima : 0, vista: Math.max(ultima, vista) };
}

/** La fase que terminó junto con esa semana, con su jefe. */
export const faseDe = (n) => { const f = FASES.find((x) => x.n < 4 && x.semanas.at(-1) === n); return f ? { ...f, jefe: JEFES[n], retrato: `assets/camino/jefe${JEFES[n].nivel}-retrato.webp`, arte: `assets/banners/fase-${f.n}.webp` } : null; };

function abrir(clase, nombre, html, { alCompartir, alCerrar }) {
  if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return null;
  const el = document.createElement("dialog"); let cerrado = false;
  el.className = `ci ${clase}`; el.setAttribute("aria-label", nombre); el.innerHTML = html; document.body.append(el);
  const cerrar = () => { if (cerrado) return; cerrado = true; if (el.open) el.close(); el.remove(); };
  el.addEventListener("click", (e) => { const k = e.target.closest("[data-ci]")?.dataset.ci; if (!k) return; cerrar(); if (k === "compartir") alCompartir(); alCerrar(); });
  el.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); alCerrar(); });
  el.showModal(); el.querySelector('[data-ci="seguir"]').focus({ preventScroll: true });
  return cerrar;
}
const botones = '<div class="ci-acts"><button type="button" class="sc-go" data-ci="seguir">Seguir</button><button type="button" class="bc-all" data-ci="compartir">Compartir</button></div>';

export function cierreSemana(r, { arte, rafi, ...acciones }) {
  return abrir("ci-semana", r.titulo, `<img class="ci-arte" src="${arte}" alt=""><div class="ci-in"><span class="ci-rafi">${rafi}</span><h2>${r.titulo}</h2>
    <dl>${r.filas.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join("")}</dl><p>${r.mejor || (r.completa ? "" : "Lo que hiciste ya suma.")}</p>${botones}</div>`, acciones);
}

export function cierreFase(f, ganada, acciones) {
  const sigue = FASES[f.n];
  return abrir(`ci-fase${ganada ? " ganada" : ""}`, `Cierre de la fase ${f.n}`, `<img class="ci-arte" src="${ganada ? f.arte : `assets/banners/fase-${sigue.n}.webp`}" alt=""><div class="ci-in">
    ${ganada ? `<span class="ci-jefe"><img src="${f.retrato}" alt=""></span><h2>Fase ${f.n} superada</h2><p>Le ganaste a ${f.jefe.nombre}. Ahora viene la fase ${sigue.n}, ${sigue.titulo}.</p>`
      : `<h2>Empieza la fase ${sigue.n}</h2><p>${sigue.titulo}. Tu avance hasta acá queda guardado y sigue sumando.</p>`}${ganada ? botones : botones.replace(/<button type="button" class="bc-all".*?<\/button>/, "")}</div>`, acciones);
}

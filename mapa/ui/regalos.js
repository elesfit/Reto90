/* Regalos del reto: uno por semana completa (1 a 12) y dos del podio. Son accesorios para Rafi:
   no dan puntos, no valen dinero y no cambian el ranking. La semana 13 no tiene: su cierre sigue siendo sorpresa.
   Este archivo no guarda nada: recibe el estado y avisa los cambios. */
import { PUESTOS, lugarChico, puestoSrc } from "./rafaga/puestos.js";
import { etapa, fija, vestirRafi } from "./rafaga/rafi.js";

export const REGALOS = Object.freeze([
  { n: 1, id: "vincha", nombre: "Vincha de toalla" }, { n: 2, id: "gorra", nombre: "Gorra de entrenar" },
  { n: 3, id: "lentes", nombre: "Lentes de correr" }, { n: 4, id: "cabezal", nombre: "Cabezal de boxeo" },
  { n: 5, id: "auriculares", nombre: "Auriculares" }, { n: 6, id: "gorro", nombre: "Gorro de lana" },
  { n: 7, id: "antiparras", nombre: "Antiparras" }, { n: 8, id: "casco", nombre: "Casco de ciclista" },
  { n: 9, id: "panuelo", nombre: "Pañuelo negro" }, { n: 10, id: "anteojos", nombre: "Anteojos retro" },
  { n: 11, id: "vikingo", nombre: "Casco vikingo" }, { n: 12, id: "astronauta", nombre: "Casco de astronauta" },
]);
export const DIAS_CORONA = 7;
export const PODIO = Object.freeze([
  { id: "laurel", nombre: "Laureles del podio", como: "Se gana al entrar al podio" },
  { id: "corona", nombre: "Corona del podio", como: `Se gana con ${DIAS_CORONA} días en el podio` },
]);
export const regaloDe = (n) => REGALOS.find((r) => r.n === n) || null;
export const cajaSrc = (abierta = false) => `assets/regalos/regalo-${abierta ? "abierto" : "cerrado"}.webp`;
const nombreDe = (id) => [...REGALOS, ...PODIO].find((r) => r.id === id)?.nombre || "";

/** Lo guardado, sin valores raros: Rafi solo usa lo que ya se ganó. */
export function leerRegalos(state) {
  const g = state?.regalos, lista = (x) => Array.isArray(x) ? x : [];
  const abiertos = REGALOS.map((r) => r.n).filter((n) => lista(g?.abiertos).includes(n));
  const podio = PODIO.map((p) => p.id).filter((id) => lista(g?.podio).includes(id));
  const dias = [...new Set(lista(g?.diasPodio).filter((d) => Number.isInteger(d) && d > 0 && d <= 90))].sort((a, b) => a - b);
  const mios = [...REGALOS.filter((r) => abiertos.includes(r.n)).map((r) => r.id), ...podio];
  return { abiertos, podio, diasPodio: dias, lugar: [1, 2, 3].includes(g?.lugar) ? g.lugar : null, puesto: mios.includes(g?.puesto) ? g.puesto : null };
}
/** `pct(n)` avance de la semana, `cerrada(n)` si ya no se puede completar. Un regalo abierto no se cierra más. */
export function estadoRegalos(state, pct, cerrada = () => false) {
  const { abiertos } = leerRegalos(state);
  return REGALOS.map((r) => ({ ...r, estado: abiertos.includes(r.n) ? "abierto" : pct(r.n) === 100 ? "listo" : cerrada(r.n) ? "pasado" : "cerrado" }));
}
export function abrirRegalo(state, n) {
  const g = leerRegalos(state); if (!regaloDe(n) || g.abiertos.includes(n)) return;
  state.regalos = { ...g, abiertos: [...g.abiertos, n].sort((a, b) => a - b) };
}
export function ponerPuesto(state, id) {
  const g = leerRegalos(state), mio = id === null || g.podio.includes(id) || g.abiertos.some((n) => regaloDe(n).id === id);
  if (!mio) return false; state.regalos = { ...g, puesto: id }; return true;
}
/** Avance traído de la cuenta a un celular nuevo: lo ya ganado queda abierto, sin repetir las aperturas. */
export function recuperarRegalos(state, pct) {
  if (!state.regalos) state.regalos = { ...leerRegalos(null), abiertos: REGALOS.map((r) => r.n).filter((n) => pct(n) === 100) };
}
/** Anota un día en el podio, según la tabla del servidor. Devuelve lo que se ganó recién, o nada. */
export function sumarPodio(state, dia) {
  const g = leerRegalos(state); if (!Number.isInteger(dia) || dia < 1 || dia > 90 || g.diasPodio.includes(dia)) return null;
  const diasPodio = [...g.diasPodio, dia].sort((a, b) => a - b);
  const gana = !g.podio.includes("laurel") ? "laurel" : diasPodio.length >= DIAS_CORONA && !g.podio.includes("corona") ? "corona" : null;
  state.regalos = { ...g, diasPodio, podio: gana ? [...g.podio, gana] : g.podio }; return gana;
}

/* ---------- Dibujos ---------- */
/** Accesorio encima de un Rafi chico. `nombre` es el dibujo: "chico-calma", "chico-dia-7"… */
export const encima = (id, nombre) => PUESTOS[id] ? `<img class="rg-puesto" src="${puestoSrc(id)}" alt="" decoding="async" style="${lugarChico(id, nombre)}">` : "";
/** Celda al final de la semana en Hoy. */
export function celda(n, { hechos, total, estado }) {
  const dice = { listo: "Listo para abrir", abierto: `Abierto: ${regaloDe(n)?.nombre}`, cerrado: `${hechos} de ${total} cosas hechas` }[estado];
  return `<button type="button" class="v2-regalo ${estado}" data-regalo="${n}" aria-label="Regalo de la semana ${n}. ${dice}">${estado === "listo" ? "¡Abrir!" : estado === "abierto" ? "Tuyo" : `${hechos}/${total}`}<span>${estado === "abierto" ? `<img src="${puestoSrc(regaloDe(n).id)}" alt="" decoding="async">` : `<img src="${cajaSrc()}" alt="" decoding="async">`}</span></button>`;
}

const sinVentana = () => typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal;
function ventana(clase, nombre, html) {
  const el = document.createElement("dialog"); el.className = clase; el.setAttribute("aria-label", nombre); el.innerHTML = html;
  document.body.append(el); return el;
}
/** Rafi con fuego propio y un accesorio puesto. Devuelve cómo apagarlo. */
function rafiCon(caja, id, racha) {
  const vivo = globalThis.mountRafaga?.(caja, { dias: etapa(Math.max(21, racha)), puesto: id });
  if (!vivo) caja.innerHTML = `<img src="${fija(Math.max(21, racha))}" alt="">`;
  return () => vivo?.destroy();
}
function papelitos(caja) {
  const color = ["#E6454D", "#fff", "#FF5A3C", "#8C8C8C"];
  for (let i = 0; i < 30; i++) {
    const p = document.createElement("i"), a = -Math.PI / 2 + (i / 29 - .5) * 2.7, d = 120 + (i * 41 % 100), x = Math.cos(a) * d, y = Math.sin(a) * d; p.style.background = color[i % 4]; caja.append(p);
    p.animate([{ transform: "translate(0,0) rotate(0) scale(.4)", opacity: 0 }, { opacity: 1, offset: .12 }, { transform: `translate(${x}px,${y}px) rotate(${i * 50}deg)`, opacity: 1, offset: .5, easing: "ease-in" }, { transform: `translate(${x * 1.2}px,${y + 260}px) rotate(${i * 130}deg)`, opacity: 0 }], { duration: 1900 + (i * 53 % 700), easing: "cubic-bezier(.12,.7,.3,1)", fill: "both" });
  }
}

/** La apertura: la caja se sacude, salta la tapa y Rafi aparece con lo que salió. `null` si no hay ventanas nativas. */
export function aperturaRegalo({ id, titulo, bajada, caja = true, puesto = 1, racha = 7, alAbrir, alUsar, alCerrar }) {
  if (sinVentana()) return null;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches; let abierto = false, cerrado = false, apagar = null;
  const el = ventana(`rg-ap${caja ? "" : " podio"}`, titulo, `<div class="rg-in"><h2>${titulo}</h2><p class="rg-sub" aria-live="polite">${bajada}</p>
    <div class="rg-esc"><i class="rg-rayos"></i><i class="rg-luz"></i>${caja ? `<button type="button" class="rg-caja" aria-label="Abrir el regalo"><img src="${cajaSrc()}" alt=""><img class="rg-a" src="${cajaSrc(true)}" alt=""></button>` : `<div class="rg-pedestal"><img src="assets/podio/podio-${puesto}.webp" alt=""><b>${puesto}º</b></div>`}<div class="rg-rafi" hidden></div><span class="rg-papel" aria-hidden="true"></span></div>
    <div class="rg-acts"><button type="button" class="sc-go" data-rg="abrir">${caja ? "Abrir el regalo" : "Ver mi premio"}</button></div></div><button type="button" class="cf-x" data-rg="cerrar" aria-label="Cerrar">×</button>`);
  const q = (s) => el.querySelector(s), espera = [];
  const cerrar = () => { if (cerrado) return; cerrado = true; espera.forEach(clearTimeout); apagar?.(); if (el.open) el.close(); el.remove(); };
  function abrir() {
    if (abierto) return; abierto = true;
    // Se guarda en el toque: si la app se cierra en medio de la animación, no se pierde.
    alAbrir(); el.classList.add("abriendo"); q(".rg-acts").innerHTML = "";
    espera.push(setTimeout(() => { el.classList.add("salta"); if (!quieto) papelitos(q(".rg-papel")); }, quieto || !caja ? 0 : 700), setTimeout(mostrar, quieto ? 0 : caja ? 1150 : 250));
  }
  function mostrar() {
    if (cerrado) return; el.classList.add("abierto"); const r = q(".rg-rafi"); r.hidden = false; apagar = rafiCon(r, id, racha);
    q("h2").textContent = caja ? nombreDe(id) : titulo; q(".rg-sub").textContent = caja ? "Para Rafi. ¿Se lo ponés?" : `${bajada}. Posición provisional: puede cambiar después de la revisión final.`;
    q(".rg-acts").innerHTML = '<button type="button" class="sc-go" data-rg="usar">Ponérselo</button><button type="button" class="bc-all" data-rg="cerrar">Ahora no</button>';
    q('[data-rg="usar"]').focus({ preventScroll: true });
  }
  el.addEventListener("click", (e) => { const k = e.target.closest(".rg-caja") ? "abrir" : e.target.closest("[data-rg]")?.dataset.rg; if (k === "abrir") abrir(); else if (k) { cerrar(); if (k === "usar") alUsar(); alCerrar(); } });
  el.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); alCerrar(); });
  el.showModal(); q('[data-rg="abrir"]').focus({ preventScroll: true }); return cerrar;
}

/** Lo que falta para abrir el regalo de una semana. Los textos de `faltan` son de la app. */
export function avisoRegalo({ n, estado, hechos, total, faltan, alIr, alVer }) {
  if (sinVentana()) return null;
  const pasado = estado === "pasado";
  const el = ventana("rg-aviso", `Regalo de la semana ${n}`, `<div class="rg-hoja"><img src="${cajaSrc()}" alt=""${pasado ? ' class="gris"' : ""}><h2>Regalo de la semana ${n}</h2>
    <p>${pasado ? "Esa semana ya cerró y el regalo quedó guardado. Las que vienen traen el suyo." : "Es un accesorio para Rafi. Se abre cuando completás la semana."}</p>
    ${pasado ? "" : `<div class="rg-av" role="img" aria-label="${hechos} de ${total} cosas hechas"><i style="width:${Math.round(hechos / total * 100)}%"></i></div><ul>${faltan.map((t) => `<li>${t}</li>`).join("")}</ul>`}
    <button type="button" class="btn" data-rg="${pasado ? "cerrar" : "ir"}">${pasado ? "Entendido" : "Ver mi semana"}</button><button type="button" class="btn-text" data-rg="ver">Ver todos los regalos</button></div>`);
  const cerrar = () => { if (el.open) el.close(); el.remove(); };
  el.addEventListener("click", (e) => { const k = e.target === el ? "cerrar" : e.target.closest("[data-rg]")?.dataset.rg; if (!k) return; cerrar(); if (k === "ir") alIr(); else if (k === "ver") alVer(); });
  el.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); }); el.showModal(); return cerrar;
}

/** Todos los regalos: se prueban tocándolos y queda puesto el último. */
export function ropero({ lista, leer, racha, alCambiar, alAbrir }) {
  if (sinVentana()) return null;
  let apagar = null;
  const el = ventana("cf-elegir rg-ropero", "Regalos de Rafi", `<div class="cf-hoja"><header><h2>Regalos de Rafi</h2><button type="button" class="cf-x" data-listo aria-label="Cerrar">×</button></header><div class="rg-prueba"><div class="rg-rafi"></div></div><p class="cf-nota" role="status"></p><div class="rg-todos"></div><div class="cf-fijo"><button type="button" class="btn" data-listo>Listo</button></div></div>`);
  const nota = (t) => { el.querySelector(".cf-nota").textContent = t; };
  const opcion = (id, nombre, pie, tengo, listo, extra) => `<button type="button" ${extra} class="${tengo ? "mio" : listo ? "listo" : "falta"}" aria-pressed="${leer().puesto === id}" aria-label="${tengo ? nombre : listo ? `${pie}: listo para abrir` : `${pie}: cerrado`}"><span><img src="${tengo ? puestoSrc(id) : cajaSrc()}" alt="" loading="lazy" decoding="async"></span><small>${tengo ? nombre : listo ? "¡Abrir!" : pie}</small></button>`;
  function pintar() {
    const g = leer(); apagar?.(); const caja = el.querySelector(".rg-prueba .rg-rafi"); caja.replaceChildren(); apagar = rafiCon(caja, g.puesto, racha);
    const van = g.abiertos.length + g.podio.length; nota(g.puesto ? `Lleva puesto: ${nombreDe(g.puesto)}` : van ? "Tocá uno para ponérselo." : "El primero sale al completar una semana.");
    el.querySelector(".rg-todos").innerHTML = `<h3>De cada semana <small>${g.abiertos.length} de ${REGALOS.length}</small></h3><div>${lista().map((r) => opcion(r.id, r.nombre, `Semana ${r.n}`, r.estado === "abierto", r.estado === "listo", `data-n="${r.n}" data-id="${r.id}"`)).join("")}</div>
      <h3>Del podio <small>${g.podio.length} de ${PODIO.length}</small></h3><div>${PODIO.map((p) => opcion(p.id, p.nombre, p.id === "laurel" ? "Entrar al podio" : `${DIAS_CORONA} días ahí`, g.podio.includes(p.id), false, `data-id="${p.id}"`)).join("")}</div>`;
  }
  const cerrar = () => { apagar?.(); if (el.open) el.close(); el.remove(); };
  el.addEventListener("click", (e) => {
    if (e.target === el || e.target.closest("[data-listo]")) return cerrar();
    const b = e.target.closest("[data-id]"); if (!b) return; const { id, n } = b.dataset;
    if (b.classList.contains("listo")) { cerrar(); alAbrir(+n); return; }
    if (b.classList.contains("falta")) return nota(n ? `Se abre al completar la semana ${n}.` : `${PODIO.find((p) => p.id === id).como}.`);
    const tope = el.scrollTop; alCambiar(leer().puesto === id ? null : id); pintar(); el.scrollTop = tope; el.querySelector(`[data-id="${id}"]`).focus({ preventScroll: true });
  });
  el.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); }); pintar(); el.showModal(); return cerrar;
}
/** Arriba de la tabla, mientras estás en el podio. */
export function tiraPodio({ lugar, podio, diasPodio }) {
  if (!lugar) return ""; const n = diasPodio.length;
  return `<button type="button" class="rg-tira" data-ropero><img src="${puestoSrc(podio.includes("corona") ? "corona" : "laurel")}" alt="" width="46" height="40"><span><b>Estás en el podio</b><small>${podio.includes("corona") ? `${n} días entre los tres primeros` : `${n} de ${DIAS_CORONA} días para la corona`}</small></span><i class="rg-dias" aria-hidden="true">${Array.from({ length: DIAS_CORONA }, (_, i) => `<u class="${i < n ? "on" : ""}"></u>`).join("")}</i></button>`;
}
export const vestir = (state) => vestirRafi(leerRegalos(state).puesto);

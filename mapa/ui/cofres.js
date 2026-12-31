/* Cofres de racha y premios del perfil. Se ganan con la mejor racha, no dan puntos
   ni cambian el ranking. Este archivo no guarda nada: recibe el estado y avisa los cambios. */
export const COFRES = Object.freeze([
  { dias: 7, titulo: "Constante", marco: "Marco de piedra", fondo: "Fondo de la fase 1" },
  { dias: 30, titulo: "Imparable", marco: "Marco rojo con puntas", fondo: "Fondo de la fase 2", brillo: true },
  { dias: 60, titulo: "De acero", marco: "Marco de rubíes", fondo: "Fondo de la fase 3", chispas: true },
  { dias: 90, titulo: "Leyenda", marco: "Marco con corona", fondo: "Fondo de la fase 4", brillo: true, chispas: true },
]);
const PIEZAS = ["marco", "fondo", "titulo"];
const cofreDe = (dias) => COFRES.find((c) => c.dias === dias) || null;
/** Color de la luz de cada cofre. */
const LUZ = { 7: ["230,69,77", "#E6454D", "#A13036"], 30: ["255,74,58", "#FF5A3C", "#E6454D"], 60: ["166,84,255", "#A654FF", "#E15BD0"], 90: ["255,190,70", "#FFBE46", "#FFE7A8"] };
const medallaSrc = (dias) => `assets/medallas/medalla-${dias}.webp`;
export const cofreSrc = (dias, abierto) => `assets/cards/cofre-${dias}-${abierto ? "abierto" : "cerrado"}.webp`;
const marcoSrc = (dias) => `assets/cards/marco-${dias}.webp`;
const fondoSrc = (dias) => `assets/banners/fase-${COFRES.indexOf(cofreDe(dias)) + 1}.webp`;

/** Lo guardado, sin valores raros: una pieza solo se usa si su cofre está abierto. */
export function leerCofres(state) {
  const g = state?.cofres, abiertos = COFRES.map((c) => c.dias).filter((d) => Array.isArray(g?.abiertos) && g.abiertos.includes(d));
  return { abiertos, ...Object.fromEntries(PIEZAS.map((p) => [p, abiertos.includes(g?.[p]) ? g[p] : null])), ...(g?.porMandar ? { porMandar: true } : {}) };
}
/** Un cofre abierto no se cierra más; el que se alcanzó con la mejor racha espera a que lo abran. */
export function estadoCofres(state, mejor) {
  const { abiertos } = leerCofres(state);
  return COFRES.map((c) => ({ ...c, estado: abiertos.includes(c.dias) ? "abierto" : mejor >= c.dias ? "listo" : "cerrado" }));
}
export function abrirCofre(state, dias) {
  const g = leerCofres(state); if (!cofreDe(dias) || g.abiertos.includes(dias)) return;
  state.cofres = { ...g, abiertos: [...g.abiertos, dias].sort((a, b) => a - b) };
}
export function usarPieza(state, pieza, dias) {
  const g = leerCofres(state); if (!PIEZAS.includes(pieza) || (dias !== null && !g.abiertos.includes(dias))) return false;
  state.cofres = { ...g, [pieza]: dias, porMandar: true }; return true;
}
export const piezas = (state) => { const g = leerCofres(state); return Object.fromEntries(PIEZAS.map((p) => [p, g[p]])); };
export const iguales = (a, b) => PIEZAS.every((p) => (a?.[p] ?? null) === (b?.[p] ?? null));
/**
 * Al entrar: lo elegido en este celular y todavía no confirmado se manda (devuelve true).
 * Si no hay nada pendiente vale lo de la cuenta, así dos celulares quedan iguales.
 */
export function emparejarPremios(state, cuenta) {
  const g = leerCofres(state), mias = piezas(state);
  if (iguales(mias, cuenta)) { if (g.porMandar) premiosEnCuenta(state); return false; }
  if (g.porMandar) return true;
  // Elegidos antes de que esto existiera: la cuenta nunca recibió nada.
  if (!cuenta) { state.cofres = { ...g, porMandar: true }; return true; }
  // Lo que la cuenta tiene ya fue comprobado: su cofre también queda abierto en este celular.
  const suyas = PIEZAS.map((p) => cuenta[p]).filter((d) => cofreDe(d));
  state.cofres = { abiertos: [...new Set([...g.abiertos, ...suyas])].sort((a, b) => a - b), ...Object.fromEntries(PIEZAS.map((p) => [p, cofreDe(cuenta[p]) ? cuenta[p] : null])) };
  return false;
}
/** El servidor guardó todo lo elegido: ya no queda nada por mandar. */
export function premiosEnCuenta(state) { const { porMandar, ...g } = leerCofres(state); state.cofres = g; }
/** Avance traído de la cuenta a un celular nuevo: los cofres ya ganados quedan abiertos, sin repetir la ceremonia. */
export function recuperarCofres(state, mejor) {
  if (!state.cofres) state.cofres = { ...leerCofres(null), abiertos: COFRES.map((c) => c.dias).filter((d) => mejor >= d) };
}
/** Avance de la barra: cada cofre está a la misma distancia del siguiente. */
export function avanceCofres(mejor) {
  let k = -1; for (const c of COFRES) if (mejor >= c.dias) k++;
  if (k < 0) return 0; if (k === COFRES.length - 1) return 100;
  return Math.round((k + (mejor - COFRES[k].dias) / (COFRES[k + 1].dias - COFRES[k].dias)) / (COFRES.length - 1) * 100);
}

/* ---------- Cómo se ven los premios ---------- */
const chispas = (n) => `<span class="cf-chispas" aria-hidden="true">${"<i></i>".repeat(n)}</span>`;
/** La cara va detrás del marco. `cara` es HTML propio de la app, nunca texto de la persona. */
export function retrato(cara, dias) {
  const c = cofreDe(dias); if (!c) return cara;
  return `<span class="cf-retrato"><span class="cf-cara">${cara}</span><img class="cf-marco" src="${marcoSrc(dias)}" alt="" decoding="async">${c.brillo ? `<i class="cf-brillo" style="--marco:url(${new URL(`../${marcoSrc(dias)}`, import.meta.url).href})"></i>` : ""}</span>`;
}
export function fondo(dias) {
  const c = cofreDe(dias); if (!c) return "";
  return `<span class="cf-fondo" aria-hidden="true"><img src="${fondoSrc(dias)}" alt="" decoding="async">${c.chispas ? chispas(8) : ""}</span>`;
}
export const titulo = (dias) => cofreDe(dias) ? `<span class="cf-titulo t${dias}">${cofreDe(dias).titulo}</span>` : "";
export const nombreTitulo = (dias) => cofreDe(dias)?.titulo || "";
const pistaDe = (dias) => `Se gana a los ${dias} días de racha`;

/** Fila de Mi racha. */
export function pista(state, mejor) {
  return estadoCofres(state, mejor).map(({ dias, estado }) => `<button type="button" class="rk-r cf-${estado}" data-cofre="${dias}" aria-label="Cofre de ${dias} días. ${{ abierto: "Abierto. Ver lo que ganaste", listo: "Listo para abrir", cerrado: pistaDe(dias) }[estado]}"><span class="rk-chest"><img src="${cofreSrc(dias, estado === "abierto")}" alt="" decoding="async"></span><small>${dias} días</small>${estado === "listo" ? "<em>Abrir</em>" : ""}</button>`).join("");
}

function ventana(clase, nombre) {
  const el = document.createElement("dialog"); el.className = clase; el.setAttribute("aria-label", nombre);
  document.body.append(el); return el;
}

/* ---------- Abrir el cofre ---------- */
/** Devuelve la función que lo cierra, o null si el celular no tiene ventanas nativas. */
export function ceremonia({ dias, alAbrir, alUsar, alCompartir, alCerrar }) {
  const c = cofreDe(dias);
  if (!c || typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return null;
  const el = ventana("cf-cer", `Cofre de ${dias} días de racha`), quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let abierto = false, cerrado = false;
  el.style.setProperty("--cf-luz", LUZ[dias][0]);
  const rafi = (cara) => `ui/rafi/fijas/cara-${cara}.webp`;
  el.innerHTML = `<div class="cf-in"><h2>${dias} días de racha</h2><p class="cf-sub" aria-live="polite">Ganaste este cofre. Tocalo para abrirlo</p>
    <button type="button" class="cf-caja" aria-label="Abrir el cofre"><i class="cf-rayos"></i><i class="cf-luz"></i><i class="cf-onda"></i>
      <span class="cf-dibujo"><img src="${cofreSrc(dias, false)}" alt=""><img class="cf-a" src="${cofreSrc(dias, true)}" alt=""></span><img class="cf-medalla" src="${medallaSrc(dias)}" alt="" hidden><img class="cf-rafi" src="${rafi("sorpresa")}" alt=""><span class="cf-polvo"></span></button>
    <ul class="cf-piezas" hidden><li><span class="cf-p-marco"><img src="${marcoSrc(dias)}" alt=""></span>${c.marco}</li><li><span class="cf-p-fondo"><img src="${fondoSrc(dias)}" alt=""></span>${c.fondo}</li><li><span class="cf-p-titulo">${titulo(dias)}</span>Título para tu perfil</li></ul>
    <div class="cf-acts"><button type="button" class="sc-go" data-cf="abrir">Abrir el cofre</button></div></div>`;
  const q = (s) => el.querySelector(s), acts = q(".cf-acts");
  const cerrar = () => { if (cerrado) return; cerrado = true; if (el.open) el.close(); el.remove(); };
  const salir = (hacer) => { cerrar(); alCerrar(); hacer?.(); };
  function abrir() {
    if (abierto) return; abierto = true;
    // Se guarda en el toque: si la app se cierra en medio de la animación, no se pierde.
    alAbrir(); el.classList.add("abriendo"); q(".cf-caja").disabled = true; acts.innerHTML = "";
    if (!quieto) {
      const polvo = q(".cf-polvo"), COLOR = [LUZ[dias][1], LUZ[dias][2], "#fff"];
      for (let i = 0; i < 26; i++) {
        const n = document.createElement("i"), a = -Math.PI / 2 + (i / 25 - .5) * 2.5, d = 110 + (i * 37 % 90), x = Math.cos(a) * d, y = Math.sin(a) * d;
        n.style.background = COLOR[i % 3]; polvo.append(n);
        n.animate([{ transform: "translate(0,0) scale(.4)", opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(${x}px,${y}px) scale(1)`, opacity: 1, offset: .55, easing: "ease-in" }, { transform: `translate(${x * 1.15}px,${y + 130}px) scale(.6)`, opacity: 0 }], { duration: 1300 + (i * 53 % 500), delay: 480, easing: "cubic-bezier(.12,.7,.3,1)", fill: "backwards" });
      }
    }
    setTimeout(mostrar, quieto ? 0 : 1050);
  }
  function mostrar() {
    if (cerrado) return;
    el.classList.add("abierto"); q(".cf-medalla").hidden = false; q(".cf-rafi").src = "assets/rafi/celebra.webp"; q(".cf-sub").textContent = "Esto ya es tuyo, aunque se corte la racha"; q(".cf-piezas").hidden = false;
    acts.innerHTML = `<button type="button" class="sc-go" data-cf="usar">Usar ahora</button><button type="button" class="sc-go bc-next" data-cf="despues">Después</button><button type="button" class="bc-all" data-cf="compartir">Compartir</button>`;
    q('[data-cf="usar"]').focus({ preventScroll: true });
  }
  el.addEventListener("click", (e) => {
    const k = e.target.closest(".cf-caja") ? "abrir" : e.target.closest("[data-cf]")?.dataset.cf;
    if (k === "abrir") abrir(); else if (k === "usar") { alUsar(); salir(); } else if (k === "despues" || k === "cerrar") salir(); else if (k === "compartir") { cerrar(); alCompartir(); alCerrar(); }
  });
  const x = document.createElement("button"); x.type = "button"; x.className = "cf-x"; x.dataset.cf = "cerrar"; x.setAttribute("aria-label", "Cerrar"); x.textContent = "×"; el.append(x);
  el.addEventListener("cancel", (e) => { e.preventDefault(); salir(); });
  el.showModal(); q('[data-cf="abrir"]').focus({ preventScroll: true });
  return cerrar;
}

/* ---------- Elegir marco, fondo y título ---------- */
const CANDADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
export function elegirPremios({ leer, cara, nombre, alCambiar, aviso = async () => "Por ahora solo lo ves vos.", alCerrar = () => {} }) {
  if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return null;
  const el = ventana("cf-elegir", "Marco, fondo y título"); let cerrado = false;
  el.innerHTML = `<div class="cf-hoja"><header><h2>Marco, fondo y título</h2><button type="button" class="cf-x" data-listo aria-label="Cerrar">×</button></header>
    <div class="cf-vista"></div><p class="cf-nota" role="status"></p><div class="cf-filas"></div><div class="cf-fijo"><button type="button" class="btn" data-listo>Listo</button></div></div>`;
  const grupo = (pieza, nom, sin, dibujo) => { const g = leer();
    return `<section><h3>${nom}</h3><div class="cf-ops" role="group" aria-label="${nom}"><button type="button" data-pieza="${pieza}" data-dias="" aria-pressed="${g[pieza] === null}"><span class="cf-op cf-sin"></span>${sin}</button>${COFRES.map((c) => { const si = g.abiertos.includes(c.dias);
      return `<button type="button" data-pieza="${pieza}" data-dias="${c.dias}" aria-pressed="${g[pieza] === c.dias}" ${si ? "" : 'aria-disabled="true"'} aria-label="${c[pieza]}. ${si ? "" : pistaDe(c.dias)}"><span class="cf-op">${dibujo(c)}${si ? "" : `<i>${CANDADO}</i>`}</span>${c.dias} días</button>`; }).join("")}</div></section>`; };
  function pintar() {
    const g = leer(), n = document.createElement("h4"); n.textContent = nombre;
    el.querySelector(".cf-vista").innerHTML = `${fondo(g.fondo)}<div class="cf-quien">${retrato(cara, g.marco)}</div>${titulo(g.titulo)}`;
    el.querySelector(".cf-quien").after(n); el.classList.toggle("con-fondo", g.fondo !== null);
    // Se conserva el lugar de cada fila al volver a dibujar.
    const lugares = [...el.querySelectorAll(".cf-ops")].map((x) => x.scrollLeft);
    el.querySelector(".cf-filas").innerHTML = grupo("marco", "Marco", "Sin marco", (c) => `<img src="${marcoSrc(c.dias)}" alt="">`) + grupo("fondo", "Fondo", "Sin fondo", (c) => `<img class="f" src="${fondoSrc(c.dias)}" alt="">`) + grupo("titulo", "Título", "Sin título", (c) => `<b>${c.titulo}</b>`);
    el.querySelectorAll(".cf-ops").forEach((x, i) => { x.scrollLeft = lugares[i] || 0; });
  }
  const nota = (t) => { el.querySelector(".cf-nota").textContent = t; };
  // Quién lo ve se pregunta después de guardar. Con toques seguidos vale la última respuesta.
  let turno = 0; const avisar = async () => { const t = ++turno, texto = await aviso(); if (!cerrado && t === turno) nota(texto); };
  const cerrar = () => { if (cerrado) return; cerrado = true; if (el.open) el.close(); el.remove(); alCerrar(); };
  el.addEventListener("click", (e) => {
    if (e.target === el || e.target.closest("[data-listo]")) return cerrar();
    const b = e.target.closest("[data-pieza]"); if (!b) return;
    const { pieza } = b.dataset, dias = b.dataset.dias ? +b.dataset.dias : null;
    if (b.getAttribute("aria-disabled") === "true") return nota(`${pistaDe(dias)}.`);
    alCambiar(pieza, dias); pintar(); avisar();
    el.querySelector(`[data-pieza="${pieza}"][data-dias="${dias ?? ""}"]`)?.focus({ preventScroll: true });
  });
  el.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  pintar(); void avisar(); el.showModal();
  return cerrar;
}

/* Bandeja de reacciones: mantener apretado, deslizar y soltar. También se puede
   abrir con el botón de al lado y elegir con un toque o con el teclado. */
import { montarReaccion } from "./reacciones.js";

const LADO = 92, ESPERA = 300;
const PESO = [1.75, 1, .86, .78, .74, .72], SUBE = [10, 8, 3];
const vibrar = (n) => { try { navigator.vibrate?.(n); } catch { /* sin vibración */ } };

/** `onPick(barra, tipo, desde)` recibe el lugar de la figura elegida para que vuele al botón. */
export function bandejaDeReacciones({ root, tipos, onPick }) {
  const N = tipos.length, fin = new AbortController(), on = (el, ev, fn, o = {}) => el.addEventListener(ev, fn, { ...o, signal: fin.signal });
  let ab = null, dedo = null, reloj = 0, encima = null, saltear = false;

  function abrir(barra, { mia = null, teclado = false } = {}) {
    cerrar();
    const tarjeta = barra.closest(".cm-post,.cm-msg") || barra, t = tarjeta.getBoundingClientRect(), b = barra.getBoundingClientRect();
    const ancho = Math.min(t.width - 24, 420), el = document.createElement("div");
    el.className = "cm-tray"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "Reacciones");
    el.style.width = `${ancho}px`; el.style.left = `${Math.max(t.left + 12, Math.min(b.left, t.right - 12 - ancho)) - b.left}px`;
    el.innerHTML = '<div class="cm-tray-bg"></div>' + tipos.map(([k, n], i) => `<button type="button" class="cm-rxb" data-kind="${k}" data-i="${i}" style="--i:${i}" aria-label="${n}" aria-pressed="${mia === k}"><span></span></button>`).join("") + '<div class="cm-tray-n" aria-hidden="true"></div>';
    barra.append(el); barra.closest(".cm-post,.cm-msg")?.classList.add("eligiendo");
    const r = [...el.querySelectorAll(".cm-rxb")];
    ab = { barra, el, r, ancho, i: -1, bucle: 0, m: r.map((x, i) => { const m = montarReaccion(x.firstElementChild, tipos[i][0], { automatico: false }); m.reposo(); return m; }) };
    barra.querySelector('[data-act="pick"]')?.setAttribute("aria-expanded", "true");
    r.forEach((x) => { x.style.transition = "none"; }); acomodar(); el.offsetWidth; r.forEach((x) => { x.style.transition = ""; });
    vibrar(12); if (teclado) r[0].focus({ preventScroll: true });
  }
  function cerrar() {
    if (!ab) return; const a = ab; ab = null; encima = null; clearInterval(a.bucle);
    a.barra.querySelector('[data-act="pick"]')?.setAttribute("aria-expanded", "false"); a.barra.closest(".cm-post,.cm-msg")?.classList.remove("eligiendo");
    a.el.classList.add("cierra"); setTimeout(() => { a.m.forEach((m) => m.destroy()); a.el.remove(); }, 150);
  }
  // La que está bajo el dedo crece y las demás le hacen lugar sin cambiar el ancho.
  function acomodar() {
    const { r, i: sel, ancho, el } = ab, peso = r.map((_, i) => (sel < 0 ? 1 : PESO[Math.abs(i - sel)])), suma = peso.reduce((a, b) => a + b); let x = 8;
    r.forEach((b, i) => {
      const dist = Math.abs(i - sel), w = (ancho - 16) * peso[i] / suma, lado = Math.min(w - 4, i === sel ? 96 : 52), c = x + w / 2; x += w;
      b.style.transform = `translate(${c - LADO / 2}px,${sel < 0 ? -(54 - lado) / 2 : -(SUBE[dist] || 0)}px) scale(${lado / LADO})`;
      if (i === sel) { const n = el.querySelector(".cm-tray-n"); n.textContent = tipos[i][1]; const m = n.offsetWidth / 2; n.style.transform = `translateX(${Math.max(4, Math.min(ancho - 2 * m - 4, c - m))}px)`; }
    });
    el.classList.toggle("usando", sel >= 0);
  }
  function marcar(i) {
    if (!ab || ab.i === i) return;
    ab.m[ab.i]?.reposo(); ab.i = i; clearInterval(ab.bucle); acomodar(); if (i < 0) return;
    const m = ab.m[i]; m.encima(); m.elegida(); ab.bucle = setInterval(m.elegida, 1500); vibrar(7);
  }
  function cual(x, y) {
    const b = ab.el.getBoundingClientRect(), c = ab.barra.getBoundingClientRect();
    if (y < b.top - 90 || y > c.bottom + 45 || x < b.left - 14 || x > b.right + 14) return -1;
    return Math.max(0, Math.min(N - 1, Math.floor((x - b.left - 8) / ((b.width - 16) / N))));
  }
  function soltar() {
    if (!ab || ab.i < 0) return;
    const { barra, i, r } = ab, desde = r[i].getBoundingClientRect(); cerrar(); onPick(barra, tipos[i][0], desde);
  }

  // Mantener apretado el botón principal.
  const quitarDedo = () => { clearTimeout(reloj); dedo?.b.classList.remove("prep"); dedo = null; };
  on(root, "pointerdown", (e) => {
    const b = e.target.closest("[data-hold]"); saltear = false; if (!b || b.disabled || e.button) return;
    quitarDedo(); dedo = { b, id: e.pointerId, x: e.clientX, y: e.clientY, abierta: false, movio: false }; b.classList.add("prep");
    reloj = setTimeout(() => {
      if (!dedo || !b.isConnected) return; dedo.abierta = saltear = true; try { b.setPointerCapture(dedo.id); } catch { /* ya se soltó */ }
      const mia = b.dataset.mine || null; abrir(b.closest(".cm-react"), { mia });
    }, ESPERA);
  });
  on(document, "pointermove", (e) => {
    if (dedo && e.pointerId === dedo.id) {
      const d = Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y);
      if (!dedo.abierta) { if (d > 12) quitarDedo(); return; }
      if (d > 10) dedo.movio = true; if (dedo.movio && ab) marcar(cual(e.clientX, e.clientY)); return;
    }
    if (ab && (encima === e.pointerId || (e.pointerType === "mouse" && !e.buttons))) marcar(encima === null && !e.target.closest?.(".cm-tray") ? -1 : cual(e.clientX, e.clientY));
  });
  on(document, "pointerup", (e) => {
    if (dedo && e.pointerId === dedo.id) { const { abierta } = dedo; quitarDedo(); if (abierta) soltar(); return; }
    if (encima === e.pointerId) { encima = null; soltar(); }
  });
  on(document, "pointercancel", (e) => { if (dedo?.id === e.pointerId) { const { abierta } = dedo; quitarDedo(); if (abierta) cerrar(); } else if (encima === e.pointerId) { encima = null; marcar(-1); } });
  // Bandeja abierta sin apretar: se toca o se desliza encima; afuera se cierra.
  on(document, "pointerdown", (e) => {
    if (!ab || e.target.closest("[data-hold],[data-act=pick]")) return;
    if (e.target.closest(".cm-tray")) { encima = e.pointerId; marcar(cual(e.clientX, e.clientY)); } else cerrar();
  });
  on(root, "contextmenu", (e) => { if (e.target.closest("[data-hold],.cm-tray")) e.preventDefault(); });
  on(root, "focusin", (e) => { const b = e.target.closest(".cm-rxb"); if (ab && b?.matches(":focus-visible")) marcar(+b.dataset.i); });
  on(document, "keydown", (e) => {
    if (!ab) return; const { barra } = ab, d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === "Escape") { cerrar(); barra.querySelector('[data-act="pick"]')?.focus({ preventScroll: true }); }
    if (d) { e.preventDefault(); ab.r[(Math.max(0, ab.i) + d + N) % N].focus({ preventScroll: true }); }
  });
  on(document, "scroll", () => { if (ab && encima === null && !dedo?.abierta) cerrar(); }, { passive: true, capture: true });

  return {
    abrir, cerrar, abiertaEn: (barra) => ab?.barra === barra,
    /** Con la bandeja abierta el dedo elige y la página no se desplaza. Se llama después de dibujar. */
    preparar(zona) { zona.querySelectorAll("[data-hold]").forEach((b) => b.addEventListener("touchmove", (e) => { if (dedo?.abierta && e.cancelable) e.preventDefault(); }, { passive: false })); if (ab && !ab.barra.isConnected) cerrar(); },
    /** El toque que termina el «mantener apretado» no cuenta como reacción. */
    consumir() { const s = saltear; saltear = false; return s; },
    /** Lectores de pantalla y teclado activan con un clic sin puntero. */
    clic(boton) { if (!ab || !ab.el.contains(boton)) return false; marcar(+boton.dataset.i); soltar(); return true; },
    destruir() { quitarDedo(); cerrar(); fin.abort(); },
  };
}

/** Lleva la figura en arco desde la bandeja hasta el botón y avisa al llegar. */
export function volarReaccion(tipo, desde, icono, alLlegar) {
  if (!desde || !icono || matchMedia("(prefers-reduced-motion: reduce)").matches || !icono.animate) { alLlegar(); return; }
  const h = icono.getBoundingClientRect(), v = document.createElement("div"); v.className = "cm-vuela"; v.setAttribute("aria-hidden", "true");
  v.style.width = v.style.height = `${desde.width}px`; document.body.append(v); const m = montarReaccion(v, tipo, { automatico: false });
  const x0 = desde.left, y0 = desde.top, x1 = h.left + h.width / 2 - desde.width / 2, y1 = h.top + h.height / 2 - desde.height / 2, s = h.width / desde.width;
  icono.style.visibility = "hidden";
  v.animate([{ transform: `translate(${x0}px,${y0}px)`, easing: "ease-out" }, { offset: .4, transform: `translate(${(x0 * 2 + x1) / 3}px,${y0 - 46}px) scale(1.12)`, easing: "ease-in" }, { transform: `translate(${x1}px,${y1}px) scale(${s})` }], { duration: 430, fill: "forwards" })
    .finished.catch(() => {}).then(() => { m.destroy(); v.remove(); icono.style.visibility = ""; alLlegar(); });
}

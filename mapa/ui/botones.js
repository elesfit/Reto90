// Botones con respuesta: corazón con chispas, guardar que termina en tilde, número que rueda
// y mantener apretado para confirmar. Con «reducir movimiento» todo funciona igual, sin animar.
const calma = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export const CHISPAS = Array.from({ length: 8 }, (_, k) => `<i class="chispa" style="--x:${Math.round(25 * Math.cos(k * 0.785))}px;--y:${Math.round(25 * Math.sin(k * 0.785))}px"></i>`).join("");
export function chispear(boton) {
  boton.classList.remove("chispea"); void boton.offsetWidth; boton.classList.add("chispea");
  setTimeout(() => boton.classList.remove("chispea"), 700);
}

/** Mientras guarda, el botón se achica y gira; al confirmar se abre y muestra la tilde. */
export function completar(boton) {
  if (!boton) return { hecho: async () => {}, falla() {} };
  const ancho = boton.offsetWidth, alto = boton.offsetHeight, quieto = calma();
  if (!quieto) { boton.style.width = `${ancho}px`; void boton.offsetWidth; boton.style.width = `${alto}px`; }
  boton.dataset.estado = "guardando"; boton.setAttribute("aria-busy", "true");
  const limpiar = () => { delete boton.dataset.estado; boton.style.width = ""; boton.removeAttribute("aria-busy"); };
  return {
    async hecho() {
      if (!quieto) boton.style.width = `${ancho}px`;
      boton.dataset.estado = "hecho"; boton.removeAttribute("aria-busy");
      await espera(quieto ? 250 : 720); setTimeout(limpiar, 400);
    },
    falla: limpiar,
  };
}

/** La marca que viaja entre pestañas: si la fila se volvió a dibujar, arranca desde donde estaba. */
export function viajar(fila, desde) {
  if (!fila || desde < 0 || calma()) return;
  fila.style.setProperty("--k", desde); void getComputedStyle(fila, "::before").transform; fila.style.removeProperty("--k");
}

/** Cifras que ruedan encima de un campo. El valor real sigue siendo el del campo. */
export function rueda(campo, texto) {
  let r = campo.nextElementSibling;
  if (!r || !r.matches(".rueda")) { r = document.createElement("em"); r.className = "rueda"; r.setAttribute("aria-hidden", "true"); campo.after(r); campo.classList.add("con-rueda"); }
  const cs = [...String(texto)];
  while (r.children.length > cs.length) r.firstElementChild.remove();
  while (r.children.length < cs.length) r.prepend(document.createElement("i"));
  cs.forEach((c, i) => {
    const x = r.children[i];
    if (!/\d/.test(c)) { x.className = ""; x.textContent = c; return; }
    if (x.className !== "cifra") { x.className = "cifra"; x.innerHTML = "<b>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</b>"; }
    x.firstElementChild.style.transform = `translateY(${-c * 10}%)`;
  });
}

/* Mantener apretado: el botón lleva `data-mantener` y avisa con el evento «mantenido».
   Con teclado o lector de pantalla alcanza con activarlo. */
const LARGO = 900;
if (typeof document !== "undefined") {
  let apretado = null, reloj = 0, ultimo = 0;
  const soltar = () => { if (!apretado) return; clearTimeout(reloj); apretado.classList.remove("apretando"); apretado = null; };
  const listo = (b) => { b.classList.remove("apretando"); try { navigator.vibrate?.([12, 40, 24]); } catch { /* sin vibración */ } b.dispatchEvent(new CustomEvent("mantenido", { bubbles: true })); };
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest?.("[data-mantener]"); if (!b || e.button) return;
    ultimo = Date.now(); apretado = b; b.classList.add("apretando");
    reloj = setTimeout(() => { apretado = null; ultimo = Date.now(); if (b.isConnected) listo(b); }, LARGO);
  });
  for (const t of ["pointerup", "pointercancel", "blur"]) addEventListener(t, () => { if (apretado) ultimo = Date.now(); soltar(); });
  document.addEventListener("pointermove", (e) => {
    if (!apretado) return; const r = apretado.getBoundingClientRect();
    if (e.clientX < r.left - 24 || e.clientX > r.right + 24 || e.clientY < r.top - 24 || e.clientY > r.bottom + 24) soltar();
  });
  document.addEventListener("contextmenu", (e) => { if (e.target.closest?.("[data-mantener]")) e.preventDefault(); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-mantener]"); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (Date.now() - ultimo > 700) listo(b);
  }, true);
  window.ElesfitBotones = { rueda };
}

// La lente se desplaza sin modificar la grilla ni el tamaño de los botones.
(() => {
  const wrap = document.querySelector(".nav .wrap");
  if (!wrap) return;
  const pill = document.createElement("i");
  pill.className = "nav-pill";
  pill.setAttribute("aria-hidden", "true");
  wrap.prepend(pill);

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let viaje, destino;
  const place = (animar = false) => {
    const on = wrap.querySelector("button.on");
    if (!on || !on.offsetWidth) {
      viaje?.cancel();
      destino = null;
      pill.classList.remove("ready");
      return;
    }
    const marco = wrap.getBoundingClientRect(), fin = on.getBoundingClientRect();
    // Al tocar el botón, :active lo achica un instante; medir la caja sin esa escala.
    const tm = getComputedStyle(on).transform.match(/^matrix\(([^,]+),[^,]+,[^,]+,[^,]+,([^,]+),/);
    const sx = tm && +tm[1] > 0 ? +tm[1] : 1, tx = tm ? +tm[2] || 0 : 0;
    const ancho = fin.width / sx;
    const x = fin.left - marco.left - (ancho - fin.width) / 2 - tx;
    const pose = (izq, w, alto = 1) => `translateX(${izq}px) scale(${w / 60}, ${alto})`;
    const final = pose(x, ancho);
    if (destino === final && !motion.matches) return;
    // Al interrumpir, partir de la posición y el estiramiento visibles en este cuadro.
    const desde = pill.getBoundingClientRect();
    viaje?.cancel();
    pill.style.transform = final;
    if (animar && destino && !motion.matches && pill.animate) {
      const inicio = desde.left - marco.left, dx = x - inicio;
      const estirar = Math.min(22, Math.abs(dx) * .23);
      const cuadro = (t, extra, alto) => pose(inicio + dx * t - extra / 2,
        desde.width + (ancho - desde.width) * t + extra, alto);
      viaje = pill.animate([
        { transform: cuadro(0, 0, desde.height / 60), easing: "cubic-bezier(.35,0,.78,.65)" },
        { transform: cuadro(.32, estirar, .93), offset: .32, easing: "cubic-bezier(.22,.57,.34,1)" },
        { transform: cuadro(1, -3, 1.035), offset: .78, easing: "ease-in-out" },
        { transform: final }
      ], 350);
    }
    destino = final;
    pill.classList.add("ready");
  };

  new MutationObserver(ms => {
    if (ms.some(m => m.target.matches("button"))) place(true);
  }).observe(wrap, { subtree: true, attributes: true, attributeFilter: ["class"] });
  motion.addEventListener("change", () => place());
  addEventListener("resize", () => place());
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => place());
    ro.observe(wrap);
    wrap.querySelectorAll("button").forEach(btn => ro.observe(btn));
  }
  place();
})();

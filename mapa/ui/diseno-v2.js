// Diseño v2: píldora de vidrio esmerilado que acompaña la pestaña activa al expandirse.
(() => {
  const wrap = document.querySelector(".nav .wrap");
  if (!wrap) return;
  const pill = document.createElement("i");
  pill.className = "nav-pill";
  pill.setAttribute("aria-hidden", "true");
  wrap.prepend(pill);

  let raf = 0;
  const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const place = () => {
    const on = wrap.querySelector("button.on");
    if (!on || !on.offsetWidth) {
      pill.classList.remove("ready");
      return;
    }
    pill.style.width = on.offsetWidth + "px";
    pill.style.transform = `translateX(${on.offsetLeft}px)`;
    if (!pill.classList.contains("ready")) {
      requestAnimationFrame(() => pill.classList.add("ready"));
    }
  };

  const trackTransition = () => {
    place();
    if (reduceMotion()) return;
    cancelAnimationFrame(raf);
    const until = performance.now() + 380;
    const step = () => {
      place();
      if (performance.now() < until) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  new MutationObserver(ms => {
    if (ms.some(m => m.target !== pill)) trackTransition();
  }).observe(wrap, { subtree: true, attributes: true, attributeFilter: ["class"] });

  addEventListener("resize", place);
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(place);
    ro.observe(wrap);
    wrap.querySelectorAll("button").forEach(btn => ro.observe(btn));
  }
  place();
})();

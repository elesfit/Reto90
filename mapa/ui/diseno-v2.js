// Diseño v2: indicador deslizante de la barra de navegación flotante.
(() => {
  const wrap = document.querySelector(".nav .wrap");
  if (!wrap) return;
  const pill = document.createElement("i");
  pill.className = "nav-pill";
  pill.setAttribute("aria-hidden", "true");
  wrap.prepend(pill);
  const place = () => {
    const on = wrap.querySelector("button.on");
    if (!on || !on.offsetWidth) { pill.classList.remove("ready"); return; }
    const inset = 4;
    pill.style.width = (on.offsetWidth - inset * 2) + "px";
    pill.style.transform = `translateX(${on.offsetLeft + inset}px)`;
    if (!pill.classList.contains("ready")) requestAnimationFrame(() => pill.classList.add("ready"));
  };
  new MutationObserver(ms => { if (ms.some(m => m.target !== pill)) place(); }).observe(wrap, { subtree: true, attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", place);
  if ("ResizeObserver" in window) new ResizeObserver(place).observe(wrap);
  place();
})();

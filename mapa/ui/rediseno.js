// Rediseño: la cabecera flota sobre la foto de Hoy y toma fondo al bajar.
(() => {
  let waiting = false;
  const paint = () => {
    waiting = false;
    const y = Math.max(0, window.scrollY);
    document.body.classList.toggle("rd-scrolled", y > 24);
  };
  addEventListener("scroll", () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(paint);
  }, { passive: true });
  paint();
})();

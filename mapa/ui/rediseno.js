// Rediseño: la cabecera flota sobre la foto de Hoy y toma fondo al bajar; la foto acompaña el scroll.
(() => {
  const photo = document.querySelector("#v-inicio .h-ph");
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  let waiting = false;
  const paint = () => {
    waiting = false;
    const y = Math.max(0, window.scrollY);
    document.body.classList.toggle("rd-scrolled", y > 24);
    if (photo && !(calm && calm.matches) && y < 600) photo.style.transform = `translateY(${Math.round(y * 0.3)}px)`;
  };
  addEventListener("scroll", () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(paint);
  }, { passive: true });
  paint();
})();

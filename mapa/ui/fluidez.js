// Fluidez: anima el cambio de pestaña, escalona las tarjetas, permite deslizar entre pestañas
// y cerrar la hoja de entrenamiento arrastrándola. No cambia datos ni la lógica de la app.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const ORDER = ["v-inicio", "v-reto", "v-comunidad", "v-progreso"];
  const TAB_OF = { inicio: "v-inicio", reto: "v-reto", comunidad: "v-comunidad", progreso: "v-progreso" };
  let current = "v-inicio";

  function stagger(view) {
    const shown = el => el.offsetParent !== null && el.getBoundingClientRect().top < innerHeight;
    // Los paneles y contenedores sin clase se abren para animar sus tarjetas de a una.
    const items = [...view.children].filter(shown).flatMap(el => (el.matches(".ev-panel,.cm-body,div:not([class])") && el.children.length > 1) ? [...el.children].filter(shown) : [el]).slice(0, 10);
    items.forEach((el, i) => { el.classList.remove("fz-item"); void el.offsetWidth; el.style.setProperty("--fz-i", i); el.classList.add("fz-item"); });
    setTimeout(() => items.forEach(el => el.classList.remove("fz-item")), 1100);
  }

  function enter(view) {
    if (reduce.matches) { current = view.id; return; }
    const from = ORDER.indexOf(current), to = ORDER.indexOf(view.id);
    const cls = from >= 0 && to >= 0 && from !== to ? (to > from ? "fz-r" : "fz-l") : "fz-u";
    view.classList.remove("fz-r", "fz-l", "fz-u"); void view.offsetWidth; view.classList.add(cls);
    view.addEventListener("animationend", () => view.classList.remove(cls), { once: true });
    stagger(view);
    current = view.id;
  }

  function watchViews() {
    const views = document.querySelectorAll(".view");
    if (!views.length) return false;
    const mo = new MutationObserver(list => {
      for (const m of list) {
        const v = m.target;
        if (v.classList.contains("on") && !(m.oldValue || "").split(/\s+/).includes("on")) enter(v);
      }
    });
    views.forEach(v => mo.observe(v, { attributes: true, attributeFilter: ["class"], attributeOldValue: true }));
    return true;
  }

  // Deslizar a los costados en la pantalla principal cambia de pestaña (Hoy, Reto, Comunidad, Progreso).
  function scrollsSideways(el) {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 2) return true;
      if (n.matches("input,textarea,select,canvas,[data-noswipe],.sheet,#v-anatomia,.nav")) return true;
    }
    return false;
  }
  function swipe() {
    let x0 = 0, y0 = 0, t0 = 0, ok = false;
    addEventListener("touchstart", e => {
      const t = e.touches[0]; if (e.touches.length !== 1) { ok = false; return; }
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now();
      ok = !document.querySelector(".sheet.on") && ORDER.includes(current) && !scrollsSideways(e.target) && x0 > 24 && x0 < innerWidth - 24;
    }, { passive: true });
    addEventListener("touchend", e => {
      if (!ok) return; ok = false;
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.55 || Date.now() - t0 > 600) return;
      const i = ORDER.indexOf(current) + (dx < 0 ? 1 : -1);
      if (i < 0 || i >= ORDER.length) return;
      const key = Object.keys(TAB_OF).find(k => TAB_OF[k] === ORDER[i]);
      const btn = document.querySelector(`.nav button[data-v="${key}"]`);
      if (btn) { try { navigator.vibrate && navigator.vibrate(8); } catch {} btn.click(); }
    }, { passive: true });
  }

  // La hoja de entrenamiento sigue al dedo hacia abajo y se cierra si se suelta lejos.
  function dragSheet() {
    const sheet = document.getElementById("sheet"), bg = document.getElementById("sbg");
    if (!sheet || !bg) return;
    let y0 = 0, dy = 0, on = false;
    sheet.addEventListener("touchstart", e => {
      if (e.touches.length !== 1 || sheet.scrollTop > 0) { on = false; return; }
      const r = sheet.getBoundingClientRect();
      on = e.touches[0].clientY - r.top < 140 || sheet.scrollTop === 0;
      y0 = e.touches[0].clientY; dy = 0;
    }, { passive: true });
    sheet.addEventListener("touchmove", e => {
      if (!on) return;
      dy = e.touches[0].clientY - y0;
      if (dy <= 0 || sheet.scrollTop > 0) { if (dy < 0) on = false; sheet.classList.remove("fz-drag"); sheet.style.transform = ""; return; }
      sheet.classList.add("fz-drag");
      sheet.style.transform = `translateY(${dy * 0.9}px)`;
      bg.style.opacity = String(Math.max(0.25, 1 - dy / 500));
    }, { passive: true });
    sheet.addEventListener("touchend", () => {
      if (!on) return; on = false;
      sheet.classList.remove("fz-drag");
      bg.style.opacity = "";
      sheet.style.transform = "";
      if (dy > 120) bg.click();
    }, { passive: true });
  }

  function start() { if (!watchViews()) return setTimeout(start, 300); swipe(); dragSheet(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.ElesfitFluidez = { order: ORDER };

  // Luz bajo el dedo: la tarjeta que se toca se ilumina desde ese punto.
  document.addEventListener("pointerdown", e => {
    const c = e.target.closest?.(".card,.pcard,.v2-card,.ev-card,.rk-card,.exr-fold,.pf-item,.btn,.week-action,.svc-go");
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--lx", `${e.clientX - r.left}px`); c.style.setProperty("--ly", `${e.clientY - r.top}px`);
    c.classList.remove("luz-tap"); void c.offsetWidth; c.classList.add("luz-tap");
    setTimeout(() => c.classList.remove("luz-tap"), 650);
  }, { passive: true });
})();

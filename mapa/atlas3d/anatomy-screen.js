// Integra el Atlas muscular 3D en la pantalla Anatomía existente (#v-anatomia).
// Se importa bajo demanda desde legacy-app.js al abrir Anatomía. Si algo
// falla, la ilustración WebP original queda visible: el Atlas nunca bloquea
// el resto de la app.
//
// En el teléfono: el visor ocupa el alto visible, abajo queda una barra fija
// (Frente · Espalda · Grupos) por encima de la navegación de la app y los
// grupos se eligen en un panel inferior compacto por categorías. Solo el
// panel se desplaza; la página no hace falta moverla.
import { findOccurrence, musclesForOccurrence, ATLAS_CATEGORIES, categoryOf, preferredSide } from "./muscle-map.js";

const BASE = new URL("./", import.meta.url);
const DATA = new URL("../data/", import.meta.url);
const MIN_STAGE = 240;
let mounted = null;

const el = (tag, attrs = {}, text = "") => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text) node.textContent = text;
  return node;
};
const json = async (url) => { const r = await fetch(url, { credentials: "same-origin" }); if (!r.ok) throw new Error("No disponible"); return r.json(); };

function build(section) {
  const fallback = section.querySelector(".anatomy-atlas-wrap");
  const root = el("div", { class: "atlas3d", "data-state": "loading" });
  const credits = new URL("./CREDITOS.md", BASE).href;
  root.innerHTML = `
    <div class="atlas3d-from" hidden><small>DESDE TU RUTINA</small><b></b><p></p><button type="button" class="atlas3d-chip" data-atlas="exercise" hidden>Ver músculos del ejercicio</button></div>
    <div class="atlas3d-stage" role="img" aria-label="Modelo 3D del cuerpo humano con los grupos musculares">
      <p class="atlas3d-status" role="status">Cargando modelo 3D…</p>
      <div class="atlas3d-selected" aria-live="polite" hidden><b></b><button type="button" data-atlas="clear" aria-label="Quitar selección">×</button></div>
      <div class="atlas3d-zoom" role="group" aria-label="Zoom"><button type="button" data-atlas="zoom-in" aria-label="Acercar">+</button><button type="button" data-atlas="zoom-out" aria-label="Alejar">−</button></div>
      <div class="atlas3d-foot">
        <div class="atlas3d-legend" hidden><span><i class="p"></i>Principal</span><span><i class="s"></i>Secundario</span></div>
        <p class="atlas3d-hint">Arrastrá para girar · pellizcá para acercar · tocá un músculo</p>
        <p class="atlas3d-credit-mini">Modelo: Free Muscles · Z-Anatomy · BodyParts3D · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a> · <a href="${credits}" target="_blank" rel="noopener">Créditos</a></p>
      </div>
    </div>
    <div class="atlas3d-panel" id="atlas3d-panel" role="region" aria-label="Grupos musculares" hidden>
      <div class="atlas3d-panel-head">
        <div class="atlas3d-tabs" role="tablist" aria-label="Categorías"></div>
        <button type="button" class="atlas3d-close" data-atlas="close-panel" aria-label="Cerrar grupos">×</button>
      </div>
      <div class="atlas3d-panel-body"></div>
    </div>
    <div class="atlas3d-bar" role="toolbar" aria-label="Vista del modelo"><div>
      <button type="button" data-atlas="front" aria-pressed="true">Frente</button>
      <button type="button" data-atlas="back" aria-pressed="false">Espalda</button>
      <button type="button" data-atlas="groups" aria-expanded="false" aria-controls="atlas3d-panel">Grupos</button>
    </div></div>
    <p class="atlas3d-credits">Modelo 3D adaptado de <a href="https://github.com/tiralonghipol/free-muscles" target="_blank" rel="noopener">Free Muscles</a> (tiralonghipol), basado en <a href="https://www.z-anatomy.com/" target="_blank" rel="noopener">Z-Anatomy</a> (Lluís Vinent) y BodyParts3D (© DBCLS). Licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Se editaron materiales y etiquetas, no la geometría. <a href="${credits}" target="_blank" rel="noopener">Créditos y licencias</a>.</p>`;
  // Arriba de todo (debajo de la navegación del módulo) para que el visor entre en pantalla.
  const anchor = section.querySelector(".module-nav");
  if (anchor) anchor.after(root); else fallback.before(root);
  const $ = (s) => root.querySelector(s);
  return { section, root, fallback, stage: $(".atlas3d-stage"), status: $(".atlas3d-status"), selected: $(".atlas3d-selected"), panel: $(".atlas3d-panel"), bar: $(".atlas3d-bar"), $ };
}

async function exerciseContext(from) {
  if (!from) return null;
  try {
    const [inventory, catalog] = await Promise.all([json(new URL("reto-production-inventory.json", DATA)), json(new URL("exercise-catalog.json", DATA))]);
    const occurrence = findOccurrence(inventory, from);
    const muscles = occurrence ? musclesForOccurrence(occurrence, new Map(catalog.exercises.map((row) => [row.id, row]))) : null;
    return { label: from.label, muscles };
  } catch { return { label: from.label, muscles: null, error: true }; }
}

export async function showAnatomy(section, { from = null } = {}) {
  if (!mounted) mounted = mount(section);
  const screen = await mounted;
  await screen.setExercise(from);
  return screen;
}

function loadStyles() {
  if (document.getElementById("atlas3d-css")) return Promise.resolve();
  const link = el("link", { id: "atlas3d-css", rel: "stylesheet", href: new URL("./atlas3d.css", BASE).href });
  const done = new Promise((resolve) => { link.onload = link.onerror = resolve; setTimeout(resolve, 4000); });
  document.head.append(link);
  return done;
}

async function mount(section) {
  await loadStyles();
  const ui = build(section);
  const registry = await json(new URL("grupos-musculares.json", BASE)).catch(() => []);
  const names = new Map(registry.map((g) => [g.id, g.nombre]));
  const nameOf = (id) => names.get(id) || id;
  let viewer = null, exercise = null, picked = null, exerciseOn = true, tab = "torso";
  const buttons = new Map();

  // Alto del visor = alto visible − lo que está arriba − barra − navegación de la app.
  const layout = () => {
    if (!ui.stage.clientWidth || ui.root.dataset.state === "fallback") return;
    // La navegación flota: se reserva desde su borde superior hasta el fondo de la pantalla.
    const navEl = document.querySelector("nav.nav"), vh = window.innerHeight;
    const nav = navEl && navEl.offsetHeight ? Math.max(0, Math.ceil(vh - navEl.getBoundingClientRect().top)) : 0;
    ui.root.style.setProperty("--atlas-nav-h", `${nav}px`);
    const visible = window.visualViewport?.height || window.innerHeight;
    const bar = ui.bar.offsetHeight || 58;
    if (ui.bar.offsetHeight) ui.root.style.setProperty("--atlas-bar-h", `${bar}px`);
    const top = ui.stage.getBoundingClientRect().top + window.scrollY;
    ui.root.style.setProperty("--atlas-stage-h", `${Math.max(MIN_STAGE, Math.floor(visible - top - bar - nav - 14))}px`);
  };
  window.addEventListener("resize", layout);
  window.visualViewport?.addEventListener("resize", layout);

  const describe = () => {
    if (picked) return nameOf(picked);
    if (exerciseOn && exercise?.muscles?.primary.length) return exercise.muscles.primary.map(nameOf).join(" · ");
    return "";
  };
  const refresh = () => {
    const showing = !picked && exerciseOn && exercise?.muscles;
    const primary = picked ? [picked] : showing ? exercise.muscles.primary : [];
    const secondary = showing ? exercise.muscles.secondary : [];
    viewer?.paint({ primary, secondary });
    for (const [id, b] of buttons) b.setAttribute("aria-pressed", String(primary.includes(id)));
    const label = describe();
    ui.selected.querySelector("b").textContent = label;
    ui.selected.hidden = !label || !viewer;
    ui.$(".atlas3d-legend").hidden = !showing || !viewer;
    ui.$('[data-atlas="exercise"]').hidden = showing || !exercise?.muscles?.primary.length || !viewer;
    ui.root.dataset.selected = primary.join(",");
  };

  const setView = (side) => {
    viewer?.view(side);
    for (const k of ["front", "back"]) ui.$(`[data-atlas="${k}"]`).setAttribute("aria-pressed", String(k === side));
  };
  const showTab = (id) => {
    tab = id;
    for (const t of ui.root.querySelectorAll('[role="tab"]')) {
      const on = t.dataset.tab === id;
      t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
    }
    for (const p of ui.root.querySelectorAll('[role="tabpanel"]')) p.hidden = p.dataset.tab !== id;
  };
  const openPanel = (open) => {
    ui.panel.hidden = !open;
    ui.$('[data-atlas="groups"]').setAttribute("aria-expanded", String(open));
    ui.root.dataset.panel = open ? "open" : "closed";
    if (open) { showTab(categoryOf(picked) || tab); ui.panel.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true }); }
  };
  // Elegir un músculo cierra el panel y deja a la vista su nombre y el resaltado.
  const select = (id, { fromPanel = false } = {}) => {
    picked = id;
    if (id && fromPanel) { const side = preferredSide(id); if (side && viewer && viewer.side !== side) setView(side); }
    openPanel(false);
    refresh();
  };

  // Panel inferior: pestañas Torso · Core · Piernas con botones compactos.
  const tabs = ui.$(".atlas3d-tabs"), body = ui.$(".atlas3d-panel-body");
  for (const cat of ATLAS_CATEGORIES) {
    const t = el("button", { type: "button", role: "tab", id: `atlas3d-tab-${cat.id}`, "aria-controls": `atlas3d-cat-${cat.id}`, "aria-selected": "false", "data-tab": cat.id }, cat.nombre);
    t.addEventListener("click", () => showTab(cat.id));
    tabs.append(t);
    const list = el("div", { class: "atlas3d-groups", role: "tabpanel", id: `atlas3d-cat-${cat.id}`, "aria-labelledby": `atlas3d-tab-${cat.id}`, "data-tab": cat.id });
    for (const id of cat.groups) {
      if (!names.has(id)) continue;
      const b = el("button", { type: "button", "aria-pressed": "false", "data-group": id }, nameOf(id));
      b.addEventListener("click", () => select(picked === id ? null : id, { fromPanel: true }));
      list.append(b); buttons.set(id, b);
    }
    body.append(list);
  }
  tabs.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const ids = ATLAS_CATEGORIES.map((c) => c.id);
    const next = ids[(ids.indexOf(tab) + (e.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length];
    showTab(next); tabs.querySelector(`[data-tab="${next}"]`).focus();
  });
  showTab(tab);

  ui.root.addEventListener("click", (e) => {
    const action = e.target.closest("[data-atlas]")?.dataset.atlas;
    if (!action) return;
    if (action === "front" || action === "back") setView(action);
    if (action === "groups") openPanel(ui.panel.hidden);
    if (action === "close-panel") openPanel(false);
    if (action === "zoom-in") viewer?.zoom(0.8);
    if (action === "zoom-out") viewer?.zoom(1.25);
    if (action === "clear") { picked = null; exerciseOn = false; refresh(); }
    if (action === "exercise") { picked = null; exerciseOn = true; refresh(); }
  });
  ui.root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !ui.panel.hidden) { openPanel(false); ui.$('[data-atlas="groups"]').focus(); } });

  const renderExercise = () => {
    const box = ui.$(".atlas3d-from");
    box.hidden = !exercise;
    if (!exercise) return;
    box.querySelector("b").textContent = exercise.label;
    const m = exercise.muscles;
    let text;
    if (!m) text = exercise.error ? "No se pudo consultar el catálogo de ejercicios." : "Este ejercicio todavía no tiene músculos asociados en el catálogo.";
    else {
      text = `Principal: ${m.primary.map(nameOf).join(", ") || "—"}.`;
      if (m.secondary.length) text += ` Secundarios: ${m.secondary.map(nameOf).join(", ")}.`;
      if (m.unmapped.length) text += ` También, sin grupo en el modelo: ${m.unmapped.join(", ")}.`;
      if (m.variants > 1) text += ` Combina ${m.variants} variantes del catálogo.`;
    }
    box.querySelector("p").textContent = text;
  };

  const showFallback = () => {
    ui.root.dataset.state = "fallback";
    ui.section.classList.remove("atlas3d-on");
    ui.stage.hidden = true;
    for (const s of [".atlas3d-bar", ".atlas3d-panel", ".atlas3d-credits"]) ui.$(s).hidden = true;
    ui.fallback.hidden = false;
    const note = el("p", { class: "atlas3d-fallback-note", role: "status" }, "No se pudo abrir el modelo 3D en este dispositivo. Te mostramos la ilustración.");
    ui.$(".atlas3d-from").after(note);
    renderExercise();
  };

  ui.fallback.hidden = true;
  layout();
  try {
    const { createAtlasViewer } = await import("./atlas-viewer.js");
    viewer = await createAtlasViewer(ui.stage, { base: BASE, onPick: (id) => { if (id) select(id); } });
    ui.status.textContent = "";
    ui.root.dataset.state = "ready";
    ui.section.classList.add("atlas3d-on");
    layout();
    refresh();
  } catch (error) {
    console.warn("Atlas 3D no disponible", error);
    showFallback();
  }

  return {
    async setExercise(from) {
      exercise = from ? await exerciseContext(from) : null;
      picked = null; exerciseOn = true;
      openPanel(false);
      if (viewer && from) setView("front");
      renderExercise(); refresh(); layout();
    },
    get viewer() { return viewer; },
    get state() { return ui.root.dataset.state; },
  };
}

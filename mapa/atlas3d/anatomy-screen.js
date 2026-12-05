// Integra el Atlas muscular 3D en la pantalla Anatomía existente (#v-anatomia).
// Se importa bajo demanda desde legacy-app.js al abrir Anatomía. Si algo
// falla, la ilustración WebP original queda visible: el Atlas nunca bloquea
// el resto de la app.
import { findOccurrence, musclesForOccurrence } from "./muscle-map.js";

const BASE = new URL("./", import.meta.url);
const DATA = new URL("../data/", import.meta.url);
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
  root.innerHTML = `
    <div class="atlas3d-from" hidden><small>DESDE TU RUTINA</small><b></b><p></p><button type="button" class="atlas3d-chip" data-atlas="exercise" hidden>Ver músculos del ejercicio</button></div>
    <div class="atlas3d-stage" role="img" aria-label="Modelo 3D del cuerpo humano con los grupos musculares">
      <p class="atlas3d-status" role="status">Cargando modelo 3D…</p>
      <p class="atlas3d-selected" aria-live="polite"></p>
    </div>
    <p class="atlas3d-hint">Arrastrá para girar · pellizcá o usá + y − para acercar · tocá un músculo</p>
    <div class="atlas3d-tools" role="group" aria-label="Vista del modelo">
      <button type="button" data-atlas="front" aria-pressed="true">Frente</button>
      <button type="button" data-atlas="back" aria-pressed="false">Espalda</button>
      <button type="button" data-atlas="zoom-in" aria-label="Acercar">+</button>
      <button type="button" data-atlas="zoom-out" aria-label="Alejar">−</button>
      <button type="button" data-atlas="clear">Quitar selección</button>
    </div>
    <div class="atlas3d-legend" hidden><span><i class="p"></i>Principal</span><span><i class="s"></i>Secundario</span></div>
    <div class="atlas3d-groups" role="group" aria-label="Grupos musculares"></div>
    <p class="atlas3d-credits">Modelo 3D adaptado de <a href="https://github.com/tiralonghipol/free-muscles" target="_blank" rel="noopener">Free Muscles</a> (tiralonghipol), basado en <a href="https://www.z-anatomy.com/" target="_blank" rel="noopener">Z-Anatomy</a> (Lluís Vinent) y BodyParts3D (© DBCLS). Licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Se editaron materiales y etiquetas, no la geometría. <a href="${new URL("./CREDITOS.md", BASE).href}" target="_blank" rel="noopener">Créditos y licencias</a>.</p>`;
  fallback.before(root);
  return { root, fallback, stage: root.querySelector(".atlas3d-stage"), status: root.querySelector(".atlas3d-status"), selected: root.querySelector(".atlas3d-selected") };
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
  let viewer = null, exercise = null, picked = null, exerciseOn = true;
  const buttons = new Map();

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
    ui.selected.textContent = describe();
    ui.root.querySelector(".atlas3d-legend").hidden = !showing || !viewer;
    ui.root.querySelector('[data-atlas="exercise"]').hidden = showing || !exercise?.muscles?.primary.length || !viewer;
    ui.root.dataset.selected = primary.join(",");
  };
  const select = (id) => { picked = id; refresh(); };

  const groupsBox = ui.root.querySelector(".atlas3d-groups");
  for (const g of [...registry].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))) {
    const b = el("button", { type: "button", "aria-pressed": "false", "data-group": g.id }, g.nombre);
    b.addEventListener("click", () => select(picked === g.id ? null : g.id));
    groupsBox.append(b); buttons.set(g.id, b);
  }
  ui.root.addEventListener("click", (e) => {
    const action = e.target.closest("[data-atlas]")?.dataset.atlas;
    if (!action) return;
    if (action === "front" || action === "back") {
      viewer?.view(action);
      for (const k of ["front", "back"]) ui.root.querySelector(`[data-atlas="${k}"]`).setAttribute("aria-pressed", String(k === action));
    }
    if (action === "zoom-in") viewer?.zoom(0.8);
    if (action === "zoom-out") viewer?.zoom(1.25);
    if (action === "clear") { picked = null; exerciseOn = false; refresh(); }
    if (action === "exercise") { picked = null; exerciseOn = true; refresh(); }
  });

  const renderExercise = () => {
    const box = ui.root.querySelector(".atlas3d-from");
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
    ui.stage.hidden = true;
    for (const s of [".atlas3d-hint", ".atlas3d-tools", ".atlas3d-groups", ".atlas3d-legend", ".atlas3d-credits"]) ui.root.querySelector(s).hidden = true;
    ui.fallback.hidden = false;
    const note = el("p", { class: "atlas3d-fallback-note", role: "status" }, "No se pudo abrir el modelo 3D en este dispositivo. Te mostramos la ilustración.");
    ui.root.querySelector(".atlas3d-from").after(note);
    renderExercise();
  };

  ui.fallback.hidden = true;
  try {
    const { createAtlasViewer } = await import("./atlas-viewer.js");
    viewer = await createAtlasViewer(ui.stage, { base: BASE, onPick: (id) => { if (id) select(id); } });
    ui.status.textContent = "";
    ui.root.dataset.state = "ready";
    refresh();
  } catch (error) {
    console.warn("Atlas 3D no disponible", error);
    showFallback();
  }

  return {
    async setExercise(from) {
      exercise = from ? await exerciseContext(from) : null;
      picked = null; exerciseOn = true;
      if (viewer && from) { viewer.view("front"); for (const k of ["front", "back"]) ui.root.querySelector(`[data-atlas="${k}"]`).setAttribute("aria-pressed", String(k === "front")); }
      renderExercise(); refresh();
    },
    get viewer() { return viewer; },
    get state() { return ui.root.dataset.state; },
  };
}

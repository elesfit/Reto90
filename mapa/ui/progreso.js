import { rollNumber } from "./numeros.js";
/* Gráfico de Progreso: una sola curva para peso, pasos y fuerza, que se recorre con el dedo.
   Solo dibuja los datos que recibe; no calcula puntajes ni guarda nada. */
const H = 200, TOP = 26, BOTTOM = 40, SIDE = 26;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** Lleva los valores a la altura del dibujo, dejando lugar para la meta si existe. */
export function scale(values, goal, minSpan = 0) {
  const all = goal ? [...values, goal, 0] : values;
  let lo = Math.min(...all), hi = Math.max(...all);
  // Un cambio chico se ve chico: medio kilo no puede dibujar un precipicio.
  if (hi - lo < minSpan) { const mid = (hi + lo) / 2; lo = mid - minSpan / 2; hi = mid + minSpan / 2; }
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  return (v) => TOP + (1 - (v - lo) / (hi - lo)) * (H - TOP - BOTTOM);
}

export function mountProgressChart(root, { series, selected, onSelect = () => {} }) {
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let cur = series.find((s) => s.id === selected) || series[0], at = cur.points.length - 1, raf = 0;
  root.innerHTML = `<div class="pg-chips" role="tablist" aria-label="Qué ver">${series.map((s) => `<button type="button" role="tab" data-serie="${s.id}">${esc(s.label)}</button>`).join("")}</div>
    <div class="pg-read" aria-live="polite"><b></b><p></p></div>
    <svg class="pg-chart" data-noswipe tabindex="0" role="slider" aria-label="Recorrer los registros"></svg><div class="pg-foot"></div>`;
  const svg = root.querySelector("svg"), big = root.querySelector(".pg-read b"), note = root.querySelector(".pg-read p"), foot = root.querySelector(".pg-foot");

  const xs = () => { const w = svg.clientWidth || 340, n = cur.span; return cur.points.map((p) => n > 1 ? SIDE + p.x / (n - 1) * (w - SIDE * 2) : w / 2); };
  function draw(k = 1) {
    if (!cur.points.length) return;
    const w = svg.clientWidth || 340, X = xs(), y = scale(cur.points.map((p) => p.y), cur.goal, cur.minSpan), base = H - BOTTOM;
    const Y = cur.points.map((p) => base + (y(p.y) - base) * k);
    let d = `M${X[0]},${Y[0]}`;
    for (let i = 1; i < X.length; i++) { const m = (X[i - 1] + X[i]) / 2; d += `C${m},${Y[i - 1]} ${m},${Y[i]} ${X[i]},${Y[i]}`; }
    svg.setAttribute("viewBox", `0 0 ${w} ${H}`);
    const tick = (i) => cur.span > 1 ? SIDE + i / (cur.span - 1) * (w - SIDE * 2) : w / 2;
    svg.innerHTML = `<defs><linearGradient id="pg-ar" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#E6454D" stop-opacity=".42"/><stop offset="1" stop-color="#E6454D" stop-opacity="0"/></linearGradient></defs>${X.length > 1 ? `<path class="ar" d="${d}L${X.at(-1)},${base}L${X[0]},${base}Z"/>` : ""}
      ${cur.goal ? `<line class="gl" x1="0" x2="${w}" y1="${y(cur.goal)}" y2="${y(cur.goal)}"/><text class="gt" x="${w - 16}" y="${y(cur.goal) - 6}" text-anchor="end">Meta ${esc(cur.goalLabel)}</text>` : ""}
      <line class="cr" x1="${X[at]}" x2="${X[at]}" y1="8" y2="${base}"/>
      ${X.length > 1 ? `<path class="ln" d="${d}"/>` : ""}<circle class="pt" cx="${X[at]}" cy="${Y[at]}" r="8"/>
      ${cur.ticks.map(([i, t]) => `<text x="${tick(i)}" y="${H - 12}" text-anchor="middle"${cur.points[at].x === i ? ' class="on"' : ""}>${esc(t)}</text>`).join("")}`;
  }
  function read(spin) {
    const p = cur.points[at];
    if (spin && p) rollNumber(big, p.text, "curva-" + cur.id); else { clearTimeout(big.rollTimer); delete big.dataset.rolling; big.textContent = p ? p.text : ""; } note.innerHTML = p ? `${esc(cur.unit)}<br>${esc(p.note)}` : "";
    svg.setAttribute("aria-valuemin", "1"); svg.setAttribute("aria-valuemax", String(cur.points.length || 1)); svg.setAttribute("aria-valuenow", String(at + 1));
    svg.setAttribute("aria-valuetext", p ? `${p.text} ${cur.unit}, ${p.note}` : "Sin registros");
  }
  function choose(id) {
    cur = series.find((s) => s.id === id) || series[0]; at = cur.points.length - 1; onSelect(cur.id);
    root.querySelectorAll("[data-serie]").forEach((b) => { const on = b.dataset.serie === cur.id; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
    const empty = !cur.points.length;
    svg.toggleAttribute("hidden", empty); svg.style.display = empty ? "none" : ""; root.querySelector(".pg-read").hidden = empty;
    foot.innerHTML = (empty ? `<p class="pg-empty"><img src="ui/rafi/fijas/cara-calma.webp" alt="">${esc(cur.empty)}</p>` : "") + (cur.foot || "");
    read(true); cancelAnimationFrame(raf);
    if (empty) return;
    if (calm) { draw(); return; }
    const t0 = performance.now(), step = (t) => { const q = Math.min(1, Math.max(0, (t - t0) / 520)); draw(1 - (1 - q) ** 3); if (q < 1 && svg.isConnected) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  function move(i) {
    i = Math.max(0, Math.min(cur.points.length - 1, i)); if (i === at) return;
    at = i; try { navigator.vibrate?.(5); } catch { /* sin vibración */ }
    cancelAnimationFrame(raf); draw(); read();
  }
  const near = (e) => { const x = e.clientX - svg.getBoundingClientRect().left, X = xs(); let b = 0; X.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(X[b] - x)) b = i; }); move(b); };
  svg.addEventListener("pointerdown", near);
  svg.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "touch") near(e); });
  svg.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); move(at + d); } });
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-serie]"); if (b) choose(b.dataset.serie); });
  if ("ResizeObserver" in window) { let w = 0; new ResizeObserver(() => { if (svg.clientWidth && svg.clientWidth !== w) { w = svg.clientWidth; draw(); } }).observe(svg); }
  choose(cur.id);
}

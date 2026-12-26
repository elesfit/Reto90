// Números que giran hasta su valor, como un cuentakilómetros.
// El texto real queda siempre en la página: lo que gira es un dibujo encima.
const last = new Map();
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// Qué recorre cada cifra: siempre hacia adelante; la primera vez da una vuelta entera.
export function rollPlan(prev, next) {
  const a = prev === undefined ? null : [...String(prev)].filter((c) => /\d/.test(c)).reverse();
  const chars = [...String(next)], total = chars.filter((c) => /\d/.test(c)).length;
  let seen = 0;
  return chars.map((c) => {
    if (!/\d/.test(c)) return { c };
    const place = total - 1 - seen++, d = +c;
    if (!a) return { c, from: 0, to: d + 10, place };
    const f = +(a[place] ?? 0);
    return f === d && a[place] !== undefined ? { c } : { c, from: f, to: d > f ? d : d + 10, place };
  });
}

// Gira solo la primera vez que se ve y cuando el valor cambia.
export function rollNumber(el, text, key) {
  if (!el) return;
  text = String(text);
  const shown = el.getClientRects().length > 0, prev = last.get(key);
  if (shown && prev === text && el.dataset.rolling === text) return;
  clearTimeout(el.rollTimer); delete el.dataset.rolling;
  if (!shown || calm() || prev === text) { el.textContent = text; if (shown) last.set(key, text); return; }
  last.set(key, text);
  const plan = rollPlan(prev, text);
  el.dataset.rolling = text;
  el.replaceChildren(...plan.map((p) => {
    if (p.to === undefined) return document.createTextNode(p.c);
    const s = document.createElement("span"); s.className = "rn"; s.textContent = p.c;
    s.style.setProperty("--a", p.from); s.style.setProperty("--b", p.to); s.style.setProperty("--o", p.place);
    return s;
  }));
  el.rollTimer = setTimeout(() => { delete el.dataset.rolling; el.textContent = text; }, 1500);
}

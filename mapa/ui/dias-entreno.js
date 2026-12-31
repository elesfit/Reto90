/* Elegir los tres días de entreno. No guarda nada: avisa cuando hay tres elegidos. */
export const DIAS = Object.freeze(["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]);
const LETRA = "LMMJVSD";
export const nombrarDias = (p) => `${p.slice(0, -1).map((d) => DIAS[d].toLowerCase()).join(", ")} y ${DIAS[p.at(-1)].toLowerCase()}`;

export function consejoDias(p) {
  if (p.length < 3) return p.length === 2 ? "Te falta elegir 1 día." : `Te falta elegir ${3 - p.length} días.`;
  if (p.some((d, i) => i && d - p[i - 1] === 1)) return `Vas a entrenar ${nombrarDias(p)}. Si podés, dejá un día de descanso en el medio.`;
  return `Vas a entrenar ${nombrarDias(p)}.`;
}
export function montarDias(caja, { elegidos, alCambiar }) {
  let p = [...elegidos];
  caja.innerHTML = `<div class="de-fila" role="group" aria-label="Días de entreno">${DIAS.map((n, d) => `<button type="button" data-d="${d}" aria-label="${n}">${LETRA[d]}</button>`).join("")}</div><p class="de-nota" role="status"></p>`;
  const pintar = () => { caja.querySelectorAll("[data-d]").forEach((b) => b.setAttribute("aria-pressed", String(p.includes(+b.dataset.d)))); caja.querySelector(".de-nota").textContent = consejoDias(p); };
  caja.onclick = (e) => {
    const b = e.target.closest("[data-d]"); if (!b) return; const d = +b.dataset.d;
    if (!p.includes(d) && p.length === 3) { caja.querySelector(".de-nota").textContent = "Son 3 días. Tocá uno elegido para sacarlo y después elegí otro."; return; }
    p = (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]).sort((a, b2) => a - b2); pintar(); alCambiar([...p]);
  };
  pintar();
}

/* Antes y después: dos fotos de control encimadas y una línea que se corre con el dedo.
   Las fotos se muestran tal cual están guardadas en el celular; acá no se editan ni se suben. */

/** Qué se puede comparar: por cada pose, los controles que tienen foto. `hay(control, pose)` dice si está. */
export function comparables(controles, poses, hay) {
  return poses.map(([id, nombre]) => ({ id, nombre, con: controles.filter((k) => hay(k, id)) })).filter((x) => x.con.length > 1);
}
export function tarjetaAntesDespues(lista, nombreControl) {
  if (!lista.length) return "";
  const radios = (grupo, items, marcado) => `<div class="ad-chips" role="radiogroup" aria-label="${grupo}">${items.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === marcado}" data-ad-${grupo === "Vista" ? "pose" : "con"}="${v}">${t}</button>`).join("")}</div>`;
  const p = lista[0], ult = p.con.at(-1);
  return `<section class="ev-card ad" data-antes="${p.con[0]}" data-despues="${ult}" data-pose="${p.id}"><h2>Antes y después</h2>
    ${lista.length > 1 ? radios("Vista", lista.map((x) => [x.id, x.nombre]), p.id) : ""}
    <div class="ad-marco"><img class="ad-a" alt="" draggable="false"><img class="ad-b" alt="" draggable="false"><i class="ad-linea" aria-hidden="true"></i><span class="ad-ra"></span><span class="ad-rb"></span>
      <input type="range" min="0" max="100" value="50" aria-label="Correr la comparación"></div>
    <div data-ad-controles>${p.con.length > 2 ? radios("Comparar con", p.con.slice(1).map((k) => [k, nombreControl(k)]), ult) : ""}</div>
    <p class="small">Deslizá la línea. Las fotos quedan en este celular.</p></section>`;
}
/** Conecta la tarjeta ya dibujada. `foto(control, pose)` devuelve una dirección local. */
export function montarAntesDespues(raiz, lista, foto, nombreControl) {
  const el = raiz.querySelector(".ad"); if (!el) return;
  const marco = el.querySelector(".ad-marco"), rango = el.querySelector("input"), $ = (s) => el.querySelector(s); let turno = 0;
  const correr = () => { marco.style.setProperty("--x", `${rango.value}%`); rango.setAttribute("aria-valuetext", `${100 - rango.value} % de ${$(".ad-rb").textContent}`); };
  async function pintar() {
    const mio = ++turno, { antes, despues, pose } = el.dataset, [a, b] = await Promise.all([foto(+antes, pose), foto(+despues, pose)]);
    if (mio !== turno || !el.isConnected) return;
    const nombre = lista.find((x) => x.id === pose).nombre;
    $(".ad-a").src = a || ""; $(".ad-b").src = b || ""; $(".ad-ra").textContent = nombreControl(+antes); $(".ad-rb").textContent = nombreControl(+despues);
    $(".ad-a").alt = `${nombre}, ${nombreControl(+antes)}`; $(".ad-b").alt = `${nombre}, ${nombreControl(+despues)}`; correr();
  }
  rango.addEventListener("input", correr);
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[role=radio]"); if (!b) return;
    if (b.dataset.adPose) {
      const p = lista.find((x) => x.id === b.dataset.adPose); el.dataset.pose = p.id; el.dataset.antes = p.con[0]; el.dataset.despues = p.con.at(-1);
      $("[data-ad-controles]").innerHTML = p.con.length > 2 ? `<div class="ad-chips" role="radiogroup" aria-label="Comparar con">${p.con.slice(1).map((k) => `<button type="button" role="radio" aria-checked="${k === p.con.at(-1)}" data-ad-con="${k}">${nombreControl(k)}</button>`).join("")}</div>` : "";
    } else el.dataset.despues = b.dataset.adCon;
    b.parentElement.querySelectorAll("[role=radio]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    void pintar();
  });
  void pintar();
}

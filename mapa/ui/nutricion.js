/* Nutrición: las recetas y la guía del reto dentro de la app. Todo el texto sale de data/recetas.js. */
import { AFUERA, CAMBIOS, ENTRE_COMIDAS, MOMENTOS, PLATO, RECETAS, momentoDe } from "../data/recetas.js";

const TABS = [["recetas", "Recetas"], ["plato", "El plato"], ["dudas", "Cambios"]];
const tarjeta = (x) => `<button type="button" class="nu-r" data-receta="${x.id}"><img src="${x.foto}" alt="" loading="lazy" decoding="async"><b>${x.nombre}</b></button>`;
const plegable = ([t, d]) => `<details class="nu-d"><summary>${t}</summary><p>${d}</p></details>`;

function recetas(hora) {
  const ya = momentoDe(hora), orden = [...MOMENTOS].sort((a, b) => (b[0] === ya) - (a[0] === ya));
  return orden.map(([id, nombre], n) => { const l = RECETAS.filter((x) => x.momento === id); return `<section class="nu-g" style="--i:${n}"><h2>${nombre}${id === ya ? '<i class="nu-ya">Ahora</i>' : ""}</h2><div class="nu-car" data-noswipe role="group" aria-label="${nombre}">${l.map(tarjeta).join("")}</div></section>`; }).join("");
}
const plato = () => `<figure class="nu-foto"><img src="../assets/v/app/plate.webp" decoding="async" alt="Plato con mitad de verduras, un cuarto de pollo y un cuarto de papas con arroz"></figure>
  <p class="nu-p">Sirve para almuerzo y cena. Es una referencia, no hace falta que cada comida sea perfecta. Tocá un grupo para ver opciones.</p>
  <div class="nu-pl">${PLATO.map(([f, n, m, d, o], i) => `<details style="--i:${i}"><summary><span class="fr">${f}</span><span><b>${n}</b><small>${d}</small></span><em>${m}</em><i class="nu-ir" aria-hidden="true">›</i></summary><p>${o}</p></details>`).join("")}</div>
  <p class="nu-n">Las medidas son con tu mano: palma, puño y pulgar.</p>`;
const dudas = () => `<section class="nu-g"><h2>Cambios fáciles</h2>${CAMBIOS.map(plegable).join("")}</section>
  <section class="nu-g"><h2>Entre comidas</h2>${ENTRE_COMIDAS.map(plegable).join("")}</section>
  <section class="nu-g"><h2>Comer afuera</h2><ul class="nu-l nu-af">${AFUERA.map((x) => `<li>${x}</li>`).join("")}</ul></section>`;

let abierta = "recetas";
export function pintarNutricion(box, { hora = new Date().getHours() } = {}) {
  box.innerHTML = `<div class="nu-cab"><h1 class="pf-title">Nutrición</h1><img src="ui/rafaga/fijas/cara-risa.webp" alt="" width="40" height="50"></div>
    <div class="cm-sol desliza" role="tablist" aria-label="Nutrición">${TABS.map(([k, n]) => `<button type="button" role="tab" id="nu-t-${k}" data-nu="${k}" aria-controls="nu-panel" aria-selected="${k === abierta}">${n}</button>`).join("")}</div>
    <div id="nu-panel" role="tabpanel" aria-labelledby="nu-t-${abierta}"></div><p class="nu-n">Orientación general. No reemplaza un plan nutricional individual ni la consulta con profesionales.</p>`;
  const ver = () => {
    const p = box.querySelector("#nu-panel"); p.setAttribute("aria-labelledby", `nu-t-${abierta}`); p.innerHTML = abierta === "plato" ? plato() : abierta === "dudas" ? dudas() : recetas(hora);
    box.querySelectorAll("[data-nu]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.nu === abierta)));
  };
  box.onclick = (e) => { const t = e.target.closest("[data-nu]"); if (t) { abierta = t.dataset.nu; ver(); scrollTo({ top: 0, behavior: "instant" }); } }; // la barra es fija: cada pestaña empieza desde arriba
  ver();
}
/** Una receta entera. Devuelve false si el código no existe. */
export function pintarReceta(box, id) {
  const x = RECETAS.find((y) => y.id === id); if (!x) return false;
  const momento = MOMENTOS.find(([k]) => k === x.momento)[1], otras = RECETAS.filter((y) => y.momento === x.momento && y !== x);
  box.innerHTML = `<figure class="nu-foto alta"><img src="${x.foto}" alt="${x.nombre}" decoding="async"></figure><h1 class="nu-t">${x.nombre}</h1><p class="nu-m">${momento}</p>
    <section class="nu-g"><h2>Ingredientes</h2><ul class="nu-l">${x.ingredientes.map((i) => `<li>${i}</li>`).join("")}</ul></section>
    <section class="nu-g"><h2>Preparación</h2><p class="nu-pr">${x.preparacion}</p></section>
    <section class="nu-g"><h2>Más ideas para ${x.momento === "cena" ? "la" : "el"} ${x.momento}</h2><div class="nu-gr${otras.length % 2 ? " impar" : ""}">${otras.map(tarjeta).join("")}</div></section>`;
  return true;
}

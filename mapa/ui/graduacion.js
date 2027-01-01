/* Los 90 días: el recorrido completo de la persona y su diploma. No muestra puesto ni resultado:
   eso se conoce recién después de la revisión final. */
import { contar, encender, titular } from "./fiesta.js";
const nf = (n) => Math.round(n).toLocaleString("es-AR"), uno = (n, a, b) => n === 1 ? a : b;

/** `dia` arranca en 0. Sale el último día, cuando ya sumó, o al entrar después. Sin ningún registro no se festeja. */
export const seGradua = ({ dia, sumoHoy, entrenos, dias }) => (dia > 89 || (dia === 89 && sumoHoy)) && (entrenos > 0 || dias > 0);
export function resumenGraduacion({ dias, racha, kg, pasos, entrenos }) {
  return [[nf(dias), uno(dias, "día cumplido", "días cumplidos")], [nf(racha), uno(racha, "día de mejor racha", "días de mejor racha")], [nf(entrenos), uno(entrenos, "entreno", "entrenos")], ...(kg > 0 ? [[nf(kg), "kilos levantados"]] : []), [nf(pasos), "pasos"]];
}
export function abrirGraduacion({ nombre, filas, rafi, cofre, alCompartir, alCerrar }) {
  if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return null;
  const el = document.createElement("dialog"); let cerrado = false;
  el.className = "ci gr"; el.setAttribute("aria-label", "Terminaste los 90 días");
  el.innerHTML = `<img class="ci-arte" src="assets/banners/fase-4.webp" alt=""><div class="ci-in"><span class="gr-rafi">${rafi}</span><h2></h2>
    <dl>${filas.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join("")}</dl>
    <p>El resultado final se conoce después de la revisión.</p>
    <div class="ci-acts"><button type="button" class="sc-go" data-ci="compartir">Ver mi diploma</button><button type="button" class="bc-all" data-ci="seguir">${cofre ? "Abrir mi cofre de 90 días" : "Seguir"}</button></div></div>`;
  el.querySelector("h2").textContent = nombre ? `${nombre}, llegaste al día 90` : "Llegaste al día 90";
  document.body.append(el);
  const cerrar = () => { if (cerrado) return; cerrado = true; if (el.open) el.close(); el.remove(); };
  el.addEventListener("click", (e) => { const k = e.target.closest("[data-ci]")?.dataset.ci; if (!k) return; cerrar(); if (k === "compartir") alCompartir(); alCerrar(); });
  el.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); alCerrar(); });
  el.showModal(); el.scrollTop = 0; el.querySelector(".sc-go").focus({ preventScroll: true }); titular(el.querySelector("h2"));
  const estallar = encender(el, { escena: ".gr-rafi" }); setTimeout(() => el.isConnected && estallar(undefined, undefined, 90), 500); el.querySelectorAll("dd").forEach((d, i) => contar(d, { espera: 300 + i * 160, dura: 1200 }));
  return cerrar;
}

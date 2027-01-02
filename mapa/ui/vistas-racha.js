/* Las vistas de Rafi según cómo va la racha: cara, fondo, movimiento y una frase corta.
   Son dibujos propios de Rafi; el fondo y los efectos se arman con CSS (vistas-racha.css). */
import { etapa } from "./rafaga/rafi.js";
import { puestoEn } from "./rafaga/puestos.js";

const GRANDE = { alerta: "assets/rafi/alerta.webp", celebra: "assets/rafi/celebra.webp", enfocado: "assets/rafi/enfocado.webp" };
const caraSrc = (c) => GRANDE[c] || `ui/rafaga/fijas/${c === "dia-0" || c === "ceniza" ? "dia-0" : `cara-${c}`}.webp`;
/** Caras con animación propia. Con una prenda puesta manda la prenda, que va sobre el dibujo quieto. */
const ANIMADA = { triste: "triste", cerrados: "calma", guino: "animo", sorpresa: "sorpresa" };
const imagen = (c, alto, puesto) => { const quieta = `<img class="vr-cara" src="${caraSrc(c)}" alt="" width="240" height="${alto}">`;
  return ANIMADA[c] && !puesto ? `<picture><source media="(prefers-reduced-motion: no-preference)" srcset="assets/rafi/anima-${ANIMADA[c]}.webp">${quieta}</picture>` : quieta; };
/** `cara: null` muestra la llama viva del nivel. Una frase por día; al tocar a Rafi salen las otras. */
export const VISTAS = Object.freeze({
  dormida: { cara: "dia-0", fondo: "noche", efecto: "zzz", frases: ["Despertame con un entreno.", "Estoy a una chispa de prender."] },
  cortada: { cara: "ceniza", fondo: "lluvia", efecto: "lluvia", frases: ["Se apagó. Hoy la prendemos.", "Volvemos a empezar juntos.", "Un día alcanza para volver."] },
  manana: { cara: "calma", fondo: "amanecer", efecto: "sol", frases: ["Hoy toca entrenar.", "Buen día. ¿A qué hora vamos?", "Hoy sumamos un día más."] },
  tarde: { cara: "guino", fondo: "brasas", efecto: "brasas", frases: ["Te guardé el lugar para hoy.", "¿Entrenamos ahora?", "Todavía hay tiempo de sobra."] },
  peligro: { cara: "alerta", fondo: "alarma", efecto: "ondas", frases: ["¡No la dejes apagar!", "¡Ey! Falta el entreno de hoy.", "¡Me estoy enfriando!"] },
  ultima: { cara: "sorpresa", fondo: "incendio", efecto: "llamas", frases: ["¡Última oportunidad!", "¡Quedan pocas horas!", "¡Es ahora!"] },
  hecho: { cara: null, fondo: "", efecto: "halo", frases: ["¡Listo por hoy!", "Un día más, adentro.", "Así se cuida una racha."] },
  sumado: { cara: "risa", fondo: "campo", efecto: "brasas", frases: ["Caminando también sumamos.", "¡Meta de pasos cumplida!"] },
  descanso: { cara: "cerrados", fondo: "siesta", efecto: "zzz", frases: ["Hoy recupero energía.", "Descansar también es parte.", "Hoy, pasos y a dormir bien."] },
  escudo: { cara: "escudo", fondo: "hielo", efecto: "nieve", frases: ["Tu Escudo me cuidó.", "Un poco congelado, pero sigo.", "Descongelame con un entreno."] },
  cofre: { cara: "sorpresa", fondo: "foco", efecto: "foco", frases: ["¡Mañana hay cofre!", "Falta un solo día para el cofre."] },
  hito: { cara: "celebra", fondo: "fiesta", efecto: "papel", frases: ["¡Mirá hasta dónde llegamos!", "¡Subí de nivel!"] },
  record: { cara: "enfocado", fondo: "foco", efecto: "halo", frases: ["¡Es tu mejor racha!", "Nunca llegamos tan lejos."] },
  final: { cara: "guino", fondo: "fiesta", efecto: "papel", frases: ["Gracias por estos 90 días.", "Lo hicimos."] },
});
const HITOS = [7, 14, 21, 30, 60, 75, 90];

/** Qué vista corresponde. `estado` sale de `estadoRacha`; `hoy`: si el día ya sumó; `plan`: si hoy toca entrenar. */
export function vistaRacha({ estado, racha, mejor, antes = 0, hoy, plan, entrenado = false, hora, terminado = false, faltaCofre = 0 }) {
  if (terminado) return "final";
  if (estado === "escudo") return "escudo";
  if (!racha && !(plan && hora >= 18)) return mejor ? "cortada" : "dormida";
  if (plan && !hoy) return hora >= 21 ? "ultima" : hora >= 18 ? "peligro" : hora >= 12 ? "tarde" : "manana";
  if (!hoy) return "descanso";
  if (HITOS.includes(racha)) return "hito";
  if (faltaCofre === 1) return "cofre";
  if (racha === mejor && antes > 2 && racha > antes) return "record";
  return entrenado ? "hecho" : "sumado";
}
export const fraseVista = (id, i = 0) => VISTAS[id].frases[((i % VISTAS[id].frases.length) + VISTAS[id].frases.length) % VISTAS[id].frases.length];

const accesorio = (id, cara) => cara === "dia-0" || cara === "ceniza" || cara === "escudo" ? "" : puestoEn(id, GRANDE[cara] ? cara : `cara-${cara}`);
/** Una cara de Rafi con lo que lleve puesto, para los paneles de premio. */
export const caraRafi = (cara, puesto) => `<span class="fs-salto">${imagen(cara, 300, puesto)}${accesorio(puesto, cara)}</span>`;
const PIEZAS = { zzz: 3, lluvia: 12, brasas: 9, ondas: 3, llamas: 7, nieve: 10, papel: 14, sol: 1, foco: 1, halo: 1 };
export const efectoVista = (id) => { const e = VISTAS[id].efecto; return `<i class="vr-ef vr-${e}" aria-hidden="true">${Array.from({ length: PIEZAS[e] }, (_, i) => `<u style="--i:${i};--x:${(i * 37 + 9) % 97}%;--d:${(i * 53 % 100) / 100}"></u>`).join("")}</i>`; };
/** El dibujo de Rafi de una vista, tocable. */
export function rafiVista(id, { puesto = null, nivel = 0 } = {}) {
  const { cara } = VISTAS[id];
  const arte = cara === "escudo" ? '<img class="rk-hielo" src="assets/medallas/rafi-congelado.webp" alt="" width="150" height="168"><i class="vr-destello"></i>'
    : cara === "ceniza" ? `<i class="vr-ceniza">${imagen(cara, 300)}</i><i class="vr-humo"><u></u><u></u><u></u></i>` : imagen(cara, GRANDE[cara] ? 288 : 300, puesto) + accesorio(puesto, cara);
  return `<button type="button" class="vr-rafi" data-vista-rafi data-etapa="${etapa(nivel)}" aria-label="Tocar a Rafi"><span${GRANDE[cara] ? ' class="vr-g"' : ""}>${arte}</span></button>`;
}

/** Aviso de una sola vez cuando la racha se corta o la cuida el Escudo. `null` si no hay ventanas nativas. */
export function momentoRacha({ vista, titulo, texto, boton, puesto, nivel, alIr, alCerrar }) {
  if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return null;
  const el = document.createElement("dialog"); el.className = "vr-momento"; el.dataset.vista = VISTAS[vista].fondo; el.setAttribute("aria-label", titulo);
  el.innerHTML = `${efectoVista(vista)}<div class="vr-in"><div class="vr-esc">${vista === "cortada" ? `<span class="vr-adios" aria-hidden="true">${imagen("triste", 300)}</span>` : ""}${rafiVista(vista, { puesto, nivel })}</div><h2>${titulo}</h2><p>${texto}</p><button type="button" class="sc-go" data-vr="ir">${boton}</button><button type="button" class="bc-all" data-vr="no">Ahora no</button></div>`;
  let vivo = true; const cerrar = () => { if (!vivo) return; vivo = false; if (el.open) el.close(); el.remove(); };
  el.addEventListener("click", (e) => { const k = e.target.closest("[data-vr]")?.dataset.vr; if (!k) return; cerrar(); if (k === "ir") alIr(); alCerrar(); });
  el.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); alCerrar(); });
  document.body.append(el); el.showModal(); el.querySelector('[data-vr="ir"]').focus({ preventScroll: true }); return cerrar;
}
/** Tocar a Rafi: salta y dice otra cosa. */
export function tocarVista(boton, frase, id) {
  const i = (+frase.dataset.i || 0) + 1; frase.dataset.i = i; frase.textContent = fraseVista(id, i);
  boton.classList.remove("toca"); void boton.offsetWidth; boton.classList.add("toca");
}

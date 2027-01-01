// Rafi en el acceso: se asoma detrás del primer campo, cierra los ojos mientras escribís la contraseña
// y te saluda cuando entrás. Sin reloj propio: la respiración es CSS.
import { fija } from "./rafaga/rafi.js";

const SALUDO_MS = 1300;
const cara = nombre => fija(7, false, nombre);
let nombre = null, desde = 0;

export function ponerRafi(root) {
  const caja = root.querySelector(".auth-rafi"), aviso = root.querySelector("#auth-message");
  if (!caja) return;
  const caras = Object.fromEntries(["calma", "cerrados", "risa", "triste"].map(n => {
    const img = new Image(); img.src = cara(n); img.alt = ""; img.hidden = n !== "calma"; caja.append(img); return [n, img];
  }));
  const actualizar = () => {
    const foco = root.querySelector(".auth-clave input");
    const error = aviso?.dataset.state === "error" && aviso.textContent;
    const actual = foco && foco === root.ownerDocument.activeElement && foco.type === "password" ? "cerrados"
      : error ? "triste" : aviso?.dataset.state === "loading" ? "risa" : "calma";
    for (const [n, img] of Object.entries(caras)) img.hidden = n !== actual;
    caja.dataset.cara = actual;
  };
  const pantalla = caja.closest(".auth-limpia");
  for (const evento of ["focusin", "focusout", "click"]) pantalla.addEventListener(evento, () => queueMicrotask(actualizar));
  if (aviso) new MutationObserver(actualizar).observe(aviso, { childList: true, attributes: true, attributeFilter: ["data-state"] });
}

/** Deja listo el saludo para quien está entrando. Con null se descarta. */
export function prepararSaludo(quien) { nombre = quien === null ? null : String(quien || ""); desde = 0; }

/** La pantalla del saludo, o nada si no hay nadie entrando. */
export function pantallaSaludo() {
  if (nombre === null) return "";
  const texto = nombre.slice(0, 24).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  desde ||= Date.now();
  return `<section class="auth-hola" role="status"><img src="${cara("risa")}" alt=""><h1>¡Hola${texto ? `, ${texto}` : ""}!</h1><p>Estamos preparando tu entrada.</p></section>`;
}

/** Espera a que el saludo se haya visto antes de mostrar la app. */
export async function saludoVisto() {
  if (nombre === null) return;
  const falta = desde + SALUDO_MS - Date.now();
  if (falta > 0) await new Promise(listo => setTimeout(listo, falta));
  nombre = null; desde = 0;
}

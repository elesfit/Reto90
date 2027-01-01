// Rafi en el acceso. El cuerpo es la llama de siempre sin cara; los ojos y la boca son un dibujo aparte,
// así la mirada acompaña lo que se escribe. Respiración y parpadeo son CSS: acá solo cambia el estado.
const CUERPO = "ui/rafaga/fijas/cuerpo.webp";
const SALUDO_MS = 1300;
let nombre = null, desde = 0;

/** Rafi en el mismo cuadro de 480 × 600 que el resto de sus dibujos. */
export const rafiMarkup = (cara = "calma") => `<span class="rafi-vivo" data-cara="${cara}" aria-hidden="true"><img src="${CUERPO}" alt=""><svg viewBox="0 0 480 600" focusable="false">
  <g class="rf-abiertos"><path d="M206 385c8 1 14 9 13 23-1 15-8 25-18 25s-17-8-17-21c0-15 10-28 22-27Zm85 2c-8 1-14 9-13 23 1 15 8 25 18 25s17-8 17-21c0-15-10-28-22-27Z"/></g>
  <path class="rf-cerrados rf-linea" d="M185 411q18 16 36 0m54 2q18 16 36 0"/>
  <path class="rf-apretados rf-linea" d="M187 397l31 13-31 13m123-24-31 13 31 13"/>
  <path class="rf-mueca rf-linea" d="M234 443q5-7 10 0t10 0 10 0"/>
  <path class="rf-risa rf-linea" d="M185 413q18-22 36 0m54 2q18-22 36 0"/>
  <path class="rf-triste" d="M183 411q20-4 35-18 9 37-14 38-18 0-21-20Zm131 2q-20-4-35-18-9 37 14 38 18 0 21-20Z"/>
  <path class="rf-boca rf-linea" d="M237 438q11 8 22 0"/>
  <g class="rf-carcajada"><path class="rf-lengua" d="M236 451q12-10 24 0-12 12-24 0Z"/><path class="rf-linea" d="M230 433q18 5 36 0-1 22-18 22t-18-22Z"/></g>
  <path class="rf-puchero rf-linea" d="M234 448q14-14 28 0"/>
</svg></span>`;

/** Una sola lectura de la pantalla decide la cara. Rafi nunca mira la contraseña: con puntos cierra los ojos
    y, mientras esté a la vista, los aprieta y da vuelta la cara aunque se esté escribiendo en otro campo. */
export function ponerRafi(root) {
  const pantalla = root.querySelector(".auth-limpia"), rafi = pantalla?.querySelector(".rafi-vivo"), aviso = root.querySelector("#auth-message");
  if (!rafi) return;
  const actualizar = () => {
    const campo = pantalla.querySelector(".auth-field input:focus");
    const estado = aviso?.textContent ? aviso.dataset.state : "";
    const aLaVista = !!pantalla.querySelector('.auth-clave input[type="text"]');
    rafi.dataset.cara = aLaVista ? "nomira" : campo?.type === "password" ? "cerrados" : estado === "loading" ? "risa" : campo ? "mirando" : estado === "error" ? "triste" : "calma";
    // Recorre el renglón: de la izquierda a la derecha a medida que crece lo escrito.
    if (campo) rafi.style.setProperty("--mira", (Math.min(campo.value.length, 22) / 11 - 1).toFixed(2));
  };
  for (const evento of ["focusin", "focusout", "input", "click"]) pantalla.addEventListener(evento, () => setTimeout(actualizar));
  if (aviso) new MutationObserver(actualizar).observe(aviso, { childList: true, attributes: true, attributeFilter: ["data-state"] });
}

/** Con el teclado abierto queda solo lo necesario para escribir y enviar, sin desplazamiento. */
export function seguirTeclado(root, ventana = window) {
  const vista = ventana.visualViewport;
  if (!vista) return;
  const medir = () => {
    const teclado = !root.hidden && !!root.querySelector(".auth-field input:focus") && vista.height < 560 && vista.scale < 1.05;
    root.classList.toggle("con-teclado", teclado);
    root.classList.toggle("muy-bajo", teclado && vista.height < 430);
    if (teclado) { root.style.setProperty("--alto-visible", `${Math.floor(vista.height)}px`); ventana.scrollTo(0, 0); }
    else root.style.removeProperty("--alto-visible");
  };
  vista.addEventListener("resize", medir);
  root.addEventListener("focusin", () => setTimeout(medir));
}

/** Deja listo el saludo para quien está entrando. Con null se descarta. */
export function prepararSaludo(quien) { nombre = quien === null ? null : String(quien || ""); desde = 0; }

/** La pantalla del saludo, o nada si no hay nadie entrando. */
export function pantallaSaludo() {
  if (nombre === null) return "";
  const texto = nombre.slice(0, 24).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  desde ||= Date.now();
  return `<section class="auth-hola" role="status">${rafiMarkup("risa")}<h1>¡Hola${texto ? `, ${texto}` : ""}!</h1><p>Estamos preparando tu entrada.</p></section>`;
}

/** Espera a que el saludo se haya visto antes de mostrar la app. */
export async function saludoVisto() {
  if (nombre === null) return;
  const falta = desde + SALUDO_MS - Date.now();
  if (falta > 0) await new Promise(listo => setTimeout(listo, falta));
  nombre = null; desde = 0;
}

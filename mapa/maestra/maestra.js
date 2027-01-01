/* App maestra: la lista de festejos, el visor y las notas de Leandro. Las notas quedan en este celular. */
import { ESCENAS, GRUPOS, escena } from "./escenas.js";
import { puedeVerse } from "./permiso.js";

const $ = (s) => document.querySelector(s), CLAVE = "elesfit-maestra";
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const FILTROS = [["", "Todas"], ["falta", "Sin ver"], ["no", "A cambiar"]];
let notas = {}, filtro = "", actual = "", tema = "dark", reloj = 0;
try { notas = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { /* primera vez */ }
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(notas)); } catch { $("#estado").textContent = "No se pudo guardar en este celular."; } };
const entra = (e) => !filtro || (filtro === "falta" ? !notas[e.id]?.voto : notas[e.id]?.voto === filtro);
const visibles = () => { const l = ESCENAS.filter(entra); return l.some((e) => e.id === actual) ? l : ESCENAS; };

function pintar() {
  const abiertos = new Set([...document.querySelectorAll("details[open]")].map((d) => d.dataset.g));
  $("#cuenta").textContent = `${ESCENAS.filter((e) => notas[e.id]?.voto).length} de ${ESCENAS.length} revisadas`;
  $("#filtros").innerHTML = FILTROS.map(([id, t]) => `<button type="button" data-f="${id}" aria-pressed="${filtro === id}">${t}</button>`).join("");
  $("#grupos").innerHTML = GRUPOS.map((g) => { const l = g.escenas.filter(entra); if (!l.length) return "";
    return `<details data-g="${g.id}"${abiertos.has(g.id) || filtro === "no" ? " open" : ""}><summary>${g.nombre}<small>${g.escenas.filter((e) => notas[e.id]?.voto).length}/${g.escenas.length}</small></summary><ul>${l.map((e) => { const n = notas[e.id] || {};
      return `<li><button type="button" data-e="${e.id}" data-voto="${n.voto || ""}"><span>${esc(e.nombre)}${n.nota ? `<small>${esc(n.nota)}</small>` : ""}</span><i>${n.voto === "si" ? "Me gusta" : n.voto === "no" ? "Cambiar" : "Ver"}</i></button></li>`; }).join("")}</ul></details>`; }).join("") || "<p>No hay escenas en este filtro.</p>";
}
function pintarVoto() {
  const n = notas[actual] || {};
  $("#gusta").setAttribute("aria-pressed", String(n.voto === "si")); $("#cambiar").setAttribute("aria-pressed", String(n.voto === "no"));
}
function cargar() {
  clearTimeout(reloj); $("#marco iframe")?.remove();
  const aviso = $("#cargando"), f = document.createElement("iframe"); aviso.textContent = "Abriendo…";
  f.title = escena(actual).nombre; f.allow = "autoplay"; f.style.visibility = "hidden";
  f.src = `escena.html?e=${actual}&tema=${tema}`; $("#marco").append(f);
  reloj = setTimeout(() => { aviso.textContent = "No se pudo abrir. Revisá tu conexión y tocá «Ver de nuevo»."; }, 20000);
}
function ver(id) {
  const e = escena(id); if (!e) return; actual = id;
  $("#v-nombre").textContent = e.nombre; $("#v-grupo").textContent = e.grupo; $("#caja-nota").hidden = true; pintarVoto();
  $("#visor").hidden = false; $("#lista").inert = true; document.body.style.overflow = "hidden"; cargar();
}
function cerrar() { clearTimeout(reloj); $("#marco iframe")?.remove(); $("#visor").hidden = true; $("#lista").inert = false; document.body.style.overflow = ""; pintar(); document.querySelector(`[data-e="${actual}"]`)?.focus(); }
function mover(d) { const l = visibles(), i = l.findIndex((e) => e.id === actual); ver(l[(i + d + l.length) % l.length].id); history.replaceState({ e: actual }, "", `#${actual}`); }
function votar(voto) { notas[actual] = { ...notas[actual], voto }; guardar(); pintarVoto(); }

function texto() {
  const l = ESCENAS.filter((e) => notas[e.id]?.voto === "no"), bien = ESCENAS.filter((e) => notas[e.id]?.voto === "si");
  return [`App maestra: ${bien.length} me gustan, ${l.length} a cambiar, ${ESCENAS.length - bien.length - l.length} sin revisar.`, ...(l.length ? ["", "A cambiar:"] : []), ...l.map((e) => `- ${e.grupo} › ${e.nombre}: ${notas[e.id].nota || "sin detalle"}`)].join("\n");
}
if (!puedeVerse(location)) {
  $("#lista").innerHTML = "<h1>App maestra</h1><p>Se abre solo desde la app de prueba.</p>";
} else {
  pintar();
  addEventListener("message", (m) => {
    const f = $("#marco iframe"); if (m.origin !== location.origin || !f || m.source !== f.contentWindow || m.data?.id !== actual) return;
    clearTimeout(reloj); f.style.visibility = ""; $("#cargando").textContent = m.data.maestra === "error" ? "Esta escena falló. Marcala en «Cambiar» así la reviso." : ""; if (m.data.maestra === "error") f.remove();
  });
  $("#filtros").onclick = (ev) => { const b = ev.target.closest("[data-f]"); if (b) { filtro = b.dataset.f; pintar(); } };
  $("#grupos").onclick = (ev) => { const b = ev.target.closest("[data-e]"); if (b) { history.pushState({ e: b.dataset.e }, "", `#${b.dataset.e}`); ver(b.dataset.e); } };
  $("#cerrar").onclick = () => history.state?.e ? history.back() : cerrar();
  addEventListener("popstate", () => { if (!$("#visor").hidden && !history.state?.e) cerrar(); });
  $("#repetir").onclick = cargar; $("#antes").onclick = () => mover(-1); $("#despues").onclick = () => mover(1);
  $("#tema").onclick = () => { tema = tema === "dark" ? "light" : "dark"; cargar(); };
  $("#gusta").onclick = () => { votar("si"); $("#caja-nota").hidden = true; };
  $("#cambiar").onclick = () => { votar("no"); $("#nota").value = notas[actual].nota || ""; $("#caja-nota").hidden = false; $("#nota").focus(); };
  $("#guardar").onclick = () => { notas[actual].nota = $("#nota").value.trim(); guardar(); $("#caja-nota").hidden = true; };
  $("#copiar").onclick = async () => { const t = texto(); try { await navigator.clipboard.writeText(t); $("#estado").textContent = "Listo, copiado. Pegámelo en el chat."; } catch { $("#estado").textContent = t; } };
}

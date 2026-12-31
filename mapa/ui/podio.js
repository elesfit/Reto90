/* Tabla provisional del ranking: podio, filtro «Siguiendo» y cuánto falta para el puesto de arriba.
   Los puestos y puntos son los que manda el servidor: acá no se calcula ninguno.
   Foto y perfil tocable solo si el servidor mandó `who`; si no, la inicial. La propia sale del celular: `yo.cara(clase)`. */
import { avatar } from "./personajes.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const n = (v) => new Intl.NumberFormat("es-AR").format(v);
const sigo = (r) => ["enviada", "amigo"].includes(r.relation);
const PRIMERAS = 10;

export const conPuesto = (r) => Number.isInteger(r?.rank) && r.rank > 0 && Number.isInteger(r.total) && r.total > 0 && r.total <= 10000;
/** Los tres primeros. Con empates que no entran en tres lugares no hay podio: nadie queda afuera por orden de lista. */
export function podioDe(rows) {
  const top = rows.filter((r) => conPuesto(r) && r.rank <= 3);
  return top.length && top.length <= 3 ? top : [];
}
/** El puesto de arriba más cercano y los puntos que faltan para igualarlo. */
export function proximoPuesto(rows) {
  const yo = rows.find((r) => r.me); if (!conPuesto(yo) || yo.rank === 1) return null;
  const arriba = rows.filter((r) => conPuesto(r) && r.total > yo.total).sort((a, b) => a.total - b.total)[0];
  return arriba ? { puesto: arriba.rank, faltan: arriba.total - yo.total } : null;
}
const nombre = (r, propio) => (r.me && propio) || r.name;
const mia = (r, clase, yo) => (r.me && yo?.cara?.(clase)) || "";
const cara = (r, clase, propio, yo) => mia(r, clase, yo) || (r.who ? avatar(r.look, r.who, clase) : `<span class="rk-ini${clase ? ` ${clase}` : ""}" aria-hidden="true">${esc([...nombre(r, propio).trim()][0] || "·").toUpperCase()}</span>`);
const tocable = (r, dentro, clase, aria = "") => r.who ? `<button type="button" class="${clase}" data-persona="${esc(r.who)}"${aria ? ` aria-label="${esc(aria)}"` : ""}>${dentro}</button>` : `<span class="${clase}">${dentro}</span>`;

/* Corona y laureles del primer puesto. */
const hoja = (k, lado) => { const g = 112 + k * 21, a = g * Math.PI / 180, x = 60 + lado * Math.cos(a) * 51, y = 60 + Math.sin(a) * 51; return `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${lado > 0 ? g - 62 : 242 - g})" d="M0-11C6-5 6 5 0 11-6 5-6-5 0-11Z"/>`; };
const LAUREL = `<svg class="rk-laurel" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="rk-oro" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0b8"/><stop offset=".5" stop-color="#f2b632"/><stop offset="1" stop-color="#a8690c"/></linearGradient></defs><g fill="url(#rk-oro)">${[0, 1, 2, 3, 4, 5].map((k) => hoja(k, 1) + hoja(k, -1)).join("")}</g></svg>`;
export const CORONA = '<svg class="rk-corona" viewBox="0 0 48 36" aria-hidden="true"><defs><linearGradient id="rk-oro2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0b8"/><stop offset=".5" stop-color="#f2b632"/><stop offset="1" stop-color="#a8690c"/></linearGradient></defs><path fill="url(#rk-oro2)" d="M5 11.500 14.500 19 24 5l9.500 14L43 11.500 39.500 29a2.500 2.500 0 0 1-2.400 2H10.900a2.500 2.500 0 0 1-2.400-2Z"/><circle cx="5" cy="9" r="3" fill="#ffd977"/><circle cx="24" cy="4" r="3.400" fill="#fff0b8"/><circle cx="43" cy="9" r="3" fill="#ffd977"/><circle cx="24" cy="24" r="2.600" fill="#c4182a"/></svg>';
const marco = (r, dentro) => `<span class="rk-cara">${r.rank === 1 ? LAUREL + CORONA : ""}${dentro}</span>`;

function podio(top, propio, yo) {
  return `<ol class="rk-pod" aria-label="Podio provisional">${top.map((r, i) => `<li class="rk-l${i + 1} rk-n${r.rank}${r.me ? " yo" : ""}">${tocable(r,
    `${marco(r, cara(r, "", propio, yo))}<span class="ba"><i>${r.rank}º</i><b>${esc(nombre(r, propio))}</b><small>${r.me ? "vos · " : ""}${n(r.total)}</small></span>`, "rk-t", `Puesto ${r.rank}: ${nombre(r, propio)}${r.me ? ", vos" : ""}, ${n(r.total)} puntos. Ver perfil`)}</li>`).join("")}</ol>`;
}
function fila(r, propio, yo) {
  const ok = conPuesto(r);
  return `<tr class="${r.me ? "propio" : ""}"><td>${ok ? `${r.rank}º` : "—"}</td>
    <th scope="row">${tocable(r, `${cara(r, "sm", propio, yo)}<span class="rk-nom"><span>${esc(nombre(r, propio))}${r.me ? " · vos" : ""}</span>${ok ? "" : `<small>${esc(r.reason || "Sin datos verificados")}</small>`}</span>`, "rk-q")}</th>
    <td>${ok ? n(r.total) : "—"}</td></tr>`;
}
/** `vista`: { filtro: "todos" | "siguiendo", todo: bool } */
export function tabla(todas, vista = {}, propio = "", mio = null) {
  const rows = todas.filter((r) => typeof r?.name === "string"), miembro = rows.some((r) => r.who), solo = miembro && vista.filtro === "siguiendo";
  const top = podioDe(rows), resto = solo ? rows.filter((r) => r.me || sigo(r)) : rows.filter((r) => !top.includes(r));
  const corta = !vista.todo && resto.length > PRIMERAS + 2, lista = corta ? resto.slice(0, PRIMERAS) : resto, yo = corta && resto.slice(PRIMERAS).find((r) => r.me), meta = proximoPuesto(rows);
  const nadie = solo && !resto.some((r) => !r.me);
  return `${top.length ? podio(top, propio, mio) : ""}
    ${meta ? `<p class="rk-meta">Te ${meta.faltan === 1 ? "falta <b>1 punto</b>" : `faltan <b>${n(meta.faltan)} puntos</b>`} para alcanzar el puesto ${meta.puesto}.</p>` : ""}
    ${miembro ? `<div class="cm-sol desliza rk-filtro" role="radiogroup" aria-label="A quién mostrar en la lista">${[["todos", "Todos"], ["siguiendo", "Siguiendo"]].map(([k, t]) => `<button type="button" role="radio" data-rk="${k}" aria-checked="${solo === (k === "siguiendo")}">${t}</button>`).join("")}</div>` : ""}
    ${resto.length || !rows.length ? `<table class="rk-tabla" aria-label="Tabla provisional"><thead><tr><th>Puesto</th><th>Participante</th><th>Puntos</th></tr></thead>
      <tbody>${lista.map((r) => fila(r, propio, mio)).join("")}${yo ? fila(yo, propio, mio) : ""}${rows.length ? "" : '<tr><td colspan="3">Todavía no hay participantes.</td></tr>'}</tbody></table>` : ""}
    ${nadie ? '<p class="rk-meta">Nadie de los que seguís está en la tabla todavía.</p>' : ""}
    ${corta ? `<button type="button" class="rk-todos" data-rk="todo">Ver a los ${rows.length}</button>` : ""}`;
}

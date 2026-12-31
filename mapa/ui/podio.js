/* Tabla provisional del ranking: podio, filtro «Siguiendo» y cuánto falta para el puesto de arriba.
   Los puestos y puntos son los que manda el servidor: acá no se calcula ninguno.
   Foto y perfil tocable solo si el servidor mandó `who`; si no, la inicial. */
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
const cara = (r, clase, propio) => r.who ? avatar(r.look, r.who, clase) : `<span class="rk-ini${clase ? ` ${clase}` : ""}" aria-hidden="true">${esc([...nombre(r, propio).trim()][0] || "·").toUpperCase()}</span>`;
const tocable = (r, dentro, clase, aria = "") => r.who ? `<button type="button" class="${clase}" data-persona="${esc(r.who)}"${aria ? ` aria-label="${esc(aria)}"` : ""}>${dentro}</button>` : `<span class="${clase}">${dentro}</span>`;

function podio(top, propio) {
  return `<ol class="rk-pod" aria-label="Podio provisional">${top.map((r, i) => `<li class="rk-l${i + 1} rk-n${r.rank}${r.me ? " yo" : ""}">${tocable(r,
    `${cara(r, "", propio)}<span class="ba"><i>${r.rank}º</i><b>${esc(nombre(r, propio))}</b><small>${r.me ? "vos · " : ""}${n(r.total)}</small></span>`, "rk-t", `Puesto ${r.rank}: ${nombre(r, propio)}${r.me ? ", vos" : ""}, ${n(r.total)} puntos. Ver perfil`)}</li>`).join("")}</ol>`;
}
function fila(r, propio) {
  const ok = conPuesto(r);
  return `<tr class="${r.me ? "propio" : ""}"><td>${ok ? `${r.rank}º` : "—"}</td>
    <th scope="row">${tocable(r, `${cara(r, "sm", propio)}<span class="rk-nom"><span>${esc(nombre(r, propio))}${r.me ? " · vos" : ""}</span>${ok ? "" : `<small>${esc(r.reason || "Sin datos verificados")}</small>`}</span>`, "rk-q")}</th>
    <td>${ok ? n(r.total) : "—"}</td></tr>`;
}
/** `vista`: { filtro: "todos" | "siguiendo", todo: bool } */
export function tabla(todas, vista = {}, propio = "") {
  const rows = todas.filter((r) => typeof r?.name === "string"), miembro = rows.some((r) => r.who), solo = miembro && vista.filtro === "siguiendo";
  const top = podioDe(rows), resto = solo ? rows.filter((r) => r.me || sigo(r)) : rows.filter((r) => !top.includes(r));
  const corta = !vista.todo && resto.length > PRIMERAS + 2, lista = corta ? resto.slice(0, PRIMERAS) : resto, yo = corta && resto.slice(PRIMERAS).find((r) => r.me), meta = proximoPuesto(rows);
  const nadie = solo && !resto.some((r) => !r.me);
  return `${top.length ? podio(top, propio) : ""}
    ${meta ? `<p class="rk-meta">Te ${meta.faltan === 1 ? "falta <b>1 punto</b>" : `faltan <b>${n(meta.faltan)} puntos</b>`} para alcanzar el puesto ${meta.puesto}.</p>` : ""}
    ${miembro ? `<div class="cm-sol desliza rk-filtro" role="radiogroup" aria-label="A quién mostrar en la lista">${[["todos", "Todos"], ["siguiendo", "Siguiendo"]].map(([k, t]) => `<button type="button" role="radio" data-rk="${k}" aria-checked="${solo === (k === "siguiendo")}">${t}</button>`).join("")}</div>` : ""}
    ${resto.length || !rows.length ? `<table class="rk-tabla" aria-label="Tabla provisional"><thead><tr><th>Puesto</th><th>Participante</th><th>Puntos</th></tr></thead>
      <tbody>${lista.map((r) => fila(r, propio)).join("")}${yo ? fila(yo, propio) : ""}${rows.length ? "" : '<tr><td colspan="3">Todavía no hay participantes.</td></tr>'}</tbody></table>` : ""}
    ${nadie ? '<p class="rk-meta">Nadie de los que seguís está en la tabla todavía.</p>' : ""}
    ${corta ? `<button type="button" class="rk-todos" data-rk="todo">Ver a los ${rows.length}</button>` : ""}`;
}

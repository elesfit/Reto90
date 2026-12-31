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
/* Pedestal de metal: tapa con luz, cuerpo con remaches rojos y placa con el número. `n` elige oro, plata o bronce. */
const METAL = { 1: ["#fff0b8", "#f2b632", "#7a4a08", "#ffca4d"], 2: ["#ffffff", "#aeb4bd", "#454a52", "#e8edf5"], 3: ["#ffd9b8", "#c07a48", "#552c14", "#ff9d5c"], 0: ["#8d8d95", "#3a3a41", "#121215", "#e6454d"] };
export function pedestal(n, numero = "") {
  const [a, b, c, luz] = METAL[n] || METAL[0], id = `pd${n}`, oscuro = n === 1 || !n;
  return `<svg class="rk-ped" viewBox="0 0 200 124" aria-hidden="true"><defs>
    <linearGradient id="${id}b" x1="0" x2="1" y1="0" y2="0"><stop stop-color="${c}"/><stop offset=".28" stop-color="${b}"/><stop offset=".5" stop-color="${a}"/><stop offset=".72" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
    <linearGradient id="${id}s" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#0c0c0f"/><stop offset=".5" stop-color="#4a4a52"/><stop offset="1" stop-color="#0c0c0f"/></linearGradient>
    <radialGradient id="${id}t" cx=".5" cy=".4" r=".62"><stop stop-color="${luz}" stop-opacity=".75"/><stop offset=".5" stop-color="${luz}" stop-opacity=".18"/><stop offset="1" stop-color="${luz}" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="100" cy="100" rx="98" ry="22" fill="#000" opacity=".55"/>
    <path d="M6 66v22c0 17 42 30 94 30s94-13 94-30V66Z" fill="url(#${id}${oscuro ? "s" : "b"})"/><path d="M6 86c0 17 42 30 94 30s94-13 94-30v4c0 17-42 30-94 30S6 107 6 90Z" fill="url(#${id}b)"/>
    <path d="M18 44v20c0 15 37 27 82 27s82-12 82-27V44Z" fill="url(#${id}${oscuro ? "s" : "b"})"/><path d="M18 62c0 15 37 27 82 27s82-12 82-27" fill="none" stroke="${b}" stroke-width="2.500"/>
    <ellipse cx="100" cy="42" rx="82" ry="27" fill="url(#${id}b)"/><ellipse cx="100" cy="42" rx="74" ry="23" fill="#101014"/><ellipse cx="100" cy="42" rx="62" ry="18" fill="#1d1d22" stroke="${luz}" stroke-width="2.500"/><ellipse cx="100" cy="42" rx="62" ry="18" fill="url(#${id}t)"/>
    ${[-1, 1].map((k) => `<g transform="translate(${100 + k * 62} 84) skewY(${k * -16})"><rect x="-13" y="-15" width="26" height="30" rx="4" fill="url(#${id}b)"/><rect x="-7" y="-9" width="14" height="18" rx="2" fill="#ff3b46"/><rect x="-7" y="-9" width="14" height="6" rx="2" fill="#ff9a9f"/></g>`).join("")}
    ${numero ? `<path d="M100 60l25 13v28l-25 15-25-15V73Z" fill="url(#${id}b)" stroke="${c}" stroke-width="2"/><path d="M100 66l20 10v22l-20 12-20-12V76Z" fill="none" stroke="#fff" stroke-opacity=".45"/><text x="100" y="98" text-anchor="middle" font-family="Oswald,sans-serif" font-weight="700" font-size="27" fill="#1a0d05">${numero}</text>` : ""}</svg>`;
}
const marco = (r, dentro) => `<span class="rk-cara">${r.rank === 1 ? LAUREL + CORONA : ""}${dentro}</span>`;

function podio(top, propio, yo) {
  return `<ol class="rk-pod" aria-label="Podio provisional">${top.map((r, i) => `<li class="rk-l${i + 1} rk-n${r.rank}${r.me ? " yo" : ""}">${tocable(r,
    `${marco(r, cara(r, "", propio, yo))}<span class="ba">${pedestal(r.rank, `${r.rank}º`)}<i class="rk-oculto">${r.rank}º</i><b>${esc(nombre(r, propio))}</b><small>${r.me ? "vos · " : ""}${n(r.total)} pts</small></span>`, "rk-t", `Puesto ${r.rank}: ${nombre(r, propio)}${r.me ? ", vos" : ""}, ${n(r.total)} puntos. Ver perfil`)}</li>`).join("")}</ol>`;
}
function fila(r, propio, yo) {
  const ok = conPuesto(r);
  return `<tr class="${r.me ? "propio" : ""}"${r.me ? " data-mio" : ""}><td>${ok ? `${r.rank}º` : "—"}</td>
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

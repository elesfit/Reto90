// Los indicadores comparten las cajas del contenido y no agregan controles al foco.
export function iniciarCarga(panel, plantilla) {
  panel.setAttribute("aria-busy", "true");
  quitarAviso(panel);
  if (!panel.childElementCount) panel.innerHTML = plantilla();
}

export function quitarAviso(panel) {
  const previo = panel.previousElementSibling;
  if (previo?.classList.contains("carga-aviso")) previo.remove();
}

export function terminarCarga(panel, mensaje, reintentar) {
  panel.querySelectorAll("[data-carga]").forEach(el => el.remove());
  panel.setAttribute("aria-busy", "false");
  if (mensaje) panel.before(avisoCarga(mensaje, reintentar));
}

export function avisoCarga(mensaje, reintentar) {
  const aviso = document.createElement("div"), boton = document.createElement("button");
  aviso.className = "carga-aviso";
  aviso.setAttribute("role", "status");
  boton.type = "button";
  boton.textContent = "Reintentar";
  boton.onclick = reintentar;
  aviso.append(mensaje, boton);
  return aviso;
}

const lineas = '<span class="carga-lineas"><i class="carga-gris"></i><i class="carga-gris"></i></span>';
export function muroGris(soloLectura) {
  const historia = '<div><i class="carga-gris"></i><i class="carga-gris"></i></div>';
  const post = `<div class="carga-post"><header><div class="cm-quien"><i class="cm-av carga-gris"></i>${lineas}</div></header>
    <div class="cm-hero carga-gris"></div><footer><i class="carga-gris"></i></footer></div>`;
  return `<div data-carga aria-hidden="true">
    <div class="cm-cab"><h1>Comunidad</h1><i class="carga-gris"></i><i class="carga-gris"></i></div>
    <div class="carga-gente">${historia.repeat(6)}</div>
    ${soloLectura ? "" : '<div class="carga-escribir"><i class="carga-gris"></i><i class="carga-gris"></i></div>'}
    <div class="cm-sol carga-tabs">${'<i class="carga-gris"></i>'.repeat(3)}</div>${post.repeat(2)}</div>`;
}

export function comentariosGris() {
  const fila = `<div class="cm-hilo carga-comentario"><i class="cm-av sm carga-gris"></i>${lineas}</div>`;
  return `<div data-carga aria-hidden="true">${fila.repeat(3)}</div>`;
}

export function rankingGris(tabla, explicacion) {
  const lugares = [2,1,3].map(n => `<div class="rk-p rk-p${n}"><span class="fig carga-gris"></span><span class="ba carga-gris"></span></div>`).join("");
  const fila = '<li><i class="carga-gris"></i><i class="carga-gris"></i><i class="carga-gris"></i></li>';
  return `<div data-carga aria-hidden="true" class="rt-pod${tabla ? "" : " vacio"}">${tabla ? "" : lineas}${lugares}</div>`
    + (tabla ? `<ol data-carga aria-hidden="true" class="rk-rows">${fila.repeat(5)}</ol>`
      : `<div data-carga aria-hidden="true" class="carga-puntos">${explicacion}</div>`);
}

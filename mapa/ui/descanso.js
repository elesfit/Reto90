/* Temporizador de descanso entre series (solo visual, no guarda nada del reto).
   Arranca al completar una serie. Cuenta contra la hora real, así sigue bien
   aunque el celular bloquee la pantalla. La duración elegida (±15 s) se recuerda
   solo en este dispositivo. */
(function () {
  "use strict";
  var KEY = "elesfit-rest-s", DEF = 90, MIN = 15, MAX = 300;
  var el, tEl, fill, live, end = 0, total = DEF, tick = 0, doneT = 0;

  function dur() {
    try { var v = parseInt(localStorage.getItem(KEY), 10); if (v >= MIN && v <= MAX) return v; } catch (e) {}
    return DEF;
  }
  function keep(v) { try { localStorage.setItem(KEY, String(v)); } catch (e) {} }
  function mmss(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

  function build() {
    if (el) return;
    el = document.createElement("div");
    el.className = "rest-timer"; el.id = "rest"; el.hidden = true;
    el.setAttribute("role", "group"); el.setAttribute("aria-label", "Descanso entre series");
    el.innerHTML =
      '<span class="rest-l">Descanso</span>' +
      '<button type="button" class="rest-b" data-d="-15" aria-label="Restar 15 segundos">−15</button>' +
      '<b class="rest-t" aria-hidden="true">1:30</b>' +
      '<button type="button" class="rest-b" data-d="15" aria-label="Sumar 15 segundos">+15</button>' +
      '<button type="button" class="rest-x" aria-label="Terminar descanso"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '<i class="rest-bar" aria-hidden="true"><i></i></i>' +
      '<span class="rest-live" aria-live="polite"></span>';
    document.body.appendChild(el);
    tEl = el.querySelector(".rest-t"); fill = el.querySelector(".rest-bar>i"); live = el.querySelector(".rest-live");
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.classList.contains("rest-x")) { stop(); return; }
      var d = +b.dataset.d, left = (end - Date.now()) / 1000;
      if (left <= 0) return;
      var next = Math.min(MAX, Math.max(5, left + d));
      end = Date.now() + next * 1000;
      total = Math.min(MAX, Math.max(MIN, total + d)); keep(total);
      paint();
    });
    document.addEventListener("visibilitychange", function () { if (!document.hidden && end) paint(); });
  }

  function paint() {
    var left = (end - Date.now()) / 1000;
    if (left <= 0) { finish(); return; }
    tEl.textContent = mmss(left);
    fill.style.transform = "scaleX(" + Math.min(1, left / total).toFixed(4) + ")";
  }

  function finish() {
    clearInterval(tick); tick = 0; end = 0;
    el.classList.add("done"); tEl.textContent = "¡Dale!";
    fill.style.transform = "scaleX(0)";
    live.textContent = "Terminó el descanso. Seguí con la próxima serie.";
    try { if (navigator.vibrate) navigator.vibrate([180, 90, 180]); } catch (e) {}
    clearTimeout(doneT); doneT = setTimeout(stop, 2600);
  }

  function start() {
    build();
    clearTimeout(doneT); clearInterval(tick);
    total = dur(); end = Date.now() + total * 1000;
    el.classList.remove("done"); live.textContent = "";
    el.hidden = false; paint();
    tick = setInterval(paint, 250);
  }

  function stop() {
    clearInterval(tick); clearTimeout(doneT); tick = 0; end = 0;
    if (el) { el.hidden = true; el.classList.remove("done"); }
  }

  // Si se cierra la hoja de entrenamiento, el descanso se va con ella.
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#s-close")) stop(); });

  window.ElesfitRest = { start: start, stop: stop };
})();

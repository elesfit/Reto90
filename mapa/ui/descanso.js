/* Temporizador de descanso entre series (solo visual, no guarda nada en la cuenta).
   Arranca con un anillo rojo de 90 segundos al marcar una serie hecha, permite
   pausar, sumar o restar 15 s y saltar, vibra al terminar y se cierra al marcar la serie siguiente. */
(function () {
  "use strict";
  var DEF = 90, MAX = 300, R = 26, CIRC = 2 * Math.PI * R;
  var el, tEl, subEl, ring, pauseBtn, skipBtn, live;
  var end = 0, total = DEF, rem = DEF, paused = false, tick = 0, doneT = 0, conto = 0;

  function mmss(s) {
    s = Math.max(0, Math.ceil(s));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  function build() {
    if (el) return;
    el = document.createElement("div");
    el.className = "rest-timer";
    el.id = "rest";
    el.hidden = true;
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", "Temporizador de descanso");
    el.innerHTML =
      '<div class="rest-ring" aria-hidden="true">' +
        '<svg viewBox="0 0 62 62">' +
          '<circle class="rest-track" cx="31" cy="31" r="' + R + '"/>' +
          '<circle class="rest-arc" cx="31" cy="31" r="' + R + '" stroke-dasharray="' + CIRC.toFixed(2) + '" stroke-dashoffset="0"/>' +
        '</svg>' +
        '<img class="rest-rafi calma" src="ui/rafaga/fijas/chico-cerrados.webp" alt="">' +
        '<img class="rest-rafi listo" src="ui/rafaga/fijas/cara-decidido.webp" alt="">' +
      '</div>' +
      '<div class="rest-meta">' +
        '<b class="rest-t">1:30</b>' +
        '<small class="rest-sub">Descansá</small>' +
      '</div>' +
      '<button type="button" class="rest-b rest-pause" data-act="pause" aria-pressed="false" aria-label="Pausar descanso">Pausa</button>' +
      '<div class="rest-acts">' +
        '<button type="button" class="rest-b rest-menos" data-act="menos" aria-label="Restar 15 segundos">−15 s</button>' +
        '<button type="button" class="rest-b rest-add" data-act="add" aria-label="Sumar 15 segundos">+15 s</button>' +
        '<button type="button" class="rest-b rest-skip" data-act="skip" aria-label="Saltar descanso">Saltar</button>' +
      '</div>' +
      '<span class="rest-live" aria-live="polite"></span>';
    document.body.appendChild(el);
    tEl = el.querySelector(".rest-t");
    subEl = el.querySelector(".rest-sub");
    ring = el.querySelector(".rest-arc");
    pauseBtn = el.querySelector(".rest-pause");
    skipBtn = el.querySelector(".rest-skip");
    live = el.querySelector(".rest-live");

    el.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var act = b.dataset.act;
      if (act === "skip") { stop(); return; }
      if (act === "pause") { if (paused) resume(); else pause(); return; }
      if (act === "add") { add(15); return; }
      // Con menos de 15 segundos por delante, restar es lo mismo que saltarlo.
      if (act === "menos") { if (leftSec() <= 15) stop(); else add(-15); }
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !paused && end) paint();
    });
  }

  function leftSec() {
    if (paused) return rem;
    return end ? (end - Date.now()) / 1000 : 0;
  }

  function paint() {
    var left = leftSec();
    if (!paused && left <= 0) { finish(); return; }
    rem = Math.max(0, left);
    tEl.textContent = mmss(rem);
    // Últimos tres segundos: un aviso por segundo.
    var seg = Math.ceil(rem);
    if (seg > 3) conto = 0;
    else if (!paused && seg !== conto) { conto = seg; document.dispatchEvent(new CustomEvent("descanso-cuenta")); }
    var ratio = total > 0 ? Math.min(1, Math.max(0, rem / total)) : 0;
    ring.style.strokeDashoffset = (CIRC * (1 - ratio)).toFixed(2);
    if (paused) {
      subEl.textContent = "En pausa";
      pauseBtn.textContent = "Seguir";
      pauseBtn.setAttribute("aria-pressed", "true");
      pauseBtn.setAttribute("aria-label", "Reanudar descanso");
      el.classList.add("paused");
    } else {
      subEl.textContent = "Descansá";
      pauseBtn.textContent = "Pausa";
      pauseBtn.setAttribute("aria-pressed", "false");
      pauseBtn.setAttribute("aria-label", "Pausar descanso");
      el.classList.remove("paused");
    }
  }

  function finish() {
    clearInterval(tick); tick = 0; end = 0; rem = 0; paused = false;
    el.classList.remove("paused");
    el.classList.add("done");
    tEl.textContent = "¡A darle!";
    subEl.textContent = "Arrancá la próxima serie";
    ring.style.strokeDashoffset = CIRC.toFixed(2);
    skipBtn.textContent = "Empezar"; skipBtn.setAttribute("aria-label", "Empezar la próxima serie");
    live.textContent = "Terminó el descanso. Seguí con la próxima serie.";
    try { if (navigator.vibrate) navigator.vibrate([160, 80, 160]); } catch (e) {}
    document.dispatchEvent(new CustomEvent("descanso-listo"));
    clearTimeout(doneT);
    doneT = setTimeout(stop, 3200);
  }

  function pause() {
    if (!isOpen() || paused || el.classList.contains("done")) return;
    rem = Math.max(1, (end - Date.now()) / 1000);
    clearInterval(tick); tick = 0; end = 0; paused = true;
    paint();
  }

  function resume() {
    if (!isOpen() || !paused) return;
    paused = false;
    end = Date.now() + rem * 1000;
    paint();
    tick = setInterval(paint, 200);
  }

  function add(delta) {
    if (!isOpen() || el.classList.contains("done")) return;
    var cur = leftSec();
    var next = Math.min(MAX, Math.max(5, cur + delta));
    rem = next;
    total = Math.min(MAX, Math.max(total, next));
    if (!paused) end = Date.now() + rem * 1000;
    paint();
  }

  function start(seconds) {
    build();
    clearTimeout(doneT); clearInterval(tick);
    total = typeof seconds === "number" && seconds >= 5 && seconds <= MAX ? seconds : DEF;
    rem = total;
    paused = false; conto = 0;
    end = Date.now() + total * 1000;
    el.classList.remove("done", "paused");
    skipBtn.textContent = "Saltar"; skipBtn.setAttribute("aria-label", "Saltar descanso");
    live.textContent = "Descanso iniciado: " + total + " segundos.";
    el.hidden = false;
    paint();
    tick = setInterval(paint, 200);
  }

  function stop() {
    clearInterval(tick); clearTimeout(doneT);
    tick = 0; doneT = 0; end = 0; rem = 0; paused = false;
    if (el) {
      el.hidden = true;
      el.classList.remove("done", "paused");
    }
  }

  function isOpen() {
    return !!(el && !el.hidden);
  }

  // Si se cierra la hoja de entrenamiento, el descanso se cierra con ella.
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("#s-close")) stop();
  });

  window.ElesfitRest = {
    start: start,
    stop: stop,
    pause: pause,
    resume: resume,
    add: add,
    isOpen: isOpen,
    state: function () {
      return { open: isOpen(), left: Math.max(0, leftSec()), total: total, paused: paused, done: !!(el && el.classList.contains("done")) };
    }
  };
})();

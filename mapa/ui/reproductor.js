// Entrenar a pantalla completa: un ejercicio por vez, reglas que giran para peso y repeticiones,
// y descanso en rojo. No guarda nada por su cuenta: escribe en los mismos campos y toca el mismo
// tilde de la lista, así las reglas, el guardado y la racha siguen en un solo lugar (legacy-app.js).
(() => {
  "use strict";
  const TICK = 14, BASE = "../assets/v/ejercicios/";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const vib = p => globalThis.vibrar?.(p);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  let el = null, open = false, cur = 0, sel = 0, figTimer = 0, restRaf = 0, ignorePop = false, clipsP = null, from = null;
  const values = { kg: 0, reps: 0 };

  /* ---------- Lectura de la lista real ---------- */
  const session = () => $('.sheet.on[data-mode="train"] #s-body .tr-ses[data-editable="1"]');
  const folds = () => { const s = session(); return s ? $$(".exr-fold", s) : []; };
  const rows = f => $$(".set-row", f);
  const isDone = r => !!$(".set-done.on", r);
  const doneOf = f => rows(f).filter(isDone).length;
  const nameOf = f => $(".exf-t b", f).textContent.trim();
  const presOf = f => $(".exf-t small", f).textContent.trim();
  const firstPending = f => rows(f).findIndex(r => !isDone(r));
  const nextExercise = at => { const fs = folds(); for (let j = 1; j <= fs.length; j++) { const n = (at + j) % fs.length; if (firstPending(fs[n]) >= 0) return n; } return -1; };
  const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };
  const show = v => String(v).replace(".", ",");

  // Lo de la última vez, serie por serie. Si hoy cambiaste la anterior, manda lo de hoy (igual que en la lista).
  const lastOf = (r, field) => r && r.dataset.ureps ? num(r.dataset[field === "kg" ? "ukg" : "ureps"]) || 0 : null;
  function followsLast(rs, k) {
    const p = rs[k - 1]; if (lastOf(rs[k], "reps") === null) return false;
    return !p || !isDone(p) || ["kg", "reps"].every(x => { const i = $(`[data-field="${x}"]`, p); return !i || (num(i.value) || 0) === lastOf(p, x); });
  }
  // Valor de arranque: lo cargado en la serie, si no la última vez, si no la serie anterior, si no el plan.
  function startValue(f, k, field) {
    const rs = rows(f), own = $(`[data-field="${field}"]`, rs[k]);
    if (own && num(own.value) === null && followsLast(rs, k)) return lastOf(rs[k], field);
    for (let i = k; i >= 0; i--) {
      const input = $(`[data-field="${field}"]`, rs[i]), v = input && num(input.value);
      if (v !== null && v !== undefined && input) return v;
      if (i < k && isDone(rs[i])) break;
    }
    const last = ($(".ex-title small", f) || {}).textContent || "";
    const kg = last.match(/([\d.,]+)\s*kg/), reps = last.match(/×\s*(\d+)/) || last.match(/:\s*(\d+)\s*(?:reps|s\b)/);
    if (field === "kg") return kg ? num(kg[1]) : 0;
    if (reps) return num(reps[1]);
    const plan = presOf(f).split("×")[1] || "";
    return num((plan.match(/\d+/) || [])[0]) || 10;
  }

  /* ---------- Reglas ---------- */
  const rulerHTML = (id, unit, label) => `<div class="pl-rl"><label class="pl-lab"><input class="pl-num" id="pl-${id}-v" type="text" inputmode="${id === "kg" ? "decimal" : "numeric"}" autocomplete="off" enterkeyhint="done" aria-label="${label}"><svg class="pl-lapiz" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/></svg><span>${unit}</span></label><div class="pl-ruler" id="pl-${id}" aria-hidden="true"></div></div>`;
  function ruler(id, max, value) {
    const track = $("#pl-" + id, el), out = $("#pl-" + id + "-v", el);
    let byHand = false, last = -1;
    track.innerHTML = Array.from({ length: max + 1 }, (_, i) => `<i${i % 5 ? "" : ' class="m"'}></i>`).join("");
    const place = v => { byHand = false; last = Math.round(v); track.scrollLeft = last * TICK; };
    const unit = $("span", out.parentElement);
    const zero = () => { if (id === "kg") unit.textContent = values.kg > 0 ? "kg" : "sin peso"; };
    const roll = () => window.ElesfitBotones?.rueda(out, show(values[id]));
    const set = v => { values[id] = v; out.value = show(v); roll(); zero(); boton(); };
    set(value); place(value); requestAnimationFrame(() => { if (!byHand) place(values[id]); });
    const touch = () => { byHand = true; };
    track.addEventListener("pointerdown", touch); track.addEventListener("touchstart", touch, { passive: true }); track.addEventListener("wheel", touch, { passive: true });
    track.addEventListener("scroll", () => {
      if (!byHand) return;
      const i = Math.max(0, Math.min(max, Math.round(track.scrollLeft / TICK)));
      if (i === last) return;
      last = i; vib(4); set(i);
    }, { passive: true });
    // Tocar el número permite escribir el valor exacto (por ejemplo 22,5).
    out.addEventListener("focus", () => out.select());
    out.addEventListener("input", () => {
      let v = num(out.value); if (v === null || v < 0) v = 0;
      values[id] = id === "kg" ? Math.min(999, Math.round(v * 10) / 10) : Math.min(999, Math.round(v));
      place(Math.min(max, values[id])); zero(); boton();
    });
    out.addEventListener("blur", () => { out.value = show(values[id]); roll(); });
    out.addEventListener("keydown", e => {
      if (e.key === "Enter") { out.blur(); return; }
      const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!d) return;
      e.preventDefault(); set(Math.max(0, values[id] + d)); place(Math.min(max, values[id]));
    });
    // Con mouse también se arrastra.
    let x0 = null, s0 = 0;
    track.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; x0 = e.clientX; s0 = track.scrollLeft; track.style.scrollSnapType = "none"; track.setPointerCapture(e.pointerId); });
    track.addEventListener("pointermove", e => { if (x0 !== null) track.scrollLeft = s0 - (e.clientX - x0); });
    const up = () => { if (x0 === null) return; x0 = null; track.style.scrollSnapType = ""; };
    track.addEventListener("pointerup", up); track.addEventListener("pointercancel", up);
  }

  /* ---------- Figura ---------- */
  function clips() {
    return clipsP || (clipsP = fetch("data/exercise-frames-pilot.json", { credentials: "same-origin" }).then(r => r.json())
      .then(d => Object.values(d.clips || {})).catch(() => { clipsP = null; return []; }));
  }
  async function figure(f) {
    clearInterval(figTimer);
    const box = $(".pl-fig", el), at = cur;
    let thumb = $(".exf-th", f);
    for (let i = 0; !thumb && i < 12 && open; i++) { await new Promise(r => setTimeout(r, 120)); thumb = $(".exf-th", f); }
    const m = thumb && /ejercicios\/([a-z0-9-]+)\/f(\d)/.exec(thumb.getAttribute("src"));
    if (!m || !open || at !== cur || !box.isConnected) return;
    const list = await clips();
    if (!open || at !== cur || !box.isConnected) return;
    const clip = list.find(c => c.slug === m[1] && c.frames[0] === +m[2]), frames = clip ? clip.frames : [+m[2]];
    box.innerHTML = frames.map((n, i) => `<img src="${BASE}${m[1]}/f${n}.webp" alt=""${i ? "" : ' class="on"'}>`).join("");
    box.classList.add("has");
    const imgs = $$("img", box), seq = frames.length === 4 ? [0, 1, 2, 3, 2, 1] : frames.map((_, i) => i);
    if (imgs.length < 2 || calm()) return;
    await Promise.all(imgs.map(i => i.decode().catch(() => {})));
    if (!open || at !== cur || !box.isConnected) return;
    let k = 0; clearInterval(figTimer);
    figTimer = setInterval(() => { k = (k + 1) % seq.length; imgs.forEach((im, i) => im.classList.toggle("on", i === seq[k])); }, frames.length === 2 ? 340 : 240);
  }

  /* ---------- Pantalla del ejercicio ---------- */
  function build() {
    if (el) return;
    el = document.createElement("div");
    el.id = "player"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Entrenamiento"); el.inert = true;
    document.body.appendChild(el);
    el.addEventListener("click", onClick);
    addEventListener("keydown", e => { if (open && e.key === "Escape") { e.stopImmediatePropagation(); close(); } }, true);
  }
  function draw(anim) {
    const fs = folds(), f = fs[cur]; if (!f) { close(); return; }
    const pend = firstPending(f); sel = pend < 0 ? rows(f).length - 1 : pend;
    const row = rows(f)[sel], repIn = $('[data-field="reps"]', row), side = repIn.dataset.side, time = repIn.dataset.kind === "time", hasKg = !!$('[data-field="kg"]', row);
    const last = $(".ex-title small", f), unit = (time ? "segundos" : "reps") + (side ? ` por ${side}` : "");
    el.innerHTML = `<div class="pl-bar" aria-hidden="true">${fs.map(() => "<i></i>").join("")}</div>
      <div class="pl-head"><small>Ejercicio ${cur + 1} de ${fs.length}</small><button type="button" class="pl-x" data-pl="close" aria-label="Cerrar">×</button></div>
      <button type="button" class="pl-fig" data-pl="tech" aria-label="Ver técnica y músculos: ${esc(nameOf(f))}"></button>
      <div class="pl-body${anim ? " pl-slide" : ""}">
        <h2>${esc(nameOf(f))}</h2>
        ${$(".exf-m", f) ? `<p class="pl-mus">${$(".exf-m", f).innerHTML}</p>` : ""}
        <div class="pl-meta"><span>${esc(presOf(f))}</span><button type="button" data-pl="tech">Técnica ›</button></div>
        <div class="pl-sets" role="group" aria-label="Series">${rows(f).map((_, i) => `<button type="button" data-pl="set" data-k="${i}"></button>`).join("")}</div>
        <p class="pl-last"${last ? "" : " hidden"}>${last ? esc(last.textContent) : ""}</p>
        ${hasKg ? rulerHTML("kg", "kg", "Peso en kilos, opcional") : ""}${rulerHTML("reps", unit, time ? "Segundos" : "Repeticiones")}
        <div class="pl-act"><button type="button" class="pl-big" data-pl="ok"></button></div>
      </div>
      <div class="pl-rest" aria-hidden="true"><i class="pl-fill"></i><div class="pl-rtop"><span>Descansá</span><button type="button" data-pl="pause">Pausa</button></div><b class="pl-rn"></b><p></p><div class="pl-two tres"><button type="button" class="pl-big" data-pl="menos" aria-label="Restar 15 segundos">−15 s</button><button type="button" class="pl-big" data-pl="add" aria-label="Sumar 15 segundos">+15 s</button><button type="button" class="pl-big w" data-pl="skip">Saltar</button></div></div>
      <div class="pl-fin" aria-hidden="true"></div>`;
    $(".pl-rest", el).inert = true; $(".pl-fin", el).inert = true;
    loadSet(); void figure(f);
  }
  function loadSet() {
    const f = folds()[cur], hasKg = !!$("#pl-kg", el);
    if (hasKg) resetRuler("kg", 250, startValue(f, sel, "kg"));
    resetRuler("reps", $('[data-field="reps"]', rows(f)[sel]).dataset.kind === "time" ? 180 : 60, startValue(f, sel, "reps"));
    const r = rows(f)[sel], p = $(".pl-last", el);
    if (r.dataset.ureps) { p.hidden = false; p.textContent = `La última vez: ${num(r.dataset.ukg) ? `${show(r.dataset.ukg)} kg × ` : ""}${r.dataset.ureps}${num(r.dataset.ukg) ? "" : $('[data-field="reps"]', r).dataset.kind === "time" ? " segundos" : " reps"}`; }
    paint();
  }
  // Se reemplaza el bloque para no acumular manejadores al cambiar de serie.
  function resetRuler(id, max, value) { const box = $("#pl-" + id, el).closest(".pl-rl"); box.replaceWith(box.cloneNode(true)); ruler(id, max, value); }
  function paint() {
    const fs = folds(), f = fs[cur]; if (!f) return;
    $$(".pl-bar i", el).forEach((b, i) => { if (fs[i]) b.style.setProperty("--p", doneOf(fs[i]) / rows(fs[i]).length); });
    $$(".pl-sets button", el).forEach((b, i) => {
      const d = isDone(rows(f)[i]); b.className = (d ? "ok " : "") + (i === sel ? "on" : "");
      b.innerHTML = `${d ? '<i class="pl-tk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>' : ""}Serie ${i + 1}`; b.setAttribute("aria-label", `Serie ${i + 1}${d ? ", hecha" : ""}`); b.setAttribute("aria-pressed", String(i === sel));
    });
    boton();
  }
  // Con todo hecho, el entreno se cierra manteniendo apretado: así no se termina sin querer.
  function boton() {
    const f = folds()[cur], b = $('[data-pl="ok"]', el), row = f && rows(f)[sel]; if (!b || !row) return;
    const all = firstPending(f) < 0, done = isDone(row), fin = done && all && !edited() && nextExercise(cur) < 0;
    b.toggleAttribute("data-mantener", fin);
    b.innerHTML = `<span>${fin ? "Mantené para terminar" : done ? (all && !edited() ? "Siguiente ejercicio" : "Guardar cambios") : `Serie ${sel + 1} lista`}</span>`;
  }
  function edited() {
    const r = rows(folds()[cur])[sel], k = $('[data-field="kg"]', r), p = $('[data-field="reps"]', r);
    return values.reps !== (num(p.value) ?? 0) || (!!k && values.kg !== (num(k.value) ?? 0));
  }
  function write(row) {
    const put = (input, v) => { if (!input) return; input.value = v; input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); };
    put($('[data-field="reps"]', row), String(values.reps));
    const kg = $('[data-field="kg"]', row); if (kg) put(kg, values.kg > 0 ? String(values.kg) : "");
  }
  function confirmSet() {
    const f = folds()[cur], row = f && rows(f)[sel]; if (!row) { close(); return; }
    if (isDone(row)) {
      if (edited()) { if (!values.reps) return; write(row); vib(12); const p = firstPending(f); if (p >= 0) { sel = p; loadSet(); } else paint(); return; }
      const n = nextExercise(cur); if (n < 0) finish(); else go(n); return;
    }
    if (!values.reps) { const out = $("#pl-reps-v", el); out.focus(); return; }
    write(row); $(".set-done", row).click();
    if (!isDone(row)) return;
    vib(18); paint();
    const pend = firstPending(f), n = pend < 0 ? nextExercise(cur) : -1;
    if (pend < 0 && n < 0) return;
    rest(pend >= 0 ? `Sigue la serie ${pend + 1} de ${rows(f).length}` : `Ahora viene ${nameOf(folds()[n])}`, () => { if (pend >= 0) { sel = pend; loadSet(); } else go(n); });
  }
  function go(n) { cur = n; draw(true); const h = $(".pl-body", el); if (h) h.scrollTop = 0; }

  /* ---------- Descanso: usa el mismo reloj de siempre ---------- */
  let afterRest = null;
  function rest(text, then) {
    const box = $(".pl-rest", el), R = window.ElesfitRest;
    if (!R || !R.isOpen()) { then(); return; }
    afterRest = then; $("p", box).textContent = text; box.inert = false; box.setAttribute("aria-hidden", "false"); box.classList.add("on");
    const step = () => {
      const s = R.state();
      if (!open) return;
      if (!s.open || s.done) { endRest(); return; }
      $(".pl-rn", box).textContent = Math.ceil(s.left);
      $(".pl-fill", box).style.transform = `scaleY(${Math.min(1, s.left / s.total)})`;
      $('[data-pl="pause"]', box).textContent = s.paused ? "Seguir" : "Pausa";
      restRaf = requestAnimationFrame(step);
    };
    cancelAnimationFrame(restRaf); step();
  }
  function endRest() {
    cancelAnimationFrame(restRaf); if (window.ElesfitRest) window.ElesfitRest.stop();
    const box = $(".pl-rest", el), next = afterRest; afterRest = null;
    if (next) next();
    // Si cambió el ejercicio, la pantalla se dibujó de nuevo y ya no hay descanso que ocultar.
    if (box.isConnected) { box.classList.remove("on"); box.inert = true; box.setAttribute("aria-hidden", "true"); }
  }

  /* ---------- Final: qué hiciste y qué músculos trabajaste ---------- */
  const E = () => window.ElesfitEntreno, plural = (n, a, b) => `${n} ${n === 1 ? a : b}`, May = t => t.charAt(0).toUpperCase() + t.slice(1);
  let musTimer = 0, work = [];
  function lightUp(k, upTo) {
    const box = $(".pl-fin", el), mu = $(".pl-mu", box); if (!mu) return;
    const g = E().juntar(k === null ? work : upTo ? work.slice(0, k + 1) : [work[k]]), one = k === null ? null : work[k];
    E().encender(box, g);
    mu.innerHTML = one ? `<h3>${esc(one.nombre)}</h3><p>${May(E().nombres(one.a))}${one.b.length && !upTo ? `. También ${E().nombres(one.b)}` : ""}.</p>`
      : `<h3>Trabajaste ${plural(g.a.length + g.b.length, "grupo muscular", "grupos musculares")}</h3><p>Más fuerte: ${E().nombres(g.a)}.</p>`;
    if (!upTo) $$(".pl-li button", box).forEach((b, i) => b.setAttribute("aria-pressed", String(i === k)));
  }
  function finish() {
    if (!open || $(".pl-fin.on", el)) return;
    // Primero el resumen de lo hecho; si hoy sumó racha, ese festejo espera detrás y aparece al tocar «Listo».
    const box = $(".pl-fin", el), api = E(); if (api) api.cerrarRecord();
    work = (api && api.resumen()) || [];
    const sets = folds().reduce((a, f) => a + doneOf(f), 0), rec = work.filter(x => x.record).length, share = $("#s-body .tr-share:not([hidden])"), g = work.length ? api.juntar(work) : null, all = g && [...g.a, ...g.b];
    const num = api ? api.numeros() : {}, top = work.filter(x => x.record).sort((a, b) => b.kg - a.kg)[0];
    const datos = [[num.minutos, "minutos", "reloj"], [num.kilos, "kg movidos", "brazo"], [sets, sets === 1 ? "serie" : "series", "mancuerna"]].filter(([n]) => n > 0);
    box.innerHTML = `<div class="ft">${num.rafi ? `<span class="pl-raf" aria-hidden="true">${num.rafi}</span>` : ""}<h2>¡Entreno terminado!</h2><p>${[plural(sets, "serie", "series"), work.length ? plural(work.length, "ejercicio", "ejercicios") : "", rec ? plural(rec, "récord", "récords") : ""].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " y $1")}</p></div>
      ${datos.length > 1 ? `<dl class="pl-dat">${datos.map(([n, t, k]) => `<div><dt>${t}</dt><dd>${n.toLocaleString("es-AR")}</dd><img src="assets/logros/${k}.webp" alt=""></div>`).join("")}</dl>` : ""}
      ${top ? `<p class="pl-rec"><img src="assets/logros/rayo.webp" alt=""><b>Récord de hoy</b><span>${esc(top.nombre)}${top.kg ? ` · ${show(top.kg)} kg` : ""}</span></p>` : ""}
      ${g ? `<div class="pl-cu">${api.cuerpo("front", {}, all)}${api.cuerpo("back", {}, all)}</div><div class="pl-mu" role="status"></div>
      <div class="pl-li" role="group" aria-label="Ver los músculos de cada ejercicio">${work.map((x, i) => `<button type="button" data-pl="mus" data-k="${i}" aria-pressed="false"><span>${esc(x.nombre)}<small>${plural(x.series, "serie", "series")}${x.kg ? `, hasta ${show(x.kg)} kg` : ""}</small></span>${x.record ? '<em class="exf-re">Récord</em>' : ""}</button>`).join("")}</div>` : ""}
      ${share ? '<button type="button" class="pl-share" data-pl="share">Compartir en mis redes</button>' : ""}
      <div class="pl-ac"><button type="button" class="pl-big" data-pl="close">Listo</button>${g && api.puedePublicar() ? '<button type="button" class="pl-big w" data-pl="publish">Publicar</button>' : ""}</div>`;
    box.scrollTop = 0; box.inert = false; box.setAttribute("aria-hidden", "false"); box.classList.add("on"); api?.alTerminar(); vib([30, 60, 30]);
    if (!g) return;
    if (calm()) { lightUp(null); return; }
    // Se encienden de a un ejercicio, en el orden de la rutina.
    let k = 0; const step = () => { if (!open) return; if (k < work.length) { lightUp(k++, true); musTimer = setTimeout(step, 620); } else lightUp(null); };
    clearTimeout(musTimer); musTimer = setTimeout(step, 450);
  }

  /* ---------- Abrir y cerrar ---------- */
  function start(at, source) {
    const fs = folds(); if (open || !fs.length) return false;
    build();
    if (at === undefined) { at = fs.findIndex(f => firstPending(f) >= 0); if (at < 0) return false; }
    cur = Math.max(0, Math.min(fs.length - 1, at)); from = source || document.activeElement;
    const r = source && source.isConnected && source.getBoundingClientRect();
    el.style.setProperty("--x", (r && r.width ? r.left + r.width / 2 : innerWidth / 2) + "px");
    el.style.setProperty("--y", (r && r.width ? r.top + r.height / 2 : innerHeight * .6) + "px");
    open = true; el.inert = false; document.body.classList.add("pl-on");
    draw(false); void el.offsetWidth; el.classList.add("on"); vib(10);
    history.pushState({ sheet: 1, player: 1 }, "");
    $(".pl-x", el).focus({ preventScroll: true });
    return true;
  }
  function hide() {
    if (!open) return; open = false; afterRest = null;
    clearInterval(figTimer); clearTimeout(musTimer); cancelAnimationFrame(restRaf); if (E()) E().cerrarRecord();
    el.classList.remove("on"); el.inert = true; document.body.classList.remove("pl-on");
    label();
    const cel = $(".streak-cel button"); if (cel) cel.focus({ preventScroll: true }); else if (from && from.isConnected) from.focus({ preventScroll: true });
  }
  function close() { if (!open) return; hide(); if (history.state && history.state.player) { ignorePop = true; history.back(); } }
  // Se registra antes que la app: el botón Atrás cierra primero esta pantalla y deja la lista.
  addEventListener("popstate", e => {
    if (ignorePop) { ignorePop = false; e.stopImmediatePropagation(); return; }
    if (open) { e.stopImmediatePropagation(); hide(); }
  });

  function onClick(e) {
    const b = e.target.closest("[data-pl]"); if (!b) return;
    const a = b.dataset.pl, R = window.ElesfitRest;
    if (a === "close") close();
    else if (a === "mus") { clearTimeout(musTimer); lightUp(b.getAttribute("aria-pressed") === "true" ? null : +b.dataset.k); $(".pl-fin", el).scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" }); }
    else if (a === "publish") { const api = E(); api.publicar(close); }
    else if (a === "share") { const t = $("#s-body .tr-share"); if (t) t.click(); }
    else if (a === "ok") confirmSet();
    else if (a === "set") { sel = +b.dataset.k; loadSet(); }
    else if (a === "add") { R.add(15); vib(8); }
    else if (a === "menos") { if (R.state().left <= 15) endRest(); else { R.add(-15); vib(8); } }
    else if (a === "skip") endRest();
    else if (a === "pause") { if (R.state().paused) R.resume(); else R.pause(); }
    else if (a === "tech") { const f = folds()[cur]; close(); if (f) { const t = $("details.tech", f); if (!(f.open && t && t.open)) $(".exf-play", f).click(); } }
  }
  function label() {
    const b = $("#s-body .tr-start"), fs = folds(); if (!b || !fs.length) return;
    const total = fs.reduce((a, f) => a + rows(f).length, 0), done = fs.reduce((a, f) => a + doneOf(f), 0);
    b.hidden = done >= total; b.textContent = done ? "Seguir entrenando" : "Empezar";
  }

  addEventListener("mantenido", e => { if (open && el.contains(e.target)) finish(); });
  // En la lista: el botón grande arranca, tocar un ejercicio lo abre y la flecha muestra las series para corregir.
  addEventListener("click", e => {
    const s = e.target.closest && e.target.closest("#s-body .tr-start");
    if (s) { start(undefined, s); return; }
    const back = e.target.closest && e.target.closest("#s-body .tech-back");
    if (back) { start(folds().indexOf(back.closest(".exr-fold")), back); return; }
    const sum = e.target.closest && e.target.closest("#s-body .tr-ses[data-editable='1'] .exr-fold>summary");
    if (!sum || e.target.closest(".exf-play,.exf-chev")) return;
    e.preventDefault(); start(folds().indexOf(sum.parentElement), sum);
  }, true);
  // Al final de la técnica, un botón para volver a la serie de ese ejercicio.
  addEventListener("toggle", e => {
    const t = e.target; if (!(t.matches && t.matches("#s-body .tr-ses[data-editable='1'] .exr-fold>details.tech")) || !t.open || $(".tech-back", t)) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "tech-back"; b.textContent = "Volver a la serie"; t.append(b);
  }, true);
  // La figura chica se pide al abrir la lista: se dejan listos también los cuadros.
  const body = document.getElementById("s-body"), sheet = document.getElementById("sheet");
  if (body) new MutationObserver(() => { if (!open) label(); }).observe(body, { childList: true });
  if (sheet) new MutationObserver(() => { if (open && !session()) hide(); }).observe(sheet, { attributes: true, attributeFilter: ["class"] });

  window.ElesfitPlayer = { start, close, isOpen: () => open };
})();

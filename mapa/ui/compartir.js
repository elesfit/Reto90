/* Editor de imágenes para compartir (1080 × 1920, formato historia).
   Todo se dibuja en el celular: la foto elegida vive solo en memoria, no se sube ni se guarda. */
const W = 1080, H = 1920, M = 72, IN = W - M * 2;
const RED = "#E6454D", DEEP = "#A13036", GREY = "#8C8C8C", SOFT = "#C9C9C9";
export const HANDLE = "@elesfit.ar";
const BASE = "../assets/v/app/";
export const FONDOS = [["luz", "Luz roja"], ["gym", "Gimnasio", BASE + "training.webp"], ["cima", "Montaña", BASE + "route-mountains.webp"]];
// Diseños por tipo de logro. El primero es el que se ve al abrir.
export const DISENOS = {
  entreno: ["numero", "boleta", "poster", "simple"],
  racha: ["numero", "poster", "mapa", "simple"],
  progreso: ["mapa", "numero", "poster", "simple"],
  insignia: ["insignia", "poster", "simple"],
};
const NOMBRE = { numero: "Número", boleta: "Boleta", poster: "Póster", simple: "Simple", mapa: "90 días", insignia: "Insignia" };

const font = (g, w, px, f = "Oswald") => { g.font = `${w} ${px}px ${f}, sans-serif`; };
const put = (g, t, x, y, color = "#fff", align = "left") => { g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); };
/** Tamaño de letra para que un texto ocupe un ancho, con techo. */
export function fitSize(measure, width, max) { const at100 = measure(100); return at100 > 0 ? Math.min(max, Math.floor(width / at100 * 100)) : max; }
const fit = (g, t, width, max, w = 700, f) => { const px = fitSize((s) => { font(g, w, s, f); return g.measureText(t).width; }, width, max); font(g, w, px, f); return px; };
const cut = (g, t, width) => { if (g.measureText(t).width <= width) return t; while (t.length > 3 && g.measureText(t + "…").width > width) t = t.slice(0, -1); return t.trim() + "…"; };

/** Encuadre de la foto: cubre siempre todo el fondo, aunque se la arrastre de más. */
export function frame(iw, ih, { zoom = 1, x = 0, y = 0 } = {}, w = W, h = H) {
  const z = Math.min(4, Math.max(1, zoom)), k = Math.max(w / iw, h / ih) * z, dw = iw * k, dh = ih * k;
  const lx = (dw - w) / 2, ly = (dh - h) / 2, cx = Math.min(lx, Math.max(-lx, x)), cy = Math.min(ly, Math.max(-ly, y));
  return { zoom: z, x: cx || 0, y: cy || 0, dx: (w - dw) / 2 + cx, dy: (h - dh) / 2 + cy, dw, dh };
}

function shade(g, y0, a0, y1, a1) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(0,0,0,${a0})`); q.addColorStop(1, `rgba(0,0,0,${a1})`); g.fillStyle = q; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }
function glow(g, x, y, r, a) { const q = g.createRadialGradient(x, y, 10, x, y, r); q.addColorStop(0, `rgba(230,69,77,${a})`); q.addColorStop(1, "rgba(230,69,77,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H); }

function background(g, s) {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  if (s.photo) { const f = frame(s.photo.width, s.photo.height, s.view); g.drawImage(s.photo, f.dx, f.dy, f.dw, f.dh); shade(g, 0, .55, 420, 0); return; }
  if (s.back) { const f = frame(s.back.naturalWidth, s.back.naturalHeight); g.drawImage(s.back, f.dx, f.dy, f.dw, f.dh); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, 0, W, H); glow(g, W * .9, 260, 900, .3); return; }
  glow(g, W * .82, 420, 1150, .62); glow(g, 60, 1500, 700, .22);
}
function brand(g, y = 292) { font(g, 700, 44); put(g, "RETO ELESFIT 90", M, y); font(g, 500, 34, "Poppins"); put(g, HANDLE, W - M, y - 2, "#fff", "right"); }
function stats(g, list, y, { x = M, w = IN } = {}) {
  const cw = w / list.length;
  list.forEach(([v, l], i) => { const px = x + i * cw; if (i) { g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(px, y - 74, 2, 118); }
    const at = px + (i ? 30 : 0); font(g, 700, 76); put(g, String(v), at, y); font(g, 400, 29, "Poppins"); put(g, cut(g, l, cw - 36), at, y + 44, SOFT); });
}

const draw = {
  // Un número enorme abajo; arriba queda libre para la foto.
  numero(g, d, s) {
    shade(g, 0, .6, 430, 0); shade(g, 1720, .93, 800, 0); shade(g, H, .97, 1720, .93); brand(g);
    const px = fit(g, d.big, IN, d.big.length < 3 ? 560 : 460), base = 1310;
    if (!s.photo) { g.lineWidth = 3; g.textAlign = "left"; for (let i = 2; i > 0; i--) { const st = px * .36, y = base - i * st; g.save(); g.beginPath(); g.rect(0, y - px * .86, W, st); g.clip(); g.strokeStyle = `rgba(255,255,255,${.7 - i * .24})`; g.strokeText(d.big, M, y); g.restore(); } }
    put(g, d.big, M, base); fit(g, d.unit, IN, 78, 600); put(g, d.unit, M, base + 100, RED); font(g, 400, 34, "Poppins"); put(g, cut(g, d.sub, IN), M, base + 156, SOFT);
    stats(g, d.stats, 1575);
  },
  // Palabras gigantes arriba y abajo: la persona queda en el medio.
  poster(g, d, s) {
    shade(g, 0, .72, 760, 0); shade(g, 1700, .92, 980, 0); shade(g, H, .96, 1700, .92); brand(g);
    const [a, b] = d.poster; const p1 = fit(g, a, IN, 400); put(g, a, M, (/[ÁÉÍÓÚÑ]/.test(a) ? 385 : 345) + p1 * .86);
    if (d.badge && s.badge) badge(g, s.badge, W / 2, 905, s.photo ? 380 : 560);
    else if (!s.photo && d.flame) flame(g, W / 2, 1150, 460);
    fit(g, b, IN, 330); put(g, b, M, 1425, RED); stats(g, d.stats, 1575);
  },
  // Lo mínimo: que mande la foto.
  simple(g, d, s) {
    shade(g, 0, .5, 380, 0); shade(g, 1680, .86, 1180, 0); shade(g, H, .92, 1680, .86); brand(g);
    let x = M; if (d.badge && s.badge) { badge(g, s.badge, M + 100, 1500, 210); x = M + 230; } else if (!s.photo && !s.back) { if (d.flame) flame(g, W / 2, 1130, 560); else rays(g, W / 2, 860); }
    font(g, 700, 88); fit(g, d.title, W - M - x, 88); put(g, d.title, x, 1500); font(g, 400, 36, "Poppins"); put(g, cut(g, d.sub, W - M - x), x, 1560, SOFT);
  },
  // Los 90 días reales de la persona, sobre vidrio oscuro.
  mapa(g, d, s) {
    shade(g, 0, .6, 460, 0); shade(g, H, .95, 700, 0); brand(g);
    const px = 850, gap = 12, c = (IN - 88 - gap * 12) / 13, h = c * 7 + gap * 6;
    font(g, 700, 230); put(g, d.day[0], M, px - 80); const w = g.measureText(d.day[0]).width; font(g, 600, 62); put(g, d.day[1], M + w + 28, px - 80, RED);
    g.fillStyle = "rgba(0,0,0,.62)"; g.beginPath(); g.roundRect(M, px, IN, h + 88, 44); g.fill(); g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 2; g.stroke();
    d.days.forEach((v, j) => { const x = M + 44 + Math.floor(j / 7) * (c + gap), y = px + 44 + j % 7 * (c + gap); g.save();
      g.fillStyle = v === "hoy" ? RED : v === "ok" ? "#fff" : v === "part" ? GREY : v === "miss" ? "rgba(140,140,140,.4)" : "rgba(140,140,140,.17)";
      if (v === "hoy") { g.shadowColor = RED; g.shadowBlur = 40; } g.beginPath(); g.roundRect(x, y, c, c, 13); g.fill(); g.restore(); });
    stats(g, d.stats, px + h + 212);
  },
  // Ticket con lo que hizo. El dibujo de barras son sus 90 días.
  boleta(g, d, s) {
    if (!s.photo) glow(g, W / 2, 900, 900, .35); else { g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 0, W, H); }
    const rows = d.lines.slice(0, 7), w = 760, h = 760 + rows.length * 58, x = -w / 2, p = 54;
    g.save(); g.translate(W / 2, 930); g.rotate(-.045); g.translate(0, -h / 2);
    g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 70; g.shadowOffsetY = 34; g.fillStyle = "#F4F4F4"; g.beginPath(); g.moveTo(x, 0); const n = 20, z = w / n;
    for (let i = 0; i < n; i++) { g.lineTo(x + z * (i + .5), 16); g.lineTo(x + z * (i + 1), 0); } for (let i = n; i > 0; i--) { g.lineTo(x + z * i, h); g.lineTo(x + z * (i - .5), h - 16); } g.lineTo(x, h); g.fill(); g.restore();
    const L = x + p, R = -x - p, ink = "#121212", mut = "#555", rule = (y) => { g.save(); g.strokeStyle = "#999"; g.lineWidth = 3; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); g.restore(); };
    font(g, 700, 60); put(g, "RETO ELESFIT 90", 0, 116, ink, "center"); font(g, 500, 29, "Poppins"); put(g, cut(g, d.kicker, w - p * 2), 0, 166, mut, "center"); put(g, cut(g, d.sub, w - p * 2), 0, 206, mut, "center"); rule(240);
    let y = 296; for (const [a, b] of rows) { font(g, 600, 29, "Poppins"); const bw = g.measureText(b).width; put(g, b, R, y, ink, "right"); font(g, 400, 29, "Poppins"); put(g, cut(g, a, w - p * 2 - bw - 28), L, y, ink); y += 58; }
    rule(y - 14); y += 62; font(g, 700, 50); put(g, "TOTAL", L, y, ink); put(g, `${d.big} ${d.unit}`, R, y, DEEP, "right"); y += 56;
    for (const [v, l] of d.stats.slice(1)) { font(g, 400, 29, "Poppins"); put(g, l, L, y, mut); font(g, 600, 29, "Poppins"); put(g, String(v), R, y, ink, "right"); y += 46; }
    y += 6; const bw = (w - p * 2) / 90; d.days.forEach((v, j) => { g.fillStyle = v === "hoy" ? RED : v === "ok" ? ink : v === "part" ? "#8C8C8C" : "#D2D2D2"; g.fillRect(L + j * bw, y, bw * .62, 92); });
    font(g, 500, 27, "Poppins"); put(g, `${d.day[0]} ${d.day[1]}`, L, y + 136, mut); put(g, HANDLE, R, y + 136, ink, "right"); g.restore();
  },
  insignia(g, d, s) {
    shade(g, 0, .6, 430, 0); shade(g, 1700, .93, 900, 0); shade(g, H, .96, 1700, .93); brand(g);
    if (!s.photo) rays(g, W / 2, 800);
    if (s.badge) badge(g, s.badge, s.photo ? M + 190 : W / 2, s.photo ? 1130 : 800, s.photo ? 400 : 680);
    const a = s.photo ? "left" : "center", x = s.photo ? M : W / 2; font(g, 600, 44); put(g, "Insignia ganada", x, 1400, RED, a);
    fit(g, d.title, IN, 116); put(g, d.title, x, 1520, "#fff", a); font(g, 400, 36, "Poppins"); put(g, cut(g, d.kicker, IN), x, 1582, SOFT, a);
  },
};
function badge(g, im, cx, cy, size) { const k = size / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 50; g.drawImage(im, cx - w / 2, cy - h / 2, w, h); g.restore(); }
function rays(g, cx, cy) { g.save(); g.translate(cx, cy); const q = g.createRadialGradient(0, 0, 100, 0, 0, 780); q.addColorStop(0, "rgba(255,255,255,.17)"); q.addColorStop(1, "rgba(230,69,77,0)"); g.fillStyle = q; for (let k = 0; k < 16; k++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(-64, -780); g.lineTo(64, -780); g.fill(); } g.restore(); }
// Misma silueta que la llama de la app.
const FL = [["M35 2C37 17 54 26 56 47c1.6 18-10 31-24 31S6.5 66 8 49c1-11 8-17 10.500-28C22 25 24.500 30 24.500 35.500 32 28 36.500 15 35 2Z", DEEP], ["M35.500 27C37 37 48 43 48 57c0 11-7 18-16 18s-16.500-7-15.500-18c.8-8 5.500-11 7.500-18 2 3 3.500 6 3.500 9 5.500-6 8.500-13 8-21Z", RED], ["M33.500 48c1 6 7.500 9 7.500 17 0 6-4 10-9 10s-9-4-9-9.500c0-6.500 7.500-9.500 10.500-17.500Z", "#fff"]];
function flame(g, cx, bottom, h) { const k = h / 80; g.save(); g.translate(cx - 32 * k, bottom - 80 * k); g.scale(k, k); FL.forEach(([p, c], i) => { if (!i) { g.shadowColor = "rgba(230,69,77,.9)"; g.shadowBlur = 90; } g.fillStyle = c; g.fill(new Path2D(p)); g.shadowBlur = 0; }); g.restore(); }

export function paintCard(canvas, design, data, scene, scale = 1) {
  const w = Math.round(W * scale), h = Math.round(H * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const g = canvas.getContext("2d"); g.setTransform(scale, 0, 0, scale, 0, 0); g.imageSmoothingQuality = "high"; g.textBaseline = "alphabetic"; background(g, scene); draw[design](g, data, scene);
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
let current = null, lastBack = "luz";
export const studioOpen = () => !!current;
export function closeStudio() { if (!current) return false; current(); return true; }

/** `make({kilos})` devuelve los datos; así «Mostrar kilos» rehace la imagen sin duplicar cuentas. */
export function openStudio({ type, make, share, toast = () => {} }) {
  closeStudio();
  const back = document.activeElement, el = document.createElement("div"), list = DISENOS[type];
  let design = list[0], kilos = true, data = make({ kilos }), raf = 0, dead = false;
  const scene = { photo: null, back: null, badge: null, view: { zoom: 1, x: 0, y: 0 } };
  el.className = "cs"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Compartir"); el.tabIndex = -1;
  el.innerHTML = `<header class="cs-top"><h2>Compartir</h2><button type="button" class="cs-x" data-cs="close" aria-label="Cerrar">×</button></header>
    <div class="cs-stage"><canvas class="cs-cv" role="img" aria-label="Vista previa de la imagen"></canvas></div>
    <div class="cs-zoom" hidden><label for="cs-z">Acercar foto</label><input type="range" id="cs-z" min="1" max="4" step="0.02" value="1"></div>
    <div class="cs-row cs-designs" role="group" aria-label="Diseño">${list.map((k) => `<button type="button" data-design="${k}" aria-pressed="${k === design}"><canvas></canvas><span>${NOMBRE[k]}</span></button>`).join("")}</div>
    <div class="cs-row cs-backs" role="group" aria-label="Fondo"><label class="cs-chip cs-mine"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/></svg><span>Usar mi foto</span><input type="file" accept="image/*" class="cs-file"></label>${FONDOS.map(([k, t]) => `<button type="button" class="cs-chip" data-back="${k}" aria-pressed="false">${t}</button>`).join("")}${data.kilos ? '<button type="button" class="cs-chip" data-cs="kilos" aria-pressed="true">Mostrar kilos</button>' : ""}</div>
    <div class="cs-end"><button type="button" class="sc-go" data-cs="share">Compartir</button><p class="cs-tag">Mencioná a <b>${HANDLE}</b> así la vemos.<button type="button" data-cs="copy">Copiar</button></p></div>`;
  document.body.append(el);
  const cv = el.querySelector(".cs-cv"), zoom = el.querySelector(".cs-zoom"), range = el.querySelector("#cs-z"), chips = () => el.querySelectorAll("[data-back]");
  const paint = (thumbs = true) => { if (dead) return; paintCard(cv, design, data, scene, .5); if (thumbs) el.querySelectorAll("[data-design] canvas").forEach((c) => paintCard(c, c.parentElement.dataset.design, data, scene, .16)); };
  const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => paint(false)); };
  const mark = (k) => { chips().forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.back === k))); el.querySelector(".cs-mine").classList.toggle("on", k === "foto"); el.querySelector(".cs-mine span").textContent = k === "foto" ? "Cambiar foto" : "Usar mi foto"; zoom.hidden = k !== "foto"; cv.classList.toggle("move", k === "foto"); };
  const dropPhoto = () => { scene.photo?.close?.(); scene.photo = null; };
  async function setBack(k) {
    const src = FONDOS.find((x) => x[0] === k)?.[2]; let im = null;
    if (src) { try { im = await load(src); } catch { toast("Ese fondo no se pudo cargar."); return; } }
    if (dead) return; dropPhoto(); scene.back = im; lastBack = k; mark(k); paint();
  }
  async function setPhoto(file) {
    if (!file) return;
    try {
      let bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
      const k = 2400 / Math.max(bmp.width, bmp.height);
      if (k < 1) { const small = await createImageBitmap(bmp, { resizeWidth: Math.round(bmp.width * k), resizeHeight: Math.round(bmp.height * k), resizeQuality: "high" }); bmp.close(); bmp = small; }
      if (dead) { bmp.close(); return; }
      dropPhoto(); scene.photo = bmp; scene.view = { zoom: 1, x: 0, y: 0 }; range.value = "1"; mark("foto"); paint();
    } catch { toast("No se pudo abrir esa foto. Probá con otra."); }
  }
  const setView = (v) => { const f = frame(scene.photo.width, scene.photo.height, v); scene.view = { zoom: f.zoom, x: f.x, y: f.y }; range.value = String(f.zoom); soon(); };
  // Un dedo mueve la foto; dos la agrandan.
  const fingers = new Map(); let gap = 0;
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  cv.addEventListener("pointerdown", (e) => { if (!scene.photo) return; cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) gap = apart(); });
  cv.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId); if (!f || !scene.photo) return; const k = W / cv.clientWidth, v = { ...scene.view }, n = fingers.size;
    v.x += (e.clientX - f.x) * k / n; v.y += (e.clientY - f.y) * k / n; f.x = e.clientX; f.y = e.clientY;
    if (n === 2) { const g = apart(); if (gap > 0) { const z = Math.min(4, Math.max(1, v.zoom * g / gap)), r = z / v.zoom; v.x *= r; v.y *= r; v.zoom = z; } gap = g; }
    setView(v);
  });
  const lift = (e) => { if (fingers.delete(e.pointerId) && !fingers.size) paint(); gap = fingers.size === 2 ? apart() : 0; };
  cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
  range.addEventListener("input", () => { const z = +range.value, r = z / scene.view.zoom; setView({ zoom: z, x: scene.view.x * r, y: scene.view.y * r }); });
  range.addEventListener("change", () => paint());
  el.querySelector(".cs-file").addEventListener("change", (e) => { const f = e.target.files?.[0]; e.target.value = ""; void setPhoto(f); });
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.design) { design = b.dataset.design; el.querySelectorAll("[data-design]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); paint(false); return; }
    if (b.dataset.back) { void setBack(b.dataset.back); return; }
    const act = b.dataset.cs;
    if (act === "close") history.back();
    if (act === "kilos") { kilos = !kilos; b.setAttribute("aria-pressed", String(kilos)); data = make({ kilos }); paint(); }
    if (act === "copy") { try { await navigator.clipboard.writeText(HANDLE); b.textContent = "Copiado"; setTimeout(() => { b.textContent = "Copiar"; }, 1800); } catch { toast(`Escribí ${HANDLE} en tu historia.`); } }
    if (act === "share" && !b.disabled) {
      b.disabled = true; b.textContent = "Preparando imagen…";
      try { const full = document.createElement("canvas"); paintCard(full, design, data, scene, 1); const blob = await new Promise((r) => full.toBlob(r, "image/png")); full.width = full.height = 0; if (!blob) throw new Error("sin imagen"); await share(blob, `elesfit90-${type}.png`, `${data.text} ${HANDLE}`); }
      catch { toast("No se pudo preparar la imagen. Probá de nuevo."); } finally { b.disabled = false; b.textContent = "Compartir"; }
    }
  });
  const key = (e) => { if (e.key === "Escape" && !document.querySelector("#share-dlg.on")) history.back(); };
  document.addEventListener("keydown", key);
  current = () => { dead = true; current = null; cancelAnimationFrame(raf); document.removeEventListener("keydown", key); dropPhoto(); el.remove(); back?.isConnected && back.focus?.({ preventScroll: true }); };
  history.pushState({ ...(history.state || {}), compartir: 1 }, ""); el.focus();
  return (async () => { try { await document.fonts?.ready; } catch { /* sigue con la letra del sistema */ } if (data.badge) { try { scene.badge = await load(data.badge); } catch { /* sin dibujo */ } } if (!dead) await setBack(lastBack); })();
}

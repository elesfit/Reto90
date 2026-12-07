// Pestañas del panel: solo presentación. No cambia permisos ni la lógica de admin.js,
// que sigue usando el atributo hidden de cada sección como estado de sesión.
(() => {
  const main = document.querySelector("main"), tabs = [...document.querySelectorAll("#admin-tabs [data-tab]")];
  const KEY = "ef-admin-tab"; let tab = "inscripciones";
  try { tab = sessionStorage.getItem(KEY) || tab; } catch (e) {}
  const $ = s => document.querySelector(s);
  const visible = el => el && !el.hidden;
  // Solo escribe si cambia: el observador se dispara con cada cambio y no debe entrar en bucle.
  const setH = (el, v) => { if (el && el.hidden !== v) el.hidden = v; };
  function refresh() {
    const auth = $("#login").hidden ? "1" : "0"; if (main.dataset.auth !== auth) main.dataset.auth = auth;
    const pruebas = visible($("#payment-readiness"));
    setH($("#tab-pruebas"), !pruebas);
    const cur = tab === "pruebas" && !pruebas ? "inscripciones" : tab;
    setH($("#ranking-empty"), visible($("#eps-source-panel")) || visible($("#ranking-review")));
    const n = $("#items") ? $("#items").querySelectorAll(":scope > .item").length : 0, badge = $("#tab-n-insc");
    setH(badge, !n); const txt = n + ($("#more") && !$("#more").hidden ? "+" : ""); if (badge.textContent !== txt) badge.textContent = txt;
    document.querySelectorAll("[data-sec]").forEach(el => el.classList.toggle("sec-off", el.dataset.sec !== cur));
    tabs.forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === cur)));
  }
  tabs.forEach(b => b.addEventListener("click", () => { tab = b.dataset.tab; try { sessionStorage.setItem(KEY, tab); } catch (e) {} refresh(); scrollTo(0, 0); }));
  new MutationObserver(refresh).observe(main, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });
  refresh();
})();

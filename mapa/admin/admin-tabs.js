// La navegación nunca habilita una sección que la sesión no tenga disponible.
export function mountNavigation(onOpen) {
  const $ = selector => document.querySelector(selector);
  const tools = $("#tools"), more = $("#more-tools");
  const sections = [...document.querySelectorAll("[data-sec]")];
  const tabs = [...document.querySelectorAll("[data-tab]")];
  function menu(open) {
    tools.classList.toggle("open", open);
    more.setAttribute("aria-expanded", String(open));
  }
  function go(destination) {
    const tab = ({ fotos:"comunidad", reportes:"comunidad", buscar:"participantes" })[destination] || destination;
    if (tab !== "retiros" && !tabs.some(b => b.dataset.tab === tab && !b.hidden)) return;
    menu(false);
    for (const b of tabs) {
      if (b.dataset.tab === tab) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
    const queue = destination === "reportes" ? "reportes" : "fotos";
    for (const section of sections) {
      const otherQueue = ["community-reports","community-photos"].includes(section.id) &&
        section.id !== (queue === "reportes" ? "community-reports" : "community-photos");
      section.classList.toggle("sec-off", section.dataset.sec !== tab || otherQueue);
    }
    for (const b of $("#queues").children) b.setAttribute("aria-pressed", String(b.dataset.go === queue));
    window.scrollTo(0, 0);
    onOpen(destination);
  }
  more.addEventListener("click", () => menu(!tools.classList.contains("open")));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && tools.classList.contains("open")) { menu(false); more.focus(); }
  });
  document.addEventListener("click", e => {
    if (!tools.contains(e.target) && !more.contains(e.target)) menu(false);
    const b = e.target.closest("button[data-tab],button[data-go]");
    if (b) go(b.dataset.tab || b.dataset.go);
  });
  return go;
}

const C = "reto90-mapa-v17";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./ranking-background.js", "./ranking-background.css", "../assets/logo-elesfit.png", "../assets/favicon-32.png", "../assets/reto90-hero.webp", "../assets/guia-comidas-elesfit.pdf"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: true});
    const net = fetch(e.request).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    const response = e.request.mode === "navigate" ? await net : (hit || await net);
    if (e.request.mode === "navigate" && response) {
      const html = await response.text();
      const patched = html.replace("</head>", '<link rel="stylesheet" href="./ranking-background.css"></head>').replace("</body>", '<script src="./ranking-background.js" defer></script></body>');
      const headers = new Headers(response.headers); headers.delete("content-length"); headers.set("Content-Type", "text/html; charset=utf-8");
      return new Response(patched, {status:response.status,statusText:response.statusText,headers});
    }
    return response;
  }));
});

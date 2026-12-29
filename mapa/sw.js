const C = "reto90-shell-v77";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./ui/tokens.css",
  "./ui/components.css",
  "./ui/access.css",
  "./ui/cinematic.css",
  "./ui/boot-intro.css",
  "./boot-intro.js",
  "./ui/rafaga/rafi.js",
  "./ui/rafaga/rafi-real.js",
  "./ui/rafaga/rafi-fuego.js",
  "./ui/rafaga/rafi-fuego.json",
  "./ui/rafaga/fijas/cara-cerrados.webp",
  "./ui/rafaga.js",
  "./ui/racha.js",
  ...["0","1","7","14","30","60","90"].map(day => "./ui/rafaga/fijas/dia-"+day+".webp"),
  ...["calma","cerrados","risa","triste"].map(cara => "./ui/rafaga/fijas/chico-"+cara+".webp"),
  ...["athlete","challenge","training","food","progress","welcome","store","coach"].map(name => "../assets/v/app/"+name+".webp"),
  "./ui/eps-monolito.css",
  "./ui/social.css",
  "./ui/entreno.css",
  "./ui/vidrio.css",
  "./ui/objetos.css",
  "./ui/objetos/mancuerna.webp",
  "./ui/objetos/bol.webp",
  "./ui/objetos/medalla.webp",
  "./ui/guias.css",
  "./ui/camino.css",
  "../assets/v/app/hoy-gimnasio.webp",
  "./icon-192.png",
  "./icon-512.png",
  "../assets/logo-elesfit.png",
  "../assets/favicon-32.png",
  "../assets/reto90-hero.webp"
];
// Las tiras y las expresiones solo entran en caché tras usarlas.
const ON_DEMAND = [
  "./ui/rafaga/fondo-rasgos.webp",
  ...[1,7,14,30,60,90].map(day => "./ui/rafaga/tiras/dia-"+day+".webp"),
  ...["calma","risa","triste","medio","sorpresa","guino","decidido"].map(cara => "./ui/rafaga/fijas/cara-"+cara+".webp"),
];
const SHELL_URLS = new Set([...SHELL, ...ON_DEMAND].map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(C)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("reto90-") && !key.startsWith("reto90-staging-") && key !== C).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never intercept cross-origin requests (Firebase, API, fonts, Drive, etc.).
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-store" }).catch(async () => {
        const cache = await caches.open(C);
        return (await cache.match(new URL("./index.html", self.registration.scope).href))
          || Response.error();
      })
    );
    return;
  }

  // Only explicitly listed public app-shell assets are cacheable.
  // Dynamic documents, user data, and API responses are never cached.
  if (!SHELL_URLS.has(url.href)) return;
  event.respondWith(
    caches.open(C).then(async cache => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request, { cache: "no-store" });
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })
  );
});

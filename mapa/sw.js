const C = "reto90-shell-v134";
const SHELL = [
  "./ui/negro.css", "./ui/barra.css", "./ui/texto-historia.css", "./ui/texto-historia.js", "./ui/avisos-web.js", "./ui/salto.js", "./assets/rafi/salto.webp", "./assets/rafi/anima-animo.webp", "./assets/rafi/anima-calma.webp", "./assets/rafi/anima-sorpresa.webp", "./assets/rafi/anima-triste.webp", "./assets/avisos/campana.webp", "./assets/avisos/celular.webp", "./assets/avisos/despertador.webp", "./assets/avisos/sobre.webp",
  "./sonidos/bien.mp3",
  "./sonidos/boton.mp3",
  "./sonidos/campana.mp3",
  "./sonidos/chispa.mp3",
  "./sonidos/cofre.mp3",
  "./sonidos/cuenta.mp3",
  "./sonidos/descanso.mp3",
  "./sonidos/entreno.mp3",
  "./sonidos/error.mp3",
  "./sonidos/inicio.mp3",
  "./sonidos/insignia.mp3",
  "./sonidos/like.mp3",
  "./sonidos/meta.mp3",
  "./sonidos/nivel.mp3",
  "./sonidos/podio.mp3",
  "./sonidos/puntos.mp3",
  "./sonidos/racha-perdida.mp3",
  "./sonidos/racha.mp3",
  "./sonidos/rafi-animo.mp3",
  "./sonidos/rafi-contento.mp3",
  "./sonidos/rafi-triste.mp3",
  "./sonidos/record.mp3",
  "./sonidos/regalo.mp3",
  "./sonidos/serie.mp3",
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "../assets/fonts/fonts.css",
  ...["oswald-latin-500","oswald-latin-600","oswald-latin-700","poppins-latin-400","poppins-latin-500","poppins-latin-600","poppins-latin-700","teko-latin-500","teko-latin-600","playfair-latin-700","space-mono-latin-700"].map(name => "../assets/fonts/"+name+".woff2"),
  "./ui/tokens.css",
  "./ui/components.css",
  "./ui/access.css",
  "./ui/version-app.js",
  "./ui/cinematic.css",
  "./ui/boot-intro.css",
  "./ui/presencia.css",
  "./ui/pantallas.css",
  "./ui/pantallas.js",
  "./ui/cierres.css",
  "./ui/cierres.js",
  "./ui/cofres.css",
  "./ui/cofres.js",
  
  "./assets/regalos/puesto/anteojos.webp", "./assets/regalos/puesto/antiparras-atras.webp", "./assets/regalos/puesto/antiparras.webp", "./assets/regalos/puesto/astronauta-atras.webp", "./assets/regalos/puesto/astronauta.webp", "./assets/regalos/puesto/auriculares-atras.webp", "./assets/regalos/puesto/auriculares.webp", "./assets/regalos/puesto/cabezal-atras.webp", "./assets/regalos/puesto/cabezal.webp", "./assets/regalos/puesto/casco-atras.webp", "./assets/regalos/puesto/casco.webp", "./assets/regalos/puesto/corona-atras.webp", "./assets/regalos/puesto/corona.webp", "./assets/regalos/puesto/gorra.webp", "./assets/regalos/puesto/gorro-atras.webp", "./assets/regalos/puesto/gorro.webp", "./assets/regalos/puesto/laurel-atras.webp", "./assets/regalos/puesto/laurel.webp", "./assets/regalos/puesto/lentes.webp", "./assets/regalos/puesto/panuelo.webp", "./assets/regalos/puesto/vikingo.webp", "./assets/regalos/puesto/vincha-atras.webp", "./assets/regalos/puesto/vincha.webp", "./ui/regalos.css", "./ui/vistas-racha.css", "./ui/movimiento.css", "./ui/fiesta.css", "./ui/avisos.css", "./ui/fusion.css", "./ui/dia.css", "./ui/vivo.css", "./ui/avisos.js", "./data/recordatorios.js", "./ui/fiesta.js", "./ui/aviso-rafi.js", "./ui/vistas-racha.js", "./ui/regalos.js", "./ui/rafaga/puestos.js", "./ui/rafaga/vestidos.js", "./assets/regalos/regalo-cerrado.webp", "./assets/regalos/regalo-abierto.webp",
  "./ui/podio.js", "./data/racha.js", "./data/frases-mapa.js",
  "./ui/resultado-final.js",
  "./boot-intro.js",
  "./ui/rafaga/rafi.js",
  "./ui/rafaga/rafi-real.js",
  "./ui/rafaga/rafi-fuego.js",
  "./ui/rafaga/rafi-fuego.json",
  "./ui/rafaga/fijas/cara-cerrados.webp", "./ui/rafaga/fijas/cuerpo.webp",
  "./ui/rafaga.js", "./ui/escenas-racha.js", "./ui/escenas-racha-2.js", "./ui/escenas-racha-3.js", "./ui/racha-piezas.js", "./ui/rafi-plano.js", "./ui/relieve.js", "./ui/objetos-3d.js", "./ui/hielo-3d.js", "./ui/escenas-hitos.js", "./ui/escenas-semanas.js",
  "./ui/racha.js",
  ...["0","1","3","7","14","21","30","60","75","90"].flatMap(day => ["./ui/rafaga/fijas/dia-"+day+".webp","./ui/rafaga/fijas/chico-dia-"+day+".webp"]),
  ...["calma","cerrados","risa","triste"].map(cara => "./ui/rafaga/fijas/chico-"+cara+".webp"),
  "./ui/rafi.js", "./ui/guia-rafi.js", "./ui/recorridos.js", "./ui/dias-entreno.js", "./ui/beta.css", "./ui/inicio-pasos.css",
  ...["dia-0","dia-14","dia-30","cara-calma","cara-risa","chico-calma"].map(name => "./ui/rafi/fijas/"+name+".webp"),
  ...["athlete","challenge","training","food","progress","welcome","store","coach"].map(name => "../assets/v/app/"+name+".webp"),
  "./ui/eps-monolito.css",
  "./ui/social.css", "./ui/pulido.css", "./ui/acceso.css", "./ui/rafi-acceso.js", "./ui/rafi-encendido.js", "./ui/cristal.css", "./ui/reto.css", "./ui/hoy.css", "./ui/entrenar.css", "./ui/reto-compacto.css", "./ui/comunidad-compacta.css", "./ui/racha-compacta.css", "./ui/atlas-compacto.css", "./ui/nutricion-compacta.css", "./ui/cuenta-compacta.css", "./ui/hojas-compactas.css", "./ui/publicar.css", "./ui/encuadre.js",
  "./ui/entreno.css",
  "./ui/vidrio.css",
  "./ui/privacidad.css", "./ui/borrar-cuenta.js", "./ui/cambios.js",
  "./ui/objetos.css", "./ui/vibrar.js", "./ui/antes-despues.js", "./ui/graduacion.js",
  "./ui/guias.css",
  "./ui/camino.css",
  "./ui/guia-rafi.css",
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
  ...["vivo","dia-1","dia-3","dia-7","dia-14","dia-21","dia-30","dia-60","dia-75","dia-90"].map(name => "./ui/rafaga/tiras/"+name+".webp"),
  ...["podio-1","podio-2","podio-3","marco-0","marco-1","marco-2","marco-3"].map(f => "./assets/podio/"+f+".webp"), ...["mancuerna","brazo","rayo","reloj","trofeo-1","trofeo-2","trofeo-3","trofeo-4"].map(f => "./assets/logros/"+f+".webp"),
  ...["agua","pasos","descanso","comida","cronometro","mancuerna","torso","nutricion","avisos","logros","todo","comunidad","cuenta","respaldo","escribir"].map(f => "./assets/habitos/"+f+".webp"), ...["hombre","mujer"].flatMap(q => ["celebra","fuerza","descansa"].map(p => "./assets/poses/"+q+"-"+p+".webp")), ...["jefe1","jefe2","jefe3","jefe-final","jefe-final-f"].flatMap(j => ["toque","ataque","derrotado"].map(p => "./assets/poses/"+j+"-"+p+".webp")),
  ...["pecho","espalda","hombros","brazos","core","piernas"].map(f => "./assets/musculos/"+f+".webp"), ...["celebra","enfocado","alerta"].map(f => "./assets/rafi/"+f+".webp"),
  ...["copa","escudo","rafi-congelado","medalla-7","medalla-30","medalla-60","medalla-90"].map(f => "./assets/medallas/"+f+".webp"),
  ...["calma","risa","triste","medio","sorpresa","guino","decidido"].map(cara => "./ui/rafaga/fijas/cara-"+cara+".webp"),
];
let otraVersion = false;
const SHELL_URLS = new Set([...SHELL, ...ON_DEMAND].map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(C)
      // «reload»: el navegador puede tener guardado un archivo de hace minutos y quedaría mezclado con los nuevos.
      .then(cache => cache.addAll(SHELL.map(path => new Request(path, { cache: "reload" }))))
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
      fetch(request, { cache: "no-store" }).then(async response => {
        // Página de otra versión: lo guardado es viejo y quedaría mezclado, así que se baja todo de nuevo.
        const pide = response.ok && /name="version-app" content="(\d+)"/.exec(await response.clone().text())?.[1];
        if (pide) otraVersion = !C.endsWith("-v" + pide);
        return response;
      }).catch(async () => {
        otraVersion = false;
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
      if (cached && !otraVersion) return cached;
      if (otraVersion) return fetch(request, { cache: "no-store" }).catch(() => cached || Response.error());
      const response = await fetch(request, { cache: "no-store" });
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })
  );
});

// Avisos con la app cerrada (iPhone). Llegan vacíos: el texto sale de lo que dejó guardado ui/avisos-web.js.
const avisoUrl = n => new URL("./__avisos/" + n, self.registration.scope).href;
async function mostrarAviso() {
  const caja = await caches.open("elesfit-avisos"), r = await caja.match(avisoUrl("lista")), d = r ? await r.json() : null, ahora = Date.now(), salen = [];
  if (d) {
    const vencidos = (d.lista || []).filter(a => a.at <= ahora + 6e4), ultimo = vencidos.at(-1);
    if (ultimo && ultimo.at > ahora - 108e5) salen.push({ titulo: ultimo.titulo, texto: ultimo.texto, ir: ultimo.ir, tag: "recordatorio" });
    d.lista = (d.lista || []).filter(a => a.at > ahora + 6e4);
    if (d.canal) try {
      const res = await fetch(d.api + "/v1/reto90/avisos/ultimo?grupo=" + encodeURIComponent(d.grupo), { credentials: "omit", cache: "no-store" }), id = res.ok ? (await res.json()).id : "";
      if (id && id !== d.visto) { if (d.visto !== undefined) salen.push({ titulo: "Mensaje de Leandro", texto: "Abrí la app para leerlo.", ir: "canal", tag: "leandro" }); d.visto = id; }
    } catch { /* sin señal: se ve al entrar */ }
    await caja.put(avisoUrl("lista"), new Response(JSON.stringify(d)));
  }
  // El iPhone corta los avisos si llega uno y no se muestra nada.
  if (!salen.length) salen.push({ titulo: "ELESFIT 90", texto: "Abrí la app para ver cómo va tu día.", ir: "inicio", tag: "recordatorio" });
  await Promise.all(salen.map(a => self.registration.showNotification(a.titulo, { body: a.texto, tag: a.tag, icon: "./icon-192.png", lang: "es-AR", data: { ir: a.ir } })));
}
self.addEventListener("push", event => event.waitUntil(mostrarAviso()));
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const ir = event.notification.data?.ir || "inicio";
  event.waitUntil((async () => {
    await (await caches.open("elesfit-avisos")).put(avisoUrl("destino"), new Response(JSON.stringify({ ir, t: Date.now() })));
    const abiertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true }), una = abiertas.find(c => c.url.startsWith(self.registration.scope));
    if (!una) return self.clients.openWindow("./");
    una.postMessage({ tipo: "aviso", ir }); return una.focus();
  })());
});

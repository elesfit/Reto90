import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8"), index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const version = /const C = "reto90-shell-v(\d+)"/.exec(sw)[1];

test("la página y lo guardado llevan el mismo número de versión", () => {
  assert.equal(/name="version-app" content="(\d+)"/.exec(index)?.[1], version);
});
test("una página más nueva no se mezcla con archivos guardados de la versión anterior", async () => {
  const oyentes = {}; let pagina = version, red = true;
  const cache = { match: async (r) => new Response("guardado " + (r.url || r)), put: async () => {} };
  const fetch = async (r) => { if (!red) throw new TypeError("sin conexión"); return new Response(r.mode === "navigate" ? `<meta name="version-app" content="${pagina}">` : "de la red"); };
  const self = { registration: { scope: "https://x.test/mapa/" }, location: { origin: "https://x.test" }, addEventListener: (k, f) => { oyentes[k] = f; } };
  vm.runInNewContext(sw, { self, caches: { open: async () => cache }, fetch, URL, Request, Response, Set, Promise });
  const pedir = (ruta, mode) => new Promise((ok, mal) => oyentes.fetch({ request: { method: "GET", url: "https://x.test/mapa/" + ruta, mode }, respondWith: (p) => Promise.resolve(p).then((r) => r.text()).then(ok, mal) }));
  await pedir("", "navigate"); assert.match(await pedir("ui/barra.css"), /^guardado/);
  pagina = String(+version + 1); await pedir("", "navigate"); assert.equal(await pedir("ui/barra.css"), "de la red");
  red = false; assert.match(await pedir("ui/barra.css"), /^guardado/, "si se corta la conexión, usa lo que haya");
  await pedir("", "navigate"); assert.match(await pedir("ui/barra.css"), /^guardado/);
});

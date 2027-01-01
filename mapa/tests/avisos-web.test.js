import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { avisosWeb } from "../ui/avisos-web.js";

const scope = "https://ejemplo.test/mapa/", clave = Buffer.alloc(65, 4).toString("base64url");
function celular({ on = true, permiso = "default", responde = "granted", userAgent = "iPhone", push = true } = {}) {
  const caja = new Map(), c = { put: async (u, r) => void caja.set(u, await r.text()), match: async (u) => caja.has(u) ? new Response(caja.get(u)) : undefined, delete: async (u) => caja.delete(u) };
  let sub = null; const reg = { scope, pushManager: { getSubscription: async () => sub, subscribe: async () => (sub = { endpoint: "https://web.push.apple.com/x", unsubscribe: async () => { sub = null; } }) } };
  const Notification = { permission: permiso, requestPermission: async () => (Notification.permission = responde) };
  const host = { navigator: { userAgent, ...(push ? { serviceWorker: { ready: Promise.resolve(reg), addEventListener() {}, removeEventListener() {} } } : {}) }, caches: { open: async () => c }, Response,
    fetch: async () => on ? Response.json({ ok: true, clave }) : new Response("", { status: 404 }), ...(push ? { Notification, PushManager: class {} } : {}) };
  return { host, caja, hay: () => !!sub };
}
const lista = [{ at: 5e12, titulo: "Hoy toca entrenar", texto: "Rutina A", ir: "semana" }];

test("avisos web: apagados si el servidor no los tiene; en Safari explica cómo agregarla al inicio", async () => {
  const api = "https://api.test", enviar = async () => {};
  assert.deepEqual(await avisosWeb({ ...celular({ on: false }), api, enviar }).estado(), { disponible: false });
  assert.match((await avisosWeb({ ...celular({ push: false }), api, enviar }).estado()).nota, /Agregar a inicio/);
  assert.equal(avisosWeb({ ...celular({ push: false, userAgent: "Firefox" }), api, enviar }), null);
  const apagado = celular({ on: false, permiso: "granted" }), m = []; await avisosWeb({ ...apagado, api, enviar: async (b) => m.push(b) }).programar({ lista, canal: true, grupo: "ene27" }); assert.equal(m.length, 0); assert.equal(apagado.caja.size, 0);
});
test("avisos web: al servidor van los horarios y nunca el texto; al apagar se borra", async () => {
  const t = celular(), mandados = [], p = avisosWeb({ host: t.host, api: "https://api.test", enviar: async (b) => mandados.push(b), corre: () => 1000 });
  assert.equal((await p.pedir()).permiso, true); await p.programar({ lista, canal: true, grupo: "ene27", visto: "a1" }); await p.programar({ lista, canal: true, grupo: "ene27", visto: "a1" });
  assert.deepEqual(mandados, [{ endpoint: "https://web.push.apple.com/x", horas: [5e12 - 1000], canal: true, visto: "a1" }]);
  assert.match(t.caja.get(scope + "__avisos/lista"), /Rutina A/);
  await p.programar({ lista: [], canal: false }); assert.deepEqual(mandados.at(-1), { borrar: true }); assert.equal(t.caja.size, 0); assert.equal(t.hay(), false);
  await p.programar({ lista, canal: false }); await p.cancelar(); assert.equal(t.hay(), false); assert.equal(t.caja.size, 0);
});
test("avisos web: el celular muestra lo que toca y siempre muestra algo", async () => {
  const caja = new Map(), eventos = {}, vistos = [], mensajes = [], abiertos = []; let clientes = [];
  const self = { registration: { scope, showNotification: async (titulo, o) => vistos.push({ titulo, ...o }) }, location: { origin: "https://ejemplo.test" }, addEventListener: (n, f) => { eventos[n] = f; }, clients: { matchAll: async () => clientes, openWindow: async (u) => abiertos.push(u) } };
  const caches = { open: async () => ({ match: async (u) => caja.has(u) ? new Response(caja.get(u)) : undefined, put: async (u, r) => void caja.set(u, await r.text()) }) };
  vm.runInNewContext(readFileSync(new URL("../sw.js", import.meta.url), "utf8"), { self, caches, URL, Response, Date, fetch: async () => Response.json({ id: "b2" }) });
  const correr = async (n, e = {}) => { let p; eventos[n]({ ...e, waitUntil: (x) => { p = x; } }); await p; };
  const ahora = Date.now(), L = scope + "__avisos/lista";
  caja.set(L, JSON.stringify({ lista: [{ at: ahora - 6e4, titulo: "Hoy toca entrenar", texto: "Rutina A", ir: "semana" }, { ...lista[0], at: ahora + 9e6 }], canal: true, visto: "a1", api: "https://api.test", grupo: "ene27" }));
  await correr("push"); assert.deepEqual(vistos.map((v) => v.titulo), ["Hoy toca entrenar", "Mensaje de Leandro"]); assert.equal(JSON.parse(caja.get(L)).lista.length, 1);
  await correr("push"); assert.equal(vistos.at(-1).titulo, "ELESFIT 90"); assert.equal(vistos.length, 3);
  const notification = { close() {}, data: { ir: "canal" } }; await correr("notificationclick", { notification }); assert.deepEqual(abiertos, ["./"]); assert.equal(JSON.parse(caja.get(scope + "__avisos/destino")).ir, "canal");
  clientes = [{ url: scope, postMessage: (m) => mensajes.push(m), focus: async () => {} }]; await correr("notificationclick", { notification }); assert.equal(mensajes[0].ir, "canal"); assert.equal(abiertos.length, 1);
});

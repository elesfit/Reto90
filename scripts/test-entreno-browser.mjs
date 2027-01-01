// Entrenar con datos, en la app real: la última vez en gris, la palomita de hecho, el aviso de récord,
// los músculos al terminar y la publicación en Comunidad con o sin pesos. Datos y API ficticios.
// Uso: [SHOT_DIR=carpeta] node scripts/test-entreno-browser.mjs
import { oirSonidos, oyo } from "./oir-sonidos.mjs";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { firestoreFields } from "../backend/lib/firestore-rest.js";
import { textQueries } from '../backend/tests/text-queries.js';
import * as svc from "../backend/lib/community-service.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shots = process.env.SHOT_DIR;
if (shots) await mkdir(shots, { recursive: true });
const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".css": "text/css", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  const file = path.join(root, new URL(req.url, "http://localhost").pathname.replace(/\/$/, "/index.html"));
  try { if (!file.startsWith(root + path.sep)) throw Error(); res.setHeader("content-type", mime[path.extname(file)] || "application/octet-stream"); res.end(await readFile(file)); }
  catch { res.statusCode = 404; res.end(); }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const STORE = "elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90";
const docs = new Map(); let tick = 0, n = 0, clock = Date.parse("2027-03-15T14:00:00Z");
const put = (p, fields) => docs.set(p, { name: `x/${p}`, updateTime: `t${++tick}`, fields });
const mem = { firestoreFields, now: () => (clock += 1000), random: (l) => `r${++n}`.padEnd(l, 'x'), auditId: () => `audit${++n}`, authorizeAdmin: async () => 'jefe',
  getPrivateDocument: async (_e, p) => (docs.get(p) ? structuredClone(docs.get(p)) : null),
  batchGetPrivateDocuments: async (_e, ps) => new Map(ps.map((p) => [p, docs.get(p) ? structuredClone(docs.get(p)) : null])),
  commitPrivateWrites: async (_e, w) => { for (const x of w) { const c = docs.get(x.path); if ((x.mode === 'create' && c) || (x.mode === 'update' && c?.updateTime !== x.updateTime)) return { committed: false }; }
    for (const x of w) { if (x.mode === 'delete') docs.delete(x.path); else put(x.path, { ...(x.mode === 'update' ? docs.get(x.path).fields : {}), ...x.fields }); } return { committed: true }; },
  ...textQueries(docs),
  queryPrivateDocuments: async (_e, col, { after = '', limit = 100, equal = null } = {}) => ({ documents: [...docs.keys()].filter((p) => p.startsWith(col + '/') && p.split('/').length === col.split('/').length + 1).sort().filter((p) => (!after || p > `${col}/${after}`) && (!equal || docs.get(p).fields[equal.field]?.stringValue === equal.value)).slice(0, limit).map((p) => docs.get(p)) }),
  listPrivateDocuments: async (_e, col, size) => ({ documents: [...docs.keys()].filter((p) => p.startsWith(col + '/') && p.split('/').length === col.split('/').length + 1).sort().slice(0, size).map((p) => docs.get(p)) }) };
const opt = { dependencies: { ...mem, authorize: async () => ({ ok: true, uid: "test-user", groupId: "ene27" }) } };
put("participants/test-user", firestoreFields({ accountStatus: "active" }));
await svc.setCommunityProfile({}, "t", { consent: true, displayName: "Ana" }, opt);
const DATE = "2027-03-15T15:00:00Z"; // lunes de la semana 7
const wk = (s, m) => ({ s, ci: 0, ct: 0, nt: "", p: [0, 0, 0, 0, 0, 0, 0], h: [0, 0, 0, 0, 0, 0, 0], ...(m ? { sessionModalities: m } : {}) });
const z = (kg, reps) => ({ kg, reps, done: 1 });
const SEED = { v: 1, guiaRafi: 2, name: "Atleta de prueba", lugar: "gym", grupo: "ene27", shop: {}, bk: 0, cofres: { abiertos: [7] }, c: {}, L: {},
  sets: { "f2a|0|5|2": [z("40", "10"), z("40", "10"), z("40", "9")], "f2a|1|5|2": [z("14", "12"), z("14", "11"), z("14", "10")], "f2a|2|5|2": [z("35", "12"), z("35", "11"), z("35", "10")] },
  w: Object.fromEntries(Array.from({ length: 13 }, (_, k) => [k + 1, k === 4 ? wk([1, 1, 1, 0], ["gym", "gym", "gym", null]) : wk(k < 6 ? [1, 1, 1, 0] : [0, 0, 0, 0])])) };
let oldServer = false;

const browser = await chromium.launch({ args: ["--no-sandbox"] });
async function open(width, height, opts = {}) {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: "block", ...opts })).newPage();
  page.setDefaultTimeout(6000); await page.clock.install({ time: new Date(DATE) });
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    const url = route.request().url(), date = DATE;
    if (url === base + "/mapa/firebase-config.js") return route.fulfill({ contentType: "text/javascript", body: "export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';" });
    if (url.startsWith(base + "/")) return route.continue();
    const cors = { "access-control-allow-origin": base, "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-app.js")) return route.fulfill({ headers: cors, contentType: "text/javascript", body: "export const initializeApp=x=>x;" });
    if (url.includes("gstatic.com/firebasejs/") && url.endsWith("firebase-auth.js")) return route.fulfill({ headers: cors, contentType: "text/javascript", body: "const user={uid:'test-user',getIdToken:async()=> 'synthetic-token'};export const getAuth=()=>({currentUser:user});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};" });
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers: cors, status: 204 });
    if (url.endsWith("/v1/platform/access")) return route.fulfill({ headers: cors, json: { ok: true, serverNow: new Date(date).toISOString(), modules: { reto90: { editionId: "ELESFIT_90", state: "read-write", groupId: "ene27", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" }, coaching: { state: "development", allowed: false } } } });
    const m = /\/v1\/reto90\/community\/([a-z/-]+)/.exec(url);
    if (m) {
      const body = route.request().method() === "POST" ? route.request().postDataJSON() : undefined;
      try {
        const r = await { profile: () => svc.getCommunityProfile({}, "t", opt), feed: () => svc.readCommunityFeed({}, "t", opt), friends: () => svc.readCommunityFriends({}, "t", opt), person: () => svc.readCommunityPerson({}, "t", new URL(url).searchParams.get("who"), opt), post: () => svc.createCommunityPost({}, "t", body, opt), channel: async () => ({ ok: true, messages: [] }) }[m[1]]();
        if (oldServer) delete r.detail;
        return route.fulfill({ headers: cors, status: r.ok ? 200 : r.status || 400, json: r });
      } catch { return route.fulfill({ headers: cors, status: 400, json: { ok: false } }); }
    }
    if (url.includes("api-staging.elesfit.com.ar")) return route.fulfill({ headers: cors, json: { ok: true, enabled: false } });
    return route.abort();
  });
  await page.addInitScript(oirSonidos); await page.addInitScript(([k, s]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(s)); } catch {} }, [STORE, SEED]);
  await page.goto(base + "/mapa/"); await page.waitForFunction(() => document.body.classList.contains("authorized"));
  // Las insignias de los datos de prueba se festejan al abrir: se cierran antes de empezar, sin depender de la velocidad.
  await page.locator(".streak-cel").waitFor({ timeout: 4000 }).catch(() => {}); for (let i = 0; i < 8 && await page.locator(".streak-cel").count(); i++) { await page.locator("#sc-continue").click(); await page.waitForTimeout(300); }
  if (opts.hoy) return { page, errors };
  await page.locator('.nav [data-v="semana"]').click(); await page.locator('#sheet.on[data-mode="train"] .tr-start').waitFor(); await page.evaluate(() => { window.oidos.length = 0; });
  return { page, errors };
}
const shot = async (page, n) => { if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/ent-${n}.png` }); } };
const sets = (page, k) => page.evaluate(([s, k]) => JSON.parse(localStorage.getItem(s)).sets[k], [STORE, k]);
const look = (row) => row.evaluate((r) => { const b = r.querySelector(".set-done"), c = getComputedStyle(b); return { fondo: c.backgroundColor, palomita: getComputedStyle(b.firstElementChild).opacity, fila: getComputedStyle(r).backgroundColor }; });
const fits = async (page) => assert.deepEqual(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll("#sheet.on,.pl-fin.on,.cm-panel")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => [e.id || e.className, e.scrollWidth, e.clientWidth, [...e.querySelectorAll("*")].filter((x) => x.getBoundingClientRect().right > innerWidth + 1).slice(0, 5).map((x) => x.outerHTML.slice(0, 120))])), [], "nada desborda a lo ancho");

async function lista() {
  const { page, errors } = await open(360, 640), f = page.locator(".exr-fold").first(), rows = f.locator(".set-row");
  await f.locator(".exf-chev").click(); await rows.first().waitFor();
  assert.deepEqual(await rows.evaluateAll((l) => l.map((r) => [...r.querySelectorAll("input")].map((i) => i.placeholder).join("×"))), ["40×10", "40×10", "40×9"]);
  let v = await look(rows.nth(0)); assert.equal(v.fondo, "rgba(0, 0, 0, 0)", "pendiente: aro vacío"); assert.equal(v.palomita, "0", "pendiente: sin palomita");
  await shot(page, "1-lista");
  // Filtro por músculo: esconde filas, no corre la hoja ni toca lo cargado.
  const mus = (g) => page.locator(`.tr-mus [data-grupo="${g}"]`), visibles = () => page.locator("#s-body .exr-fold:visible").count(), total = await visibles();
  await mus("pecho").click(); assert.equal(await visibles(), await page.locator('#s-body .exr-fold[data-grupo="pecho"]').count()); assert.ok(await visibles() < total); assert.equal(await mus("pecho").getAttribute("aria-pressed"), "true");
  await mus("").click(); assert.equal(await visibles(), total);
  assert.equal(await page.locator("#s-body").evaluate((b) => { for (let e = b; e; e = e.parentElement) if (e.scrollLeft) return e.className; return ""; }), "", "la hoja no se corre al costado");
  // Tildar vacío carga lo que se ve en gris; no es récord.
  await rows.nth(0).locator(".set-done").click(); await page.waitForFunction((r) => !r.getAnimations({ subtree: true }).length, await rows.nth(0).elementHandle());
  v = await look(rows.nth(0)); assert.deepEqual(v, { fondo: "rgb(230, 69, 77)", palomita: "1", fila: "rgb(17, 17, 19)" }, "hecha: círculo rojo, palomita y fila gris"); await oyo(page, ["serie"], assert);
  assert.deepEqual(await sets(page, "f2a|0|7|0"), [{ kg: "40", reps: "10", done: 1 }]); assert.equal(await page.locator("#record.on").count(), 0);
  assert.equal(await rows.nth(0).locator(".set-done").getAttribute("aria-pressed"), "true");
  // Más peso que nunca: aviso en el momento, y no se repite con el mismo peso.
  await rows.nth(1).locator('[data-field="kg"]').fill("42.5"); await rows.nth(1).locator('[data-field="reps"]').fill("8"); await rows.nth(1).locator(".set-done").click();
  await page.locator("#record.on").waitFor(); assert.match(await page.locator("#record").innerText(), /42,5\s*kg[\s\S]*Antes, 40 kg/); assert.equal(await f.locator(".exf-re").innerText(), "Récord 42,5 kg"); await oyo(page, ["record"], assert); // la serie que es récord suena una sola vez
  assert.match(await page.locator("#sheet .tr-reloj").innerText(), /^\d\d:\d\d$/, "el reloj arranca con la primera serie"); await shot(page, "2-record"); await page.locator("#record button").click(); await page.waitForFunction(() => !document.querySelector("#record.on"));
  assert.equal(await rows.nth(2).locator('[data-field="kg"]').inputValue(), "42.5", "si hoy cambiaste el peso, la que sigue arranca con ese");
  await rows.nth(1).locator(".set-done").click(); assert.equal(await f.locator(".exf-re").count(), 0); await rows.nth(1).locator(".set-done").click(); await page.waitForTimeout(200); assert.equal(await page.locator("#record.on").count(), 0);
  // Un ejercicio sin historia: no hay nada que cargar ni récord que avisar.
  const g = page.locator(".exr-fold").nth(3); await g.locator(".exf-chev").click(); await g.locator(".set-done").first().click(); assert.equal(await g.locator(".set-done.on").count(), 0); assert.equal(await sets(page, "f2a|3|7|0"), undefined); await oyo(page, ["serie", "error"], assert);
  await g.locator('[data-field="kg"]').first().fill("60"); await g.locator('[data-field="reps"]').first().fill("10"); await g.locator(".set-done").first().click(); await page.waitForTimeout(150); assert.equal(await page.locator("#record.on").count(), 0);
  assert.equal(await g.locator(".exf-re").innerText(), "Primera marca", "la primera vez se anota, sin festejo");
  // Mismo peso y más repeticiones: también es récord.
  const h = page.locator(".exr-fold").nth(1), hr = h.locator(".set-row"); if (!await hr.first().isVisible()) await h.locator(".exf-chev").click();
  await hr.first().locator('[data-field="reps"]').fill("13"); await hr.first().locator('[data-field="kg"]').fill("14"); await hr.first().locator(".set-done").click();
  await page.locator("#record.on").waitFor(); assert.match(await page.locator("#record").innerText(), /13\s*reps[\s\S]*con 14 kg\. Antes, 12 reps/); assert.equal(await h.locator(".exf-re").innerText(), "Récord 13 reps"); await shot(page, "2b-reps"); await page.locator("#record button").click();
  await hr.nth(1).locator(".set-done").click(); await page.waitForTimeout(200); assert.equal(await page.locator("#record.on").count(), 0, "repetir la misma marca no vuelve a avisar");
  // Restar, sumar, y restar cuando falta poco equivale a saltar.
  const r = page.locator("#rest"), queda = () => page.evaluate(() => Math.round(window.ElesfitRest.state().left));
  await page.evaluate(() => window.ElesfitRest.start(60)); await r.locator('[data-act="menos"]').click(); assert.ok(Math.abs(await queda() - 45) <= 1);
  await shot(page, "2c-descanso"); await r.locator('[data-act="add"]').click(); assert.ok(Math.abs(await queda() - 60) <= 2);
  for (const b of await r.locator("button").all()) { const c = await b.boundingBox(); assert.ok(c.height >= 44 && c.width >= 44, "botones del descanso cómodos"); }
  await page.evaluate(() => window.ElesfitRest.start(12)); await r.locator('[data-act="menos"]').click(); assert.equal(await r.isVisible(), false);
  // El descanso cuenta 3, 2, 1 y avisa al terminar.
  await page.evaluate(() => { window.oidos.length = 0; window.ElesfitRest.start(5); }); await page.waitForFunction(() => window.ElesfitRest.state().done, null, { timeout: 9000 }); await oyo(page, ["cuenta", "cuenta", "cuenta", "descanso"], assert); await shot(page, "2d-listo");
  // La comida y los pasos suenan al llegar a la meta, no al sacarlos ni al seguir sumando.
  await page.locator("#s-close").click();
  // El aviso de racha puede abrirse al salir de la lista. Cerrarlo antes de navegar.
  await page.addLocatorHandler(page.locator(".rf-fiesta[open]"), () => page.locator("#sc-continue").click());
  // Con el equipo cargado puede tardar: se la espera, así su sonido no se mezcla con los de abajo.
  const fiesta = page.locator(".rf-fiesta[open]"); if (await fiesta.waitFor({ timeout: 5000 }).then(() => true, () => false)) { await page.locator("#sc-continue").click(); await fiesta.waitFor({ state: "hidden" }); }
  await page.locator('.nav [data-v="inicio"]').click(); await page.evaluate(() => { window.oidos.length = 0; });
  const comida = page.locator("#h-food-btn"); await comida.evaluate((b) => b.click()); await oyo(page, ["bien"], assert); await comida.evaluate((b) => b.click()); await oyo(page, [], assert);
  await page.locator('[data-home-day="0"]').evaluate((b) => b.click()); const pasos = page.locator("#s-body #dy-in"); await pasos.fill("500"); await oyo(page, [], assert); await pasos.fill("20000"); await oyo(page, ["meta"], assert); await pasos.fill("21000"); await oyo(page, [], assert);
  await fits(page); assert.deepEqual(errors, []); await page.close();
}
async function completa() {
  const { page, errors } = await open(390, 844); const big = page.locator('#player [data-pl="ok"]'), t = page.locator("#player");
  // Deja una insignia sin festejar, como si la ganara con este entreno.
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.endsWith(":avisos")) localStorage.setItem(k, JSON.stringify({ streak:18, badges:[] })); });
  await page.locator(".tr-start").click(); await big.waitFor(); assert.equal(await t.locator(".pl-last").innerText(), "La última vez: 40 kg × 10"); assert.equal(await t.locator("#pl-kg-v").inputValue(), "40");
  const skip = async () => { const s = t.locator('.pl-rest.on [data-pl="skip"]'); if (await s.count()) await s.click(); };
  await big.click(); await page.locator(".pl-rest.on").waitFor(); await t.locator('[data-pl="menos"]').click(); assert.ok(await page.evaluate(() => window.ElesfitRest.state().left) <= 75); await shot(page, "2e-descanso-guiado"); await skip();
  // Tocar el número lo abre para escribir un salto grande; la regla acompaña y se sigue pudiendo deslizar.
  await t.locator("#pl-kg-v").click(); assert.equal(await page.evaluate(() => document.activeElement.id), "pl-kg-v"); assert.equal(await t.locator(".pl-lapiz").count(), 2); await shot(page, "2-escribir-peso"); await t.locator("#pl-kg-v").fill("119"); await page.keyboard.press("Enter"); assert.equal(await t.locator("#pl-kg-v").inputValue(), "119"); assert.equal(await t.locator("#pl-kg").evaluate((e) => Math.round(e.scrollLeft / 14)), 119);
  await t.locator("#pl-kg-v").fill("42,5"); await t.locator("#pl-kg-v").blur(); await big.click(); await page.locator("#record.on").waitFor(); await shot(page, "3-record-descanso");
  // El aviso no tapa los botones del descanso.
  const [a, b] = await Promise.all([page.locator("#record").boundingBox(), t.locator('[data-pl="skip"]').boundingBox()]); assert.ok(a.y + a.height <= b.y);
  await page.locator("#record button").click(); await skip(); await shot(page, "4-serie");
  for (let i = 0; i < 40 && !(await t.locator("[data-mantener]").count()); i++) { if (await page.locator(".pl-rest.on").count()) await skip(); else if (await big.isVisible()) await big.click(); await page.waitForTimeout(480); }
  const sono = await page.evaluate(() => window.oidos.splice(0)); console.log("Series hasta el último tilde", sono.join(", "));
  assert.equal(sono.filter((n) => n === "entreno").length, 0, "cargar ejercicios no es abrir el resumen");
  assert.equal(sono.filter((n) => n === "serie").length, 16);
  assert.equal(sono.at(-1), "serie"); assert.equal(sono.filter((n) => n === "record").length, 1);
  // Terminar pide mantener apretado: un toque corto o soltar antes no lo cierra.
  const fin = t.locator("[data-mantener]"); assert.equal(await fin.innerText(), "Mantené para terminar"); await page.locator("#record.on").waitFor({ state: "detached", timeout: 4000 }).catch(() => {}); await fin.click(); await page.waitForTimeout(300); assert.equal(await page.locator(".pl-fin.on").count(), 0);
  const fb = await fin.boundingBox(); await page.mouse.move(fb.x + 60, fb.y + 20); await page.mouse.down(); await page.waitForTimeout(450); await page.mouse.up();
  await page.waitForTimeout(700); assert.equal(await page.locator(".pl-fin.on").count(), 0); await page.mouse.down(); await page.waitForTimeout(shots ? 350 : 0); if (shots) await page.screenshot({ path: `${shots}/ent-4b-mantener.png` }); await page.waitForTimeout(1050); await page.mouse.up();
  await page.locator(".pl-fin.on").waitFor();
  await oyo(page, ["entreno"], assert);
  await page.waitForTimeout(700 + 620 * 7);
  assert.match(await t.locator(".pl-fin .ft").innerText(), /17 series, 6 ejercicios y 1 récord/); assert.match(await t.locator("dl.pl-dat").innerText(), /kg movidos[\s\S]*series/); assert.match(await t.locator(".pl-rec").innerText(), /Sentadilla.* 42,5 kg/); assert.match(await t.locator(".pl-mu").innerText(), /Trabajaste 11 grupos/);
  assert.ok(await t.locator(".musc img").evaluateAll((l) => l.every((i) => i.complete && i.naturalWidth === 488)), "todas las capas cargan"); await fits(page); await shot(page, "5-final");
  await t.locator(".pl-li button").nth(1).click(); assert.match(await t.locator(".pl-mu").innerText(), /Pecho\. También tríceps y hombros/); assert.deepEqual([...new Set(await t.locator(".musc .a").evaluateAll((l) => l.map((x) => x.dataset.g)))], ["chest"]);
  await page.waitForTimeout(500); await shot(page, "6-ejercicio");
  await oyo(page, [], assert);
  // Publicar: los pesos arrancan ocultos.
  await t.locator('[data-pl="publish"]').click(); const pan = page.locator(".cm-panel"), cel = page.locator(".streak-cel");
  // Al volver del resumen se festeja la racha, después la insignia y al final se abre la hoja.
  const fiesta = page.locator(".rf-fiesta[open]");
  await fiesta.waitFor();
  await oyo(page, ["racha"], assert);
  await fiesta.locator("#sc-continue:enabled").waitFor();
  await shot(page, "racha");
  await fiesta.locator("#sc-continue").click();
  await cel.waitFor();
  await oyo(page, ["insignia"], assert);
  const agenda = await page.evaluate(() => window.audioAgenda.slice(-3));
  assert.deepEqual(agenda.map(x => x.n), ["entreno", "racha", "insignia"]);
  assert.ok(agenda[2].inicio >= agenda[1].fin, "la insignia no pisa la racha");
  console.log("Resumen, racha e insignia", agenda);
  assert.equal(await pan.count(), 0); for (let i = 0; i < 8 && await cel.count(); i++) { await page.locator("#sc-continue").click(); await page.waitForTimeout(400); }
  await pan.locator(".t-cuerpo").waitFor(); assert.doesNotMatch(await pan.locator(".cm-tar").innerText(), /kg/);
  assert.equal(await page.locator(".streak-cel").count(), 0, "ningún festejo tapa la hoja de publicar");
  await page.waitForTimeout(700); await fits(page); await shot(page, "7-compartir"); await pan.locator("[data-act=pesos]").click(); assert.match(await pan.locator(".cm-tar").innerText(), /42,5 kg/); await pan.locator("[data-act=pesos]").click();
  await pan.locator("#cm-pub").click(); const p = page.locator(".cm-post").first(); await Promise.all([p.locator(".t-cuerpo").waitFor(), page.locator("#toast.on", { hasText: /insignia/i }).waitFor()]); assert.equal(await cel.count(), 0, "la segunda insignia del día es un aviso chico"); await p.locator("[data-act=ejercicios]").evaluate((b) => b.scrollIntoView({ block: "center" })); await p.locator("[data-act=ejercicios]").click(); assert.equal(await p.locator(".cm-ej li").count(), 6); assert.doesNotMatch(await p.innerText(), /kg/);
  const saved = [...docs].find(([k]) => /\/posts\//.test(k) && !k.includes("trail"))[1].fields.detail.stringValue; assert.equal(saved, "f2a.gym.0x3!,1x3,2x3,3x3,4x3,5x2", "el servidor nunca recibe los pesos ocultos");
  await page.waitForTimeout(700); await fits(page);
  for (let i = 0; i < 8; i++) { if (await cel.count()) await page.locator("#sc-continue").click(); await page.waitForTimeout(250); } await shot(page, "8-muro"); assert.deepEqual(errors, []);
  await page.reload();
  await page.waitForFunction(() => document.body.classList.contains("authorized"));
  await page.waitForTimeout(1800);
  assert.equal(await page.locator(".rf-fiesta[open]").count(), 0);
  await oyo(page, [], assert);
  await page.close();
}
// Hoy: foto y vidrio, accesos con nombre y la lista completa.
async function hoy(width, height, tema) {
  const { page, errors } = await open(width, height, { hoy: true }), en = (v) => page.waitForFunction((x) => document.querySelector(".view.on")?.id === x, v);
  // Una insignia ganada en la otra prueba puede festejarse en cualquier momento: se cierra como lo haría una persona.
  await page.addLocatorHandler(page.locator(".streak-cel"), () => page.locator("#sc-continue").click());
  if (tema) await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema);
  await page.waitForTimeout(900); await page.waitForTimeout(1200); await page.locator("#h-name").click({ trial: true }); await fits(page); await shot(page, `hoy-${width}${tema || ""}`);
  assert.match(await page.evaluate(() => getComputedStyle(document.querySelector("#v-inicio>.athlete"), "::before").backgroundImage), /hoy-gimnasio/, "la portada lleva la foto con las dos vistas");
  assert.equal(await page.locator("#v-inicio .acc").count(), 0, "los accesos viven en Todo");
  assert.ok(await page.locator(".hoy-todo,.rings button,.top button:visible,#go-week").evaluateAll((l) => l.every((b) => { const r = b.getBoundingClientRect(); return !r.width || (r.width >= 44 && r.height >= 44); })), "todo se puede tocar cómodo");
  assert.equal(await page.locator("#h-week-n").innerText(), "0 de 3");
  // Al cumplir, el tick festeja en su lugar: su centro no se mueve en ningún momento de la animación.
  const salto = await page.evaluate(() => ["#h-food-btn", "#h-steps", "#h-week-ring"].map((id) => {
    const b = document.querySelector(id), svg = b.querySelector(".obj-arte"), c = () => { const r = svg.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, era = b.classList.contains("done"), oculto = b.closest("[hidden]"); if (oculto) oculto.hidden = false;
    b.classList.remove("done"); const [x, y] = c(); b.classList.add("done"); let max = 0, n = 0;
    for (const a of b.getAnimations({ subtree: true }).filter((q) => q.animationName === "hoy-pop")) { n += 1; a.pause(); for (const t of [0, 100, 200, 350, 499]) { a.currentTime = t; const [i, j] = c(); max = Math.max(max, Math.hypot(i - x, j - y)); } a.finish(); }
    b.classList.toggle("done", era); if (oculto) oculto.hidden = true; return n === 1 && max < 1 ? "bien" : `${id}: ${n} animaciones, se corre ${Math.round(max)} px`; }));
  assert.deepEqual(salto, ["bien", "bien", "bien"]);
  await page.locator("#hoy-datos").evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" })); await page.evaluate(() => scrollBy({ top: -120, behavior: "instant" })); await shot(page, `hoy-${width}${tema || ""}-b`);
  await page.locator(".hoy-todo").click(); await page.locator('.todo [data-ir="canal"]').click(); await en("v-comunidad"); await page.waitForFunction(() => document.querySelector('[data-tab="canal"]')?.getAttribute("aria-selected") === "true"); await page.goBack(); await en("v-inicio");
  await page.locator('.hoy-todo').click(); await en("v-todo"); await page.waitForTimeout(500); await fits(page); await shot(page, `todo-${width}${tema || ""}`); assert.equal(await page.locator(".todo .obj-arte").count(), 9);
  assert.match(await page.locator("#todo-wa").getAttribute("href"), /^https:\/\/wa\.me\//);
  await page.locator('.todo [data-ir="perfil"]').click(); await page.locator(".cm-perfil h2", { hasText: "Ana" }).waitFor(); assert.match(await page.locator(".cm-cif").innerText(), /seguidores\s+0\s+siguiendo/); await shot(page, `perfil-${width}${tema || ""}`); await page.goBack(); await page.goBack(); await en("v-inicio");
  await page.locator('.hoy-todo').click(); await page.locator('.todo [data-ir="respaldo"]').click(); await en("v-perfil"); await page.waitForTimeout(600); assert.ok(await page.evaluate(() => [...document.querySelectorAll("#backup-card,#bk-card")].some((x) => { const r = x.getBoundingClientRect(); return r.height && r.top < innerHeight && r.bottom > 0; })), "el respaldo queda a la vista");
  assert.deepEqual(errors, []); await page.close();
}
async function claroYServidorViejo() {
  oldServer = true; const { page, errors } = await open(360, 740, { reducedMotion: "reduce" }); await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
  const f = page.locator(".exr-fold").first(); await f.locator(".exf-chev").click(); await f.locator(".set-done").first().click(); await shot(page, "9-claro");
  assert.equal(await page.evaluate(() => window.ElesfitEntreno.puedePublicar()), false, "con el servidor anterior no se ofrece publicar el detalle"); assert.deepEqual(errors, []); await page.close();
}
try { await Promise.all([lista().then(() => hoy(360, 740)), completa()]); await Promise.all([claroYServidorViejo(), hoy(390, 844, "light")]); console.log("entreno: ok"); }
finally { await browser.close(); server.close(); }

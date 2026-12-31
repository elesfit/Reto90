// Chispas y silueta en navegador: la pantalla real contra el servicio real, con Firestore en memoria y personas ficticias.
import { oirSonidos, oyo } from './oir-sonidos.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { firestoreFields } from '../backend/lib/firestore-rest.js';
import { textQueries } from '../backend/tests/text-queries.js';
import * as svc from '../backend/lib/community-service.js';
import { listCommunityPhotos, decideCommunityPhoto } from '../backend/lib/community-admin-service.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(fileURLToPath(new URL('..', import.meta.url))), shots = process.env.SHOT_DIR, HORA = 3600_000;

const docs = new Map(); let tick = 0, n = 0, corrido = 0, down = false;
const put = (p, fields) => docs.set(p, { name: `x/${p}`, updateTime: `t${++tick}`, fields });
const base = { firestoreFields, now: () => Date.now() + corrido, random: (l) => `r${++n}`.padEnd(l, 'x'), auditId: () => `audit${++n}`, authorizeAdmin: async () => 'jefe',
  getPrivateDocument: async (_e, p) => (docs.get(p) ? structuredClone(docs.get(p)) : null),
  batchGetPrivateDocuments: async (_e, ps) => new Map(ps.map((p) => [p, docs.get(p) ? structuredClone(docs.get(p)) : null])),
  commitPrivateWrites: async (_e, w) => { for (const x of w) { const c = docs.get(x.path); if ((x.mode === 'create' && c) || (x.mode === 'update' && c?.updateTime !== x.updateTime)) return { committed: false }; }
    for (const x of w) { if (x.mode === 'delete') docs.delete(x.path); else put(x.path, { ...(x.mode === 'update' ? docs.get(x.path).fields : {}), ...x.fields }); } return { committed: true }; },
  ...textQueries(docs),
  queryPrivateDocuments: async (_e, col, { after = '', limit = 100, equal = null } = {}) => ({ documents: [...docs.keys()].filter((p) => p.startsWith(col + '/') && p.split('/').length === col.split('/').length + 1).sort().filter((p) => (!after || p > `${col}/${after}`) && (!equal || docs.get(p).fields[equal.field]?.stringValue === equal.value)).slice(0, limit).map((p) => docs.get(p)) }),
  listPrivateDocuments: async (_e, col, size) => ({ documents: [...docs.keys()].filter((p) => p.startsWith(col + '/') && p.split('/').length === col.split('/').length + 1).sort().slice(0, size).map((p) => docs.get(p)) }) };
const vieja = new Set(); // cuentas que hablan con un servidor sin Chispas
async function call(uid, action, { query: q = {}, body } = {}) {
  if (down) return { ok: false, status: 503 };
  const o = { dependencies: { ...base, authorize: async () => ({ ok: true, uid, groupId: 'ene27' }) } }, w = body !== undefined;
  if (vieja.has(uid) && action === 'chispas') return { ok: false, status: 404 };
  try { const r = await { profile: () => (w ? svc.setCommunityProfile({}, 't', body, o) : svc.getCommunityProfile({}, 't', o)), feed: () => svc.readCommunityFeed({}, 't', { ...o, after: q.after }), chispas: () => svc.readCommunityChispas({}, 't', o), friends: () => svc.readCommunityFriends({}, 't', o), channel: async () => ({ ok: true, messages: [] }),
    person: () => svc.readCommunityPerson({}, 't', q.who, { ...o, after: q.after }), photo: () => svc.readCommunityPhoto({}, 't', q.post, o), face: () => (w ? svc.setCommunityFace({}, 't', body, o) : svc.readCommunityFace({}, 't', q.who, o)), post: () => svc.createCommunityPost({}, 't', body, o), 'post/delete': () => svc.deleteCommunityPost({}, 't', q.post, o),
    comments: () => (w ? svc.addCommunityComment({}, 't', q.post, body, o) : svc.readCommunityComments({}, 't', q.post, o)), fuerza: () => svc.setCommunityFuerza({}, 't', q.post, body, o), report: () => svc.reportCommunityContent({}, 't', body, o) }[action]();
    if (vieja.has(uid) && action === 'profile') delete r.chispas; return r; }
  catch { return { ok: false, status: 400 }; }
}
for (const [uid, name] of [['ana', 'Ana'], ['beto', 'Beto'], ['caro', 'Caro']]) { put(`participants/${uid}`, firestoreFields({ accountStatus: 'active' })); await call(uid, 'profile', { body: { consent: true, displayName: name } }); }
const suyas = async (uid, de) => (await call(uid, 'chispas')).people.find((g) => g.name === de)?.items || [];
const aprobarTodo = async () => { for (const x of (await listCommunityPhotos({}, 't', { dependencies: base })).items) await decideCommunityPhoto({}, 't', { post: x.post, decision: 'aprobar', reason: 'Entreno' }, { dependencies: base }); };
await call('beto', 'post', { body: { kind: 'racha', days: 12, chispa: true, text: 'Doce <b>seguidos</b>' } }); await new Promise((r) => setTimeout(r, 5)); await call('beto', 'post', { body: { kind: 'semana', week: 3, chispa: true } });

const DETALLE = 'f2a.gym.0x3@42.5!,1x3@30,2x4@20', ENTRENO = { label: 'Entreno 2 · semana 7', body: { kind: 'entreno', week: 7, session: 2 }, detalle: 'f2a.gym.0x3!,1x3,2x4', conPesos: DETALLE, minutos: 52, kilos: 4380 };
const OPCIONES = [ENTRENO, { id: 'record|0', soloChispa: true, label: 'Récord en el primero', body: ENTRENO.body, detalle: 'f2a.gym.0x3@42.5!', conPesos: 'f2a.gym.0x3@42.5!' }, { label: 'Racha de 12 días', body: { kind: 'racha', days: 12 } }];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2' };
const app = await readFile(path.join(root, 'mapa/index.html'), 'utf8');
const head = (app.match(/<link[^>]+stylesheet[^>]*>/g) || []).filter((l) => !/https?:/.test(l)).join('') + (app.match(/<style[\s\S]*?<\/style>/g) || []).join('');
const server = createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/mapa/prueba') { res.setHeader('content-type', 'text/html; charset=utf-8'); return res.end(`<!doctype html><html lang="es-AR"><head><meta name="viewport" content="width=device-width,initial-scale=1">${head}</head><body class="authorized"><main class="wrap"><section class="view on" id="v-comunidad"><div id="cm-box"></div></section></main></body></html>`); }
  try { const f = path.join(root, p); if (!f.startsWith(root + path.sep)) throw Error(); res.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); res.end(await readFile(f)); } catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] });
// Las capas del cuerpo van una sobre otra: todas miden y se recortan igual que su marco.
const capas = async (p, donde) => { const mal = await p.locator(`${donde} .musc`).first().evaluate(async (m) => { const l = [...m.querySelectorAll('img')]; await Promise.all(l.map((x) => x.decode())); const r = m.getBoundingClientRect(); return l.filter((x) => { const q = x.getBoundingClientRect(); return Math.abs(q.width - r.width) > 1 || Math.abs(q.height - r.height) > 1 || Math.abs(q.top - r.top) > 1 || Math.abs(q.width / q.height - x.naturalWidth / x.naturalHeight) > .01; }).map((x) => x.src.split('/').pop()); }); assert.deepEqual(mal, [], `capas del cuerpo corridas en ${donde}`); };
try {
  const errors = [], FOTO = process.env.FOTO || path.join(root, 'assets/v/app/hoy-gimnasio.webp');
  const open = async (uid, width = 393, height = 800, extra = {}) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1, ...extra }); page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('dialog', (d) => d.accept());
    await page.addInitScript(oirSonidos); await page.exposeFunction('servicio', (a, o) => call(uid, a, o)); await page.goto(`http://127.0.0.1:${server.address().port}/mapa/prueba`);
    await page.evaluate(async (OPCIONES) => { const { mountCommunity } = await import('/mapa/ui/comunidad.js');
      const c = window.com = mountCommunity({ root: document.querySelector('#v-comunidad'), ...(window.cara ? { cara: window.cara } : {}), shareables: () => OPCIONES, vistas: { leer: () => JSON.parse(localStorage.vistas || '[]'), guardar: (l) => { localStorage.vistas = JSON.stringify(l); } },
        client: { community: async (a, o) => { const r = await window.servicio(a, o); if (!r.ok) throw Object.assign(new Error('x'), { status: r.status }); return r; } } });
      addEventListener('popstate', () => c.closeSheet()); await c.refresh(); }, OPCIONES);
    return page;
  };
  const shot = async (page, name) => { if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: `${shots}/chi-${name}.png` }); } };
  const fits = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nada desborda a lo ancho');
  const dice = (page, re) => page.waitForFunction(([s, f]) => new RegExp(s, f).test([...document.querySelectorAll('.cm-status')].map((x) => x.textContent).join(' ')), [re.source, re.flags]);
  const segs = (page) => page.locator('.ver-seg i').evaluateAll((l) => l.map((x) => Number(getComputedStyle(x).getPropertyValue('--p')).toFixed(2)));

  // Ana sube su primera chispa con foto y entreno. Los kilos van solo si los prende.
  const ana = await open('ana', 360, 640); assert.match(await ana.locator('.cm-gente').innerText(), /Subir[\s\S]*Beto/); await fits(ana); await shot(ana, 'fila');
  await ana.locator('[data-act="chispa"]').click(); assert.equal(await ana.locator('[data-donde="chispa"]').getAttribute('aria-checked'), 'true'); assert.equal(await ana.locator('.pu-menu').count(), 0, 'arranca limpia'); await ana.waitForTimeout(400); await shot(ana, 'crear-vacia');
  await ana.locator('#cm-file').setInputFiles(FOTO); await ana.locator('.lz-foto').waitFor(); assert.match(await ana.locator('.lz-foto').getAttribute('src'), /^blob:/); assert.equal(await ana.locator('.sil').count(), 0, 'solo foto'); assert.match(await ana.locator('.lz-rev').innerText(), /En revisión · Las 24 h empiezan al aprobarse/);
  // Encuadre: llena el lienzo, se arrastra y se acerca; «Original» la muestra entera sobre fondo desenfocado.
  const cubre = () => ana.locator('.lz').evaluate((c) => { const a = c.getBoundingClientRect(), b = c.querySelector('.lz-foto').getBoundingClientRect(); return b.left <= a.left + 1 && b.right >= a.right - 1 && b.top <= a.top + 1 && b.bottom >= a.bottom - 1; });
  const caja = await ana.locator('.lz').boundingBox(), izq = () => ana.locator('.lz-foto').evaluate((i) => i.getBoundingClientRect().left); assert.ok(Math.abs(caja.width / caja.height - 9 / 16) < 0.02, 'lienzo 9:16: ' + JSON.stringify(caja)); assert.ok(await cubre()); const iz0 = await izq();
  await ana.mouse.move(caja.x + 60, caja.y + 200); await ana.mouse.down(); await ana.mouse.move(caja.x + 76, caja.y + 200, { steps: 4 }); await ana.mouse.up(); assert.ok(Math.abs((await izq()) - iz0 - 16) < 2, 'sigue al dedo'); assert.ok(await cubre());
  await ana.mouse.wheel(0, -300); await ana.waitForTimeout(80); assert.ok(await cubre()); await ana.mouse.move(caja.x + 60, caja.y + 200); await ana.mouse.down(); await ana.mouse.move(caja.x + 2000, caja.y + 2000, { steps: 4 }); await ana.mouse.up(); assert.ok(await cubre(), 'nunca deja huecos');
  await ana.locator('[data-act="encuadre"]').click(); assert.equal(await ana.locator('.lz-fondo').count(), 1); assert.equal(await ana.locator('[data-act="encuadre"]').innerText(), 'Original'); await shot(ana, 'crear-original'); await ana.locator('[data-act="encuadre"]').click();
  assert.ok(await ana.locator('.cm-panel').evaluate((p) => { const b = p.querySelector('#cm-pub').getBoundingClientRect(); return b.bottom <= innerHeight && p.querySelector('.cm-des').scrollHeight <= p.querySelector('.cm-des').clientHeight + 4; }), 'entra sin deslizar');
  await ana.locator('[data-act="tarjetas"]').click(); assert.equal(await ana.locator('.pu-ops button').count(), 4); await shot(ana, 'crear-menu'); await ana.locator('.pu-ops button', { hasText: 'Entreno 2' }).click(); await ana.locator('.lz .sil').waitFor(); await capas(ana, '.lz'); assert.match(await ana.locator('.sil').innerText(), /Entreno 2\s*Semana 7 de 13[\s\S]*52\s*minutos[\s\S]*3\s*ejercicios[\s\S]*10\s*series/); assert.doesNotMatch(await ana.locator('.sil').innerText(), /kg/);
  await ana.locator('[data-act="pesos"]').click(); assert.match(await ana.locator('.sil').innerText(), /52\s*minutos[\s\S]*10\s*series[\s\S]*4\.380\s*kg movidos/); await fits(ana); await ana.waitForTimeout(500); await shot(ana, 'subir-menu'); await ana.locator('.pu-listo').click(); await shot(ana, 'subir');
  await ana.locator('[data-act="escribir"]').click(); assert.equal(await ana.evaluate(() => document.activeElement.id), 'cm-text'); await ana.locator('#cm-text').fill('Piernas listas'); assert.match(await ana.locator('#cm-count').innerText(), /14\/120/); await ana.locator('#cm-pub').click(); await dice(ana, /cuando ELESFIT apruebe la foto/); await oyo(ana, ['chispa'], assert);
  assert.equal((await suyas('beto', 'Ana')).length, 0, 'nadie la ve antes de aprobarla'); await ana.locator('[aria-label^="Tu chispa"]').click(); assert.match(await ana.locator('.ver-mia').innerText(), /En revisión/); await ana.goBack(); assert.equal(await ana.locator('.ver').count(), 0);
  await aprobarTodo(); const [x] = await suyas('beto', 'Ana'); assert.deepEqual([x.minutes, x.volume, x.detail, x.text], [52, 4380, DETALLE, 'Piernas listas']); assert.equal(await ana.locator('.cm-post').count(), 0, 'no aparece en el muro');
  // Un récord, sin foto: se ve al instante.
  await ana.locator('[data-act="chispa"]').click(); await ana.locator('[data-act="tarjetas"]').click(); await ana.locator('.pu-ops button', { hasText: 'Récord' }).click(); assert.equal(await ana.locator('[data-act="pesos"]').count(), 0); await ana.locator('#cm-file').setInputFiles(FOTO); await ana.locator('.lz-foto').waitFor(); await ana.locator('#cm-pub').click(); await ana.locator('#cm-pub').waitFor({ state: 'detached' }); await aprobarTodo();
  await ana.locator('[data-act="chispa"]').click(); await ana.locator('[data-act="tarjetas"]').click(); await ana.locator('.pu-ops button', { hasText: 'Racha' }).click(); await ana.locator('#cm-pub').click(); await dice(ana, /se ve por 24 horas/); assert.equal((await suyas('beto', 'Ana')).length, 3);
  // Sin foto ni dato no se sube nada.
  await ana.locator('[data-act="chispa"]').click(); await ana.locator('#cm-pub').click(); await dice(ana, /Elegí una foto o sumá tu entreno/); await ana.goBack();

  // Caro las mira: aro rojo, avanza sola, toca, vuelve, mantiene apretado y reacciona.
  const caro = await open('caro'); assert.equal(await caro.locator('.aro.nuevo').count(), 2); const deAna = caro.locator('[aria-label^="Chispa de Ana"]'); await deAna.click();
  await caro.waitForFunction(() => document.querySelector('.ver .cm-photo img')?.naturalWidth > 0); assert.match(await caro.locator('.ver').innerText(), /Ana[\s\S]*Entreno 2|Entreno 2[\s\S]*Ana/); assert.match(await caro.locator('.ver').innerText(), /Piernas listas/); assert.equal(await caro.locator('.ver-seg i').count(), 3); await fits(caro); await shot(caro, 'entreno');
  const zona = await caro.locator('.ver-z').nth(1).boundingBox(); await caro.mouse.move(zona.x + 60, zona.y + 200); await caro.mouse.down(); await caro.waitForTimeout(150); const antes = await segs(caro); await caro.waitForTimeout(600); assert.deepEqual(await segs(caro), antes, 'apretado se frena'); await caro.mouse.up(); await caro.waitForTimeout(80); assert.match(await caro.locator('.ver').innerText(), /Piernas listas/, 'soltar no pasa a la otra');
  await caro.waitForFunction((a) => Number(getComputedStyle(document.querySelector('.ver-seg i')).getPropertyValue('--p')) > a, Number(antes[0])); 
  await caro.locator('[data-rea="fuego"]').click(); await caro.locator('.ver .cm-burst').waitFor(); assert.equal(await caro.locator('[data-rea="fuego"]').getAttribute('aria-pressed'), 'true'); await caro.waitForTimeout(150); assert.equal((await suyas('ana', 'Ana'))[0].reactions.fuego, 1);
  down = true; await caro.locator('[data-rea="risa"]').click(); await dice(caro, /No se pudo/); assert.equal(await caro.locator('[data-rea="fuego"]').getAttribute('aria-pressed'), 'true', 'si falla vuelve atrás'); down = false; await oyo(caro, ['like', 'like', 'error'], assert);
  // Responder: escribiendo se frena, y solo le llega a quien la subió.
  const res = caro.locator('.ver-res input'); await res.fill('¡Qué <i>entreno</i>!'); const fr = await segs(caro); await caro.waitForTimeout(500); assert.deepEqual(await segs(caro), fr, 'escribiendo no avanza'); await shot(caro, 'responder'); await res.press('Enter'); await dice(caro, /Se la mandamos a Ana/); assert.equal(await res.inputValue(), ''); await caro.evaluate(() => { window.oidos.length = 0; });
  assert.equal((await call('beto', 'comments', { query: { post: (await suyas('beto', 'Ana'))[0].id } })).comments.length, 0, 'otra persona no la ve'); assert.equal((await suyas('beto', 'Ana'))[0].comments, 0);
  await caro.locator('.ver-z').nth(1).click(); await caro.waitForFunction(() => /42,5 kg/.test(document.querySelector('.ver').innerText)); assert.match(await caro.locator('.ver').innerText(), /Récord en/); await caro.waitForFunction(() => document.querySelector('.ver .cm-photo img')?.naturalWidth > 0); await shot(caro, 'record');
  await caro.keyboard.press('ArrowRight'); await caro.locator('.ver .t-racha').waitFor({ timeout: 1000 }); await shot(caro, 'racha'); await caro.locator('.ver-z').first().click(); await caro.waitForFunction(() => /42,5 kg/.test(document.querySelector('.ver').innerText)); await caro.locator('.ver-z').nth(1).click();
  await caro.locator('.ver-z').nth(1).click(); await caro.waitForFunction(() => /Beto/.test(document.querySelector('.ver header').innerText)); assert.match(await caro.locator('.ver-tx').innerText(), /<b>seguidos<\/b>/, 'el texto se muestra tal cual');
  // Avanza sola a los cinco segundos y al final se cierra.
  await caro.waitForFunction(() => document.querySelector('.ver .t-semana'), null, { timeout: 7000 }); await caro.waitForFunction(() => !document.querySelector('.ver'), null, { timeout: 7000 }); assert.equal(await caro.locator('.aro.nuevo').count(), 0, 'vistas: aro gris'); await shot(caro, 'vistas');
  await caro.evaluate(() => window.com.refresh()); assert.equal(await caro.locator('.aro.nuevo').count(), 0); assert.equal((await caro.evaluate(() => JSON.parse(localStorage.vistas))).length, 5);
  // Perfil encima del visor: Atrás vuelve a la chispa. Reportar frena el avance mientras el menú está abierto.
  await deAna.click(); await caro.locator('.ver [data-act="person"]').click(); await caro.locator('.cm-perfil').waitFor(); await caro.goBack(); assert.equal(await caro.locator('.ver').count(), 1);
  await caro.locator('[data-act="vermenu"]').click(); const quieta = await segs(caro); await caro.waitForTimeout(400); assert.deepEqual(await segs(caro), quieta); await caro.locator('[data-act="verrep"]').click(); await dice(caro, /Lo vamos a revisar/); await caro.keyboard.press('Escape'); await caro.waitForFunction(() => !document.querySelector('.ver'));

  // Ana ve qué recibió y borra una.
  await ana.evaluate(() => window.com.refresh()); await ana.locator('[aria-label^="Tu chispa"]').click(); await ana.keyboard.press('ArrowLeft'); await ana.keyboard.press('ArrowLeft'); assert.match(await ana.locator('.ver-mia').innerText(), /1[\s\S]*Se apaga en 2[34] h/); await shot(ana, 'propia'); await ana.locator('[data-act="verresp"]').click(); await ana.locator('.cm-c').waitFor(); assert.match(await ana.locator('.cm-panel').innerText(), /Respuestas[\s\S]*Caro[\s\S]*¡Qué <i>entreno<\/i>!/); assert.equal(await ana.locator('.cm-cform,[data-act=creply]').count(), 0); await shot(ana, 'respuestas'); await ana.goBack(); assert.equal(await ana.locator('[data-rea]').count(), 0);
  await ana.locator('[data-act="vermenu"]').click(); await ana.locator('[data-act="verdel"]').click(); await dice(ana, /Chispa borrada/); assert.equal(await ana.locator('.ver-seg i').count(), 2); await ana.goBack(); assert.equal((await suyas('caro', 'Ana')).length, 2);

  // En el muro, la foto de un entreno lleva la silueta.
  await ana.locator('.cm-mas').click(); assert.equal(await ana.locator('[data-donde="muro"]').getAttribute('aria-checked'), 'true'); assert.equal(await ana.locator('.cm-chip').count(), 0); await shot(ana, 'muro-vacio'); const botonALaVista = () => ana.locator('#cm-pub').evaluate(async (b) => { await Promise.all(b.closest('.cm-panel').getAnimations().map((x) => x.finished.catch(() => {}))); const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.bottom <= innerHeight && b.contains(t); }); assert.ok(await botonALaVista()); assert.equal(await ana.locator('#cm-pub').innerText(), 'Publicar en el muro');
  await ana.locator('[data-act="audiencia"]').click(); assert.match(await ana.locator('[data-act="audiencia"]').innerText(), /Solo amigos/); await ana.locator('[data-act="audiencia"]').click(); assert.match(await ana.locator('[data-act="audiencia"]').innerText(), /Comunidad/);
  await ana.locator('[data-act="tarjetas"]').click(); assert.equal(await ana.locator('.pu-ops button', { hasText: 'Récord' }).count(), 0); assert.ok(await botonALaVista()); await ana.locator('.pu-ops button', { hasText: 'Entreno 2' }).click(); await ana.locator('#cm-file').setInputFiles(FOTO); await ana.locator('.lz .sil').waitFor(); await capas(ana, '.lz'); assert.ok(await botonALaVista()); await shot(ana, 'muro-foto'); await ana.locator('[data-act="encuadre"]').click(); await shot(ana, 'muro-original'); await ana.locator('[data-act="encuadre"]').click(); await ana.locator('#cm-pub').click(); await ana.locator('#cm-pub').waitFor({ state: 'detached' }); await aprobarTodo();
  const beto = await open('beto'); await beto.locator('.cm-hero .sil').waitFor(); await capas(beto, '.cm-hero'); assert.match(await beto.locator('.cm-hero').innerText(), /52\s*minutos/); assert.doesNotMatch(await beto.locator('.cm-hero').innerText(), /kg/, 'sin prender los pesos no se ven'); assert.ok(await beto.locator('.cm-hero .musc img[data-g].a').count() > 0); await fits(beto); await beto.locator('.cm-hero').scrollIntoViewIfNeeded(); await beto.waitForFunction(() => document.querySelector('.cm-hero .cm-photo img')?.naturalWidth > 0); await shot(beto, 'muro');

  // Control automático: la dudosa sale tapada hasta tocarla; la indebida no se publica.
  assert.ok(await ana.locator('.cm-mas').isVisible());
  // Foto apaisada y pesada de cámara: vista previa al instante, viaja en JPEG de hasta 1080 px y se ve entera sobre su propio fondo.
  const grande = Buffer.from(await ana.evaluate(async () => { const c = document.createElement('canvas'); c.width = 4000; c.height = 2250; const g = c.getContext('2d'); for (let i = 0; i < 2500; i++) { g.fillStyle = `hsl(${i * 37 % 360} 60% ${20 + i % 50}%)`; g.fillRect((i * 733) % 4000, (i * 397) % 2250, 160, 160); } const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.95)); let s = ''; for (const x of new Uint8Array(await b.arrayBuffer())) s += String.fromCharCode(x); return btoa(s); }), 'base64');
  await ana.locator('[data-act="chispa"]').click(); await ana.locator('#cm-file').setInputFiles({ name: 'camara.jpg', mimeType: 'image/jpeg', buffer: grande }); const t0 = Date.now(); await ana.locator('.lz-foto').waitFor(); assert.ok(Date.now() - t0 < 500, 'la vista previa no espera a la compresión');
  const medida = await ana.evaluate(async (b64) => { const { compressImage } = await import('/mapa/ui/encuadre.js'), f = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }), t = performance.now(), o = await compressImage(f), ms = performance.now() - t, r = await compressImage(f, { razon: 9 / 16 }), m = async (x) => { const i = await createImageBitmap(x); return [i.width, i.height, x.type, x.size]; }; return { ms, antes: f.size, entera: await m(o), recorte: await m(r) }; }, grande.toString('base64'));
  console.log('Foto de cámara', JSON.stringify(medida)); assert.ok(Math.max(...medida.entera.slice(0, 2)) <= 1080 && medida.entera[2] === 'image/jpeg' && medida.entera[3] <= 300 * 1024); assert.ok(Math.abs(medida.recorte[0] / medida.recorte[1] - 9 / 16) < 0.01);
  await ana.locator('[data-act="encuadre"]').click(); const vieja0 = await ana.locator('.lz-foto').getAttribute('src'); await ana.goBack(); await ana.locator('.lz').waitFor({ state: 'detached' }); assert.equal(await ana.evaluate((u) => fetch(u).then(() => true, () => false), vieja0), false, 'al cerrar se libera la memoria');
  await ana.locator('[data-act="chispa"]').click(); await ana.locator('.lz-foto').waitFor(); await ana.locator('#cm-pub').evaluate((b) => { window.__estados = []; new MutationObserver(() => window.__estados.push(b.dataset.estado)).observe(b, { attributes: true, attributeFilter: ['data-estado'] }); }); await ana.locator('#cm-pub').click(); await ana.locator('#cm-pub').waitFor({ state: 'detached' }); assert.equal(await ana.evaluate(() => window.__estados[0]), 'guardando', 'el botón gira');
  await ana.locator('[aria-label^="Tu chispa"]').click(); for (let i = 0; i < 6 && !(await ana.locator('.ver-mia.rev').count()); i++) await ana.keyboard.press('ArrowRight'); assert.equal(await ana.locator('.ver-mia').innerText(), 'En revisión · Las 24 h empiezan al aprobarse'); await ana.locator('.ver-f .cm-photo.ancha').waitFor(); await ana.waitForTimeout(500);
  assert.deepEqual(await ana.locator('.ver-f').evaluate((f) => { const r = f.getBoundingClientRect(), p = f.querySelector('.cm-photo'); return [r.width === innerWidth, r.height === innerHeight, getComputedStyle(p, '::before').backgroundImage.startsWith('url("blob:'), getComputedStyle(p.querySelector('img')).objectFit]; }), [true, true, true, 'contain']); await shot(ana, 'visor-apaisada');
  await ana.locator('[data-act="vermenu"]').click(); await ana.locator('[data-act="verdel"]').click(); await dice(ana, /Chispa borrada/); if (await ana.locator('.ver').count()) await ana.goBack();
  const sube = async () => { await ana.locator('.cm-mas').click(); await ana.locator('#cm-text').fill('Con foto'); await ana.locator('#cm-file').setInputFiles(FOTO); await ana.locator('.lz-foto').waitFor(); await ana.locator('#cm-pub').click(); };
  base.reviewPhoto = async () => 'tapar'; await sube(); await dice(ana, /sale tapada/); assert.equal(await ana.locator('.tapada').count(), 0, 'la propia se ve');
  await beto.evaluate(() => window.com.refresh()); const tapa = beto.locator('.cm-post .tapada'); await tapa.waitFor(); await tapa.scrollIntoViewIfNeeded(); assert.match(await tapa.locator('img').evaluate((i) => getComputedStyle(i).filter), /blur/); await shot(beto, 'tapada');
  await tapa.locator('button').click(); assert.equal(await beto.locator('.tapada').count(), 0); await beto.evaluate(() => window.com.refresh()); assert.equal(await beto.locator('.tapada').count(), 0, 'no se vuelve a tapar');
  base.reviewPhoto = async () => 'rechazar'; await sube(); await dice(ana, /no se puede publicar/); await ana.goBack(); delete base.reviewPhoto;

  // «+»: siempre a mano arriba y abajo, sin la caja larga, y abre el mismo formulario.
  assert.equal(await beto.locator('.cm-escribir').count(), 0); assert.equal(await beto.getByText('Contale algo a la comunidad').count(), 0);
  await beto.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); assert.ok(await beto.locator('.cm-mas').isVisible(), 'arriba de todo'); await shot(beto, 'arriba');
  await beto.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); assert.ok(await beto.locator('.cm-mas').isVisible(), 'abajo de todo'); await shot(beto, 'mas');
  assert.ok(await beto.locator('.cm-post .cm-hero').evaluateAll((l) => l.length && l.every((e) => { const i = e.querySelector('.cm-photo img'); return e.getBoundingClientRect().height <= 380 && (!i || getComputedStyle(i).objectFit === 'cover'); })), 'fotos de 380 px como máximo');
  await beto.locator('.cm-mas').click(); await beto.locator('.cm-panel #cm-text').waitFor(); await beto.goBack();

  // La foto de la app es la de la comunidad: aprobada se ve en los dos lados; con dudas queda el personaje.
  await ana.evaluate(async (url) => { const { mountCommunity } = await import('/mapa/ui/comunidad.js'); window.com.dispose(); const root = document.querySelector('#v-comunidad'); delete root.dataset.cm; const dicho = window.dicho = [];
    window.yoApp = { avatar: 'fuego', color: 'rosa', foto: 'si', v: '' }; const im = new Image(); im.src = url; await im.decode(); const cv = Object.assign(document.createElement('canvas'), { width: 480, height: 480 }); cv.getContext('2d').drawImage(im, 0, 0, 480, 480); const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', .88));
    window.com = mountCommunity({ root, cara: { look: () => window.yoApp, foto: async () => blob, guardar: (l) => { window.yoApp = { ...l }; }, adoptar: (l, b) => { dicho.push(['adoptar', l.avatar, !!b]); window.yoApp = { avatar: l.avatar, color: l.color, ...(b ? { foto: 'si', v: l.v } : {}) }; }, rechazada: () => { delete window.yoApp.foto; }, subida: (v) => { window.yoApp.v = v; }, elegir() {} },
      client: { community: async (a, o) => { const r = await window.servicio(a, o); if (!r.ok) throw Object.assign(new Error('x'), { status: r.status }); return r; } } }); }, '/assets/v/app/hoy-gimnasio.webp');
  base.reviewPhoto = async () => 'tapar'; assert.match(await ana.evaluate(() => window.com.foto()), /se ve tu personaje/); assert.equal(await ana.evaluate(() => window.yoApp.foto), undefined);
  base.reviewPhoto = async () => 'aprobar'; await ana.evaluate(() => { window.yoApp.foto = 'si'; return window.com.refresh(); }); await ana.waitForFunction(() => window.yoApp.v); await ana.locator('.cm-gente .yo .cara').waitFor();
  await beto.evaluate(() => window.com.refresh()); await beto.waitForFunction(() => document.querySelector('.cm-post .cm-quien .cara')?.naturalWidth > 0); await beto.evaluate(() => scrollTo(0, 0)); await shot(beto, 'cara');
  // Se quita desde otro celular: este no la vuelve a subir, toma lo que dice la cuenta.
  await call('ana', 'profile', { body: { consent: true, displayName: 'Ana', look: { avatar: 'crack', color: 'palo' } } }); await ana.evaluate(() => window.com.refresh()); await ana.waitForFunction(() => window.yoApp.avatar === 'crack'); assert.equal(await ana.evaluate(() => window.yoApp.foto), undefined); assert.ok(![...docs.keys()].some((k) => k.includes('/faces/')));
  await beto.evaluate(() => window.com.refresh()); assert.equal(await beto.locator('.cara').count(), 0); delete base.reviewPhoto;

  // A las 24 horas no queda ninguna, ni para quien la subió. Con el servidor anterior todo sigue como antes.
  corrido = 24 * HORA + 60_000; await ana.evaluate(() => window.com.refresh()); assert.equal(await ana.locator('[data-chispa]').count(), 0); assert.match(await ana.locator('.cm-gente').innerText(), /por 24 horas/); await shot(ana, 'vacia'); corrido = 0;
  vieja.add('caro'); const antigua = await open('caro'); assert.equal(await antigua.locator('.cm-gente [data-act="compose"]').count(), 1); assert.equal(await antigua.locator('[data-act="chispa"]').count(), 0); await antigua.locator('[data-act="compose"]').click(); assert.equal(await antigua.locator('[data-donde]').count(), 0); await antigua.locator('[data-act="tarjetas"]').click(); assert.equal(await antigua.locator('.pu-ops button', { hasText: 'Récord' }).count(), 0);
  vieja.clear();
  // Con movimiento reducido no avanza sola.
  const calma = await open('caro', 393, 800, { reducedMotion: 'reduce' }); await calma.locator('[data-chispa]').last().click(); await calma.waitForTimeout(500); assert.ok((await segs(calma)).every((v) => Number(v) === 0 || Number(v) === 1)); await calma.locator('.ver-z').nth(1).click(); await calma.goBack();
  // Tema claro: la opción elegida se lee (fondo de la pastilla y letra distintos).
  await calma.evaluate(() => { document.documentElement.dataset.theme = 'light'; }); await calma.locator('.cm-mas').click(); await calma.waitForTimeout(400);
  assert.deepEqual(await calma.locator('.cm-panel .desliza [aria-checked="true"]').evaluateAll((l) => l.map((b) => [getComputedStyle(b).backgroundColor, getComputedStyle(b).color === getComputedStyle(b.parentElement, '::before').backgroundColor])), [['rgba(0, 0, 0, 0)', false]]); await shot(calma, 'claro'); await calma.goBack();
  if (shots) { // Solo para mirar: las que van sin foto.
    await call('caro', 'post', { body: { ...ENTRENO.body, detail: DETALLE, chispa: true } }); await call('caro', 'post', { body: { kind: 'insignia', badge: 'racha-1', chispa: true } });
    const m = await open('beto', 393, 800, { reducedMotion: 'reduce' }); await m.locator('[aria-label^="Chispa de Caro"]').click(); await shot(m, 'sinfoto-entreno'); await m.keyboard.press('ArrowRight'); await shot(m, 'sinfoto-insignia'); await m.goBack(); await m.locator('[aria-label^="Tu chispa"]').click(); await shot(m, 'sinfoto-racha'); await m.keyboard.press('ArrowRight'); await shot(m, 'sinfoto-semana');
  }
  assert.deepEqual(errors, []);
  console.log('Chispas: subir, aprobar, mirar, frenar, reaccionar, reportar, borrar, vencer y silueta OK');
} finally { await browser.close(); server.close(); }

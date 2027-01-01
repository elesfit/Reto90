// Plantillas 9:16 dentro de la comunidad: la foto se diseña, se publica en Chispas y en el muro y se ve igual. La pantalla real contra el servicio real, con Firestore en memoria y personas ficticias.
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
        disenar: async (o) => { const { openStudio } = await import('/mapa/ui/compartir.js'); return openStudio({ type: 'racha', make: () => ({ big: '12', unit: 'días de racha', title: '12 días de racha', sub: 'Día 30 de 90', kicker: 'Día 30 de 90', st: 12, fecha: '2 de marzo', days: [], stats: [[12, 'mejor racha'], [14, 'entrenos']], text: '' }), inicial: { ...o.inicial, foto: o.inicial?.foto || o.foto }, listo: o.listo, share() {}, toast: (m) => { window.dijo = m; } }); },
        client: { community: async (a, o) => { const r = await window.servicio(a, o); if (!r.ok) throw Object.assign(new Error('x'), { status: r.status }); return r; } } });
      const { closeStudio } = await import('/mapa/ui/compartir.js'); addEventListener('popstate', () => closeStudio() || c.closeSheet()); await c.refresh(); }, OPCIONES);
    return page;
  };
  const shot = async (page, name) => { if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: `${shots}/chi-${name}.png` }); } };
  const fits = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nada desborda a lo ancho');
  const dice = (page, re) => page.waitForFunction(([s, f]) => new RegExp(s, f).test([...document.querySelectorAll('.cm-status')].map((x) => x.textContent).join(' ')), [re.source, re.flags]);
  const segs = (page) => page.locator('.ver-seg i').evaluateAll((l) => l.map((x) => Number(getComputedStyle(x).getPropertyValue('--p')).toFixed(2)));

  // Medidas del JPEG guardado, leídas del propio archivo.
  const medidas = (b) => { for (let p = 2; p < b.length;) { const m = b[p + 1], n = b[p + 2] * 256 + b[p + 3]; if (m >= 0xc0 && m <= 0xc2) return [b[p + 7] * 256 + b[p + 8], b[p + 5] * 256 + b[p + 6]]; p += 2 + n; } return []; };
  const guardadas = () => [...docs].filter(([k, v]) => v.fields.image).map(([k, v]) => { const i = v.fields.image, b = i.bytesValue ? Buffer.from(i.bytesValue, 'base64') : Buffer.from(i); return { k, largo: b.length, medida: medidas(b) }; });
  const ana = await open('ana', 360, 640), cs = ana.locator('.cs');
  // Chispa: al elegir la foto se abren las plantillas.
  await ana.locator('[data-act="chispa"]').click(); await ana.locator('#cm-file').setInputFiles(FOTO); await cs.waitFor(); await ana.waitForFunction(() => /Cambiar/.test(document.querySelector('.cs-mine').textContent)); assert.equal(await cs.locator('[data-cs="share"]').innerText(), 'Usar esta imagen'); await shot(ana, 'pl-studio');
  await ana.locator('.cs-aa').click(); await ana.locator('.cs-edit textarea').fill('Doce seguidos'); await ana.locator('[data-cs="texto-ok"]').click(); await cs.locator('[data-design="neon"]').click(); await cs.locator('[data-cs="share"]').click(); await cs.waitFor({ state: 'detached' });
  const lz = ana.locator('.lz.armada'); await lz.waitFor(); await ana.waitForFunction(() => document.querySelector('.lz-foto')?.naturalWidth === 1080 && document.querySelector('.lz-foto').naturalHeight === 1920); await shot(ana, 'pl-lista');
  assert.ok(await lz.evaluate((c) => { const a = c.getBoundingClientRect(), b = c.querySelector('.lz-foto').getBoundingClientRect(); return Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2; }), 'se ve entera');
  // Se puede volver a abrir y sigue como estaba.
  await ana.locator('[data-act="disenar"]').click(); await cs.waitFor(); await ana.waitForFunction(() => /Cambiar/.test(document.querySelector('.cs-mine').textContent)); assert.equal(await cs.locator('[aria-pressed="true"][data-design]').getAttribute('data-design'), 'neon'); const lc = await ana.locator('.cs-cv').boundingBox(); await ana.locator('.cs-cv').click({ position: { x: lc.width / 2, y: lc.height * 860 / 1920 } }); assert.equal(await ana.locator('.cs-edit textarea').inputValue(), 'Doce seguidos'); await ana.locator('[data-cs="texto-ok"]').click(); await cs.locator('[data-cs="share"]').click(); await cs.waitFor({ state: 'detached' });
  await ana.locator('#cm-pub').click(); await dice(ana, /cuando ELESFIT apruebe/); let g = guardadas(); assert.equal(g.length, 1); assert.ok(g[0].largo <= 350 * 1024); assert.deepEqual(g[0].medida, [1080, 1920]); await aprobarTodo();
  const beto = await open('beto', 390, 844); await beto.locator('[data-chispa]').filter({ hasText: 'Ana' }).first().click(); await beto.waitForFunction(() => document.querySelector('.ver .cm-photo img')?.naturalWidth > 0); assert.ok(await beto.locator('.ver .cm-photo.armada img').evaluate((i) => getComputedStyle(i).objectFit === 'contain' && i.getBoundingClientRect().height <= innerHeight + 1)); await shot(beto, 'pl-visor'); await beto.goBack();
  // Muro: la foto se diseña con el botón y se ve entera, sin recortes.
  await ana.locator('.cm-mas').click(); await ana.locator('#cm-file').setInputFiles(FOTO); await ana.locator('.pu-her [data-act="disenar"]').waitFor(); assert.equal(await cs.count(), 0); await fits(ana); await shot(ana, 'pl-muro');
  await ana.locator('.pu-her [data-act="disenar"]').click(); await cs.waitFor(); await ana.waitForFunction(() => /Cambiar/.test(document.querySelector('.cs-mine').textContent)); await cs.locator('[data-design="editorial"]').click(); await cs.locator('[data-cs="share"]').click(); await cs.waitFor({ state: 'detached' }); await ana.waitForFunction(() => document.querySelector('.lz-foto')?.naturalHeight === 1920); await shot(ana, 'pl-muro-lista');
  await ana.locator('#cm-pub').click(); await dice(ana, /cuando ELESFIT la apruebe/); g = guardadas(); assert.equal(g.length, 2); assert.ok(g.every((x) => x.medida[1] === 1920 && x.medida[0] === 1080), JSON.stringify(g)); await aprobarTodo();
  await beto.evaluate(() => window.com.refresh()); const im = beto.locator('.cm-post .cm-photo img').first(); await beto.waitForFunction(() => document.querySelector('.cm-post .cm-photo img')?.naturalWidth > 0); await beto.waitForTimeout(150); assert.equal(await im.evaluate((i) => getComputedStyle(i).objectFit), 'contain'); assert.ok(await im.evaluate((i) => i.getBoundingClientRect().height <= 381)); await im.scrollIntoViewIfNeeded(); await shot(beto, 'pl-muro-visto');
  // Desde un logro: entra armada y lista para publicar.
  await ana.evaluate(async () => { const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }); c.getContext('2d').fillRect(0, 0, 1080, 1920); window.com.publicarImagen(await new Promise((r) => c.toBlob(r, 'image/jpeg', .9)), { chispa: true }); });
  await ana.locator('.lz.armada').waitFor(); assert.equal(await ana.locator('[data-donde="chispa"]').getAttribute('aria-checked'), 'true'); assert.equal(await ana.locator('[data-act="disenar"]').count(), 0); await fits(ana);
  assert.deepEqual(errors, []); console.log('Plantillas en la comunidad: OK');
} finally { await browser.close(); server.close(); }

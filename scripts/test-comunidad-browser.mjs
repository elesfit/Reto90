// Comunidad en navegador: la pantalla real contra el servicio real, con Firestore en memoria y personas ficticias.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { firestoreFields } from '../backend/lib/firestore-rest.js';
import { textQueries } from '../backend/tests/text-queries.js';
import * as svc from '../backend/lib/community-service.js';
import { setCommunityPrizes } from '../backend/lib/community-prizes.js';
import { weeklyProgressPath } from '../backend/lib/weekly-progress-service.js';
import { projectTrainingWeek } from '../mapa/data/weekly-progress-sync.js';
import { readCommunityChannel, listChannelMessages, publishChannelMessage, deleteChannelMessage } from '../backend/lib/community-channel-service.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(fileURLToPath(new URL('..', import.meta.url))), shots = process.env.SHOT_DIR;

const docs = new Map(); let tick = 0, n = 0, clock = Date.now() - 3600_000;
const put = (p, fields) => docs.set(p, { name: `x/${p}`, updateTime: `t${++tick}`, fields });
const base = { firestoreFields, now: () => (clock += 1000), random: (l) => `r${++n}`.padEnd(l, 'x'), auditId: () => `audit${++n}`, authorizeAdmin: async () => 'jefe',
  getPrivateDocument: async (_e, p) => (docs.get(p) ? structuredClone(docs.get(p)) : null),
  batchGetPrivateDocuments: async (_e, ps) => new Map(ps.map((p) => [p, docs.get(p) ? structuredClone(docs.get(p)) : null])),
  commitPrivateWrites: async (_e, w) => { for (const x of w) { const c = docs.get(x.path); if ((x.mode === 'create' && c) || (x.mode === 'update' && c?.updateTime !== x.updateTime)) return { committed: false }; }
    for (const x of w) { if (x.mode === 'delete') docs.delete(x.path); else put(x.path, { ...(x.mode === 'update' ? docs.get(x.path).fields : {}), ...x.fields }); } return { committed: true }; },
  ...textQueries(docs),
  queryPrivateDocuments: async (_e, col, { after = '', limit = 100, equal = null } = {}) => ({ documents: [...docs.keys()].filter((p) => p.startsWith(col + '/') && p.split('/').length === col.split('/').length + 1).sort().filter((p) => (!after || p > `${col}/${after}`) && (!equal || docs.get(p).fields[equal.field]?.stringValue === equal.value)).slice(0, limit).map((p) => docs.get(p)) }),
  listPrivateDocuments: async (_e, col, size) => ({ documents: [...docs.keys()].filter((p) => p.startsWith(col + '/') && p.split('/').length === col.split('/').length + 1).sort().slice(0, size).map((p) => docs.get(p)) }) };
const as = (uid) => ({ dependencies: { ...base, authorize: async () => ({ ok: true, uid, groupId: 'ene27' }) } });
let down = false;
async function call(uid, action, { query: q = {}, body } = {}) {
  if (down) return { ok: false, status: 503 };
  const o = as(uid), w = body !== undefined;
  try { return await { profile: () => (w ? svc.setCommunityProfile({}, 't', body, o) : svc.getCommunityProfile({}, 't', o)), feed: () => svc.readCommunityFeed({}, 't', { ...o, after: q.after }), chispas: () => svc.readCommunityChispas({}, 't', o), 'post/delete': () => svc.deleteCommunityPost({}, 't', q.post, o), friends: () => svc.readCommunityFriends({}, 't', o), person: () => svc.readCommunityPerson({}, 't', q.who, { ...o, after: q.after }), premios: () => setCommunityPrizes({ ELESFIT_ENVIRONMENT: 'staging' }, 't', body, { dependencies: { ...o.dependencies, now: () => Date.parse('2027-03-10T15:00:00Z') } }), people: () => svc.listCommunityPeople({}, 't', body, o), relation: () => svc.changeCommunityRelation({}, 't', body, o), face: () => svc.readCommunityFace({}, 't', q.who, o), photo: () => svc.readCommunityPhoto({}, 't', q.post, o),
    channel: () => readCommunityChannel({}, 't', o), 'channel/react': () => svc.setChannelReaction({}, 't', q.message, body, o), post: () => svc.createCommunityPost({}, 't', body, o),
    fuerza: () => svc.setCommunityFuerza({}, 't', q.post, body, o), comments: () => (w ? svc.addCommunityComment({}, 't', q.post, body, o) : svc.readCommunityComments({}, 't', q.post, o)),
    'comments/edit': () => svc.editCommunityComment({}, 't', q.post, q.comment, body, o), 'comments/delete': () => svc.deleteCommunityComment({}, 't', q.post, q.comment, o), report: () => svc.reportCommunityContent({}, 't', body, o) }[action](); }
  catch { return { ok: false, status: 400 }; }
}
for (const [uid, name] of [['ana', 'Ana'], ['beto', 'Beto'], ['caro', 'Caro'], ['dani', 'Dani']]) { put(`participants/${uid}`, firestoreFields({ accountStatus: 'active' })); if (uid !== 'dani') await call(uid, 'profile', { body: { consent: true, displayName: name } }); }
const post = (await call('ana', 'post', { body: { kind: 'racha', days: 12, text: 'Doce días <b>seguidos</b>' } })).post.id;
await call('beto', 'fuerza', { query: { post }, body: { on: true, kind: 'fuego' } });
await call('beto', 'comments', { query: { post }, body: { text: '¿Qué rutina hiciste?' } });
const publish = (text) => publishChannelMessage({}, 't', { text }, { dependencies: base });
await publish('Hoy a las 20 es el vivo: https://meet.example/abc-def. <img src=x onerror=alert(1)>');

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2' };
const page0 = `<!doctype html><html lang="es-AR"><head><meta name="viewport" content="width=device-width,initial-scale=1">HEAD</head><body class="authorized"><main class="wrap"><section class="view on" id="v-comunidad"><div id="cm-box"></div></section></main></body></html>`;
const app = await readFile(path.join(root, 'mapa/index.html'), 'utf8');
const head = (app.match(/<link[^>]+stylesheet[^>]*>/g) || []).filter((l) => !/https?:/.test(l)).join('') + (app.match(/<style[\s\S]*?<\/style>/g) || []).join('');
const server = createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html');
  if (p === '/mapa/prueba') { res.setHeader('content-type', 'text/html; charset=utf-8'); return res.end(page0.replace('HEAD', () => head)); }
  try { const f = path.join(root, p); if (!f.startsWith(root + path.sep)) throw Error(); res.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); res.end(await readFile(f)); } catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] });
try {
  const errors = [];
  const open = async (uid, width = 360, height = 640, ctx, cerrada = false, alias = "") => {
    const page = ctx ? await ctx.newPage() : await browser.newPage({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1 }); page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('dialog', (d) => d.accept());
    await page.exposeFunction('servicio', (a, o) => call(uid, a, o)); await page.goto(`http://127.0.0.1:${server.address().port}/mapa/prueba`);
    await page.evaluate(async ([readOnly, nombre, quien]) => { const { mountCommunity } = await import('/mapa/ui/comunidad.js');
      const c = window.com = mountCommunity({ readOnly, ownName: () => nombre, premios: { leer: () => (window.mios ??= nombre === 'Carolina' ? null : /\bana\b/.test(quien) ? { abiertos: [7, 30], marco: 30, fondo: 30, titulo: 30 } : null), respaldo: () => window.respaldo || 'apagado', emparejar: (cuenta) => !!window.mios && ['marco', 'fondo', 'titulo'].some((k) => window.mios[k] !== (cuenta?.[k] ?? null)), guardados: () => { window.guardados = (window.guardados || 0) + 1; }, activarRespaldo: () => { window.fueARespaldo = true; } }, root: document.querySelector('#v-comunidad'), client: { community: async (a, o) => { const r = await window.servicio(a, o); if (!r.ok) throw Object.assign(new Error('x'), { status: r.status }); return r; } } });
      addEventListener('popstate', () => c.closeSheet()); await c.refresh(); }, [cerrada, alias, uid]);
    return page;
  };
  const shot = async (page, name) => { if (shots) { await page.waitForTimeout(450); await page.screenshot({ path: `${shots}/com-${name}.png` }); } };
  const fits = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nada desborda a lo ancho');

  const caro = await open('caro'), card = caro.locator('.cm-post'), like = card.locator('[data-act="fuerza"]');
  assert.match(await card.locator('.cm-who small').innerText(), /Ed\. Feb 2027/);
  // El alias local no modifica el perfil compartido y una foto rechazada nunca se usa.
  const caraPrueba = await caro.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 180;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#A13036'; ctx.fillRect(0, 0, 180, 180);
    ctx.fillStyle = 'white'; ctx.font = '80px sans-serif'; ctx.fillText('C', 60, 118);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  });
  const retrato = (veredicto) => svc.setCommunityFace({}, 't', { photo: caraPrueba }, {
    dependencies: { ...as('caro').dependencies, reviewPhoto: async () => veredicto }
  });
  assert.equal((await retrato('rechazar')).status, 422);
  assert.ok(!(await call('caro', 'profile')).look?.foto);
  assert.ok((await retrato('aprobar')).ok);
  const propia = await open('caro', 360, 640, undefined, false, 'Carolina');
  await propia.locator('.cm-cab [data-act="yo"]').click();
  await propia.locator('.cm-retrato img.cara').waitFor();
  await propia.locator('.cm-retrato img.cara').evaluate(img => img.decode());
  assert.equal(await propia.locator('.cm-nom h2').innerText(), 'Carolina');
  assert.equal((await call('caro', 'profile')).displayName, 'Caro');
  assert.ok(await propia.locator('.cm-retrato').evaluate(el => {
    const foto = el.getBoundingClientRect(), tapa = el.parentElement.getBoundingClientRect();
    return Math.abs(foto.left + foto.right - tapa.left - tapa.right) < 2 && foto.bottom <= tapa.bottom - 14; // el panel sube 14 px sobre la portada
  }), 'la foto queda centrada y entera sobre el nombre');
  await shot(propia, 'foto'); await propia.close();
  assert.ok((await svc.setCommunityFace({}, 't', { photo: null }, as('caro'))).ok);
  assert.match(await caro.locator('.cm-msg .cm-mtxt').innerText(), /<img src=x/, 'el texto se muestra tal cual');
  assert.equal(await caro.locator('.cm-msg .cm-mtxt img').count(), 0);
  assert.equal(await caro.locator('.cm-msg a').getAttribute('href'), 'https://meet.example/abc-def');
  await fits(caro); await shot(caro, 'muro');
  // Durante una actualización se mantiene el muro, incluso si se corta la conexión.
  down = true;
  await caro.evaluate(() => { void window.com.refresh(); });
  await caro.locator('#cm-box[aria-busy="false"]').waitFor();
  assert.equal(await card.count(), 1);
  assert.equal(await caro.locator('.cm-example').count(), 0);
  down = false;
  await caro.getByRole('button', { name: 'Reintentar' }).click();
  await caro.locator('#cm-box[aria-busy="false"]').waitFor();
  assert.equal(await caro.locator('.carga-aviso').count(), 0);
  // Un toque: Fuerza. Otro toque: la saca.
  await like.click(); await caro.waitForFunction(() => document.querySelector('.cm-post .cm-act.on') && document.querySelector('.cm-post .cm-act.on b').textContent === '2' && document.querySelector('.cm-post .cm-coms b').textContent === '1'); assert.match(await like.getAttribute('aria-label'), /^Fuerza\. 2 reacciones/); assert.equal(await card.locator('footer button').count(), 3, 'una sola fila de acciones'); assert.equal(await card.locator('[data-act="seguir"]').count(), 0, 'seguir está en el perfil');
  await like.click(); await caro.waitForFunction(() => !document.querySelector('.cm-post .cm-act.on'));
  // Mantener apretado: abre las seis y no cuenta como toque.
  await like.scrollIntoViewIfNeeded(); const r = await like.boundingBox(); await caro.mouse.move(r.x + 20, r.y + 20); await caro.mouse.down(); await caro.waitForTimeout(500); await caro.mouse.up();
  assert.equal(await card.locator('.cm-rxb svg').count(), 6); assert.equal(await like.getAttribute('aria-pressed'), 'false');
  const t = await card.locator('.cm-tray').boundingBox(); assert.ok(t.x >= 0 && t.x + t.width <= 360, 'la bandeja entra en pantalla'); await shot(caro, 'reacciones');
  await card.locator('[data-kind="aplauso"]').click(); await caro.waitForFunction(() => /^Aplauso/.test(document.querySelector('.cm-post .cm-act.on')?.getAttribute('aria-label') || ''));
  await caro.waitForTimeout(100); let feed = (await call('ana', 'feed')).posts[0]; assert.deepEqual(feed.reactions, { fuerza: 0, fuego: 1, aplauso: 1, crack: 0, abrazo: 0, risa: 0 });
  // Con el dedo: apretar, deslizar y soltar elige sin levantar; soltar lejos no elige nada.
  for (const [w, kind, name] of [[320, 4, 'Abrazo'], [393, 5, 'Risa']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: shots ? 2 : 1 }), p = await open('caro', w, 700, ctx), cdp = await ctx.newCDPSession(p);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), hold = p.locator('.cm-post [data-act="fuerza"]');
    await hold.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForFunction(() => { const y = scrollY, same = window.y0 === y; window.y0 = y; return same; }, null, { polling: 200 }); const b = await hold.boundingBox(), y0 = await p.evaluate(() => scrollY), before = await hold.getAttribute('aria-label');
    await touch('touchStart', b.x + 25, b.y + 20); await p.waitForTimeout(450); const tb = await p.locator('.cm-tray').boundingBox(); assert.ok(tb.x >= 0 && tb.x + tb.width <= w, 'la bandeja entra');
    await touch('touchMove', b.x + 40, b.y - 260); await touch('touchEnd'); await p.waitForTimeout(100); assert.equal(await hold.getAttribute('aria-label'), before); await touch('touchStart', w - 5, 5); await touch('touchEnd'); await p.waitForFunction(() => !document.querySelector('.cm-tray'));
    await touch('touchStart', b.x + 25, b.y + 20); await p.waitForTimeout(450);
    for (let i = 0; i <= kind; i++) { await touch('touchMove', tb.x + 8 + (tb.width - 16) / 6 * (i + .5), tb.y + 30); await p.waitForTimeout(70); }
    await p.waitForTimeout(250); assert.equal(await p.locator('.cm-tray-n').innerText(), name); await fits(p); await shot(p, `desliza-${w}`); await touch('touchEnd');
    await p.waitForFunction((n) => document.querySelector('.cm-post .cm-act.on')?.getAttribute('aria-label').startsWith(n + '.'), name); await p.waitForTimeout(700); if (shots) await p.screenshot({ path: `${shots}/com-festejo-${w}.png` }); assert.equal(await p.evaluate(() => scrollY), y0, 'la página no se mueve al deslizar');
    await p.waitForFunction(() => !document.querySelector('.cm-vuela,.cm-burst,.cm-tray')); assert.equal(await hold.locator('.cm-rx svg').count(), 1); await ctx.close();
  }
  assert.equal((await call('ana', 'feed')).posts[0].reactions.risa, 1); await call('caro', 'fuerza', { query: { post: feed.id }, body: { on: true, kind: 'aplauso' } });
  // Con el botón, sin gesto, y cerrando al tocar afuera.
  await card.locator('[data-act="pick"]').click(); assert.equal(await card.locator('.cm-tray').count(), 1); await card.locator('.cm-txt').click(); await caro.waitForFunction(() => !document.querySelector('.cm-tray'));
  await caro.waitForTimeout(300); await card.locator('[data-act="pick"]').focus(); await caro.keyboard.press('Enter'); await caro.keyboard.press('ArrowRight'); assert.equal(await caro.evaluate(() => document.activeElement.dataset.kind), 'fuego'); await caro.keyboard.press('Escape'); await caro.waitForFunction(() => !document.querySelector('.cm-tray') && document.activeElement.dataset.act === 'pick');
  // Si el servicio falla, la reacción vuelve atrás.
  down = true; await like.click(); await caro.waitForFunction(() => /No se pudo/.test(document.querySelector('#cm-status').textContent)); assert.match(await like.getAttribute('aria-label'), /^Aplauso/); assert.equal(await like.getAttribute('aria-pressed'), 'true'); down = false;

  // Comentarios: hoja, respuesta citada, Atrás cierra solo la hoja.
  await card.locator('footer [data-act="comments"]').click(); const panel = caro.locator('.cm-panel'); await panel.locator('.cm-c').first().waitFor();
  await panel.locator('[data-act="creply"]').first().click(); assert.match(await panel.locator('.cm-replying').innerText(), /Respondés a Beto/);
  await panel.locator('.cm-cform input').fill('Yo hice la <i>B</i>'); await shot(caro, 'responder'); await panel.locator('.cm-cform button').click(); await panel.locator('.cm-c').nth(1).waitFor();
  assert.match(await panel.locator('.cm-c').nth(1).innerText(), /Caro[\s\S]*Beto Yo hice la <i>B<\/i>/); assert.equal(await panel.locator('.cm-hijos .cm-c').count(), 1, 'la respuesta va con sangría'); assert.ok((await panel.locator('.cm-c').nth(1).boundingBox()).x > (await panel.locator('.cm-c').first().boundingBox()).x + 40); assert.equal(await panel.locator('.cm-replying').isVisible(), false); assert.equal(await panel.locator('.cm-cform input').inputValue(), '');
  // Corazón a la derecha: se marca al instante, con doble toque también, y vuelve atrás si falla. En el propio se ve cuántos recibió.
  const primero = panel.locator('.cm-c').first(), cor = primero.locator('.cm-cor'), estado = () => cor.evaluate((b) => [b.getAttribute('aria-pressed'), b.querySelector('b').textContent]);
  const cb = await cor.boundingBox(); assert.ok(cb.width >= 44 && cb.height >= 44 && cb.x > 280, 'corazón grande y a la derecha'); const mio = panel.locator('.cm-c').nth(1).locator('button.cm-cor.mia'); assert.equal(await mio.isVisible(), true, 'el comentario propio también tiene corazón'); await shot(caro, 'corazon-propio'); await mio.click(); assert.equal(await mio.getAttribute('aria-pressed'), null, 'el propio no se puede marcar');
  await cor.click(); assert.deepEqual(await estado(), ['true', '1']); if (shots) await caro.screenshot({ path: `${shots}/com-chispa.png` }); await caro.waitForTimeout(150); 
  assert.equal((await call('caro', 'comments', { query: { post: feed.id } })).comments[0].fuerza, 1); await cor.click(); await caro.waitForTimeout(150); assert.deepEqual(await estado(), ['false', '']);
  await primero.locator('.cm-ct').dblclick(); await caro.waitForTimeout(150); assert.deepEqual(await estado(), ['true', '1']); await primero.locator('.cm-ct').dblclick(); await caro.waitForTimeout(150); assert.deepEqual(await estado(), ['true', '1'], 'el doble toque nunca lo saca');
  down = true; await cor.click(); await caro.waitForFunction(() => /No se pudo/.test(document.querySelector('.cm-panel .cm-status').textContent)); assert.deepEqual(await estado(), ['true', '1']); down = false;
  // Reportar vive en los tres puntos.
  assert.equal(await primero.locator('[data-act="crep"]').count(), 0); await primero.locator('[data-act="cmenu"]').click(); assert.equal(await primero.locator('.cm-menu').innerText(), 'Reportar'); await shot(caro, 'comentarios'); await primero.locator('.cm-ct').click(); assert.equal(await primero.locator('.cm-menu').count(), 0);
  // Un texto que no se permite no se pierde.
  await panel.locator('.cm-cform input').fill('mirá www.algo.com'); await panel.locator('.cm-cform button').click(); await caro.waitForFunction(() => /no se permiten enlaces/.test(document.querySelector('.cm-panel .cm-status').textContent)); assert.equal(await panel.locator('.cm-cform input').inputValue(), 'mirá www.algo.com');
  await panel.locator('.cm-c').nth(1).locator('[data-act="cmenu"]').click(); await panel.locator('[data-act="cedit"]').click(); await panel.locator('.cm-eform input').fill('Hice la B'); await panel.locator('.cm-eform [type="submit"]').click(); await caro.waitForFunction(() => /Hice la B/.test(document.querySelector('.cm-panel').innerText) && !document.querySelector('.cm-eform'));
  await caro.waitForTimeout(350); const box = await panel.boundingBox(), send = await panel.locator('.cm-cform button').boundingBox(); assert.ok(box.y >= 0 && send.y + send.height <= 640, 'el botón de enviar queda a la vista'); await fits(caro);
  await caro.goBack(); assert.equal(await panel.count(), 0); assert.equal(await card.count(), 1); assert.equal(await card.locator('.cm-coms b').innerText(), '2');
  await card.locator('footer [data-act="comments"]').click(); await caro.keyboard.press('Escape'); await caro.waitForFunction(() => !document.querySelector('.cm-panel'));

  // Quien escribió el original lo borra: la respuesta queda, la cita no.
  const beto = await open('beto', 393, 800); await beto.locator('footer [data-act="comments"]').click(); await beto.locator('.cm-c').nth(1).waitFor(); await shot(beto, 'hoja');
  await beto.locator('.cm-c').first().locator('[data-act="cmenu"]').click(); await beto.locator('[data-act="cdel"]').click(); await beto.waitForFunction(() => document.querySelectorAll('.cm-c').length === 1); assert.match(await beto.locator('.cm-c').innerText(), /ya no está/);

  // Canal: reaccionar guarda; sin sumarse se lee, sin botones.
  await caro.locator('[data-tab="canal"]').click(); await caro.locator('.cm-msg [data-act="pick"]').click(); await caro.locator('.cm-msg [data-kind="fuego"]').click(); await caro.waitForFunction(() => /^Cometa/.test(document.querySelector('.cm-msg .cm-act.on')?.getAttribute('aria-label') || '')); await caro.waitForTimeout(100);
  assert.equal((await listChannelMessages({}, 't', { dependencies: base })).items[0].reactions.fuego, 1); await fits(caro); await shot(caro, 'canal');
  const dani = await open('dani'); assert.equal(await dani.locator('.cm-msg').count(), 1); assert.equal(await dani.locator('.cm-msg [data-act="fuerza"]').count(), 0); assert.equal(await dani.locator('#cm-join').count(), 1); await shot(dani, 'sin-sumarse');

  // Perfil de otra persona: se abre desde el muro, permite agregar y Atrás vuelve al muro.
  await caro.locator('[data-tab="muro"]').click(); await caro.locator('.cm-post [data-act="person"]').first().click(); const perfil = caro.locator('.cm-perfil'); await perfil.locator('.cm-nom').waitFor(); assert.equal(await perfil.locator('.cm-puesto').count(), 0, 'sin ranking no hay puesto');
  await perfil.getByRole('heading', { name: 'Ana' }).waitFor(); await caro.waitForFunction(() => /1\s*publicación[\s\S]*0\s*seguidores[\s\S]*0\s*siguiendo/.test(document.querySelector('.cm-cif')?.innerText || '')); assert.match(await perfil.innerText(), /nunca aparecen acá/); assert.equal(await perfil.locator('.cm-gri button').count(), 1);
  assert.equal(await perfil.locator('.cm-cif button').count(), 0, 'las listas ajenas no se abren');
  await perfil.locator('[data-act="seguir"]').click(); await perfil.getByRole('button', { name: /^Siguiendo/ }).waitFor(); await caro.waitForFunction(() => /1\s*seguidor/.test(document.querySelector('.cm-cif').innerText)); assert.equal((await call('ana', 'friends')).people[0].state, 'recibida'); await fits(caro); await caro.waitForTimeout(350); await shot(caro, 'perfil');
  // Tocar el personaje de la portada le cambia el gesto, uno distinto cada vez.
  const gestos = []; for (let i = 0; i < 3; i += 1) { await perfil.locator('[data-act="gesto"]').click(); gestos.push(await perfil.locator('.pose').getAttribute('src')); assert.ok(await perfil.locator('.pose').evaluate(async (x) => { await x.decode(); return x.naturalWidth > 0; })); } assert.equal(new Set(gestos).size, 3); await caro.waitForTimeout(600); await shot(caro, 'gesto');
  await perfil.locator('[data-act="tile"]').click(); await caro.locator('.cm-panel .cm-tar').waitFor(); await caro.goBack(); assert.equal(await perfil.count(), 1, 'Atrás cierra solo los comentarios'); await caro.goBack(); assert.equal(await perfil.count(), 0); 
  // «Siguiendo» muestra lo de quienes seguís; el buscador encuentra por el comienzo del nombre.
  await caro.locator('[data-tab="siguiendo"]').click(); assert.equal(await card.count(), 1); await caro.locator('[data-tab="muro"]').click();
  await caro.locator('.cm-cab [data-act="gente"]').click(); const gente = caro.locator('.cm-person'); await gente.first().waitFor(); assert.deepEqual(await gente.locator('b').allInnerTexts(), ['Ana', 'Beto']); await shot(caro, 'buscar');
  await caro.locator('#cm-q').fill('BÉ'); await caro.waitForFunction(() => document.querySelectorAll('.cm-person').length === 1); assert.equal(await gente.locator('b').innerText(), 'Beto'); assert.ok(await caro.evaluate(() => document.activeElement.id === 'cm-q'), 'el teclado no se cierra al buscar');
  await caro.locator('#cm-q').fill('zz'); await caro.getByText('No encontramos a nadie que empiece con «zz»').waitFor(); await fits(caro); await caro.locator('#cm-q').fill(''); await gente.nth(1).waitFor();
  down = true; await caro.locator('#cm-q').fill('b'); await caro.getByRole('button', { name: 'Reintentar' }).last().waitFor(); down = false; await caro.getByRole('button', { name: 'Reintentar' }).last().click(); await gente.first().waitFor();
  await gente.locator('[data-act="seguir"]').click(); await gente.getByRole('button', { name: /^Siguiendo/ }).waitFor(); await gente.locator('[data-act="dejar"]').click(); await gente.locator('[data-act="seguir"]').waitFor(); assert.equal((await call('beto', 'friends')).people.length, 0);
  await caro.locator('[data-gtab="siguiendo"]').click(); assert.deepEqual(await gente.locator('b').allInnerTexts(), ['Ana']); await fits(caro); await shot(caro, 'siguiendo'); await caro.goBack();
  // Ana ve el aviso de seguidora nueva y la sigue también: quedan como amigas.
  const ana = await open('ana', 393, 800); assert.equal(await ana.locator('.cm-cab em').count(), 1); await ana.locator('[data-tab="siguiendo"]').click(); await ana.getByText('Todavía no seguís a nadie').waitFor(); await ana.locator('.cm-nadie img').evaluate((x) => x.decode()); await fits(ana); await shot(ana, 'sin-seguir'); await ana.locator('[data-tab="muro"]').click();
  await ana.locator('.cm-cab [data-act="gente"]').click(); assert.equal(await ana.locator('[data-gtab="seguidores"]').getAttribute('aria-selected'), 'true'); assert.equal(await ana.locator('.cm-nuevo').count(), 1); await shot(ana, 'seguidores');
  await ana.locator('.cm-des [data-act="seguir"]').click(); await ana.locator('.cm-des').getByText('Son amigos').waitFor(); assert.equal(await ana.locator('.cm-cab em').count(), 0, 'ya la vio'); assert.equal((await call('caro', 'friends')).people[0].state, 'amigo'); await ana.goBack();
  // Editar perfil: presentación, Instagram (se acepta el enlace pegado y queda solo el usuario) y quién lo ve.
  await ana.locator('.cm-cab [data-act="yo"]').click(); await ana.locator('[data-act="ajustes"]').first().click(); await ana.locator('#cm-bio').fill('Escribime a ana@correo.com'); assert.equal(await ana.locator('#cm-bio-n').innerText(), '26'); await ana.locator('#cm-save').click();
  await ana.waitForFunction(() => /no se permiten enlaces/.test(document.querySelector('.cm-panel .cm-status').textContent)); assert.equal(await ana.locator('#cm-bio').inputValue(), 'Escribime a ana@correo.com', 'lo escrito no se pierde');
  await ana.locator('#cm-bio').fill('Mamá de dos. Vuelvo a entrenar <b>después</b> de años.'); await ana.locator('#cm-ig').fill('https://www.instagram.com/Ana.Entrena/?hl=es'); await ana.waitForTimeout(300); await fits(ana); await shot(ana, 'editar');
  assert.ok(await ana.locator('#cm-save').evaluate((b) => { const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.bottom <= innerHeight && (t === b || b.contains(t)); }), '«Guardar» siempre a la vista');
  assert.ok(await ana.locator('.cm-ed-fila').evaluate((f) => { const c = [...f.children].map((x) => x.getBoundingClientRect()).map((r) => r.top + r.height / 2); return c.length === 3 && Math.max(...c) - Math.min(...c) < 2; }), 'avatar, foto y marco en una fila'); await ana.locator('#cm-leave').scrollIntoViewIfNeeded(); await shot(ana, 'editar-fin'); await ana.locator('#cm-save').click(); await ana.locator('#cm-save').waitFor({ state: 'detached' });
  assert.deepEqual((({ bio, instagram, instagramViewers }) => [bio, instagram, instagramViewers])(await call('ana', 'profile')), ['Mamá de dos. Vuelvo a entrenar <b>después</b> de años.', 'ana.entrena', 'amigos']);
  assert.match(await ana.locator('.cm-bio').innerText(), /<b>después<\/b>/, 'se muestra como texto'); assert.equal(await ana.locator('.cm-ig').getAttribute('href'), 'https://www.instagram.com/ana.entrena/'); await ana.waitForTimeout(300); await shot(ana, 'mi-perfil');
  assert.equal(await ana.locator('.cm-perfil .cf-marco').count(), 1, 'los premios de los cofres se ven en el perfil propio'); assert.equal(await ana.locator('.cm-perfil .cf-titulo').innerText(), 'Imparable');
  assert.match(await ana.locator('.cm-perfil').innerText(), /Activá el respaldo para que los demás vean tus premios/); await shot(ana, 'premios-sin-respaldo');
  assert.equal(await ana.locator('.cm-vit figure').count(), 2); await ana.locator('.cm-vit').scrollIntoViewIfNeeded(); await shot(ana, 'vitrina'); await ana.locator('[data-act="vitrina"]').click(); assert.equal(await ana.locator('[data-pf="ins"]').getAttribute('aria-selected'), 'true'); assert.equal(await ana.locator('.cm-bdg').count(), 7); await ana.waitForTimeout(500); await fits(ana); await shot(ana, 'insignias'); await ana.locator('[data-pf="mar"]').click(); assert.match(await ana.locator('.cm-pp').innerText(), /Mostrar mis pesos/); await ana.goBack();
  // Caro es amiga y ve el Instagram; Beto no, y puede reportar el perfil.
  await caro.locator('.cm-post [data-act="person"]').first().click(); await caro.locator('.cm-ig').waitFor(); await caro.waitForTimeout(300); assert.equal(await caro.locator('.cm-perfil :is(.cf-marco,.cf-titulo,.cf-fondo)').count(), 0, 'sin racha comprobada no se ven en otro perfil'); await caro.goBack();
  // Con las semanas respaldadas, el servidor comprueba la racha de 30 y los demás ven marco, fondo y título.
  for (let k = 1; k <= 5; k++) { put(weeklyProgressPath('ana', k), firestoreFields({ groupId: 'ene27', schemaVersion: 1, payload: JSON.stringify(projectTrainingWeek({ w: { [k]: { s: [1, 1, 1, 0], p: Array(7).fill(9000), h: Array(7).fill(0), ci: 0 } }, L: {}, sets: {} }, k)) })); docs.get(weeklyProgressPath('ana', k)).updateTime = '2027-03-09T12:00:00Z'; }
  await ana.evaluate(() => { window.respaldo = 'activo'; return com.premiosGuardados(); }); assert.ok(await ana.evaluate(() => window.guardados >= 1)); assert.match(await ana.evaluate(() => com.avisoPremios()), /Así te ven en la comunidad/);
  await ana.locator('.cm-cab [data-act="yo"]').click(); await ana.locator('.cm-perfil .cf-marco').waitFor(); assert.doesNotMatch(await ana.locator('.cm-perfil').innerText(), /respaldo|se guarde tu racha/); await ana.goBack();
  await caro.evaluate(() => com.refresh()); await caro.locator('.cm-post .cm-av.aro-30').first().waitFor(); assert.match(await caro.locator('.cm-post .cm-who small').first().innerText(), /^Imparable · /); await caro.locator('.cm-post .cm-av.aro-30').first().scrollIntoViewIfNeeded(); await caro.mouse.wheel(0, 260); await caro.waitForTimeout(300); await shot(caro, 'muro-marco');
  await caro.locator('.cm-post [data-act="person"]').first().click(); await caro.locator('.cm-perfil .cf-marco').waitFor(); assert.equal(await caro.locator('.cm-perfil .cf-titulo').innerText(), 'Imparable'); assert.equal(await caro.locator('.cm-perfil .cf-fondo').count(), 1); await fits(caro); await caro.waitForTimeout(500); await shot(caro, 'perfil-amiga');
  await caro.evaluate(() => { document.documentElement.dataset.theme = 'light'; }); await shot(caro, 'perfil-amiga-claro'); await caro.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await caro.goBack();
  await beto.goBack(); await beto.locator('.cm-post [data-act="person"]').first().click(); await beto.locator('.cm-bio').waitFor(); assert.equal(await beto.locator('.cm-ig').count(), 0); await beto.locator('[data-act="pmenu"]').click(); await beto.locator('[data-act="prep"]').click(); await beto.waitForFunction(() => /Lo vamos a revisar/.test(document.body.innerText)); assert.ok([...docs.keys()].some((k) => /handles\/.+\/reports\/beto$/.test(k)));
  // Personaje y color: se guardan en la cuenta y no tocan los demás datos.
  await ana.locator('.cm-cab [data-act="yo"]').click(); await ana.locator('[data-act="ajustes"]').first().click(); await ana.locator('.cm-editar [data-act="personaje"]').click(); await ana.locator('[data-pj="crack"]').click(); await ana.waitForFunction(() => document.querySelector('[data-pj="crack"]')?.getAttribute('aria-pressed') === 'true'); await ana.waitForTimeout(150); await ana.locator('[data-fondo="rosa"]').click(); await ana.waitForTimeout(150);
  const suyo = await call('ana', 'profile'); assert.deepEqual(suyo.look, { avatar: 'crack', color: 'rosa', marco: 30, titulo: 30 }, 'cambiar de personaje no saca el marco'); assert.equal(suyo.displayName, 'Ana'); await shot(ana, 'personaje');
  down = true; await ana.locator('[data-pj="risa"]').click(); await ana.waitForFunction(() => document.querySelector('[data-pj="crack"]').getAttribute('aria-pressed') === 'true'); down = false; await ana.goBack(); await ana.goBack(); await ana.goBack();
  // Publicar un logro con tarjeta y color elegido.
  await ana.locator('.cm-mas').click(); await ana.locator('[data-act="tarjetas"]').click(); await ana.locator('.pu-ops button', { hasText: 'Insignia Publicar' }).click(); await ana.locator('[data-color="palo"]').click(); await ana.locator('#cm-text').fill('Mi primera'); await shot(ana, 'publicar'); await ana.locator('#cm-pub').click();
  await ana.locator('.cm-post .t-insignia.f-palo').waitFor(); assert.equal(await ana.locator('.cm-panel').count(), 0); assert.deepEqual((({ kind, ref, color }) => [kind, ref, color])((await call('ana', 'feed')).posts.find((x) => x.kind === 'insignia')), ['insignia', 'com-primera-1', 'palo']);
  // Con varias respuestas se ve una; el resto se abre y se vuelve a cerrar.
  const raiz = (await call('ana', 'comments', { query: { post }, body: { text: 'Gracias' } })).comment.id; for (const u of ['caro', 'beto', 'caro']) await call(u, 'comments', { query: { post }, body: { text: `Respuesta de ${u}`, reply: raiz } });
  await ana.locator(`.cm-post[data-id="${post}"] .cm-coms`).click(); const hilo = ana.locator('.cm-hilo', { hasText: 'Gracias' }); await hilo.waitFor(); assert.equal(await hilo.locator('.cm-hijos .cm-c').count(), 1); assert.match(await hilo.locator('.cm-vmas').innerText(), /Ver 2 respuestas más/);
  await hilo.locator('.cm-vmas').click(); assert.equal(await hilo.locator('.cm-hijos .cm-c').count(), 3); await fits(ana); await shot(ana, 'hilo'); await hilo.locator('.cm-vmas').click(); assert.equal(await hilo.locator('.cm-hijos .cm-c').count(), 1);

  // El mejor comentario del muro también recibe me gusta, sin abrir la hoja.
  for (const u of ['caro', 'beto']) await call(u, 'fuerza', { query: { post }, body: { on: true, comment: raiz } });
  const otra = await open('beto', 393, 800), mejor = otra.locator(`.cm-post[data-id="${post}"] .cm-top`), corazon = mejor.locator('.cm-cor'); assert.match(await mejor.innerText(), /Ana Gracias/); assert.equal(await corazon.getAttribute('aria-pressed'), 'true'); await mejor.evaluate((e) => e.scrollIntoView({ block: 'end', behavior: 'instant' })); await otra.evaluate(() => scrollBy({ top: 40, behavior: 'instant' })); await shot(otra, 'mejor');
  await corazon.click(); await otra.waitForTimeout(150); assert.equal(await corazon.getAttribute('aria-pressed'), 'false'); assert.equal((await call('ana', 'comments', { query: { post } })).comments.find((k) => k.id === raiz).fuerza, 1); assert.equal(await otra.locator('.cm-panel').count(), 0); await otra.close();

  // Lo de hace más de un año sigue ahí: se trae de a tandas y solo si la persona lo pide.
  { const hoy = clock; clock = hoy - 420 * 86400_000; const primera = (await call('beto', 'post', { body: { kind: 'mensaje', text: 'La primera de todas' } })).post.id;
    for (let i = 0; i < 94; i++) { clock += 4 * 86400_000; await call(i % 3 ? 'ana' : 'beto', 'post', { body: { kind: 'racha', days: 1 + (i % 80) } }); } clock = hoy;
    const p = await open('caro', 360, 640), posts = p.locator('.cm-post'), antes = p.locator('[data-act="antes"]'); await posts.first().waitFor(); const n0 = await posts.count(); assert.ok(n0 <= 41, 'no se amontona todo');
    await antes.scrollIntoViewIfNeeded(); await shot(p, 'antes'); const y = await p.evaluate(() => scrollY); down = true; await antes.click(); await p.getByText('No se pudieron traer las anteriores').first().waitFor(); assert.equal(await posts.count(), n0, 'si falla no se pierde nada'); down = false;
    await antes.click(); await p.waitForFunction((n) => document.querySelectorAll('.cm-post').length > n, n0); assert.ok(Math.abs(await p.evaluate(() => scrollY) - y) < 60, 'la página no salta'); assert.equal(await p.locator('#cm-status').innerText(), '', 'el aviso de error se va al cargar');
    for (let i = 0; i < 6 && await antes.count(); i++) { const n = await posts.count(); await antes.click(); await p.waitForFunction((x) => document.querySelectorAll('.cm-post').length > x || !document.querySelector('[data-act="antes"]'), n); }
    assert.equal(await antes.count(), 0, 'al llegar a la primera no ofrece más'); const vieja = p.locator(`.cm-post[data-id="${primera}"]`); assert.match(await vieja.innerText(), /La primera de todas/); await vieja.scrollIntoViewIfNeeded(); await fits(p); await shot(p, 'primera');
    const ids = await posts.evaluateAll((x) => x.map((e) => e.dataset.id)); assert.equal(new Set(ids).size, ids.length, 'sin repetidas');
    await vieja.locator('[data-act="person"]').first().click(); await p.locator('.cm-gri button').first().waitFor(); const mas = p.locator('[data-act="antes-persona"]'); await mas.click(); await p.locator(`.cm-gri [data-id="${primera}"]`).waitFor(); assert.equal(await mas.count(), 0); await fits(p); await p.close(); }
  // Quien terminó sigue mirando, sin publicar, y conserva el control de lo suyo.
  { const suya = (await call('caro', 'post', { body: { kind: 'mensaje', text: 'La mía, para borrar' } })).post.id;
    const p = await open('caro', 390, 844, undefined, true); const mia = p.locator(`.cm-post[data-id="${suya}"]`); await mia.waitFor(); assert.equal(await p.locator('.cm-mas:visible,.cm-escribir,[data-act="compose"],[data-act="chispa"]').count(), 0, 'no ofrece publicar'); assert.equal(await p.locator('[data-act="antes"]').count(), 1);
    await fits(p); await shot(p, 'terminada'); await mia.locator('[data-act="menu"]').click(); await p.locator('.cm-menu [data-act="del"]').click(); await mia.waitFor({ state: 'detached' }); assert.ok(!(await call('caro', 'feed')).posts.some((x) => x.id === suya));
    const ajena = p.locator('.cm-post').filter({ hasNot: p.locator('[data-act="del"]') }).first(); await ajena.locator('[data-act="menu"]').click(); assert.equal(await p.locator('.cm-menu [data-act="seguir"]').count(), 0); assert.equal(await p.locator('.cm-menu [data-act="block"]').count(), 1); await p.close(); }

  // Panel: Leandro publica y borra. Firebase y la API están simulados; el canal es el servicio real.
  const panelPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shots ? 2 : 1 }); panelPage.setDefaultTimeout(5000); let accept = true;
  panelPage.on('pageerror', (e) => errors.push(e.message)); panelPage.on('dialog', (d) => (accept ? d.accept() : d.dismiss()));
  const origin = `http://127.0.0.1:${server.address().port}`, cors = { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
  const photoDecisions = [], image = await readFile(path.join(root, 'mapa/icon-192.png'), 'base64');
  let photoReads = 0;
  await panelPage.route('**/*', async (route) => {
    const req = route.request(), u = new URL(req.url()), js = (body) => route.fulfill({ headers: cors, contentType: 'text/javascript', body });
    if (u.pathname === '/mapa/firebase-config.js') return js(`export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';`);
    if (u.origin === origin) return route.continue();
    if (u.pathname.endsWith('firebase-app.js')) return js('export const initializeApp=(x)=>x;');
    if (u.pathname.endsWith('firebase-auth.js')) return js(`const a={currentUser:{uid:'jefe',getIdToken:async()=>'prueba'}};export const getAuth=()=>a;export const setPersistence=async()=>{};export const browserLocalPersistence={};export const signInWithCustomToken=async()=>({user:a.currentUser});export const signOut=async()=>{};export const onIdTokenChanged=(_a,cb)=>{queueMicrotask(()=>cb(a.currentUser));return()=>{};};`);
    if (req.method() === 'OPTIONS') return route.fulfill({ headers: cors, status: 204 });
    if (u.pathname === '/admin/community/photos') return route.fulfill({ headers: cors, json: {
      ok: true, items: ['uno', 'dos'].map(post => ({ post, exists: true, author: {name:'Prueba'} }))
    }});
    if (u.pathname === '/admin/community/photo') {
      photoReads++;
      return route.fulfill({headers: cors, json: {ok:true, image}});
    }
    if (u.pathname === '/admin/community/photo-decision') {
      photoDecisions.push(req.postDataJSON());
      return route.fulfill({headers: cors, json: {ok:true}});
    }
    const o = { dependencies: base };
    const r = u.pathname === '/admin/community/channel' ? (req.method() === 'GET' ? await listChannelMessages({}, 't', o) : await publishChannelMessage({}, 't', req.postDataJSON(), o))
      : u.pathname === '/admin/community/channel-delete' ? await deleteChannelMessage({}, 't', req.postDataJSON(), o) : { ok: true, items: [], token: 'prueba', firebaseToken: 'prueba', customToken: 'prueba' };
    return route.fulfill({ headers: cors, status: r.ok ? 200 : r.status, json: r });
  });
  await panelPage.goto(`${origin}/mapa/admin/`); await panelPage.waitForTimeout(400);
  await panelPage.locator('#count-fotos', {hasText:'2'}).waitFor();
  assert.equal(photoReads, 0, 'Inicio no baja imágenes privadas');
  const tab = panelPage.getByRole('tab', { name: /Comunidad/ }).or(panelPage.getByRole('button', { name: /^Comunidad/ })).first(); await tab.click();
  const photo = panelPage.locator('#cm-photos-items .item').first();
  await photo.getByRole('button', { name:'Aprobar' }).click();
  await panelPage.locator('#count-fotos', {hasText:'1'}).waitFor({state:'attached'});
  assert.deepEqual(photoDecisions, [{post:'uno', decision:'aprobar'}]);
  await photo.getByRole('button', { name:'Rechazar' }).click();
  await photo.getByText(/Escribí un motivo/).waitFor();
  assert.equal(photoDecisions.length, 1);
  await photo.locator('input').fill('Se ve un documento');
  await photo.getByRole('button', { name:'Rechazar' }).click();
  await panelPage.locator('#count-fotos', {hasText:'0'}).waitFor({state:'attached'});
  assert.deepEqual(photoDecisions[1], {post:'dos', decision:'rechazar', reason:'Se ve un documento'});
  await panelPage.locator('[data-tab=mensajes]').click();
  await panelPage.locator('#cc-items .item').first().waitFor(); assert.match(await panelPage.locator('#cc-items').innerText(), /Todas las ediciones[\s\S]*Cometa 1/i);
  await panelPage.locator('#cc-text').fill('Arranca la semana 5 <b>ojo</b>'); await panelPage.locator('#cc-group').selectOption('ene27');
  accept = false; await panelPage.locator('#cc-send').click(); await panelPage.waitForTimeout(100); assert.equal(await panelPage.locator('#cc-items .item').count(), 1, 'sin confirmar no publica');
  accept = true; await panelPage.locator('#cc-send').click(); await panelPage.waitForFunction(() => document.querySelectorAll('#cc-items .item').length === 2);
  assert.equal(await panelPage.locator('#cc-items b').count(), 0); assert.equal(await panelPage.locator('#cc-text').inputValue(), ''); await panelPage.locator('#community-channel').scrollIntoViewIfNeeded(); await shot(panelPage, 'panel'); await fits(panelPage);
  assert.equal((await call('ana', 'channel')).messages.length, 2);
  await panelPage.locator('#cc-items .item').first().getByRole('button', { name: 'Borrar' }).click(); await panelPage.waitForFunction(() => document.querySelectorAll('#cc-items .item').length === 1); assert.equal((await call('ana', 'channel')).messages.length, 1);
  assert.deepEqual(errors, []);
  assert.equal((await deleteChannelMessage({}, 't', { id: (await listChannelMessages({}, 't', { dependencies: base })).items[0].id }, { dependencies: base })).ok, true);
  console.log('Comunidad: reacciones, respuestas, canal, perfiles, amistad, personaje y tarjetas OK');
} finally { await browser.close(); server.close(); }

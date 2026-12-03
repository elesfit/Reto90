// Temporary staging-only frontend delivery. This worker has no database,
// credentials or API bindings. The public repository revision is immutable.
// The generated settings module is supplied by the staging build, never Git.
import { manifest, revision, firebaseConfigSource, serviceWorkerSource } from './staging-frontend-settings.mjs';

const HOST = 'elesfit.com.ar';
const PREFIX = '/Reto90-staging/';
const TYPES = Object.freeze({html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json; charset=utf-8',webmanifest:'application/manifest+json',png:'image/png',webp:'image/webp',mp4:'video/mp4',pdf:'application/pdf',txt:'text/plain; charset=utf-8'});
const publicFiles = new Set(manifest);
function headers(type, cache = 'no-store') {
  return new Headers({'Content-Type':type,'Cache-Control':cache,'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'strict-origin-when-cross-origin'});
}
function plain(message, status) { return new Response(message,{status,headers:headers('text/plain; charset=utf-8')}); }
export async function serveStaging(request, fetchImpl = fetch) {
  const url = new URL(request.url);
  if (url.protocol !== 'https:' || url.hostname !== HOST || !url.pathname.startsWith(PREFIX)) return plain('Not found',404);
  if (request.method !== 'GET' && request.method !== 'HEAD') return plain('Method not allowed',405);
  let name = url.pathname.slice(PREFIX.length);
  if (name === '') return new Response(null,{status:302,headers:{Location:PREFIX+'mapa/','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
  if (name === 'mapa' || name === 'mapa/admin') return new Response(null,{status:308,headers:{Location:PREFIX+name+'/','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
  if (name === 'mapa/' || name === 'mapa/admin/') name += 'index.html';
  if (!publicFiles.has(name)) return plain('Not found',404);
  const head = request.method === 'HEAD';
  if (name === 'mapa/firebase-config.js') return new Response(head?null:firebaseConfigSource,{headers:headers(TYPES.js)});
  if (name === 'mapa/sw.js') return new Response(head?null:serviceWorkerSource,{headers:headers(TYPES.js)});
  if (!/^[0-9a-f]{40}$/.test(revision)) return plain('Staging unavailable',503);
  const type = TYPES[name.split('.').pop()];
  if (!type) return plain('Not found',404);
  // Do not forward cookies, authorization headers, query strings, or client URLs.
  const upstream = 'https://raw.githubusercontent.com/elesfit/Reto90/'+revision+'/'+name.split('/').map(encodeURIComponent).join('/');
  try {
    const result = await fetchImpl(upstream,{method:request.method,redirect:'error'});
    if (!result.ok) return plain('Staging asset unavailable',result.status===404?404:503);
    const resultHeaders=headers(type,name.endsWith('.html')||name.endsWith('.js')?'no-store':'public, max-age=3600');
    return new Response(head?null:result.body,{status:200,headers:resultHeaders});
  } catch { return plain('Staging asset unavailable',503); }
}
export default {fetch(request) {return serveStaging(request);}};

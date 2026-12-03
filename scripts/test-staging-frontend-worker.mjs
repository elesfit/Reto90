import assert from 'node:assert/strict';
import { mkdtemp, copyFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir=await mkdtemp(path.join(tmpdir(),'elesfit-staging-delivery-'));
try {
  await copyFile(new URL('./staging-frontend-worker.mjs',import.meta.url),path.join(dir,'worker.mjs'));
  await writeFile(path.join(dir,'staging-frontend-settings.mjs'),`export const revision='${'a'.repeat(40)}';export const manifest=['mapa/index.html','mapa/admin/index.html','mapa/firebase-config.js','mapa/sw.js','assets/icon.webp'];export const firebaseConfigSource='staging-config';export const serviceWorkerSource='staging-sw';`);
  const {serveStaging}=await import(pathToFileURL(path.join(dir,'worker.mjs')));
  const calls=[];
  const upstream=async(url,opts)=>{calls.push({url,opts});return new Response('fixture',{status:200,headers:{'Set-Cookie':'never-forward=1'}});};
  const req=(p,init)=>new Request('https://elesfit.com.ar'+p,init);
  const base='/Reto90-staging/';
  assert.equal((await serveStaging(req('/Reto90/mapa/'),upstream)).status,404);
  assert.equal((await serveStaging(req(base+'mapa/tests/example.js'),upstream)).status,404);
  assert.equal((await serveStaging(req(base+'mapa/',{method:'POST'}),upstream)).status,405);
  assert.equal((await serveStaging(req(base),upstream)).headers.get('location'),base+'mapa/');
  assert.equal(await (await serveStaging(req(base+'mapa/firebase-config.js'),upstream)).text(),'staging-config');
  assert.equal(await (await serveStaging(req(base+'mapa/sw.js'),upstream)).text(),'staging-sw');
  const page=await serveStaging(req(base+'mapa/?private=never-forward',{headers:{Authorization:'Bearer synthetic',Cookie:'synthetic=1'}}),upstream);
  assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/^text\/html/);
  assert.equal(page.headers.get('cache-control'),'no-store');assert.equal(page.headers.get('set-cookie'),null);
  assert.equal(page.headers.get('x-robots-tag'),'noindex, nofollow, noarchive');
  assert.equal(calls.length,1);assert.equal(calls[0].url,'https://raw.githubusercontent.com/elesfit/Reto90/'+ 'a'.repeat(40) +'/mapa/index.html');
  assert.deepEqual(calls[0].opts,{method:'GET',redirect:'error'});
  assert.equal((await serveStaging(req(base+'mapa/admin/'),async()=>new Response('',{status:403}))).status,503);
  console.log('Staging frontend route isolation, allowlist, local config, cache and upstream header tests passed.');
} finally { await rm(dir,{recursive:true,force:true}); }

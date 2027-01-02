import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cp,readFile,mkdir,rm,mkdtemp,writeFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {buildStaging} from '../../scripts/build-staging.mjs';
import {challengeAccess} from '../../backend/lib/platform-policy.js';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const env={ELESFIT_ENVIRONMENT:'staging',ELESFIT_ESTUDIO_STAGING:'1',
  ELESFIT_STAGING_FIREBASE_API_KEY:'fixture',ELESFIT_STAGING_FIREBASE_AUTH_DOMAIN:'elesfit-90-staging.firebaseapp.com',
  ELESFIT_STAGING_FIREBASE_PROJECT_ID:'elesfit-90-staging',ELESFIT_STAGING_FIREBASE_STORAGE_BUCKET:'elesfit-90-staging.firebasestorage.app',
  ELESFIT_STAGING_FIREBASE_MESSAGING_SENDER_ID:'123456',ELESFIT_STAGING_FIREBASE_APP_ID:'1:123456:web:abcde',
  ELESFIT_STAGING_API_BASE_URL:'https://api-staging.elesfit.com.ar'};
const read=p=>readFile(p,'utf8');
async function fixture(t){
  const rootDir=await mkdtemp(path.join(tmpdir(),'estudio-qa-'));
  t.after(()=>rm(rootDir,{recursive:true,force:true}));
  await mkdir(path.join(rootDir,'assets'));
  await mkdir(path.join(rootDir,'.git'));
  for(const f of ['mapa/legacy-app.js','mapa/admin/admin.js','mapa/platform-access.js','mapa/ui/compartir.js','mapa/ui/vibrar.js',
    'mapa/sw.js','mapa/firebase-config.js','estudio/integracion','estudio/SHA256SUMS','estudio/ELESFIT-Estudio-v4.3.html'])
    await cp(path.join(repo,f),path.join(rootDir,f),{recursive:true});
  return {rootDir,build:opts=>buildStaging({rootDir,env:{...env,...opts}})};
}
test('compilación opcional y reversible sin cambios en mapa',async t=>{
  const {build,rootDir}=await fixture(t);
  const original=await read(rootDir+'/mapa/legacy-app.js');
  const {output}=await build();
  assert.equal(await read(rootDir+'/mapa/legacy-app.js'),original);
  assert.match(await read(output+'/mapa/legacy-app.js'),/STAGING && fresh && rankingClient/);
  assert.match(await read(output+'/mapa/ui/compartir.js'),/if \(estudio && !listo\)/);
  assert.deepEqual((await readdir(output+'/estudio/integracion')).sort(),['datos.js','opcionales.js','puente.js','sesion.js']);
  assert.match(await read(output+'/mapa/firebase-config.js'),/api-staging\.elesfit/);
  await build({ELESFIT_ESTUDIO_STAGING:undefined});
  assert.equal(await read(output+'/mapa/legacy-app.js'),original);
  assert.ok(!(await readdir(output)).includes('estudio'));
});
test('rechaza producción, entrada alterada y parche incompatible',async t=>{
  const {build,rootDir}=await fixture(t);
  await assert.rejects(build({ELESFIT_ENVIRONMENT:'production'}),/requires staging/);
  await assert.rejects(build({ELESFIT_STAGING_API_BASE_URL:'https://api.elesfit.com.ar'}),/Staging API/);
  await writeFile(rootDir+'/estudio/integracion/datos.js','cambio');
  await assert.rejects(build(),/sin verificar/);
  await writeFile(rootDir+'/mapa/legacy-app.js','cambio');
  await assert.rejects(build(),/compatibilidad/);
  assert.ok(!(await readdir(rootDir)).includes('dist-staging'));
});
test('calendario QA permitido, corte correcto y sin reconocimientos',async t=>{
  const {build}=await fixture(t);
  const {output}=await build({ELESFIT_STAGING_TEST_START_1:'2027-01-11',ELESFIT_STAGING_TEST_START_2:'2027-04-12'});
  const {preparar}=await import(pathToFileURL(output+'/estudio/integracion/datos.js'));
  const base={edition:'E01',active:()=>true,eligible:()=>true};
  const models=preparar({...base,type:'ranking',consent:true,table:{provisional:true,throughDay:2,rows:[{me:true,total:100,rank:1}]}});
  assert.equal(models.M02.cut,'2027-01-12');
  assert.equal(preparar({...base,type:'monolito'}),null);
  assert.match(await read(output+'/estudio/integracion/sesion.js'),/2027-01-11T03:00/);
});
test('la política del servidor impide el acceso anticipado y el de retirados',()=>{
  const state=(status,now)=>challengeAccess({account:{accountStatus:'active'},enrollment:{groupId:'ene27',status},
    edition:{status:'active',startAt:'2027-02-01T03:00:00Z',endAt:'2027-05-02T03:00:00Z'},now:Date.parse(now)}).state;
  assert.equal(state('approved','2027-01-02'),'prelaunch');
  assert.equal(state('approved','2027-02-02'),'read-write');
  assert.equal(state('withdrawn','2027-02-02'),'blocked');
});
test('Pages de QA usa el selector con las fechas del piloto y admite desactivación',async t=>{
  const {build}=await fixture(t);
  const qa={ELESFIT_ESTUDIO_STAGING:undefined,GITHUB_REPOSITORY:'elesfit/Reto90-staging',
    GITHUB_EVENT_NAME:'workflow_dispatch',ELESFIT_STAGING_TEST_START_1:'2026-12-21',ELESFIT_STAGING_TEST_START_2:'2027-03-22'};
  const {output}=await build(qa);
  assert.match(await read(output+'/estudio/integracion/sesion.js'),/2026-12-21T03:00/);
  const app=await read(output+'/mapa/legacy-app.js');
  assert.match(app,/datosSemana\(r\)/);
  assert.doesNotMatch(app,/pilotoLocal|community\.plantillas/);
  for(const override of [{GITHUB_REPOSITORY:'elesfit/Reto90'},{GITHUB_EVENT_NAME:'push'},{ELESFIT_ESTUDIO_STAGING:'0'}]){
    await build({...qa,...override});
    assert.ok(!(await readdir(output)).includes('estudio'));
  }
});

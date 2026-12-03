import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep,extname} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const root=fileURLToPath(new URL('../../',import.meta.url));
const mime={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.png':'image/png','.webp':'image/webp'};
test('EPS dashboard renders locally at mobile and desktop widths, no network/API or errors',async()=>{
  const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root.endsWith(sep)?root:root+sep))throw Error();const b=await readFile(p);res.writeHead(200,{'Content-Type':mime[extname(p)]??'application/octet-stream'});res.end(b);}catch{res.writeHead(404);res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin=`http://127.0.0.1:${server.address().port}`;let browser;
  try{
    browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
    const page=await browser.newPage();const errors=[];const external=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(origin))external.push(r.url());});
    for(const width of [320,360,390,768,1280]){
      await page.setViewportSize({width,height:800});await page.goto(origin+'/mapa/design-lab/eps-dashboard.html');
      await page.getByRole('heading',{name:'Tu misión de hoy'}).waitFor();
      assert.ok(await page.getByText('Completar tu sesión de descarga').isVisible());
      assert.ok(await page.getByText('Puntos confirmados · ranking provisional').isVisible());
      await page.getByText('Ver desglose detallado').click();assert.ok(await page.getByText('Progresión deportiva',{exact:true}).isVisible());
      await page.getByText('Historial de puntos').click();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`overflow ${width}`);
      await page.goto(origin+'/mapa/design-lab/eps-review-panel.html');
      await page.getByRole('heading',{name:'Mi evolución'}).waitFor();
      assert.ok(await page.getByRole('heading',{name:'Desglose EPS'}).isVisible());
      await page.getByRole('button',{name:'Revisión administrativa (demo)'}).click();
      assert.ok(await page.getByRole('heading',{name:'Revisión de rendimiento'}).isVisible());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`review overflow ${width}`);
      await page.goto(origin+'/mapa/design-lab/eps-achievements.html');
      await page.getByRole('heading',{name:'Mis insignias'}).waitFor();
      assert.ok(await page.getByText('Todavía no hay reconocimientos oficiales publicados.').isVisible());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`achievements overflow ${width}`);
      await page.goto(origin+'/mapa/design-lab/monolito-gallery.html');
      await page.getByRole('heading',{name:'Compañerismo'}).waitFor();
      assert.equal(await page.locator('.monolito-gallery article').count(),15);
      assert.equal(await page.locator('.monolito-gallery img').count(),30);
      await page.locator('.monolito-gallery img').evaluateAll(imgs=>imgs.forEach(img=>img.loading='eager'));
      await page.waitForFunction(()=>[...document.querySelectorAll('.monolito-gallery img')].every(img=>img.complete&&img.naturalWidth===256));
      for(const theme of ['light','dark']){
        await page.evaluate(theme=>document.documentElement.dataset.efTheme=theme,theme);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`MONOLITO ${theme} overflow ${width}`);
      }
      await page.goto(origin+'/mapa/design-lab/eps-source-view.html');
      await page.getByRole('heading',{name:'MIS REGISTROS'}).waitFor();
      await page.getByText('Semana 1 · Registros disponibles').click();
      assert.ok(await page.getByText(/0 pasos · Manual/).isVisible());
      assert.ok(await page.getByText('Datos declarados · no certificados').isVisible());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`records overflow ${width}`);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});

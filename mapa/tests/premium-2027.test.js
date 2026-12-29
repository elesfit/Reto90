import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
test("acabado premium se carga al final y conserva la navegación de cinco destinos",()=>{
  const html=read("index.html");
  assert.ok(html.indexOf('href="ui/acabado-2027.css"')>html.indexOf('href="ui/objetos.css"'));
  const nav=html.match(/<nav class="nav"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...nav.matchAll(/data-v="([^"]+)"/g)].map(x=>x[1]),["inicio","semana","reto","comunidad","progreso"]);
  assert.match(html,/id="go-week"/);
});
test("imágenes WebP locales livianas, incluidas en caché offline",()=>{
  const css=read("ui/acabado-2027.css"),sw=read("sw.js");
  assert.doesNotMatch(css + sw, /fondo-ef/);
  for(const name of ["mancuerna","discos","nutricion"]){
    const path="assets/premium-2027/"+name+".webp";
    const f=new URL("../"+path,import.meta.url);assert.ok(statSync(f).size<60000);
    assert.equal(readFileSync(f).subarray(8,12).toString(),"WEBP");
    assert.ok(css.includes(path));assert.ok(sw.includes('"'+name+'"'));
  }
  assert.match(sw,/\.\/ui\/acabado-2027\.css/);
});
test("EF solo en la apertura y una única marca del reto junto al perfil",()=>{
  const html=read("index.html"),boot=read("boot-intro.js");
  assert.match(html,/class="ef-boot-logo"><img src="\.\.\/assets\/logo-elesfit\.png"/);
  assert.match(boot,/class="ef-boot-logo"><img src="\.\.\/assets\/logo-elesfit\.png"/);
  assert.equal(html.match(/logo-elesfit\.png/g).length,1);
  assert.equal(html.match(/href="#m90"/g).length,1);
  assert.match(html,/id="me-btn"[\s\S]*?<svg class="mk"[^>]*><use href="#m90"\/><\/svg>\s*<div class="ttl">Reto <b>ELESFIT 90<\/b>/);
  assert.doesNotMatch(html,/ef27-brand|reto90-mark/);
  for (const src of ["auth-entry.js","ui/beta.js","ui/comunidad.js"]) {
    assert.doesNotMatch(read(src),/logo-elesfit\.png/);
  }
  assert.match(read("auth-entry.js"),/href="#m90"/);
  assert.doesNotMatch(read("ui/comunidad.js"),/href="#m90"/);
});

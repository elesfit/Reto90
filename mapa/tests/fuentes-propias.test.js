import test from "node:test";
import assert from "node:assert/strict";
import {readFile,readdir,access} from "node:fs/promises";
const root=new URL("../../",import.meta.url);
const read=p=>readFile(new URL(p,root),"utf8");
test("las letras salen del propio sitio y ninguna pantalla llama a Google Fonts",async()=>{
  const files=(await readdir(new URL("mapa/",root),{recursive:true})).filter(f=>/\.(html|css)$/.test(f)&&!f.includes("node_modules"));
  assert.ok(files.length>5);
  for(const f of files)assert.doesNotMatch(await read("mapa/"+f),/fonts\.(googleapis|gstatic)\.com/,f);
  assert.match(await read("mapa/index.html"),/href="\.\.\/assets\/fonts\/fonts\.css"/);
  assert.match(await read("mapa/admin/index.html"),/href="\.\.\/\.\.\/assets\/fonts\/fonts\.css"/);
});
test("cada letra declarada existe y las que usa la app quedan guardadas sin conexión",async()=>{
  const css=await read("assets/fonts/fonts.css"),sw=await read("mapa/sw.js");
  const names=[...css.matchAll(/url\(([^)]+)\)/g)].map(m=>m[1]);
  assert.equal(names.length,20);
  for(const n of names){
    await access(new URL("assets/fonts/"+n,root));
    if(!n.includes("latin-ext"))assert.ok(sw.includes('"'+n.replace(".woff2","")+'"'),n);
  }
  for(const [family,weights] of Object.entries({Oswald:[500,600,700],Poppins:[400,500,600,700],Teko:[500,600],'"Playfair Display"':[700],'"Space Mono"':[700]}))
    for(const w of weights)assert.ok(css.includes(`font-family:${family};font-style:normal;font-weight:${w};`),family+w);
});

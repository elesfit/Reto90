import {readFile,readdir,access} from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const root=path.resolve(process.argv[2]||"dist-preview");
const read=f=>readFile(path.join(root,f),"utf8");
const files=await readdir(root,{recursive:true});
const catalog=JSON.parse(await read("mapa/assets/awards/monolito/catalog.json"));
assert.equal(catalog.badges.length,15);
for(const b of catalog.badges)for(const size of catalog.sizes)for(const state of catalog.states)
  await access(path.join(root,"mapa/assets/awards/monolito/assets",String(size),b.id+"-"+state+".png"));
for(const f of files.filter(f=>/\.(?:html|m?js)$/.test(f))){
  const s=await read(f);
  assert.doesNotMatch(s,/AIza[\w-]{35}|www\.gstatic\.com\/firebasejs|serviceWorker\.register\(/,f);
  if(f.endsWith(".html"))assert.ok(s.includes("connect-src 'self'"),f);
  if(/\.m?js$/.test(f))for(const m of s.matchAll(/(?:from\s*|import\s*\(\s*)["']([./][^"']+)["']/g)){
    const target=m[1].startsWith("/")?m[1].slice(1):path.join(path.dirname(f),m[1]);
    await access(path.join(root,target));
  }
}
console.log("Verified 15 badges, 90 images, local imports and isolated HTML");
const home=await read("mapa/index.html");
assert.match(home,/href="ui\/cinematic.css"/);
for(const id of ["go-week","go-map","go-evolution","home-day","home-workouts","home-habits","home-steps","h-bar"])
  assert.equal(home.split('id="'+id+'"').length,2,id);
const styles=await read("mapa/ui/cinematic.css");
const modules=await read("mapa/ui/platform-components.js");
for(const match of (home+styles+modules).matchAll(/assets\/v\/app\/[\w-]+\.webp/g))
  await access(path.join(root,match[0]));
console.log("Verified dashboard controls and local photography");

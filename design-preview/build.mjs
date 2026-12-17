import {readFile,writeFile,mkdir,cp,readdir} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url)),out=path.resolve(process.argv[2]||"dist-preview");
if(out===root||!["dist","dist-preview"].includes(path.basename(out)))throw Error("Use a separate empty dist directory");
await mkdir(out,{recursive:true});
if((await readdir(out)).length)throw Error("Output must be empty");
const policy="default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; form-action 'none'; base-uri 'none'; worker-src 'none'";
async function emit(src,dest=src){
  let s=await readFile(path.join(root,src),"utf8");
  if(dest.endsWith(".html"))s=s.replace(/<head[^>]*>/i,h=>h+'<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="'+policy+'">'+(dest==="index.html"?"":'<script src="/boot.js"></script>'));
  if(dest.endsWith(".js")||dest.endsWith(".mjs")){
    s=s.replace(/https:\/\/www\.gstatic\.com\/firebasejs\/[^"']+/g,"/fixtures.js")
      .replace(/(["'])(?:\.\.?\/)(?:firebase-config|auth-client|admin-client)\.js\1/g,'"/fixtures.js"')
      .replaceAll("elesfit-90-staging","elesfit-preview").replaceAll("api-staging.elesfit.com.ar","preview.invalid")
      .replaceAll("5491169128457","0000000000")
      .replace(/if\s*\(\s*"serviceWorker" in navigator\s*\)[^\n]+/g,"")
      .replaceAll("navigator.clipboard.writeText(","Promise.resolve(").replaceAll("await navigator.share(","await Promise.resolve(");
  }
  if(/AIza[\w-]{35}|BEGIN PRIVATE KEY|FIREBASE_SERVICE_ACCOUNT_JSON/.test(s))throw Error("Unexpected configuration in "+src);
  const file=path.join(out,dest);await mkdir(path.dirname(file),{recursive:true});await writeFile(file,s);
}
for(const f of ["index.html","fixtures.js","boot.js"])await emit("design-preview/"+f,f);
for(const f of ["index.html","legal.html","auth-entry.js","platform-access.js","prelaunch.js","device-platform.js","legacy-app.js","ranking-progress.js","admin/index.html","admin/admin.js"])await emit("mapa/"+f);
for(const dir of ["mapa/ui","mapa/data","mapa/design-lab","backend/lib"]){
  for(const f of await readdir(path.join(root,dir))){
    if(f.includes(".test.")||!(/\.(?:html|css|m?js|json)$/.test(f)))continue;
    if(dir==="backend/lib"&&!/^eps-.*\.mjs$/.test(f))continue;
    await emit(dir+"/"+f);
  }
}
for(const f of ["assets/v","assets/logo-elesfit.png","assets/favicon-32.png","assets/reto90-hero.webp","assets/guia-comidas-elesfit.pdf","mapa/assets/awards/monolito","mapa/icon-192.png","mapa/icon-512.png","mapa/atlas3d"])await cp(path.join(root,f),path.join(out,f),{recursive:true});
// Mapa con personajes de «Reto 90»: la página y sus sprites, sin las fuentes de preparación.
{const f="mapa/prototipos/recorrido-sprites.html";await mkdir(path.dirname(path.join(out,f)),{recursive:true});
 // Va dentro de un iframe de la app: solo la política aislada, sin el menú de la Preview.
 await writeFile(path.join(out,f),(await readFile(path.join(root,f),"utf8")).replace(/<head[^>]*>/i,h=>h+'<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="'+policy+'">'));}
await cp(path.join(root,"mapa/prototipos/mapa-sprites"),path.join(out,"mapa/prototipos/mapa-sprites"),{recursive:true,filter:src=>!src.includes(path.sep+"fuente")&&!src.endsWith(".md")});
console.log("Built isolated ELESFIT preview");

import {createRequire} from "node:module"; import fs from "node:fs"; import path from "node:path";
const {chromium}=createRequire("/opt/node22/lib/node_modules/")("playwright");
const [,,raiz,origen,salida,modo]=process.argv; fs.mkdirSync(salida,{recursive:true});
const b=await chromium.launch(); const p=await b.newPage(); await p.goto("file://"+path.join(path.dirname(process.argv[1]),"pagina.html"));
const uri=f=>"data:image/webp;base64,"+fs.readFileSync(path.join(origen,f)).toString("base64");
await p.evaluate(j=>{F=JSON.parse(j)},fs.readFileSync(path.join(raiz,"rafi-fuego.json"),"utf8"));
const fij={1:"fijas/dia-1",7:"fijas/dia-7",14:"fijas/dia-14",30:"color/dia-azul",60:"color/dia-violeta",90:"color/dia-dorado"},tir={1:"tiras/dia-1",7:"tiras/dia-7",14:"tiras/dia-14",30:"color/tira-azul",60:"color/tira-violeta",90:"color/tira-dorado"};
const guardar=(n,u)=>{const f=path.join(salida,n+".png");fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,Buffer.from(u.split(",")[1],"base64"))};
for(const d of [1,7,14,30,60,90]){
 guardar(fij[d],await p.evaluate(async([u,d])=>{const m=new Image();m.src=u;await m.decode();const o=document.createElement('canvas');o.width=480;o.height=600;const bs=document.createElement('canvas');bs.width=480;bs.height=600;bs.getContext('2d').drawImage(m,0,0,480,600);etapa(o.getContext('2d'),d,8,bs,2);return o.toDataURL()},[uri(fij[d]+".webp"),d]));
 if(modo==="todo")guardar(tir[d],await p.evaluate(async([u,d])=>{const m=new Image();m.src=u;await m.decode();const o=document.createElement('canvas');o.width=2160;o.height=2400;const og=o.getContext('2d');for(let i=0;i<72;i++){const c=document.createElement('canvas'),bs=document.createElement('canvas');c.width=bs.width=240;c.height=bs.height=300;const X=i%9*240,Y=Math.floor(i/9)*300;bs.getContext('2d').drawImage(m,X,Y,240,300,0,0,240,300);etapa(c.getContext('2d'),d,i,bs,1);og.drawImage(c,X,Y);}return o.toDataURL()},[uri(tir[d]+".webp"),d]));
}
await b.close();

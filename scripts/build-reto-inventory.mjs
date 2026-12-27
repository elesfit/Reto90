import { readFileSync, writeFileSync } from "node:fs";
import { indexExerciseCatalog } from "../mapa/data/exercise-catalog.js";
import { makeProductionInventory } from "../mapa/data/reto-production-inventory.js";
const read = path => readFileSync(new URL(`../${path}`,import.meta.url),"utf8");
const routines=JSON.parse(read("mapa/legacy-app.js").match(/const R = (\{.*\});/)[1]);
const catalog=indexExerciseCatalog(JSON.parse(read("mapa/data/exercise-catalog.json")));
const inventory=makeProductionInventory(routines,catalog);
const csv=value=>`"${String(value??"").replaceAll('"','""')}"`;
const headers=["Prioridad","Semana primera","ID ELESFIT","Nombre del ejercicio","ID catálogo origen","Nombre catálogo origen","Equipamiento","Variante","Dificultad (editorial)","ID multimedia hombre","ID multimedia mujer","Rutinas","Etiquetas originales","Ocurrencias","Estado","Observaciones"];
const rows=inventory.assets.map(a=>[a.priority,a.firstWeek,a.id,a.name,a.upstreamId??"Sin equivalencia exacta; extensión ELESFIT",a.upstreamName,a.equipment,a.contexts.map(c=>c==="gym"?"Gimnasio":"Casa").join(" / "),a.difficulty,a.maleMediaId,a.femaleMediaId,a.routines.join(", "),a.labels.join(" | "),a.occurrenceCount,"Pendiente revisión",a.notes.join(" | ")]);
const files={"mapa/data/reto-production-inventory.json":JSON.stringify(inventory,null,2)+"\n","docs/ELESFIT_Reto90_inventario_videos.csv":"\uFEFF"+[headers,...rows].map(row=>row.map(csv).join(",")).join("\n")+"\n"};
for(const [path,contents] of Object.entries(files)) { const url=new URL(`../${path}`,import.meta.url); if(process.argv.includes("--check")){if(readFileSync(url,"utf8")!==contents)throw Error(`Stale inventory: ${path}`);}else writeFileSync(url,contents); }
console.log(JSON.stringify({occurrences:inventory.occurrences.length,labels:new Set(inventory.occurrences.map(o=>o.label)).size,assets:inventory.assets.length,external:inventory.assets.filter(a=>a.upstreamId).length,extension:inventory.assets.filter(a=>!a.upstreamId).length,media:inventory.assets.length*2,priorities:Object.fromEntries(["P1","P2","P3"].map(p=>[p,inventory.assets.filter(a=>a.priority===p).length]))}));

import test from "node:test";
import assert from "node:assert/strict";
import { DISENOS } from "../ui/compartir.js";
import { balance, modelo } from "../ui/piloto-plantillas.js";

test("no cambia el catálogo de nueve diseños",()=>{
  assert.deepEqual([...new Set(Object.values(DISENOS).flat())].sort(),
    ["anillo","boleta","diploma","editorial","glass","jefe","kilos","mapa","neon"]);
});
test("serie sin duración y carga opcional",()=>{
  const make=({kilos})=>({kilos:true,sub:"Torso A · Casa",big:kilos?"700":"18",unit:kilos?"kg levantados":"series",stats:[]});
  const d=modelo("S01",make,true,false);
  assert.equal(d.series,"18");assert.equal(d.minutos,undefined);assert.equal(d.kg,null);
  assert.equal(modelo("S01",make,true,true).kg,"700");
  assert.equal(modelo("S01",make,false,false).kg,null);
});
test("sin fecha no se infiere ni la fecha del plan ni el total",()=>{
  assert.deepEqual(balance(1,[{min:30}]),Array(7).fill(null));
});
test("suma sesiones del mismo día y separa ausencia de cero",()=>{
  assert.deepEqual(balance(13,[{dia:0,min:15},{dia:0,min:30},{dia:1,min:null}]),[45,null,0,0,0,0,null]);
  assert.deepEqual(balance(2,[]),Array(7).fill(0));
});
test("se pueden ocultar la mejor racha y los minutos",()=>{
  assert.equal(modelo("R01",()=>({st:1,stats:[[8]]}),false,false).mejor,null);
  assert.equal(modelo("C01",()=>({semana:1,sesiones:[]}),false,false).dias,null);
});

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
test("sin fecha no se atribuyen minutos a un día",()=>{
  assert.deepEqual(balance(1,[{min:30}]),Array(7).fill(null));
});
test("suma sesiones del mismo día y separa ausencia de cero",()=>{
  assert.deepEqual(balance(13,[{dia:0,min:15},{dia:0,min:30},{dia:1,min:null}]),[45,null,0,0,0,0,null]);
  assert.deepEqual(balance(2,[]),Array(7).fill(0));
});
test("se pueden ocultar la mejor racha y los minutos",()=>{
  assert.equal(modelo("R01",()=>({st:1,stats:[[8]]}),false,false).mejor,null);
  assert.equal(modelo("C01",()=>({semana:1,sesiones:[{dia:1,min:23}]}),false,false).dias,null);
});
test("C01 distingue descanso, cero y duración faltante, conservando el subtotal",()=>{
  const sesiones=[{dia:0,min:65},{dia:2,min:0},{dia:4,min:null},{dia:5,min:55}];
  const make=()=>({semana:2,descansos:[false,true,true,false,false,false,true],sesiones});
  const d=modelo("C01",make,true,false);
  assert.deepEqual(d.dias,[65,"descanso",0,0,null,55,"descanso"]);
  assert.equal(d.registrados,120);
  assert.equal(d.parcial,true);
  sesiones[2].min=45;
  assert.equal(modelo("C01",make,true,false).parcial,false);
});
test("no hay piloto para racha cero ni semana vacía",()=>{
  assert.equal(modelo("R01",()=>({st:0}),true,false),null);
  assert.equal(modelo("C01",()=>({sesiones:[]}),true,false),null);
});
test("S01 muestra las series sin minutos ni kilos y conserva el detalle",()=>{
  const d=modelo("S01",()=>({big:"18",sub:"Día C",stats:[[65,"minutos"]]}),true,false,false);
  assert.ok(!d.minutos && d.detalle && !d.kg);
  assert.equal(d.series,"18");
});

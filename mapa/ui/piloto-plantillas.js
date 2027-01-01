// Sólo se importa en loopback con ?plantillas=1. Sin acceso a la publicación.
import { fija } from "./rafaga/rafi.js";

const tinta = "#0b0b0d", rojo = "#ff453b", papel = "#fffaf2";
const ids = { entreno:"S01", racha:"R01", semana:"C01" };
const opciones = { S01:"Mostrar detalle de la sesión", R01:"Mostrar mejor racha", C01:"Mostrar minutos por día" };

export function balance(semana, sesiones) {
  const dias = Array(7).fill(0);
  if (semana === 13) dias[6] = null;
  for (const {dia,min} of sesiones) {
    // Una sesión sin fecha impide distinguir los días vacíos de los desconocidos.
    if (!Number.isInteger(dia) || dia < 0 || dia > 6) return Array(7).fill(null);
    if (dias[dia] !== null) dias[dia] = min > 0 ? dias[dia] + min : null;
  }
  return dias;
}

export function modelo(id, make, detalle, kilos) {
  const d = make({ kilos:false, piloto:true });
  if (id === "S01") {
    const minutos = d.stats.find(([,u]) => /^minuto/.test(u))?.[0];
    const carga = kilos && d.kilos ? make({ kilos:true, piloto:true }) : null;
    return { titulo:d.sub.split(" · ")[0], series:d.big, minutos, detalle,
      sesion:d.kicker, admiteKilos:!!d.kilos, kg:carga?.unit?.startsWith("kg") ? carga.big : null };
  }
  if (id === "R01") return { dias:d.st, mejor:detalle ? d.stats[0][0] : null };
  const sesiones = d.sesiones;
  return { semana:d.semana, cantidad:sesiones.length, dias:detalle ? balance(d.semana,sesiones) : null };
}

function pintar(g,id,d,{piloto:{alto:h,marca,rafi,ejemplo}}) {
  const largo = h === 1920, top = largo ? 244 : 88, pie = h - top;
  const fondo = id === "C01" ? rojo : tinta, color = id === "C01" ? tinta : papel;
  const rect = (x,y,w,a,c) => { g.fillStyle=c; g.fillRect(x,y,w,a); };
  function texto(t,x,y,px,max,c=color,align="left",familia="Poppins") {
    const fuente = n => (familia === "Oswald" ? "700 " : "600 ") + n + "px " + familia;
    g.font = fuente(px);
    g.font = fuente(Math.min(px,px*max/Math.max(1,g.measureText(t).width)));
    g.textAlign=align; g.fillStyle=c; g.fillText(t,x,y);
  }
  g.save();
  rect(0,0,1080,h,fondo);
  if (id === "R01") {
    const glow = g.createRadialGradient(540,h*.59,40,540,h*.59,608);
    glow.addColorStop(0,"#e02c23"); glow.addColorStop(.56,"#671111"); glow.addColorStop(1,tinta);
    rect(0,0,1080,h,glow);
  }
  if (id === "C01") texto("ELESFIT",72,top+49,55,255);
  else g.drawImage(marca,72,top,136,136*marca.height/marca.width);
  texto(ejemplo ? "DATOS DE PRUEBA" : "RETO ELESFIT 90",1008,top+46,31,450,color,"right");
  rect(72,top+95,936,3,color);
  if (id === "S01") {
    texto(d.titulo.toUpperCase(),68,top+260,155,938,color,"left","Oswald");
    if (d.detalle) texto(d.sesion,74,top+332,43,920,"#bbbabe");
    const y = pie-185;
    texto(d.minutos || d.series,48,y,largo?760:540,710,color,"left","Oswald");
    texto(d.minutos ? "min" : +d.series===1?"serie":"series",1006,y,105,245,rojo,"right","Oswald");
    rect(72,pie-97,936,4,rojo);
    const series = d.series + (+d.series===1 ? " SERIE" : " SERIES");
    texto(d.minutos && d.detalle ? series : "ENTRENO COMPLETADO",72,pie,51,570);
    if (d.kg) texto(d.kg+" KG",1008,pie,48,350,color,"right");
  } else if (id === "R01") {
    texto(d.dias,540,largo?1060:773,largo?720:570,930,papel,"center","Oswald");
    const lado = largo ? 974 : 746, k = lado/Math.max(rafi.width,rafi.height);
    g.drawImage(rafi,540-rafi.width*k/2,(largo?1058:752)-rafi.height*k/2,rafi.width*k,rafi.height*k);
    texto(d.dias===1?"DÍA DE RACHA":"DÍAS DE RACHA",540,pie-93,123,930,papel,"center","Oswald");
    if (d.mejor != null) texto("MEJOR RACHA  /  "+d.mejor+(+d.mejor===1?" DÍA":" DÍAS"),540,pie,37,900,rojo,"center");
  } else {
    texto("SEMANA "+String(d.semana).padStart(2,"0"),1008,top+186,53,410,tinta,"right");
    texto(d.cantidad,56,largo?948:668,largo?770:538,530,tinta,"left","Oswald");
    texto(d.cantidad===1?"ENTRENAMIENTO":"ENTRENAMIENTOS",70,largo?1116:808,138,938,tinta,"left","Oswald");
    if (d.dias) {
      const max = Math.max(1,...d.dias), base = pie-177;
      d.dias.forEach((n,i) => {
        const x = 72+i*136, altura = n/max*(largo?257:147);
        if (n !== null) rect(x,base-Math.max(6,altura),120,Math.max(6,altura),tinta);
        texto(n ?? "–",x+60,base-altura-23,35,115,tinta,"center");
        texto("LMXJVSD"[i],x+60,base+54,33,110,tinta,"center");
      });
      rect(72,pie-92,936,3,tinta);
      texto(d.dias.includes(null)?"–  SIN DATO":d.dias.reduce((a,b)=>a+b,0)+" MIN EN TOTAL",72,pie,49,735);
      texto("LUN / DOM",1008,pie,32,220,tinta,"right");
    }
  }
  g.restore();
}

export function abrirPiloto(host,type,make,paintCard,ejemplo=false) {
  const id = ids[type], dlg = document.createElement("dialog");
  dlg.style.cssText="padding:18px;border:none;border-radius:18px;background:#19191c;color:white;width:min(400px,92vw);max-height:95dvh;margin:auto;overflow:auto";
  dlg.innerHTML = `<form method="dialog" style="display:grid;gap:12px;font:15px system-ui">
    <strong>${id} · Piloto local${ejemplo?" · Datos de prueba":""}</strong>
    <select aria-label="Formato" style="padding:10px;background:#303034;color:white"><option value="1920">Chispa · 9:16</option><option value="1350">Muro · 4:5</option></select>
    <canvas aria-label="Vista previa" style="max-height:52dvh;max-width:100%;margin:auto;width:auto;height:auto"></canvas>
    <label><input name="detalle" type="checkbox" checked> ${opciones[id]}</label>
    <label hidden><input name="kg" type="checkbox"> Mostrar kilos</label>
    <output aria-live="polite">Cargando…</output>
    <div style="display:flex;justify-content:space-between"><button style="padding:12px;background:#333;color:white">Cancelar</button>
    <button type="button" disabled style="padding:12px;background:#ef3737;color:white">Guardar PNG</button></div></form>`;
  host.append(dlg);
  dlg.addEventListener("click",e=>e.stopPropagation());
  const form=dlg.querySelector("form"), cv=dlg.querySelector("canvas"), guardar=dlg.querySelector('[type=button]');
  const estado=dlg.querySelector("output"), formato=dlg.querySelector("select");
  const {kg,detalle}=form.elements;
  dlg.addEventListener("keydown",e=>e.stopPropagation());
  dlg.onclose=()=>{cv.width=cv.height=0;dlg.remove();};
  dlg.showModal();
  const imagen=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
  async function iniciar() {
    const d=modelo(id,make,false,false);
    kg.parentElement.hidden=!d.admiteKilos;
    const [marca,rafi] = await Promise.all([imagen("../assets/logo-elesfit.png"),
      id==="R01"?imagen(fija(d.dias)):null,
      document.fonts.load("700 40px Oswald","01"),document.fonts.load("600 40px Poppins","DÍAS")]);
    await document.fonts.ready;
    if (!dlg.isConnected) return;
    function pintarVista(){
      const piloto={alto:+formato.value,marca,rafi,ejemplo,pintar};
      paintCard(cv,id,modelo(id,make,detalle.checked,kg.checked),{piloto});
      estado.value="1080 × "+piloto.alto;
      guardar.disabled=false;
    }
    form.onchange=pintarVista;
    pintarVista();
  }
  guardar.onclick=()=>{
    guardar.disabled=true;
    const nombre="elesfit-"+id+"-"+cv.height+".png";
    cv.toBlob(blob=>{
      if (!dlg.open || !dlg.isConnected) return;
      guardar.disabled=false;
      if (!blob) {estado.value="No se pudo guardar.";return;}
      const a=document.createElement("a");
      a.href=URL.createObjectURL(blob);a.download=nombre;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    },"image/png");
  };
  iniciar().catch(()=>{estado.value="Faltan datos o recursos locales. Volvé a intentar.";});
}

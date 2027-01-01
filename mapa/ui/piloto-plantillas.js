// Sólo se importa en loopback con ?plantillas=1. Sin acceso a la publicación.
import { etapa, fija } from "./rafaga/rafi.js";

const tinta = "#0b0b0d", rojo = "#E53935", papel = "#fffaf2";
const ids = { entreno:"S01", racha:"R01", semana:"C01" };
const opciones = { S01:"Mostrar detalle de la sesión", R01:"Mostrar mejor racha", C01:"Mostrar minutos por día" };

export function balance(semana, sesiones, descansos = []) {
  const dias = Array(7).fill(0);
  if (semana === 13) dias[6] = null;
  for (const {dia,min} of sesiones) {
    // Una sesión sin fecha impide distinguir los días vacíos de los desconocidos.
    if (!Number.isInteger(dia) || dia < 0 || dia > 6) return Array(7).fill(null);
    if (dias[dia] !== null) dias[dia] = Number.isFinite(min) && min >= 0 ? dias[dia] + min : null;
  }
  return dias.map((v,i) => v === 0 && descansos[i] && !sesiones.some(s => s.dia === i) ? "descanso" : v);
}

export function modelo(id, make, detalle, kilos, mostrarMinutos = true) {
  const d = make({ kilos:false, piloto:true });
  if (id === "S01") {
    const minutos = mostrarMinutos && d.stats.find(([,u]) => /^minuto/.test(u))?.[0];
    const carga = kilos && d.kilos ? make({ kilos:true, piloto:true }) : null;
    return { titulo:d.sub.split(" · ")[0], series:d.big, minutos, detalle,
      sesion:d.kicker, admiteKilos:!!d.kilos, kg:carga?.unit?.startsWith("kg") ? carga.big : null };
  }
  if (id === "R01") return d.st > 0 ? { dias:d.st, mejor:detalle ? d.stats[0][0] : null } : null;
  const sesiones = d.sesiones;
  if (!sesiones?.length) return null;
  const tiempos = sesiones.map(s => s.min).filter(n => Number.isFinite(n) && n >= 0);
  return { semana:d.semana, cantidad:sesiones.length,
    registrados:tiempos.length ? tiempos.reduce((a,b)=>a+b,0) : null, parcial:tiempos.length < sesiones.length,
    dias:detalle ? balance(d.semana,sesiones,d.descansos) : null };
}

// Anchos del cuerpo en los WebP de 480 × 600, sin el resplandor (alfa >= 128).
// Escalar por el dibujo visible y anclar el borde inferior, común a los hitos.
const anchosRafi = {
  1:[146,338], 3:[161,348], 7:[177,358], 14:[192,368], 21:[209,378],
  30:[227,388], 60:[244,398], 75:[263,408], 90:[378,514]
};

function logoNegro(im) {
  const c=document.createElement("canvas");
  c.width=im.width; c.height=im.height;
  const ctx=c.getContext("2d");
  ctx.drawImage(im,0,0);
  ctx.globalCompositeOperation="source-in";
  ctx.fillStyle="#000";
  ctx.fillRect(0,0,c.width,c.height);
  return c;
}

function pintar(g,id,d,{piloto:{alto:h,marca,rafi,ejemplo}}) {
  const largo = h === 1920, top = largo ? 244 : 88, pie = h - top;
  const fondo = id === "C01" ? rojo : tinta, color = id === "C01" ? tinta : papel;
  const rect = (x,y,w,a,c) => { g.fillStyle=c; g.fillRect(x,y,w,a); };
  function texto(t,x,y,px,max,c=color,align="left",familia="Poppins") {
    const fuente = n => (familia === "Oswald" ? "700 " : "600 ") + n + "px " + familia;
    g.font = fuente(px);
    g.font = fuente(Math.max(36, Math.min(px,px*max/Math.max(1,g.measureText(t).width))));
    if (g.measureText(t).width > max + 1) {
      let corto=String(t);
      while (corto && g.measureText(corto+"…").width > max) corto=corto.slice(0,-1);
      t=corto+"…";
    }
    g.textAlign=align; g.fillStyle=c; g.fillText(t,x,y);
  }
  g.save();
  rect(0,0,1080,h,fondo);
  if (id === "R01") {
    const glow = g.createRadialGradient(540,h*.59,40,540,h*.59,608);
    glow.addColorStop(0,"#e02c23"); glow.addColorStop(.56,"#671111"); glow.addColorStop(1,tinta);
    rect(0,0,1080,h,glow);
  }
  g.drawImage(marca,72,top,136,136*marca.height/marca.width);
  texto(ejemplo ? "DATOS DE PRUEBA" : "RETO ELESFIT 90",1008,top+46,36,450,color,"right");
  rect(72,top+95,936,3,color);
  if (id === "S01") {
    texto(d.titulo.toUpperCase(),68,top+283,139,938,color,"left","Oswald");
    if (d.detalle) texto(d.sesion,74,top+353,43,920,"#bbbabe");
    const y = pie-185;
    texto(d.minutos || d.series,48,y,largo?760:478,710,color,"left","Oswald");
    texto(d.minutos ? "min" : +d.series===1?"serie":"series",1006,y,105,245,rojo,"right","Oswald");
    rect(72,pie-97,936,4,rojo);
    const series = d.series + (+d.series===1 ? " SERIE" : " SERIES");
    texto(d.minutos && d.detalle ? series : "ENTRENO COMPLETADO",72,pie,51,570);
    if (d.kg) texto(d.kg+" KG",1008,pie,48,350,color,"right");
  } else if (id === "R01") {
    const primero = d.dias === 1;
    texto(d.dias,540,primero ? (largo?983:692) : (largo?1035:734),primero ? (largo?670:478) : (largo?715:535),930,papel,"center","Oswald");
    const [visible, objetivo] = anchosRafi[etapa(d.dias)];
    const ancho = objetivo * (largo ? 1 : 0.775) * 480 / visible;
    const alto = ancho * rafi.height / rafi.width;
    g.drawImage(rafi,540-ancho/2,(largo ? 1375 : 1000)-alto*0.848,ancho,alto);
    texto(d.dias===1?"DÍA DE RACHA":"DÍAS DE RACHA",540,pie-93,123,930,papel,"center","Oswald");
    if (d.mejor != null) texto("MEJOR RACHA  /  "+d.mejor+(+d.mejor===1?" DÍA":" DÍAS"),540,pie,37,900,"#fff","center");
  } else {
    texto("SEMANA "+String(d.semana).padStart(2,"0"),1008,top+186,53,410,tinta,"right");
    texto(d.cantidad,56,largo?925:649,largo?640:450,530,tinta,"left","Oswald");
    texto(d.cantidad===1?"ENTRENAMIENTO":"ENTRENAMIENTOS",70,largo?1080:789,138,938,tinta,"left","Oswald");
    if (d.dias) {
      const max = Math.max(1,...d.dias.filter(Number.isFinite)), base = pie-217;
      // Pausa dibujada en el lienzo para que no dependa de glifos del teléfono.
      const pausa = (x,y) => {
        rect(x-14,y-30,10,30,tinta);
        rect(x+4,y-30,10,30,tinta);
      };
      d.dias.forEach((n,i) => {
        const x = 72+i*136, altura = Number.isFinite(n) ? n/max*(largo?233:106) : 0;
        if (Number.isFinite(n)) rect(x,base-Math.max(6,altura),120,Math.max(6,altura),tinta);
        if (n === "descanso") pausa(x+60,base-21);
        else texto(n ?? "–",x+60,base-altura-21,38,115,tinta,"center");
        texto("LMXJVSD"[i],x+60,base+54,36,110,tinta,"center");
      });
      rect(72,pie-132,936,3,tinta);
      texto(d.registrados === null ? "Sin duración registrada" : d.registrados+(d.parcial?" min registrados":" min en total"),72,pie-61,53,932);
      pausa(86,pie);
      texto("Descanso     /     0  Sin minutos     /     –  Sin dato",114,pie,36,894);
    }
  }
  g.restore();
}

export function abrirPiloto(host,type,make,paintCard,ejemplo=false,destinos=null) {
  const id = ids[type], inicial = modelo(id,make,false,false);
  if (!inicial) return;
  const dlg = document.createElement("dialog");
  dlg.style.cssText="padding:18px;border:none;border-radius:18px;background:#19191c;color:white;width:min(400px,92vw);max-height:95dvh;margin:auto;overflow:auto";
  dlg.innerHTML = `<form method="dialog" style="display:grid;gap:6px;font:15px system-ui">
    <strong>${id} · Piloto local${ejemplo?" · Datos de prueba":""}</strong>
    <span>El piloto no usa tu foto ni tus textos.</span>
    <select aria-label="Formato" style="padding:10px;background:#303034;color:white"><option value="1920">Chispa · 9:16</option><option value="1350">Muro · 4:5</option></select>
    <canvas aria-label="Vista previa" style="max-height:44dvh;max-width:100%;margin:auto;width:auto;height:auto"></canvas>
    <label><input name="detalle" type="checkbox" checked> ${opciones[id]}</label>
    <label hidden><input name="minutos" type="checkbox" checked> Mostrar minutos</label>
    <label hidden><input name="kg" type="checkbox"> Mostrar kilos</label>
    <output aria-live="polite">Cargando…</output>
    <button type="button" data-interno hidden disabled style="background:#333;color:white"></button>
    <div style="display:flex;justify-content:space-between"><button style="padding:12px;background:#333;color:white">Cancelar</button>
    <button type="button" data-png disabled style="padding:12px;background:#E53935;color:white">Guardar PNG</button></div></form>`;
  host.append(dlg);
  dlg.addEventListener("click",e=>e.stopPropagation());
  const form=dlg.querySelector("form"), cv=dlg.querySelector("canvas"), guardar=dlg.querySelector("[data-png]");
  if (id === "S01") {
    dlg.style.boxSizing="border-box";
    dlg.style.padding="12px";
    form.style.gap="4px";
    cv.style.maxHeight="min(44dvh, max(100px, 95dvh - 430px))";
  }
  const interno=dlg.querySelector("[data-interno]");
  if (destinos?.chispa === false) dlg.querySelector("select").value="1350";
  if (ejemplo || !destinos) interno.remove();
  // El PNG siempre queda fuera de la comunidad. Sólo continuar abre el borrador.
  const destino = () => {
    const chispa = cv.height === 1920;
    interno.hidden = ejemplo || !destinos || (chispa && !destinos.permiteChispa);
    interno.textContent = chispa ? "Revisar Chispa · 24 h" : "Revisar en el muro";
    interno.disabled = interno.hidden;
  };
  const estado=dlg.querySelector("output"), formato=dlg.querySelector("select");
  const {kg,detalle,minutos}=form.elements;
  for (const control of form.querySelectorAll("label,select,button")) {
    control.style.minHeight="44px";
    control.style.minWidth="44px";
    if (control.matches("label")) control.style.lineHeight="44px";
  }
  minutos.parentElement.hidden=!inicial.minutos;
  kg.parentElement.hidden=!inicial.admiteKilos;
  dlg.addEventListener("keydown",e=>e.stopPropagation());
  dlg.onclose=()=>{cv.width=cv.height=0;dlg.remove();};
  dlg.showModal();
  const imagen=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
  async function iniciar() {
    const d=inicial;
    const [marca,rafi] = await Promise.all([imagen("../assets/logo-elesfit.png").then(im=>id==="C01"?logoNegro(im):im),
      id==="R01"?imagen(fija(d.dias)):null,
      document.fonts.load("700 40px Oswald","01"),document.fonts.load("600 40px Poppins","DÍAS")]);
    await document.fonts.ready;
    if (!dlg.isConnected) return;
    function pintarVista(){
      const piloto={alto:+formato.value,marca,rafi,ejemplo,pintar};
      paintCard(cv,id,modelo(id,make,detalle.checked,kg.checked,minutos.checked),{piloto});
      estado.value="1080 × "+piloto.alto+" · PNG externo";
      destino();
      guardar.disabled=false;
    }
    form.onchange=pintarVista;
    pintarVista();
  }
  interno.onclick=async()=>{
    if (interno.disabled || interno.hidden || !dlg.open || ejemplo) return;
    const chispa=cv.height===1920;
    const controles=[formato,detalle,minutos,kg,interno,guardar];
    controles.forEach(x=>x.disabled=true);
    try {
      const blob=await new Promise(resolve=>cv.toBlob(resolve,"image/png"));
      if (!dlg.open || !host.isConnected) return;
      if (!blob) throw new Error("imagen");
      dlg.close();
      await destinos.continuar(blob,{templateId:id,templateVersion:1,chispa});
    } catch {
      controles.forEach(x=>x.disabled=false);
      estado.value="No se pudo preparar la plantilla.";
    }
  };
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

import { fija, motorRafi } from "./rafaga/rafi.js";
const TEXTOS=[
 ['Hola, soy Rafi','Te voy a acompañar los 90 días del reto. Te muestro lo básico en 3 pantallas.','Empezar'],
 ['Tu racha me enciende','Los días de entreno, sumás cuando entrenás. Los de descanso, sumás si llegás a tu meta de pasos. Solo se corta si faltás a un día de entreno.','Seguir'],
 ['Todo empieza en Hoy','Ahí ves tu entrenamiento, cargás tus pasos y marcás tu comida. ¿Tenés una duda? Con el botón de ayuda, arriba, le escribís a Leandro por WhatsApp.','Ir a Hoy']];
const lim=n=>Math.max(0,Math.min(1,n)),paso=(a,b,t)=>{const u=lim((t-a)/(b-a));return u*u*(3-2*u)};
const resorte=t=>t<=0?0:1-Math.exp(-6*t)*Math.cos(9*t);               // sube, se pasa apenas y se acomoda
const entre=(t,a,b)=>paso(a,a+.32,t)*(1-paso(b,b+.32,t));
const parpadeo=(t,c)=>{const u=Math.abs(t-c);return u<.05?'cerrados':u<.11?'medio':''};
const T3=5.2;
// Qué hace Rafi en cada pantalla, t en segundos desde que se abrió.
function actuar(n,t){
  let e={cara:'calma',llama:1,mira:[0,0],y:0,ex:1,ey:1,gris:0};
  if(n===0){const r=resorte(t-.1);e.y=(1-r)*620;e.ey=1+.10*(1-r);e.ex=1-.06*(1-r);
    e.cara=t<.75?'cerrados':t<.83?'medio':parpadeo(t,1.7)||(t>2.2&&t<4?'risa':parpadeo(t%4,3.4)||'calma')}
  if(n===1){e.gris=1-paso(.9,1.35,t);const r=resorte((t-1)*.8);e.llama=.42+.58*Math.min(1.04,Math.max(0,r));const s=Math.sin(Math.PI*lim((t-1)/.5))*.07;e.ey=1+s;e.ex=1-s*.7;
    e.cara=t<1.55?'cerrados':t<1.63?'medio':t>2.1&&t<3.9?'risa':parpadeo(t%4,1)||'calma'}
  if(n===2){const u=t%T3,hoy=entre(u,.5,2),ayuda=entre(u,2.6,4.1);e.mira=[-.62*hoy+.95*ayuda,1*hoy-1*ayuda];
    e.cara=parpadeo(u,.5)||parpadeo(u,2.55)||parpadeo(u,4.3)||'calma'}
  return e}

// La escena se monta recién al abrir. La lectura y los botones nunca esperan a la GPU.
function escena(dialogo) {
  const foto = dialogo.querySelector("img"), canvas = document.createElement("canvas");
  canvas.width = 480; canvas.height = 600; canvas.hidden = true;
  foto.after(canvas);
  const ctx = canvas.getContext("2d"), gris = new Image();
  const menos = matchMedia("(prefers-reduced-motion: reduce)");
  let paso = 0, inicio, pausa, motor, cuadro, cerrada = false;
  const fin = () => cerrada || menos.matches;
  gris.src = fija(0);
  let espera;
  function mostrarFija() {
    clearTimeout(espera);
    foto.src = fija(90, false, paso === 2 ? "calma" : "risa");
    foto.hidden = false;
    canvas.hidden = true;
  }
  foto.onerror = () => {
    if (!foto.src.endsWith("dia-90.webp")) foto.src = fija(90);
  };
  function pintar(ahora) {
    if (fin() || document.hidden) return;
    if (!motor) {
      if (document.getElementById("ef-boot-intro")) cuadro = requestAnimationFrame(pintar);
      else cargar();
      return;
    }
    const t = Math.max(0, ahora - inicio) / 1000;
    const e = actuar(paso, t);
    ctx.resetTransform();
    ctx.clearRect(0, 0, 480, 600);
    ctx.save();
    ctx.translate(240, 515 + e.y);
    ctx.scale(e.ex, e.ey);
    ctx.translate(-240, -515);
    let listo = true;
    if (e.gris < 1) {
      ctx.globalAlpha = 1 - e.gris;
      listo = motor.pintar(ctx, t, e);
    }
    if (e.gris && gris.naturalWidth) {
      ctx.globalAlpha = e.gris;
      ctx.drawImage(gris, 0, 0, 480, 600);
    }
    ctx.restore();
    if (!listo) { detener(); return; }
    if (e.y > 1) {
      const g = ctx.createLinearGradient(0,470,0,575);
      g.addColorStop(0,"#000");
      g.addColorStop(1,"#0000");
      ctx.save();
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = g;
      ctx.fillRect(0,0,480,600);
      ctx.restore();
    }
    clearTimeout(espera);
    foto.hidden = true;
    canvas.hidden = false;
    cuadro = requestAnimationFrame(pintar);
  }
  let cargando = false;
  async function cargar() {
    if (cargando || !ctx) return;
    cargando = true;
    try {
      await gris.decode();
      if (fin()) return;
      motor = await motorRafi(288, fin, null, { soloWebGL:true });
      if (motor) { inicio = performance.now(); cuadro = requestAnimationFrame(pintar); }
      else if (!cerrada) mostrarFija();
    } catch { if (!cerrada) mostrarFija(); }
    finally { cargando = false; }
  }
  function detener() {
    cancelAnimationFrame(cuadro);
    motor?.liberar();
    motor = null;
    clearTimeout(espera);
    if (!cerrada) mostrarFija();
  }
  function cambiar(n) {
    paso = n;
    inicio = performance.now();
    cancelAnimationFrame(cuadro);
    if (menos.matches || !ctx) mostrarFija();
    else if (!motor) {
      // Evitar un destello de la pose final antes de que entre desde abajo.
      clearTimeout(espera);
      foto.hidden = true;
      espera = setTimeout(mostrarFija, 350);
    }
    if (!fin()) cuadro = requestAnimationFrame(pintar);
  }
  const movimiento = () => menos.matches ? detener() : cambiar(paso);
  function visible() {
    cancelAnimationFrame(cuadro);
    if (document.hidden) pausa = performance.now();
    else if (!fin()) {
      if (pausa) inicio += performance.now() - pausa;
      pausa = null;
      cuadro = requestAnimationFrame(pintar);
    }
  }
  menos.addEventListener("change", movimiento);
  document.addEventListener("visibilitychange", visible);
  return { cambiar, quitar() {
    cerrada = true;
    detener();
    canvas.remove();
    foto.onerror = null;
    menos.removeEventListener("change", movimiento);
    document.removeEventListener("visibilitychange", visible);
  }};
}

export function montarGuiaRafi(dialogo, { alVer, irAHoy }) {
  const q = s => dialogo.querySelector(s);
  const titulo = q("h1"), texto = q("p"), ir = q(".gr-ir"), saltar = q(".gr-saltar");
  let n, rafi, barra, ayuda, salida = null;

  // Son muestras inertes de los controles reales. Conservan sus estilos y posiciones.
  function ubicar() {
    if (!dialogo.open || n !== 2) return;
    const rect = document.querySelector("#top-help").getBoundingClientRect();
    ayuda.style.left = rect.left + "px";
    ayuda.style.top = rect.top + "px";
    const hoy = barra.querySelector("button.on");
    const pill = barra.querySelector(".nav-pill");
    if (pill) {
      pill.style.transform = `translateX(${hoy.offsetLeft}px) scaleX(${hoy.offsetWidth/60})`;
      pill.classList.add("ready");
    }
    dialogo.style.setProperty("--barra", innerHeight - barra.getBoundingClientRect().top + 14 + "px");
  }
  function pantalla(i) {
    n = i;
    const [h,p,b] = TEXTOS[n];
    titulo.textContent = h;
    texto.textContent = p;
    ir.textContent = b;
    saltar.hidden = n === 2;
    barra.hidden = ayuda.hidden = n !== 2;
    dialogo.dataset.paso = String(n+1);
    dialogo.querySelectorAll(".gr-puntos i").forEach((p,j) => p.classList.toggle("actual", j === n));
    q(".gr-copia").scrollTop = 0;
    ubicar();
    titulo.focus({ preventScroll:true });
    rafi.cambiar(n);
  }
  function abrir() {
    if (dialogo.open) return;
    barra = document.querySelector("nav.nav").cloneNode(true);
    barra.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === "inicio"));
    ayuda = document.querySelector("#top-help").cloneNode(true);
    ayuda.removeAttribute("id");
    ayuda.removeAttribute("href");
    for (const el of [barra, ayuda]) {
      el.inert = true;
      el.setAttribute("aria-hidden","true");
      dialogo.append(el);
    }
    rafi = escena(dialogo);
    history.pushState({ guiaRafi:true }, "");
    dialogo.showModal();
    pantalla(0);
    window.addEventListener("resize", ubicar);
    alVer();
  }
  function cerrar(hoy) {
    window.removeEventListener("resize", ubicar);
    rafi.quitar();
    barra.remove();
    ayuda.remove();
    dialogo.close();
    salida = null;
    if (hoy) irAHoy();
  }
  // Una sola entrada propia, aun si la persona retrocede y vuelve a avanzar.
  function atras() {
    if (!dialogo.open) return false;
    if (salida !== null || n === 0) cerrar(salida === true);
    else {
      history.pushState({ guiaRafi:true }, "");
      pantalla(n-1);
    }
    return true;
  }
  function salir(hoy) {
    if (salida !== null) return;
    salida = hoy;
    history.back();
  }
  saltar.onclick = () => salir(false);
  ir.onclick = () => n === 2 ? salir(true) : pantalla(n+1);
  dialogo.oncancel = e => { e.preventDefault(); history.back(); };
  dialogo.onkeydown = e => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const botones = saltar.hidden ? [ir] : [saltar, ir];
    const i = botones.indexOf(document.activeElement);
    botones[i < 0 ? (e.shiftKey ? botones.length-1 : 0) : (i+1)%botones.length].focus();
  };
  return { abrir, atras, destroy() {
    if (dialogo.open) {
      cerrar(false);
      if (history.state?.guiaRafi) history.back();
    }
    dialogo.onkeydown = dialogo.oncancel = saltar.onclick = ir.onclick = null;
  }};
}

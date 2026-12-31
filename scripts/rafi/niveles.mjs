// Dibuja los diez niveles con el mismo motor de fuego que anima a Rafi: misma forma y movimiento; cambian tamaño, altura y color.
// Uso: node scripts/rafi/niveles.mjs carpeta [niveles: 1,4,10] [cuadros: 72]   → PNG sueltos; los arma niveles.py
import { createServer } from "node:http"; import { readFile, mkdir, writeFile } from "node:fs/promises"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { chromium } from "playwright";
const [salida, cuales = "1,2,3,4,5,6,7,8,9,10", total = "72"] = process.argv.slice(2), motor = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../mapa/ui/rafaga");
const rojo = { a: [.80,.03,.07], b: [1,.07,.11], luz: [1,.30,.31], medio: [.55,.02,.06], hondo: [.135,.025,.05], filo: [1,.55,.52], halo: [.95,.03,.07], nucleo: [1,.55,.22], br: ["#ff9a92","#ff4b50","#ff1a26","#a00812"] };
const azul = { a: [.03,.34,.86], b: [.10,.62,1], luz: [.42,.90,1], medio: [.03,.20,.62], hondo: [.02,.06,.24], filo: [.70,.95,1], halo: [.05,.48,1], nucleo: [.55,1,.98], br: ["#d6f7ff","#6fd8ff","#22a6ff","#0b4fa0"] };
const violeta = { a: [.40,.08,.82], b: [.66,.24,1], luz: [.90,.56,1], medio: [.27,.05,.58], hondo: [.09,.02,.22], filo: [.92,.76,1], halo: [.56,.16,1], nucleo: [1,.66,.98], br: ["#f2dcff","#cf8dff","#9c3bff","#4d1290"] };
const oro = { a: [.86,.42,.02], b: [1,.70,.10], luz: [1,.90,.46], medio: [.58,.27,.02], hondo: [.20,.09,.01], filo: [1,.94,.70], halo: [1,.56,.05], nucleo: [1,.98,.66], br: ["#fff3cf","#ffd15c","#ffb020","#9a5a06"] };
const galaxia = { ...violeta, hondo: [.09,.04,.26], medio: [.24,.10,.55], halo: [.70,.32,.95], nucleo: [1,.90,.55], br: ["#fff","#ffd9f4","#a8e8ff","#b79bff"] };
const N = [null, [rojo,.52,.42,0,0], [rojo,.58,.50,0,0], [rojo,.64,.60,0,.1], [rojo,.70,.70,.12,.2], [rojo,.76,.78,.45,.35], [rojo,.83,.86,.75,.5], [azul,.90,.92,.6,.6], [violeta,.97,.97,.65,.7], [oro,1.04,1,.75,.8], [galaxia,1.13,1.03,.7,.9]];
let real = await readFile(path.join(motor, "rafi-real.js"), "utf8");
const cambio = (a, b) => { if (real.split(a).length !== 2) throw Error("El motor cambió: " + a.slice(0, 50)); real = real.replace(a, () => b); };
const v3 = c => `vec3(${c.map(x => x.toFixed(3)).join(",")})`;
cambio("uniform vec2 res;", "uniform vec3 pa,pb,pl,pm,ph,pf,pg,pn; uniform float nuc,lob,gal,esc; uniform vec2 res;");
cambio("v = (inv*vec3(v,1.)).xy;", "v = (inv*vec3(v,1.)).xy; v = (v-vec2(1023.,1735.))/esc+vec2(1023.,1735.);");
cambio("float I = d + n*(.09*lados+", "float I = d + n*((.09+.10*lob)*lados+");
cambio("mix(vec3(.80,.03,.07), vec3(1.,.07,.11), suave(.0,1.1,y))", "mix(pa, pb, suave(.0,1.1,y))");
cambio("vec3(1.,.30,.31), .62*", "pl, .62*"); cambio("vec3(.55,.02,.06), 1.-", "pm, 1.-"); cambio("vec3(.135,.025,.05), 1.-", "ph, 1.-");
cambio("c = mix(c, vec3(1.,.55,.52), (", `
  vec3 arco; float ma = fract(.30*x+.27*y+.20*w1-.10*l1+.08)*4.;                                                       // violeta, magenta, oro y celeste, sin pasteles
  arco = mix(vec3(.42,.12,.98), vec3(1.,.13,.62), suave(0.,1.,ma)); arco = mix(arco, vec3(1.,.56,.12), suave(1.,2.,ma)); arco = mix(arco, vec3(.05,.70,1.), suave(2.,3.,ma)); arco = mix(arco, vec3(.42,.12,.98), suave(3.,4.,ma));
  c = mix(c, arco, gal*(.86*suave(.50,1.15,rc)));
  float q2 = clamp((y-1.34)/(H*.80+pulso-1.34),0.,1.), nu = .50*pow(max(1.-q2,1e-4),.85)-abs(xx+.10*l1)-.02;           // llama de adentro, sin puntas
  c = mix(c, pn, nuc*.85*suave(.0,.26,nu)*suave(1.32,1.85,y)*(1.-suave(.55,1.,q2)*.6));
  for (int k=0;k<2;k++) { float z = k==0?5.:8.; vec2 e = vec2(x,y)*z, ce = floor(e); float az = h1(ce+vec2(3.,7.)+float(k)*11.); vec2 pe = fract(e)-.5-.5*(vec2(h1(ce+1.3),h1(ce+8.1))-.5);
    c += gal*step(.72,az)*exp(-dot(pe,pe)*150.)*(.45+.55*sin(6.2831*(t*floor(1.+3.*fract(az*37.))+az*9.)))*suave(.35,.9,rc); }
  c = mix(c, pf, (`);
cambio("vec3 gc = vec3(.95,.03,.07);", "vec3 gc = mix(pg, arco, gal*.55);");
cambio("{ '#FFD6CF': '#ff9a92', '#FF9C9C': '#ff4b50', '#E6454D': '#ff1a26', '#A13036': '#a00812' }", "Object.fromEntries(['#FFD6CF','#FF9C9C','#E6454D','#A13036'].map((k,i)=>[k,P.br[i]]))");
cambio("c.brasas.filter((_, i) => i % 5 === 0)", "c.brasas.filter((_, i) => i % 3 === 0).slice(0, P.chispas)");
cambio("'rgba(255,26,38,.5)'", "P.br[2]+'80'"); cambio("'rgba(200,0,16,0)'", "P.br[3]+'00'");
cambio("export function crearRafi(lado) {", "export function crearRafi(lado, P) {");
cambio("gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(ur, cv.width, cv.height);\n    function", `for (const [k, n] of Object.entries({pa:"a",pb:"b",pl:"luz",pm:"medio",ph:"hondo",pf:"filo",pg:"halo",pn:"nucleo"})) gl.uniform3fv(U(k), P[n]); for (const k of ["nuc","lob","gal","esc"]) gl.uniform1f(U(k), P[k]);
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(ur, cv.width, cv.height);
    function`);
cambio("ctx.save(); ctx.scale(e, e); ctx.translate(-73, 300);\n", "ctx.save(); ctx.scale(e, e); ctx.translate(-73, 300);\n const fuera = ctx.getTransform(); ctx.translate(1023,1735); ctx.scale(P.esc,P.esc); ctx.translate(-1023,-1735);\n");
cambio("ctx.drawImage(cv, 73, -300, 1900, 2375);", "const dentro = ctx.getTransform(); ctx.setTransform(fuera); ctx.drawImage(cv, 73, -300, 1900, 2375); ctx.setTransform(dentro);");
const srv = createServer(async (q, r) => { try { const n = path.basename(q.url); r.setHeader("content-type", n.endsWith("json") ? "application/json" : n.endsWith("js") ? "text/javascript" : "text/html"); r.end(n === "rafi-real.js" ? real : n.startsWith("rafi-fuego") ? await readFile(path.join(motor, n)) : "<canvas></canvas>"); } catch { r.statusCode = 404; r.end(); } });
await new Promise(ok => srv.listen(0, ok)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  await Promise.all([0, 1, 2].map(async carril => { for (const n of cuales.split(",").map(Number).filter((_, i) => i % 3 === carril)) {
    const [pal, esc, llama, nuc, lob] = N[n], page = await nav.newPage(); await page.goto(`http://127.0.0.1:${srv.address().port}/`);
    await page.evaluate(async ({ P, llama, n }) => {
      const { crearRafi } = await import("/rafi-real.js"), { capasRafi } = await import("/rafi-fuego.js"), cv = document.querySelector("canvas"); cv.width = 480; cv.height = 600;
      const motor = crearRafi(480, P), ctx = cv.getContext("2d"); if (!motor) throw Error("sin WebGL");
      const estrella = (x, y, r, col, a) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.beginPath(); for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4, k = i % 2 ? r * .22 : r; ctx.lineTo(Math.cos(g) * k, Math.sin(g) * k); } ctx.fill(); ctx.restore(); };
      window.cuadro = i => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 480, 600); const seg = i / 24;
        const c = capasRafi(seg, { cara: n === 1 || (i >= 51 && i <= 54) ? "cerrados" : "calma", llama });
        motor.pintar(ctx, c, seg, { llama, lado: 480 }); ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (n === 10) [[66,300,9,"#ffd27a"],[418,250,11,"#ff9be0"],[400,452,7,"#ffd27a"],[52,430,7,"#9fc4ff"],[96,176,6,"#ff9be0"],[384,142,7,"#8fe9ff"]].forEach(([x, y, r, col], k) => estrella(x, y, r, col, .35 + .65 * Math.sin(Math.PI * ((i / 72 + k * .17) % 1)) ** 2));
        return cv.toDataURL("image/png").slice(22); };
    }, { P: { ...pal, chispas: 1 + Math.round(n * .7), esc, nuc, lob, gal: n === 10 ? 1 : 0 }, llama, n });
    for (let i = 0; i < +total; i++) await writeFile(path.join(salida, `${n}-${String(i).padStart(2, "0")}.png`), Buffer.from(await page.evaluate(i => window.cuadro(i), total === "1" ? 8 : i), "base64"));
    await page.close();
  } }));
} finally { await nav.close(); srv.close(); }

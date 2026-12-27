// El celular con la pantalla real de la app, y encima los datos levantados en 3D.
// Unidades: 1 = 100 px de la app. Pantalla en el plano XY, z hacia la cámara.
import * as G from '../lib/gl.js';
import * as M from '../lib/motion.js';
const { THREE } = G, { clamp, lerp, E, prog, spring } = M;
const X = (px) => (px - 196.5) / 100, Y = (py) => (426 - py) / 100;

function redondo(w, h, r, cx = 0, cy = 0, P = THREE.Shape) {
  const s = new P(), x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

export async function celular(IMG, g, g2) {
  const scene = new THREE.Scene(), cam = G.camera(40, 0.05, 80);
  scene.environment = G.ENV; scene.environmentIntensity = 0.42;
  const luz = new THREE.DirectionalLight(0xffffff, 1.5); luz.position.set(-5, 4, 7); scene.add(luz);
  const roja = new THREE.DirectionalLight(0xe6454d, 2.6); roja.position.set(7, 5, 2.5); scene.add(roja);

  // --- pantalla: la captura real, con un reflejo tenue de lo que tiene encima
  const tex = (im) => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  const T = { a: tex(IMG.a), b: tex(IMG.b), c: tex(IMG.c), d: tex(IMG.d), e: tex(IMG.e), lleno: tex(IMG.lleno) };
  const gp = new THREE.ShapeGeometry(redondo(3.93, 8.94, 0.48, 0, 0.21), 24), uv = gp.attributes.uv, pos = gp.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 3.93 + 0.5, pos.getY(i) / 8.52 + 0.5);
  const mp = new THREE.MeshBasicMaterial({ map: T.a, transparent: true, opacity: 0.76, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  // la franja de arriba (donde va la hora del teléfono) queda negra
  mp.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if(vMapUv.y>1.0) diffuseColor.rgb=vec3(0.0);\n'); };
  const pantalla = new THREE.Mesh(gp, mp); pantalla.renderOrder = 2; scene.add(pantalla);
  const lente = new THREE.Mesh(new THREE.CircleGeometry(0.075, 32), new THREE.MeshBasicMaterial({ color: 0x16161a })); lente.position.set(0, 4.46, 0.004); lente.renderOrder = 3; scene.add(lente);

  // --- cuerpo
  const marco = (w, h, r, w2, h2, r2, z0, z1, mat, bisel) => { const s = redondo(w, h, r, 0, 0.21); s.holes.push(redondo(w2, h2, r2, 0, 0.21, THREE.Path)); const e = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 4, curveSegments: 24 }); const m = new THREE.Mesh(e, mat); m.position.z = z0; return m; };
  scene.add(marco(4.07, 9.08, 0.55, 3.92, 8.93, 0.475, -0.02, 0.004, new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.25 }), 0));
  scene.add(marco(4.14, 9.15, 0.59, 4.06, 9.07, 0.55, -0.4, -0.02, new THREE.MeshStandardMaterial({ color: 0x77777c, metalness: 1, roughness: 0.28 }), 0.035));
  const fondo = new THREE.Mesh(new THREE.ShapeGeometry(redondo(4.12, 9.13, 0.57, 0, 0.21)), new THREE.MeshBasicMaterial({ color: 0x000000 })); fondo.position.z = -0.43; scene.add(fondo);

  // --- los días: cada cuadrado de la grilla se levanta como un bloque
  const dias = g.celdas.map((c, i) => ({ ...c, i })).filter((c) => !c.k.includes('fut'));
  const lado = dias[0].w / 100, B = 0.022, HB = 0.5;
  const gb = new THREE.ExtrudeGeometry(redondo(lado - 2 * B, lado - 2 * B, 0.06), { depth: HB - 2 * B, bevelEnabled: true, bevelSize: B, bevelThickness: B, bevelSegments: 3, curveSegments: 6 });
  gb.translate(0, 0, B);
  const arriba = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), abajo = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const mb = (p) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2, clippingPlanes: [p] });
  const bloques = [arriba, abajo].map((p) => { const m = new THREE.InstancedMesh(gb, mb(p), dias.length); m.frustumCulled = false; scene.add(m); return m; });
  // lo blanco se apaga hacia la base para que el bloque tenga peso
  for (const m of bloques) m.material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <project_vertex>', '#include <project_vertex>\n vZ=abs((instanceMatrix*vec4(transformed,1.0)).z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=mix(0.16,1.0,smoothstep(0.0,0.26,vZ));\n')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*0.1;\n');
  };
  const col = { ok: new THREE.Color(0xf4f4f4), part: new THREE.Color(0x6e6e6e), now: new THREE.Color(0xe6303c) };
  const tipo = (c) => (c.k.includes('now') ? 'now' : c.k.includes('part') ? 'part' : 'ok');
  dias.forEach((c, i) => bloques.forEach((m) => m.setColorAt(i, col[tipo(c)])));
  const alto = { ok: 0.21, part: 0.08, now: 0.42 }, mtx = new THREE.Matrix4();

  // --- los pasos: la curva real, parada como una pared
  const nums = g.svg.html.match(/class="ln" d="([^"]+)"/)[1].match(/-?[\d.]+/g).map(Number);
  const cv = new THREE.CurvePath();
  let a = [nums[0], nums[1]];
  const PH = (p) => new THREE.Vector3(X(p[0]), 0, ((160 - p[1]) / 100) * 0.92);
  for (let i = 2; i < nums.length; i += 6) { const b = [nums[i + 4], nums[i + 5]]; cv.add(new THREE.CubicBezierCurve3(PH(a), PH([nums[i], nums[i + 1]]), PH([nums[i + 2], nums[i + 3]]), PH(b))); a = b; }
  const N = 160, pts = Array.from({ length: N + 1 }, (_, i) => cv.getPoint(i / N));
  const YB = Y(g.svg.r[1] + 158);
  const s = new THREE.Shape(); s.moveTo(pts[0].x, 0); pts.forEach((p) => s.lineTo(p.x, p.z)); s.lineTo(pts[N].x, 0);
  const gw = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }); gw.rotateX(Math.PI / 2);
  const corte = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  const mw = new THREE.MeshPhysicalMaterial({ color: 0xb01824, roughness: 0.18, clearcoat: 1, transparent: true, opacity: 0.86, side: THREE.DoubleSide, clippingPlanes: [corte] });
  mw.onBeforeCompile = (q) => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <project_vertex>', '#include <project_vertex>\n vZ=transformed.z;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=mix(0.18,1.0,smoothstep(0.0,1.15,vZ)); diffuseColor.a*=mix(0.1,1.0,smoothstep(0.0,0.8,vZ));\n')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(0.75,0.06,0.09)*0.55*smoothstep(0.2,1.3,vZ);\n');
  };
  const pared = new THREE.Group(), reflejo = new THREE.Group(); scene.add(pared, reflejo);
  const gt = new THREE.TubeGeometry(cv, 200, 0.034, 10), mt = new THREE.MeshStandardMaterial({ color: 0xff5a62, emissive: 0xe6454d, emissiveIntensity: 0.9, roughness: 0.3, clippingPlanes: [corte] });
  const bola = [];
  for (const q of [pared, reflejo]) {
    const w = new THREE.Mesh(gw, mw), t = new THREE.Mesh(gt, mt); w.position.y = 0.08; q.add(w, t);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.115, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 0.22 })); q.add(b); bola.push(b); q.position.y = YB;
    w.renderOrder = q === pared ? 5 : 1; t.renderOrder = q === pared ? 6 : 1; b.renderOrder = q === pared ? 7 : 1;
  }

  // --- entrenar: el atleta de la app, parado sobre la pantalla (4 poses reales de la app y las intermedias calculadas entre ellas)
  const parado = (mat, alto2, x, y) => { const q = new THREE.Group(); for (const s2 of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(alto2, alto2), mat); m.rotation.x = Math.PI / 2; m.position.z = (s2 * alto2) / 2; m.scale.y = s2; m.renderOrder = s2 > 0 ? 8 : 1; q.add(m); } q.position.set(x, y, 0); scene.add(q); return q; };
  const poses = Array.from({ length: 18 }, (_, i) => tex(IMG['f' + i])), EN = [0, 1 / 6, 1 / 3, 1 / 2, 2 / 3, 5 / 6, 1, 7 / 6, 3 / 2, 5 / 3, 11 / 6, 2, 13 / 6, 7 / 3, 5 / 2, 8 / 3, 17 / 6, 3];
  const ma = new THREE.ShaderMaterial({ uniforms: { A: { value: poses[0] }, B: { value: poses[1] }, k: { value: 0 }, c: { value: 0 } }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    // el fondo de las fotos es casi negro: se vuelve transparente según la luz
    fragmentShader: 'uniform sampler2D A,B; uniform float k,c; varying vec2 v; void main(){ vec2 p=vec2(v.x, v.y*0.945+0.055); if(p.y>1.0-c&&c>0.0) discard; vec3 q=mix(texture2D(A,p).rgb,texture2D(B,p).rgb,k); float l=max(q.r,max(q.g,q.b)); float a=smoothstep(0.0062,0.013,l); gl_FragColor=vec4(pow(max(q-0.004,0.0),vec3(0.86))*1.5,a); \n#include <colorspace_fragment>\n }' });
  const atleta = parado(ma, 2.75, 0, Y(388));

  // --- el botón «Serie 1 lista», levantado y con la textura real
  const [bx, by, bw, bh] = g2.boton, gx = new THREE.ExtrudeGeometry(redondo(bw / 100 - 0.03, bh / 100 - 0.03, bh / 200 - 0.016), { depth: 0.3, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3, curveSegments: 24 });
  { const p2 = gx.attributes.position, u2 = gx.attributes.uv; for (let i = 0; i < p2.count; i++) u2.setXY(i, (bx + bw / 2 + p2.getX(i) * 100) / 393, 1 - (by + bh / 2 - p2.getY(i) * 100) / 852); }
  const boton = new THREE.Mesh(gx, [new THREE.MeshBasicMaterial({ map: T.lleno, toneMapped: false, clippingPlanes: [arriba] }), new THREE.MeshStandardMaterial({ color: 0x8d1b24, roughness: 0.4, clippingPlanes: [arriba] })]); boton.position.set(X(bx + bw / 2), Y(by + bh / 2), 0); boton.renderOrder = 4; scene.add(boton);

  // --- los pesos: la regla de kilos, con las marcas levantadas, y el número en volumen
  const NT = 61, regla = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1, 1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 0.6 }), NT * 2); regla.frustumCulled = false; scene.add(regla);
  const guia = new THREE.Group(); for (const s2 of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.24), new THREE.MeshStandardMaterial({ color: 0xe6303c, emissive: 0xe6303c, emissiveIntensity: 0.45, roughness: 0.35 })); m.position.z = s2 * 0.12; guia.add(m); } guia.position.set(0, Y(629), 0); scene.add(guia);
  const mk = new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.3, clearcoat: 0.6 }), kilos = {};
  for (let v = 40; v <= 50; v++) { const q = new THREE.Group(); for (const s2 of [1, -1]) { const m = new THREE.Mesh(G.text3D(String(v), 0.62, 0.2, 0.014), mk); m.rotation.x = Math.PI / 2; m.scale.y = s2; m.position.z = s2 * 0.34; q.add(m); } q.position.set(0, Y(577), 0); scene.add(q); kilos[v] = q; }

  // --- la racha: Ráfaga parada sobre su tarjeta, y el número
  const mr = [1, 7, 14].map((i) => new THREE.MeshBasicMaterial({ map: tex(IMG['r' + i]), transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  const [rx, ry, rw] = g2.raf, raf = mr.map((m) => parado(m, (rw / 100) * 1.3, X(rx + rw / 2), Y(366)));
  const tn = G.canvasTexture(480, 288), num = new THREE.Mesh(new THREE.PlaneGeometry(g2.racha[2] / 100, g2.racha[3] / 100), new THREE.MeshBasicMaterial({ map: tn, transparent: true, toneMapped: false })); num.position.set(X(g2.racha[0] + g2.racha[2] / 2), Y(g2.racha[1] + g2.racha[3] / 2), 0.004); num.renderOrder = 3; scene.add(num); let numV = null;

  // --- el disco donde apoya el celular
  const disco = new THREE.Group(); scene.add(disco);
  const perfil = [[0, -1.4], [9.6, -1.4], [9.9, -1.1], [9.9, -0.62], [9.7, -0.44], [8.75, -0.44], [8.55, -0.62], [8.5, -0.78], [3.6, -0.78], [3.45, -0.6], [3.2, -0.5], [0, -0.5]].map((p) => new THREE.Vector2(...p));
  const goma = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.55, metalness: 0.2 });
  const lt = new THREE.Mesh(new THREE.LatheGeometry(perfil, 160), goma); lt.rotation.x = Math.PI / 2; disco.add(lt);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.05, 12, 200), new THREE.MeshStandardMaterial({ color: 0xe6454d, roughness: 0.35, emissive: 0xe6454d, emissiveIntensity: 0.25 })); aro.position.z = -0.44; disco.add(aro);
  const ml = new THREE.MeshStandardMaterial({ color: 0x2c2c30, roughness: 0.35, metalness: 0.5 });
  for (const [txt, y, sz] of [['ELESFIT', -5.65, 1.1]]) { const m = new THREE.Mesh(G.text3D(txt, sz, 0.14, 0.02), ml); m.position.set(0, y, -0.72); disco.add(m); }
  const sc = G.canvasTexture(256, 512); sc.draw((c) => { c.filter = 'blur(22px)'; c.fillStyle = '#000'; c.beginPath(); c.roundRect(52, 60, 152, 392, 24); c.fill(); });
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(7, 11.9), new THREE.MeshBasicMaterial({ map: sc, transparent: true, depthWrite: false })); sombra.position.set(0.25, -0.05, -0.48); disco.add(sombra);

  G.R.localClippingEnabled = true;
  const alturaEn = (x) => { let i = pts.findIndex((p) => p.x >= x); if (i < 0) return pts[N].z; if (i === 0) return pts[0].z; const p = pts[i - 1], q = pts[i]; return lerp(p.z, q.z, (x - p.x) / (q.x - p.x || 1)); };
  return {
    scene, camera: cam, bloom: 0.05, bloomThreshold: 0.97, bloomRadius: 0.5,
    // o: { modo:'a'|'b', ojo, mira, arriba, fov, dia(i,tipo) 0..1, curva 0..1, plato }
    update(t, u, o) {
      cam.fov = o.fov ?? 40; cam.updateProjectionMatrix(); cam.position.set(...o.ojo); cam.up.set(...(o.arriba ?? [0, 0, 1])); cam.lookAt(...o.mira);
      mp.map = T[o.modo]; const enA = o.modo === 'a';
      disco.visible = !!o.plato; fondo.visible = !!o.plato;
      const enC = o.modo === 'c', enD = o.modo === 'd' || o.modo === 'e';
      boton.visible = enD; atleta.visible = o.modo === 'e'; regla.visible = guia.visible = o.modo === 'd';
      for (const v in kilos) kilos[v].visible = o.modo === 'd' && +v === Math.round(o.kg);
      if (enD) {
        const f = clamp(o.pose, 0, 2.999); let i = 0; while (EN[i + 1] <= f) i++; ma.uniforms.A.value = poses[i]; ma.uniforms.B.value = poses[i + 1]; ma.uniforms.k.value = prog(f, EN[i], EN[i + 1]); atleta.scale.z = Math.max(0.001, o.atleta);
        boton.position.z = -0.315 + 0.2 * o.boton;
        for (let n = 0; n < NT; n++) { const v = n + 5, x = (v - o.kg) * 0.14, may = v % 5 === 0, luz2 = Math.exp(-((x / 1.35) ** 2)); const h = (may ? 0.3 : 0.14) * o.regla * (0.35 + 0.65 * luz2) * clamp((Math.abs(x) - 0.03) / 0.05); const c = new THREE.Color(may ? 0xffffff : 0x7a7a7a).multiplyScalar(Math.abs(x) > 1.9 ? 0 : 0.15 + 0.85 * luz2);
          for (const s2 of [0, 1]) { mtx.makeScale(1, may ? 0.28 : 0.16, Math.abs(x) > 1.9 ? 0 : Math.max(h, 0.001)); mtx.setPosition(x, Y(may ? 622 : 616), (s2 ? -1 : 1) * h / 2); regla.setMatrixAt(n * 2 + s2, mtx); regla.setColorAt(n * 2 + s2, c); } }
        regla.instanceMatrix.needsUpdate = true; regla.instanceColor.needsUpdate = true; guia.scale.z = Math.max(0.001, o.regla); for (const v in kilos) kilos[v].scale.z = Math.max(0.001, o.regla);
      }
      raf.forEach((q, i) => { q.visible = enC && i === o.etapa; q.scale.setScalar(o.raf ?? 1); }); num.visible = enC;
      if (enC && numV !== o.dias) { numV = o.dias; tn.draw((c) => { c.font = '600 336px Teko'; c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(String(o.dias), 0, 160); }); }
      bloques.forEach((m, j) => { m.visible = enA; if (!enA) return; dias.forEach((c, i) => { const h = alto[tipo(c)] * o.dia(i, tipo(c), dias.length) * (o.escala ?? 1); mtx.makeTranslation(X(c.x + c.w / 2), Y(c.y + c.h / 2), j ? -Math.max(h, 0.004) : Math.max(h, 0.004) - HB); m.setMatrixAt(i, mtx); }); m.instanceMatrix.needsUpdate = true; });
      pared.visible = reflejo.visible = o.modo === 'b';
      if (o.modo === 'b') { const x = lerp(pts[0].x, pts[N].x, o.curva); corte.constant = x + 1e-3; const k = o.alza ?? 1; pared.scale.z = k; reflejo.scale.z = -k * 0.999; bola.forEach((b) => { b.position.set(x, 0, alturaEn(x) + 0.13 / Math.max(k, 0.05)); b.scale.z = 1 / Math.max(k, 0.05); }); }
    },
  };
}

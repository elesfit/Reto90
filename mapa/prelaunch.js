import { countdownParts } from "./platform-access.js";

// Reuse the existing map's account-scoped local records. No prelaunch
// workouts or steps are written; the initial control is not ranking activity.
export function baselineKeys(projectId, uid, editionId) {
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) || !/^[A-Za-z0-9_-]{1,128}$/.test(uid) || editionId !== "ELESFIT_90") throw new Error("Sesión inválida");
  return { key: `elesfit-mapa-v1:${projectId}:${uid}:${editionId}`, photos: `elesfit-fotos:${projectId}:${uid}:${editionId}` };
}
export function mergeBaseline(previous, data, groupId) {
  const name = String(data.name || "").trim();
  if (!name || name.length > 80 || !["gym", "casa"].includes(data.lugar) || !["ene27", "abr27"].includes(groupId)) throw new Error("Completá tus datos");
  const measures = {};
  for (const key of ["peso", "cin", "cad"]) {
    const raw = String(data[key] ?? "").trim();
    if (!raw) continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0 || n > 500) throw new Error("Revisá tus medidas");
    measures[key] = String(n);
  }
  const state = previous && typeof previous === "object" && !Array.isArray(previous) ? previous : { v:1, w:{}, L:{}, shop:{}, bk:0 };
  return { ...state, name, lugar:data.lugar, grupo:groupId, c:{ ...state.c, 1:{ ...state.c?.[1], ...measures } } };
}

async function savePhoto(dbName, pose, file) {
  if (!["fr", "pe", "es"].includes(pose) || !file?.size || file.size > 20*1024*1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Foto no válida");
  const image = await createImageBitmap(file, { imageOrientation:"from-image" });
  let blob;
  try {
    if (!image.width || !image.height || image.width * image.height > 40_000_000) throw new Error("Resolución no válida");
    const scale = Math.min(1, 1200/Math.max(image.width,image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1,Math.round(image.width*scale)); canvas.height = Math.max(1,Math.round(image.height*scale));
    const ctx = canvas.getContext("2d"); ctx.drawImage(image,0,0,canvas.width,canvas.height);
    blob = await new Promise((resolve,reject) => canvas.toBlob(b=>b&&b.size<=8*1024*1024?resolve(b):reject(new Error("Foto no válida")),"image/jpeg",.82));
  } finally { image.close?.(); }
  const db = await new Promise((resolve,reject)=>{const req=indexedDB.open(dbName,1); req.onupgradeneeded=()=>req.result.createObjectStore("f"); req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);});
  try { await new Promise((resolve,reject)=>{const tx=db.transaction("f","readwrite"); tx.objectStore("f").put(blob,`c1-${pose}`); tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error);}); } finally { db.close(); }
}

export function mountPrelaunch(root, { projectId, uid, access, isCurrent, onRefresh, onBack }) {
  if (access.reto.state !== "prelaunch" || !isCurrent()) throw new Error("Prelanzamiento no autorizado");
  const { key, photos } = baselineKeys(projectId,uid,access.reto.editionId);
  const read = () => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const initial = read() || {};
  root.innerHTML = `<section class="auth-card platform-card"><div class="auth-brand">ELESFIT · RETO 90</div><h1>Prepará tu comienzo.</h1><p>Tu inscripción está aprobada. Entrenamientos y ranking se habilitan al inicio de tu grupo.</p><div class="platform-countdown" aria-label="Tiempo restante"></div><form id="baseline-form"><div class="auth-field"><label for="baseline-name">Nombre</label><input id="baseline-name" name="name" maxlength="80" required></div><div class="auth-field"><label for="baseline-place">Dónde entrenás</label><select id="baseline-place" name="lugar"><option value="gym">Gimnasio</option><option value="casa">Casa</option></select></div>${[["peso","Peso (kg)"],["cin","Cintura (cm)"],["cad","Cadera (cm)"]].map(([id,label])=>`<div class="auth-field"><label for="baseline-${id}">${label}</label><input id="baseline-${id}" name="${id}" type="number" min="0.1" max="500" step="0.1" inputmode="decimal"></div>`).join("")}<button class="auth-primary">Guardar datos iniciales</button></form><h2>Fotos iniciales</h2><p>Guardalas en este dispositivo para el control inicial. Todavía no se envían al entrenador.</p>${[["fr","Frente"],["pe","Perfil"],["es","Espalda"]].map(([id,label])=>`<div class="auth-field"><label for="baseline-photo-${id}">${label}</label><input id="baseline-photo-${id}" data-pose="${id}" type="file" accept="image/jpeg,image/png,image/webp"></div>`).join("")}<h2>Contador de pasos</h2><p>Configurá el permiso del sensor. El conteo para el reto empieza cuando se habilita tu grupo, no ahora.</p><button class="auth-primary" id="prepare-steps">Configurar permisos</button><h2>Antes de empezar</h2><p>Elegí dónde entrenar, registrá tus datos y fotos iniciales. El día de inicio tendrás el mapa, las rutinas y el seguimiento.</p><p id="baseline-status" role="status"></p><div class="auth-links"><button id="platform-back">Volver a servicios</button><button id="platform-refresh">Actualizar acceso</button></div></section>`;
  const form=root.querySelector("#baseline-form"), status=root.querySelector("#baseline-status");
  form.elements.name.value=initial.name||""; form.elements.lugar.value=initial.lugar||"gym";
  for(const id of ["peso","cin","cad"]) form.elements[id].value=initial.c?.[1]?.[id]||"";
  form.onsubmit=event=>{event.preventDefault(); if(!isCurrent())return; try{localStorage.setItem(key,JSON.stringify(mergeBaseline(read(),Object.fromEntries(new FormData(form)),access.reto.groupId))); status.textContent="Datos guardados en este dispositivo.";}catch(error){status.textContent=error.message;}};
  for(const input of root.querySelectorAll("[data-pose]")) input.onchange=async()=>{if(!isCurrent())return; try{await savePhoto(photos,input.dataset.pose,input.files[0]);if(!isCurrent())return;const state=read()||{v:1,w:{},L:{},shop:{},bk:0};state.f={...state.f,1:{...state.f?.[1],[input.dataset.pose]:1}};localStorage.setItem(key,JSON.stringify(state));status.textContent="Foto inicial guardada en este dispositivo.";}catch{status.textContent="No se pudo guardar la foto.";}};
  root.querySelector("#prepare-steps").onclick=async()=>{if(!isCurrent())return;try{const plugin=window.Capacitor?.Plugins?.StepCounter;if(plugin?.prepare){await plugin.prepare({uid,editionId:access.reto.editionId});}else if(typeof window.DeviceMotionEvent?.requestPermission==="function"){if(await window.DeviceMotionEvent.requestPermission()!=="granted")throw Error();}else if(!("DeviceMotionEvent" in window)){throw Error();}if(isCurrent())status.textContent="Permiso configurado o disponible. El sensor no está contando todavía.";}catch{if(isCurrent())status.textContent="No se pudo confirmar el permiso del sensor en este dispositivo.";}};
  root.querySelector("#platform-back").onclick=onBack;root.querySelector("#platform-refresh").onclick=onRefresh;
  const anchor=access.receivedAt; const tick=()=>{const parts=countdownParts(access.reto.startAt,access.serverNow,performance.now()-anchor);const node=root.querySelector(".platform-countdown");if(node)node.textContent=parts.map(n=>String(n).padStart(2,"0")).join(" : ")+"  ·  D / H / M / S";if(parts.every(n=>n===0)){clearInterval(timer);onRefresh();}};
  const timer=setInterval(tick,1000);tick();return ()=>clearInterval(timer);
}

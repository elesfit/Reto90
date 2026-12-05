import { countdownParts } from "./platform-access.js";
import { createDevicePlatform } from "./device-platform.js";
export const PROFILE_GOALS=Object.freeze({"":"Sin definir",muscle:"Ganar masa muscular","fat-loss":"Perder grasa",recomposition:"Recomposición corporal",fitness:"Mejorar condición física"});

// Reuse the existing map's account-scoped local records. No prelaunch
// workouts or steps are written; the initial control is not ranking activity.
export function baselineKeys(projectId, uid, editionId) {
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) || !/^[A-Za-z0-9_-]{1,128}$/.test(uid) || editionId !== "ELESFIT_90") throw new Error("Sesión inválida");
  return { key: `elesfit-mapa-v1:${projectId}:${uid}:${editionId}`, photos: `elesfit-fotos:${projectId}:${uid}:${editionId}` };
}
export function mergeBaseline(previous, data, groupId) {
  const name = String(data.name || "").trim();
  if (!name || name.length > 80 || !["gym", "casa"].includes(data.lugar) || !["ene27", "abr27"].includes(groupId)) throw new Error("Completá tus datos");
  const measures = { ...previous?.c?.[1] };
  for (const key of ["peso", "cin", "cad"]) {
    const raw = String(data[key] ?? "").trim();
    if (!Object.hasOwn(data,key))continue;
    if (!raw) { delete measures[key]; continue; }
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0 || n > 500) throw new Error("Revisá tus medidas");
    measures[key] = String(n);
  }
  const state = previous && typeof previous === "object" && !Array.isArray(previous) ? previous : { v:1, w:{}, L:{}, shop:{}, bk:0 };
  if(Object.hasOwn(data,"goal")&&!Object.hasOwn(PROFILE_GOALS,data.goal))throw new Error("Revisá tu objetivo");
  return { ...state, name, lugar:data.lugar, ...(Object.hasOwn(data,"goal")?{goal:data.goal}:{}), grupo:groupId, c:{ ...state.c, 1:measures } };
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

async function readLocalPhoto(dbName,pose){
  const db=await new Promise((resolve,reject)=>{const req=indexedDB.open(dbName,1);req.onupgradeneeded=()=>req.result.createObjectStore("f");req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
  try{return await new Promise((resolve,reject)=>{const req=db.transaction("f").objectStore("f").get(`c1-${pose}`);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);});}finally{db.close();}
}

export function mountPrelaunch(root, { projectId, uid, access, client, isCurrent, onRefresh, onBack }) {
  if (access.reto.state !== "prelaunch" || !isCurrent()) throw new Error("Prelanzamiento no autorizado");
  const { key, photos } = baselineKeys(projectId,uid,access.reto.editionId);
  const read = () => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const initial = read() || {};
  root.innerHTML = `<section class="auth-card platform-card"><div class="auth-brand"><img src="../assets/logo-elesfit.png" alt="">ELESFIT · RETO 90</div><h1>Prepará tu comienzo.</h1><p>Tu inscripción está aprobada. Entrenamientos y ranking se habilitan al inicio de tu grupo.</p><div class="platform-countdown" aria-label="Tiempo restante"></div><form id="baseline-form"><h2>Mi perfil inicial</h2><div class="auth-field"><label for="baseline-name">Nombre</label><input id="baseline-name" name="name" maxlength="80" required></div><div class="auth-field"><label for="baseline-place">Dónde entrenás</label><select id="baseline-place" name="lugar"><option value="gym">Gimnasio</option><option value="casa">Casa</option></select></div><h2>Mis medidas iniciales</h2>${[["peso","Peso (kg)"],["cin","Cintura (cm)"],["cad","Cadera (cm)"]].map(([id,label])=>`<div class="auth-field"><label for="baseline-${id}">${label}</label><input id="baseline-${id}" name="${id}" type="number" min="0.1" max="500" step="0.1" inputmode="decimal"></div>`).join("")}<button class="auth-primary">Guardar datos iniciales</button></form><h2 class="camera-title">Fotos iniciales</h2><p>Guardalas en este dispositivo para el control inicial. Solo se comparten si lo autorizás y el servicio privado está habilitado.</p>${[["fr","Frente"],["pe","Perfil"],["es","Espalda"]].map(([id,label])=>`<div class="auth-field"><label for="baseline-photo-${id}">${label}</label><input id="baseline-photo-${id}" data-pose="${id}" type="file" accept="image/jpeg,image/png,image/webp"></div>`).join("")}<h2 class="steps-title">Contador de pasos</h2><p>Configurá el permiso del sensor. El conteo para el reto empieza cuando se habilita tu grupo, no ahora.</p><button class="auth-primary" id="prepare-steps">Configurar permisos</button><h2>Antes de empezar</h2><p>Elegí dónde entrenar, registrá tus datos y fotos iniciales. El día de inicio tendrás el mapa, las rutinas y el seguimiento.</p><p id="baseline-status" role="status"></p><div class="auth-links"><button id="platform-back">Volver a servicios</button><button id="platform-refresh">Actualizar acceso</button></div></section>`;
  const form=root.querySelector("#baseline-form"), status=root.querySelector("#baseline-status");
  form.elements.lugar.closest(".auth-field").insertAdjacentHTML("afterend",`<div class="auth-field"><label for="baseline-goal">Objetivo (opcional)</label><select id="baseline-goal" name="goal">${Object.entries(PROFILE_GOALS).map(([value,label])=>`<option value="${value}">${label}</option>`).join("")}</select></div>`);
  form.insertAdjacentHTML("afterend",`<section class="remote-baseline" id="remote-baseline" hidden><h2>Guardar para revisión privada</h2><p>Si lo autorizás, ELESFIT guardará tus datos iniciales vinculados a tu cuenta para el seguimiento. No se publican en el ranking.</p><label><input id="share-baseline-consent" type="checkbox">Autorizo el guardado privado de mis datos iniciales.</label><button class="auth-primary" id="share-baseline" type="button">Guardar en mi cuenta</button><button class="auth-primary" id="restore-baseline" type="button">Recuperar datos de mi cuenta</button><p id="remote-status" role="status"></p></section>`);
  status.insertAdjacentHTML("beforebegin",'<p><a class="auth-primary" id="prelaunch-contact" href="https://wa.me/5491169128457" target="_blank" rel="noopener noreferrer">Consultar con tu entrenador</a></p>');
  root.querySelector('[data-pose="es"]').closest(".auth-field").insertAdjacentHTML("afterend",'<section class="remote-baseline" id="remote-photo-section" hidden><h2>Fotos compartidas voluntariamente</h2><p>Seleccioná una foto guardada localmente. Solo se comparte si elegís hacerlo; podés retirar la copia remota durante el prelanzamiento.</p><div class="auth-field"><label for="remote-photo-pose">Vista</label><select id="remote-photo-pose"><option value="fr">Frente</option><option value="pe">Perfil</option><option value="es">Espalda</option></select></div><label><input id="share-photo-consent" type="checkbox">Autorizo compartir esta fotografía con mi entrenador para el control inicial.</label><button class="auth-primary" id="share-photo" type="button">Compartir foto guardada</button><button class="auth-primary" id="restore-photo" type="button">Recuperar foto de mi cuenta</button><button class="auth-primary" id="remove-photo" type="button">Retirar copia compartida</button><p id="remote-photo-status" role="status"></p></section>');
  let revision=null, remoteEnabled=false, remoteReady=false, working=false,photoWorking=false;
  const remoteSection=root.querySelector("#remote-baseline"), remoteStatus=root.querySelector("#remote-status");
  const photoSection=root.querySelector("#remote-photo-section"),photoStatus=root.querySelector("#remote-photo-status");
  function showPhotoControls(result){photoSection.hidden=!(result.photosEnabled===true&&result.baseline);}
  const readRemote=async(restore=false)=>{
    if(!isCurrent()||working)return;working=true;
    try{const result=await client.getInitialControl();if(!isCurrent())return;remoteEnabled=result.enabled===true;revision=result.revision??null;remoteReady=!result.baseline||restore;remoteSection.hidden=!remoteEnabled;showPhotoControls(result);
      if(result.baseline&&!restore)remoteStatus.textContent="Ya hay datos en tu cuenta. Recuperalos antes de modificar la versión guardada.";
      if(restore&&result.baseline){const saved=mergeBaseline(read(),result.baseline,access.reto.groupId);localStorage.setItem(key,JSON.stringify(saved));form.elements.name.value=saved.name;form.elements.lugar.value=saved.lugar;form.elements.goal.value=saved.goal||"";for(const k of ["peso","cin","cad"])form.elements[k].value=saved.c?.[1]?.[k]||"";remoteStatus.textContent="Datos recuperados de tu cuenta.";}
      else if(restore)remoteStatus.textContent="Todavía no hay datos guardados en tu cuenta.";
    }catch{if(isCurrent()&&restore)remoteStatus.textContent="No se pudo recuperar el contenido. Intentá nuevamente.";}finally{working=false;}
  };
  root.querySelector("#restore-baseline").onclick=()=>void readRemote(true);
  root.querySelector("#share-baseline").onclick=async()=>{
    if(!isCurrent()||!remoteEnabled||working)return;
    if(!remoteReady){remoteStatus.textContent="Recuperá primero la versión de tu cuenta.";return;}
    if(!root.querySelector("#share-baseline-consent").checked){remoteStatus.textContent="Necesitamos tu autorización para guardar estos datos en tu cuenta.";return;}
    if(!form.reportValidity())return;
    working=true;try{const data=Object.fromEntries(new FormData(form));const state=mergeBaseline(read(),data,access.reto.groupId);localStorage.setItem(key,JSON.stringify(state));
      const result=await client.saveInitialControl({...data,revision,shareConsent:true});if(!isCurrent())return;revision=result.revision;showPhotoControls(result);remoteStatus.textContent="Datos iniciales guardados en tu cuenta.";
    }catch(error){if(error.status===409)remoteReady=false;if(isCurrent())remoteStatus.textContent=error.status===409?"Hay una versión más reciente. Recuperala antes de volver a guardar.":"No pudimos confirmar el guardado en tu cuenta. Los datos locales se conservan.";}finally{working=false;}
  };
  async function photoAction(action){
    if(!isCurrent()||photoSection.hidden||photoWorking)return;const pose=root.querySelector("#remote-photo-pose").value;
    photoWorking=true;try{
      if(action==="share"){
        if(!root.querySelector("#share-photo-consent").checked){photoStatus.textContent="Autorizá compartir esta foto primero.";return;}
        const blob=await readLocalPhoto(photos,pose);if(!blob){photoStatus.textContent="Guardá primero una foto local de esa vista.";return;}if(!isCurrent())return;
        await client.shareInitialPhoto(pose,blob);if(isCurrent()){root.querySelector("#share-photo-consent").checked=false;photoStatus.textContent="Fotografía compartida de forma privada.";}
      }else if(action==="restore"){
        const blob=await client.getInitialPhoto(pose);if(!isCurrent())return;await savePhoto(photos,pose,blob);if(!isCurrent())return;
        const state=read()||{v:1,w:{},L:{},shop:{},bk:0};state.f={...state.f,1:{...state.f?.[1],[pose]:1}};localStorage.setItem(key,JSON.stringify(state));photoStatus.textContent="Fotografía recuperada en este dispositivo.";
      }else{await client.removeInitialPhoto(pose);if(isCurrent())photoStatus.textContent="Copia remota retirada. La foto local se conserva.";}
    }catch{if(isCurrent())photoStatus.textContent="No se pudo confirmar la operación. Revisá tu conexión.";}finally{photoWorking=false;}
  }
  root.querySelector("#share-photo").onclick=()=>void photoAction("share");root.querySelector("#restore-photo").onclick=()=>void photoAction("restore");root.querySelector("#remove-photo").onclick=()=>void photoAction("remove");
  root.querySelector("#remote-photo-pose").onchange=()=>{root.querySelector("#share-photo-consent").checked=false;};
  if(client?.getInitialControl)void readRemote();
  form.elements.name.value=initial.name||""; form.elements.lugar.value=initial.lugar||"gym";
  form.elements.goal.value=Object.hasOwn(PROFILE_GOALS,initial.goal)?initial.goal:"";
  for(const id of ["peso","cin","cad"]) form.elements[id].value=initial.c?.[1]?.[id]||"";
  form.onsubmit=event=>{event.preventDefault(); if(!isCurrent())return; try{localStorage.setItem(key,JSON.stringify(mergeBaseline(read(),Object.fromEntries(new FormData(form)),access.reto.groupId))); status.textContent="Datos guardados en este dispositivo.";}catch(error){status.textContent=error.message;}};
  for(const input of root.querySelectorAll("[data-pose]")) input.onchange=async()=>{if(!isCurrent())return; try{await savePhoto(photos,input.dataset.pose,input.files[0]);if(!isCurrent())return;const state=read()||{v:1,w:{},L:{},shop:{},bk:0};state.f={...state.f,1:{...state.f?.[1],[input.dataset.pose]:1}};localStorage.setItem(key,JSON.stringify(state));status.textContent="Foto inicial guardada en este dispositivo.";}catch{status.textContent="No se pudo guardar la foto.";}};
  root.querySelector("#prepare-steps").onclick=async()=>{if(!isCurrent())return;try{const result=await createDevicePlatform(window).steps.prepare({uid,editionId:access.reto.editionId});if(!isCurrent())return;status.textContent=result==="prepared"||result==="granted"?"Permiso preparado. El sensor no está contando todavía.":result==="unconfirmed"?"El navegador ofrece movimiento, pero el permiso no está confirmado. Podés registrar pasos manualmente.":"Sensor no disponible o permiso no concedido. Podés registrar pasos manualmente.";}catch{if(isCurrent())status.textContent="No se pudo confirmar el permiso del sensor en este dispositivo.";}};
  root.querySelector("#platform-back").onclick=onBack;root.querySelector("#platform-refresh").onclick=onRefresh;
  const anchor=access.receivedAt; const tick=()=>{const parts=countdownParts(access.reto.startAt,access.serverNow,performance.now()-anchor);const node=root.querySelector(".platform-countdown");if(node)node.textContent=parts.map(n=>String(n).padStart(2,"0")).join(" : ")+"  ·  D / H / M / S";if(parts.every(n=>n===0)){clearInterval(timer);onRefresh();}};
  const timer=setInterval(tick,1000);tick();return ()=>clearInterval(timer);
}

const slots = ["start", "now"];
const consent = "Permito que ELESFIT publique esta foto en Instagram, en destacadas";
const encode = blob => new Promise((resolve,reject)=>{
  const reader = new FileReader();
  reader.onerror = reject;
  reader.onload = () => resolve(reader.result.split(",")[1]);
  reader.readAsDataURL(blob);
});
export function photoUrl(jpeg) {
  return URL.createObjectURL(new Blob([Uint8Array.from(atob(jpeg), c=>c.charCodeAt(0))],{type:"image/jpeg"}));
}

export function mountChanges({root,uid,client,shrink,read,save,readOnly}) {
  const pair = root.querySelector(".change-pair"), status = root.querySelector("[role=status]");
  const retry = root.querySelector(".change-retry");
  let version=0, busy=false, state;
  const urls=[];
  function clear() {
    pair.replaceChildren();
    urls.splice(0).forEach(url=>URL.revokeObjectURL(url));
  }
  function lock(value) {
    busy=value;
    for (const control of pair.querySelectorAll("input")) control.disabled=value || control.dataset.locked==="1";
  }
  async function run(action) {
    if (busy) return;
    const ticket=++version;
    lock(true);
    status.textContent="Guardando…";
    retry.hidden=true;
    try {
      const message=await action();
      if (ticket!==version) return;
      await render(ticket);
      if (ticket===version) status.textContent=message;
    } catch {
      if (ticket!==version) return;
      clear();
      retry.hidden=false;
      status.textContent="No pudimos confirmar el cambio. Volvé a consultar antes de continuar.";
    } finally { if (ticket===version) lock(false); }
  }

  async function render(ticket) {
    const localPhotos={};
    const pictures=await Promise.all(slots.map(async slot=>{
      if (state.photos[slot]) return photoUrl(state.photos[slot].jpeg);
      const selected=await read("changes-"+slot);
      if (selected) { localPhotos[slot]=selected; return URL.createObjectURL(selected); }
      for (const week of (slot==="start"?[1]:[13,9,5])) {
        const local=await read("c"+week+"-fr");
        if (local) { localPhotos[slot]=local; return URL.createObjectURL(local); }
      }
      return "";
    }));
    if (ticket!==version) { pictures.forEach(url=>URL.revokeObjectURL(url)); return; }
    clear();
    urls.push(...pictures);
    for (const [i,slot] of slots.entries()) {
      const shared=Boolean(state.photos[slot]), src=pictures[i], label=i?"Ahora":"Inicio";
      const el=document.createElement("article");
      el.innerHTML=`<h2>${label}</h2>
        <div class="change-picture"></div>
        <label class="change-pick"><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Elegir foto de ${label}"><span>${src?"Cambiar foto":"Elegir foto"}</span></label>
        <label class="change-consent"><input type="checkbox" aria-label="${label}. ${consent}"><span>${consent}</span></label>`;
      const picture=el.querySelector(".change-picture");
      const file=el.querySelector('[type=file]'), check=el.querySelector('[type=checkbox]');
      if (src) {
        const img=document.createElement("img");
        img.src=src;
        img.alt="Foto de "+label;
        picture.append(img);
      } else picture.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 10h6l3-4h6l3 4h6v16H4z"/><circle cx="16" cy="17" r="5"/></svg>';
      check.checked=shared;
      if (!src || (readOnly&&!shared)) check.dataset.locked="1";
      if (shared || readOnly) {
        file.parentElement.replaceWith(Object.assign(document.createElement("small"),{textContent:shared?"Permiso activo":"Solo consulta"}));
      }
      file.onchange=()=>{
        const input=file.files[0];
        if (input) void run(async()=>{
          const photo=await shrink(input,1080);
          await save("changes-"+slot,photo);
          return "Foto guardada en este dispositivo.";
        });
      };
      check.onchange=()=>{
        const grant=check.checked;
        check.checked=shared;
        void run(async()=>{
          const body={slot,consent:grant,revision:state.revision};
          if (grant) {
            let photo=localPhotos[slot];
            for (const size of [920,720,540]) {
              if (photo.size<=325000) break;
              photo=await shrink(photo,size);
            }
            body.jpeg=await encode(photo);
          }
          state=await client.changes(uid,body);
          return grant?"Permiso guardado para esta foto.":"Permiso retirado. La foto salió de la lista.";
        });
      };
      pair.append(el);
    }
  }
  function load() {
    if (busy) return;
    clear();
    void run(async()=>{
      state=await client.changes(uid);
      return "";
    });
    status.textContent="Consultando permisos…";
  }
  retry.onclick=load;
  return {load,dispose(){ version++; clear(); retry.onclick=null; }};
}

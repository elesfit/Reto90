import { MONOLITO_VIEW_LABELS, monolitoAssetUrl } from "./eps-monolito-view.js";

const delivery={certificado:"Tu certificado lleva esta insignia.",placa:"Tu placa lleva esta insignia.",remera:"Tu remera lleva esta insignia."};

// La vista no deduce un premio del puesto, la fecha o el almacenamiento local.
export function resultadoFinal({host,client,uid,active}){
  let generation=0,dialog=null;
  function clear(){
    ++generation;
    dialog?.remove();
    dialog=null;
    host.replaceChildren();
    host.hidden=true;
  }
  async function refresh(){
    if(!active()||!client?.demoResult||dialog?.open)return;
    const ticket=++generation;
    const valid=()=>ticket===generation&&active();
    try{
      const {result:r}=await client.demoResult(uid);
      if(!valid())return;
      if(r?.fixture!==true||r.published!==true||r.reviewed!==true||!Object.hasOwn(MONOLITO_VIEW_LABELS,r.id)){
        clear();return;
      }
      const title=MONOLITO_VIEW_LABELS[r.id];
      function picture(size){
        const img=new Image();
        img.src=monolitoAssetUrl(r.id,"earned",size);
        img.alt="";
        return img;
      }
      const profile=document.createElement("div");
      profile.className="resultado-perfil";
      profile.innerHTML="<div>Resultado final<h2></h2><small></small></div>";
      profile.prepend(picture(256));
      profile.querySelector("h2").textContent=title;
      const copy=Object.hasOwn(delivery,r.delivery)?delivery[r.delivery]:"";
      profile.querySelector("small").textContent=copy;
      if(r.seen===false){
        const large=picture(1024);
        await large.decode();
        if(!valid())return;
        // Una sola pestaña obtiene la primera presentación, incluso entre dispositivos.
        const claim=await client.demoResult(uid,true).catch(()=>null);
        if(!valid())return;
        if(claim?.ok===true){
          dialog=document.createElement("dialog");
          dialog.className="resultado-final";
          dialog.setAttribute("aria-labelledby","resultado-titulo");
          dialog.innerHTML='<p>RESULTADO FINAL</p><h2 id="resultado-titulo"></h2><div></div><form method="dialog"><button autofocus>Seguir</button></form>';
          dialog.querySelector("h2").before(large);
          dialog.querySelector("h2").textContent=title;
          dialog.querySelector("div").textContent=("¡Lo lograste! "+copy).trim();
          dialog.addEventListener("close",e=>e.target.remove(),{once:true});
          document.body.append(dialog);
          dialog.showModal();
        }
      }
      // Solo después de la publicación ficticia. Las demás piezas son ejemplos
      // bloqueados del catálogo, nunca predicciones basadas en el ranking.
      const collection=document.createElement("details");
      collection.className="coleccion-prueba";
      collection.innerHTML="<summary>Colección de prueba</summary><ul></ul>";
      for(const [id,label] of Object.entries(MONOLITO_VIEW_LABELS)){
        const li=document.createElement("li"),img=new Image(64,64),earned=id===r.id;
        img.loading="lazy";img.alt="";
        img.src=monolitoAssetUrl(id,earned?"earned":"locked",64);
        li.append(img,label,document.createElement("small"));
        li.lastChild.textContent=earned?"Ganada":"Bloqueada";
        collection.querySelector("ul").append(li);
      }
      host.replaceChildren(profile,collection);
      host.hidden=false;
    }catch{/* La falta de conexión nunca bloquea la navegación. */}
  }
  return {refresh,clear};
}

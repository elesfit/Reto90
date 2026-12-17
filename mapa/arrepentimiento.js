import { firebaseConfig, apiBase } from "./firebase-config.js";
const form=document.querySelector("#withdrawal-form"), result=document.querySelector("#result"), button=document.querySelector("#submit");
let attempt=null;
if(firebaseConfig.projectId==="elesfit-90-staging" && apiBase==="https://api-staging.elesfit.com.ar") {
  form.hidden=false; result.textContent="";
  form.addEventListener("submit",async event=>{
    event.preventDefault(); if(button.disabled)return;
    button.disabled=true; result.textContent="Enviando…";
    try {
      if(!attempt)attempt={...Object.fromEntries(new FormData(form)),requestId:crypto.randomUUID()};
      for(const element of form.querySelectorAll("input,textarea"))element.readOnly=true;
      const response=await fetch(`${apiBase}/v1/reto90/withdrawal`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(attempt),credentials:"omit",cache:"no-store",redirect:"error"});
      const receipt=await response.json();
      if(response.status===400){attempt=null;for(const element of form.querySelectorAll("input,textarea"))element.readOnly=false;result.textContent="Revisá los datos ingresados.";button.disabled=false;return;}
      if(response.status!==201||receipt.ok!==true||typeof receipt.number!=="string"||typeof receipt.receivedAt!=="string")throw Error();
      form.reset(); form.hidden=true; result.textContent=`Solicitud de prueba recibida. Número de trámite: ${receipt.number}. Guardá este número. No confirma una devolución.`;
      attempt=null;
      const download=document.createElement("button");download.type="button";download.textContent="Descargar constancia de prueba";
      download.addEventListener("click",()=>{const blob=new Blob([`ELESFIT 90 — CONSTANCIA DE PRUEBA\nNúmero: ${receipt.number}\nRecepción: ${receipt.receivedAt}\nNo vigente. No confirma una devolución.\n`],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="ELESFIT-constancia-QA.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});result.after(download);
    }catch{result.textContent="Recepción sin confirmar. Reintentá desde esta pantalla sin cambiar los datos; el mismo trámite no se duplicará. No se realizó una devolución."; button.disabled=false;}
  });
}

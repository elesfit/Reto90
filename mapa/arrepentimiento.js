import { firebaseConfig, apiBase } from "./firebase-config.js";
const form=document.querySelector("#withdrawal-form"), result=document.querySelector("#result"), button=document.querySelector("#submit");
if(firebaseConfig.projectId==="elesfit-90-staging" && apiBase==="https://api-staging.elesfit.com.ar") {
  form.hidden=false; result.textContent="";
  form.addEventListener("submit",async event=>{
    event.preventDefault(); if(button.disabled)return;
    button.disabled=true; result.textContent="Enviando…";
    try {
      const data=Object.fromEntries(new FormData(form));
      const response=await fetch(`${apiBase}/v1/reto90/withdrawal`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),credentials:"omit",cache:"no-store",redirect:"error"});
      const receipt=await response.json();
      if(response.status!==201||receipt.ok!==true||typeof receipt.number!=="string")throw Error();
      form.reset(); form.hidden=true; result.textContent=`Solicitud de prueba recibida. Número de trámite: ${receipt.number}. Guardá este número. No confirma una devolución.`;
    }catch{result.textContent="No se pudo confirmar la recepción. El formulario puede estar desactivado. No se realizó una devolución."; button.disabled=false;}
  });
}

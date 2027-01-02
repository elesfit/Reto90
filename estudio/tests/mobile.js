async function mobileChecks(){
 const verify=(v,msg)=>{if(!v)throw Error(msg)};
 const file=new File([await (await fetch(pics[0].src)).blob()],'prueba.jpg',{type:'image/jpeg'});
 change(12);await choosePhoto(file);verify(custom[12]?.width>0,'Cargar JPG');
 const saved=custom[12];
 await choosePhoto(undefined);verify(custom[12]===saved,'Cancelar selección');
 await choosePhoto(file,async()=>{throw Error('invalid')});verify(custom[12]===saved,'Imagen inválida');
 let finish;let pending=choosePhoto(file,()=>new Promise(r=>finish=r));verify($('save').disabled,'Bloqueo durante la lectura');
 let stale=false;
 await choosePhoto(file);const last=custom[12];finish({close(){stale=true}});await pending;
 verify(stale&&last===custom[12]&&last!==saved,'Última selección');
 pending=choosePhoto(file,()=>new Promise(r=>finish=r));$('reset').click();finish({close(){}});await pending;
 verify(!custom[12]&&!$('save').disabled,'Restablecer');
 const service={canShare:()=>true,share:async()=>{}};
 verify(await sendFile(file,service)==='sent','Compartir simulado');
 verify(await sendFile(file,{})==='unsupported','Sin API');
 service.share=async()=>{throw new DOMException('Cancel','AbortError')};
 verify(await sendFile(file,service)==='cancelled','Cancelación');
 service.share=async()=>{throw Error('denied')};
 verify(await sendFile(file,service)==='failed','Denegado');
 service.share=()=>new Promise(r=>finish=r);pending=sendFile(file,service);
 verify(await sendFile(file,service)==='busy','Doble toque');finish();await pending;
 $('play').click();$('exitMovie').click();await new Promise(r=>setTimeout(r,120));
 verify($('movie').hidden&&!clipUrl&&!clipFile,'Cerrar exportación');
 console.log('PASS fotos, envío simulado, cierre de video');
}

async function checkWidths(){
 const host=window.frameElement;
 if(!host){console.log('Anchos pendientes. Usar el modo --mobile.');return}
 for(const w of [320,360,390,412]){
   host.style.width=w+'px';
   for(let j=0;j<18;j++){
     change(j);
     for(let l=0;l<3;l++){
       sizes[l].click();
       if(document.documentElement.scrollWidth>innerWidth+1)throw Error('Desborde '+w+' / '+j+' / '+l);
     }
   }
   console.log('PASS ancho '+innerWidth+' × '+innerHeight)
 }
 change(0);sizes[0].click();
}

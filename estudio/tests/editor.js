(async()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 check(ready&&tabs.length===18&&$('stickers').children.length===13,'Carga');
 for(let j=0;j<18;j++){
   change(j);
   for(let l=0;l<3;l++){
     sizes[l].click();
     check(valid&&boxes.length>0&&cv.height===[1920,1350,1080][l],'Formato '+j+' '+l)
   }
 }
 change(0);$('show').click();$('kg').value='120';draw();change(6);
 check(!$('show').checked&&!$('kg').value,'Privacidad');
 sizes[0].click();
 add({text:'DÍA A DÍA',color:'#ffffff'});const caption=selected;
 $('fx').selectedIndex=1;$('fx').onchange();$('delay').selectedIndex=1;$('delay').onchange();
 check(caption.fx===1&&caption.delay===.15,'Entrada');
 $('stickers').children[0].click();const mascot=selected;
 $('fx').selectedIndex=4;$('fx').onchange();$('backLayer').click();
 check(board().items[0]===mascot&&mascot.fx===4,'Orden');
 $('undo').click();check(!mascot.fx&&caption.fx===1,'Restablecer');
 $('remove').click();check(board().items.length===1,'Eliminar');
 selectLayer(caption);$('remove').click();change(12);
 add({text:'HOY SE ENTRENA',color:'#ffffff',fx:1,dy:-530,scale:.86});
 add({sticker:'cara-guino',fx:4,delay:.15,dx:300,dy:330,scale:1.2});
 panel(0);
 const src=document.createElement('canvas');src.width=1080;src.height=cv.height;src.live=true;
 const view=document.createElement('canvas');view.width=180;view.height=320;
 frame(view,src,0,3);let start=view.toDataURL();frame(view,src,.4,3);check(view.toDataURL()!==start,'Movimiento');
 draw();console.log('PASS 54 + capas');
 if(window.onTestVideo)await window.onTestVideo(src)
})().catch(e=>console.error('FAIL '+e.message+' '+e.stack))

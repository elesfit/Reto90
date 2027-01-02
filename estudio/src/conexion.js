// El adaptador de la app crea una instancia aislada por exportación.
if(location.hash==='#reto90'){
 document.body.hidden=true;
 let consumed=false;
 window.renderReto90=async (id,data,height)=>{
   if(consumed)return null;
   consumed=true;
   const binding={
     P01:[0,'lift'],P03:[2,'phase day'],R03:[8,'phrase face'],
     M01:[9,'badge'],M03:[11,''],F01:[12,'muscle side duration volume'],F02:[13,'line1 line2 stamp'],
     P02:[1,'routine sets mins'],S01:[3,'work count time'],S02:[4,'journey stage'],
     S03:[5,'steps goal'],R01:[6,'streak'],R02:[7,'wk'],M02:[10,'rank cut'],
     F03:[14,'title3 length3 reps3'],C01:[15,'numberwork'],C02:[16,'actual'],C03:[17,'eps asof']
   }[id];
   const format=[1920,1350,1080].indexOf(height);
   if(!binding||!data||format<0)return null;
   await resources;
   if(!ready)return null;
   for(const key of binding[1].split(' ').filter(Boolean)){
     if(!Object.prototype.hasOwnProperty.call(data,key))return null;
     $(key).value=data[key]??'';
   }
   if(id==='F01'||id==='F02'){
     if(!data.photo)return null;
     custom[binding[0]]=await createImageBitmap(data.photo);
   }
   if(id==='C01'){
     linkedWeek=data;
     weekFields.forEach((f,j)=>f.value=data.minutes[j]??'');
   }
   if(id==='R02')states.splice(0,7,...data.states);
   if(id==='C03')epsFields.forEach(f=>f.value='');
   change(binding[0]);sizes[format].click();
   if(id==='M02'&&!data.sample)$('confirmed').checked=true;
   if(id==='C03'&&!data.sample)$('report').checked=true;
   draw();
   if(!valid)return null;
   if(data.sample&&!['M01','M02','M03','C03'].includes(id)){
     rect(0,0,1080,54,'#141417');txt('MUESTRA  /  E01',540,38,28,780,white,'P','center');
   }
   try{return await new Promise(resolve=>cv.toBlob(resolve,'image/png'))}
   finally{custom[binding[0]]?.close();custom[binding[0]]=null}
 };
}

// Prueba del contenedor con muestras reales de AVC. Requiere Node y FFmpeg.
const fs=require('node:fs'), {execFileSync:run}=require('node:child_process');
const src=fs.readFileSync(require('node:path').join(__dirname,'../src/mp4.js'),'utf8');
const mux=new Function(src+';return mp4')();
const input=process.argv[2], output=process.argv[3];
if(!input||!output)throw Error('Uso: node tests/mp4.cjs entrada.mp4 salida.mp4');
let data=fs.readFileSync(input);
let probe=f=>JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_streams','-show_packets','-show_entries','packet=pos,size,flags:stream=width,height,r_frame_rate,codec_name,has_b_frames','-of','json',f]));
const info=probe(input),s=info.streams[0];
if(s.codec_name!=='h264'||s.has_b_frames||s.r_frame_rate!=='18/1')throw Error('Se requiere AVC sin B a 18 fps');
const p=data.indexOf('avcC'),desc=data.subarray(p+4,p-4+data.readUInt32BE(p-4));
const samples=info.packets.map(x=>({data:data.subarray(+x.pos,+x.pos+Number(x.size)),key:x.flags.includes('K')}));
mux(samples,desc,s.width,s.height,18).arrayBuffer().then(result=>{
 fs.writeFileSync(output,Buffer.from(result));
 if(probe(output).packets.length!==samples.length)throw Error('Cuadros perdidos');
 const hash=f=>run('ffmpeg',['-v','error','-i',f,'-map','0:v','-f','md5','-']).toString();
 if(hash(input)!==hash(output))throw Error('Diferencia al decodificar');
 console.log('MP4 OK',s.width,s.height,samples.length)
})

// ISO BMFF. Una pista H.264 sin audio, una muestra por cuadro, sin cuadros B.
function mp4(samples, config, width, height, fps) {
  const U = (...n) => Uint8Array.from(n);
  const H = n => U(n >> 8, n);
  const I = n => U(n >>> 24, n >>> 16, n >>> 8, n);
  const ascii = s => new TextEncoder().encode(s);
  const zero = n => new Uint8Array(n);
  const join = (...parts) => {
    const out = zero(parts.reduce((n, p) => n + p.length, 0));
    let i = 0;
    for (const p of parts) { out.set(p, i); i += p.length }
    return out;
  };
  const box = (kind, ...parts) => {
    const data = join(...parts);
    return join(I(data.length+8), ascii(kind), data);
  };
  const full = (kind, ...parts) => box(kind, I(0), ...parts);
  const matrix = join(I(65536),zero(12),I(65536),zero(12),I(1073741824));
  const count = samples.length, time = join(zero(8),I(fps),I(count));
  const ftyp = box('ftyp',ascii('isom'),I(512),ascii('isomiso2avc1mp41'));
  const mvhd = full('mvhd',time,I(65536),H(256),zero(10),matrix,zero(24),I(2));
  const tkhd = box('tkhd',I(7),zero(8),I(1),I(0),I(count),zero(16),matrix,I(width*65536),I(height*65536));
  const mdhd = full('mdhd',time,H(0x55c4),H(0));
  const hdlr = full('hdlr',I(0),ascii('vide'),zero(12),ascii('ELESFIT'),U(0));
  const avc = box('avc1',zero(6),H(1),zero(16),H(width),H(height),I(72*65536),I(72*65536),I(0),H(1),zero(32),H(24),H(65535),box('avcC',new Uint8Array(config)));
  const keys = samples.flatMap((s,i) => s.key ? [I(i+1)] : []);
  const dinf = box('dinf',full('dref',I(1),box('url ',I(1))));
  function movie(offset) {
    const stbl = box('stbl',full('stsd',I(1),avc),full('stts',I(1),I(count),I(1)),
      full('stss',I(keys.length),...keys),full('stsc',I(1),I(1),I(count),I(1)),
      full('stsz',I(0),I(count),...samples.map(s=>I(s.data.length))),full('stco',I(1),I(offset)));
    const minf = box('minf',box('vmhd',I(1),zero(8)),dinf,stbl);
    return box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,minf)));
  }
  const moov = movie(ftyp.length+movie(0).length+8);
  return new Blob([ftyp, moov, I(8+samples.reduce((t,s)=>t+s.data.length,0)),ascii('mdat'),...samples.map(s=>s.data)],{type:'video/mp4'});
}
async function avcMovie(src,secs,style,job,progress) {
  if (!window.VideoEncoder || !window.VideoFrame) throw Error('WebCodecs');
  const c=document.createElement('canvas');
  c.width=720; c.height=src.height*2/3;
  const options={codec:'avc1.42001f',width:c.width,height:c.height,framerate:18,bitrate:4000000,latencyMode:'realtime',avc:{format:'avc'}};
  if (!(await VideoEncoder.isConfigSupported(options)).supported) throw Error('AVC');
  let samples=[],config,error;
  const encoder=new VideoEncoder({
    output(chunk,meta) {
      if(meta?.decoderConfig?.description) config=meta.decoderConfig.description;
      let data=new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({data,key:chunk.type==='key',time:chunk.timestamp});
    },error(e){error=e}
  });
  try {
    encoder.configure(options);
    for(let i=0;i<secs*18;i++){
      if(job!==generation)return;
      if(error)throw error;
      frame(c,src,i/(secs*18-1),style);
      const f=new VideoFrame(c,{timestamp:Math.round(i*1e6/18),duration:55556});
      try { encoder.encode(f,{keyFrame:i%36===0}) } finally { f.close() }
      if(encoder.encodeQueueSize>5||i%4===3)await encoder.flush();
      progress(Math.floor((i+1)*100/(secs*18)));
      if(i%4===3)await new Promise(resolve=>setTimeout(resolve,0));
    }
    await encoder.flush();
    if(error||!config||samples.length!==secs*18||!samples[0].key||samples.some((s,i)=>i&&s.time<=samples[i-1].time))throw Error('AVC incompleto');
    return mp4(samples,config,c.width,c.height,18);
  } finally {if(encoder.state!=='closed')encoder.close()}
}

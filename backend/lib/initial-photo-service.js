import { authorizeInitialControl } from "./account-service.js";
import { getPrivateDocument } from "./firestore-rest.js";
import { deploymentOf } from "./deployment.js";
import { initialControlEnabled,initialControlPath } from "./initial-control-service.js";
export const PHOTO_LIMIT=2*1024*1024;
export const POSES=Object.freeze(["fr","pe","es"]);
const defaults={authorize:authorizeInitialControl,getPrivateDocument};
export function initialPhotosEnabled(env){return deploymentOf(env)==="staging"&&initialControlEnabled(env)&&env?.BASELINE_PHOTOS_ENABLED==="true"&&typeof env?.PRIVATE_PHOTOS?.put==="function"&&typeof env?.PRIVATE_PHOTOS?.get==="function"&&typeof env?.PRIVATE_PHOTOS?.delete==="function";}
export function sanitizeInitialJpeg(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length<20||bytes.length>PHOTO_LIMIT||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)throw Error("Invalid JPEG");
  // Structural validation before storage; remove all application/comment
  // segments (EXIF/GPS, IPTC, XMP, ICC, thumbnails). Not a full JPEG decoder.
  const parts=[bytes.subarray(0,2)];let p=2,frame=false,quant=false,huffman=false,scans=0,components=0;
  while(p<bytes.length){
    const start=p;if(bytes[p++]!==255)throw Error("Malformed JPEG marker");
    while(p<bytes.length&&bytes[p]===255)p++;
    const marker=bytes[p++];
    if(marker===0xd9){if(p!==bytes.length||!frame||!scans)throw Error("Malformed JPEG ending");parts.push(Uint8Array.of(255,217));const result=new Uint8Array(parts.reduce((n,part)=>n+part.length,0));let offset=0;for(const part of parts){result.set(part,offset);offset+=part.length;}return result;}
    if(p+2>bytes.length)throw Error("Malformed JPEG segment");
    const n=bytes[p]*256+bytes[p+1],end=p+n;if(n<2||end>bytes.length)throw Error("Malformed JPEG segment");
    if((marker>=0xe0&&marker<=0xef)||marker===0xfe){p=end;continue;}
    if([0xc0,0xc1,0xc2].includes(marker)){
      if(frame||n<8||bytes[p+2]!==8)throw Error("Invalid image frame");const height=bytes[p+3]*256+bytes[p+4],width=bytes[p+5]*256+bytes[p+6];components=bytes[p+7];
      if(!width||!height||width>4096||height>4096||width*height>12_000_000||![1,3].includes(components)||n!==8+3*components)throw Error("Invalid image dimensions");frame=true;
    }else if(marker===0xdb){if(n<67)throw Error("Missing quantization table");quant=true;}
    else if(marker===0xc4){if(n<19)throw Error("Missing Huffman table");huffman=true;}
    else if(marker===0xdd){if(n!==4)throw Error("Invalid restart interval");}
    else if(marker===0xda){
      const count=bytes[p+2];if(!frame||!quant||!huffman||!count||count>components||n!==6+2*count||++scans>64)throw Error("Invalid image scan");
      parts.push(bytes.subarray(start,end));p=end;const scanStart=p;
      while(p<bytes.length){if(bytes[p]!==255){p++;continue;}let q=p+1;while(q<bytes.length&&bytes[q]===255)q++;const m=bytes[q];if(m===0||(m>=0xd0&&m<=0xd7)){p=q+1;continue;}break;}
      if(p===scanStart||p>=bytes.length)throw Error("Truncated image scan");parts.push(bytes.subarray(scanStart,p));continue;
    }else throw Error("Unsupported JPEG segment");
    parts.push(bytes.subarray(start,end));p=end;
  }
  throw Error("JPEG ending missing");
}
export function validateInitialJpeg(bytes){sanitizeInitialJpeg(bytes);return true;}
export async function readInitialJpeg(request){
  if(request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase()!=="image/jpeg"||!request.body)throw Error("JPEG required");
  const length=request.headers.get("Content-Length");if(length!==null&&(!/^\d+$/.test(length)||Number(length)>PHOTO_LIMIT))throw Error("Image too large");
  const reader=request.body.getReader();let total=0;const chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>PHOTO_LIMIT){await reader.cancel();throw Error("Image too large");}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}return sanitizeInitialJpeg(bytes);
}
export async function photoKeyFor(env,uid,groupId,pose,deps=defaults){
  if(!POSES.includes(pose))throw Error("Invalid pose");
  const control=await deps.getPrivateDocument(env,initialControlPath(uid));const f=control?.fields||{};
  const ns=f.photoNamespace?.stringValue;
  if(f.groupId?.stringValue!==groupId||f.shareConsent?.booleanValue!==true||typeof ns!=="string"||!/^[0-9a-f-]{36}$/.test(ns))return null;
  return `initial-controls/${ns}/${pose}.jpg`;
}
export async function participantPhoto(env,token,pose,{action,request,consent=false,dependencies=defaults}={}){
  const access=await dependencies.authorize(env,token,{write:action==="write"});if(!access.ok)return access;
  if(!initialPhotosEnabled(env))return {ok:false,status:503};
  if(!POSES.includes(pose)||!["read","write","remove"].includes(action))return {ok:false,status:400};
  const key=await photoKeyFor(env,access.uid,access.groupId,pose,dependencies);if(!key)return {ok:false,status:409};
  if(action==="read"){const object=await env.PRIVATE_PHOTOS.get(key);return object?{ok:true,body:object.body}:{ok:false,status:404};}
  if(action==="remove"){const still=await dependencies.authorize(env,token);if(!still.ok||still.uid!==access.uid||still.groupId!==access.groupId||await photoKeyFor(env,still.uid,still.groupId,pose,dependencies)!==key)return {ok:false,status:403};await env.PRIVATE_PHOTOS.delete(key);return {ok:true};}
  if(consent!==true)return {ok:false,status:400};
  const bytes=await readInitialJpeg(request);
  const still=await dependencies.authorize(env,token,{write:true});
  if(!still.ok||still.uid!==access.uid||still.groupId!==access.groupId||await photoKeyFor(env,still.uid,still.groupId,pose,dependencies)!==key)return {ok:false,status:403};
  // One opaque fixed key per approved pose; at most three images per control.
  await env.PRIVATE_PHOTOS.put(key,bytes,{httpMetadata:{contentType:"image/jpeg",cacheControl:"no-store"},customMetadata:{consent:"initial-photo-v1",uploadedAt:new Date().toISOString()}});
  return {ok:true};
}

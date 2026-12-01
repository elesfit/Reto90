import { authorizeInitialControl } from "./account-service.js";
import { getPrivateDocument } from "./firestore-rest.js";
import { initialControlEnabled,initialControlPath } from "./initial-control-service.js";
export const PHOTO_LIMIT=2*1024*1024;
export const POSES=Object.freeze(["fr","pe","es"]);
const defaults={authorize:authorizeInitialControl,getPrivateDocument};
export function initialPhotosEnabled(env){return initialControlEnabled(env)&&env?.BASELINE_PHOTOS_ENABLED==="true"&&typeof env?.PRIVATE_PHOTOS?.put==="function"&&typeof env?.PRIVATE_PHOTOS?.get==="function"&&typeof env?.PRIVATE_PHOTOS?.delete==="function";}
export function validateInitialJpeg(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length<20||bytes.length>PHOTO_LIMIT||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)throw Error("Invalid JPEG");
  // Bound decoded dimensions before storing. JPEG only; no SVG, HTML or arbitrary MIME.
  let p=2;
  while(p+4<=bytes.length){
    if(bytes[p++]!==255)throw Error("Malformed JPEG header");
    while(bytes[p]===255)p++;
    const marker=bytes[p++];if(marker===0xda||marker===0xd9)break;
    const n=bytes[p]*256+bytes[p+1];if(n<2||p+n>bytes.length)throw Error("Malformed JPEG segment");
    if([0xc0,0xc1,0xc2].includes(marker)){
      if(n<8)throw Error("Invalid image dimensions");const height=bytes[p+3]*256+bytes[p+4],width=bytes[p+5]*256+bytes[p+6];
      if(!width||!height||width>4096||height>4096||width*height>12_000_000)throw Error("Image too large");
      return true;
    }
    p+=n;
  }
  throw Error("JPEG dimensions missing");
}
export async function readInitialJpeg(request){
  if(request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase()!=="image/jpeg"||!request.body)throw Error("JPEG required");
  const length=request.headers.get("Content-Length");if(length!==null&&(!/^\d+$/.test(length)||Number(length)>PHOTO_LIMIT))throw Error("Image too large");
  const reader=request.body.getReader();let total=0;const chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>PHOTO_LIMIT){await reader.cancel();throw Error("Image too large");}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}validateInitialJpeg(bytes);return bytes;
}
export async function photoKeyFor(env,uid,groupId,pose,deps=defaults){
  if(!POSES.includes(pose))throw Error("Invalid pose");
  const control=await deps.getPrivateDocument(env,initialControlPath(uid));const f=control?.fields||{};
  const ns=f.photoNamespace?.stringValue;
  if(f.groupId?.stringValue!==groupId||f.shareConsent?.booleanValue!==true||typeof ns!=="string"||!/^[0-9a-f-]{36}$/.test(ns))return null;
  return `initial-controls/${ns}/${pose}.jpg`;
}
export async function participantPhoto(env,token,pose,{action,request,consent=false,dependencies=defaults}={}){
  const access=await dependencies.authorize(env,token,{write:action!=="read"});if(!access.ok)return access;
  if(!initialPhotosEnabled(env))return {ok:false,status:503};
  if(!POSES.includes(pose)||!["read","write","remove"].includes(action))return {ok:false,status:400};
  const key=await photoKeyFor(env,access.uid,access.groupId,pose,dependencies);if(!key)return {ok:false,status:409};
  if(action==="read"){const object=await env.PRIVATE_PHOTOS.get(key);return object?{ok:true,body:object.body}:{ok:false,status:404};}
  if(action==="remove"){await env.PRIVATE_PHOTOS.delete(key);return {ok:true};}
  if(consent!==true)return {ok:false,status:400};
  const bytes=await readInitialJpeg(request);
  const still=await dependencies.authorize(env,token,{write:true});
  if(!still.ok||still.uid!==access.uid||still.groupId!==access.groupId)return {ok:false,status:403};
  // One opaque fixed key per approved pose; at most three images per control.
  await env.PRIVATE_PHOTOS.put(key,bytes,{httpMetadata:{contentType:"image/jpeg",cacheControl:"no-store"},customMetadata:{consent:"initial-photo-v1",uploadedAt:new Date().toISOString()}});
  return {ok:true};
}

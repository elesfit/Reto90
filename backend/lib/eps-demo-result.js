// Simulación aislada. Sin grants, sin lectura de posiciones ni cálculo de elegibilidad.
import {authorizeWeeklyProgress} from "./account-service.js";
import {authorizeAdministrator} from "./admin-service.js";
import {dailyEnabled,demoReady} from "./eps-daily.js";
import {getPrivateDocument,commitPrivateWrites,firestoreFields} from "./firestore-rest.js";
import {approvedIn} from "./eps-closing-service.js";

const defaults={authorize:authorizeWeeklyProgress,authorizeAdmin:authorizeAdministrator,getPrivateDocument,commitPrivateWrites,now:Date.now};
const approved={CHAMPION:"champion",ELITE:"elite",TOP_5:"top-05",TRANSFORMATION:"transformation",
  DISCIPLINE:"discipline",RESILIENCE:"resilience",FINISHER:"finisher"};
const path=uid=>"editions/ELESFIT_90/participants/"+uid+"/privateEps/demo-result-v1";
const fail=status=>({ok:false,status});
export async function publishDemo(env,token,input,d=defaults){
  const uid=input?.uid;
  if(!dailyEnabled(env)||!env.EPS_REVIEWER_UID)return fail(404);
  if(await d.authorizeAdmin(env,token)!==env.EPS_REVIEWER_UID)return fail(403);
  if(!demoReady(env,uid,"ene27",d.now()))return fail(404);
  if(input.reviewed!==true||!Object.hasOwn(approved,input.code)||typeof input.code!=="string"||
    !["","certificado","placa","remera"].includes(input.delivery))return fail(400);
  const enrollment=await d.getPrivateDocument(env,"enrollments/ELESFIT_90_"+uid);
  if(!approvedIn(enrollment,"ene27")||enrollment.fields.uid.stringValue!==uid)return fail(403);
  const fields=firestoreFields({uid,groupId:"ene27",code:input.code,delivery:input.delivery,reviewed:true,
    publishedAt:new Date(d.now()),fixture:true,seen:false});
  const result=await d.commitPrivateWrites(env,[{mode:"create",path:path(uid),fields}]);
  return result.committed?{ok:true}:fail(409);
}

export async function ownDemo(env,token,acknowledge=false,d=defaults){
  if(!dailyEnabled(env))return fail(404);
  const access=await d.authorize(env,token);
  if(!access.ok)return access;
  const {uid,groupId,now}=access;
  const empty={ok:true,result:null};
  if(!demoReady(env,uid,groupId,now)||now<Date.parse(access.endAt))return empty;
  const doc=await d.getPrivateDocument(env,path(uid)),f=doc?.fields;
  const code=f?.code?.stringValue;
  if(f?.uid?.stringValue!==uid||f.groupId?.stringValue!==groupId||f.fixture?.booleanValue!==true||
    f.reviewed?.booleanValue!==true||!f.publishedAt?.timestampValue||!Object.hasOwn(approved,code))return empty;
  const seen=f.seen?.booleanValue===true;
  if(acknowledge){
    if(seen)return fail(409);
    const result=await d.commitPrivateWrites(env,[{mode:"update",path:path(uid),updateTime:doc.updateTime,fields:firestoreFields({seen:true})}]);
    return result.committed?{ok:true}:fail(409);
  }
  return {ok:true,result:{fixture:true,published:true,reviewed:true,id:approved[code],delivery:f.delivery?.stringValue,seen}};
}

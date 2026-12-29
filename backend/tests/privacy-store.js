import {firestoreFields} from "../lib/firestore-rest.js";
export const env={FIREBASE_WEB_API_KEY:"fake",FIREBASE_PROJECT_ID:"elesfit-90-staging",ELESFIT_ENVIRONMENT:"staging"};
export const uid="test-user";
export function store(){
  const docs=new Map();
  let rev=0;
  function put(path,values) {
    docs.set(path,{name:path,fields:firestoreFields(values),updateTime:String(++rev)});
  }
  const deps={
    verifyFirebaseIdToken:async()=>({ok:true,uid}),
    deleteAuthUser:async()=>({ok:true}),
    getPrivateDocument:async(_,path)=>docs.get(path)||null,
    listPrivateDocuments:async(_,path)=>({documents:[...docs.values()].filter(d=>d.name.startsWith(path+"/")&&!d.name.slice(path.length+1).includes("/"))}),
    queryPrivateDocuments:async(_,path,{equal})=>({documents:[...docs.values()].filter(d=>d.name.startsWith(path+"/")&&d.fields[equal.field]?.stringValue===equal.value)}),
    async commitPrivateWrites(_,writes){
      for(const w of writes){
        const doc=docs.get(w.path);
        if(w.mode==="create"&&doc||w.updateTime&&doc?.updateTime!==w.updateTime)return {committed:false};
      }
      for(const w of writes){
        if(w.mode==="verify")continue;
        if(w.mode==="delete"){docs.delete(w.path);continue;}
        const fields={...docs.get(w.path)?.fields,...w.fields};
        for(const key of w.deleteFields||[])delete fields[key];
        docs.set(w.path,{name:w.path,fields,updateTime:String(++rev)});
      }
      return {committed:true};
    }
  };
  put("participants/"+uid,{accountStatus:"active",usernameLower:"ficticia"});
  return {docs,put,dependencies:deps};
}

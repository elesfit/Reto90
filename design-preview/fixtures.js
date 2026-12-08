// Standalone visual fixtures. No tokens, Firebase SDK, payments or remote persistence.
const screen=new URLSearchParams(location.search).get("screen")||"services";
const uid="preview-atleta",person={uid},auth={currentUser:["login","register","recover"].includes(screen)?null:person};
let observe=()=>{};
export const initializeApp=()=>({}),getAuth=()=>auth,browserLocalPersistence=null,setPersistence=async()=>{},signInWithCustomToken=async()=>{};
export function onIdTokenChanged(_,fn){observe=fn;fn(auth.currentUser);return ()=>{}}
export async function signOut(){auth.currentUser=null;observe(null)}
export const firebaseConfig={projectId:"elesfit-90-staging"},apiBase="https://api-staging.elesfit.com.ar";
const startAt="2027-02-01T03:00:00.000Z",endAt="2027-05-02T03:00:00.000Z";
const state=({pending:"pending",prelaunch:"prelaunch",history:"read-only"})[screen]||"read-write";
const serverNow=state==="prelaunch"?"2027-01-23T15:00:00Z":state==="read-only"?"2027-05-10T15:00:00Z":"2027-05-01T15:00:00Z";
const baseline={name:"Alex Demo",lugar:"gym",peso:"74",cin:"81",goal:"muscle"};
const ok=async()=>({ok:true,enabled:false}),unavailable=async()=>{throw Error("Acción simulada. No se realizan operaciones reales.")};
export function createAuthClient(){return new Proxy({
 login:async()=>{auth.currentUser=person;observe(person)},register:ok,recover:ok,
 getPlatformAccess:async()=>screen==="carga"?new Promise(()=>{}):screen==="carga-error"?Promise.reject(Error("Sin conexión simulada.")):({ok:true,serverNow,modules:{reto90:{editionId:"ELESFIT_90",groupId:"ene27",state,startAt,endAt},coaching:{state:"development",allowed:false},reto90Editions:[{editionId:"ELESFIT_90_2027_E02",groupId:"jun27",state:"pending",startAt:"2027-06-07T03:00:00.000Z",endAt:"2027-09-05T03:00:00.000Z",mapAvailable:false}]}}),
 getInitialControl:async()=>screen==="welcome"?{enabled:false}:{enabled:true,baseline},getCurrentGoal:async()=>({enabled:true,goal:"muscle"}),getWeeklyProgress:ok,getAssessment:ok,
 getRankingConsent:async()=>({consent:true,displayName:"Alex Demo"}),
 createSandboxOrder:async()=>({state:"pending"}),reconcileSandboxOrder:async()=>({state:"pending"})
},{get:(o,k)=>o[k]||unavailable})}
export function createAdminClient(){return new Proxy({
 listPending:async()=>({items:[{username:"alex_demo",enrollmentId:"demo",createdAt:startAt}],nextPageToken:""}),
 listAudit:async()=>({events:[{action:"Inscripción de muestra",targetUsername:"alex_demo",createdAt:startAt}],nextPageToken:""}),
 getEpsSourceQueue:async()=>({version:"eps-source-review-v1",official:false,candidates:[{category:"training",day:1,verified:false,credit:0}]}),
 getInitialControl:async()=>({baseline}),getRankingReview:async()=>({groupId:"ene27",review:{},window:{elapsedDays:30,plannedWorkouts:12,plannedStepDays:30}}),
 getSandboxPaymentReadiness:async()=>({sellerMatches:false,testAccount:false,applicationVerified:false,webhookConfigured:false})
},{get:(o,k)=>o[k]||unavailable})}

// Capability detection, not OS guessing or a claim of sensor verification.
function isEmbeddedWebView(host) {
  const ua = String(host?.navigator?.userAgent || "");
  return /\bwv\b|; wv\)/i.test(ua) || (/Android/i.test(ua) && /Version\/\d+\.\d+\s+Chrome\//i.test(ua));
}
export function createDevicePlatform(host=globalThis){
  const bridge=host.Capacitor;
  const platform=bridge?.getPlatform?.()??"web";
  const native=platform==="android"||platform==="ios";
  const embeddedWebView=isEmbeddedWebView(host);
  const candidate=platform==="android"&&bridge?.isPluginAvailable?.("StepCounter")===true?bridge.Plugins?.StepCounter:null;
  const counter=candidate&&["prepare","start","stop","getToday"].every(k=>typeof candidate[k]==="function")?candidate:null;
  const google=platform==="android"&&bridge?.isPluginAvailable?.("GoogleAcceso")===true?bridge.Plugins?.GoogleAcceso:null;
  const entrarConGoogle=typeof google?.entrar==="function"?opciones=>google.entrar(opciones):null;
  const avisos=platform==="android"&&bridge?.isPluginAvailable?.("Avisos")===true?bridge.Plugins?.Avisos??null:null;
  const motion=host.DeviceMotionEvent;
  const motionAvailable=typeof motion==="function";
  async function requestMotion(){
    if(!motionAvailable)return "unavailable";
    if(typeof motion.requestPermission!=="function")return "unconfirmed";
    try{return await motion.requestPermission()==="granted"?"granted":"denied";}catch{return "denied";}
  }
  return Object.freeze({platform:native?platform:"web",native,
    steps:Object.freeze({nativeCounter:counter,source:counter?"android-sensor":motionAvailable?"web-motion":null,motionAvailable,requestMotion,
      async prepare(identity){if(counter)return (await counter.prepare(identity))?.prepared===true?"prepared":"unconfirmed";return requestMotion();}}),
    auth:Object.freeze({webGoogleSupported:!native&&!embeddedWebView,nativeGoogleAvailable:!!entrarConGoogle,nativeGoogleSignIn:entrarConGoogle}),
    notifications:Object.freeze({webAvailable:typeof host.Notification!=="undefined"&&!!host.navigator?.serviceWorker,nativeAvailable:!!avisos,plugin:avisos}),
    storage:Object.freeze({persistentStorageAvailable:typeof host.navigator?.storage?.persist==="function"}),
    payments:Object.freeze({nativeStoreAvailable:false})});
}

// Capability detection, not OS guessing or a claim of sensor verification.
export function createDevicePlatform(host=globalThis){
  const bridge=host.Capacitor;
  const platform=bridge?.getPlatform?.()??"web";
  const native=platform==="android"||platform==="ios";
  const candidate=platform==="android"&&bridge?.isPluginAvailable?.("StepCounter")===true?bridge.Plugins?.StepCounter:null;
  const counter=candidate&&["prepare","start","stop","getToday"].every(k=>typeof candidate[k]==="function")?candidate:null;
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
    notifications:Object.freeze({webAvailable:typeof host.Notification!=="undefined"&&!!host.navigator?.serviceWorker,nativeAvailable:false}),
    storage:Object.freeze({persistentStorageAvailable:typeof host.navigator?.storage?.persist==="function"}),
    payments:Object.freeze({nativeStoreAvailable:false})});
}

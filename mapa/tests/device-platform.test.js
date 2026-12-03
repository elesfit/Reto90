import test from 'node:test';
import assert from 'node:assert/strict';
import {createDevicePlatform} from '../device-platform.js';

const bridge=(platform,plugin,available=true)=>({getPlatform:()=>platform,isPluginAvailable:()=>available,Plugins:{StepCounter:plugin}});
const counter={prepare:async()=>({prepared:true}),start(){},stop(){},getToday(){}};
test('desktop without motion advertises no source',async()=>{
  const p=createDevicePlatform({});
  assert.equal(p.platform,'web');assert.equal(p.steps.source,null);
  assert.equal(await p.steps.prepare({}),'unavailable');
  assert.equal(p.payments.nativeStoreAvailable,false);
});
test('iPhone PWA requests motion permission inside user action',async()=>{
  let calls=0;class Motion{static async requestPermission(){calls++;return 'granted';}}
  const p=createDevicePlatform({DeviceMotionEvent:Motion});
  assert.equal(calls,0);assert.equal(p.steps.source,'web-motion');
  assert.equal(await p.steps.prepare({}),'granted');assert.equal(calls,1);
});
test('motion denial and exceptions never report permission granted',async()=>{
  for(const requestPermission of [async()=> 'denied',async()=>{throw Error('denied');}]){
    const Motion=function(){};Motion.requestPermission=requestPermission;
    assert.equal(await createDevicePlatform({DeviceMotionEvent:Motion}).steps.requestMotion(),'denied');
  }
  assert.equal(await createDevicePlatform({DeviceMotionEvent:function(){}}).steps.requestMotion(),'unconfirmed');
});
test('Android uses only the registered complete native bridge',async()=>{
  const p=createDevicePlatform({Capacitor:bridge('android',counter)});
  assert.equal(p.steps.nativeCounter,counter);assert.equal(p.steps.source,'android-sensor');
  assert.equal(await p.steps.prepare({uid:'qa',editionId:'qa'}),'prepared');
  for(const b of [bridge('android',counter,false),bridge('android',{start(){}}),bridge('ios',counter)]){
    assert.equal(createDevicePlatform({Capacitor:b}).steps.nativeCounter,null);
  }
});
test('native prepare must confirm success; iOS stays unimplemented',async()=>{
  const p=createDevicePlatform({Capacitor:bridge('android',{...counter,prepare:async()=>({})})});
  assert.equal(await p.steps.prepare({}),'unconfirmed');
  const ios=createDevicePlatform({Capacitor:bridge('ios',counter),Notification:function(){},navigator:{serviceWorker:{},storage:{persist(){}}}});
  assert.equal(ios.platform,'ios');assert.equal(ios.native,true);assert.equal(ios.steps.source,null);
  assert.equal(ios.notifications.nativeAvailable,false);assert.equal(ios.storage.persistentStorageAvailable,true);
});

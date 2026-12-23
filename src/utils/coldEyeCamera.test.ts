import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyOrderedEyeCamera,createColdEyeCalibration,matchesColdEyeIntent,readPose,shouldCalibrateInitialEye,viewportMapPreset} from './mapPose';
import {MAP3D_CAMERA_PRESETS} from '../data/barclayGeo';

function fakeNative(){
 const writes:string[]=[];
 const state:Record<string,unknown>={};
 const target=new Proxy(state,{set(obj,key,value){writes.push(String(key));obj[String(key)]=value;return true}});
 return {writes,state,map:target as unknown as Parameters<typeof applyOrderedEyeCamera>[0]};
}
function fakeFrames(){
 let id=0;
 const queued=new Map<number,()=>void>(),cancelled=new Set<number>();
 return {queued,cancelled,request:(f:()=>void)=>{queued.set(++id,f);return id},cancel:(n:number)=>{cancelled.add(n)},fire:(n:number)=>{queued.get(n)?.()}};
}

test('cold clean eye only: valid explicit shared camera and route destination retain precedence',()=>{
 assert(shouldCalibrateInitialEye('eye',false,false));
 const shared=readPose('53.47413,-2.24421,44,315,62,125.4');
 assert(shared);
 assert(!shouldCalibrateInitialEye('eye',!!shared,false));
 assert(!shouldCalibrateInitialEye('eye',false,true));
 assert(!shouldCalibrateInitialEye('eye',true,true));
 // An invalid explicit camera is already rejected by the existing URL parser.
 assert(shouldCalibrateInitialEye('eye',!!readPose('0,0,0,0,0,0'),false));
 for(const key of Object.keys(MAP3D_CAMERA_PRESETS) as Array<keyof typeof MAP3D_CAMERA_PRESETS>)
  if(key!=='eye')assert(!shouldCalibrateInitialEye(key,false,false));
});

test('ordered native setters match calibrated trusted Street level exactly at desktop and portrait',()=>{
 const order=['center','heading','range','tilt','roll','fov'];
 const desktop=viewportMapPreset('eye',1360,850),portrait=viewportMapPreset('eye',390,844);
 assert.deepEqual(desktop,portrait);
 for(const preset of [desktop,portrait]){
  const f=fakeNative();applyOrderedEyeCamera(f.map,preset);
  assert.deepEqual(f.writes,order);
  assert.deepEqual(f.state,{center:preset.center,heading:4,range:21,tilt:90,roll:0,fov:65});
 }
});

test('cold correction waits one frame after wrapper defaults then applies exact order once',()=>{
 const f=fakeNative(),t=fakeFrames(),c=createColdEyeCalibration(true),eye=viewportMapPreset('eye',1360,850);
 let calls=0;
 c.schedule(t.request,t.cancel,()=>true,()=>{calls++;applyOrderedEyeCamera(f.map,eye)});
 assert.equal(c.isPending(),true);assert.deepEqual(f.writes,[]);
 // Model wrapper parent passive effect: map defaults use tilt before range.
 Object.assign(f.map,{center:eye.center,heading:eye.heading,tilt:eye.tilt,range:eye.range,roll:eye.roll});
 assert.deepEqual(f.writes,['center','heading','tilt','range','roll']);
 t.fire(1);
 assert.deepEqual(f.writes.slice(5),['center','heading','range','tilt','roll','fov']);
 assert.equal(c.isPending(),false);assert.equal(calls,1);
 t.fire(1); c.schedule(t.request,t.cancel,()=>true,()=>{calls++});
 assert.equal(calls,1);assert.equal(t.queued.size,1);
});

test('explicit restore disabled path does not request a frame or gate telemetry',()=>{
 const t=fakeFrames(),c=createColdEyeCalibration(false);
 c.schedule(t.request,t.cancel,()=>true,()=>{throw Error('must not write')});
 assert.equal(c.isPending(),false);assert.equal(t.queued.size,0);
});

test('trusted user cancellation consumes pending and stale queued callback cannot write',()=>{
 const t=fakeFrames(),c=createColdEyeCalibration(true);let writes=0;
 c.schedule(t.request,t.cancel,()=>true,()=>{writes++});
 c.cancel();
 assert.equal(c.isPending(),false);assert(t.cancelled.has(1));
 t.fire(1);c.schedule(t.request,t.cancel,()=>true,()=>{writes++});
 assert.equal(writes,0);assert.equal(t.queued.size,1);
});

test('cleanup cancels old callback including StrictMode rearm of same pending mount',()=>{
 const t=fakeFrames(),c=createColdEyeCalibration(true);let writes=0;
 const cleanup=c.schedule(t.request,t.cancel,()=>true,()=>{writes++});
 cleanup();assert(t.cancelled.has(1));t.fire(1);assert.equal(writes,0);
 c.schedule(t.request,t.cancel,()=>true,()=>{writes++});
 t.fire(2);t.fire(1);assert.equal(writes,1);assert.equal(c.isPending(),false);
});

test('stale instance, nonce, preset, nav command, motion or route/fly intent rejects correction',()=>{
 const native={};const initial={map3d:native,activePreset:'eye' as const,presetNonce:0,navCommand:null,motionActive:false,selectedLandmark:null,birdsEyeFlyActive:false};
 assert(matchesColdEyeIntent(native,0,initial));
 for(const delta of [
  {map3d:{}}, {activePreset:'street' as const}, {presetNonce:1}, {navCommand:{type:'zoom'}},
  {motionActive:true}, {selectedLandmark:{id:'deansgate'}}, {birdsEyeFlyActive:true}
 ]) assert(!matchesColdEyeIntent(native,0,{...initial,...delta}));
 const t=fakeFrames(),c=createColdEyeCalibration(true);let latest={...initial};let writes=0;
 c.schedule(t.request,t.cancel,()=>matchesColdEyeIntent(native,0,latest),()=>{writes++});
 latest={...initial,map3d:{}};t.fire(1);
 assert.equal(writes,0);assert.equal(c.isPending(),false);
 c.schedule(t.request,t.cancel,()=>true,()=>{writes++});assert.equal(t.queued.size,1);
});

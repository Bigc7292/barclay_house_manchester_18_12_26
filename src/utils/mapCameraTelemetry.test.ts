import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCameraTelemetryQueue,deferPassiveStartupTelemetry} from './mapCameraTelemetry';

const passive={guarded:true,hasNavigation:false,motionActive:false,hasLandmark:false,flyActive:false,presetNonce:0};
test('only passive hidden initial project telemetry defers; every explicit input escapes',()=>{
 assert.equal(deferPassiveStartupTelemetry(passive),true);
 for(const extra of [{guarded:false},{hasNavigation:true},{motionActive:true},{hasLandmark:true},{flyActive:true},{presetNonce:1}]){
  assert.equal(deferPassiveStartupTelemetry({...passive,...extra}),false);
 }
});

function fake(){
 let now=0,next=0;const jobs=new Map<number,{at:number,fn:()=>void}>();
 const historical=new Map<number,()=>void>();
 return {schedule(fn:()=>void,delay:number){const id=++next;jobs.set(id,{at:now+delay,fn});historical.set(id,fn);return id},
 cancel(id:number){jobs.delete(id)},jobs,historical,
 tick(ms:number){const end=now+ms;for(;;){const upcoming=[...jobs].sort((a,b)=>a[1].at-b[1].at)[0];if(!upcoming||upcoming[1].at>end)break;now=upcoming[1].at;jobs.delete(upcoming[0]);upcoming[1].fn()}now=end}
 };
}
test('100 passive initial camera events cause zero telemetry timer/write churn; ready or explicit activity flushes latest pose once',()=>{
 const f=fake();let current=1;const stats:number[]=[],poses:number[]=[];
 const callbacks={schedule:f.schedule,cancel:f.cancel,emitStats:()=>stats.push(current),capturePose:()=>poses.push(current)};
 const q=createCameraTelemetryQueue({...callbacks,deferred:true});
 q.initial(false);for(let i=0;i<100;i++){current++;q.queue();}q.animationEnd();f.tick(1000);
 assert.equal(f.jobs.size,0);assert.deepEqual(stats,[]);assert.deepEqual(poses,[]);
 q.dispose();const resume=createCameraTelemetryQueue({...callbacks,deferred:false});resume.initial(true);
 assert.deepEqual(stats,[101]);assert.deepEqual(poses,[101]);
 current=102;resume.queue();f.tick(119);assert.deepEqual(stats,[101]);
 f.tick(1);assert.deepEqual(stats,[101,102]);f.tick(40);assert.deepEqual(poses,[101,102]);
});
test('normal camera cadence keeps stats throttle and latest pose trailing debounce',()=>{
 const f=fake();let current=0;const stats:number[]=[],poses:number[]=[];
 const q=createCameraTelemetryQueue({deferred:false,schedule:f.schedule,cancel:f.cancel,emitStats:()=>stats.push(current),capturePose:()=>poses.push(current)});
 q.initial(false);assert.deepEqual(stats,[0]);assert.deepEqual(poses,[]);
 current=1;q.queue();f.tick(60);current=2;q.queue();f.tick(60);
 assert.deepEqual(stats,[0,2]);assert.deepEqual(poses,[]);
 f.tick(99);assert.deepEqual(poses,[]);f.tick(1);assert.deepEqual(poses,[2]);
 current=3;q.queue();q.animationEnd();assert.deepEqual(stats,[0,2,3]);f.tick(160);
 assert.deepEqual(stats,[0,2,3,3]);assert.deepEqual(poses,[2,3]);
});
test('disposed native controller cannot publish stale stats or pose even if pending callback was queued',()=>{
 const f=fake();let writes=0;
 const q=createCameraTelemetryQueue({deferred:false,schedule:f.schedule,cancel:f.cancel,emitStats:()=>{writes++},capturePose:()=>{writes++}});
 q.queue();const pending=[...f.historical.values()];q.dispose();
 assert.equal(f.jobs.size,0);pending.forEach(fn=>fn());q.queue();q.initial(true);q.animationEnd();f.tick(999);assert.equal(writes,0);
});
test('viewport preserves initial camera, native ready wiring and stable provider props',()=>{
 const s=readFileSync('src/components/GoogleMap3DSurroundings.tsx','utf8');
 assert.match(s,/const MAP_LIBRARIES=\['maps3d','marker'\]/);
 assert.match(s,/libraries=\{MAP_LIBRARIES\}/);
 assert.match(s,/onError=\{handleProviderError\}/);
 assert.match(s,/const handleProviderError=useCallback/);
 assert.match(s,/guarded:custom&&guardInitialProject&&!projectReady,hasNavigation:navCommand!==null/);
 assert.match(s,/motionActive,hasLandmark:selectedLandmarkId!==null,flyActive:birdsEyeFlyActive,presetNonce/);
 assert.match(s,/queue\.initial\(wasTelemetryDeferred\.current&&!deferStartupTelemetry\)/);
 assert.match(s,/defaultCenter=\{initialCam\.center\}[\s\S]*?defaultRange=\{initialCam\.range\}/);
 assert.match(s,/<NativeBuilding onFailure=\{revert\} onReady=\{markProjectReady\}/);
});

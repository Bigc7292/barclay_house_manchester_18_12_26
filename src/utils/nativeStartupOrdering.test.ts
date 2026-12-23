import assert from 'node:assert/strict';
import test from 'node:test';
import { createNativeStartupGate, nativeSteadyTime, projectSceneReady } from './nativeStartup';

const url='https://example.test/native-v3.glb';
const bytes=22_511_836;
const full={name:url,initiatorType:'xmlhttprequest',responseStatus:200,
  decodedBodySize:bytes,startTime:120,responseEnd:200};

function frames(){
  let handle=0;
  const all=new Map<number,()=>void>();
  const pending=new Map<number,()=>void>();
  return {
    requestFrame(callback:()=>void) {
      handle++;
      all.set(handle,callback);
      pending.set(handle,callback);
      return handle;
    },
    cancelFrame(id:number) {pending.delete(id);},
    pending,
    paint() {
      for(const [id,callback] of [...pending]){
        pending.delete(id);
        callback();
      }
    },
    // Model a callback already queued at cancellation time.
    stale(id:number){all.get(id)?.();},
  };
}

function current(){
  const f=frames();
  let ready=0;
  const g=createNativeStartupGate({
    modelUrl:url,expectedCanonicalBytes:bytes,
    requestFrame:f.requestFrame,cancelFrame:f.cancelFrame,
    onReady:()=>{ready++;},
  });
  g.install(100);
  return {f,g,readReady:()=>ready};
}

// Frozen minimal control flow of pre-fix NativeBuilding's resource observer
// and steady handler, reproducing its order-sensitive behavior offline.
function baselineEventOnly(){
  const f=frames();
  let transfer:typeof full|undefined;
  let revealed=false,ready=0;
  return {
    f,
    resource(entry:typeof full) {
      if(projectSceneReady(entry,url,100,Infinity,bytes))transfer=entry;
    },
    steady(isSteady:boolean,at:number,entries:typeof full[]=[]) {
      if(revealed||!isSteady)return;
      const downloaded=(transfer&&projectSceneReady(transfer,url,100,at,bytes)) ||
        entries.some(entry=>projectSceneReady(entry,url,100,at,bytes));
      if(!downloaded)return;
      revealed=true;
      f.requestFrame(()=>{ready++;});
    },
    readReady:()=>ready,
  };
}

test('late buffered timing: old event-only gate misses the last true event; new gate joins responseEnd and current true without synthesizing a second event',()=>{
  const old=baselineEventOnly(), next=current();
  old.steady(true,240);
  next.g.steady(true,240);
  assert.equal(next.f.pending.size,0);
  // Exact response ended at 200, but its timing entry delivery occurs later.
  old.resource(full);
  next.g.resource(full);
  assert.equal(old.f.pending.size,0);
  assert.equal(next.f.pending.size,1);
  old.f.paint();
  next.f.paint();
  assert.equal(old.readReady(),0);
  assert.equal(next.readReady(),1);
});

test('true followed by false before RAF: old gate reveals; new gate cancels and never lets a stale frame invalidate the newer generation',()=>{
  const old=baselineEventOnly(), next=current();
  old.resource(full);
  next.g.resource(full);
  old.steady(true,240);
  next.g.steady(true,240);
  assert.equal(next.f.pending.size,1);
  const oldId=[...next.f.pending.keys()][0];
  old.steady(false,250);
  next.g.steady(false,250);
  assert.equal(next.f.pending.size,0);
  old.f.paint();
  next.f.stale(oldId);
  assert.equal(old.readReady(),1);
  assert.equal(next.readReady(),0);
  next.g.steady(true,260);
  next.f.stale(oldId);
  assert.equal(next.f.pending.size,1);
  next.f.paint();
  assert.equal(next.readReady(),1);
});

test('no true event, early true, false while observer delayed, and full response after true stay covered',()=>{
  const {f,g,readReady}=current();
  g.resource(full);
  assert.equal(f.pending.size,0);
  g.steady(true,190); // responseEnd 200
  assert.equal(f.pending.size,0);
  g.steady(false,195);
  g.resource({...full,responseEnd:205});
  assert.equal(f.pending.size,0);
  g.steady(true,210);
  assert.equal(f.pending.size,1);
  f.paint();
  assert.equal(readReady(),1);
});

test('only the exact canonical whole current resource can qualify',()=>{
  const {g,f,readReady}=current();
  g.steady(true,240);
  const invalid=[
    {...full,responseStatus:206,decodedBodySize:196608},
    {...full,decodedBodySize:bytes-1},
    {...full,decodedBodySize:bytes+1},
    {...full,name:url+'-wrong'},
    {...full,responseStatus:404},
    {...full,initiatorType:'script'},
    {...full,startTime:90}, // departed native instance, completes after install
    {...full,startTime:90,responseEnd:99},
    {...full,startTime:Infinity},
    {...full,startTime:201},
  ];
  invalid.forEach(x=>g.resource(x));
  assert.equal(f.pending.size,0);
  g.resource({...full,initiatorType:'fetch'}); // valid same-origin native fetch
  assert.equal(f.pending.size,1);
  f.paint();
  assert.equal(readReady(),1);
});

test('current exact cached entry available to true handler works once; redundant deliveries and steady events cannot publish twice',()=>{
  const {g,f,readReady}=current();
  g.steady(true,240,[full]);
  g.resource({...full,responseEnd:250});
  g.resource(full);
  assert.equal(f.pending.size,1);
  f.paint();
  g.resource(full);
  g.steady(true,270,[full]);
  f.paint();
  assert.equal(readReady(),1);
});

test('cleanup invalidates pending/stale native callbacks and rejects old-instance transfer in replacement gate',()=>{
  const old=current();
  old.g.resource(full);
  old.g.steady(true,240);
  const staleId=[...old.f.pending.keys()][0];
  old.g.cancel();
  old.g.resource(full);
  old.g.steady(true,260,[full]);
  old.f.stale(staleId);
  old.f.paint();
  assert.equal(old.readReady(),0);
  const next=current();
  next.g.install(300);
  next.g.steady(true,400,[{...full,responseEnd:350}]);
  assert.equal(next.f.pending.size,0);
  next.g.resource({...full,startTime:310,responseEnd:370});
  next.f.paint();
  assert.equal(next.readReady(),1);
});

test('late or invalid true before install and false with cached entries cannot reveal',()=>{
  const {g,f,readReady}=current();
  g.steady(true,90,[full]);
  g.steady(true,NaN,[full]);
  g.steady(false,250,[full]);
  f.paint();
  assert.equal(readReady(),0);
});

test('legacy fallback still accepts the preceding legacy full XHR size semantics, never a range probe',()=>{
  const f=frames();
  let ready=0;
  const g=createNativeStartupGate({
    modelUrl:url,requestFrame:f.requestFrame,cancelFrame:f.cancelFrame,
    onReady:()=>{ready++;},
  });
  g.install(100);
  g.resource({...full,decodedBodySize:131072,responseStatus:206});
  g.steady(true,240);
  assert.equal(f.pending.size,0);
  g.resource({...full,decodedBodySize:20_245_304});
  f.paint();
  assert.equal(ready,1);
});

test('steady event timestamp normalization never substitutes delayed handler time',()=>{
  assert.equal(nativeSteadyTime(240,500,1700000000000),240);
  assert.equal(nativeSteadyTime(1700000000240,500,1700000000000),240);
  for(const stamp of [-1,501,NaN,Infinity,1699999999999]){
    assert.ok(Number.isNaN(nativeSteadyTime(stamp,500,1700000000000)));
  }
  const {g,f,readReady}=current();
  g.resource(full);
  g.steady(true,nativeSteadyTime(190,500,1700000000000));
  f.paint();
  assert.equal(readReady(),0);
});

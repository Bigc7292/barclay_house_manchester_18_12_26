import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildingCompileRequested,scheduleBuildingCompile,type CompileClock,type CompileOutcome} from './buildingCompile';
function fake(){
  let i=0;
  const frames=new Map<number,()=>void>(), timers=new Map<number,()=>void>();
  const clock:CompileClock={
    request:cb=>{const k=++i;frames.set(k,cb);return k;},
    cancel:k=>{frames.delete(k);},
    timeout:(cb)=>{const k=++i;timers.set(k,cb);return k as unknown as ReturnType<typeof setTimeout>},
    clear:k=>{timers.delete(k as unknown as number);},
  };
  function run(q:Map<number,()=>void>){
    for(const [k,cb] of [...q]){if(q.delete(k))cb();}
  }
  return {clock,frames,timers,frame:()=>run(frames),expire:()=>run(timers)};
}
test('default compile is limited to eligible desktop; explicit disable and canonicalOriginal fail closed',()=>{
  const desktop={memoryGiB:8,width:1360,coarse:false,saveData:false,visible:true};
  for(const query of ['','?buildingCompile=1'])assert.equal(buildingCompileRequested(query,desktop),true);
  for(const query of ['?buildingCompile=0','?buildingCompile=bad','?buildingCompile=1&buildingCompile=1','?buildingCompile=1&canonicalOriginal=1']){
    assert.equal(buildingCompileRequested(query,desktop),false);
  }
  for(const x of [{width:899},{memoryGiB:4},{memoryGiB:undefined},{coarse:true},{saveData:true},{visible:false}]){
    assert.equal(buildingCompileRequested('',{...desktop,...x}),false);
  }
});
test('first submission is not authorized by an async compile until it settles, once',async()=>{
  const f=fake(),a=new AbortController(),outcomes:CompileOutcome[]=[];
  let begin=0,compiled=0,resolve!:()=>void;
  const complete=new Promise<void>(r=>{resolve=r;});
  scheduleBuildingCompile({clock:f.clock,signal:a.signal,begin:()=>{begin++;},finish:r=>{outcomes.push(r);},compile:()=>{compiled++;return complete;}});
  f.frame();assert.equal(compiled,0);
  f.frame();assert.equal(compiled,1);assert.equal(begin,1);assert.deepEqual(outcomes,[]);
  resolve();await complete;await Promise.resolve();
  assert.deepEqual(outcomes,['compiled']);assert.equal(f.timers.size,0);f.expire();
  assert.deepEqual(outcomes,['compiled']);
});
test('rapid departure cancels pending start; departed old compile cannot submit after a new route takes over',async()=>{
  const from=fake(),a=new AbortController(),outcomes:CompileOutcome[]=[];
  let started=0,resolve!:()=>void;
  const complete=new Promise<void>(r=>{resolve=r;});
  const candidate={clock:from.clock,signal:a.signal,begin:()=>{started++;},finish:(r:CompileOutcome)=>{outcomes.push(r);},compile:()=>complete};
  scheduleBuildingCompile(candidate);
  from.frame();a.abort();from.frame();assert.equal(started,0);
  const next=new AbortController();scheduleBuildingCompile({...candidate,signal:next.signal});
  from.frame();from.frame();assert.equal(started,1);assert.equal(from.timers.size,1);
  next.abort();resolve();await complete;await Promise.resolve();from.expire();
  assert.deepEqual(outcomes,[]);assert.equal(from.frames.size,0);assert.equal(from.timers.size,0);
});
test('timeout and rejection each fall back exactly once, never restart compile',async()=>{
  const f=fake(),outcomes:CompileOutcome[]=[];
  let resolved!:()=>void,calls=0;
  const complete=new Promise<void>(r=>{resolved=r;});
  const x={clock:f.clock,signal:new AbortController().signal,begin:()=>{},finish:(r:CompileOutcome)=>{outcomes.push(r);},compile:()=>{calls++;return complete;}};
  scheduleBuildingCompile(x);f.frame();f.frame();f.expire();
  assert.deepEqual(outcomes,['timeout']);assert.equal(calls,1);
  resolved();await complete;await Promise.resolve();assert.deepEqual(outcomes,['timeout']);
  scheduleBuildingCompile({...x,compile:()=>{calls++;throw Error('unavailable');}});f.frame();f.frame();
  assert.deepEqual(outcomes,['timeout','rejected']);assert.equal(f.timers.size,0);assert.equal(calls,2);
});

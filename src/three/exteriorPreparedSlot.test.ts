import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildingPreparedRequested,canRetainPrepared,createOwnedSceneSlot,type CacheClock} from './exteriorPreparedSlot';

function fixture(){
  let now=0,seq=0;
  const pending=new Map<number,{at:number;run:()=>void}>();
  const clock:CacheClock={
    now:()=>now,
    schedule:(run,ms)=>{const id=++seq;pending.set(id,{at:now+ms,run});return id as unknown as ReturnType<typeof setTimeout>;},
    cancel:id=>{pending.delete(id as unknown as number);},
  };
  const expire=(ms:number)=>{now+=ms;for(const [k,p] of pending)if(p.at<=now){pending.delete(k);p.run();}};
  const disposes:string[]=[];
  return {slot:createOwnedSceneSlot<string>(100,1000,clock),dispose:(value:string)=>disposes.push(value),disposes,pending,expire};
}
test('single-owner Building payload is transferred once, with no timer disposing an active borrow',()=>{
  const f=fixture();
  assert.equal(f.slot.put('verified','model',500,f.dispose),true);
  assert.equal(f.slot.take('verified'),'model');
  assert.equal(f.slot.take('verified'),undefined);
  assert.equal(f.pending.size,0);
  f.expire(300);
  assert.deepEqual(f.disposes,[]);
  assert.equal(f.slot.put('verified','model',500,f.dispose),true);
  f.expire(101);
  assert.equal(f.slot.take('verified'),undefined);
  assert.deepEqual(f.disposes,['model']);
});
test('replacement, mismatched keys and explicit unmount teardown dispose precisely once',()=>{
  const f=fixture();
  const put=(k:string,v:string)=>f.slot.put(k,v,500,f.dispose);
  put('first','a');put('second','b');
  assert.deepEqual(f.disposes,['a']);
  assert.equal(f.slot.take('wrong hash'),undefined);
  assert.deepEqual(f.disposes,['a','b']);
  put('third','c');f.slot.clear();f.slot.clear();f.expire(100);
  assert.deepEqual(f.disposes,['a','b','c']);
  assert.equal(f.pending.size,0);
});
test('uncacheable payload stays with caller, cannot evict the retained verified payload',()=>{
  const f=fixture();
  assert.ok(f.slot.put('good-sha','retained',500,f.dispose));
  for(const bytes of [0,-1,1001,NaN,Infinity]){
    assert.equal(f.slot.put('bad','caller owns me',bytes,f.dispose),false);
  }
  assert.equal(f.slot.take('good-sha'),'retained');
  assert.deepEqual(f.disposes,[]);
});
test('opt-in desktop, not low memory, mobile, normal mode, or rollback',()=>{
  const eligible={memoryGiB:8,width:1440,coarse:false,saveData:false,visible:true};
  assert.ok(buildingPreparedRequested('?buildingResume=1',eligible));
  for(const search of ['', '?buildingResume=0','?buildingResume=1&buildingResume=1','?canonicalOriginal=1&buildingResume=1']){
    assert.equal(buildingPreparedRequested(search,eligible),false);
  }
  for(const override of [{width:899},{coarse:true},{memoryGiB:undefined},{memoryGiB:4},{saveData:true},{visible:false}]){
    assert.equal(buildingPreparedRequested('?buildingResume=1',{...eligible,...override}),false);
  }
});


test('invalid, aborted, not-yet-rendered or context-lost scenes cannot become the prepared payload',()=>{
  const good={configured:true,verified:true,drawn:true,contextLost:false,aborted:false};
  assert.equal(canRetainPrepared(good),true);
  for(const bad of [{configured:false},{verified:false},{drawn:false},{contextLost:true},{aborted:true}]) {
    assert.equal(canRetainPrepared({...good,...bad}),false);
  }
});

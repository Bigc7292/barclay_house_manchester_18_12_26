import test from 'node:test';
import assert from 'node:assert/strict';
import { startMapZoomPress, isMapZoomKeyboardClick } from './mapZoomPress';

test('accepted zoom in gets a discrete step before timer or any renderer RAF', () => {
  const steps:number[]=[], holds:number[]=[];let timer:()=>void=()=>{};
  assert.equal(startMapZoomPress(-1.15,()=>true,v=>steps.push(v),cb=>timer=cb,v=>holds.push(v)),true);
  assert.deepEqual(steps,[.86]);assert.deepEqual(holds,[]);
  timer();assert.deepEqual(steps,[.86]);assert.deepEqual(holds,[-1.15]);
});
test('release/cancel after first step but before delayed hold cannot lose step or activate stale hold', () => {
  let owns=true,timer:()=>void=()=>{};const steps:number[]=[],holds:number[]=[];
  startMapZoomPress(1.15,()=>owns,v=>steps.push(v),cb=>timer=cb,v=>holds.push(v));
  owns=false;timer();assert.deepEqual(steps,[1.16]);assert.deepEqual(holds,[]);
});
test('unowned or invalid rate is a no-op',()=>{
  for(const [rate,owns] of [[0,true],[Infinity,true],[1.15,false]] as const){
    const fail=()=>assert.fail('unexpected dispatch or timer');assert.equal(startMapZoomPress(rate,()=>owns,fail,fail,fail),false);
  }
});
test('keyboard or assistive click emits one fallback, pointer click does not duplicate',()=>{
  assert.equal(isMapZoomKeyboardClick(0),true);assert.equal(isMapZoomKeyboardClick(0,''),true);
  for(const pointer of ['touch','mouse','pen'])assert.equal(isMapZoomKeyboardClick(0,pointer),false);
  assert.equal(isMapZoomKeyboardClick(1),false);
});

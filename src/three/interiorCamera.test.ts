import test from 'node:test';
import assert from 'node:assert/strict';
import {overviewScale, wheelFov} from './interiorCamera';

test('portrait framing fits full floor and units without moving walk cameras',()=>{
  for (const aspect of [0.4,0.51,0.75,1.6]) {
    assert.ok(overviewScale('lgf_all',aspect)*23.8 <= 90);
    assert.ok(overviewScale('lgf_all',aspect)*aspect >= 1.26);
    for (const room of ['g11_lounge','g12_lounge','g13_lounge','i_living'])
      assert.equal(overviewScale(room,aspect),1);
    for (const plan of ['g11_overview','g12_overview','g13_overview','interior'])
      assert.ok(overviewScale(plan,aspect)*aspect >= 0.97-1e-9);
  }
});
test('trackpad zoom respects small deltas and is reversible within limits',()=>{
  const wheel=(deltaY:number)=>({deltaY,deltaMode:0,ctrlKey:true});
  const next=wheelFov(70,wheel(-1));
  assert.ok(next>69 && next<70);
  assert.ok(Math.abs(wheelFov(next,wheel(1))-70)<1e-8);
  assert.equal(wheelFov(31,wheel(-500)),30);
  assert.equal(wheelFov(94,wheel(500)),95);
});

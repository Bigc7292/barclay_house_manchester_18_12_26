import test from 'node:test';
import assert from 'node:assert/strict';
import {overviewScale, stepInteriorZoom, walkLookAngles, wheelFov, walkPinchFov } from './interiorCamera';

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

test('interior zoom is reversible and remains inside lens or orbit limits',()=>{
  assert.equal(stepInteriorZoom(60, true, 30, 95),50.4);
  assert.ok(Math.abs(stepInteriorZoom(stepInteriorZoom(60,true,30,95),false,30,95)-60)<0.01);
  assert.equal(stepInteriorZoom(30,true,30,95),30);
  assert.equal(stepInteriorZoom(120,false,2,90),90);
});
test('walk look turns towards right/down drag and clamps pitch',()=>{
  const turn=walkLookAngles(0,0,100,30,70);
  assert.ok(turn.yaw<0 && turn.pitch<0);
  assert.equal(walkLookAngles(0,0,0,5000,70).pitch,-1.32);
});

test('walk pinch responds immediately when reversing at either zoom bound', () => {
  const near = walkPinchFov(70, 60, 250);
  assert.equal(near, 30);
  assert.ok(walkPinchFov(near, 250, 230) > near);
  const far = walkPinchFov(70, 200, 30);
  assert.equal(far, 95);
  assert.ok(walkPinchFov(far, 30, 34) < far);
});
test('walk pinch ignores collapsed or invalid contact spans and round-trips ordinary zoom', () => {
  assert.equal(walkPinchFov(70, 8, 50), 70);
  assert.equal(walkPinchFov(70, 50, 0), 70);
  assert.equal(walkPinchFov(70, NaN, 80), 70);
  const closer = walkPinchFov(70, 100, 125);
  assert.ok(closer < 70);
  assert.ok(Math.abs(walkPinchFov(closer, 125, 100) - 70) < .00001);
});

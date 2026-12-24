import {test} from 'node:test';
import assert from 'node:assert/strict';
import {keyboardMotion,pedestrianMotion,walkEye,zeroMotion,pedestrianReviewRequested} from './mapPedestrian';
const eye={lat:53.4741,lng:-2.2443,altitude:33.877};
const dist=(e:typeof eye)=>Math.hypot((e.lat-eye.lat)*111320,(e.lng-eye.lng)*111320*Math.cos(eye.lat*Math.PI/180));
test('pedestrian release defaults, explicit rollback and malformed override',()=>{for(const q of ['', '?space=map3d','?mapPedestrianReview=1'])assert.equal(pedestrianReviewRequested(q),true);for(const q of ['?mapPedestrianReview=0','?mapPedestrianReview=%31','?mapPedestrianReview=1&mapPedestrianReview=1'])assert.equal(pedestrianReviewRequested(q),false);});
test('forward, strafe, reverse at a fixed eye altitude',()=>{
  for(const heading of [0,45,90,180,270]){
    const moved=walkEye(eye,heading,1,0,.05),side=walkEye(eye,heading,0,1,.05);
    assert.equal(moved.altitude,eye.altitude);assert.ok(Math.abs(dist(moved)-.085)<1e-7);
    assert.ok(Math.abs(dist(side)-.085)<1e-7);
    const reversed=walkEye(moved,heading,-1,0,.05);
    assert.ok(Math.abs(reversed.lat-eye.lat)<1e-10);assert.ok(Math.abs(reversed.lng-eye.lng)<1e-10);
  }
});
test('diagonal and after a stalled frame do not speed up',()=>{
  assert.ok(Math.abs(dist(walkEye(eye,0,1,1,100))-.136)<1e-7);
  assert.deepEqual(walkEye(eye,0,1,1,-1),eye);
});
test('opposing key cancellation, keyboard + pad bounded, key release neutral',()=>{
  assert.deepEqual(keyboardMotion(new Set(['KeyW','KeyS'])),zeroMotion());
  const combined=pedestrianMotion({...zeroMotion(),panForward:1},keyboardMotion(new Set(['KeyD','ArrowRight'])));
  assert.ok(Math.abs(Math.hypot(combined.panForward,combined.panRight)-1)<1e-10);
  assert.equal(combined.dHeading,95);
  assert.deepEqual(keyboardMotion(new Set()),zeroMotion());
});

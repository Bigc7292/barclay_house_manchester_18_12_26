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
import {pedestrianCameraFromTarget,pedestrianTargetFromCamera,stepPedestrianCamera,pedestrianSharePose} from './mapPedestrian';
test('fixed eye keeps the exact calibrated altitude and coordinates through a 360-degree turn and tilt',()=>{
 const original=pedestrianCameraFromTarget({center:{lat:53.474103,lng:-2.24428,altitude:33.877},heading:4,tilt:90,range:21});
 let camera=original;
 for(let i=0;i<120;i++){
   camera=stepPedestrianCamera(camera,{...zeroMotion(),dHeading:95,dTilt:i<60?-46:46},.05);
   assert.deepEqual(camera.eye,original.eye);
   const target=pedestrianTargetFromCamera(camera), round=pedestrianCameraFromTarget(target);
   for(const key of ['lat','lng','altitude'] as const)assert.ok(Math.abs(round.eye[key]-original.eye[key])<1e-10);
 }
 assert.notEqual(camera.heading,original.heading);
 const s=pedestrianSharePose(camera).split(',').map(Number);
 assert.equal(s.length,6);assert.equal(s[3],Number(camera.heading.toFixed(7)));
 assert.notEqual(s[1],-2.24428);
});
test('mixed walking and look update one commanded camera, no altitude feedback and accurate share target',()=>{
 const start=pedestrianCameraFromTarget({center:{lat:53.474103,lng:-2.24428,altitude:33.877},heading:4,tilt:90,range:21});
 const moved=stepPedestrianCamera(start,{...zeroMotion(),panRight:1,dHeading:95},.08);
 assert.equal(moved.eye.altitude,start.eye.altitude);
 assert.ok(moved.eye.lng>start.eye.lng);assert.ok(moved.heading>start.heading);
 assert.deepEqual(stepPedestrianCamera(moved,zeroMotion(),.05),moved);
 assert.notEqual(pedestrianSharePose(moved),pedestrianSharePose(start));
});

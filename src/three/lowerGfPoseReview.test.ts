import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { poseReviewRequested, createLowerGfPoseReview } from './lowerGfPoseReview';
test('exact DEV loopback double opt-in only, no production or duplicates',()=>{
  const s='?lgfLightTrace=1&lgfPoseTrace=1';
  assert.equal(poseReviewRequested(true,'127.0.0.1',s),true);assert.equal(poseReviewRequested(false,'127.0.0.1',s),false);assert.equal(poseReviewRequested(true,'example.com',s),false);assert.equal(poseReviewRequested(true,'localhost','?lgfLightTrace=1'),false);assert.equal(poseReviewRequested(true,'localhost',s+'&lgfPoseTrace=1'),false);
});
test('bounded returned pose records are read-only snapshots, no camera or target mutation',()=>{
  const c=new PerspectiveCamera(),target=new Vector3(1,2,3),r=createLowerGfPoseReview();c.position.set(4,5,6);c.updateMatrixWorld();const original=c.matrixWorld.elements.slice();
  assert.equal(r.latest(),null);for(let i=0;i<140;i++)r.record(c,target,false,false,'g13_lounge',i);
  const snap=r.snapshot();assert.equal(snap.rows.length,128);assert.equal(snap.seq,140);assert.equal(snap.rows[0].seq,13);assert.deepEqual(c.matrixWorld.elements,original);assert.deepEqual(target.toArray(),[1,2,3]);assert.deepEqual(r.latest()?.position,[4,5,6]);c.position.x=10;assert.deepEqual(r.latest()?.position,[4,5,6]);
});

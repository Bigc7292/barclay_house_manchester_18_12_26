import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, PerspectiveCamera, Spherical, Vector3 } from 'three';
import { buildingTiltMaxPolar, buildingTiltRequested, constrainBuildingTilt, validTiltBounds } from './buildingTilt';
import { views } from '../data/buildingViews';

// Conservatively rounded exact raw position union after source origin shift.
const bounds=new Box3(new Vector3(-20,-.5,-17.445),new Vector3(19.419,23.931,17.335));
describe('standalone general Building tilt',()=>{
  it('defaults only to canonical verified route; explicit zero/invalid/duplicate rollback',()=>{
    assert.equal(buildingTiltRequested(''),true);
    assert.equal(buildingTiltRequested('?buildingTilt=1'),true);
    for(const q of ['?buildingTilt=0','?buildingTilt=','?buildingTilt=true','?buildingTilt=1&buildingTilt=1','?buildingTilt=0&buildingTilt=1','?canonicalOriginal=1','?canonicalOriginal=0&buildingTilt=1'])assert.equal(buildingTiltRequested(q),false);
    assert.equal(validTiltBounds(bounds),true);
    assert.equal(validTiltBounds(new Box3()),false);
    assert.equal(validTiltBounds(new Box3(new Vector3(-1000,-1000,-1000),new Vector3(1000,1000,1000))),false);
  });
  it('keeps actual original preset placement and all old above-horizon zoom unchanged',()=>{
    const c=new PerspectiveCamera(36,1,.2,500);
    for(const aspect of [.46,1.7,2.16]){
      for(const k of ['front','building','roof','canal'] as const){
        const v=views[k],t=new Vector3().fromArray(v.target);
        c.position.fromArray(v.eye).sub(t).multiplyScalar(Math.max(1,1.06/aspect)).add(t);
        const p=c.position.clone();constrainBuildingTilt(c,t,bounds);assert.deepEqual(c.position.toArray(),p.toArray());
        c.position.copy(t).add(new Vector3(0,2,Math.sqrt(45)));
        const inside=c.position.clone();constrainBuildingTilt(c,t,bounds);assert.deepEqual(c.position.toArray(),inside.toArray());
      }
    }
  });
  it('clamps newly enabled downward eye to safe floor and stays outside raw mesh including near-plane corners',()=>{
    const c=new PerspectiveCamera(36,1,.2,500);
    for(const aspect of [.35,.46,1,1.7,3]){
      c.aspect=aspect;c.updateProjectionMatrix();
      for(const target of [new Vector3(0,9,0),new Vector3(0,10,15),new Vector3(0,10,0),new Vector3(0,4,-11)]){
        const t0=target.clone();
        for(const radius of [7,12,24,74,100,240])for(const phi of [Math.PI/2+.001,1.8,buildingTiltMaxPolar])for(let i=0;i<24;i++){
          const theta=i*Math.PI/12-Math.PI;
          c.position.copy(target).add(new Vector3().setFromSpherical(new Spherical(radius,phi,theta)));
          constrainBuildingTilt(c,target,bounds);c.updateMatrixWorld(true);
          assert.ok(c.position.y>=.65-1e-8);assert.ok(!bounds.containsPoint(c.position));
          const d=c.position.distanceTo(target);assert.ok(d>=7-1e-8&&d<=240+1e-8);
          assert.deepEqual(target.toArray(),t0.toArray());
          for(const x of [-1,1])for(const y of [-1,1]){
            const near=new Vector3(x,y,-1).unproject(c);
            assert.ok(!bounds.containsPoint(near));assert.ok(near.y>-.48);
          }
        }
      }
    }
  });
  it('permits real low-eye upward view at existing Front radius and reverses safely',()=>{
    const c=new PerspectiveCamera(36,1,.2,500),t=new Vector3(0,10,15);
    c.position.copy(t).add(new Vector3().setFromSpherical(new Spherical(74,buildingTiltMaxPolar,0)));
    constrainBuildingTilt(c,t,bounds);assert.ok(c.position.y<t.y);assert.ok(c.position.y>=.65-1e-8);assert.ok(Math.abs(c.position.distanceTo(t)-74)<1e-8);
    c.position.copy(t).add(new Vector3().setFromSpherical(new Spherical(74,1.3,0)));
    const reverse=c.position.clone();constrainBuildingTilt(c,t,bounds);assert.deepEqual(c.position.toArray(),reverse.toArray());
  });
});

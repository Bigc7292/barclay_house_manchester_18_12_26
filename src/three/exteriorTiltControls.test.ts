import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { explicitTiltRequested, shouldResetExteriorViewport, stepExteriorLook } from './exteriorTiltControls';
import { buildingTiltMaxPolar, constrainBuildingTilt } from './buildingTilt';
import { configureEntranceOrbit, constrainEntrancePose } from './entranceOrbit';

const bounds = new Box3(new Vector3(-20,-.5,-17.445),new Vector3(19.419,23.931,17.335));
describe('standalone explicit Look up / Look down controls',()=>{
  it('uses separate rollback, rejects malformed and original model route',()=>{
    assert.equal(explicitTiltRequested(''),true);
    assert.equal(explicitTiltRequested('?tiltControls=1'),true);
    for(const s of ['?tiltControls=0','?tiltControls=','?tiltControls=true','?tiltControls=1&tiltControls=1','?tiltControls=1&tiltControls=0','?canonicalOriginal=1','?canonicalOriginal=0&tiltControls=1'])assert.equal(explicitTiltRequested(s),false);
  });
  it('only initial or orientation-changing viewport resize resets',()=>{
    assert.equal(shouldResetExteriorViewport(null,true),true);
    assert.equal(shouldResetExteriorViewport(true,true),false);
    assert.equal(shouldResetExteriorViewport(false,false),false);
    assert.equal(shouldResetExteriorViewport(true,false),true);
    assert.equal(shouldResetExteriorViewport(false,true),true);
  });
  it('ordered explicit steps use existing OrbitControls target, zoom and floor constraint',()=>{
    const camera=new PerspectiveCamera(36,.46,.2,500),controls=new OrbitControls(camera);
    controls.maxPolarAngle=buildingTiltMaxPolar;controls.minDistance=7;controls.maxDistance=240;
    controls.target.set(0,10,15);camera.position.set(0,10,45);camera.lookAt(controls.target);controls.update();
    const target=controls.target.clone(),radius=camera.position.distanceTo(target);
    const step=(direction:'up'|'down')=>{const result=stepExteriorLook(camera,controls.target,direction,controls.minPolarAngle,controls.maxPolarAngle,()=>constrainBuildingTilt(camera,controls.target,bounds),bounds);controls.update();return result};
    assert.equal(step('up'),'moved');assert.ok(camera.position.y<6);assert.ok(Math.abs(camera.position.distanceTo(target)-radius)<1e-8);
    for(let i=0;i<7;i++)step('up');
    assert.ok(Math.abs(camera.position.y-.65)<1e-7);const bottom=camera.position.clone();
    assert.equal(step('up'),'limit');assert.ok(camera.position.distanceTo(bottom)<1e-7);
    assert.equal(step('down'),'moved');assert.ok(camera.position.y>bottom.y);
    assert.ok(controls.target.distanceTo(target)<1e-8);
    // A same-orientation resize updates projection; retained orbit remains exact.
    const before=camera.position.clone();camera.aspect=.52;camera.updateProjectionMatrix();controls.update();
    assert.ok(camera.position.distanceTo(before)<1e-7);
  });
  it('Entrance action stays within original protected bounds and leaves target/radius unchanged',()=>{
    const camera=new PerspectiveCamera(36,.46,.2,500),controls=new OrbitControls(camera);
    configureEntranceOrbit(controls,'entrance',true);
    controls.target.set(-.3,2.9,15);camera.position.set(-.3,2.9,20);controls.update();
    const target=controls.target.clone();
    for(let i=0;i<10;i++)stepExteriorLook(camera,controls.target,'up',controls.minPolarAngle,controls.maxPolarAngle,()=>constrainEntrancePose(camera,controls.target));
    assert.ok(camera.position.y>=.65-1e-7);assert.ok(camera.position.z>=18);
    assert.ok(controls.target.distanceTo(target)<1e-8);
    assert.equal(stepExteriorLook(camera,controls.target,'down',controls.minPolarAngle,controls.maxPolarAngle,()=>constrainEntrancePose(camera,controls.target)),'moved');
  });
  it('prevents explicit above-target action entering padded geometry and restores previous pose',()=>{
    const c=new PerspectiveCamera(36,1,.2,500),target=new Vector3(0,10,0);
    c.position.set(0,26,0);const before=c.position.clone();
    // Start just above roof, use a deliberately tall small box to catch step.
    const b=new Box3(new Vector3(-20,-.5,-20),new Vector3(20,25.9,20));
    assert.equal(stepExteriorLook(c,target,'up',0,buildingTiltMaxPolar,()=>{},b),'limit');
    assert.deepEqual(c.position.toArray(),before.toArray());
  });
});

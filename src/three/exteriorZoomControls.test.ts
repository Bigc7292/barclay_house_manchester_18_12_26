import { describe,it } from 'node:test';
import assert from 'node:assert/strict';
import { Box3,PerspectiveCamera,Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCanvasDoubleTap,explicitZoomRequested,stepExteriorZoom } from './exteriorZoomControls';
import { constrainBuildingTilt,buildingTiltMaxPolar } from './buildingTilt';
import { configureEntranceOrbit,constrainEntrancePose } from './entranceOrbit';
const bounds=new Box3(new Vector3(-20,-.5,-17.445),new Vector3(19.419,23.931,17.335));
describe('standalone zoom fallback',()=>{
  it('default zoom controls separately roll back on zero/malformed/duplicate/original',()=>{
    assert.equal(explicitZoomRequested(''),true);
    assert.equal(explicitZoomRequested('?zoomControls=1'),true);
    for(const s of ['?zoomControls=0','?zoomControls=', '?zoomControls=true','?zoomControls=1&zoomControls=1','?canonicalOriginal=1','?canonicalOriginal=0&zoomControls=1'])assert.equal(explicitZoomRequested(s),false);
  });
  it('explicit zoom in and reverse retain target, angular pose and original radius limits',()=>{
    const c=new PerspectiveCamera(36,.46,.2,500),o=new OrbitControls(c);
    o.target.set(0,10,15);c.position.set(-6,10,89);o.minDistance=7;o.maxDistance=240;o.maxPolarAngle=buildingTiltMaxPolar;o.update();
    const target=o.target.clone(),radius=c.position.distanceTo(target),dir=c.position.clone().sub(target).normalize();
    const step=(d:'in'|'out')=>{const r=stepExteriorZoom(c,o.target,d,o.minDistance,o.maxDistance,()=>constrainBuildingTilt(c,o.target,bounds),bounds);o.update();return r};
    assert.equal(step('in'),'moved');assert.ok(Math.abs(c.position.distanceTo(target)-radius*.8)<1e-7);
    assert.ok(c.position.clone().sub(target).normalize().distanceTo(dir)<1e-7);assert.ok(o.target.distanceTo(target)<1e-8);
    assert.equal(step('out'),'moved');assert.ok(Math.abs(c.position.distanceTo(target)-radius)<1e-7);
    for(let i=0;i<25;i++)step('out');
    assert.ok(c.position.distanceTo(target)<=240+1e-7);assert.equal(step('out'),'limit');
  });
  it('caps new explicit inside-model zoom at padded boundary and permits reverse',()=>{
    const c=new PerspectiveCamera(36,1,.2,500),t=new Vector3(0,10,0);
    c.position.set(0,10,19);
    const step=(d:'in'|'out')=>stepExteriorZoom(c,t,d,7,240,()=>constrainBuildingTilt(c,t,bounds),bounds);
    assert.equal(step('in'),'moved');assert.ok(c.position.z>bounds.max.z);
    const stopped=c.position.clone();assert.equal(step('in'),'limit');assert.ok(c.position.distanceTo(stopped)<1e-7);
    assert.equal(step('out'),'moved');assert.ok(c.position.z>stopped.z);
    c.position.set(0,10,7);assert.equal(step('out'),'moved');assert.ok(c.position.z>bounds.max.z);
  });
  it('keeps low-eye general pose safe through repeated in and out steps',()=>{
    const c=new PerspectiveCamera(36,.46,.2,500),t=new Vector3(0,10,0);
    c.position.set(0,.65,35);
    for(const d of [...Array(18).fill('in'),...Array(18).fill('out')] as Array<'in'|'out'>){
      stepExteriorZoom(c,t,d,7,240,()=>constrainBuildingTilt(c,t,bounds),bounds);
      assert.ok(c.position.y>=.65-1e-7);assert.ok(c.position.z>bounds.max.z);
      assert.ok(c.position.distanceTo(t)>=7-1e-7&&c.position.distanceTo(t)<=240+1e-7);
      assert.deepEqual(t.toArray(),[0,10,0]);
    }
  });
  it('Entrance retains min5/max240, theta and target; low eye does not fight tilt',()=>{
    const c=new PerspectiveCamera(36,.46,.2,500),o=new OrbitControls(c);
    configureEntranceOrbit(o,'entrance',true);o.target.set(-.3,2.9,15);c.position.set(-.3,.65,20);o.update();
    for(let i=0;i<8;i++)stepExteriorZoom(c,o.target,'in',o.minDistance,o.maxDistance,()=>constrainEntrancePose(c,o.target));
    assert.ok(c.position.y>=.65-1e-7&&c.position.z>=18&&c.position.distanceTo(o.target)>=5-1e-7);
    assert.ok(o.target.distanceTo(new Vector3(-.3,2.9,15))<1e-7);
    assert.equal(stepExteriorZoom(c,o.target,'out',o.minDistance,o.maxDistance,()=>constrainEntrancePose(c,o.target)),'moved');
  });
  it('two short nearby independent touch taps zoom once, no drag/pinch/cancel/slow/remote taps',()=>{
    let n=0;const g=createCanvasDoubleTap(()=>n++);const p=(id:number,t:number,x=100,y=100)=>({id,t,x,y});
    const tap=(id:number,t:number,x=100)=>{g.down(p(id,t,x));g.up(p(id,t+40,x))};
    tap(1,0);tap(2,180);assert.equal(n,1);tap(3,400);assert.equal(n,1);
    g.cancel();g.down(p(1,500));g.move(p(1,520,140));g.up(p(1,560,100));tap(2,650);assert.equal(n,1);
    g.cancel();tap(1,800);g.down(p(2,900));g.down(p(3,910,130));g.up(p(2,940));g.up(p(3,950,130));tap(4,1020);assert.equal(n,1);
    g.cancel();tap(1,1200);g.cancel();tap(2,1400);assert.equal(n,1);
    g.cancel();g.down(p(1,1600));g.up(p(1,1900));tap(2,2000);assert.equal(n,1);
    g.cancel();tap(1,2200);tap(2,2300,150);assert.equal(n,1);
    g.cancel();tap(1,2500);tap(2,3000);assert.equal(n,1);
  });
});

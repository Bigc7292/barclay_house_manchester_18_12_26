import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
const expect=(actual:unknown)=>({toBe:(v:unknown)=>assert.equal(actual,v),toEqual:(v:unknown)=>assert.deepEqual(actual,v),toBeGreaterThan:(v:number)=>assert.ok((actual as number)>v),toBeGreaterThanOrEqual:(v:number)=>assert.ok((actual as number)>=v),toBeLessThan:(v:number)=>assert.ok((actual as number)<v),toBeLessThanOrEqual:(v:number)=>assert.ok((actual as number)<=v)});
import { PerspectiveCamera, Vector3, Spherical, TOUCH, MOUSE } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { configureEntranceOrbit, constrainEntrancePose, entranceOrbitRequested, entranceOrbit as l } from './entranceOrbit';
import { views } from '../data/buildingViews';

describe('standalone Entrance default-on bounded orbit',()=>{
  it('defaults to verified Entrance behavior; rollback and malformed flags fail closed',()=>{
    for(const s of ['?entranceOrbit=0', '?entranceOrbit=', '?entranceOrbit=true', '?entranceOrbit=1&entranceOrbit=1','?entranceOrbit=1&entranceOrbit=0','?canonicalOriginal=1','?canonicalOriginal=0&entranceOrbit=1','?canonicalOriginal=']) expect(entranceOrbitRequested(s)).toBe(false);
    expect(entranceOrbitRequested('?entranceOrbit=1')).toBe(true);
    expect(entranceOrbitRequested('')).toBe(entranceOrbitRequested('?entranceOrbit=1'));
    expect(entranceOrbitRequested('?space=building&preset=entrance')).toBe(true);
  });
  it('enables close tilt/pan in Entrance only; restores ordinary limits and touch defaults',()=>{
    const c=new OrbitControls(new PerspectiveCamera());
    expect(configureEntranceOrbit(c,'entrance',false)).toBe(false);
    expect(c.enablePan).toBe(false);
    expect(configureEntranceOrbit(c,'entrance',true)).toBe(true);
    expect(c.maxPolarAngle).toBeGreaterThan(Math.PI/2);
    expect(c.minDistance).toBe(5);
    expect(c.enablePan).toBe(true);
    expect(c.touches).toEqual({ONE:TOUCH.ROTATE,TWO:TOUCH.DOLLY_PAN});
    expect(c.mouseButtons).toEqual({LEFT:MOUSE.ROTATE,MIDDLE:MOUSE.DOLLY,RIGHT:MOUSE.PAN});
    for(const view of ['front','building','roof','canal'] as const){
      expect(configureEntranceOrbit(c,view,true)).toBe(false);
      expect(c.maxPolarAngle).toBe(Math.PI/2);
      expect(c.minPolarAngle).toBe(0);expect(c.minDistance).toBe(7);
      expect(c.maxDistance).toBe(240);expect(c.enablePan).toBe(false);
      expect(c.minAzimuthAngle).toBe(-Infinity);expect(c.maxAzimuthAngle).toBe(Infinity);
    }
    // No DOM element connected in this source-only test.
  });
  it('default and flag1 use equal Entrance limits and repeated exit restores exact original settings',()=>{
    const snapshot=(c:OrbitControls)=>({
      minPolar:c.minPolarAngle,maxPolar:c.maxPolarAngle,minAzimuth:c.minAzimuthAngle,maxAzimuth:c.maxAzimuthAngle,
      minDistance:c.minDistance,maxDistance:c.maxDistance,pan:c.enablePan,zoom:c.enableZoom,rotate:c.enableRotate,
      mouse:c.mouseButtons,touches:c.touches,damping:c.enableDamping,zoomToCursor:c.zoomToCursor,
    });
    const original=new OrbitControls(new PerspectiveCamera());
    original.maxPolarAngle=Math.PI/2;original.minDistance=7;original.maxDistance=240;original.enablePan=false;
    const active=new OrbitControls(new PerspectiveCamera()),explicit=new OrbitControls(new PerspectiveCamera());
    configureEntranceOrbit(active,'entrance',entranceOrbitRequested(''));
    configureEntranceOrbit(explicit,'entrance',entranceOrbitRequested('?entranceOrbit=1'));
    assert.deepEqual(snapshot(active),snapshot(explicit));
    for(const v of ['building','roof','canal','front','building'] as const){
      configureEntranceOrbit(active,v,false);assert.deepEqual(snapshot(active),snapshot(original));
      configureEntranceOrbit(active,'entrance',true);assert.deepEqual(snapshot(active),snapshot(explicit));
    }
    configureEntranceOrbit(active,'entrance',entranceOrbitRequested('?entranceOrbit=0'));
    assert.deepEqual(snapshot(active),snapshot(original));
  });
  it('bounds arbitrary pan/tilt/dolly and near-plane footprint outside all raw mesh fronts',()=>{
    const camera=new PerspectiveCamera(36,1,.2,500),target=new Vector3();
    for(const aspect of [.35,.46,1,1.7,3]){
      camera.aspect=aspect;camera.updateProjectionMatrix();
      for(const x of [-20,-.3,20])for(const y of [-10,2.9,20])for(const z of [-40,15,40])
      for(const radius of [.01,5,14,240,500])for(const phi of [.001,Math.PI/2,2*Math.PI/3,Math.PI-.001])
      for(const theta of [-Math.PI,-Math.PI/6,0,Math.PI/6,Math.PI]){
        target.set(x,y,z);camera.position.copy(target).add(new Vector3().setFromSpherical(new Spherical(radius,phi,theta)));
        constrainEntrancePose(camera,target);camera.updateMatrixWorld(true);
        expect(camera.position.y).toBeGreaterThanOrEqual(l.minEyeY-1e-8);
        expect(camera.position.z).toBeGreaterThanOrEqual(l.minEyeZ);
        expect(target.z).toBe(15);expect(target.x).toBeGreaterThanOrEqual(-1.5);expect(target.x).toBeLessThanOrEqual(.9);
        expect(camera.position.distanceTo(target)).toBeGreaterThanOrEqual(5-1e-8);
        for(const sx of [-1,1])for(const sy of [-1,1]){
          const corner=new Vector3(sx,sy,-1).unproject(camera);
          expect(corner.z).toBeGreaterThan(17.3345);expect(corner.y).toBeGreaterThan(-.48);
        }
      }
    }
  });
  it('preserves exact existing Entrance pose/portrait radius and permits an upward close look',()=>{
    const c=new PerspectiveCamera(36,1,.2,500),target=new Vector3().fromArray(views.entrance.target);
    for(const aspect of [.46,1.7]){
      c.position.fromArray(views.entrance.eye).sub(target).multiplyScalar(Math.max(1,1.06/aspect)).add(target);
      const original=c.position.clone();constrainEntrancePose(c,target);expect(c.position.distanceTo(original)).toBeLessThan(1e-8);
    }
    c.position.set(-.3,1.0,19.8);constrainEntrancePose(c,target);
    expect(c.position.y).toBeLessThan(target.y);expect(c.position.distanceTo(target)).toBeLessThan(7);
    c.position.set(NaN,2,3);constrainEntrancePose(c,target);expect(c.position.toArray()).toEqual(views.entrance.eye);
  });
});

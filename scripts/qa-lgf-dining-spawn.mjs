// Exact CPU triangle check of the G13 kitchen camera's column through the
// collidable fitted dining table; not a browser, proposed source edit, or survey.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import * as THREE from 'three';
import { LOWER_GF_PRESETS, LOWER_GF_FURNITURE, lowerGfFloorYAt } from '../src/data/lowerGfPlan.ts';
import { MASTER_ASSET_CATALOG } from '../src/data/furnishingManifest.ts';

const slot=LOWER_GF_FURNITURE.find(f=>f.id==='g13_dining'); assert(slot?.collidable);
const spec=MASTER_ASSET_CATALOG.dining_table; assert.equal(spec.fitMode,'exact_box'); assert.equal(spec.anchorMode,'bottom_center');
assert.equal(spec.yawOffsetRad,0); assert.equal(slot.scale,undefined);
const data=fs.readFileSync('public'+spec.url),n=data.readUInt32LE(12),j=JSON.parse(data.subarray(20,20+n));
assert.equal(data.readUInt32LE(0),0x46546c67);assert.equal(data.readUInt32LE(24+n),0x004e4942);
const bin=data.subarray(28+n),node=j.nodes[j.scenes[j.scene??0].nodes[0]],p=j.meshes[node.mesh].primitives[0];
assert.equal(j.extensionsUsed?.length??0,0);assert.equal(j.meshes[node.mesh].primitives.length,1);
assert(!node.translation&&!node.rotation&&!node.scale&&!node.matrix&&p.mode===4);
function accessor(index){const a=j.accessors[index],v=j.bufferViews[a.bufferView],count=a.type==='VEC3'?3:1;
  const width=a.componentType===5126||a.componentType===5125?4:a.componentType===5123?2:1;
  assert(!a.normalized&&!a.sparse&&v.buffer===0);
  const out=a.componentType===5126?new Float32Array(a.count*count):a.componentType===5123?new Uint16Array(a.count*count):a.componentType===5125?new Uint32Array(a.count*count):new Uint8Array(a.count*count);
  const base=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??width*count;
  for(let i=0;i<a.count;i++)for(let k=0;k<count;k++){
    const off=base+i*stride+k*width;out[i*count+k]=a.componentType===5126?bin.readFloatLE(off):a.componentType===5123?bin.readUInt16LE(off):a.componentType===5125?bin.readUInt32LE(off):bin.readUInt8(off);
  }return new THREE.BufferAttribute(out,count);
}
const geo=new THREE.BufferGeometry();geo.setAttribute('position',accessor(p.attributes.POSITION));geo.setIndex(accessor(p.indices));geo.computeBoundingBox();
const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:j.materials[p.material].doubleSided?THREE.DoubleSide:THREE.FrontSide}));
const raw=new THREE.Group();raw.add(mesh);raw.updateMatrixWorld(true);
const sz=new THREE.Box3().setFromObject(raw).getSize(new THREE.Vector3());
raw.scale.set(spec.targetDimsM[0]/sz.x,spec.targetDimsM[1]/sz.y,spec.targetDimsM[2]/sz.z);raw.updateMatrixWorld(true);
const fitted=new THREE.Box3().setFromObject(raw),center=fitted.getCenter(new THREE.Vector3());
raw.position.set(-center.x,-fitted.min.y,-center.z);
const group=new THREE.Group();group.position.fromArray(slot.position);group.rotation.y=slot.rotY;group.add(raw);group.updateMatrixWorld(true);
const world=new THREE.Box3().setFromObject(group),ray=new THREE.Raycaster(),round=n=>Number(n.toFixed(6)),vec=v=>v.toArray().map(round);
function check(name,x,z){const floor=lowerGfFloorYAt(x,z),eye=new THREE.Vector3(x,floor+1.55,z);
  ray.set(eye,new THREE.Vector3(0,-1,0));ray.far=1.55;const hit=ray.intersectObject(mesh,false)[0];
  const horizontal=[];for(const [dx,dz] of [[-.08,0],[.08,0],[0,-.08],[0,.08]]){
    const length=Math.hypot(dx,dz),dir=new THREE.Vector3(dx/length,0,dz/length),hits=[];
    for(const relH of [.38,1.38])for(const side of [-.16,0,.16]){
      ray.set(new THREE.Vector3(x-side*dir.z,floor+relH,z+side*dir.x),dir);ray.far=length+(side===0?.25:.18);
      const h=ray.intersectObject(mesh,false)[0];if(h)hits.push({relH,side,distance:round(h.distance)});
    }horizontal.push({step:[dx,dz],tableOnlyBlocked:hits.length>0,hits});
  }
  return {name,eye:vec(eye),bodyColumnTopSurfaceHit:hit?{distance:round(hit.distance),point:vec(hit.point)}:null,horizontal};
}
const kitchen=LOWER_GF_PRESETS.g13_kitchen,lounge=LOWER_GF_PRESETS.g13_lounge;
console.log(JSON.stringify({scope:'Actual loaded table geometry only; body-column vertical ray is diagnostic, not existing collision implementation',assetBytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex'),triangles:geo.index.count/3,slot:slot.position,rotY:slot.rotY,worldBounds:{min:vec(world.min),max:vec(world.max)},results:[check('frozen-original-g13-kitchen',-6.4,-.4),check('current-g13-kitchen',kitchen.p[0],kitchen.p[2]),check('known-g13-lounge',lounge.p[0],lounge.p[2]),check('review-camera-only-recenter',-5.7,.9)]},null,2));

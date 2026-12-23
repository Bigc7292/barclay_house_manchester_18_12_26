// Read-only, CPU-only reproduction of the actual G13 floor-lamp triangle raycast.
// Run: node --import tsx scripts/qa-lgf-lamp-collision.mjs
// No DOM/WebGL, rendering, Google, image loading, or asset mutations.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as THREE from 'three';
import { LOWER_GF_PRESETS, lowerGfFloorYAt } from '../src/data/lowerGfPlan.ts';
import { LOWER_GF_EXTRA_PLACEMENTS, MASTER_ASSET_CATALOG } from '../src/data/furnishingManifest.ts';

const slot = LOWER_GF_EXTRA_PLACEMENTS.find(p=>p.id==='g13_floor_lamp');
assert(slot?.collidable && slot.assetKey==='floor_lamp');
const spec = MASTER_ASSET_CATALOG[slot.assetKey];
assert.equal(spec.fitMode,'height'); assert.equal(spec.anchorMode,'bottom_center'); assert.equal(spec.yawOffsetRad,0);
assert.equal(slot.scale,undefined); assert.equal(slot.targetDimsOverride,undefined);
const bytes = fs.readFileSync('public'+spec.url);
assert.equal(bytes.readUInt32LE(0),0x46546c67); assert.equal(bytes.readUInt32LE(4),2);
const jsonBytes=bytes.readUInt32LE(12);
const json=JSON.parse(bytes.subarray(20,20+jsonBytes).toString('utf8'));
assert.equal(bytes.readUInt32LE(20+jsonBytes+4),0x004e4942);
assert.equal(json.extensionsRequired?.length??0,0); assert.equal(json.extensionsUsed?.length??0,0);
assert.equal(json.scenes[json.scene??0].nodes.length,1);
const node=json.nodes[json.scenes[json.scene??0].nodes[0]];
assert(node.mesh!==undefined&&!node.translation&&!node.rotation&&!node.scale&&!node.matrix&&!node.children);
const binary=bytes.subarray(20+jsonBytes+8);
const raw=new THREE.Group(); const meshes=[];
function accessor(index){
  const a=json.accessors[index],v=json.bufferViews[a.bufferView];
  assert(!a.sparse&&!a.normalized&&v.buffer===0);
  const comps={SCALAR:1,VEC3:3}[a.type], width={5126:4,5123:2,5125:4,5121:1}[a.componentType];
  assert(comps&&width);
  const out=a.componentType===5126?new Float32Array(a.count*comps):a.componentType===5123?new Uint16Array(a.count*comps):a.componentType===5125?new Uint32Array(a.count*comps):new Uint8Array(a.count*comps);
  const start=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??comps*width;
  for(let i=0;i<a.count;i++)for(let j=0;j<comps;j++){
    const offset=start+i*stride+j*width;
    out[i*comps+j]=a.componentType===5126?binary.readFloatLE(offset):a.componentType===5123?binary.readUInt16LE(offset):a.componentType===5125?binary.readUInt32LE(offset):binary.readUInt8(offset);
  }
  return new THREE.BufferAttribute(out,comps);
}
for(const p of json.meshes[node.mesh].primitives){
  assert.equal(p.mode??4,4); assert.equal(p.extensions,undefined);
  const geometry=new THREE.BufferGeometry(); geometry.setAttribute('position',accessor(p.attributes.POSITION));
  geometry.setIndex(accessor(p.indices)); geometry.computeBoundingBox();
  const material=new THREE.MeshBasicMaterial({side:json.materials[p.material].doubleSided?THREE.DoubleSide:THREE.FrontSide});
  material.name=json.materials[p.material].name;
  const mesh=new THREE.Mesh(geometry,material); mesh.name=material.name; raw.add(mesh); meshes.push(mesh);
}
raw.updateMatrixWorld(true);
const unscaled=new THREE.Box3().setFromObject(raw);
const rawSize=unscaled.getSize(new THREE.Vector3());
const scale=spec.targetDimsM[1]/rawSize.y;
raw.scale.multiplyScalar(scale); raw.updateMatrixWorld(true);
const fitted=new THREE.Box3().setFromObject(raw),center=fitted.getCenter(new THREE.Vector3());
raw.position.set(-center.x,-fitted.min.y,-center.z); // normalizeLoadedScene bottom-center
const group=new THREE.Group(); group.position.fromArray(slot.position); group.rotation.y=slot.rotY; group.add(raw); group.updateMatrixWorld(true);
const round=v=>Number(v.toFixed(6)); const vec=v=>v.toArray().map(round);
const bounds=b=>({min:vec(b.min),max:vec(b.max),center:vec(b.getCenter(new THREE.Vector3()))});
const parts=meshes.map(m=>({material:m.name,bounds:bounds(new THREE.Box3().setFromObject(m)),triangles:m.geometry.index.count/3}));
const shade=parts.find(p=>p.material==='Shade_Linen'); assert(shade);
const raycaster=new THREE.Raycaster();
function collisionRayHits(x,z,dx,dz){
  const len=Math.hypot(dx,dz),dir=new THREE.Vector3(dx/len,0,dz/len),hits=[];
  const floor=lowerGfFloorYAt(x,z);
  for(const relH of [0.38,1.38])for(const side of [-0.16,0,0.16]){
    const origin=new THREE.Vector3(x-side*dir.z,floor+relH,z+side*dir.x);
    raycaster.set(origin,dir); raycaster.far=len+(side===0?0.25:0.18);
    const match=raycaster.intersectObjects(meshes,false)[0];
    if(match)hits.push({relH,side,far:round(raycaster.far),distance:round(match.distance),material:match.object.name,point:vec(match.point)});
  }
  return {step:[dx,dz],blockedByLampAlone:hits.length>0,hits};
}
const preset=LOWER_GF_PRESETS.g13_lounge;
const look=new THREE.Vector3().fromArray(preset.t).sub(new THREE.Vector3().fromArray(preset.p)).normalize();
function at(x,z){
  const eye=lowerGfFloorYAt(x,z)+1.55;
  const camera=new THREE.PerspectiveCamera(preset.f,1360/802,0.03,180);
  camera.position.set(x,eye,z); camera.lookAt(camera.position.clone().add(look)); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
  raycaster.far=2;
  const eyeRays=[];
  for(const xx of [-0.8,-0.5,-0.25,0,0.25,0.5,0.8]){
    raycaster.setFromCamera(new THREE.Vector2(xx,0),camera);
    const hit=raycaster.intersectObjects(meshes,false)[0];
    if(hit)eyeRays.push({ndcX:xx,ndcY:0,distance:round(hit.distance),material:hit.object.name,point:vec(hit.point)});
  }
  return {x,z,eye,shadeCenterXZDistance:round(Math.hypot(x-shade.bounds.center[0],z-shade.bounds.center[2])),
    west:collisionRayHits(x,z,-0.08,0),westSmall:collisionRayHits(x,z,-0.036,0),east:collisionRayHits(x,z,0.08,0),
    north:collisionRayHits(x,z,0,-0.08),south:collisionRayHits(x,z,0,0.08),eyeRays};
}
// The direct trusted touch report gives an exact rounded marker (-9.30,-1.17).
// The live screenshot marker is only an image-based approximate endpoint, not a raw camera pose.
const result={scope:'Lamp geometry only; no full-scene collision, no exact live pose or production change',
  assetBytes:bytes.length,assetSha256:crypto.createHash('sha256').update(bytes).digest('hex'),slot:slot.position,rotY:slot.rotY,targetDims:spec.targetDimsM,
  rawBounds:bounds(unscaled),scale:round(scale),actualFittedSize:vec(fitted.getSize(new THREE.Vector3())),anchorTranslation:vec(raw.position),
  worldBounds:bounds(new THREE.Box3().setFromObject(group)),parts,
  poseSource:{preset:preset.p,target:preset.t,fov:preset.f,actualLocalRoundedMarker:[-9.30,-1.17],liveScreenshotApproxMarker:[-9.30,-1.20],headingVector:vec(look)},
  spawn:at(preset.p[0],preset.p[2]),localEndpoint:at(-9.30,-1.17),approxLiveEndpoint:at(-9.30,-1.20)};
// Check every direct LowerGF room spawn against every fitted floor lamp's shade
// bounding box. This is conservative lamp-only geometry, not whole-scene QA.
const lampSlots=LOWER_GF_EXTRA_PLACEMENTS.filter(p=>p.assetKey==='floor_lamp');
const allShadeBoxes=lampSlots.map(p=>{
  assert.equal(p.scale,undefined); assert.equal(p.targetDimsOverride,undefined);
  const copy=group.clone(true); copy.position.fromArray(p.position); copy.rotation.y=p.rotY; copy.updateMatrixWorld(true);
  const m=copy.getObjectByName('Shade_Linen'); assert(m);
  return {id:p.id,box:new THREE.Box3().setFromObject(m)};
});
result.allDirectPresetLampClearance=Object.values(LOWER_GF_PRESETS).filter(p=>!p.key.endsWith('_overview')&&p.key!=='lgf_all').map(p=>{
  const eye=new THREE.Vector3(p.p[0],lowerGfFloorYAt(p.p[0],p.p[2])+1.55,p.p[2]);
  const nearest=allShadeBoxes.map(l=>({id:l.id,distance:l.box.distanceToPoint(eye),inside:l.box.containsPoint(eye)})).sort((a,b)=>a.distance-b.distance)[0];
  return {preset:p.key,eye:vec(eye),nearestLampShade:nearest.id,eyeToShadeAabbM:round(nearest.distance),insideShadeAabb:nearest.inside};
});
console.log(JSON.stringify(result,null,2));

// Conservative offline spawn audit. No rendering or scene mutation. Reads only GLB JSON
// bounding metadata for existing collidable furnishing slots, and exact wall segments.
// Run: node --import tsx scripts/qa-lgf-preset-bounds.mjs
import fs from 'node:fs';
import * as THREE from 'three';
import { LOWER_GF_PRESETS, LOWER_GF_WALLS, LOWER_GF_FURNITURE, WALL_TYPE_SPECS, lowerGfFloorYAt } from '../src/data/lowerGfPlan.ts';
import { LOWER_GF_CORE_REPLACEMENTS, LOWER_GF_EXTRA_PLACEMENTS, MASTER_ASSET_CATALOG } from '../src/data/furnishingManifest.ts';

const round=n=>Number(n.toFixed(5)); const vec=v=>v.toArray().map(round);
const unit=new THREE.Vector3(1,1,1),zero=new THREE.Vector3();
const yaw=y=>new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),y);
const mat=(pos,rot,scale)=>new THREE.Matrix4().compose(pos,rot,scale);
const box=(lo,hi)=>new THREE.Box3(new THREE.Vector3().fromArray(lo),new THREE.Vector3().fromArray(hi));
const caches=new Map(), unresolved=[];
function readJson(local){
  if(local.toLowerCase().endsWith('.gltf'))return JSON.parse(fs.readFileSync(local,'utf8'));
  const fd=fs.openSync(local,'r');
  try{const h=Buffer.alloc(20);if(fs.readSync(fd,h,0,h.length,0)!==20||h.readUInt32LE(0)!==0x46546c67||h.readUInt32LE(4)!==2)throw Error('Not GLB2');
    const n=h.readUInt32LE(12);if(n>10_000_000)throw Error('JSON too large for bounded audit');
    const raw=Buffer.alloc(n);if(fs.readSync(fd,raw,0,n,20)!==n)throw Error('Short JSON');return JSON.parse(raw.toString('utf8'));
  }finally{fs.closeSync(fd);}
}
function assetParts(url){
  if(caches.has(url))return caches.get(url);
  if(!url?.startsWith('/')||url.startsWith('//')||url.includes('..'))throw Error('Not local model URL');
  const local='public'+url;
  if(!fs.existsSync(local))throw Error('Missing local model');
  const j=readJson(local),parts=[];
  function visit(i,parent){
    const n=j.nodes[i];if(n.skin!==undefined||n.weights)throw Error('Animated/skinned bounds unsupported');
    const t=n.matrix?new THREE.Matrix4().fromArray(n.matrix):mat(new THREE.Vector3().fromArray(n.translation??[0,0,0]),new THREE.Quaternion().fromArray(n.rotation??[0,0,0,1]),new THREE.Vector3().fromArray(n.scale??[1,1,1]));
    const world=parent.clone().multiply(t);
    if(n.mesh!==undefined)for(const p of j.meshes[n.mesh].primitives){
      if(p.targets?.length)throw Error('Morph bounds unsupported');
      const a=j.accessors[p.attributes.POSITION]; if(!a?.min||!a?.max)throw Error('No POSITION bounds');
      parts.push({bounds:box(a.min,a.max),node:world});
    }
    for(const child of n.children??[])visit(child,world);
  }
  for(const i of j.scenes[j.scene??0].nodes??[])visit(i,new THREE.Matrix4());
  if(!parts.length)throw Error('No mesh bounds');
  caches.set(url,parts);return parts;
}
function fittedSlot(place,key){
  const spec=MASTER_ASSET_CATALOG[key];if(spec.renderMode!=='model'||!spec.url)throw Error('Not model asset');
  const parts=assetParts(spec.url),rotation=yaw(spec.yawOffsetRad??0);
  const boundsAt=root=>parts.reduce((out,p)=>out.union(p.bounds.clone().applyMatrix4(root.clone().multiply(p.node))),new THREE.Box3());
  const initial=boundsAt(mat(zero,rotation,unit)),sz=initial.getSize(new THREE.Vector3()),dims=place.targetDimsOverride??spec.targetDimsM;
  if(Math.min(sz.x,sz.y,sz.z)<1e-4)throw Error('Degenerate master bounds');
  const fit=spec.fitMode??'uniform_box';
  const sc=fit==='exact_box'?new THREE.Vector3(dims[0]/sz.x,dims[1]/sz.y,dims[2]/sz.z):new THREE.Vector3().setScalar(fit==='height'?dims[1]/sz.y:Math.min(dims[0]/sz.x,dims[1]/sz.y,dims[2]/sz.z));
  const normalized=boundsAt(mat(zero,rotation,sc)),c=normalized.getCenter(new THREE.Vector3());
  const anchor=spec.anchorMode??'bottom_center';
  const shift=new THREE.Vector3(-c.x,anchor==='top_center'?-normalized.max.y:anchor==='center'?-c.y:-normalized.min.y,anchor==='back_center'?-normalized.min.z:-c.z);
  const slot=mat(new THREE.Vector3().fromArray(place.position),yaw(place.rotY),new THREE.Vector3().fromArray(place.scale??[1,1,1]));
  const root=slot.multiply(mat(shift,rotation,sc));
  return {id:place.id,key,parts:parts.map(p=>p.bounds.clone().applyMatrix4(root.clone().multiply(p.node))),bounds:boundsAt(root)};
}
const places=[];
for(const f of LOWER_GF_FURNITURE.filter(f=>f.collidable)){
  const rule=LOWER_GF_CORE_REPLACEMENTS[f.kind];if(rule)places.push([f,rule.assetKey]);else unresolved.push({id:f.id,kind:f.kind,why:'Procedural collidable, no core model'});
}
for(const extra of LOWER_GF_EXTRA_PLACEMENTS.filter(f=>f.collidable))places.push([extra,extra.assetKey]);
const fitted=[];for(const [p,key] of places){try{fitted.push(fittedSlot(p,key));}catch(e){unresolved.push({id:p.id,key,why:String(e.message??e)});}}
// Exact architectural wall-box containment, matching addWallBox intervals (not glazing, doors, or decor).
function wallContains(w,x,y,z){
  const dx=w.end[0]-w.start[0],dz=w.end[1]-w.start[1],len=Math.hypot(dx,dz),thick=w.thicknessM??WALL_TYPE_SPECS[w.wallType].thicknessMm/1000;
  const along=((x-w.start[0])*dx+(z-w.start[1])*dz)/len,side=(-(x-w.start[0])*dz+(z-w.start[1])*dx)/len;
  if(along<0||along>len||Math.abs(side)>thick/2||y<w.baseY||y>w.topY)return false;
  const op=(w.openings??[]).find(o=>along/len>o.t0&&along/len<o.t1);
  return !(op&&y>op.bottomY&&y<op.topY);
}
const results=[];
const roomPresets=Object.values(LOWER_GF_PRESETS).filter(p=>!p.key.endsWith('_overview')&&p.key!=='lgf_all');
// Camera-only trial point, not a source edit or a measured building dimension.
roomPresets.push({...LOWER_GF_PRESETS.g13_kitchen,key:'review_g13_kitchen_recenter',p:[-5.7,.85,.9]});
roomPresets.push({...LOWER_GF_PRESETS.g13_kitchen,key:'frozen_original_g13_kitchen',p:[-6.4,.85,-.4]});
for(const p of roomPresets){
  const floor=lowerGfFloorYAt(p.p[0],p.p[2]);const eye=new THREE.Vector3(p.p[0],floor+1.55,p.p[2]);
  const positions=[['ankle/knee',new THREE.Vector3(eye.x,floor+.38,eye.z)],['chest',new THREE.Vector3(eye.x,floor+1.38,eye.z)],['eye',eye]];
  const wallHits=[],assetAabbHits=[];
  for(const [name,q] of positions){
    for(const w of LOWER_GF_WALLS)if(wallContains(w,q.x,q.y,q.z))wallHits.push({height:name,wall:w.id});
    for(const f of fitted){if(f.bounds.containsPoint(q))assetAabbHits.push({height:name,id:f.id,key:f.key,insidePrimitiveAabb:f.parts.some(b=>b.containsPoint(q))});}
  }
  const nearestEye=fitted.map(f=>({id:f.id,distanceM:round(f.bounds.distanceToPoint(eye))})).sort((a,b)=>a.distanceM-b.distanceM)[0];
  results.push({preset:p.key,eye:vec(eye),wallHits,assetAabbHits,nearestEyeAssetAabb:nearestEye});
}
console.log(JSON.stringify({scope:'Exact static wall solid intervals; conservative fitted AABB metadata only for collidable model assets; not triangle occupancy, procedural fallback/counter/door collision, or browser QA',fittedSlots:fitted.length,uniqueModels:caches.size,unresolved,results},null,2));

import fs from 'node:fs';
import {Matrix4, Matrix3, Vector3, Quaternion, Ray, Box3} from 'three';

// Bake short-range ambient occlusion into existing linear vertex colours.
// Only the generated copy changes. Native Maps needs no shader or extension.
const data = fs.readFileSync('public/barclay-heritage.glb');
const end = 20 + data.readUInt32LE(12);
const doc = JSON.parse(data.subarray(20,end).toString());
const binary = data.subarray(end+8);
function attribute(id) {
  const a = doc.accessors[id], view = doc.bufferViews[a.bufferView];
  const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
  if (a.type === 'SCALAR') {
    if (![5123,5125].includes(a.componentType)) throw Error('Unsupported index');
    const T = a.componentType === 5123 ? Uint16Array : Uint32Array;
    return new T(binary.buffer,binary.byteOffset+offset,a.count);
  }
  if (a.componentType !== 5126 || a.type !== 'VEC3') throw Error('Expected float triples');
  return Array.from({length:a.count},(_,i)=>new Float32Array(binary.buffer,
    binary.byteOffset+offset+i*(view.byteStride||12),3));
}
const targets=[], triangles=[];
function visit(id,parent) {
  const node=doc.nodes[id];
  const local=node.matrix ? new Matrix4().fromArray(node.matrix) : new Matrix4().compose(
    new Vector3(...(node.translation||[])), new Quaternion(...(node.rotation||[])),
    new Vector3(...(node.scale||[1,1,1])));
  const matrix=parent.clone().multiply(local);
  const normalMatrix=new Matrix3().getNormalMatrix(matrix);
  for(const p of doc.meshes[node.mesh]?.primitives||[]) {
    const a=p.attributes;
    const points=attribute(a.POSITION).map(v=>new Vector3().fromArray(v).applyMatrix4(matrix));
    const indices=attribute(p.indices);
    for(let i=0;i<indices.length;i+=3) {
      const face=[points[indices[i]],points[indices[i+1]],points[indices[i+2]]];
      triangles.push({face,box:new Box3().setFromPoints(face)});
    }
    const name=doc.materials[p.material].name;
    if(!/^(Portland_stone|Burmantofts|Dressed stone courses)/.test(name) ||
       node.name==='Window_00_sill') continue;
    const colors=attribute(a.COLOR_0), normals=attribute(a.NORMAL);
    points.forEach((point,i)=>targets.push({point,color:colors[i],
      normal:new Vector3().fromArray(normals[i]).applyNormalMatrix(normalMatrix)}));
  }
  for(const child of node.children||[]) visit(child,matrix);
}
for(const root of doc.scenes[doc.scene??0].nodes) visit(root,new Matrix4());

// Median split for bounded ray tests during asset preparation only.
function tree(items) {
  const box=new Box3();
  for(const item of items) box.union(item.box);
  if(items.length<=10) return {box,items};
  const axis=box.getSize(new Vector3()).maxComponentIndex?.() ??
    ['x','y','z'].sort((a,b)=>(box.max[b]-box.min[b])-(box.max[a]-box.min[a]))[0];
  const k=typeof axis==='number'?['x','y','z'][axis]:axis;
  items.sort((a,b)=>a.box.min[k]+a.box.max[k]-b.box.min[k]-b.box.max[k]);
  const mid=items.length>>1;
  return {box,left:tree(items.slice(0,mid)),right:tree(items.slice(mid))};
}
const root=tree(triangles), ray=new Ray(), hit=new Vector3();
const radius=0.48;
function nearest(node,best) {
  if(!node.box.containsPoint(ray.origin) && (!ray.intersectBox(node.box,hit) ||
    hit.distanceToSquared(ray.origin)>best*best)) return best;
  if(!node.items) return nearest(node.right,nearest(node.left,best));
  for(const {face} of node.items) {
    if(ray.intersectTriangle(face[0],face[1],face[2],false,hit))
      best=Math.min(best,hit.distanceTo(ray.origin));
  }
  return best;
}
const directions=Array.from({length:32},(_,i)=>new Vector3().setFromSphericalCoords(
  1,Math.acos(1-2*(i+0.5)/32),i*2.39996323));
for(const {point,normal,color} of targets) {
  ray.origin.copy(point).addScaledVector(normal,0.009);
  let blocked=0,total=0;
  for(const dir of directions) {
    const weight=dir.dot(normal);
    if(weight<=0) continue;
    ray.direction.copy(dir);
    blocked+=weight*(1-nearest(root,radius)/radius);
    total+=weight;
  }
  const shade=1-0.43*blocked/Math.max(total,0.001);
  for(let i=0;i<3;i++) color[i]*=shade;
}
for(const material of doc.materials) {
  if(!material.name.startsWith('Burmantofts')) continue;
  material.pbrMetallicRoughness.roughnessFactor=0.59;
  material.normalTexture.scale=0.11;
}
const json=Buffer.from(JSON.stringify(doc));
const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const out=Buffer.concat([data.subarray(0,20),padded,data.subarray(end)]);
out.writeUInt32LE(out.length,8);
out.writeUInt32LE(padded.length,12);
fs.writeFileSync('public/hybrid/heritage-depth.glb',out);
console.log('Heritage shading vertices',targets.length);

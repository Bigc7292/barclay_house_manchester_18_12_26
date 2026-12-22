import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const spec=JSON.parse(fs.readFileSync('src/three/entrancePillarRelease.json','utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const canonical=fs.readFileSync('public/stage/plain.glb');
const base=fs.readFileSync('public/hybrid/project-side-rear-geometry-v4.glb');
const overlay=fs.readFileSync('public'+spec.asset);
assert.equal(hash(canonical),spec.canonical);
assert.equal(hash(base),spec.nativeBase);
assert.equal(hash(overlay),spec.sha256);
assert.equal(overlay.length,spec.bytes);
function decode(b){
  const off=20+b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,off));
  assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);
  assert.equal(b.readUInt32LE(8),b.length);assert.equal(b.readUInt32LE(off+4),0x004e4942);
  assert.equal(b.readUInt32LE(off),b.length-off-8);
  assert(!doc.extensionsUsed?.length&&!doc.extensionsRequired?.length);
  return {doc,bin:b.subarray(off+8)};
}
const c=decode(canonical),n=decode(base),o=decode(overlay),d=n.doc;
const before=structuredClone(d);
function accessor({doc,bin},i){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],s={5121:1,5123:2,5125:4,5126:4}[a.componentType];
  assert(n&&s&&!a.sparse&&v.buffer===0);
  const b=Buffer.alloc(a.count*n*s),off=(v.byteOffset??0)+(a.byteOffset??0);
  for(let i=0;i<a.count;i++) bin.copy(b,i*n*s,off+i*(v.byteStride??n*s),off+i*(v.byteStride??n*s)+n*s);
  return b;
}
for(const s of [c,n]){
  const node=s.doc.nodes[spec.node],p=s.doc.meshes[spec.mesh].primitives[spec.primitive];
  assert.equal(node.name,'EntranceMarkedHistorical');assert.equal(node.mesh,spec.mesh);
  assert.deepEqual(node,c.doc.nodes[spec.node]);
  assert.equal(s.doc.accessors[p.attributes.POSITION].count,spec.vertexCount);
  assert.equal(hash(accessor(s,p.attributes.POSITION)),spec.positionSha256);
  assert.equal(hash(accessor(s,p.attributes.NORMAL)),spec.normalSha256);
  assert.equal(hash(accessor(s,p.indices)),spec.indexSha256);
  assert.equal(s.doc.accessors[p.indices].count,spec.triangles*3);
  assert.equal(s.doc.materials[p.material].name,'Portland stone carved entrance relief');
}
const p=d.meshes[spec.mesh].primitives[spec.primitive],a=d.accessors[p.indices],idx=accessor(n,p.indices);
const width={5123:2,5125:4}[a.componentType];assert(width);
const kept=Buffer.alloc((spec.triangles-spec.removed)*3*width);let k=0,min=Infinity,max=-Infinity;
for(let t=0;t<spec.triangles;t++){
  if(spec.ranges.some(([lo,hi])=>t>=lo&&t<hi))continue;
  idx.copy(kept,k,t*3*width,(t+1)*3*width);
  for(let j=0;j<3;j++){const v=idx.readUIntLE((t*3+j)*width,width);assert(v<spec.vertexCount);min=Math.min(min,v);max=Math.max(max,v);}
  k+=3*width;
}
assert.equal(k,kept.length);
let off=n.bin.length; const extra=[];
function append(b){const start=off,pad=Buffer.alloc((4-b.length%4)%4);extra.push(b,pad);off+=b.length+pad.length;return start;}
const vi=d.bufferViews.push({buffer:0,byteOffset:append(kept),byteLength:kept.length,target:34963})-1;
p.indices=d.accessors.push({bufferView:vi,componentType:a.componentType,count:kept.length/width,type:'SCALAR',min:[min],max:[max]})-1;
const from=o.doc;
assert.equal(from.nodes.length,1);assert.equal(from.meshes.length,1);assert.deepEqual(from.nodes[0].translation,d.nodes[spec.node].translation);assert.deepEqual(from.nodes[0].rotation,d.nodes[spec.node].rotation);
const offsets=Object.fromEntries(['bufferViews','accessors','images','samplers','textures','materials','meshes','nodes'].map(key=>[key,d[key].length]));
const overlayOffset=append(o.bin);
for(const v of from.bufferViews)d.bufferViews.push({...v,buffer:0,byteOffset:overlayOffset+(v.byteOffset??0)});
for(const x of from.accessors)d.accessors.push({...x,bufferView:x.bufferView+offsets.bufferViews});
for(const x of from.images)d.images.push({...x,bufferView:x.bufferView+offsets.bufferViews});
for(const x of from.samplers)d.samplers.push(x);
for(const x of from.textures)d.textures.push({...x,source:x.source+offsets.images,sampler:x.sampler+offsets.samplers});
for(const [j,x] of from.materials.entries()){
  const m=structuredClone(x),native=d.materials[j===0?22:21];
  m.pbrMetallicRoughness.baseColorFactor=native.pbrMetallicRoughness.baseColorFactor;
  m.pbrMetallicRoughness.baseColorTexture.index+=offsets.textures;
  // Native renderer samples the duplicate UV0 accessor for compatibility; V3 UV1 bytes are identical.
  m.pbrMetallicRoughness.baseColorTexture.texCoord=0;
  d.materials.push(m);
}
for(const mesh of from.meshes)d.meshes.push({...mesh,primitives:mesh.primitives.map(p=>({...p,indices:p.indices+offsets.accessors,material:p.material+offsets.materials,attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,v+offsets.accessors]))}))});
for(const node of from.nodes)d.nodes.push({...node,mesh:node.mesh+offsets.meshes});
d.scenes[d.scene??0].nodes.push(offsets.nodes);
const binary=Buffer.concat([n.bin,...extra]);d.buffers[0].byteLength=binary.length;
assert(binary.subarray(0,n.bin.length).equals(n.bin));
const checked=structuredClone(d);
checked.meshes[spec.mesh].primitives[spec.primitive].indices=before.meshes[spec.mesh].primitives[spec.primitive].indices;
checked.scenes[checked.scene??0].nodes.pop();checked.buffers[0].byteLength=before.buffers[0].byteLength;
for(const key of Object.keys(offsets)) checked[key]=checked[key].slice(0,before[key].length);
assert.deepEqual(checked,before,'Native source changes must be confined to new entries and pillar mask');
const json=Buffer.from(JSON.stringify(d)),meta=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),h=Buffer.alloc(20),bh=Buffer.alloc(8);
h.writeUInt32LE(0x46546c67);h.writeUInt32LE(2,4);h.writeUInt32LE(20+meta.length+8+binary.length,8);h.writeUInt32LE(meta.length,12);h.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(binary.length);bh.writeUInt32LE(0x004e4942,4);
const result=Buffer.concat([h,meta,bh,binary]);decode(result);
fs.writeFileSync('public/hybrid/project-side-rear-geometry-v4-entrance-v3.glb',result);
console.log('Entrance V3 native derivative',result.length,hash(result),'only old mask and appended V3; native binary prefix intact');

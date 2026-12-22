import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {filteredPillarIndices, applyEntrancePillarRelease, prefetchEntrancePillar} from './entrancePillarRelease';
import * as T from 'three';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import spec from './entrancePillarRelease.json';
import {nativeProjectAsset,assertNativeAsset} from '../utils/nativeReplacement';
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
function load(path:string){
 const b=fs.readFileSync(path),len=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+len).toString());return {b,doc,bin:b.subarray(28+len)};
}
function packed({doc,bin}:ReturnType<typeof load>,i:number){
 const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],n: number=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4} as Record<string,number>)[a.type],s:number=({5121:1,5123:2,5125:4,5126:4} as Record<number,number>)[a.componentType],out=Buffer.alloc(a.count*n*s),off=(v.byteOffset??0)+(a.byteOffset??0);
 for(let k=0;k<a.count;k++)bin.copy(out,k*n*s,off+k*(v.byteStride??n*s),off+k*(v.byteStride??n*s)+n*s);
 return out;
}
test('entrance V3 isolated mask preserves canonical triangle ordering and refuses mismatch',()=>{
 const source=load('public/stage/plain.glb'),p=source.doc.meshes[35].primitives[1],bytes=packed(source,p.indices);
 assert.equal(sha(bytes),spec.indexSha256);
 const a=source.doc.accessors[p.indices],w=a.componentType===5123?2:4;
 const idx=Array.from({length:a.count},(_,i)=>bytes.readUIntLE(i*w,w));
 const expected=idx.filter((_,i)=>![ [192,3324],[3516,6648] ].some(([a,b])=>Math.floor(i/3)>=a&&Math.floor(i/3)<b));
 assert.deepEqual(Array.from(filteredPillarIndices(idx)),expected);
 assert.equal(expected.length,1788*3);
 assert.throws(()=>filteredPillarIndices(idx.slice(0,-3)));
});
test('native V3 derivative has unchanged locked originals, exact source binary prefix and scoped mask/overlay only',()=>{
 const c=load('public/stage/plain.glb'),base=load('public/hybrid/project-side-rear-geometry-v4.glb'),n=load('public'+nativeProjectAsset),v3=load('public'+spec.asset);
 assert.equal(sha(c.b),spec.canonical);assert.equal(sha(base.b),spec.nativeBase);assert.equal(sha(v3.b),spec.sha256);
 assert.equal(sha(fs.readFileSync('public/stage/plain.ao.bin')),'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde');
 assert.equal(sha(fs.readFileSync('public/stage/plain.ao.json')),'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415');
 assert.equal(sha(fs.readFileSync('public/hybrid/side-rear-geometry-overlay.glb')),'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806');
 assert.equal(n.bin.subarray(0,base.bin.length).compare(base.bin),0);
 assertNativeAsset(Uint8Array.from(n.b).buffer);
 const p=n.doc.meshes[35].primitives[1],q=base.doc.meshes[35].primitives[1];
 for(const k of ['POSITION','NORMAL'])assert.deepEqual(packed(n,p.attributes[k]),packed(base,q.attributes[k]));
 const old=packed(base,q.indices),idx=Array.from({length:base.doc.accessors[q.indices].count},(_,i)=>old.readUIntLE(i*(base.doc.accessors[q.indices].componentType===5123?2:4),base.doc.accessors[q.indices].componentType===5123?2:4));
 const width=n.doc.accessors[p.indices].componentType===5123?2:4;
 const actual=packed(n,p.indices),parsed=Array.from({length:n.doc.accessors[p.indices].count},(_,i)=>actual.readUIntLE(i*width,width));
 assert.deepEqual(parsed,Array.from(filteredPillarIndices(idx)));
 const on=n.doc.nodes.at(-1),om=n.doc.meshes[on.mesh];assert.equal(on.name,'ENTRANCE_PILLARS_REVIEW');
 assert.deepEqual(on.translation,v3.doc.nodes[0].translation);assert.deepEqual(on.rotation,v3.doc.nodes[0].rotation);
 for(let i=0;i<2;i++){
  const a=om.primitives[i],b=v3.doc.meshes[0].primitives[i];
  for(const k of Object.keys(b.attributes))assert.deepEqual(packed(n,a.attributes[k]),packed(v3,b.attributes[k]));
  assert.deepEqual(packed(n,a.indices),packed(v3,b.indices));
  assert.deepEqual(n.doc.materials[a.material].pbrMetallicRoughness.baseColorFactor,base.doc.materials[i===0?22:21].pbrMetallicRoughness.baseColorFactor);
 }
 const reverted=structuredClone(n.doc);reverted.meshes[35].primitives[1].indices=q.indices;reverted.scenes[0].nodes.pop();reverted.buffers[0].byteLength=base.doc.buffers[0].byteLength;
 for(const k of ['nodes','meshes','materials','accessors','bufferViews','images','textures','samplers'])reverted[k]=reverted[k].slice(0,base.doc[k].length);
 assert.deepEqual(reverted,base.doc);
});

test('failed V3 verification keeps exact original pillar attached and index/attributes unchanged',async t=>{
 const scene=new T.Group(),original=new T.BufferGeometry();
 original.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(spec.vertexCount*3),3));
 original.setIndex(new T.BufferAttribute(new Uint16Array(spec.triangles*3),1));
 const mesh=new T.Mesh(original,new T.MeshStandardMaterial()); scene.add(mesh);
 const gltf={scene,parser:{associations:new Map([[mesh,{meshes:spec.mesh,primitives:spec.primitive}]])}} as unknown as GLTF;
 const call=t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array([0,1,2])));
 t.mock.method(console,'warn',()=>{});
 const result=await applyEntrancePillarRelease(gltf,new AbortController().signal,()=>{throw Error('Nothing should be disposed')});
 assert.equal(result,false);assert.equal(scene.children.length,1);assert.equal(mesh.geometry,original);assert.equal(call.mock.callCount(),1);
});


test('failed early entrance verification is consumed once and leaves original mask untouched',async t=>{
 const scene=new T.Group(),original=new T.BufferGeometry();
 original.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(spec.vertexCount*3),3));
 original.setIndex(new T.BufferAttribute(new Uint16Array(spec.triangles*3),1));
 const mesh=new T.Mesh(original,new T.MeshStandardMaterial());scene.add(mesh);
 const gltf={scene,parser:{associations:new Map([[mesh,{meshes:spec.mesh,primitives:spec.primitive}]])}} as unknown as GLTF;
 const call=t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array([0,1,2])));t.mock.method(console,'warn',()=>{});
 const signal=new AbortController().signal;const prepared=prefetchEntrancePillar(signal);void prepared.catch(()=>{});
 assert.equal(await applyEntrancePillarRelease(gltf,signal,()=>{throw Error('Nothing should be disposed')},undefined,prepared),false);
 assert.equal(mesh.geometry,original);assert.equal(scene.children.length,1);assert.equal(call.mock.callCount(),1);
});

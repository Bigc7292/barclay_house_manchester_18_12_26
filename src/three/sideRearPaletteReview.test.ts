import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import manifest from './westCornerReviewManifest.json';
import { installSideRearPaletteReview, sideRearPaletteRequested, sideRearPaletteSpecs, sideRearTriangleAllowed, cloneSideRearPalette } from './sideRearPaletteReview';

test('approved default only on verified west upper-GF route; explicit rollback and malformed values disable',()=>{
 for(const q of ['?sideRearPaletteReview=0','?sideRearPaletteReview=1&sideRearPaletteReview=1','?sideRearPaletteReview=true','?sideRearPaletteReview='])assert.equal(sideRearPaletteRequested(q,true),false);
 assert.equal(sideRearPaletteRequested('',false),false);
 assert.equal(sideRearPaletteRequested('',true),true);
 assert.equal(sideRearPaletteRequested('?sideRearPaletteReview=1',false),false);
 assert.equal(sideRearPaletteRequested('?sideRearPaletteReview=1',true),true);
});
test('front plane, curved return, single west bay and roofs excluded',()=>{
 const tri=(x:number,z:number)=>[new T.Vector3(x,0,z),new T.Vector3(x,1,z),new T.Vector3(x,0,z-.1)];
 for(const [x,z] of [[-24.62,10],[-24.36,5.1],[13.1,11.4],[0,11.92]])assert.equal(sideRearTriangleAllowed(tri(x,z)),false);
 assert.equal(sideRearTriangleAllowed(tri(-24.35,5.049552)),true);
 assert.equal(sideRearTriangleAllowed(tri(10,5)),true);
 assert.equal(sideRearTriangleAllowed([new T.Vector3(0,0,0),new T.Vector3(1,0,0),new T.Vector3(0,0,1)]),false);
});
const sourceFiles=[
 ['public/stage/plain.glb',manifest.canonicalMasks],
 ['public/review-external-first/east-return-overlay.glb',[]],
 ['public/review-geometry-v3/upper-registration-e1-v3.glb',[]],
 ['public/review-west-upper-gf/west-three-upper-gf-wall-v2.glb',[]],
] as const;
function fixture(){
 const root=new T.Group(),all:T.Mesh[]=[];
 for(const [file,masks] of sourceFiles){
  const b=fs.readFileSync(file),end=20+b.readUInt32LE(12),j=JSON.parse(b.subarray(20,end).toString());
  const materials=j.materials.map((m:any)=>{const a=new T.MeshStandardMaterial();a.name=m.name;return a});
  function acc(k:number){const a=j.accessors[k],v=j.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1,c=a.componentType===5126?4:a.componentType===5125?4:a.componentType===5123?2:1;const read=a.componentType===5126?'readFloatLE':a.componentType===5125?'readUInt32LE':a.componentType===5123?'readUInt16LE':'readUInt8';return Array.from({length:a.count*n},(_,i)=>b[read](end+8+(v.byteOffset??0)+(a.byteOffset??0)+Math.floor(i/n)*(v.byteStride??n*c)+(i%n)*c));}
  function visit(i:number,par:T.Object3D){
   const n=j.nodes[i],obj=new T.Group();obj.name=T.PropertyBinding.sanitizeNodeName(n.name??'');
   if(n.matrix){obj.matrix.fromArray(n.matrix);obj.matrix.decompose(obj.position,obj.quaternion,obj.scale);}
   else {if(n.translation)obj.position.fromArray(n.translation);if(n.rotation)obj.quaternion.fromArray(n.rotation);if(n.scale)obj.scale.fromArray(n.scale);}
   par.add(obj);
   if(n.mesh!==undefined){
    j.meshes[n.mesh].primitives.forEach((p:any,pi:number)=>{
     if(p.indices===undefined||p.attributes.POSITION===undefined)return;
     const g=new T.BufferGeometry(),pos=acc(p.attributes.POSITION),ix=acc(p.indices),skip=new Set(masks.find(x=>x.mesh===n.mesh&&x.primitive===pi)?.triangles??[]);
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(pos.map(()=>.8),3));
     g.setIndex(new T.Uint32BufferAttribute(ix.filter((_,i)=>!skip.has(Math.floor(i/3))),1));
     const o=new T.Mesh(g,materials[p.material]);o.name=obj.name+'_'+pi;o.castShadow=o.receiveShadow=true;obj.add(o);all.push(o);
    });
   }
   for(const child of n.children??[])visit(child,obj);
  }
  for(const i of j.scenes[j.scene??0].nodes)visit(i,root);
 }
 root.position.set(5.677028656,0,3.374043941);
 return {root,all};
}
test('verified GLB fixtures: exact 16 mesh masks and protected tuples/materials/attributes unchanged',()=>{
 const {root,all}=fixture();
 const before=new Map(all.map(o=>[o,{g:o.geometry,m:o.material,ix:Array.from(o.geometry.getIndex()!.array),pos:o.geometry.getAttribute('position'),color:o.geometry.getAttribute('color')}]));
 const counts=installSideRearPaletteReview(root);
 assert.equal(counts.meshes,16);assert.equal(counts.splitMeshes,4);
 assert.equal(counts.triangles,sideRearPaletteSpecs.reduce((n,s)=>n+(s.ordinals?.length??s.triangles),0));
 let split=0,allCloned=0,protectedCount=0;
 for(const o of all){
  const b=before.get(o)!;
  if(o.geometry!==b.g){
   split++;const child=o.children.find(c=>c.name==='Side_rear_palette_review') as T.Mesh;assert.ok(child);
   assert.strictEqual(o.material,b.m);assert.notStrictEqual(child.material,b.m);
   for(const m of [o,child]){assert.strictEqual(m.geometry.getAttribute('position'),b.pos);assert.strictEqual(m.geometry.getAttribute('color'),b.color);assert.equal(m.castShadow,true);assert.equal(m.receiveShadow,true);}
   const tuples=(ix:ArrayLike<number>)=>Array.from({length:ix.length/3},(_,i)=>[ix[i*3],ix[i*3+1],ix[i*3+2]].join(',')).sort();
   assert.deepEqual([...tuples(o.geometry.getIndex()!.array),...tuples(child.geometry.getIndex()!.array)].sort(),tuples(b.ix));protectedCount+=o.geometry.getIndex()!.count/3;
  }else if(o.material!==b.m)allCloned++;
  else {assert.strictEqual(o.geometry,b.g);assert.strictEqual(o.material,b.m);assert.deepEqual(Array.from(o.geometry.getIndex()!.array),b.ix);}
 }
 assert.equal(split,4);assert.equal(allCloned,12);assert.equal(protectedCount,97);
});
test('mismatch fails closed before any source material or geometry pointer changes',()=>{
 const {root,all}=fixture();const target=all.find(o=>o.geometry.getAttribute('position').count===154&&(o.material as T.Material).name==='Concrete_block')!;
 target.name='mismatch';target.parent!.name='mismatch';
 const pointers=all.map(m=>[m.geometry,m.material,m.children.length]);
 assert.throws(()=>installSideRearPaletteReview(root),/identity mismatch/);
 all.forEach((m,i)=>assert.deepEqual([m.geometry,m.material,m.children.length],pointers[i]));
});
test('palette clone preserves existing PBR, prior shader and original material',()=>{
 const m=new T.MeshStandardMaterial({color:0x9e9181,roughness:.91});m.map=new T.Texture();m.normalMap=new T.Texture();m.onBeforeCompile=s=>{s.fragmentShader='// baseline\n'+s.fragmentShader;};m.customProgramCacheKey=()=> 'baseline';
 const before=m.onBeforeCompile,m2=cloneSideRearPalette(m);assert.strictEqual(m.onBeforeCompile,before);assert.strictEqual(m2.map,m.map);assert.strictEqual(m2.normalMap,m.normalMap);assert.equal(m2.roughness,m.roughness);assert.equal(m2.color.getHex(),m.color.getHex());
 const shader={fragmentShader:'#include <roughnessmap_fragment>'};m2.onBeforeCompile(shader as any,{} as any);
 assert.match(shader.fragmentShader,/baseline[\s\S]+sideRearY[\s\S]+#include <roughnessmap_fragment>/);assert.equal(m.customProgramCacheKey(),'baseline');assert.equal(m2.customProgramCacheKey(),'baseline|side-rear-review-v1');
});



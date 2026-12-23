import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three';
import { applyWestPlaneShadeTime, dressedBlockOrdinals, frontLowerShade, frontMatteOrdinals, installLowerMatteShadeReview, shadeReviewRequested, westLowerShade, westShadeGain } from './lowerMatteShadeReview';

function sourcePrimitive(file:string,mi:number,pi:number){
 const b=readFileSync(file),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n).toString()),bin=b.subarray(28+n);
 const p=j.meshes[mi].primitives[pi],g=new BufferGeometry();
 function attr(id:number){
  const a=j.accessors[id],v=j.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type as string]!;
  const base=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*(a.componentType===5121?1:a.componentType===5123?2:4);
  const values=Array.from({length:a.count*size},(_,i)=>{const off=base+Math.floor(i/size)*stride+(i%size)*(a.componentType===5121?1:a.componentType===5123?2:4);return a.componentType===5126?bin.readFloatLE(off):a.componentType===5125?bin.readUInt32LE(off):a.componentType===5123?bin.readUInt16LE(off):bin.readUInt8(off);});
  return new BufferAttribute(a.componentType===5126?new Float32Array(values):a.componentType===5125?new Uint32Array(values):a.componentType===5123?new Uint16Array(values):new Uint8Array(values),size,!!a.normalized);
 }
 const names:Record<string,string>={POSITION:'position',NORMAL:'normal',TANGENT:'tangent',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',COLOR_0:'color'};
 for(const [k,id]of Object.entries(p.attributes))g.setAttribute(names[k]||k,attr(id as number));
 g.setIndex(attr(p.indices));
 const m=new MeshStandardMaterial({name:j.materials[p.material].name,map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture(),roughness:.83});
 const mesh=new Mesh(g,m);mesh.name=j.nodes.find((x:{mesh?:number})=>x.mesh===mi).name.replace(/ /g,'_');return mesh;
}

test('exact 153 plane + 960 connected dressed-block triangles; west 36 original triangles',()=>{
 const front=sourcePrimitive('public/stage/plain.glb',2,1),west=sourcePrimitive('public/review-west-corner/west-first-bay-wall-apertures-fixture.glb',1,1);
 const dressed=sourcePrimitive('public/stage/plain.glb',37,1);
 const root=new Group();root.add(front,west,dressed);
 const sourceGeometry=front.geometry,sourceIndex=sourceGeometry.getIndex()!.array.slice(),ordinals=frontMatteOrdinals(sourceGeometry);
 assert.equal(ordinals.length,153);assert.equal(sourceIndex.length,1131);
 const frontMat=front.material,westMat=west.material,westGeom=west.geometry,dressedGeom=dressed.geometry,dressedMaterial=dressed.material;
 const dressedIx=dressedGeom.getIndex()!.array.slice();assert.deepEqual(dressedBlockOrdinals(dressedGeom),Array.from({length:960},(_,i)=>i));
 // Independent exact positional connectivity, including duplicated normal/UV vertices.
 const p=dressedGeom.getAttribute('position'),owners=new Map<string,Set<number>>();
 for(let t=0;t<dressedIx.length/3;t++)for(let c=0;c<3;c++){
   const v=dressedIx[t*3+c],key=[p.getX(v),p.getY(v),p.getZ(v)].map(n=>n.toFixed(5)).join(',');
   if(!owners.has(key))owners.set(key,new Set());owners.get(key)!.add(t<960?Math.floor(t/10):-1);
 }
 for(const set of owners.values())if([...set].some(x=>x>=0))assert.equal(set.size,1,'dressed block is not geometrically disconnected');
 const otherFront=new Mesh(new BufferGeometry(),frontMat),otherWest=new Mesh(new BufferGeometry(),westMat);root.add(otherFront,otherWest);
 const beforeFront=frontMat.color.clone(),beforeWest=westMat.color.clone();
 installLowerMatteShadeReview(root);
 const child=front.children[0] as Mesh<BufferGeometry,MeshStandardMaterial>;
 assert.equal(child.geometry.getIndex()!.count,459);assert.equal(front.geometry.getIndex()!.count,672);assert.equal(west.geometry,westGeom);
 assert.equal(west.geometry.getIndex()!.count,108);assert.equal(front.material,frontMat);assert.equal(otherFront.material,frontMat);assert.equal(otherWest.material,westMat);
 assert.ok(frontMat.color.equals(beforeFront));assert.ok(westMat.color.equals(beforeWest));
 assert.ok(child.material.color.equals(beforeFront.clone().multiplyScalar(frontLowerShade)));assert.ok(west.material.color.equals(beforeWest));
 const materials=new Map([[west.material,{}],[westMat,{}],[frontMat,{}]]);
 applyWestPlaneShadeTime(materials,'noon');assert.ok(west.material.color.equals(beforeWest.clone().multiplyScalar(westLowerShade)));
 west.material.color.copy(beforeWest);applyWestPlaneShadeTime(materials,'night');assert.ok(west.material.color.equals(beforeWest));
 assert.ok(westShadeGain('morning')>westLowerShade&&westShadeGain('morning')<1);assert.ok(westShadeGain('golden')>westLowerShade&&westShadeGain('golden')<1);
 assert.ok(westMat.color.equals(beforeWest));assert.ok(frontMat.color.equals(beforeFront));
 assert.equal(child.material.map,frontMat.map);assert.equal(child.material.normalMap,frontMat.normalMap);assert.equal(child.material.roughnessMap,frontMat.roughnessMap);assert.equal(child.material.roughness,frontMat.roughness);
 assert.equal(west.material.map,westMat.map);assert.equal(west.material.normalMap,westMat.normalMap);assert.equal(west.material.roughnessMap,westMat.roughnessMap);
 for(const k of Object.keys(sourceGeometry.attributes)){assert.equal(child.geometry.getAttribute(k),sourceGeometry.getAttribute(k));assert.equal(front.geometry.getAttribute(k),sourceGeometry.getAttribute(k));}
 const pick=new Set(ordinals);let a=0,b=0;
 for(let t=0;t<sourceIndex.length/3;t++){const target=pick.has(t),ix=(target?child.geometry:front.geometry).getIndex()!,at=target?a++:b++;for(let c=0;c<3;c++)assert.equal(ix.getX(at*3+c),sourceIndex[t*3+c]);}
 assert.deepEqual(sourceGeometry.getIndex()!.array,sourceIndex);
 const dressedChild=dressed.children[0] as Mesh<BufferGeometry,MeshStandardMaterial>;
 assert.equal(dressed.material,dressedMaterial);assert.equal(dressedChild.geometry.getIndex()!.count,2880);assert.equal(dressed.geometry.getIndex()!.count,2058);
 assert.deepEqual(dressedChild.geometry.getIndex()!.array,dressedIx.slice(0,2880));assert.deepEqual(dressed.geometry.getIndex()!.array,dressedIx.slice(2880));assert.deepEqual(dressedGeom.getIndex()!.array,dressedIx);
 for(const k of Object.keys(dressedGeom.attributes)){assert.equal(dressedChild.geometry.getAttribute(k),dressedGeom.getAttribute(k));assert.equal(dressed.geometry.getAttribute(k),dressedGeom.getAttribute(k));}
 assert.equal(dressedChild.material.map,dressedMaterial.map);assert.equal(dressedChild.material.normalMap,dressedMaterial.normalMap);assert.equal(dressedChild.material.roughnessMap,dressedMaterial.roughnessMap);assert.equal(dressedChild.material.roughness,dressedMaterial.roughness);
});

test('invalid exact source identity fails closed before shade changes; rollback flag exact',()=>{
 const root=new Group(),front=sourcePrimitive('public/stage/plain.glb',2,1);root.add(front);const g=front.geometry,m=front.material;
 assert.throws(()=>installLowerMatteShadeReview(root),/identity mismatch/);assert.equal(front.geometry,g);assert.equal(front.material,m);assert.equal(front.children.length,0);
 assert.equal(shadeReviewRequested(''),true);assert.equal(shadeReviewRequested('?shadeReview=1'),true);assert.equal(shadeReviewRequested('?shadeReview=0'),false);assert.equal(shadeReviewRequested('?shadeReview=true'),false);assert.equal(shadeReviewRequested('?shadeReview=1&shadeReview=1'),false);
});

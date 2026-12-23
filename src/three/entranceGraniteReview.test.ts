import assert from 'node:assert/strict';import test from 'node:test';import {readFileSync} from 'node:fs';import {BufferAttribute,BufferGeometry,Group,Mesh,MeshStandardMaterial,Texture} from 'three';import {entranceGraniteReviewRequested,graniteLintelOrdinals,graniteReviewPixels,installGraniteLintelReview} from './entranceGraniteReview';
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

test('exact four source lintel faces only; retained original attributes and material unchanged',()=>{const root=new Group(),m=sourcePrimitive('public/stage/plain.glb',26,0);root.add(m);const orig=m.geometry,idx=orig.getIndex()!.array.slice(),mat=m.material,other=new Mesh(new BufferGeometry(),mat);root.add(other);installGraniteLintelReview(root);const child=m.children[0] as Mesh<BufferGeometry,MeshStandardMaterial>;assert.equal(child.geometry.getIndex()!.count,12);assert.equal(m.geometry.getIndex()!.count,348);assert.equal(m.material,mat);assert.equal(other.material,mat);assert.notEqual(child.material.map,mat.map);assert.equal(child.material.color.getHex(),mat.color.getHex());assert.equal(child.material.metalness,0);for(const k of Object.keys(orig.attributes)){assert.equal(child.geometry.getAttribute(k),orig.getAttribute(k));assert.equal(m.geometry.getAttribute(k),orig.getAttribute(k));}let keep=0,pick=0;for(let t=0;t<idx.length/3;t++){const yes=(graniteLintelOrdinals as readonly number[]).includes(t);const g=yes?child.geometry:m.geometry;const n=yes?pick++:keep++;for(let k=0;k<3;k++)assert.equal(g.getIndex()!.getX(n*3+k),idx[t*3+k]);}assert.deepEqual(orig.getIndex()!.array,idx);});
test('rights-clean deterministic texture and strict opt-in',()=>{const a=graniteReviewPixels(),b=graniteReviewPixels();assert.deepEqual(a,b);assert.equal(a.albedo.length,512*512*4);assert.ok(new Set(a.albedo).size>40);assert.equal(entranceGraniteReviewRequested('',true),false);assert.equal(entranceGraniteReviewRequested('?entranceGraniteReview=1',true),true);assert.equal(entranceGraniteReviewRequested('?entranceGraniteReview=1',false),false);assert.equal(entranceGraniteReviewRequested('?entranceGraniteReview=1&entranceGraniteReview=1',true),false);const r=new Group();assert.throws(()=>installGraniteLintelReview(r),/exact source mismatch/);});

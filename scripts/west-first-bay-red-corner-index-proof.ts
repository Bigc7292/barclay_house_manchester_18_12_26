import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { BufferGeometry, BufferAttribute, MeshStandardMaterial, Mesh, Group, Texture } from 'three';
import { installRedIndexReview, redIndexSpecs, partitionRedIndices } from './west-first-bay-red-corner-index-review.ts';
const sha=(b:Buffer|Uint8Array)=>crypto.createHash('sha256').update(b).digest('hex');
const bytes=fs.readFileSync('public/stage/plain.glb'), rawAO=fs.readFileSync('public/stage/plain.ao.bin'), layout=JSON.parse(fs.readFileSync('public/stage/plain.ao.json','utf8'));assert.equal(sha(bytes),'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4');assert.equal(sha(rawAO),'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde');
const n=bytes.readUInt32LE(12),d=JSON.parse(bytes.subarray(20,20+n).toString()),bin=bytes.subarray(28+n);
const type={SCALAR:1,VEC2:2,VEC3:3,VEC4:4} as Record<string,number>;
function acc(i:number){const a=d.accessors[i],v=d.bufferViews[a.bufferView],k=type[a.type],size={5126:4,5125:4,5123:2,5121:1}[a.componentType as 5126|5125|5123|5121]!;const out=new ({5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType as 5126|5125|5123|5121])(a.count*k);const at=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??size*k;
 for(let q=0;q<a.count;q++)for(let s=0;s<k;s++){const z=at+q*stride+s*size;out[q*k+s]=a.componentType===5126?bin.readFloatLE(z):a.componentType===5125?bin.readUInt32LE(z):a.componentType===5123?bin.readUInt16LE(z):bin.readUInt8(z);}
 return new BufferAttribute(out,k,a.normalized??false);
}
let ordered:{mi:number;pi:number;count:number}[]=[];function walk(i:number){const n=d.nodes[i];if(n.mesh!==undefined)d.meshes[n.mesh].primitives.forEach((p:any,pi:number)=>ordered.push({mi:n.mesh,pi,count:d.accessors[p.attributes.POSITION].count}));for(const c of n.children??[])walk(c);}for(const i of d.scenes[d.scene??0].nodes)walk(i);assert.deepEqual(ordered.map(v=>v.count),layout.counts);
const root=new Group(),sources:{mesh:Mesh;orig:BufferGeometry;mat:MeshStandardMaterial;ix:number[];ord:number;attrs:Record<string,string>}[]=[];
for(const [specIndex,mi] of [9,29].entries()){
 const p=d.meshes[mi].primitives[0],geom=new BufferGeometry(),m=new MeshStandardMaterial({color:0xffffff,map:new Texture(),normalMap:mi===9?new Texture():null,roughness:d.materials[p.material].pbrMetallicRoughness.roughnessFactor,vertexColors:true});m.name=d.materials[p.material].name;m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>`original-patina-${mi}`;
 for(const [k,i]of Object.entries(p.attributes))geom.setAttribute(({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',TANGENT:'tangent',COLOR_0:'color'}as Record<string,string>)[k],acc(i as number));geom.setIndex(acc(p.indices));
 if(!geom.hasAttribute('color')){const a=ordered.findIndex(x=>x.mi===mi&&x.pi===0),off=ordered.slice(0,a).reduce((x,y)=>x+y.count,0),count=geom.getAttribute('position').count;const col=new Uint8Array(count*3);for(let k=0;k<count;k++)col.fill(Math.round(255-(255-rawAO[off+k])*.26),k*3,k*3+3);geom.setAttribute('color',new BufferAttribute(col,3,true));}
 const mesh=new Mesh(geom,m);mesh.position.set(-7,4,2);mesh.rotation.y=.078;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);const attrs=Object.fromEntries(Object.entries(geom.attributes).map(([k,a])=>[k,sha(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))]));sources.push({mesh,orig:geom,mat:m,ix:Array.from(geom.getIndex()!.array),ord:specIndex,attrs});
}
const gains=new WeakMap<MeshStandardMaterial,readonly number[]>();installRedIndexReview(root,gains);root.updateMatrixWorld(true);let selected=0,retained=0;const rows=[];
for(const s of sources){const spec=redIndexSpecs[s.ord];assert.equal(s.mesh.material,s.mat);assert.equal(s.mesh.children.length,spec.pairs.length);assert.deepEqual(Array.from(s.orig.getIndex()!.array),s.ix);const old=s.orig.getIndex()!.array as Uint16Array;const proof=partitionRedIndices(old,spec.pairs.map(x=>x.ords));assert.deepEqual(Array.from(s.mesh.geometry.getIndex()!.array),Array.from(proof.retained));const meshes=[s.mesh,...s.mesh.children as Mesh[]];for(const [i,m]of meshes.entries()){
 assert.deepEqual(m.matrixWorld.elements,s.mesh.matrixWorld.elements);assert.equal(m.castShadow,s.mesh.castShadow);assert.equal(m.receiveShadow,s.mesh.receiveShadow);
 for(const [key,a]of Object.entries(s.orig.attributes)){assert.equal(m.geometry.getAttribute(key),a);assert.equal(sha(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength)),s.attrs[key]);}
 if(i>0){const mat=m.material as MeshStandardMaterial;assert.notEqual(mat,s.mat);assert.equal(mat.map,s.mat.map);assert.equal(mat.normalMap,s.mat.normalMap);assert.equal(mat.onBeforeCompile,s.mat.onBeforeCompile);assert.equal(mat.customProgramCacheKey,s.mat.customProgramCacheKey);assert.deepEqual(gains.get(mat),spec.pairs[i-1].gain);assert.deepEqual(Array.from(m.geometry.getIndex()!.array),Array.from(proof.selected[i-1]));selected+=m.geometry.getIndex()!.count/3;} else retained+=m.geometry.getIndex()!.count/3;
 }rows.push({mesh:s.ord===0?9:29,sourceTriangles:s.ix.length/3,retained:proof.retained.length/3,selected:proof.selected.flatMap(a=>Array.from(a)).length/3,attributeHashes:s.attrs});
}
assert.equal(selected,12);assert.equal(retained,1256);assert.equal(selected+retained,1268);assert.throws(()=>partitionRedIndices(new Uint16Array([0,1,2]),[[0,0]]));
console.log(JSON.stringify({sourceGLB:sha(bytes),sourceAO:sha(rawAO),sourceTraversalCounts:ordered.length,sourceVertices:ordered.reduce((a,b)=>a+b.count,0),selected,retained,allOriginalTrianglesExact:true,allAttributeObjectAndByteIdentity:true,retainedOriginalMaterialIdentity:true,clonePBRAndShaderHookIdentity:true,childWorldTransformIdentity:true,rows,renderPending:true},null,2));


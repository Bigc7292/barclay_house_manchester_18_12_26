import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import manifest from './externalFirstManifest.json';
import {filteredIndices} from './externalFirstReview';
const root=new URL('../../public/',import.meta.url);
function glb(relative:string){const bin=fs.readFileSync(new URL(relative,root));return {bin,j:JSON.parse(bin.subarray(20,20+bin.readUInt32LE(12)).toString())};}
const digest=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
test('Entrance lower pillar review only masks exact source primitive and leaves source index order',()=>{
 const {bin,j}=glb('stage/plain.glb');assert.equal(digest(bin),'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4');
 assert.equal(j.nodes[39].mesh,35);assert.equal(j.nodes[39].name,'EntranceMarkedHistorical');
 const p=j.meshes[35].primitives[1], a=j.accessors[p.indices],v=j.bufferViews[a.bufferView];
 assert.equal(a.count,24156);assert.equal(j.materials[p.material].name,'Portland stone carved entrance relief');
 const masks=manifest.canonicalMasks.filter(m=>m.mesh===35&&m.primitive===1);assert.equal(masks.length,1);const mask=masks[0];
 assert.equal(mask.expectedTriangles,8052);assert.deepEqual(mask.triangles,[...Array.from({length:3132},(_,i)=>192+i),...Array.from({length:3132},(_,i)=>3516+i)]);
 const offset=20+bin.readUInt32LE(12)+8+(v.byteOffset??0)+(a.byteOffset??0);const source=Array.from({length:a.count},(_,i)=>a.componentType===5125?bin.readUInt32LE(offset+4*i):bin.readUInt16LE(offset+2*i));
 const expected=source.filter((_,i)=>!((Math.floor(i/3)>=192&&Math.floor(i/3)<3324)||(Math.floor(i/3)>=3516&&Math.floor(i/3)<6648)));
 assert.deepEqual([...filteredIndices(source,mask)],expected);assert.equal(expected.length,5364);
});
test('Entrance isolated add-on has exact bytes and UV1-only projected weather; no external images',()=>{
 const asset=manifest.add.find(a=>a.url.endsWith('/entrance-pillars-review-overlay.glb'));assert.ok(asset);assert.equal(asset.bytes,1218420);
 const {bin,j}=glb('review-external-first/entrance-pillars-review-overlay.glb');assert.equal(bin.length,asset.bytes);assert.equal(digest(bin),asset.sha256);assert.equal(asset.sha256,'13af0a9c6848aa6f6b1a3288bbb12f84fecaffce11ef082553ec16dea569a0b3');
 assert.ok(j.meshes.flatMap((m:any)=>m.primitives).every((p:any)=>p.attributes.TEXCOORD_0!==undefined&&p.attributes.TEXCOORD_1!==undefined));
 assert.ok(j.images.every((i:{uri?:string})=>!i.uri));
 const triangles=j.meshes.flatMap((m:any)=>m.primitives).reduce((n:number,p:any)=>n+j.accessors[p.indices].count/3,0);assert.equal(triangles,31696);
 assert.ok(j.materials.some((m:any)=>m.pbrMetallicRoughness?.baseColorTexture?.texCoord===1));
});

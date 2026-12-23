import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Matrix4,Quaternion,Vector3} from 'three';
import {BARCLAY_ENTRANCE_MARKER,BARCLAY_ENTRANCE_THRESHOLD_XZ,BARCLAY_ORIGIN,localXZToLatLng} from './barclayGeo';
import {anchor,mapModelOrientation,footprint,canonicalNativeAssetForSearch} from '../utils/nativeReplacement';

test('entrance pin is the exact model-derived ground threshold midpoint, not building origin or camera',()=>{
 const raw=readFileSync('public/hybrid/canonical-review/native-scene-v3-packed.glb');assert.equal(createHash('sha256').update(raw).digest('hex'),'6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03');
 const n=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+n).toString()),bin=raw.subarray(28+n),node=doc.nodes[39];
 assert.equal(node.name,'EntranceMarkedHistorical');assert.equal(node.mesh,35);assert.ok(doc.scenes[doc.scene??0].nodes.includes(39));
 const primitive=doc.meshes[35].primitives[2];assert.equal(doc.materials[primitive.material].name,'Portland stone threshold, weathered');
 const acc=doc.accessors[primitive.attributes.POSITION],v=doc.bufferViews[acc.bufferView],idx=doc.accessors[primitive.indices],iv=doc.bufferViews[idx.bufferView];assert.equal(acc.type,'VEC3');assert.equal(acc.componentType,5126);assert.ok([5123,5125].includes(idx.componentType));
 const used=new Set<number>();for(let i=0;i<idx.count;i++){const off=(iv.byteOffset??0)+(idx.byteOffset??0)+i*(idx.componentType===5123?2:4);used.add(idx.componentType===5123?bin.readUInt16LE(off):bin.readUInt32LE(off));}
 const points=[...used].map(i=>{const o=(v.byteOffset??0)+(acc.byteOffset??0)+i*(v.byteStride??12);return new Vector3(bin.readFloatLE(o),bin.readFloatLE(o+4),bin.readFloatLE(o+8));});
 const frontZ=Math.max(...points.map(p=>p.z)),front=points.filter(p=>Math.abs(p.z-frontZ)<1e-4),lowY=Math.min(...front.map(p=>p.y)),edge=front.filter(p=>Math.abs(p.y-lowY)<1e-4);assert.ok(edge.length>=2);const x=(Math.min(...edge.map(p=>p.x))+Math.max(...edge.map(p=>p.x)))/2;
 const local=new Vector3(x,lowY,frontZ),matrix=new Matrix4().compose(new Vector3(...node.translation),new Quaternion(...node.rotation),new Vector3(...(node.scale??[1,1,1]))),world=local.applyMatrix4(matrix);assert.ok(Math.abs(world.x-BARCLAY_ENTRANCE_THRESHOLD_XZ[0])<1e-6);assert.ok(Math.abs(world.z-BARCLAY_ENTRANCE_THRESHOLD_XZ[1])<1e-6);assert.ok(Math.abs(world.y-.02)<1e-6);
 const geo=localXZToLatLng(world.x,world.z);assert.equal(BARCLAY_ENTRANCE_MARKER.altitude,0);assert.ok(Math.abs(geo.lat-BARCLAY_ENTRANCE_MARKER.lat)<1e-10);assert.ok(Math.abs(geo.lng-BARCLAY_ENTRANCE_MARKER.lng)<1e-10);assert.ok(Math.hypot(...BARCLAY_ENTRANCE_THRESHOLD_XZ)>10);
 assert.notEqual(BARCLAY_ENTRANCE_MARKER.lat,BARCLAY_ORIGIN.lat);assert.notEqual(BARCLAY_ENTRANCE_MARKER.lng,BARCLAY_ORIGIN.lng);
});
test('entrance marker never relocates the separately protected native model anchor or footprint',()=>{
 assert.deepEqual(anchor,{lat:53.47415,lng:-2.24419});assert.deepEqual(mapModelOrientation,{heading:0,tilt:270,roll:0});assert.equal(footprint.length,13);assert.deepEqual(canonicalNativeAssetForSearch(''),{path:'/hybrid/canonical-review/native-scene-v3-packed.glb',bytes:22511836,rangeBytes:196608});assert.equal(BARCLAY_ENTRANCE_MARKER.altitude,0);
});

test('only the Barclay marker uses the derived threshold ground clamp and retains label/popover action',()=>{
 const source=readFileSync('src/components/GoogleMap3DSurroundings.tsx','utf8');const start=source.indexOf('{showBarclayPin && (');const end=source.indexOf('</Marker3D>',start);assert.ok(start>=0&&end>start);const marker=source.slice(start,end);
 assert.ok(marker.includes('position={BARCLAY_ENTRANCE_MARKER}'));assert.ok(marker.includes('altitudeMode={AltitudeMode.CLAMP_TO_GROUND}'));assert.ok(!marker.includes('extruded'));assert.ok(marker.includes('label="Barclay House"'));assert.ok(marker.includes('handleBarclayMarkerRef'));assert.ok(marker.includes("prev === 'barclay' ? null : 'barclay'"));
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {g13AuthoredBeddingRequested,useG13AuthoredBedding,parseAuthoredBedding,buildAuthoredBedding,originalRunnerHead,G13_AUTHORED_BEDDING_SHA,G13_AUTHORED_BEDDING_URL,createAuthoredBeddingCache} from './g13AuthoredBedding';
import {existingDuvetMeshHeight} from './g13BedroomSoftReview';
import {makeG13BedroomStyle,G13_BED_DONOR_ENVELOPE} from './g13BedroomStyleReview';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
const binary=()=>{const b=readFileSync(new URL('../../public'+G13_AUTHORED_BEDDING_URL,import.meta.url));assert.equal(createHash('sha256').update(b).digest('hex'),G13_AUTHORED_BEDDING_SHA);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) as ArrayBuffer;};
const parts=()=>{const p=parseAuthoredBedding(binary());assert.ok(p);return p;};
const attrs=(g:THREE.BufferGeometry)=>Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,Array.from(v.array)]));
test('authored flag strict canonical selected G13; any known initial G13 room; rollback remains prior',()=>{
 for(const p of ['g13_overview','g13_lounge','g13_kitchen','g13_bed1','g13_bed2','g13_bath']){const q=`?space=lowergf&unit=g13&preset=${p}&g13BedroomStyleReview=1&g13BedroomSoftReview=1&g13AuthoredBeddingReview=1`;assert.equal(g13AuthoredBeddingRequested(q,p),true);for(const bad of [q.replace('unit=g13','unit=g12'),q.replace('space=lowergf','space=building'),q.replace('g13AuthoredBeddingReview=1','g13AuthoredBeddingReview=%31'),q.replace('&g13BedroomSoftReview=1',''),q+'&unit=g13',q+'&g13AuthoredBeddingReview=0'])assert.equal(g13AuthoredBeddingRequested(bad,p),false);}
 for(const f of LOWER_GF_FURNITURE)assert.equal(useG13AuthoredBedding(f.id,true),f.id==='g13_bed1'||f.id==='g13_bed2');
});
test('verified geometry-only binary exact, parser fail-closed, no published donor materials',()=>{
 const p=parts();assert.deepEqual(p.map(x=>x.indices.length/3),[16665,3350,3367]);const bad=binary();new DataView(bad).setUint32(0,0);assert.equal(parseAuthoredBedding(bad),null);assert.equal(parseAuthoredBedding(binary().slice(0,100)),null);assert.ok(p.every(x=>Array.from(x.positions).every(Number.isFinite)));
});
test('candidate all original collider & approved visible vertices/UVs/normals unchanged; exact fit and rollback',()=>{
 for(const id of ['g13_bed1','g13_bed2']){
  const baseline=makeG13BedroomStyle(id,true)!;const original=attrs(baseline.mesh.geometry),groups=JSON.stringify(baseline.mesh.geometry.groups),sides=(baseline.mesh.material as THREE.Material[]).map(m=>m.side);
  const parent=new THREE.Group();parent.add(baseline.mesh);const candidate=baseline.applyAuthoredBedding!(parts());assert.ok(candidate);
  assert.deepEqual(attrs(baseline.mesh.geometry),original);assert.equal(JSON.stringify(baseline.mesh.geometry.groups),groups);
  assert.ok(baseline.mesh.visible);assert.ok((baseline.mesh.material as THREE.Material[]).every((m,i)=>!m.visible&&!m.depthWrite&&!m.colorWrite&&m.side===sides[i]));assert.equal(baseline.mesh.castShadow,false);
  const keep=candidate.group.children.find(x=>x.name==='G13_Approved_Frame_Mattress_And_Throw') as THREE.Mesh;assert.deepEqual(attrs(keep.geometry),original);
  const old=JSON.parse(groups) as {start:number;count:number;materialIndex:number}[];for(const g of old.filter(x=>[0,1,4].includes(x.materialIndex))){const group=keep.geometry.groups.find(x=>x.materialIndex===g.materialIndex)!;assert.equal(group.count,g.count);assert.deepEqual(Array.from(keep.geometry.index!.array.slice(group.start,group.start+group.count)),Array.from({length:g.count},(_,i)=>g.start+i));};
  parent.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(parent),size=box.getSize(new THREE.Vector3());size.toArray().forEach((v,i)=>assert.ok(Math.abs(v-G13_BED_DONOR_ENVELOPE[i])<1e-6));
  assert.equal(baseline.applyAuthoredBedding!(parts()),null);for(const r of [...baseline.resources,...candidate.resources])r.dispose();
 }
});
test('every sampled quilt triangle under fixed blue runner stays below exact original support clearance',()=>{
 for(const id of ['g13_bed1','g13_bed2']){const built=buildAuthoredBedding(parts(),id)!;const g=built.quilt,a=g.getAttribute('position'),i=g.index!;let max=-Infinity,sampled=0;
  // Existing approved runner already passed >2 mm support clearance in exact prior tests.
  for(let k=0;k<i.count;k+=3){let v0=new THREE.Vector3().fromBufferAttribute(a,i.getX(k)),v1=new THREE.Vector3().fromBufferAttribute(a,i.getX(k+1)),v2=new THREE.Vector3().fromBufferAttribute(a,i.getX(k+2));for(const [u,v] of [[0,0],[1,0],[0,1],[.5,.5],[.5,0],[0,.5],[1/3,1/3]]){const p=v0.clone().multiplyScalar(1-u-v).addScaledVector(v1,u).addScaledVector(v2,v);if(p.z>=originalRunnerHead(p.x,id)){sampled++;max=Math.max(max,p.y-existingDuvetMeshHeight(p.x,p.z));}}}
  assert.ok(sampled>100);assert.ok(max<.001,`${id} sampled deviation above support ${max}`);console.log(id,'under throw samples',sampled,'max above original underlay',max);built.quilt.dispose();built.pillows.dispose();
 }
});
test('one shared byte request; failed and disposed cache do not apply candidate',async()=>{let n=0,applied=0;let resolve!:(b:ArrayBuffer)=>void;const cache=createAuthoredBeddingCache(()=>{n++;return new Promise(r=>{resolve=r;});},()=>false);cache.subscribe(()=>applied++);cache.subscribe(()=>applied++);assert.equal(n,1);resolve(binary());await new Promise(r=>setTimeout(r,0));assert.equal(applied,2);let dead=false;const canceled=createAuthoredBeddingCache(async()=>binary(),()=>dead);canceled.subscribe(()=>assert.fail());dead=true;await new Promise(r=>setTimeout(r,0));const failure=createAuthoredBeddingCache(async()=>new ArrayBuffer(3),()=>false);failure.subscribe(()=>assert.fail());await new Promise(r=>setTimeout(r,0));});

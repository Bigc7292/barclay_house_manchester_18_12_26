import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { g13BedroomSoftRequested,useG13BedroomSoft,loftPillow,existingDuvetMeshHeight,makeFluffyFootRunner,createTeddyCache,configureTeddyMap,G13_TEDDY_MAPS,type TeddyMaps,type TeddyRole } from './g13BedroomSoftReview';
import { G13_BED_DONOR_ENVELOPE,makeG13BedroomStyle } from './g13BedroomStyleReview';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';

const read=(n:string)=>readFileSync(new URL(n,import.meta.url),'utf8');
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
test('strict double opt-in on G13 only; both exact bed slots, no other unit',()=>{
 const yes='?g13BedroomStyleReview=1&g13BedroomSoftReview=1';
 for(const q of ['', '?g13BedroomSoftReview=1','?g13BedroomStyleReview=1','?g13BedroomStyleReview=1&g13BedroomSoftReview=0','?g13BedroomStyleReview=%31&g13BedroomSoftReview=1','?g13BedroomStyleReview=1&g13BedroomSoftReview=%31',yes+'&g13BedroomSoftReview=1',yes+'&g13BedroomStyleReview=0'])assert.equal(g13BedroomSoftRequested(q,'g13_bed1'),false);
 assert.equal(g13BedroomSoftRequested(yes,'g13_bed1'),true);assert.equal(g13BedroomSoftRequested(yes,'g13_bed2'),true);assert.equal(g13BedroomSoftRequested(yes,'g12_bed1'),false);
 for(const f of LOWER_GF_FURNITURE)assert.equal(useG13BedroomSoft(f.id,true),['g13_bed1','g13_bed2'].includes(f.id));
 assert.equal(useG13BedroomSoft('g13_bed1',false),false);
});
function checkClosed(g:THREE.BufferGeometry){
 const pos=g.getAttribute('position'),idx=g.index!,edges=new Map<string,number>();let minArea=Infinity;
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3();
 for(let i=0;i<idx.count;i+=3){const v=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];assert.equal(new Set(v).size,3);a.fromBufferAttribute(pos,v[0]);b.fromBufferAttribute(pos,v[1]);c.fromBufferAttribute(pos,v[2]);minArea=Math.min(minArea,ab.subVectors(b,a).cross(ac.subVectors(c,a)).length()*.5);
 for(let j=0;j<3;j++){const x=v[j],y=v[(j+1)%3],k=x<y?`${x}:${y}`:`${y}:${x}`;edges.set(k,(edges.get(k)??0)+1);}}
 assert.ok(minArea>1e-10,`degenerate triangle ${minArea}`);assert.ok([...edges.values()].every(n=>n===2),'closed manifold edge incidence');
}
test('lofted pillows have a closed seam, full soft loft and asymmetric shape, no box',()=>{
 const p=loftPillow(.36,.16,.23,3.1),q=loftPillow(.36,.16,.23,6.7);checkClosed(p);checkClosed(q);
 assert.notDeepEqual(p.getAttribute('position').array,q.getAttribute('position').array);
 const b=p.boundingBox!,s=b.getSize(new THREE.Vector3());assert.ok(s.y>.12&&s.y<.20);assert.ok(s.x<=.37&&s.z<=.24);
 const y=Array.from(p.getAttribute('position').array).filter((_,i)=>i%3===1);assert.ok(new Set(y.map(v=>+v.toFixed(4))).size>200);
 p.dispose();q.dispose();
});
test('fluffy throw is a closed volume; sampled triangles clear the old white duvet',()=>{
 for(const seed of [1.2,2.8]){
  const g=makeFluffyFootRunner(seed);checkClosed(g);const pos=g.getAttribute('position'),idx=g.index!,half=pos.count/2;let min=Infinity;
  for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);if(a>=half||b>=half||c>=half)continue;
   for(const [u,v] of [[0,0],[1,0],[0,1],[.5,.5],[.5,0],[0,.5],[1/3,1/3]]){const w=1-u-v,x=w*pos.getX(a)+u*pos.getX(b)+v*pos.getX(c),z=w*pos.getZ(a)+u*pos.getZ(b)+v*pos.getZ(c),y=w*pos.getY(a)+u*pos.getY(b)+v*pos.getY(c);min=Math.min(min,y-existingDuvetMeshHeight(x,z));}}
  assert.ok(min>.002,`runner underside minimum clearance ${min}`);g.dispose();
 }
});
function groupValues(m:THREE.Mesh,name:string){const mats=m.material as THREE.Material[],g=m.geometry.groups.find(x=>mats[x.materialIndex!].name===name)!;return Array.from(m.geometry.getAttribute('position').array.slice(g.start*3,(g.start+g.count)*3));}
test('original frame/headboard, feet, original white duvet and original white pillows are bit-exact; extra cushions/throw only',()=>{
 for(const id of ['g13_bed1','g13_bed2']){
  const old=makeG13BedroomStyle(id)!,next=makeG13BedroomStyle(id,true)!;assert.ok(next);
  assert.equal(next.partNames.filter(n=>n.startsWith('Extra ')).length,2);assert.equal(next.partNames.filter(n=>n.startsWith('Soft ')).length,4);
  assert.deepEqual(next.partNames.filter(n=>!n.startsWith('Extra ')),old.partNames);
  for(const name of ['G13_Original_Navy_Upholstery','G13_Original_Dark_Foot','G13_Original_Draped_Duvet'])assert.deepEqual(groupValues(next.mesh,name),groupValues(old.mesh,name));
  const priorWhite=groupValues(old.mesh,'G13_Original_White_Bedding');assert.deepEqual(groupValues(next.mesh,'G13_Original_White_Bedding').slice(0,priorWhite.length),priorWhite);
  const b=new THREE.Box3().setFromObject(next.mesh);b.getSize(new THREE.Vector3()).toArray().forEach((v,i)=>near(v,G13_BED_DONOR_ENVELOPE[i]));near(b.min.y,0);
  const f=LOWER_GF_FURNITURE.find(x=>x.id===id)!;const parent=new THREE.Group();parent.position.fromArray(f.position);parent.rotation.y=f.rotY;parent.scale.fromArray(f.scale??[1,1,1]);parent.add(next.mesh);parent.updateMatrixWorld(true);
  const world=new THREE.Box3().setFromObject(next.mesh),orig=new THREE.Box3().setFromObject(old.mesh).applyMatrix4(parent.matrixWorld);for(let i=0;i<3;i++){near(world.min.getComponent(i),orig.min.getComponent(i));near(world.max.getComponent(i),orig.max.getComponent(i));}
  const throwMat=(next.mesh.material as THREE.MeshPhysicalMaterial[]).find(m=>m.name==='G13_Original_Navy_Throw')!;assert.ok(throwMat.normalMap instanceof THREE.DataTexture);assert.equal(throwMat.map,null);
  for(const r of [...old.resources,...next.resources])r.dispose();
 }
});
test('viewer and builder gate the new soft flag; existing review remains rollback',()=>{
 const v=read('../components/ThreeLowerGfViewer.tsx'),b=read('./buildLowerGfScene.ts');assert.match(v,/g13BedroomSoftRequested\(window.location.search, activePresetRef.current\)/);assert.match(b,/g13BedroomSoftReview = false/);assert.match(b,/makeG13BedroomStyle\(f.id, g13BedroomSoftReview\)/);assert.match(b,/!furnGroup.userData.provisionalG13BedStyle/);
});

test('official CC0 files exact, single shared three-map load, atomic application and fail closed',()=>{
 const hashes={diffuse:'3e524df3f6b35bfd87b71ed6a1e2d0c96797e55ec4c1a5b2f7c4332b635a1d79',normal:'a6cea84bddf31c9d4643a25a09c3ec8fa8884e3c3e2d8ac291623e3f702159b8',roughness:'b6e3c3eba019ec5d97b690c97fc602891d29de2428b536c0cc8b814e7c23520b'};
 for(const role of Object.keys(G13_TEDDY_MAPS) as TeddyRole[])assert.equal(createHash('sha256').update(readFileSync(new URL('../../public'+G13_TEDDY_MAPS[role],import.meta.url))).digest('hex'),hashes[role]);
 const pending=new Map<TeddyRole,(t:THREE.Texture)=>void>();let loads=0,applies=0;
 const cache=createTeddyCache((r,ready)=>{loads++;pending.set(r,ready)},()=>false);
 const a=makeG13BedroomStyle('g13_bed1',true)!,b=makeG13BedroomStyle('g13_bed2',true)!,off=makeG13BedroomStyle('g13_bed1')!;
 assert.equal(off.applyTeddyMaps,undefined);assert.equal(loads,0);
 for(const p of [a,b])cache.subscribe(m=>{assert.equal(p.applyTeddyMaps?.(m),true);applies++});
 assert.equal(loads,3);assert.equal(applies,0);
 const maps={} as TeddyMaps;for(const role of Object.keys(G13_TEDDY_MAPS) as TeddyRole[]){const t=new THREE.Texture({width:1024,height:1009});maps[role]=configureTeddyMap(t,role,4);pending.get(role)!(t);if(role!=='roughness')assert.equal(applies,0);}
 assert.equal(applies,2);assert.equal(maps.diffuse.colorSpace,THREE.SRGBColorSpace);assert.equal(maps.normal.colorSpace,THREE.NoColorSpace);
 for(const p of [a,b]){const m=(p.mesh.material as THREE.MeshPhysicalMaterial[]).find(x=>x.name==='G13_Original_Navy_Throw')!;assert.equal(m.map,maps.diffuse);assert.equal(m.normalMap,maps.normal);assert.equal(m.roughnessMap,maps.roughness);}
 const bad=createTeddyCache((r,ok,fail)=>r==='normal'?fail():ok(maps[r]),()=>false);bad.subscribe(()=>assert.fail('failed batch applied'));
 for(const p of [a,b,off])for(const r of p.resources)r.dispose();for(const t of Object.values(maps))t.dispose();
});

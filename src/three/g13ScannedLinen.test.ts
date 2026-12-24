import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeG13ModernSofa, G13_CURRENT_SOFA_ENVELOPE, G13_PROTOTYPE_BLUE } from './g13ModernSofa';
import { configureG13LinenTexture, G13_LINEN_TILE_M, G13_LINEN_MAP_URLS, g13DarkLinenRequested, g13DarkLinenTintLinear, g13LinenRequested, linenMetricUvPlan } from './g13ScannedLinen';

const eq = (a:number,b:number,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const flag='?g13ModernSofaReview=1&g13LinenReview=1';
function maps() {
  // Metadata-only mock; no source image or actual WebGL upload in CPU tests.
  const mk=(role:'diffuse'|'normal'|'roughness')=>configureG13LinenTexture(new THREE.Texture({width:1024,height:1026} as any),role,2);
  return {diffuse:mk('diffuse'),normal:mk('normal'),roughness:mk('roughness')};
}
test('linen loading gate exact dual review and selected G13 only',()=>{
  assert.equal(g13LinenRequested(flag,'g13_lounge'),true);
  for(const q of ['', '?g13ModernSofaReview=1','?g13LinenReview=1','?g13ModernSofaReview=1&g13LinenReview=%31',flag+'&g13LinenReview=1'])assert.equal(g13LinenRequested(q,'g13_lounge'),false);
  for(const p of ['g12_lounge','g11_lounge','lgf_all','i_living'])assert.equal(g13LinenRequested(flag,p),false);
  const base=makeG13ModernSofa();assert.equal(base.applyScannedLinen,undefined);
  for(const r of base.resources)r.dispose();
});
test('three verified derivatives and manifest exact bytes/hash; physical anisotropic tile ratio',()=>{
  const m=JSON.parse(readFileSync('docs/g13-scanned-linen-manifest.json','utf8'));
  assert.deepEqual(m.physicalTileM,[...G13_LINEN_TILE_M]);assert.equal(m.license,'CC0');
  assert.equal(m.derivatives.maps.length,3);assert.equal(m.derivatives.totalBytes,3220264);
  eq(1024/1026,G13_LINEN_TILE_M[0]/G13_LINEN_TILE_M[1],.0005);
  for(const entry of m.derivatives.maps){
    const raw=readFileSync('public/review-g13-linen/'+entry.file);
    assert.equal(raw.byteLength,entry.bytes);
    assert.equal(createHash('sha256').update(raw).digest('hex'),entry.sha256);
    assert.ok(Object.values(G13_LINEN_MAP_URLS).includes('/review-g13-linen/'+entry.file as any));
  }
});
test('fallback remains navy until all valid images ready; shared texture orientation and linear/sRGB metadata',()=>{
  const p=makeG13ModernSofa(true),seat=p.content.getObjectByName('Sofa_Seat_R') as THREE.Mesh;
  const material=seat.material as THREE.MeshPhysicalMaterial;assert.equal(material.color.getHex(),G13_PROTOTYPE_BLUE);assert.equal(material.map,null);
  const bad=maps();bad.normal.image={width:1024,height:1024};
  assert.equal(p.applyScannedLinen?.(bad),false);assert.equal(material.map,null);assert.equal(material.color.getHex(),G13_PROTOTYPE_BLUE);
  const good=maps();assert.equal(p.applyScannedLinen?.(good),true);
  assert.equal(material.color.getHex(),0xffffff);
  assert.equal(material.map,good.diffuse);assert.equal(material.normalMap,good.normal);assert.equal(material.roughnessMap,good.roughness);
  assert.equal(good.diffuse.colorSpace,THREE.SRGBColorSpace);assert.equal(good.normal.colorSpace,THREE.NoColorSpace);assert.equal(good.roughness.colorSpace,THREE.NoColorSpace);
  for(const t of Object.values(good)){assert.equal(t.flipY,true);assert.equal(t.wrapS,THREE.RepeatWrapping);assert.equal(t.generateMipmaps,true);assert.deepEqual(t.repeat.toArray(),[1,1]);}
  const left=p.content.getObjectByName('Sofa_Seat_L') as THREE.Mesh;
  assert.equal((left.material as THREE.MeshPhysicalMaterial).normalMap,good.normal);
  const uv=Array.from(seat.geometry.getAttribute('uv').array);assert.equal(p.applyScannedLinen?.(good),true);assert.deepEqual(Array.from(seat.geometry.getAttribute('uv').array),uv);
  for(const r of [...p.resources,...Object.values(good),...Object.values(bad)])r.dispose();
});
test('fitted physical UV ratios vary correctly on each face; collider geometry and full envelope remain exact',()=>{
  const p=makeG13ModernSofa(true),seat=p.content.getObjectByName('Sofa_Seat_R') as THREE.Mesh;
  const priorUv=Array.from(seat.geometry.getAttribute('uv').array),plan=linenMetricUvPlan(seat)!;
  assert.equal(plan.length,6);
  const boundsBefore=new THREE.Box3().setFromObject(p.content),size=boundsBefore.getSize(new THREE.Vector3()).toArray();
  size.forEach((v,i)=>eq(v,G13_CURRENT_SOFA_ENVELOPE[i]));
  const oldColliders=p.colliders.map(m=>({name:m.name,positions:Array.from(m.geometry.getAttribute('position').array),bounds:new THREE.Box3().setFromObject(m)}));
  const pillow=p.content.getObjectByName('Sofa_Scatter_R') as THREE.Mesh,oldPillow=Array.from(pillow.geometry.getAttribute('position').array);
  const mapsReady=maps();assert.ok(p.applyScannedLinen?.(mapsReady));
  const uv=seat.geometry.getAttribute('uv');
  for(const face of plan) {
    const i=face.start,j=face.start+Math.floor(face.count/2);
    eq(uv.getX(i)-uv.getX(j),(priorUv[i*2]-priorUv[j*2])*face.repeatU,1e-5);
    eq(uv.getY(i)-uv.getY(j),(priorUv[i*2+1]-priorUv[j*2+1])*face.repeatV,1e-5);
  }
  // Top U = 0.84 raw seat width * normalized content X / real tile width.
  eq(plan[2].repeatU,.84*p.content.scale.x/G13_LINEN_TILE_M[0],1e-5);
  eq(plan[2].repeatV,.68*p.content.scale.z/G13_LINEN_TILE_M[1],1e-5);
  assert.equal(p.colliders.length,oldColliders.length);
  for(let i=0;i<p.colliders.length;i++){
    const m=p.colliders[i],old=oldColliders[i];assert.equal(m.name,old.name);assert.deepEqual(Array.from(m.geometry.getAttribute('position').array),old.positions);
    // Seam is a sibling, never a collider descendant. Recursive world Box3
    // used by actual Walk must remain bit-equivalent to prior geometry.
    const own=new THREE.Box3().setFromObject(m);assert.ok(own.min.distanceTo(old.bounds.min)<1e-9&&own.max.distanceTo(old.bounds.max)<1e-9);
  }
  const after=new THREE.Box3().setFromObject(p.content);assert.ok(after.min.distanceTo(boundsBefore.min)<1e-6);assert.ok(after.max.distanceTo(boundsBefore.max)<1e-6);
  const newPillow=Array.from(pillow.geometry.getAttribute('position').array);
  assert.ok(newPillow.some((v,i)=>v!==oldPillow[i]));assert.ok(Math.max(...newPillow.map((v,i)=>Math.abs(v-oldPillow[i])))<=.0055);
  let seams=0,triangles=0;p.content.traverse(o=>{if(o instanceof THREE.Mesh && /_Review_StitchedEdge$/.test(o.name)){assert.equal(o.visible,true);seams++;triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;}});
  assert.equal(seams,4);assert.ok(triangles<=1600);
  for(const r of [...p.resources,...Object.values(mapsReady)])r.dispose();
});


test('optional dark linen uses measured mean-based linear tint; default and texture identity unchanged',()=>{
  const triple=flag+'&g13DarkLinenReview=1';
  assert.equal(g13DarkLinenRequested(triple,'g13_lounge'),true);
  for(const q of [flag,'?g13DarkLinenReview=1',flag+'&g13DarkLinenReview=%31',triple+'&g13DarkLinenReview=1'])assert.equal(g13DarkLinenRequested(q,'g13_lounge'),false);
  assert.equal(g13DarkLinenRequested(triple,'g12_lounge'),false);
  const tint=g13DarkLinenTintLinear();
  [ .15569518395, .18127369410, .22414892002 ].forEach((v,i)=>eq(tint[i],v));
  const natural=makeG13ModernSofa(true,false),dark=makeG13ModernSofa(true,true),off=makeG13ModernSofa(false,true),m=maps();
  const mat=(p:ReturnType<typeof makeG13ModernSofa>)=>(p.content.getObjectByName('Sofa_Seat_R') as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
  assert.equal(mat(dark).color.getHex(),G13_PROTOTYPE_BLUE);
  assert.equal(off.applyScannedLinen,undefined);
  assert.equal(natural.applyScannedLinen?.(m),true);assert.equal(dark.applyScannedLinen?.(m),true);
  assert.equal(mat(natural).color.getHex(),0xffffff);
  const rgb=mat(dark).color.toArray();rgb.forEach((v,i)=>eq(v,tint[i]));
  assert.equal(mat(dark).map,m.diffuse);assert.equal(mat(dark).normalMap,m.normal);assert.equal(mat(dark).roughnessMap,m.roughness);
  assert.equal(mat(dark).roughness,mat(natural).roughness);assert.deepEqual(mat(dark).normalScale.toArray(),mat(natural).normalScale.toArray());
  const a=new THREE.Box3().setFromObject(natural.content),b=new THREE.Box3().setFromObject(dark.content);
  assert.ok(a.min.distanceTo(b.min)<1e-9&&a.max.distanceTo(b.max)<1e-9);
  for(const r of [...natural.resources,...dark.resources,...off.resources,...Object.values(m)])r.dispose();
});

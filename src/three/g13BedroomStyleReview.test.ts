import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LOWER_GF_FURNITURE, lowerGfFloorYAt } from '../data/lowerGfPlan';
import { LOWER_GF_CORE_REPLACEMENTS, MASTER_ASSET_CATALOG } from '../data/furnishingManifest';
import { G13_BED_DONOR_ENVELOPE, G13_BED_NAVY, G13_BED_WHITE, g13BedroomStyleRequested, makeG13BedroomStyle, useG13BedroomStyle } from './g13BedroomStyleReview';
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const read=(name:string)=>readFileSync(new URL(name,import.meta.url),'utf8');

test('strict raw review query with G13 selected only, exact two bed slots',()=>{
  for(const raw of ['', '?g13BedroomStyleReview=0','?g13BedroomStyleReview=%31','?%6713BedroomStyleReview=1','?g13BedroomStyleReview=1&g13BedroomStyleReview=1','?g13BedroomStyleReview=1&g13BedroomStyleReview=0']) assert.equal(g13BedroomStyleRequested(raw,'g13_bed1'),false);
  for(const preset of ['g13_bed1','g13_bed2','g13_lounge','g13_overview'])assert.equal(g13BedroomStyleRequested('?g13BedroomStyleReview=1',preset),true);
  for(const preset of ['g11_bed','g12_bed1','interior','front','overview'])assert.equal(g13BedroomStyleRequested('?g13BedroomStyleReview=1',preset),false);
  for(const item of LOWER_GF_FURNITURE)assert.equal(useG13BedroomStyle(item.id,true),['g13_bed1','g13_bed2'].includes(item.id));
  assert.equal(useG13BedroomStyle('g13_bed1',false),false);assert.equal(makeG13BedroomStyle('g12_bed1'),null);
});

test('one five-material real collision mesh, navy winged headboard, white pillows and continuous drape fit donor',()=>{
 const prototype=makeG13BedroomStyle('g13_bed1')!;assert.ok(prototype);
 const {mesh,partNames,resources}=prototype; const b=new THREE.Box3().setFromObject(mesh),d=b.getSize(new THREE.Vector3());
 d.toArray().forEach((v,i)=>near(v,G13_BED_DONOR_ENVELOPE[i]));near(b.min.y,0);near(b.min.x+b.max.x,0);near(b.min.z+b.max.z,0);
 assert.equal(partNames.filter(n=>n.startsWith('Wing')).length,2);assert.equal(partNames.filter(n=>n.startsWith('Vertical upholstered')).length,7);
 assert.equal(partNames.filter(n=>n.startsWith('Soft')).length,4);assert.ok(partNames.includes('White draped duvet'));assert.ok(partNames.includes('Navy foot throw'));
 assert.ok(Array.isArray(mesh.material));assert.equal(mesh.material.length,5);assert.equal(mesh.geometry.groups.length,5);
 const mats=mesh.material as THREE.MeshPhysicalMaterial[];assert.ok(mats.some(m=>m.color.getHex()===G13_BED_NAVY));assert.ok(mats.some(m=>m.color.getHex()===G13_BED_WHITE));
 assert.ok(mats.every(m=>!m.map&&!m.normalMap));
 const ray=new THREE.Raycaster(new THREE.Vector3(0,1.6,1.5),new THREE.Vector3(0,-.6,-1).normalize());assert.ok(ray.intersectObject(mesh,false).length>0);
 for(const r of resources)r.dispose();
});

test('unchanged bed anchors, rotation, floor and exact world collision envelope; bed2 stays narrow',()=>{
 for(const id of ['g13_bed1','g13_bed2']){
   const f=LOWER_GF_FURNITURE.find(x=>x.id===id)!;const p=makeG13BedroomStyle(id)!;
   const parent=new THREE.Group();parent.position.fromArray(f.position);parent.rotation.y=f.rotY;parent.scale.fromArray(f.scale??[1,1,1]);parent.add(p.mesh);parent.updateMatrixWorld(true);
   const b=new THREE.Box3().setFromObject(p.mesh);const donor=new THREE.Box3(new THREE.Vector3(-G13_BED_DONOR_ENVELOPE[0]/2,0,-G13_BED_DONOR_ENVELOPE[2]/2),new THREE.Vector3(G13_BED_DONOR_ENVELOPE[0]/2,G13_BED_DONOR_ENVELOPE[1],G13_BED_DONOR_ENVELOPE[2]/2)).applyMatrix4(parent.matrixWorld);
   for(let i=0;i<3;i++){near(b.min.getComponent(i),donor.min.getComponent(i));near(b.max.getComponent(i),donor.max.getComponent(i));}
   near(b.min.y,f.position[1]);near(lowerGfFloorYAt(f.position[0],f.position[2]),f.position[1]);assert.ok(f.collidable);
   if(id==='g13_bed1'){assert.deepEqual(f.position,[-8.58,-.7,3.635]);assert.equal(f.rotY,3.1416);}else{assert.deepEqual(f.position,[-3.105,-.7,-2.75]);assert.equal(f.rotY,-1.4121);assert.deepEqual(f.scale,[.74,1,.95]);near(G13_BED_DONOR_ENVELOPE[0]*parent.scale.x,1.037749503384006);}
   for(const r of p.resources)r.dispose();
 }
});

test('default donor/fallback and bounds untouched; actual successful prototype alone suppresses donor and preserves Inspect',()=>{
 const viewer=read('../components/ThreeLowerGfViewer.tsx'),scene=read('./buildLowerGfScene.ts'),inspection=read('./inspectSpecs.ts');
 assert.match(viewer,/g13BedroomStyleRequested\(window.location.search, activePresetRef.current\)/);assert.match(scene,/g13BedroomStyleReview = false/);
 assert.match(scene,/if \(useG13BedroomStyle\(f.id, g13BedroomStyleReview\)\) \{\s*const prototype = makeG13BedroomStyle\(f.id, g13BedroomSoftReview\);\s*if \(prototype\)/);
 assert.match(scene,/slot.name = `AssetSlot_\$\{f.id\}`/);assert.match(scene,/if \(f.collidable\) collidableMeshes.push\(prototype.mesh\)/);
 assert.match(scene,/!furnGroup.userData.provisionalG13BedStyle/);assert.match(scene,/proceduralFallback: furnGroup/);assert.match(scene,/hideFallbackOnLoad: coreRule.hideProceduralGroup !== false/);
 assert.equal(LOWER_GF_CORE_REPLACEMENTS.double_bed.assetKey,'double_bed');assert.match(MASTER_ASSET_CATALOG.double_bed.url!,/GothicBed_01_1k.gltf$/);
 assert.match(inspection,/Source-owned visual prototype/);assert.match(inspection,/not surveyed or installed specification/);
});

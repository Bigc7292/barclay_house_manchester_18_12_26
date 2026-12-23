import assert from 'node:assert/strict';
import fs from 'node:fs';
import {transformSync} from 'esbuild';
import * as THREE from 'three';
import {fidelity2Transform,buildDetailedExistingSlot,strictFidelityFetch} from './g13-rights-fidelity2-policy.mjs';
import {fidelityTransform} from './g13-rights-fidelity-policy.mjs';
const manifest=fs.readFileSync('src/data/furnishingManifest.ts','utf8');
const cases=[
 ['g13_dining_pendant','dining_pendant',[.58,.72,.58],'top_center'],
 ['g13_floor_lamp','floor_lamp',[.46,1.64,.46]],
 ['g13_ctable','coffee_table',[1.14,.43,.72]],
 ['g13_tv','tv_console',[1.4,.74,.44]],
 ['g13_ctable_prop_0','coffee_table_bowl',[.28,.09,.28]],
 ['g13_ctable_prop_1','coffee_table_bowl_small',[.15,.08,.15]],
 ['g13_ctable_prop_2','coffee_table_candles',[.19,.16,.08]],
 ['g13_kettle','kitchen_kettle',[.22,.24,.18]],
 ['g13_toaster','toaster',[.28,.18,.16]],
 ['g13_espresso','espresso_machine',[.26,.32,.34]],
];
for(const [slotId,assetKey,dims,anchorMode='bottom_center'] of cases){
 const catalog=manifest.match(new RegExp('  '+assetKey+': \\{[\\s\\S]*?targetDimsM: \\[([^\\]]+)\\][\\s\\S]*?anchorMode: \'([^\']+)\''));assert.ok(catalog);
 assert.deepEqual(catalog[1].split(',').map(Number),dims);assert.equal(catalog[2],anchorMode);
 const slot=new THREE.Group(),targets=[];
 assert.equal(buildDetailedExistingSlot(THREE,slot,{slotId,assetKey,collidable:true,collidableTargets:targets},{anchorMode},dims),true);
 const box=new THREE.Box3().setFromObject(slot),off=anchorMode==='top_center'?-dims[1]:0;
 assert.ok(box.min.x>=-dims[0]/2-1e-6&&box.max.x<=dims[0]/2+1e-6&&box.min.y>=off-1e-6&&box.max.y<=off+dims[1]+1e-6&&box.min.z>=-dims[2]/2-1e-6&&box.max.z<=dims[2]/2+1e-6);
 assert.ok(slot.children.every(m=>!m.material.map&&m.isMesh));assert.ok(!slot.children.some(o=>o.isLight));assert.equal(slot.children.length,targets.length);
 console.log(slotId,slot.children.length,'bounded procedural parts PASS');
}
const unchanged=new THREE.Group();
assert.equal(buildDetailedExistingSlot(THREE,unchanged,{slotId:'g13_range_cooker',assetKey:'kitchen_range_cooker'},{anchorMode:'bottom_center'},[.595,.9,.64]),false);
assert.equal(buildDetailedExistingSlot(THREE,unchanged,{slotId:'g12_floor_lamp',assetKey:'floor_lamp'},{anchorMode:'bottom_center'},[.46,1.64,.46]),false);
assert.equal(unchanged.children.length,0);
assert.throws(()=>buildDetailedExistingSlot(THREE,new THREE.Group(),{slotId:'g13_tv',assetKey:'tv_display'},{anchorMode:'bottom_center'},[1.4,.74,.44]),/Unexpected/);
for(const p of ['src/three/barclayAssetLoader.ts','src/three/buildLowerGfScene.ts']){
 const source=fs.readFileSync(p,'utf8'),v1=fidelityTransform(source,'/'+p),v2=fidelity2Transform(source,'/'+p);assert.notEqual(v1,v2);transformSync(v2,{loader:'ts'});
 if(p.endsWith('barclayAssetLoader.ts')){
  assert.match(v2,/const detailedG13 =/);
  assert.match(v2,/new original detailed procedural appliance; exact existing catalog slot/);
  assert.match(v2,/queueMicrotask\(\(\)=>\{ if\(!opts.isDisposed\?\.\(\)\) opts.onLoaded\?\.\(slotGroup,spec,new THREE.Vector3\(w,h,d\)\); \}\)/);
 } else{
  assert.match(v2,/furn.id==='g13_sofa'\|\|furn.id==='g13_dining'\|\|furn.id==='g13_plant'/);
  assert.match(v2,/MASTER_ASSET_CATALOG.plant_floor_tall.targetDimsM/);
 }
}
assert.equal(strictFidelityFetch('http://127.0.0.1:5393/tex/oak_n.jpg','GET',5393,new Set(['/tex/oak_n.jpg']),''),false);
console.log('PASS: exact scoped fixture and source fallback transforms; no extra lights, original request deny retained');

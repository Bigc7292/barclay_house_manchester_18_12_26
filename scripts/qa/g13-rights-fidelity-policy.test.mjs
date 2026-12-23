import assert from 'node:assert/strict';
import fs from 'node:fs';
import {transformSync} from 'esbuild';
import * as THREE from 'three';
import {fidelityTransform,fitOriginalParts,strictFidelityFetch} from './g13-rights-fidelity-policy.mjs';
import {rightsTransform} from './g13-rights-policy.mjs';
const scene='src/three/buildLowerGfScene.ts',loader='src/three/barclayAssetLoader.ts';
for(const p of [scene,loader]){
 const src=fs.readFileSync(p,'utf8'),next=fidelityTransform(src,'/'+p);
 assert.notEqual(next,rightsTransform(src,'/'+p));
 transformSync(next,{loader:'ts'});
 assert.throws(()=>fidelityTransform('','/'+p),/Capture source changed/);
 if(p===scene){
   assert.match(next,/furn.id==='g13_sofa'\|\|furn.id==='g13_dining'/);
   assert.match(next,/else if \(coreRule\) \{/);
   assert.match(next,/cg.position.set\(...spec.localOffset\)/);
   assert.match(next,/cg.rotation.set\(0,LOWER_GF_CORE_REPLACEMENTS.dining_set.decorProps!\[index\+1\].localRotY!,0\)/);
   assert.match(next,/captureVase/);
   assert.match(next,/original solid texel, no source image/);
 } else {
   assert.match(next,/if\(detailedG13\)/);
   assert.match(next,/new original detailed procedural appliance; exact existing catalog slot/);
   assert.match(next,/if\(opts.assetKey!=='tv_display' && spec.renderMode==='model'\)/);
   assert.match(next,/return slotGroup;/);
 }
}
const slot=new THREE.Group();slot.position.set(2,-.7,3);slot.rotation.y=1.2;
const shape=new THREE.Mesh(new THREE.BoxGeometry(2,1,1),new THREE.MeshBasicMaterial());shape.position.set(.25,.5,0);slot.add(shape);
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.5),new THREE.MeshBasicMaterial());slot.add(shadow);
fitOriginalParts(THREE,slot,[1.92,.84,.84]);
assert.deepEqual(slot.position.toArray(),[2,-.7,3]);assert.equal(slot.rotation.y,1.2);assert.equal(shadow.parent,slot);
const body=slot.children.find(x=>x.isGroup); const clone=body.clone();clone.updateMatrixWorld(true);
const bounds=new THREE.Box3().setFromObject(clone),size=bounds.getSize(new THREE.Vector3());
assert.ok(size.x<=1.92+1e-8&&size.y<=.84+1e-8&&size.z<=.84+1e-8);
assert.ok(Math.abs(bounds.min.y)<1e-8);assert.ok(Math.abs(bounds.min.x+bounds.max.x)<1e-8);
assert.throws(()=>fitOriginalParts(THREE,new THREE.Group(),[1,1,1]),/Empty/);
const port=5399,route='?space=lowergf&preset=g13_kitchen&tod=noon&model=project&unit=g13&walk=1',allow=new Set(['/','/src/three/buildLowerGfScene.ts','/node_modules/vite/dist/client/env.mjs']);
for(const p of ['/unknown.json','/models/x.glb','/tex/oak_n.jpg','/assets/x.jpg','/src/three/other.ts','/favicon.ico','/src/three/buildLowerGfScene.ts?secrets=1'])
 assert.equal(strictFidelityFetch('http://127.0.0.1:'+port+p,'GET',port,allow,route),false);
for(const p of ['/src/three/buildLowerGfScene.ts','/src/three/buildLowerGfScene.ts?v=abcd','/node_modules/vite/dist/client/env.mjs','/'+route])
 assert.equal(strictFidelityFetch('http://127.0.0.1:'+port+p,'GET',port,allow,route),true);
assert.equal(strictFidelityFetch('https://example.com/src/three/buildLowerGfScene.ts','GET',port,allow,route),false);
assert.equal(strictFidelityFetch('http://127.0.0.1:'+port+'/src/three/buildLowerGfScene.ts','POST',port,allow,route),false);
console.log('PASS: fidelity transforms parse, exact G13 scope/anchors, source-fit bounds, original proxy and strict request denies preserved');
const altered=fidelityTransform(fs.readFileSync(loader,'utf8'),'/'+loader);
const a=altered.indexOf('  const detailedG13 ='),b=altered.indexOf("  makeBox('Body',",a);
assert.ok(a>=0&&b>a);
const recipe=altered.slice(a,b).replace(/\} else \{\s*$/,'}');
const transpiled=transformSync(recipe,{loader:'ts'}).code;
const build=new Function('THREE','opts','spec','slotGroup','w','h','d',transpiled);
const slots=[
 ['g13_range_cooker','kitchen_range_cooker',[.595,.9,.64]],
 ['g13_cooker_hood','cooker_hood',[.6,.92,.48]],
 ['g13_fridge_freezer','fridge_freezer',[.64,1.8,.64]],
 ['g13_washing_machine','kitchen_washing_machine',[.6,.85,.62]],
 ['g13_dishwasher','dishwasher_integrated',[.59,.82,.58]],
 ['g13_microwave','kitchen_microwave',[.46,.28,.36]]
];
for(const [slotId,assetKey,dims] of slots){
 const target=new THREE.Group(),collidableTargets=[];
 build(THREE,{slotId,assetKey,collidable:true,collidableTargets},{anchorMode:'bottom_center'},target,...dims);
 const box=new THREE.Box3().setFromObject(target);
 assert.ok(target.children.length>=3);
 assert.ok(!target.children.some(o=>o.name==='RightsVariant_Body'));
 const [w,h,d]=dims;
 assert.ok(box.min.x>=-w/2-1e-6&&box.min.y>=-1e-6&&box.min.z>=-d/2-1e-6);
 assert.ok(box.max.x<=w/2+1e-6&&box.max.y<=h+1e-6&&box.max.z<=d/2+1e-6);
 assert.ok(target.children.every(o=>o.material&&!o.material.map));
 console.log(slotId,target.children.length,'authored parts; slot-bounds PASS');
}
const unaffected=new THREE.Group();build(THREE,{slotId:'g12_range_cooker',assetKey:'kitchen_range_cooker'},{anchorMode:'bottom_center'},unaffected,.595,.9,.64);
assert.equal(unaffected.children.length,0);


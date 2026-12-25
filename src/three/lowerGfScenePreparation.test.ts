import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {createScenePreparationTracker} from './lowerGfScenePreparation';
import {expectedLightHandles} from './lowerGfWorkerScene';
import {mountFurnishingSlot} from './barclayAssetLoader';
import {createLatestWorkerStateQueue,workerInitialState,type WorkerStateIntent} from './lowerGfWorkerProtocol';
test('seal cannot falsely close while a decoded parent registers nested slot and texture work',()=>{
 const q=createScenePreparationTracker();
 const parent=q.start('slot','cabinet'),oak=q.start('texture','oak');
 q.seal();assert.equal(q.snapshot().pending,2);
 const prop=q.start('slot','cabinet_tv'),map=q.start('texture','tv');
 parent('loaded');oak('loaded');prop('loaded');
 assert.equal(q.snapshot().pending,1);assert.equal(q.snapshot().ready,false);
 map('loaded');assert.equal(q.snapshot().ready,true);
 assert.deepEqual(q.snapshot().records.map(x=>x.id),['cabinet','oak','cabinet_tv','tv']);
});
test('failed, cancelled, duplicate, and late transactions cannot pass; explicit placeholder is terminal',()=>{
 for(const status of ['failed','cancelled'] as const){
  const q=createScenePreparationTracker();const x=q.start('slot','a');q.seal();x(status);assert.equal(q.snapshot().ready,false);assert.equal(q.snapshot().failed,1);
 }
 const q=createScenePreparationTracker();const x=q.start('slot','a');q.seal();x('intentional-placeholder');assert.equal(q.snapshot().ready,true);
 x('loaded');assert.equal(q.snapshot().ready,false);assert.equal(q.snapshot().lateOrDuplicate,true);
 const r=createScenePreparationTracker();const y=r.start('slot','a');r.seal();y('loaded');const z=r.start('slot','late');z('loaded');assert.equal(r.snapshot().ready,false);
});
test('actual procedural TV and explicit non-model path retain exact output with terminal tracking',()=>{
 const a=new THREE.Group(),b=new THREE.Group(),q=createScenePreparationTracker();
 const opts={slotId:'test_tv',assetKey:'tv_display' as const,position:[1,.4,2] as const,rotY:.4};
 const ordinary=mountFurnishingSlot({...opts,parent:a});
 const tx=q.start('slot','test_tv');q.seal();
 let nested=false;
 const tracked=mountFurnishingSlot({...opts,parent:b,onLoaded:(g)=>{const child=q.start('slot','rug');mountFurnishingSlot({slotId:'rug',assetKey:'area_rug_living',parent:g,position:[0,0,0],rotY:0,onTerminal:child});assert.equal(q.snapshot().ready,false);nested=true;},onTerminal:tx});
 assert.equal(nested,true);assert.equal(q.snapshot().ready,true);
 assert.deepEqual(q.snapshot().records.map(x=>[x.id,x.terminal]),[['test_tv','loaded'],['rug','intentional-placeholder']]);
 const meshInfo=(g:THREE.Object3D)=>{const out:unknown[]=[];g.traverse(o=>{if(o instanceof THREE.Mesh)out.push({positions:[...o.geometry.getAttribute('position').array],index:o.geometry.index&&[...o.geometry.index.array],matrix:o.matrixWorld.toArray(),name:o.name,casts:o.castShadow,receives:o.receiveShadow});});g.updateMatrixWorld(true);return out;};
 a.updateMatrixWorld(true);b.updateMatrixWorld(true);assert.deepEqual(meshInfo(ordinary),meshInfo(tracked));
});
test('derive exact 12 lamp IDs and three TV IDs from actual source; never confuse 15 emitting slots with 15 lamps',()=>{
 const {lamps,tv}=expectedLightHandles();
 assert.deepEqual(tv,['g11_tv_prop_0','g12_tv_prop_0','g13_tv_prop_0']);
 assert.deepEqual(lamps,['g11_bed_ns_prop_0','g11_dining_pendant','g11_floor_lamp','g12_bed1_ns_prop_0','g12_bed2_ns_prop_0','g12_dining_pendant','g12_floor_lamp','g13_bed1_ns_e_prop_0','g13_bed1_ns_w_prop_0','g13_bed2_ns_prop_0','g13_dining_pendant','g13_floor_lamp']);
});
test('prepared receipt releases only latest desired state for first draw, not fake completed frame',()=>{
 const sent:WorkerStateIntent[]=[];const q=createLatestWorkerStateQueue(x=>sent.push(x));const s=workerInitialState();
 q.set({...s,yaw:1});q.set({...s,yaw:2,main:false});q.onAccepted(0);assert.equal(sent.length,0);
 q.onPrepared();assert.deepEqual(sent,[{kind:'start-first',seq:2,state:{...s,yaw:2,main:false}}]);
 assert.equal(q.returned,-1);q.onAccepted(2);q.set({...s,yaw:2,main:true});
 assert.equal(sent.length,1);q.onRenderReturned(2);assert.equal(sent.length,2);
 assert.equal(sent[1].kind,'state');assert.equal(sent[1].seq,3);assert.equal(q.returned,2);
});
test('terminal scope is optional; original mount path and original texture loader still used in default viewer',()=>{
 const builder=readFileSync('src/three/buildLowerGfScene.ts','utf8'),loader=readFileSync('src/three/barclayAssetLoader.ts','utf8'),worker=readFileSync('src/three/lowerGfWorkerScene.ts','utf8');
 assert.match(builder,/const mountFurnishingSlot=preparation[\s\S]*:mountActualFurnishingSlot/);
 assert.match(builder,/const texLoader:[\s\S]*\}:loader/);
 assert.match(loader,/opts.onLoaded\?\.\(slotGroup, spec, size\);\s+opts.onTerminal\?\.\('loaded'\)/);
 assert.match(worker,/if\(disposed\|\|queued\|\|prepareFirst&&\(!prepared\|\|!startPermitted\)\)return/);
 assert.match(worker,/new URLSearchParams\(search\)\.getAll\('firstFrame'\)/);
});

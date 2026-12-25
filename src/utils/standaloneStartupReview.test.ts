import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {MASTER_ASSET_CATALOG,TWOBED_FURNISHING_PLACEMENTS} from '../data/furnishingManifest';
import {standaloneStartupReviewRequested,standaloneDeferredArt,createStandaloneDetailProgress,createStandaloneDeferredAdmission} from './standaloneStartupReview';
const galleryRoute='?space=interior&model=project&tod=noon&preset=interior&walk=0';
test('explicit review only, gallery state preserved; rollback and malformed flags fail closed',()=>{
 assert.equal(standaloneStartupReviewRequested(galleryRoute),false);
 assert.equal(standaloneStartupReviewRequested(galleryRoute+'&standaloneStartupReview=1'),true);
 for(const suffix of ['=0','=%31','=1&standaloneStartupReview=1','=1&standaloneStartupReview=0','=1&interiorRelease=0'])assert.equal(standaloneStartupReviewRequested(galleryRoute+'&standaloneStartupReview'+suffix),false);
});
test('only three exact non-collidable artwork slots with existing immediate fallback may defer',()=>{
 const selected=TWOBED_FURNISHING_PLACEMENTS.filter(p=>standaloneDeferredArt(p.id,p.collidable,['wall_art_primary','wall_art_secondary'].includes(p.assetKey)));
 assert.deepEqual(selected.map(p=>p.id),['tb_art_living','tb_bed1_art','tb_bed2_art']);
 for(const p of selected){assert.equal(!!p.collidable,false);assert.equal(MASTER_ASSET_CATALOG[p.assetKey].renderMode,'model');assert.ok(MASTER_ASSET_CATALOG[p.assetKey].url);assert.equal(standaloneDeferredArt(p.id,true,true),false);assert.equal(standaloneDeferredArt(p.id,false,false),false);}
 for(const p of TWOBED_FURNISHING_PLACEMENTS.filter(p=>p.collidable||p.assetKey==='tv_display'))assert.equal(standaloneDeferredArt(p.id,p.collidable,true),false);
});
test('two RAF boundaries after actual first draw, one queued model per following frame, cancellation',()=>{
 let serial=0;const frames=new Map<number,()=>void>(),calls:string[]=[];
 const a=createStandaloneDeferredAdmission(fn=>{frames.set(++serial,fn);return serial;},id=>{frames.delete(id);});
 const step=()=>{const batch=[...frames.values()];frames.clear();for(const fn of batch)fn();};
 a.defer(()=>calls.push('a'));a.defer(()=>calls.push('b'));assert.equal(frames.size,0);
 a.afterFirstDraw();a.afterFirstDraw();assert.equal(frames.size,1);step();assert.equal(calls.join(','),'');step();assert.equal(calls.join(','),'a');step();assert.equal(calls.join(','),'a,b');
 a.defer(()=>calls.push('c'));a.dispose();step();assert.equal(calls.join(','),'a,b');a.defer(()=>calls.push('d'));assert.equal(frames.size,0);
});
test('actual independent model outcomes, duplicates and post-disposal callbacks never overcount',()=>{
 const seen:any[]=[];const t=createStandaloneDetailProgress(['a','b','c','c'],p=>seen.push(p));
 t.settle('a',true);t.settle('a',false);t.settle('unknown',true);t.settle('b',false);t.settle('c',true);t.dispose();t.settle('c',false);
 assert.deepEqual(seen,[{total:3,loaded:0,failed:0},{total:3,loaded:1,failed:0},{total:3,loaded:1,failed:1},{total:3,loaded:2,failed:1}]);
});
test('viewer readiness trace: loaded shell before scheduled real renderer, native TV immediate, all model terminal callbacks',()=>{
 const v=readFileSync(new URL('../components/ThreeBarclayViewer.tsx',import.meta.url),'utf8'),loader=readFileSync(new URL('../three/barclayAssetLoader.ts',import.meta.url),'utf8');
 assert.ok(v.includes('startupReview?createLowerGfInitRenderGate(()=>shellPrepared&&!disposed'));
 assert.ok(v.indexOf('prepInterior(gltf.scene);')<v.indexOf('if(startupReview){shellPrepared=true;'));
 assert.ok(v.indexOf('renderer.render(scene, camera);')<v.indexOf('if(startupReview&&shellPrepared&&!firstShellDraw)'));
 assert.ok(v.includes('if(!startupReview)scheduleFrame(false);'));
 assert.ok(v.includes('startupReview&&standaloneDeferredArt(p.id,p.collidable,!!plantFallback)'));
 assert.ok(loader.indexOf("if (opts.assetKey === 'tv_display') {",loader.indexOf('const dims = opts.targetDimsOverride'))<loader.indexOf('const startModelLoad='));
 assert.ok(loader.includes('opts.onModelSettled?.(true)')&&loader.includes('opts.onModelSettled?.(false)'));
});

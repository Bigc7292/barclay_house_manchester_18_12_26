import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MASTER_ASSET_CATALOG,TWOBED_FURNISHING_PLACEMENTS} from '../data/furnishingManifest';
import {typicalDollhouseShowerPrefetchRequested,typicalDollhouseShowerPrefetchArgs,startTypicalDollhouseShowerPrefetch} from './typicalDollhouseShowerPrefetch';

const route='http://127.0.0.1:5487/?space=interior&preset=interior&model=project&tod=noon&typicalDollhouseShowerPrefetch=1';
const cap={preset:'interior',walk:false,isMobile:false,isSoftwareGl:false};
test('only exact local direct dollhouse route, all opt-in/capability gates fail closed',()=>{
 assert.equal(typicalDollhouseShowerPrefetchRequested(route,cap),true);assert.equal(typicalDollhouseShowerPrefetchRequested(route+'&walk=0',cap),true);
 for(const href of [route.replace('&typicalDollhouseShowerPrefetch=1',''),route+'&typicalDollhouseShowerPrefetch=1',route.replace('Prefetch=1','Prefetch=0'),route.replace('Prefetch=1','Prefetch=%31'),route.replace('localhost','example.com').replace('127.0.0.1','example.com'),route.replace('http:','https:'),route.replace('preset=interior','preset=i_living'),route+'&walk=1',route+'&walk=0&walk=0',route.replace('space=interior','space=lowergf'),route+'&typicalRuntimePoints=1',route+'#x',route.replace('/?','/sub?')])assert.equal(typicalDollhouseShowerPrefetchRequested(href,cap),false,href);
 for(const delta of [{preset:'i_living'},{walk:true},{isMobile:true},{isSoftwareGl:true},{saveData:true},{effectiveType:'slow-2g'},{effectiveType:'2g'}])assert.equal(typicalDollhouseShowerPrefetchRequested(route,{...cap,...delta}),false);
});
test('exact normal mount arguments use same single-flight cache key and no fallback variations',()=>{
 const s=MASTER_ASSET_CATALOG.shower_enclosure,p=TWOBED_FURNISHING_PLACEMENTS.find(x=>x.id==='tb_shower')!;
 assert.deepEqual(typicalDollhouseShowerPrefetchArgs(),{url:s.url,alternateUrls:s.alternateUrls,targetDimsM:p.targetDimsOverride??s.targetDimsM,fitMode:s.fitMode,anchorMode:s.anchorMode,yawOffsetRad:s.yawOffsetRad,maxAnisotropy:4});
 const loader=readFileSync(new URL('./barclayAssetLoader.ts',import.meta.url),'utf8');
 assert.match(loader,/const key = makeCacheKey\(url, targetDimsM, fitMode, anchorMode, yawOffsetRad\)/);
 assert.match(loader,/let pending = masterPromiseCache.get\(key\)/);
 assert.match(loader,/masterPromiseCache\.set\(key, pending\)/);
 assert.match(loader,/masterPromiseCache\.delete\(key\)/);
 assert.match(loader,/loadNormalizedMasterAsset\(\{\s*url: spec.url,\s*alternateUrls: spec.alternateUrls,\s*targetDimsM: dims,\s*fitMode: spec.fitMode,\s*anchorMode: spec.anchorMode,\s*yawOffsetRad: spec.yawOffsetRad,\s*maxAnisotropy: opts.maxAnisotropy \?\? 4/);
});
test('fire and forget returns before load, no request on ordinary route, rejection and observer errors consumed',async()=>{
 let resolves!:()=>void;let count=0;const reports:string[]=[];
 const fake=()=>{count++;return new Promise<void>(resolve=>{resolves=resolve;});};
 assert.equal(startTypicalDollhouseShowerPrefetch(route.replace('&typicalDollhouseShowerPrefetch=1',''),cap,fake),false);assert.equal(count,0);
 assert.equal(startTypicalDollhouseShowerPrefetch(route,cap,fake,x=>reports.push(x)),true);assert.equal(count,1);assert.deepEqual(reports,['requested']);resolves();await Promise.resolve();assert.deepEqual(reports,['requested','ready']);
 const failed:string[]=[];assert.equal(startTypicalDollhouseShowerPrefetch(route,cap,()=>Promise.reject(Error('network')),x=>failed.push(x)),true);await Promise.resolve();assert.deepEqual(failed,['requested','failed']);
 assert.equal(startTypicalDollhouseShowerPrefetch(route,cap,()=>{throw Error('sync')},()=>{throw Error('diagnostic')}),true);
});
test('viewer starts base GLB first; no awaited admission, original hides only after standard donor onLoaded',()=>{
 const viewer=readFileSync(new URL('../components/ThreeBarclayViewer.tsx',import.meta.url),'utf8');
 const sceneLoad=viewer.indexOf('gltfLoader.load('),start=viewer.indexOf('startTypicalDollhouseShowerPrefetch(window.location.href'),ready=viewer.indexOf('setModelsReady(true);',sceneLoad);
 assert.ok(sceneLoad>=0&&start>sceneLoad&&ready>sceneLoad&&ready<start);
 assert.equal(viewer.slice(start-12,start).includes('await'),false);
 const onLoaded=viewer.indexOf('onLoaded: (loadedSlot, loadedSpec, loadedSize) => {'),hide=viewer.indexOf('hideExplicitTwoBedLegacyMeshes(nodeByName, p.replacesTwoBedNodes ?? [])',onLoaded);
 assert.ok(onLoaded>=0&&hide>onLoaded&&hide<sceneLoad);
 assert.match(viewer,/const maxAniso = isMobile \|\| isSoftwareGl \? 1 : 4/);
});

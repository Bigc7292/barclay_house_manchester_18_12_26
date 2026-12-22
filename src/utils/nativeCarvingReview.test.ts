import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {nativeProjectAsset,nativeProjectAssetForSearch,assertNativeAsset} from './nativeReplacement';
import {createNativeScheduleTrace,nativeTraceEnabled} from './nativeScheduleTrace';
import {projectSceneReady} from './nativeStartup';
const ab='/hybrid/native-carving-review/v4-AB-alias-no-normal.glb';
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
function load(path:string){
 const b=fs.readFileSync('public'+path);assertNativeAsset(Uint8Array.from(b).buffer);
 const end=20+b.readUInt32LE(12);
 return {b,doc:JSON.parse(b.subarray(20,end).toString()),bin:b.subarray(end+8)};
}
test('limited native diagnostic only single exact ab flag; default, old flag, others and duplicates remain original',()=>{
 assert.equal(nativeProjectAsset,'/hybrid/project-side-rear-geometry-v4.glb');
 for(const q of ['', '?space=map3d&tod=noon', '?nativeScheduleTrace=1','?nativeCarvingTrial=', '?nativeCarvingTrial=a','?nativeCarvingTrial=b','?nativeCarvingTrial=c','?nativeCarvingTrial=AB','?nativeCarvingTrial=ab&nativeCarvingTrial=ab','?nativeCarvingTrial=ab&nativeCarvingTrial=c','?nativeCarvingTrial=../../x','?nativeCarvingTrial=https%3A%2F%2Fexample.com','?nativeCarvingTrial=__proto__','?nativeCarvingTrial=constructor','?nativeCarvingTrial=%00ab','?nativeCarvingTrial=%20ab','?nativeCarvingReview=ab','?nativeCarvingReview=a'])assert.equal(nativeProjectAssetForSearch(q),nativeProjectAsset,q);
 const url=new URL('https://example.test/?space=map3d&model=project&nativeScheduleTrace=1&nativeCarvingTrial=ab');
 assert.equal(nativeProjectAssetForSearch(url.search),ab);
 url.searchParams.set('tod','night');url.searchParams.set('preset','street');
 assert.equal(nativeProjectAssetForSearch(url.search),ab);
 url.searchParams.delete('nativeCarvingTrial');assert.equal(nativeProjectAssetForSearch(url.search),nativeProjectAsset);
});
test('AB only generated file byte-locked and changes only material17, exact original native geometry preserved',()=>{
 const base=load(nativeProjectAsset);
 assert.equal(sha(base.b),'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80');
 for(const [file,hash] of [
 ['stage/plain.glb','bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4'],['stage/plain.ao.bin','ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde'],['stage/plain.ao.json','a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415'],['hybrid/side-rear-geometry-overlay.glb','e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806']
 ])assert.equal(sha(fs.readFileSync('public/'+file)),hash);
 assert.deepEqual(fs.readdirSync('public/hybrid/native-carving-review'),['v4-AB-alias-no-normal.glb']);
 const targets=base.doc.nodes.filter((n:{mesh?:number})=>n.mesh!==undefined&&base.doc.meshes[n.mesh].primitives.some((p:{material:number})=>p.material===17));
 assert.deepEqual(targets.map((n:{name:string})=>n.name).sort(),['EntranceLionMask_left','EntranceLionMask_right','HERO_end_RB_cartouche_left','HERO_end_RB_cartouche_right'].sort());
 const tri=targets.flatMap((n:{mesh:number})=>base.doc.meshes[n.mesh].primitives.filter((p:{material:number})=>p.material===17).map((p:{indices:number})=>base.doc.accessors[p.indices].count/3));
 assert.equal(tri.length,4);assert.equal(tri.reduce((a:number,b:number)=>a+b,0),24896);
 const v=load(ab);assert.equal(sha(v.b),'e8afb5c64ce036c2329dc441376f836ac1d7a696f94a541e6389e16399e72372');assert.equal(v.b.length,20245248);assert(v.bin.equals(base.bin));
 assert.notDeepEqual(v.doc.materials[17],base.doc.materials[17]);assert.equal(v.doc.materials[17].normalTexture,undefined);
 assert.deepEqual(v.doc.materials[17].pbrMetallicRoughness.baseColorTexture,base.doc.materials[0].pbrMetallicRoughness.baseColorTexture);
 assert.deepEqual(v.doc.materials[17].pbrMetallicRoughness.metallicRoughnessTexture,base.doc.materials[0].pbrMetallicRoughness.metallicRoughnessTexture);
 v.doc.materials[17]=base.doc.materials[17];assert.deepEqual(v.doc,base.doc);
});
test('native trace only strict single flag, no parallel or preload; bounded local marks and old readiness unchanged',()=>{
 for(const q of ['', '?nativeScheduleTrace=0','?nativeScheduleTrial=parallel','?nativeScheduleTrace=1&nativeScheduleTrace=1','?nativeScheduleTrace=true'])assert.equal(nativeTraceEnabled(q),false,q);
 assert.equal(nativeTraceEnabled('?nativeScheduleTrace=1'),true);
 const arr:{name:string;detail?:Record<string,number|string|boolean>}[]=[];
 const trace=createNativeScheduleTrace(true,(name,detail)=>arr.push({name,detail}));
 const url='https://example.test/model.glb',size=20245304;
 const resource={name:url,startTime:20096,fetchStart:20096,responseStart:20411,responseEnd:22639,encodedBodySize:size,decodedBodySize:size,transferSize:size+300,responseStatus:200,initiatorType:'xmlhttprequest'} as PerformanceResourceTiming;
 trace.mark('map-append-end');trace.resource({...resource,name:'https://example.test/not-model'},url);trace.resource(resource,url);trace.resource(resource,url);
 assert.equal(arr.length,2);assert.match(arr[1].name,/model-resource-complete$/);assert.equal(arr[1].detail?.start,20096);assert.equal(arr[1].detail?.end,22639);
 assert.equal(projectSceneReady({...resource,initiatorType:'fetch',responseStatus:206,decodedBodySize:131072},url,2130,26798),false);
 assert.equal(projectSceneReady(resource,url,2130,21000),false);
 assert.equal(projectSceneReady(resource,url,2130,26798),true);
 for(let i=0;i<300;i++)trace.mark('noise');assert.equal(arr.length,160);
 const inactive=createNativeScheduleTrace(false,()=>assert.fail('disabled trace emitted'));inactive.mark('x');inactive.resource(resource,url);
 const broken=createNativeScheduleTrace(true,()=>{throw new Error('observer unavailable');});assert.doesNotThrow(()=>broken.mark('x'));
});

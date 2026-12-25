import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {canonicalNativeAssetForSearch, geometryReviewAsset, frontProtectedAsset, frontProtectedIntegrity, sideRearNativeAsset, sideRearNativeIntegrity, preflightNativeAsset, assertNativeAsset, anchor, mapModelOrientation} from './nativeReplacement';
import {projectSceneReady} from './nativeStartup';
import {sideRearPaletteSpecs} from '../three/sideRearPaletteReview';
// The build script has a pure read-only exact owner audit reused below. No
// Google requests, GPU, or asset generation run in these tests.
// @ts-ignore -- build-only plain JS module, no TS declaration.
import {unpack,evaluateScope,scope,paletteDescriptor,triangleIndices} from '../../scripts/native-side-rear-palette.mjs';
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const previous=unpack('public'+geometryReviewAsset.path),protectedFront=unpack('public'+frontProtectedAsset.path),palette=unpack('public'+sideRearNativeAsset.path),legacy=unpack('public'+canonicalNativeAssetForSearch('?nativeCombinedReview=0').path);
const cloned=JSON.parse(JSON.stringify(previous.j));
const tuples=(ix:number[])=>Array.from({length:ix.length/3},(_,i)=>ix.slice(3*i,3*i+3).join(','));
function verifyIntegrity(x:any,a:any,integrity:any){assertNativeAsset(Uint8Array.from(x.raw).buffer);assert.equal(x.raw.length,a.bytes);assert.equal(digest(x.raw),integrity.sha256);assert.equal(digest(x.raw.subarray(0,a.rangeBytes)),integrity.rangeSha256);assert.ok(x.end<a.rangeBytes);}

test('protected native front restore only two original material factors; all GLB BIN and remaining metadata unchanged',()=>{
 verifyIntegrity(protectedFront,frontProtectedAsset,frontProtectedIntegrity);
 assert.ok(protectedFront.bin.equals(previous.bin));
 for(const id of [89,90]){
  const original=legacy.j.materials[1],m=protectedFront.j.materials[id];
  assert.deepEqual({...m,name:original.name},original);
  cloned.materials[id].pbrMetallicRoughness.baseColorFactor=original.pbrMetallicRoughness.baseColorFactor;
 }
 assert.deepEqual(protectedFront.j,cloned);
 const owners=protectedFront.j.meshes.flatMap((m:any,mi:number)=>m.primitives.filter((p:any)=>[89,90].includes(p.material)).map((p:any)=>[mi,p.material,protectedFront.j.accessors[p.indices].count/3]));
 assert.deepEqual(owners,[[2,89,153],[37,90,960]]);
});
test('standalone approved 16 exact source identities equal native manifest and =3 partitions exactly 473 triangles',()=>{
 assert.deepEqual(scope.map(({nativeNode,referenceFile,...s}:any)=>s),sideRearPaletteSpecs);
 const plan=evaluateScope(protectedFront);
 assert.equal(plan.length,16);assert.equal(plan.reduce((n:number,x:any)=>n+x.picked.length/3,0),473);assert.equal(plan.filter((x:any)=>x.retained.length).length,4);assert.equal(plan.reduce((n:number,x:any)=>n+x.retained.length/3,0),97);
 verifyIntegrity(palette,sideRearNativeAsset,sideRearNativeIntegrity);
 assert.ok(palette.bin.subarray(0,protectedFront.bin.length).equals(protectedFront.bin));
 for(const k of ['nodes','scenes','images','textures','samplers'])assert.deepEqual(palette.j[k],protectedFront.j[k]);
 for(const k of ['bufferViews','accessors'])assert.deepEqual(palette.j[k].slice(0,protectedFront.j[k].length),protectedFront.j[k]);
 assert.deepEqual(palette.j.materials.slice(0,protectedFront.j.materials.length),protectedFront.j.materials);
 let changed=0,retained=0,total=0;
 for(const [mi,m] of protectedFront.j.meshes.entries()){
  let j=0;const next=palette.j.meshes[mi].primitives;
  for(const [pi,original] of m.primitives.entries()){
   const p=plan.find((x:any)=>x.mi===mi&&x.pi===pi),old=triangleIndices(protectedFront,original);total+=old.length/3;
   if(!p){assert.deepEqual(next[j++],original);continue;}
   if(p.retained.length){const r=next[j++];assert.deepEqual({...r,indices:original.indices},original);assert.deepEqual(triangleIndices(palette,r),p.retained);retained+=p.retained.length/3;}
   const s=next[j++];assert.deepEqual({...s,material:original.material,indices:original.indices},original);
   assert.deepEqual(triangleIndices(palette,s),p.picked);assert.deepEqual(palette.j.materials[s.material],paletteDescriptor(protectedFront.j.materials[original.material]));
   assert.ok(s.material>=protectedFront.j.materials.length);changed+=p.picked.length/3;
   assert.deepEqual([...tuples(p.picked),...tuples(p.retained)].sort(),tuples(old).sort());
  }
  assert.equal(j,next.length);
 }
 assert.equal(changed,473);assert.equal(retained,97);assert.equal(total,160156); // includes unreferenced, preserved meshes
 function active(x:any){let n=0,meshes=0;function visit(i:number){const node=x.j.nodes[i];if(node.mesh!==undefined){meshes++;n+=x.j.meshes[node.mesh].primitives.reduce((sum:number,p:any)=>sum+x.j.accessors[p.indices].count/3,0);}for(const k of node.children??[])visit(k);}for(const i of x.j.scenes[x.j.scene??0].nodes)visit(i);return {n,meshes};}
 assert.deepEqual(active(palette),{n:157336,meshes:227});assert.deepEqual(active(palette),active(protectedFront));
 assert.deepEqual(anchor,{lat:53.47415,lng:-2.24419});assert.deepEqual(mapModelOrientation,{heading:0,tilt:270,roll:0});
});
test('normal canonical Maps =3; =0/1/2, legacy, invalid, duplicate and conflicts preserve recoverability',()=>{
 assert.equal(digest(legacy.raw),'dd6e5eea3ccf3f5acaa354ce59d86c0e1b2254e7833e2be340797011ec7caea1');
 assert.deepEqual(canonicalNativeAssetForSearch(''),sideRearNativeAsset);
 assert.deepEqual(canonicalNativeAssetForSearch('?space=map3d&preset=street&tod=noon&model=project'),sideRearNativeAsset);
 assert.deepEqual(canonicalNativeAssetForSearch('?space=map3d&nativeCombinedReview=2'),frontProtectedAsset);
 assert.deepEqual(canonicalNativeAssetForSearch('?space=map3d&nativeCombinedReview=3'),sideRearNativeAsset);
 assert.deepEqual(canonicalNativeAssetForSearch('?space=map3d&nativeCombinedReview=1'),geometryReviewAsset);
 for(const q of ['?nativeCombinedReview=0','?nativeCombinedReview','?nativeCombinedReview=true','?nativeCombinedReview=3&nativeCombinedReview=3','?nativeCombinedReview=3&nativeWestReview=1','?nativeWestReview=1'])assert.deepEqual(canonicalNativeAssetForSearch(q),canonicalNativeAssetForSearch('?nativeCombinedReview=0'));
 assert.deepEqual(canonicalNativeAssetForSearch('?canonicalOriginal&nativeCombinedReview=3'),canonicalNativeAssetForSearch('?canonicalOriginal'));
});
test('native =2 and =3 exact range digest; complete full-byte transfer still required for SDK readiness',async t=>{
 for(const [x,a,i] of [[protectedFront,frontProtectedAsset,frontProtectedIntegrity],[palette,sideRearNativeAsset,sideRearNativeIntegrity]] as const){
  const url='https://example.test'+a.path,r=a.rangeBytes,signal=new AbortController().signal;
  const partial=new Response(Uint8Array.from(x.raw.subarray(0,r)),{status:206,headers:{'Content-Range':`bytes 0-${r-1}/${x.raw.length}`}});
  const f=t.mock.method(globalThis,'fetch',async()=>partial);
  assert.equal(await preflightNativeAsset(url,signal,r,i),x.raw.length);f.mock.restore();
  const invalid=Buffer.from(x.raw.subarray(0,r));invalid[invalid.length-1]^=1;
  const wrongFull=Buffer.from(x.raw);wrongFull[wrongFull.length-1]^=1;let attempts=0;
  const bad=t.mock.method(globalThis,'fetch',async()=>++attempts===1?new Response(Uint8Array.from(invalid),{status:206,headers:{'Content-Range':`bytes 0-${r-1}/${x.raw.length}`}}):new Response(Uint8Array.from(wrongFull),{status:200}));
  await assert.rejects(preflightNativeAsset(url,signal,r,i),/digest mismatch/);bad.mock.restore();
  const entry={name:url,initiatorType:'xmlhttprequest',responseEnd:3,decodedBodySize:x.raw.length,responseStatus:200};
  assert.ok(projectSceneReady(entry,url,1,4,x.raw.length));assert.equal(projectSceneReady({...entry,decodedBodySize:r,responseStatus:206},url,1,4,x.raw.length),false);
 }
});

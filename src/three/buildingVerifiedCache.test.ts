import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { buildingVerifiedCacheRequested, fetchLockedBuildingAsset } from './buildingVerifiedCache';
import { exteriorReleaseFiles } from './exteriorRelease';
import { westOverlayAsset } from './westCornerReviewRoute';
import manifest from './westCornerReviewManifest.json';
import seeded from './reviewTextureSpeedV3Manifest.json';
import { reviewWall, reviewGlazing } from './westUpperGfReview';

const bytes=new Uint8Array([1,2,3,4]);
const lock={url:'/stage/locked.glb',bytes:bytes.byteLength,sha256:createHash('sha256').update(bytes).digest('hex')};
const signal=()=>new AbortController().signal;
const response=()=>new Response(bytes);
type Req={url:string;cache?:RequestCache;redirect?:RequestRedirect};
function mock(responses:(Response|Error)[]){
 const calls:Req[]=[];
 const request=(async(url:RequestInfo|URL,opts?:RequestInit)=>{
  calls.push({url:String(url),cache:opts?.cache,redirect:opts?.redirect});
  const next=responses.shift();if(next instanceof Error)throw next;
  if(!next)throw Error('Unexpected fetch');
  return next;
 }) as typeof fetch;
 return {calls,request};
}
test('strict opt-in only; malformed/duplicate/fallback stays ordinary',()=>{
 for(const q of ['', '?buildingVerifiedCache=0','?buildingVerifiedCache=true','?buildingVerifiedCache=1&buildingVerifiedCache=1','?buildingVerifiedCache='])assert.equal(buildingVerifiedCacheRequested(q,true),false);
 assert.equal(buildingVerifiedCacheRequested('?buildingVerifiedCache=1',false),false);
 assert.equal(buildingVerifiedCacheRequested('?buildingVerifiedCache=1',true),true);
});
test('force-cache accepts exact hash/length once, no duplicate fetch',async()=>{
 const {request,calls}=mock([response()]);
 const raw=await fetchLockedBuildingAsset(lock,signal(),true,request);
 assert.deepEqual(new Uint8Array(raw),bytes);
 assert.deepEqual(calls,[{url:lock.url,cache:'force-cache',redirect:'error'}]);
});
test('ordinary path keeps normal mode, never retries mismatch',async()=>{
 const {request,calls}=mock([new Response(new Uint8Array([9,9,9,9])),response()]);
 await assert.rejects(fetchLockedBuildingAsset(lock,signal(),false,request),/SHA-256/);
 assert.deepEqual(calls,[{url:lock.url,cache:undefined,redirect:undefined}]);
});
test('stale cached same-length wrong hash gets exactly one verified network reload',async()=>{
 const {request,calls}=mock([new Response(new Uint8Array([9,9,9,9])),response()]);
 const ok=await fetchLockedBuildingAsset(lock,signal(),true,request);
 assert.deepEqual(new Uint8Array(ok),bytes);
 assert.deepEqual(calls.map(c=>c.cache),['force-cache','reload']);
});
test('cached 404 or wrong size can reload but repeated invalid response is rejected',async()=>{
 for(const wrong of [new Response('',{status:404}),new Response(new Uint8Array([5]))]){
  const {request,calls}=mock([wrong,response()]);
  assert.deepEqual(new Uint8Array(await fetchLockedBuildingAsset(lock,signal(),true,request)),bytes);
  assert.equal(calls.length,2);
 }
 const {request,calls}=mock([new Response('bad'),new Response('bad'),response()]);
 await assert.rejects(fetchLockedBuildingAsset(lock,signal(),true,request),/length mismatch/);
 assert.equal(calls.length,2);
});
test('aborted or network-failed request never retries',async()=>{
 const a=new AbortController();a.abort();
 const {request,calls}=mock([response()]);
 await assert.rejects(fetchLockedBuildingAsset(lock,a.signal,true,request));
 assert.equal(calls.length,0);
 const fail=mock([new TypeError('network failure'),response()]);
 await assert.rejects(fetchLockedBuildingAsset(lock,signal(),true,fail.request),/network failure/);
 assert.equal(fail.calls.length,1);
 const b=new AbortController();let attempted=0;
 const cancelled=(async()=>{attempted++;b.abort();return new Response('stale');}) as typeof fetch;
 await assert.rejects(fetchLockedBuildingAsset(lock,b.signal,true,cancelled));
 assert.equal(attempted,1);
});
test('no external, traversing, query, or unverified path requests',async()=>{
 for(const bad of [{...lock,url:'https://example.com/a'},{...lock,url:'//example.com/a'},{...lock,url:'/a/../file'},{...lock,url:'/a/file?key=abc'},{...lock,sha256:'none'},{...lock,bytes:-1}]){
  const {request,calls}=mock([response()]);
  await assert.rejects(fetchLockedBuildingAsset(bad,signal(),true,request),/Invalid static asset lock/);
  assert.equal(calls.length,0);
 }
});
test('all known Building locks accepted as same-origin immutable-by-hash requests',async()=>{
 const sources=[...Object.values(exteriorReleaseFiles).map(([url,sha256])=>({url,sha256})),westOverlayAsset,...manifest.add,...seeded.assets.map(a=>a.derivative),reviewWall,reviewGlazing];
 for(const s of sources){
  const {request,calls}=mock([new TypeError('no test network')]);
  await assert.rejects(fetchLockedBuildingAsset(s,signal(),true,request),/no test network/);
  assert.equal(calls.length,1,s.url);
 }
});


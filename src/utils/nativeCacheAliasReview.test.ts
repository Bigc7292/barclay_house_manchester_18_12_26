import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {sideRearNativeAsset,sideRearNativeCacheAsset,sideRearNativeIntegrity,canonicalNativeAssetForSearch,isSideRearNativeAssetPath,geometryReviewAsset,frontProtectedAsset,assertNativeAsset,preflightNativeAsset,probeSideRearNativeRangeOnly} from './nativeReplacement';
import {projectSceneReady} from './nativeStartup';
import {nativeStartupPerfRequested,createEarlyNativeProbe} from './nativeEarlyProbe';
const raw=readFileSync('public'+sideRearNativeAsset.path),alias=readFileSync('public'+sideRearNativeCacheAsset.path),r=sideRearNativeAsset.rangeBytes,bytes=sideRearNativeAsset.bytes;
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const old=canonicalNativeAssetForSearch('?nativeCombinedReview=0');
const url='https://example.test'+sideRearNativeCacheAsset.path,normal='https://example.test'+sideRearNativeAsset.path;
const rangeResponse=()=>new Response(Uint8Array.from(alias.subarray(0,r)),{status:206,headers:{'Content-Range':`bytes 0-${r-1}/${bytes}`}});

test('cache alias is exact same source bytes and immutable hash prefix; one targeted header only',()=>{
 assert.ok(alias.equals(raw));assert.equal(alias.length,bytes);assert.equal(digest(alias),sideRearNativeIntegrity.sha256);assert.equal(digest(alias.subarray(0,r)),sideRearNativeIntegrity.rangeSha256);
 assert.ok(sideRearNativeCacheAsset.path.endsWith(`-${sideRearNativeIntegrity.sha256.slice(0,12)}.glb`));assert.notEqual(sideRearNativeCacheAsset.path,sideRearNativeAsset.path);assertNativeAsset(Uint8Array.from(alias).buffer);
 const conf=JSON.parse(readFileSync('vercel.json','utf8'));
 assert.deepEqual(conf.git,{deploymentEnabled:{'review/**':false}});
 assert.deepEqual(conf.headers,[{source:sideRearNativeCacheAsset.path,headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]}]);
});
test('ordinary default path unchanged; exact cache-only review independent, malformed/rollback/conflicts never alias',()=>{
 for(const q of ['', '?space=map3d&preset=street&tod=noon&model=project','?nativeCombinedReview=3','?nativeStartupPerf=1','?nativeCacheReview=0','?nativeCacheReview','?nativeCacheReview=true','?nativeCacheReview=1&nativeCacheReview=1','?nativeCacheReview=1&nativeCacheReview=0'])assert.deepEqual(canonicalNativeAssetForSearch(q),sideRearNativeAsset,q);
 for(const q of ['?nativeCacheReview=1','?space=map3d&nativeCacheReview=1&nativeCombinedReview=3','?nativeCacheReview=1&nativeStartupPerf=1','?nativeCacheReview=1&nativeStartupPerf=0','?nativeCacheReview=1&nativeStartupPerf=1&nativeStartupPerf=1'])assert.deepEqual(canonicalNativeAssetForSearch(q),sideRearNativeCacheAsset,q);
 for(const q of ['?nativeCacheReview=1&nativeCombinedReview=0','?nativeCacheReview=1&nativeCombinedReview=7','?nativeCacheReview=1&nativeCombinedReview=3&nativeCombinedReview=3','?nativeCacheReview=1&nativeWestReview=1'])assert.deepEqual(canonicalNativeAssetForSearch(q),old,q);
 assert.deepEqual(canonicalNativeAssetForSearch('?nativeCacheReview=1&nativeCombinedReview=1'),geometryReviewAsset);
 assert.deepEqual(canonicalNativeAssetForSearch('?nativeCacheReview=1&nativeCombinedReview=2'),frontProtectedAsset);
 assert.deepEqual(canonicalNativeAssetForSearch('?nativeCacheReview=1&canonicalOriginal'),canonicalNativeAssetForSearch('?canonicalOriginal'));
 assert.equal(nativeStartupPerfRequested('?nativeCacheReview=1'),false);assert.equal(nativeStartupPerfRequested('?nativeCacheReview=1&nativeStartupPerf=1'),true);assert.equal(nativeStartupPerfRequested('?nativeCacheReview=1&nativeStartupPerf=1&nativeStartupPerf=1'),false);
 assert.equal(isSideRearNativeAssetPath(sideRearNativeAsset.path),true);assert.equal(isSideRearNativeAssetPath(sideRearNativeCacheAsset.path),true);assert.equal(isSideRearNativeAssetPath(old.path),false);
});
test('alias existing normal metadata and bounded early preflight validate same range digest and exact selected URL',async t=>{
 const signal=new AbortController().signal;
 const m=t.mock.method(globalThis,'fetch',async()=>rangeResponse());
 assert.equal(await preflightNativeAsset(url,signal,r,sideRearNativeIntegrity),bytes);
 assert.equal(m.mock.callCount(),1);assert.deepEqual(m.mock.calls[0].arguments,[url,{signal,headers:{Range:`bytes=0-${r-1}`}}]);m.mock.restore();
 const m2=t.mock.method(globalThis,'fetch',async()=>rangeResponse());
 const early=createEarlyNativeProbe(url,undefined,probeSideRearNativeRangeOnly);
 assert.equal(await early.start(),bytes);assert.equal(await early.start(),bytes);assert.equal(m2.mock.callCount(),1);early.abort();
});
test('warm cached full native timing must be new and exact URL/bytes; range or old/default timing cannot unlock map',()=>{
 // A new complete resource timing from memory cache (zero transferred bytes)
 // may be valid, but an old entry or no entry cannot satisfy this gate.
 const full={name:url,decodedBodySize:bytes,initiatorType:'xmlhttprequest',responseStatus:0,responseEnd:3};
 assert.ok(projectSceneReady(full,url,1,4,bytes));
 assert.equal(projectSceneReady(full,url,4,5,bytes),false);
 assert.equal(projectSceneReady({...full,name:normal},url,1,4,bytes),false);
 assert.equal(projectSceneReady({...full,decodedBodySize:r,responseStatus:206},url,1,4,bytes),false);
 assert.equal(projectSceneReady(full,url,1,2,bytes),false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {assertNativeAsset,canonicalNativeAssetForSearch,preflightNativeAsset} from '../../../src/utils/nativeReplacement';
import {projectSceneReady} from '../../../src/utils/nativeStartup';
const dir=process.env.BH_DESCRIPTOR_REVIEW_DIR;
if(!dir)throw Error('BH_DESCRIPTOR_REVIEW_DIR is required; no original asset is modified');
const review=readFileSync(dir+'/native-scene-v3-descriptor-dedup-equal-length-review.glb');
const unpadded=readFileSync(dir+'/native-scene-v3-descriptor-dedup-review.glb');
const canonical=canonicalNativeAssetForSearch('?space=map3d&model=project&src=unused');
const url='https://example.test'+canonical.path;
const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const signal=new AbortController().signal;
const pageResource=(size:number,status:number,at:number)=>({name:url,initiatorType:'xmlhttprequest',responseEnd:at,decodedBodySize:size,responseStatus:status});

test('equal-length descriptor candidate passes exact full parser and single canonical prefix fetch without fallback',async t=>{
  assert.equal(hash(review),'523cfe7b9751a83d808b5328f0ac6cc3c88ca037389d6c693f9f8e2ce3123125');
  assert.equal(canonical.bytes,22511836);assert.equal(canonical.rangeBytes,196608);
  assertNativeAsset(Uint8Array.from(review).buffer);
  const mocked=t.mock.method(globalThis,'fetch',async()=>new Response(Uint8Array.from(review.subarray(0,196608)),{status:206,headers:{'Content-Range':'bytes 0-196607/22511836'}}));
  const actual=await preflightNativeAsset(url,signal,canonical.rangeBytes);
  assert.equal(actual,canonical.bytes);assert.equal(mocked.mock.callCount(),1);
  assert.deepEqual(mocked.mock.calls[0].arguments,[url,{signal,headers:{Range:'bytes=0-196607'}}]);
});

test('unchanged native readiness predicate requires exact full bytes/current response and genuine subsequent steady; shorter artifact cannot pass canonical-size gate',()=>{
  assert.equal(unpadded.length,22509016);
  assert.equal(projectSceneReady(pageResource(review.length,200,20),url,10,21,canonical.bytes),true);
  assert.equal(projectSceneReady(pageResource(unpadded.length,200,20),url,10,21,canonical.bytes),false);
  assert.equal(projectSceneReady(pageResource(196608,206,20),url,10,21,canonical.bytes),false);
  assert.equal(projectSceneReady(pageResource(review.length,200,20),url,10,19,canonical.bytes),false);
  assert.equal(projectSceneReady(pageResource(review.length,200,9),url,10,21,canonical.bytes),false);
});

test('range-ignorant single full-body response still validates and preserves canonical length',async t=>{
  const mocked=t.mock.method(globalThis,'fetch',async()=>new Response(Uint8Array.from(review),{status:200}));
  assert.equal(await preflightNativeAsset(url,signal,canonical.rangeBytes),canonical.bytes);
  assert.equal(mocked.mock.callCount(),1);
});

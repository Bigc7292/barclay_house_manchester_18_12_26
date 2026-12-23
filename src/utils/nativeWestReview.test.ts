import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nativeWestReviewAsset as asset, nativeWestReviewSelection, preflightNativeWestReviewAsset, verifyNativeWestReviewFullBody } from './nativeWestReview';
import { canonicalNativeAssetForSearch } from './nativeReplacement';
import { projectSceneReady } from './nativeStartup';
import { createNativeWestLocalResponder } from '../../scripts/native-west-review-local-responder';
const origin='http://127.0.0.1:5494',url=origin+asset.path,flag='?nativeWestReview=1';
const signal=new AbortController().signal;
const local=process.env.NATIVE_WEST_LOCAL_GLB;
const bytes=local?Uint8Array.from(readFileSync(local)).buffer:undefined;
const exact={skip:!bytes?'Exact local candidate not provided (no raw GLB committed)':false};
const rangeHeader=`bytes 0-${asset.rangeBytes-1}/${asset.bytes}`;
const rangeResponse=(b:ArrayBuffer,header=rangeHeader)=>new Response(b,{status:206,headers:{'Content-Range':header}});

test('native WEST selector is exact local-only opt-in, default and canonicalOriginal rollback unchanged',()=>{
  assert.equal(nativeWestReviewSelection({origin,search:''}),'baseline');
  assert.equal(nativeWestReviewSelection({origin,search:flag}),'review');
  for(const search of ['?nativeWestReview','?nativeWestReview=0','?nativeWestReview=1&nativeWestReview=1','?nativeWestReview=1&nativeWestReview=0'])assert.equal(nativeWestReviewSelection({origin,search}),'blocked');
  for(const origin of ['https://example.com','https://barclayhousemanchestergf.vercel.app','http://192.168.1.1','http://localhost.example.com'])assert.equal(nativeWestReviewSelection({origin,search:flag}),'blocked');
  for(const search of ['?canonicalOriginal','?canonicalOriginal=1&nativeWestReview=1','?canonicalOriginal=1&canonicalOriginal=0&nativeWestReview=1'])assert.equal(nativeWestReviewSelection({origin,search}),'baseline');
  assert.deepEqual(canonicalNativeAssetForSearch(''),{path:'/hybrid/canonical-review/native-scene-v3-packed.glb',bytes:22511836,rangeBytes:196608});
  assert.deepEqual(canonicalNativeAssetForSearch(flag),canonicalNativeAssetForSearch(''));
  assert.deepEqual(canonicalNativeAssetForSearch('?canonicalOriginal'),{path:'/hybrid/project-side-rear-geometry-v4.glb',bytes:20245304,rangeBytes:131072});
});
test('native WEST exact full post-install transfer and subsequent steady; prior preflight cannot unmask',()=>{
  const full={name:url,initiatorType:'xmlhttprequest',responseEnd:20,decodedBodySize:asset.bytes,responseStatus:200};
  assert.equal(projectSceneReady(full,url,21,25,asset.bytes),false); // preflight ended before install
  assert.equal(projectSceneReady(full,url,19,21,asset.bytes),true);
  assert.equal(projectSceneReady(full,url,19,19.5,asset.bytes),false);
  assert.equal(projectSceneReady({...full,decodedBodySize:asset.rangeBytes,responseStatus:206},url,19,21,asset.bytes),false);
  assert.equal(projectSceneReady({...full,name:origin+canonicalNativeAssetForSearch('').path},url,19,21,asset.bytes),false);
  assert.equal(projectSceneReady({...full,decodedBodySize:asset.bytes-1},url,19,21,asset.bytes),false);
});
test('untrusted remote or altered candidate URL and malformed range never fall back to original',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array(1),{status:206,headers:{'Content-Range':'bytes 0-0/1'}}));
  await assert.rejects(()=>preflightNativeWestReviewAsset(url+'?changed=1',signal,origin),/invalid local asset URL/);
  await assert.rejects(()=>preflightNativeWestReviewAsset('https://example.com'+asset.path,signal,'https://example.com'),/invalid local asset URL/);
  assert.equal(mock.mock.callCount(),0);
  await assert.rejects(()=>preflightNativeWestReviewAsset(url,signal,origin),/range mismatch/);
  assert.equal(mock.mock.callCount(),1);
});
test('wrong full body length is rejected before attach',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array(20),{status:200}));
  await assert.rejects(()=>preflightNativeWestReviewAsset(url,signal,origin),/length mismatch/);assert.equal(mock.mock.callCount(),1);
});
test('local exact versioned body preflight validates 206 prefix and complete SHA, without hosted asset',exact,async t=>{
  const respond=await createNativeWestLocalResponder(origin,bytes!);
  const mock=t.mock.method(globalThis,'fetch',async(u:RequestInfo|URL,o?:RequestInit)=>respond({url:typeof u==='string'?u:u instanceof URL?u.href:u.url,method:'GET',range:new Headers(o?.headers).get('Range')})!);
  assert.equal(await preflightNativeWestReviewAsset(url,signal,origin),asset.bytes);
  assert.equal(mock.mock.callCount(),2);assert.equal(new Headers(mock.mock.calls[0].arguments[1]?.headers).get('Range'),'bytes=0-'+(asset.rangeBytes-1));
  assert.equal(respond({url:origin+'/unrelated',method:'GET'}),undefined);
  assert.equal(respond({url,method:'GET',range:`bytes=${asset.bytes}-`})!.status,416);
  const p=respond({url,method:'GET',range:'bytes=200-299'})!;assert.equal(p.status,206);assert.equal(p.headers.get('Content-Range'),`bytes 200-299/${asset.bytes}`);assert.deepEqual(new Uint8Array(await p.arrayBuffer()),new Uint8Array(bytes!,200,100));
});
test('exact candidate full 200 from range request is authenticated without second fetch',exact,async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response(bytes!.slice(0),{status:200}));
  assert.equal(await preflightNativeWestReviewAsset(url,signal,origin),asset.bytes);assert.equal(mock.mock.callCount(),1);
});
test('wrong prefix range SHA, full SHA, and full status fail closed',exact,async t=>{
  const corruptPrefix=bytes!.slice(0,asset.rangeBytes);new Uint8Array(corruptPrefix)[asset.rangeBytes-1]^=1;
  const bad=bytes!.slice(0);new Uint8Array(bad)[asset.bytes-1]^=1;
  const mock=t.mock.method(globalThis,'fetch',async()=>rangeResponse(corruptPrefix));
  await assert.rejects(()=>preflightNativeWestReviewAsset(url,signal,origin),/range SHA mismatch/);assert.equal(mock.mock.callCount(),1);
  mock.mock.mockImplementation(async(_u:RequestInfo|URL,o?:RequestInit)=>o?.headers?rangeResponse(bytes!.slice(0,asset.rangeBytes)):new Response(bad,{status:200}));
  await assert.rejects(()=>preflightNativeWestReviewAsset(url,signal,origin),/full SHA mismatch/);assert.equal(mock.mock.callCount(),3);
  mock.mock.mockImplementation(async(_u:RequestInfo|URL,o?:RequestInit)=>o?.headers?rangeResponse(bytes!.slice(0,asset.rangeBytes)):new Response(bytes!.slice(0,asset.rangeBytes),{status:206}));
  await assert.rejects(()=>preflightNativeWestReviewAsset(url,signal,origin),/full response mismatch/);
  await assert.rejects(()=>verifyNativeWestReviewFullBody(bad),/full SHA mismatch/);
});
test('aborted local preflight cannot approve exact candidate',exact,async t=>{
  const controller=new AbortController();controller.abort();
  t.mock.method(globalThis,'fetch',async()=>new Response(bytes!.slice(0),{status:200}));
  await assert.rejects(()=>preflightNativeWestReviewAsset(url,controller.signal,origin),{name:'AbortError'});
});

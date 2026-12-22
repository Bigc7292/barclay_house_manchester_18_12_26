import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import v2 from './externalGeometryV2Manifest.json';
import v3 from './externalGeometryV3Manifest.json';
import speed from './reviewTextureSpeedV3Manifest.json';
import proof from '../../docs/canonical-geometry-v3-pack-manifest.json';
import {compactReviewManifest,verifiedCanonicalSlices} from './reviewTextureSpeed';
import {canonicalNativeAssetForSearch,preflightNativeAsset} from '../utils/nativeReplacement';
test('V3 leaves V2 masks and six other add-ins exact; uses a single joined derivative',()=>{
  assert.deepEqual(v3.canonicalMasks,v2.canonicalMasks);
  assert.deepEqual(v3.overlayMasks,v2.overlayMasks);
  const index=v2.add.findIndex(x=>x.url==='/review-geometry-v2/upper-registration-e1-f2-f3.glb');
  assert.equal(v3.add[index].url,'/review-geometry-v3/upper-registration-e1-v3.glb');
  assert.deepEqual(v3.add.filter((_,i)=>i!==index),v2.add.filter((_,i)=>i!==index));
  assert.deepEqual(proof.geometryV3Ownership.map(x=>[x.mesh,x.primitive,x.triangles,x.netTriangles]),
    [[49,0,[2,3,8,9],192],[44,0,[2,3],606]]);
});
test('V3 Building seed is the single new combined add-on and exact nine shared images',async()=>{
  const manifest=compactReviewManifest(v3,speed);
  assert.equal(manifest.add.filter(a=>a.url.includes('upper-registration-e1')).length,1);
  assert.equal(manifest.add.filter(a=>a.url.startsWith('/review-speed/')).length,4);
  assert.equal((await verifiedCanonicalSlices(Uint8Array.from(fs.readFileSync('public/stage/plain.glb')).buffer,speed)).length,9);
});
test('V3 default packed-native preflights in one range and original rollback is preserved',async t=>{
  const candidate=canonicalNativeAssetForSearch('');
  assert.equal(candidate.path,'/hybrid/canonical-review/native-scene-v3-packed.glb');
  assert.equal(candidate.bytes,22511836);
  assert.equal(candidate.rangeBytes,196608);
  assert.deepEqual(canonicalNativeAssetForSearch('?canonicalOriginal=1'),{
    path:'/hybrid/project-side-rear-geometry-v4.glb',bytes:20245304,rangeBytes:131072});
  const file=fs.readFileSync('public'+candidate.path);
  const signal=new AbortController().signal;
  const response=new Response(Uint8Array.from(file.subarray(0,candidate.rangeBytes)),{status:206,headers:{'Content-Range':'bytes 0-196607/'+file.length}});
  const call=t.mock.method(globalThis,'fetch',async()=>response);
  assert.equal(await preflightNativeAsset('https://example.test'+candidate.path,signal,candidate.rangeBytes),candidate.bytes);
  assert.equal(call.mock.callCount(),1);
  assert.deepEqual(call.mock.calls[0].arguments[1],{signal,headers:{Range:'bytes=0-196607'}});
});

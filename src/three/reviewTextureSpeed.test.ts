import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LoaderUtils } from 'three';
import manifest from './externalFirstManifest.json';
import speed from './reviewTextureSpeedManifest.json';
import {compactReviewManifest,verifiedCanonicalSlices,sha256,resolveReviewTextureUri} from './reviewTextureSpeed';
import { reviewTextureSpeedRequested } from './externalFirstReview';
const canonical=()=>Uint8Array.from(fs.readFileSync('public/stage/plain.glb')).buffer;
test('verified seeded texture delivery default for canonical only',()=>{
  assert.equal(reviewTextureSpeedRequested('?reviewSpeed=1'),true);
  assert.equal(reviewTextureSpeedRequested('?externalReview=1'),true);
  assert.equal(reviewTextureSpeedRequested('?externalReview=1&reviewSpeed=1'),true);
  assert.equal(reviewTextureSpeedRequested('?canonicalOriginal=1'),false);
  const packed=compactReviewManifest(manifest);
  assert.equal(packed.add.filter(x=>x.url.startsWith('/review-speed/')).length,3);
  assert.equal(packed.canonicalMasks,manifest.canonicalMasks);
  assert.equal(packed.overlayMasks,manifest.overlayMasks);
  assert.equal(packed.retainedOverlay,manifest.retainedOverlay);
  assert.equal(packed.add.reduce((s,x)=>s+x.bytes,0),manifest.add.reduce((s,x)=>s+x.bytes,0)-6384852);
  assert.equal(LoaderUtils.resolveURL('/review-speed/shared/hash.png','http://localhost:5173/review-speed/addons/'),'http://localhost:5173/review-speed/shared/hash.png');
  const altered=structuredClone(manifest);altered.add[0].sha256='bad';
  assert.throws(()=>compactReviewManifest(altered),/source mismatch/);
});
test('canonical content-addressed slices verified with exact hash, offset and layout',async()=>{
  const data=canonical();
  const slices=await verifiedCanonicalSlices(data);
  assert.equal(slices.length,9);
  assert.equal(slices.reduce((s,x)=>s+x.bytes.byteLength,0),4115766);
  for(const s of slices)assert.equal(await sha256(s.bytes),speed.shared[s.uri as keyof typeof speed.shared].sha256);
  const invalid=structuredClone(speed);const key=Object.keys(invalid.shared)[0] as keyof typeof invalid.shared;
  invalid.shared[key].binOffset+=4;
  await assert.rejects(()=>verifiedCanonicalSlices(data,invalid),/Invalid review-speed image slice/);
  const badLayout=structuredClone(speed);badLayout.layoutHash='bad';
  await assert.rejects(()=>verifiedCanonicalSlices(data,badLayout),/layout mismatch/);
  const bad=canonical(); new Uint8Array(bad)[100]^=1;
  await assert.rejects(()=>verifiedCanonicalSlices(bad),/canonical\/layout mismatch/);
});
test('generated compact add-ons retained by fixed hash and exact file size',async()=>{
  for(const a of speed.assets){
    const bytes=Uint8Array.from(fs.readFileSync('public'+a.derivative.url)).buffer;
    assert.equal(bytes.byteLength,a.derivative.bytes);assert.equal(await sha256(bytes),a.derivative.sha256);
  }
});


test('shared URI resolver rejects cross-origin, unknown, query, and fragment before fetch',()=>{
  const uri=Object.keys(speed.shared)[0],origin='http://localhost:5398';
  const expected=new Set([uri]),blobs=new Map([[uri,'blob:verified']]);
  assert.deepEqual(resolveReviewTextureUri(origin+uri,origin,expected,blobs),{url:'blob:verified',sharedPath:uri});
  assert.deepEqual(resolveReviewTextureUri('blob:internal',origin,expected,blobs),{url:'blob:internal'});
  for(const bad of ['https://other.example'+uri,origin+uri+'?x=1',origin+uri+'#x',origin+'/review-speed/shared/unknown.png'])
    assert.throws(()=>resolveReviewTextureUri(bad,origin,expected,blobs),/Unexpected/);
});

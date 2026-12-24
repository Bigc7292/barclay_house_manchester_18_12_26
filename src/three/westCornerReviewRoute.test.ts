import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import base from './externalGeometryV3Manifest.json';
import west from './westCornerReviewManifest.json';
import { compactReviewManifest } from './reviewTextureSpeed';
import { westCornerReviewRequested, verifyWestOverlayBytes, westOverlayAsset } from './westCornerReviewRoute';
import { canonicalNativeAssetForSearch } from '../utils/nativeReplacement';
import { partitionRedIndices } from './redCornerIndexReview';
import { splitMarkIndex } from './latestOwnerMarkReview';
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('west review defaults only on mounted standalone Building; explicit prior and rollback fail closed',()=>{
  // Direct Building and stale Maps/interior query when the actual Building
  // component mounts before App URL replacement. Context is authoritative.
  for(const q of ['', '?space=building', '?space=map3d', '?space=lowergf', '?westCornerReview=1', '?space=building&westCornerReview=1']){
    assert.equal(westCornerReviewRequested(q,true),true,q);
    assert.equal(westCornerReviewRequested(q,false),false,q);
  }
  for(const q of ['?westCornerReview', '?westCornerReview=0', '?space=building&westCornerReview=0', '?westCornerReview=1&westCornerReview=1','?westCornerReview=1&westCornerReview=0','?westCornerReview=true','?canonicalOriginal','?canonicalOriginal=0','?westCornerReview=1&canonicalOriginal']){
    assert.equal(westCornerReviewRequested(q,true),false,q);
    assert.equal(westCornerReviewRequested(q,false),false,q);
  }
  // Maps native asset selection is entirely independent of Building default.
  for(const q of ['', '?space=map3d', '?westCornerReview=1','?westCornerReview=0','?westCornerReview=1&westCornerReview=0'])assert.deepEqual(canonicalNativeAssetForSearch(q),canonicalNativeAssetForSearch(''),q);
  assert.deepEqual(canonicalNativeAssetForSearch('?canonicalOriginal&westCornerReview=1'),canonicalNativeAssetForSearch('?canonicalOriginal'));
});
test('exact fd45 reviewed package reuses seven existing assets and adds only five authorized west add-ins',()=>{
  assert.deepEqual(west.add.slice(0,base.add.length),base.add);
  assert.equal(west.add.length,12);assert.equal(base.add.length,7);
  const active=compactReviewManifest(west);assert.equal(active.add.length,12);
  assert.equal(active.add.filter(x=>x.url.startsWith('/review-speed/')).length,4);
  assert.deepEqual(active.add.slice(7),west.add.slice(7));
  for(const a of west.add.slice(7)){
    assert.ok(a.url.startsWith('/review-west-corner/'));
    assert.ok(!a.url.includes('lower-belt'));
    const bytes=readFileSync('public'+a.url);assert.equal(bytes.length,a.bytes);assert.equal(sha(bytes),a.sha256);
  }
  for(const [file,hash] of [ ['westCornerReviewManifest.json','07564ed598c32408bc1b6857008712386218abf6265d0a6f3d882a60b6368159'], ['westCornerMasonryReview.ts','d406b6adf7366015d7faa6de69866010ba1a3f9238a61177260906e94930281a'], ['latestOwnerMarkReview.ts','4e1e57f62cef3a1f8dc3edc58a1147c1e6600e98e0022da6275c7d193172da88'], ['redCornerIndexReview.ts','7e8f699a65e0a672d0f531748cfc794efe9e5cb6a6e5705998b0ca51b3492d00'] ]) assert.equal(sha(readFileSync('src/three/'+file)),hash);
});
test('original overlay exact byte/hash guard detects corruption before applying masks',async()=>{
  const bytes=Uint8Array.from(readFileSync('public'+westOverlayAsset.url));
  await verifyWestOverlayBytes(bytes.buffer);
  await assert.rejects(()=>verifyWestOverlayBytes(bytes.slice(1).buffer),/length mismatch/);
  bytes[100]^=1;await assert.rejects(()=>verifyWestOverlayBytes(bytes.buffer),/hash mismatch/);
});
test('red source partitions reject duplicate/out-of-range ordinals',()=>{
  const ix=new Uint16Array([0,1,2,2,1,3,4,5,6]);
  assert.deepEqual([...splitMarkIndex(ix,[1]).selected],[2,1,3]);
  assert.throws(()=>splitMarkIndex(ix,[1,1]));assert.throws(()=>splitMarkIndex(ix,[3]));
  assert.throws(()=>partitionRedIndices(ix,[[0,0]]));assert.throws(()=>partitionRedIndices(ix,[[1,3]]));
});

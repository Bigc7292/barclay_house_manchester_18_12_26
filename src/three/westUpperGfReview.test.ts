import {westCornerReviewRequested} from './westCornerReviewRoute';
import assert from 'node:assert/strict';import test from 'node:test';import { readFileSync } from 'node:fs';import { createHash } from 'node:crypto';
import manifest from './westCornerReviewManifest.json';
import {compactReviewManifest}from './reviewTextureSpeed';
import {applyWestUpperGfOptIn,oldWall,reviewWall,reviewGlazing,westUpperGfReviewRequested,withWestUpperGfReview} from './westUpperGfReview';

test('three-window guarded Building default only, explicit prior/rollback unchanged',()=>{
 assert.equal(westUpperGfReviewRequested('',true),true);assert.equal(westUpperGfReviewRequested('',false),false);assert.equal(westUpperGfReviewRequested('?westUpperGfReview=0',true),false);assert.equal(westUpperGfReviewRequested('?westUpperGfReview=1',false),false);assert.equal(westUpperGfReviewRequested('?westUpperGfReview=1&westUpperGfReview=1',true),false);assert.equal(westUpperGfReviewRequested('?westUpperGfReview=true',true),false);assert.equal(westUpperGfReviewRequested('?westUpperGfReview=1',true),true);
 const packed=compactReviewManifest(manifest),next=withWestUpperGfReview(packed);
 assert.equal(next.canonicalMasks,packed.canonicalMasks);assert.equal(next.overlayMasks,packed.overlayMasks);assert.equal(next.hideOverlayNames,packed.hideOverlayNames);assert.equal(next.retainedOverlay,packed.retainedOverlay);
 assert.deepEqual(next.add.filter(x=>x.url!==reviewWall.url&&x.url!==reviewGlazing.url),packed.add.filter(x=>x.url!==oldWall.url));assert.equal(next.add.length,packed.add.length+1);assert.equal(packed.add.filter(x=>x.url===oldWall.url).length,1);
 for(const asset of [oldWall,reviewWall,reviewGlazing]){const b=readFileSync('public'+asset.url);assert.equal(b.length,asset.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),asset.sha256);}
 assert.throws(()=>withWestUpperGfReview({...packed,add:packed.add.filter(x=>x.url!==oldWall.url)}),/source package mismatch/);
});
test('optional asset failure falls back exact corrected package; abort never retries',async()=>{
 const calls:unknown[]=[];let fail=true;const signal=new AbortController();
 const result=await applyWestUpperGfOptIn(manifest,async m=>{calls.push(m);if(fail){fail=false;throw Error('asset invalid')}},signal.signal);
 assert.equal(result,'rejected');assert.equal(calls.length,2);assert.equal(calls[1],manifest);
 calls.length=0;const good=await applyWestUpperGfOptIn(manifest,async m=>{calls.push(m)},signal.signal);assert.equal(good,'ready');assert.equal(calls.length,1);
 calls.length=0;const aborted=new AbortController();await assert.rejects(()=>applyWestUpperGfOptIn(manifest,async m=>{calls.push(m);aborted.abort();throw Error('aborted')},aborted.signal));assert.equal(calls.length,1);
});

test('default three-window route respects canonicalOriginal/west prior and actual component context',()=>{for(const search of ['?canonicalOriginal=1','?westCornerReview=0','?westCornerReview=1&westCornerReview=1'])assert.equal(westUpperGfReviewRequested(search,westCornerReviewRequested(search,true)),false);assert.equal(westUpperGfReviewRequested('?space=map3d',westCornerReviewRequested('?space=map3d',false)),false);assert.equal(westUpperGfReviewRequested('?space=building',westCornerReviewRequested('?space=building',true)),true);});

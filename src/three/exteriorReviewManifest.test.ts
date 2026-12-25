import test from 'node:test';
import assert from 'node:assert/strict';
import { startExteriorReviewManifest, loadBaseReviewManifest, loadWestReviewManifest } from './exteriorReviewManifest';
import { reviewRequested } from './externalFirstReview';
import { westCornerReviewRequested } from './westCornerReviewRoute';
import base from './externalGeometryV3Manifest.json';
import west from './westCornerReviewManifest.json';

test('ordinary Building starts only west manifest; explicit prior/fallback starts only base, original neither',async()=>{
 const calls:string[]=[];
 const loaders={base:async()=>{calls.push('base');return {default:base}},west:async()=>{calls.push('west');return {default:west}}};
 for(const [query,westRejected,wanted] of [
  ['',false,'west'],
  ['?westCornerReview=1',false,'west'],
  ['?westCornerReview=0',false,'base'],
  ['?westCornerReview=broken',false,'base'],
  ['?westCornerReview=1&westCornerReview=1',false,'base'],
  ['',true,'base'],
  ['?canonicalOriginal=1',false,null],
  ['?canonicalOriginal=1&westCornerReview=1',false,null],
 ] as const){
  calls.length=0;
  const started=startExteriorReviewManifest(reviewRequested(query),westCornerReviewRequested(query,true)&&!westRejected,loaders);
  if(!wanted){assert.equal(started,null);assert.deepEqual(calls,[]);}
  else {assert.deepEqual(calls,[wanted]);assert.deepEqual((await started!).default,wanted==='west'?west:base);}
 }
});
test('manifest failures reject without silently loading another package',async()=>{
 let baseCalls=0;
 const err=new Error('fixture failure');
 const p=startExteriorReviewManifest(true,true,{west:async()=>{throw err},base:async()=>{baseCalls++;return {default:base}}});
 await assert.rejects(p!,e=>e===err);assert.equal(baseCalls,0);
});
test('actual dynamic modules return exactly the original JSON definitions',async()=>{
 assert.deepEqual((await loadBaseReviewManifest()).default,base);
 assert.deepEqual((await loadWestReviewManifest()).default,west);
});


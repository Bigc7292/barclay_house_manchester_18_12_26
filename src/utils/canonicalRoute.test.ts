import test from 'node:test';
import assert from 'node:assert/strict';
import {useCanonicalExterior,canonicalPoster} from './canonicalRoute';
import {canonicalNativeAssetForSearch,nativeProjectAsset,canonicalNativeProjectAsset} from './nativeReplacement';
import {reviewRequested,reviewTextureSpeedRequested} from '../three/externalFirstReview';
test('one canonical default selection across both exterior renderers and still; exact original rollback',()=>{
 for(const q of ['', '?space=building','?space=map3d','?externalReview=0','?nativeCombinedTrial=1','?nativeScheduleTrace=1']){
  assert.equal(useCanonicalExterior(q),true);assert.equal(reviewRequested(q),true);assert.equal(reviewTextureSpeedRequested(q),true);
  assert.deepEqual(canonicalNativeAssetForSearch(q),{path:canonicalNativeProjectAsset,bytes:22072228,rangeBytes:196608});assert.equal(canonicalPoster(q),'/startup/barclay-canonical-front.webp');
 }
 for(const q of ['?canonicalOriginal=1','?canonicalOriginal=0','?canonicalOriginal=1&canonicalOriginal=1','?canonicalOriginal=../other.glb']){
  assert.equal(useCanonicalExterior(q),false);assert.equal(reviewRequested(q),false);assert.equal(reviewTextureSpeedRequested(q),false);
  assert.deepEqual(canonicalNativeAssetForSearch(q),{path:nativeProjectAsset,bytes:20245304,rangeBytes:131072});assert.equal(canonicalPoster(q),'/startup/barclay-v4-front.webp');
 }
});

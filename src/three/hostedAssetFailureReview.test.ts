import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {observeLoadingManagerFailure} from './barclayAssetLoader';
test('review-only shared error observer preserves original handler and unsubscribes on revoke',()=>{
 const manager=new THREE.LoadingManager();let prior=0,review=0;const original=()=>{prior++;};manager.onError=original;
 const stop=observeLoadingManagerFailure(manager,()=>{review++;});manager.itemError('asset');assert.equal(prior,1);assert.equal(review,1);stop();assert.equal(manager.onError,original);manager.itemError('later');assert.equal(prior,2);assert.equal(review,1);
 const stopAgain=observeLoadingManagerFailure(manager,()=>{throw Error('observer isolated')});assert.doesNotThrow(()=>manager.itemError('asset'));const replacement=()=>{};manager.onError=replacement;stopAgain();assert.equal(manager.onError,replacement);
});

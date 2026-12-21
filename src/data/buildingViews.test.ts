import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingView, views, readLintelReview, lintelReviewAsset, readEntranceHistoric, entranceHistoricAsset} from './buildingViews';
test('standalone links open known cameras and reject inherited keys',()=>{
  for(const key of Object.keys(views)) assert.equal(buildingView(key),key);
  for(const key of [null,'constructor','__proto__','bad']) assert.equal(buildingView(key),'building');
});

test('entrance detail review is isolated to an explicit Building URL',()=>{
  for(const query of ['', '?lintelReview=1', '?space=map3d&lintelReview=1', '?space=lowergf&lintelReview=1',
    '?space=building&lintelReview=0', '?space=building&lintelReview=true']){
    assert.equal(readLintelReview(new URLSearchParams(query)),false);
  }
  assert.equal(readLintelReview(new URLSearchParams('?space=building&preset=entrance&lintelReview=1')),true);
  assert.equal(lintelReviewAsset,'/hybrid/heritage-lintel.glb');
});
test('historic entrance needs both opt-in Building flags and a separate GLB',()=>{
  assert.equal(readEntranceHistoric(new URLSearchParams('?space=building&entranceReference=1')),false);
  assert.equal(readEntranceHistoric(new URLSearchParams('?space=map3d&lintelReview=1&entranceReference=1')),false);
  assert.equal(readEntranceHistoric(new URLSearchParams('?space=building&lintelReview=1&entranceReference=1')),true);
  assert.notEqual(entranceHistoricAsset,lintelReviewAsset);
});
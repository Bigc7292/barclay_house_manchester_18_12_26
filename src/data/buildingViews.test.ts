import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingView, views, readWestEscapeReview, westEscapeReviewAsset} from './buildingViews';
test('standalone links open known cameras and reject inherited keys',()=>{
  for(const key of Object.keys(views)) assert.equal(buildingView(key, true),key);
  for(const key of [null,'constructor','__proto__','bad']) assert.equal(buildingView(key),'building');
});

test('west stair is available only via an explicit Building review route',()=>{
  for(const query of ['', '?westEscape=1', '?space=map3d&westEscape=1', '?space=building&westEscape=0',
    '?space=lowergf&westEscape=1','?space=building&westEscape=true']){
    assert.equal(readWestEscapeReview(new URLSearchParams(query)),false);
  }
  assert.equal(readWestEscapeReview(new URLSearchParams('?space=building&westEscape=1')),true);
  assert.equal(buildingView('west-stair-review'),'building');
  assert.equal(buildingView('west-stair-review',true),'west-stair-review');
  assert.equal(westEscapeReviewAsset,'/hybrid/heritage-west-escape.glb');
});
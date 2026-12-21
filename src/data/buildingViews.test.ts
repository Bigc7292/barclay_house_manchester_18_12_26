import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingView,views,buildingEntranceAsset,normalizeBuildingEntranceLink} from './buildingViews';
import {nativeAsset} from '../utils/nativeReplacement';

test('standalone links open known cameras and reject inherited keys',()=>{
  for(const key of Object.keys(views)) assert.equal(buildingView(key),key);
  for(const key of [null,'constructor','__proto__','bad']) assert.equal(buildingView(key),'building');
});

test('legacy protected entrance URLs keep Building, Entrance, noon and Project but lose obsolete mode flags',()=>{
  for (const suffix of ['', '&lintelReview=1','&lintelReview=1&entranceReference=1']){
    const params=new URLSearchParams('space=building&preset=entrance&tod=noon&model=project'+suffix);
    normalizeBuildingEntranceLink(params);
    assert.equal(params.toString(),'space=building&preset=entrance&tod=noon&model=project');
  }
  const legacyMap=new URLSearchParams('space=map3d&preset=street&model=google&lintelReview=1&entranceReference=1');
  normalizeBuildingEntranceLink(legacyMap);
  assert.equal(legacyMap.toString(),'space=map3d&preset=street&model=google');
  assert.equal(buildingEntranceAsset,'/hybrid/heritage-entrance.glb');
  assert.equal(nativeAsset,'/hybrid/heritage-depth.glb');
});

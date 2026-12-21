import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingView, initialStandaloneBuilding, views} from './buildingViews';
test('standalone links open known cameras and reject inherited keys',()=>{
  for(const key of Object.keys(views)) assert.equal(buildingView(key),key);
  for(const key of [null,'constructor','__proto__','bad']) assert.equal(buildingView(key),'building');
});

test('bare links start in Maps while explicit Building and legacy detail links are retained', () => {
  for (const search of ['', 'tod=night', 'utm_source=sales&model=project', 'model=google',
    'space=map3d&preset=street', 'space=map3d&preset=canal&model=google',
    'space=map3d&preset=entrance&camera=shared', 'space=map3d&preset=canal&destination=station',
    'space=lowergf&preset=g13_lounge', 'space=interior&preset=interior', 'preset=entrance']) {
    const params = new URLSearchParams(search);
    assert.equal(initialStandaloneBuilding(params), false, search);
    assert.equal(params.toString(), new URLSearchParams(search).toString(), search);
  }
  for (const search of ['space=building&tod=night&preset=front', 'space=building&preset=roof',
    'space=map3d&preset=entrance', 'space=map3d&preset=facade&model=project',
    'space=map3d&preset=canal&model=project']) {
    assert.equal(initialStandaloneBuilding(new URLSearchParams(search)), true, search);
  }
});
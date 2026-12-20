import test from 'node:test';
import assert from 'node:assert/strict';
import { googleRouteFor } from './routeDisplay';
import type {ResolvedWalkingRoute} from '../data/barclayGeo';
const r: ResolvedWalkingRoute = {landmarkId:'station',travelMode:'WALKING',
  path:[{lat:0,lng:0},{lat:1,lng:1}],steps:[],source:'google-routes',distanceMeters:100,durationMinutes:2};
test('Google results match both the destination and travel mode',()=>{
  assert.equal(googleRouteFor(r,'station','WALKING'),r);
  assert.equal(googleRouteFor(r,'school','WALKING'),null);
  assert.equal(googleRouteFor(r,'station','DRIVING'),null);
});
test('offline, partial and pending results never receive Google route labels',()=>{
  for(const value of [null,{...r,source:'fallback' as const},{...r,path:[]},{...r,durationMinutes:NaN}])
    assert.equal(googleRouteFor(value,'station','WALKING'),null);
});

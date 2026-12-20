import test from 'node:test';
import assert from 'node:assert/strict';
import {exteriorLights} from './exteriorLighting';

test('exterior has distinct, fixed world-space lighting for each preset',()=>{
  assert.deepEqual(Object.keys(exteriorLights),['morning','noon','golden','night']);
  assert.ok(exteriorLights.morning.sun[0]>0 && exteriorLights.golden.sun[0]<0);
  assert.ok(exteriorLights.golden.sun[1]<exteriorLights.noon.sun[1]);
  for(const x of Object.values(exteriorLights)){
    assert.ok(x.canalFill>0 && x.canalFill<x.direct);
    assert.ok(x.contactShadow>0 && x.contactShadow<=0.4);
    assert.ok(x.environment>0 && x.environment<1);
  }
  assert.ok(exteriorLights.night.direct<exteriorLights.golden.direct);
  assert.ok(exteriorLights.night.entrance>exteriorLights.golden.entrance);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {exteriorWeatherKind} from './exteriorPatina';
test('weather stone, render and membrane independently; do not tint glazing or signage',()=>{
  assert.equal(exteriorWeatherKind('MAT_Facade_Limestone'),'stone');
  assert.equal(exteriorWeatherKind('MAT_Canal_Render'),'render');
  assert.equal(exteriorWeatherKind('Concrete_block.001'),'render');
  assert.equal(exteriorWeatherKind('Roof.001'),'roof');
  for(const name of ['MAT_Mullions_DarkSteel','Glass_dark','Lettering_gilt.001','Floor.001','Enclosure - dark ribbed finish'])assert.equal(exteriorWeatherKind(name),undefined);
});

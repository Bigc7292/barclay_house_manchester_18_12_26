import test from 'node:test';
import assert from 'node:assert/strict';
import {viewModeFor} from './viewModes';

test('Explore is the default and a presentation temporarily hides the professional tools',()=>{
  assert.equal(viewModeFor(false,false),'explore');
  assert.equal(viewModeFor(false,true),'professional');
  for(const pro of [true,false]) assert.equal(viewModeFor(true,pro),'presentation');
});

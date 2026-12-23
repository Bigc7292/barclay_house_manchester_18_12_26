import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveMapHistoryCamera } from './mapHistoryRestore';
const preset={range:122},saved={range:250};
test('saved Back/Forward pose takes precedence over route and preset',()=>{
  assert.deepEqual(resolveMapHistoryCamera(saved,true,preset),{kind:'saved',camera:saved});
  assert.deepEqual(resolveMapHistoryCamera(saved,false,preset),{kind:'saved',camera:saved});
});
test('unsaved destination owns its ordinary route frame, no double preset command',()=>{
  assert.deepEqual(resolveMapHistoryCamera(undefined,true,preset),{kind:'route'});
});
test('unsaved ordinary history entry restores current calibrated preset',()=>{
  assert.deepEqual(resolveMapHistoryCamera(undefined,false,preset),{kind:'preset',camera:preset});
});

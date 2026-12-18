import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyInteractiveUserData,
  nextTvChannel,
  resolveLowerGfUnitAtX,
  resolveWindowBackdropSide,
} from './interactiveProps';

test('nextTvChannel cycles from off through channels and back to off', () => {
  assert.equal(nextTvChannel('off'), 'ambient');
  assert.equal(nextTvChannel('ambient'), 'canal');
  assert.equal(nextTvChannel('canal'), 'weather');
  assert.equal(nextTvChannel('weather'), 'off');
});

test('resolveWindowBackdropSide locks each window permanently to canal or street', () => {
  assert.equal(resolveWindowBackdropSide('ext_north_canal'), 'canal');
  assert.equal(resolveWindowBackdropSide('ext_west_wall'), 'street');
  assert.equal(resolveWindowBackdropSide('Window_0_POSITION_UNSOURCED_backdrop'), 'canal');
  assert.equal(resolveWindowBackdropSide('Window_2_POSITION_UNSOURCED_backdrop'), 'canal');
  assert.equal(resolveWindowBackdropSide('Window_3_POSITION_UNSOURCED_backdrop'), 'street');
});

test('classifyInteractiveUserData resolves explicit kinds and assetKeys without panorama switching', () => {
  assert.equal(classifyInteractiveUserData({ interactiveKind: 'tv' }), 'tv');
  assert.equal(classifyInteractiveUserData({ interactiveKind: 'lamp' }), 'lamp');
  assert.equal(classifyInteractiveUserData({ interactiveKind: 'curtain' }), 'curtain');
  assert.equal(classifyInteractiveUserData({ interactiveKind: 'panorama' }), null);
  assert.equal(classifyInteractiveUserData({ assetKey: 'tv_display' }), 'tv');
  assert.equal(classifyInteractiveUserData({ assetKey: 'bedside_lamp' }), 'lamp');
  assert.equal(classifyInteractiveUserData({ assetKey: 'floor_lamp' }), 'lamp');
  assert.equal(classifyInteractiveUserData({ assetKey: 'dining_pendant' }), 'lamp');
  assert.equal(classifyInteractiveUserData({ assetKey: 'sheer_curtains' }), 'curtain');
  assert.equal(classifyInteractiveUserData({ assetKey: 'window_blinds_twobed' }), 'curtain');
  assert.equal(classifyInteractiveUserData({ assetKey: 'sofa_main' }), null);
  assert.equal(classifyInteractiveUserData(undefined), null);
});

test('resolveLowerGfUnitAtX maps presets and coordinates to the right unit', () => {
  assert.equal(resolveLowerGfUnitAtX(-6, 'lgf_all'), 'all');
  assert.equal(resolveLowerGfUnitAtX(0, 'g13_lounge'), 'g13');
  assert.equal(resolveLowerGfUnitAtX(-6, 'walk'), 'g13');
  assert.equal(resolveLowerGfUnitAtX(0, 'walk'), 'g12');
  assert.equal(resolveLowerGfUnitAtX(6, 'walk'), 'g11');
});

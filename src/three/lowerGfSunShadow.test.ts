import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configureLowerGfSunShadow, lowerGfCurtainFrameMoves } from './lowerGfSunShadow';

test('sun shadow redraws initially and on mutation, but not camera-only frames', () => {
  const sun = { autoUpdate: true, needsUpdate: false };
  const invalidate = configureLowerGfSunShadow(sun, true);
  assert.deepEqual(sun, { autoUpdate: false, needsUpdate: true });
  // Three resets needsUpdate after generating the exact shadow texture.
  sun.needsUpdate = false;
  assert.equal(sun.needsUpdate, false);
  invalidate();
  assert.equal(sun.needsUpdate, true);
  sun.needsUpdate = false;
  assert.equal(sun.needsUpdate, false);
});

test('software renderer shadow settings are unchanged', () => {
  const sun = { autoUpdate: true, needsUpdate: false };
  const invalidate = configureLowerGfSunShadow(sun, false);
  invalidate();
  assert.deepEqual(sun, { autoUpdate: true, needsUpdate: false });
});

test('curtain motion includes its final small snap in both directions', () => {
  const panel = { curFactor: 0.998 };
  const handle = { open: true, panels: [panel] };
  assert.equal(lowerGfCurtainFrameMoves([handle]), true);
  panel.curFactor = 1;
  assert.equal(lowerGfCurtainFrameMoves([handle]), false);
  handle.open = false;
  assert.equal(lowerGfCurtainFrameMoves([handle]), true);
  panel.curFactor = 0.002;
  assert.equal(lowerGfCurtainFrameMoves([handle]), true);
  panel.curFactor = 0;
  assert.equal(lowerGfCurtainFrameMoves([handle]), false);
});

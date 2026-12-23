import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLowerGfPointerOwner } from './lowerGfPointerOwner';

test('the first joystick contact owns movement; later contacts cannot steal it', () => {
  const owner = createLowerGfPointerOwner();
  assert.equal(owner.claim(7), true);
  assert.equal(owner.claim(8), false);
  assert.equal(owner.owns(7), true);
  assert.equal(owner.owns(8), false);
  // Unrelated release is ignored by the UI, which checks owns() first.
  assert.equal(owner.reset(), 7);
  assert.equal(owner.owns(7), false);
  assert.equal(owner.claim(8), true);
});

test('blur/cancel/lost capture clear old ownership before releasing capture', () => {
  const owner = createLowerGfPointerOwner();
  assert.equal(owner.reset(), null);
  assert.equal(owner.claim(0), true);
  assert.equal(owner.reset(), 0);
  assert.equal(owner.reset(), null);
  assert.equal(owner.owns(0), false);
  assert.equal(owner.claim(42), true);
  assert.equal(owner.owns(42), true);
});

test('only a captured owner can move; absent capture requests an immediate reset', () => {
  const owner = createLowerGfPointerOwner();
  assert.equal(owner.motion(7, false), 'ignore');
  assert.equal(owner.claim(7), true);
  assert.equal(owner.motion(8, true), 'ignore');
  assert.equal(owner.motion(8, false), 'ignore');
  assert.equal(owner.motion(7, true), 'move');
  assert.equal(owner.motion(7, false), 'reset');
  assert.equal(owner.reset(), 7);
  assert.equal(owner.motion(7, true), 'ignore');
  assert.equal(owner.claim(8), true);
  assert.equal(owner.motion(8, true), 'move');
});

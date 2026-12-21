import assert from 'node:assert/strict';
import test from 'node:test';
import { createWalkPress } from './walkPress';

function element() {
  let pointer: number | null = null;
  return {
    setPointerCapture(id: number) { pointer = id },
    hasPointerCapture(id: number) { return pointer === id },
    releasePointerCapture() { pointer = null },
  } as unknown as HTMLElement;
}

test('held turn cannot be cleared by another button or stale pointer', () => {
  let time = 0;
  const ctrl = createWalkPress(() => time), left = element(), right = element();
  assert.equal(ctrl.begin(1, left), true);
  assert.equal(ctrl.begin(2, right), false);
  assert.equal(ctrl.settle(2, right, false), null);
  assert.equal(ctrl.settle(1, right, true), null);
  time = 100;
  assert.deepEqual(ctrl.settle(1, left, false), { tap: true });
  assert.equal(ctrl.settle(1, left, true), null);
});
test('cancel or mode change releases capture without a tap, allowing immediate re-entry', () => {
  let time = 0;
  const ctrl = createWalkPress(() => time), left = element(), right = element();
  assert.equal(ctrl.begin(1, left), true);
  ctrl.cancel();
  assert.equal(left.hasPointerCapture(1), false);
  assert.equal(ctrl.settle(1, left, false), null);
  assert.equal(ctrl.begin(2, right), true);
  time = 500;
  assert.deepEqual(ctrl.settle(2, right, false), { tap: false });
  assert.equal(ctrl.begin(3, right), true);
  assert.deepEqual(ctrl.settle(3, right, true), { tap: false });
});

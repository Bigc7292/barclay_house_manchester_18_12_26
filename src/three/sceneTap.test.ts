import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSceneTapTracker } from './sceneTap';

const p = (pointerId: number, clientX = 0, clientY = 0) => ({ pointerId, clientX, clientY });

test('single touch or mouse click with normal jitter activates', () => {
  const g = createSceneTapTracker();
  g.down(p(1));
  g.move(p(1, 3, 3));
  assert.equal(g.up(p(1, 2, 2)), true);
  assert.equal(g.up(p(1)), false);
});
test('cancel, lost capture and nonmonotonic drag cannot activate', () => {
  const g = createSceneTapTracker();
  g.down(p(1));
  g.cancel(1);
  assert.equal(g.up(p(1)), false);
  g.down(p(1));
  g.move(p(1, 10));
  assert.equal(g.up(p(1, 0)), false);
});
test('neither pinch finger activates, then a new single pointer works', () => {
  const g = createSceneTapTracker();
  g.down(p(1));
  g.down(p(2, 10));
  assert.equal(g.up(p(2, 10)), false);
  assert.equal(g.up(p(1)), false);
  g.down(p(3));
  assert.equal(g.up(p(3)), true);
});
test('blur reset discards pending input', () => {
  const g = createSceneTapTracker();
  g.down(p(1));
  g.reset();
  assert.equal(g.up(p(1)), false);
});

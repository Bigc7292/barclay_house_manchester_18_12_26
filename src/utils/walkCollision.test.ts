import assert from 'node:assert/strict';
import test from 'node:test';
import {
  placementCollisionBox,
  segmentCollisionBox,
  walkMoveBlocked,
} from './walkCollision';

test('sealed Living/Bed2 partition stops sustained forward movement', () => {
  const boxes = [segmentCollisionBox('bed2-south-seal', 0.47, -1.36, 3.55, -1.05, 0.18)];
  assert.equal(walkMoveBlocked(2.9, -0.55, 0.25, -0.35, boxes), true);
  assert.equal(walkMoveBlocked(2.9, -0.55, 0, 0.2, boxes), false);
});

test('sofa, ottoman/coffee table and floor lamp volumes stop the camera', () => {
  const boxes = [
    placementCollisionBox('sofa', [2.98, 0, -0.08], [1.92, 0.84, 0.84], -Math.PI / 2),
    placementCollisionBox('coffee', [1.62, 0, 0.15], [1.14, 0.43, 0.72], Math.PI / 2),
    placementCollisionBox('lamp', [3.26, 0, -1.42], [0.46, 1.64, 0.46], 0),
  ];
  assert.equal(walkMoveBlocked(2.15, -0.08, 0.3, 0, boxes), true);
  assert.equal(walkMoveBlocked(1.62, 0.95, 0, -0.3, boxes), true);
  assert.equal(walkMoveBlocked(2.8, -1.42, 0.25, 0, boxes), true);
});

test('door gap remains passable and overlapped spawn can escape', () => {
  const boxes = [
    segmentCollisionBox('a', -0.51, -1.13, -0.36, -1.13, 0.16),
    segmentCollisionBox('b', 0.47, -1.36, 2.3, -1.36, 0.16),
    placementCollisionBox('console', [0.24, 0, 3.45], [0.98, 0.78, 0.34], -Math.PI / 2),
  ];
  assert.equal(walkMoveBlocked(0.05, -0.75, 0, -0.35, boxes), false);
  // Hall spawn clear of console/art wall.
  assert.equal(walkMoveBlocked(-0.75, 3.95, 0.2, -0.3, boxes), false);
  // If a preset ever starts overlapped, moving away is not trapped.
  assert.equal(walkMoveBlocked(0.1, 3.45, -0.25, 0, boxes), false);
  assert.equal(walkMoveBlocked(0.1, 3.45, 0.25, 0, boxes), true);
});

test('G13 window wall volume keeps camera off curtain plane', () => {
  const boxes = [segmentCollisionBox('g13-north-window', -10.2, -3.4, -2.2, -4.6, 0.3)];
  assert.equal(walkMoveBlocked(-6, -3.2, 0, -0.35, boxes, 0.34, -0.7), true);
});

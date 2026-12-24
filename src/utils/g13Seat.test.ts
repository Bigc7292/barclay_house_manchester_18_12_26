import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canUseG13Seat, g13SeatRequested, seatPathClear, sofaSeatLocalPose } from './g13Seat';

const box = { xMin: -.9, xMax: .9, zMin: -.4, zMax: .4, yMax: .84 };
test('canary is exact and does not enable other presets, Orbit, measure or inspect', () => {
  assert.equal(g13SeatRequested('?g13Seat=1'), true);
  for (const q of ['', '?g13Seat=0', '?g13Seat=1&g13Seat=1']) assert.equal(g13SeatRequested(q), false);
  assert.equal(canUseG13Seat('g13_lounge', true, false, false), true);
  assert.equal(canUseG13Seat('g12_lounge', true, false, false), false);
  assert.equal(canUseG13Seat('g13_lounge', false, false, false), false);
  assert.equal(canUseG13Seat('g13_lounge', true, true, false), false);
  assert.equal(canUseG13Seat('g13_lounge', true, false, true), false);
});
test('only a near front-side camera can generate an above-sofa eye pose', () => {
  assert.equal(sofaSeatLocalPose([.4, 1.55, -.9], box), null);
  assert.equal(sofaSeatLocalPose([.4, 1.55, 2], box), null);
  assert.equal(sofaSeatLocalPose([1.5, 1.55, .8], box), null);
  const seat = sofaSeatLocalPose([.4, 1.55, .9], box)!;
  assert.ok(seat[0] > 0 && seat[1] > box.yMax && seat[2] < box.zMax && seat[2] > box.zMin);
});
test('sweep refuses obstacle/endpoint and permits clear return', () => {
  const stand = [0, .85, 1] as const, seat = [0, .48, 0] as const;
  const obstacle = { id:'coffee', cx:0, cz:.5, hx:.3, hz:.1, minY:-.7, maxY:0 };
  assert.equal(seatPathClear(stand, seat, [obstacle], -.7), false);
  assert.equal(seatPathClear(stand, seat, [], -.7), true);
  assert.equal(seatPathClear(seat, stand, [], -.7), true);
});

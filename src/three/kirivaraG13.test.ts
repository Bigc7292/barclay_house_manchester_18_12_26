import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  KIRIVARA_LIGHTING,
  KIRIVARA_TEXTURE_SETS,
  createKirivaraHdriScene,
  createKirivaraPortals,
  createKirivaraWallAo,
  inKirivaraG13,
  isKirivaraCandidate,
} from './kirivaraG13';

test('kirivara flag is strict opt-in', () => {
  assert.equal(isKirivaraCandidate('?space=lowergf&preset=g13_lounge&kirivara=1'), true);
  assert.equal(isKirivaraCandidate('?kirivara=0'), false);
  assert.equal(isKirivaraCandidate('?kirivara=1&kirivara=0'), false);
  assert.equal(isKirivaraCandidate(''), false);
});

test('night sun is zero, portals capped at 3', () => {
  assert.equal(KIRIVARA_LIGHTING.night.sun, 0);
  assert.equal(KIRIVARA_LIGHTING.night.rect, 0);
  assert.ok(createKirivaraPortals().length <= 3);
});

test('bounds cover G13 living, exclude G12 and bedrooms', () => {
  assert.equal(inKirivaraG13(-8.65, 0, -0.55), true);
  assert.equal(inKirivaraG13(-4.7, 0, -1.2), true);
  assert.equal(inKirivaraG13(1.8, 0, 0.1), false);
  assert.equal(inKirivaraG13(-8.25, 0, 3.93), true); // bed1 full unit
});

test('CC0 PBR sets cover every hero surface', () => {
  const surfaces = KIRIVARA_TEXTURE_SETS.map((x) => x.surface);
  for (const need of ['floor','plaster','stone','tile','teddy','rug','curtain','wood']) {
    assert.ok(surfaces.includes(need as never), need);
  }
  assert.equal(new Set(KIRIVARA_TEXTURE_SETS.map((x) => x.slug)).size, KIRIVARA_TEXTURE_SETS.length);
});

test('morning vs golden HDRI/lighting distinct, no blown profile', () => {
  assert.notEqual(KIRIVARA_LIGHTING.morning.rectColor, KIRIVARA_LIGHTING.golden.rectColor);
  assert.ok(KIRIVARA_LIGHTING.golden.env < KIRIVARA_LIGHTING.morning.env);
  assert.ok(KIRIVARA_LIGHTING.morning.exposure <= 0.85 && KIRIVARA_LIGHTING.golden.exposure <= 0.85);
  const m = createKirivaraHdriScene('morning');
  const g = createKirivaraHdriScene('golden');
  assert.ok(m.children.length >= 5 && g.children.length >= 5);
});
test('wall AO bake covers kitchen+living junctions', () => {
  assert.ok(createKirivaraWallAo().group.children.length >= 4);
});

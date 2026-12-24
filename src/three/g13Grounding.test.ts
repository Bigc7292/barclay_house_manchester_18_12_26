import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { groundG13VisibleBase, fitG13UndercounterHeight, g13GroundingReviewRequested } from './g13Grounding';

function fixture() {
  const root = new THREE.Group();
  const slot = new THREE.Group(); root.add(slot);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3,.2,3));
  floor.position.y = -.1; root.add(floor);
  const visiblePot = new THREE.Mesh(new THREE.BoxGeometry(.3,.4,.3));
  visiblePot.name = 'potted_plant_01_pot'; visiblePot.position.y=.2125; slot.add(visiblePot);
  const hiddenPebbles = new THREE.Mesh(new THREE.BoxGeometry(.2,.3,.2));
  hiddenPebbles.position.y=.15; slot.add(hiddenPebbles);
  return { root, slot, floor, visiblePot };
}

test('ground only the named visible base, not concealed lower geometry', () => {
  const {slot,floor,visiblePot}=fixture();
  const delta=groundG13VisibleBase(slot,floor,visiblePot.name);
  assert.ok(Math.abs(delta! + .0125)<1e-7);
  assert.ok(Math.abs(new THREE.Box3().setFromObject(visiblePot,true).min.y)<1e-7);
});

test('unknown alternate and incomplete receiver leave position unchanged', () => {
  const {slot,floor}=fixture();
  assert.equal(groundG13VisibleBase(slot,floor,'unknown'),null);
  slot.position.x=1.48;
  assert.equal(groundG13VisibleBase(slot,floor),null);
  assert.deepEqual(slot.position.toArray(),[1.48,0,0]);
});

test('vertical-only undercounter adjustment retains original footprint and anchor; rejects overheight and excessive distortion', () => {
  const {slot}=fixture(); slot.position.set(1,-.7,2);
  assert.equal(fitG13UndercounterHeight(slot,.799,.85,.860),true);
  assert.deepEqual(slot.position.toArray(),[1,-.7,2]);
  assert.equal(slot.scale.x,1);assert.equal(slot.scale.z,1);
  assert.ok(Math.abs(slot.scale.y-.85/.799)<1e-12);
  assert.equal(fitG13UndercounterHeight(slot,.7,.88,.86),false);
  assert.equal(fitG13UndercounterHeight(slot,.4,.82,.86),false);
});

test('review route strictly opt-in, duplicate and encoded fields fail closed', () => {
  assert.equal(g13GroundingReviewRequested('?space=lowergf&g13GroundingReview=1'),true);
  for(const q of ['', '?g13GroundingReview=0','?g13GroundingReview=%31','?g13GroundingReview=true','?g13GroundingReview=1&g13GroundingReview=1']) {
    assert.equal(g13GroundingReviewRequested(q),false);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MASTER_ASSET_CATALOG,
  TWOBED_FURNISHING_PLACEMENTS,
  LOWER_GF_CORE_REPLACEMENTS,
  LOWER_GF_EXTRA_PLACEMENTS,
  LOWER_GF_EXTERIOR_PLACEMENTS,
} from './furnishingManifest';
import { LOWER_GF_FURNITURE, northFacadeZ } from './lowerGfPlan';

test('single armchair matching 2-seater sofa is completely removed across all units', () => {
  assert.equal('armchair_accent' in MASTER_ASSET_CATALOG, false);
  assert.equal('armchair' in LOWER_GF_CORE_REPLACEMENTS, false);

  for (const furn of LOWER_GF_FURNITURE) {
    assert.notEqual(furn.id, 'g13_chair');
    assert.notEqual(furn.id, 'g11_chair');
    assert.notEqual(String(furn.kind), 'armchair');
  }

  for (const placement of [
    ...TWOBED_FURNISHING_PLACEMENTS,
    ...LOWER_GF_EXTRA_PLACEMENTS,
    ...LOWER_GF_EXTERIOR_PLACEMENTS,
  ]) {
    assert.notEqual(placement.id, 'tb_armchair');
    assert.notEqual(String(placement.assetKey), 'armchair_accent');
  }
});

test('2-seater sofas and wooden dining chairs remain intact across all units', () => {
  assert.ok('sofa_main' in MASTER_ASSET_CATALOG);
  assert.ok('dining_chair' in MASTER_ASSET_CATALOG);

  const lgfSofas = LOWER_GF_FURNITURE.filter((f) => f.kind === 'sofa');
  assert.equal(lgfSofas.length, 3);

  const lgfDiningSets = LOWER_GF_FURNITURE.filter((f) => f.kind === 'dining_set');
  assert.equal(lgfDiningSets.length, 3);

  const tbDiningChairs = TWOBED_FURNISHING_PLACEMENTS.filter(
    (p) => p.assetKey === 'dining_chair'
  );
  assert.equal(tbDiningChairs.length, 4);
});

test('G.11 wardrobe sits flush in NW corner and mirror clears both wardrobe and doorway stub', () => {
  const wardrobe = LOWER_GF_FURNITURE.find((f) => f.id === 'g11_wardrobe');
  const mirror = LOWER_GF_EXTRA_PLACEMENTS.find((p) => p.id === 'g11_bed_mirror');
  assert.ok(wardrobe);
  assert.ok(mirror);

  const p2Start = [3.5, northFacadeZ(3.5)] as const;
  const p2End = [5.15, 4.8] as const;
  const dx = p2End[0] - p2Start[0];
  const dz = p2End[1] - p2Start[1];
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;

  const along = (pos: readonly [number, number, number]) =>
    (pos[0] - p2Start[0]) * ux + (pos[2] - p2Start[1]) * uz;

  const wardrobeAlong = along(wardrobe.position);
  const mirrorAlong = along(mirror.position);
  const stubNorthFaceAlong = (-2.85 - p2Start[1]) / uz - 0.066;

  // Wardrobe (half-width ~0.50m) starts cleanly past corner (~0.14m)
  assert.ok(wardrobeAlong - 0.50 > 0.14, `wardrobe north edge clips corner: ${wardrobeAlong}`);
  // Mirror (half-width 0.28m) sits south of wardrobe without overlap and north of doorway stub
  assert.ok(mirrorAlong - 0.28 > wardrobeAlong + 0.50 + 0.15, 'mirror overlaps wardrobe');
  assert.ok(mirrorAlong + 0.28 < stubNorthFaceAlong - 0.25, 'mirror clips doorway stub');
});

// Read-only GLB normalization audit: rotated source donor X/Z extents, not
// surveyed installed furniture dimensions. Conservative box clearances (m).
test('typical fridge clears the original kitchen shell and shifted sofa', () => {
  const fridge = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_fridge_freezer')!;
  const sofa = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_sofa')!;
  assert.deepEqual(fridge.position, [3.27, 0, 1.10]);
  assert.deepEqual(sofa.position, [2.98, 0, -0.08]);
  assert.equal(fridge.rotY, -Math.PI / 2);
  assert.equal(sofa.rotY, -Math.PI / 2);
  const fridgeMinZ = fridge.position[2] - 0.634561 / 2;
  const fridgeMaxZ = fridge.position[2] + 0.634561 / 2;
  const fridgeMaxX = fridge.position[0] + 0.64 / 2;
  const sofaMaxZ = sofa.position[2] + 1.657261 / 2;
  assert.ok(fridgeMinZ - sofaMaxZ > 0.03);
  assert.ok(1.446 - fridgeMaxZ > 0.025); // peninsula quartz
  assert.ok(1.504 - fridgeMaxZ > 0.08); // continuous worktop
  assert.ok(3.607 - fridgeMaxX > 0.015); // wall skirting
});

test('typical stools retain intended footprint and height without peninsula overlap', () => {
  const stools = TWOBED_FURNISHING_PLACEMENTS.filter(p => p.assetKey === 'bar_stool');
  assert.equal(stools.length, 2);
  for (const s of stools) {
    assert.deepEqual(s.scale, [0.675, 1, 0.648]);
    assert.equal(s.position[2], 1.20);
    assert.ok(s.position[2] + 0.4195 / 2 < 1.446 - 0.035);
  }
  assert.ok(stools[1].position[0] - stools[0].position[0] - 0.4202 > .15);
});

test('typical Bedroom 2 bed, nightstand and lamp retain matched orientation and support', () => {
  const bed = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_bed2')!;
  const ns = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_bed2_ns_1')!;
  const lamp = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_bed2_lamp_1')!;
  assert.deepEqual(bed.position, [1.71, 0, -3.42]);
  assert.deepEqual(ns.position, [2.83, 0, -2.56]);
  assert.deepEqual(lamp.position, [2.83, .551, -2.56]);
  assert.equal(bed.rotY, -Math.PI / 2 - .18);
  assert.equal(ns.rotY, bed.rotY);
  assert.equal(lamp.rotY, ns.rotY);
});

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

test('hall and Bed1 art flush, floor furniture collidable, stools clear peninsula', () => {
  const hall = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_hall_art')!;
  const bed1 = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_bed1_art')!;
  assert.equal(hall.assetKey, 'wall_art_secondary');
  assert.equal(hall.position[0], 0.42);
  assert.equal(bed1.assetKey, 'wall_art_secondary');
  assert.equal(bed1.position[0], -3.42);
  for (const p of TWOBED_FURNISHING_PLACEMENTS.filter(p => p.position[1] === 0)) {
    assert.equal(p.collidable, true, `${p.id} must block Walk camera`);
  }
  for (const id of ['tb_bar_stool_0','tb_bar_stool_1']) {
    const stool = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === id)!;
    assert.ok(stool.position[2] + 0.22 < 1.446, `${id} intersects peninsula`);
  }
});

test('hall and Bed1 art are small, flush to real walls, no duplicate floating art', () => {
  const hall = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_hall_art')!;
  const bed1 = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_bed1_art')!;
  const console_ = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_hall_console')!;
  assert.equal(TWOBED_FURNISHING_PLACEMENTS.some(p => p.id === 'tb_bed1_art_2'), false);
  assert.deepEqual(hall.position, [0.42, 1.52, 3.45]);
  assert.deepEqual(hall.targetDimsOverride, [0.58, 0.72, 0.04]);
  assert.deepEqual(bed1.position, [-3.42, 1.52, -2.06]);
  assert.deepEqual(bed1.targetDimsOverride, [0.58, 0.72, 0.04]);
  assert.equal(console_.position[0], 0.24);
});

test('G.13 fridge present, collidable, core loading (HOLD 2026-12-24: missing in Golden shot was load race, never delete)', () => {
  const fridge = LOWER_GF_EXTRA_PLACEMENTS.find(p => p.id === 'g13_fridge_freezer');
  assert.ok(fridge, 'g13_fridge_freezer placement missing');
  assert.equal(fridge!.assetKey, 'fridge_freezer');
  assert.equal(fridge!.collidable, true);
  assert.deepEqual(fridge!.position, [-4.584, -0.7, 0.207]);
  assert.ok(MASTER_ASSET_CATALOG.fridge_freezer.url.endsWith('fridge-freezer.glb'));
});

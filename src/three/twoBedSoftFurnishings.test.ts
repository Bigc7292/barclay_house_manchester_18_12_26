import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { createTwoBedCushionGeometry, createTwoBedThrowGeometry, createTwoBedPlantFallback, hasCataloguePlantFoliage, hideExplicitTwoBedLegacyMeshes, isTypicalPlantVariant } from './twoBedSoftFurnishings';

const near = (a: number, b: number, tolerance = 1e-5) => assert.ok(Math.abs(a - b) < tolerance, `${a} not near ${b}`);

test('typical cushion is bounded, rounded, filled and smooth with finite normals', () => {
  const geo = createTwoBedCushionGeometry(0.4, 0.36, 0.13);
  const size = geo.boundingBox!.getSize(new THREE.Vector3());
  near(size.x, 0.4); near(size.y, 0.36); near(size.z, 0.13);
  const p = geo.getAttribute('position');
  const n = geo.getAttribute('normal');
  assert.ok(p.count > 500);
  for (let i = 0; i < p.count; i++) {
    assert.ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)));
    near(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)), 1, 0.001);
  }
  assert.ok(Array.from(n.array).filter((v) => Math.abs(v) > 0.1 && Math.abs(v) < 0.9).length > 500);
  geo.dispose();
});

for (const [key, dims] of [
  ['plant_floor_tall', [0.58, 1.25, 0.58]],
  ['plant_floor_medium', [0.56, 0.72, 0.54]],
  ['plant_shelf_small', [0.18, 0.26, 0.18]],
] as const) {
  test(`${key} is grounded, within its catalogue envelope, with curved stems and sculpted leaves`, () => {
    const plant = createTwoBedPlantFallback(key, dims);
    const box = new THREE.Box3().setFromObject(plant);
    const size = box.getSize(new THREE.Vector3());
    near(box.min.y, 0);
    assert.ok(size.x <= dims[0] && size.y <= dims[1] && size.z <= dims[2], JSON.stringify(size));
    assert.ok(size.y > dims[1] * 0.8, JSON.stringify(size));
    assert.deepEqual(plant.children.map((obj) => obj.name),
      ['CeramicPlanter', 'RecessedSoil', 'CurvedStems', 'SculptedBroadLeaves']);
    const leaf = plant.getObjectByName('SculptedBroadLeaves') as THREE.Mesh;
    const pos = leaf.geometry.getAttribute('position');
    assert.ok(pos.count > 800);
    assert.equal(leaf.geometry.getAttribute('color').count, pos.count);
    const index = leaf.geometry.getIndex()!;
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < index.count; i += 3) {
      for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(pos, index.getX(i + j));
      assert.ok(v[1].sub(v[0]).cross(v[2].sub(v[0])).lengthSq() > 1e-16);
    }
    assert.ok(plant.children.every((obj) => (obj as THREE.Mesh).castShadow));
    plant.traverse((obj) => {
      const mesh = obj as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      if (mesh.isMesh) { mesh.geometry.dispose(); mesh.material.dispose(); }
    });
  });
}

test('only catalogue foliage variants pass the model-swap gate, not fallback pots or procedural leaves', () => {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh();
  group.add(mesh);
  for (const name of ['PlanterBox', 'potted_plant_01_pot', 'SculptedBroadLeaves', 'potted_plant_04_dirt']) {
    mesh.name = name;
    assert.equal(hasCataloguePlantFoliage(group), false);
  }
  for (const name of ['potted_plant_01_leaves', 'potted_plant_02_leaves', 'potted_plant_04_plant']) {
    mesh.name = name;
    assert.equal(hasCataloguePlantFoliage(group), true);
  }
  assert.equal(isTypicalPlantVariant('plant_floor_tall'), true);
  assert.equal(isTypicalPlantVariant('sofa_main'), false);
  mesh.geometry.dispose();
  (mesh.material as THREE.Material).dispose();
});

test('only unique explicit legacy meshes are hidden under exact and sanitized GLTFLoader names', () => {
  const raw = new THREE.Mesh();
  const sanitized = new THREE.Mesh();
  const unrelated = new THREE.Mesh();
  const ambiguousRaw = new THREE.Mesh();
  const ambiguousSanitized = new THREE.Mesh();
  const duplicate1 = new THREE.Mesh();
  const duplicate2 = new THREE.Mesh();
  const nonMesh = new THREE.Group();
  const nodes = new Map<string, THREE.Object3D[]>([
    ['Plant_leaf.001', [raw]], ['Plant_leaf002', [sanitized]], ['Plant_leaf009', [unrelated]],
    ['Pillow.001', [ambiguousRaw]], ['Pillow001', [ambiguousSanitized]],
    ['Chair002', [duplicate1, duplicate2]], ['NonMesh', [nonMesh]],
  ]);
  hideExplicitTwoBedLegacyMeshes(nodes, ['Plant_leaf.001', 'Plant_leaf.002', 'Pillow.001', 'Chair.002', 'Missing', 'NonMesh']);
  assert.equal(raw.visible, false);
  assert.equal(sanitized.visible, false);
  for (const other of [unrelated, ambiguousRaw, ambiguousSanitized, duplicate1, duplicate2, nonMesh]) {
    assert.equal(other.visible, true);
  }
});

test('sofa throw is a continuous folded sheet extending from seat over front apron, not solid cubes', () => {
  const geo = createTwoBedThrowGeometry();
  const size = geo.boundingBox!.getSize(new THREE.Vector3());
  assert.ok(size.x > 0.37 && size.x < 0.40);
  assert.ok(size.y > 0.28 && size.y < 0.33);
  assert.ok(size.z > 0.32 && size.z < 0.36);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  assert.equal(uv.count, pos.count);
  assert.equal(pos.count, 627);
  assert.equal(geo.getIndex()!.count, 32 * 18 * 6);
  const n = geo.getAttribute('normal');
  for (let i = 0; i < n.count; i++) near(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)), 1, 0.001);
  geo.dispose();
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as THREE from 'three';
import { MASTER_ASSET_CATALOG, TWOBED_FURNISHING_PLACEMENTS } from '../data/furnishingManifest';
import { createTwoBedCushionGeometry, createTwoBedThrowGeometry, isMeasuredTwoBedSofa, isTwoBedSoftRecoveryRequested, TWO_BED_MEASURED_CUSHIONS, TWO_BED_MEASURED_SOFA_DECOR_Y, TWO_BED_MEASURED_THROW_X, createTwoBedPlantFallback, hasCataloguePlantFoliage, hideExplicitTwoBedLegacyMeshes, isTypicalPlantVariant } from './twoBedSoftFurnishings';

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


test('measured soft recovery is opt-in only and refuses unknown or unloaded donors', () => {
  assert.equal(isTwoBedSoftRecoveryRequested(''), false);
  assert.equal(isTwoBedSoftRecoveryRequested('?twoBedSoftRecovery=0'), false);
  assert.equal(isTwoBedSoftRecoveryRequested('?twoBedSoftRecovery=1&twoBedSoftRecovery=0'), false);
  assert.equal(isTwoBedSoftRecoveryRequested('?space=interior&twoBedSoftRecovery=1'), true);
  const donor = new THREE.Group();
  const fitted = new THREE.Vector3(1.65726, 0.84, 0.69394);
  assert.equal(isMeasuredTwoBedSofa(donor, fitted), false);
  const sofaMesh = new THREE.Mesh();
  sofaMesh.name = 'Sofa_01';
  donor.add(sofaMesh);
  assert.equal(isMeasuredTwoBedSofa(donor, fitted), true);
  assert.equal(isMeasuredTwoBedSofa(donor, new THREE.Vector3(1.92, 0.84, 0.84)), false);
  sofaMesh.name = 'Alternate_sofa';
  assert.equal(isMeasuredTwoBedSofa(donor, fitted), false);
  sofaMesh.geometry.dispose();
  (sofaMesh.material as THREE.Material).dispose();
});

test('candidate upholstery fits the actual unchanged Sofa_01 donor positions, not the target envelope', () => {
  const asset = MASTER_ASSET_CATALOG.sofa_main;
  const placement = TWOBED_FURNISHING_PLACEMENTS.find(p => p.id === 'tb_sofa')!;
  assert.equal(placement.assetKey, 'sofa_main');
  assert.deepEqual(placement.position, [2.98, 0, -0.08]);
  assert.equal(placement.rotY, -Math.PI / 2);
  assert.equal(placement.scale, undefined);
  assert.equal(asset.yawOffsetRad, 0);
  assert.equal(asset.fitMode, 'uniform_box');
  assert.equal(asset.anchorMode, 'bottom_center');
  const path = join('public', asset.url!);
  const doc = JSON.parse(readFileSync(path, 'utf8'));
  assert.deepEqual(doc.nodes, [{ mesh: 0, name: 'Sofa_01' }]);
  const primitive = doc.meshes[0].primitives[0];
  const position = doc.accessors[primitive.attributes.POSITION];
  const faces = doc.accessors[primitive.indices];
  assert.equal(position.componentType, 5126);
  assert.equal(position.type, 'VEC3');
  assert.equal(faces.componentType, 5123);
  assert.equal(faces.type, 'SCALAR');
  const posView = doc.bufferViews[position.bufferView];
  const faceView = doc.bufferViews[faces.bufferView];
  assert.equal(posView.byteStride, undefined);
  assert.equal(faceView.byteStride, undefined);
  assert.equal(posView.buffer, faceView.buffer);
  const bytes = readFileSync(join(dirname(path), doc.buffers[posView.buffer].uri));
  const coords = new Float32Array(position.count * 3);
  const indices = new Uint16Array(faces.count);
  for (let i = 0; i < coords.length; i++) coords[i] = bytes.readFloatLE((posView.byteOffset ?? 0) + (position.byteOffset ?? 0) + i * 4);
  for (let i = 0; i < indices.length; i++) indices[i] = bytes.readUInt16LE((faceView.byteOffset ?? 0) + (faces.byteOffset ?? 0) + i * 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(coords, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new THREE.Vector3());
  const [tw, th, td] = placement.targetDimsOverride ?? asset.targetDimsM;
  const k = Math.min(tw / size.x, th / size.y, td / size.z);
  geometry.scale(k, k, k);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const center = box.getCenter(new THREE.Vector3());
  const fittedSize = box.getSize(new THREE.Vector3());
  geometry.translate(-center.x, -box.min.y, -center.z);
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const sofa = new THREE.Mesh(geometry, material);
  sofa.name = 'Sofa_01';
  sofa.updateMatrixWorld(true);
  assert.ok(isMeasuredTwoBedSofa(sofa, fittedSize));
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const backwards = new THREE.Vector3(0, 0, -1);
  const fromTop = (v: THREE.Vector3) => {
    ray.set(new THREE.Vector3(v.x, 2, v.z), down);
    return ray.intersectObject(sofa)[0]?.point;
  };
  const fromFront = (v: THREE.Vector3) => {
    ray.set(new THREE.Vector3(v.x, v.y, 2), backwards);
    return ray.intersectObject(sofa)[0]?.point;
  };
  const cushion = createTwoBedCushionGeometry(0.4, 0.36, 0.13);
  let minCushion = Infinity;
  let cushionVertices = 0;
  for (const c of TWO_BED_MEASURED_CUSHIONS) {
    const rot = new THREE.Euler(c.rx, c.ry, 0);
    const p = cushion.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i).applyEuler(rot);
      v.add(new THREE.Vector3(c.x, TWO_BED_MEASURED_SOFA_DECOR_Y + c.y, c.z));
      const hit = fromTop(v);
      assert.ok(hit, 'cushion outside donor projection');
      assert.ok(v.y >= hit.y - 0.008, 'cushion penetrates donor by >8 mm');
      minCushion = Math.min(minCushion, v.y - hit.y);
      cushionVertices++;
    }
  }
  assert.equal(cushionVertices, 3075);
  const cloth = createTwoBedThrowGeometry();
  const p = cloth.getAttribute('position');
  let top = 0, front = 0, hem = 0;
  let minTop = Infinity, minFront = Infinity;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    v.add(new THREE.Vector3(TWO_BED_MEASURED_THROW_X, TWO_BED_MEASURED_SOFA_DECOR_Y, 0));
    const row = Math.floor(i / 19);
    if (row < 16) {
      const hit = fromTop(v);
      assert.ok(hit, 'cloth top outside donor projection');
      const gap = v.y - hit.y;
      minTop = Math.min(minTop, gap);
      assert.ok(gap > 0, 'cloth clips through seat');
      top++;
    } else {
      const hit = fromFront(v);
      if (!hit) {
        assert.ok(row >= 31, 'unexpected unsupported portion of drape, above hem');
        hem++;
      } else {
        const gap = v.z - hit.z;
        minFront = Math.min(minFront, gap);
        assert.ok(gap > 0, 'cloth clips through apron');
        front++;
      }
    }
  }
  assert.deepEqual([top, front, hem], [304, 304, 19]);
  console.log('Measured sofa upholstery: cushion min gap', minCushion, 'cloth top min gap', minTop, 'front min gap', minFront);
  cushion.dispose();
  cloth.dispose();
  geometry.dispose();
  material.dispose();
});

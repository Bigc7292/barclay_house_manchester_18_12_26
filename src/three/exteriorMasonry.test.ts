import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, Texture } from 'three';
import {
  captureExteriorMasonry, exteriorMasonryKind, roofSlabPlantNoon,
  setExteriorMasonryTime, wallMultipliers,
} from './exteriorMasonry';

const build = (names: string[]) => {
  const group = new Group();
  const geometry = new BoxGeometry();
  const base = new Color(0.68, 0.61, 0.57);
  const materials = names.map(name => new MeshStandardMaterial({
    name, color: base.clone(), map: new Texture(), roughness: 0.78,
  }));
  group.add(new Mesh(geometry, materials));
  return { group, materials, base };
};
const shaderOf = (material: MeshStandardMaterial) => {
  const shader = {
    uniforms: {} as Record<string, { value: { x: number; y: number } }>,
    vertexShader: '#include <project_vertex>',
    fragmentShader: '#include <color_fragment>',
  };
  material.onBeforeCompile(
    shader as Parameters<MeshStandardMaterial['onBeforeCompile']>[0],
    {} as Parameters<MeshStandardMaterial['onBeforeCompile']>[1]);
  return shader;
};

test('front stone/faience materials and scales are preserved exactly', () => {
  const front = ['MAT_Facade_Limestone', 'MAT_Arch_Rustication', 'Portland_stone.001',
    'Portland stone carved entrance relief', 'Burmantofts_white_glazed_faience.001',
    'Dressed stone courses.001', 'F04 carved faience'];
  const { group, materials, base } = build([...front, 'Glass_dark', 'MAT_Mullions_DarkSteel']);
  const captured = captureExteriorMasonry(group);
  assert.equal(captured.size, 7);
  const scales = { morning: [0.37, 0.41], noon: [0.31, 0.35], golden: [0.35, 0.39], night: [1, 1] } as const;
  for (const [time, [limestone, faience]] of Object.entries(scales)) {
    setExteriorMasonryTime(captured, time as keyof typeof scales);
    assert.equal(materials[0].color.r, base.r * limestone, time);
    assert.equal(materials[4].color.r, base.r * faience, time);
    for (const material of materials.slice(7)) assert.ok(material.color.equals(base), time);
  }
});

test('non-front wall multipliers match the whitewalls2 contract', () => {
  assert.deepEqual(wallMultipliers.concrete, { upper: [0.530, 0.462, 0.372], lower: [0.537, 0.469, 0.380] });
  assert.deepEqual(wallMultipliers.westConcrete, { upper: [0.880, 0.855, 0.790], lower: [0.890, 0.865, 0.800] });
  assert.deepEqual(wallMultipliers.canal, { upper: [0.555, 0.462, 0.390], lower: [0.567, 0.479, 0.402] });
  assert.deepEqual(wallMultipliers.rear, { upper: [0.558, 0.464, 0.393], lower: [0.570, 0.481, 0.405] });
  assert.deepEqual(wallMultipliers.sillTrim.upper, [0.390, 0.370, 0.350]);
  assert.deepEqual(wallMultipliers.reveal.upper, [0.348, 0.327, 0.308]);
  // Neutralised warmth and small west upper/lower gap in multiplier space.
  for (const { upper, lower } of Object.values(wallMultipliers)) {
    assert.ok(upper[0] - upper[2] <= 0.17 && lower[0] - lower[2] <= 0.17);
    assert.ok(Math.abs(upper[0] - lower[0]) <= 0.02);
  }
  const kinds: Record<string, string> = {
    'Concrete_block': 'concrete', 'Concrete_block.001': 'concrete',
    'West concrete': 'westConcrete', 'Concrete_block.001 - west': 'westConcrete',
    'MAT_Canal_Render': 'canal', 'Rear review E9 wall': 'rear', 'Rear review E10 wall': 'rear',
    'Inferred painted masonry reveal': 'reveal', 'Inferred aged sill stone': 'sillTrim',
    'Inferred limestone return trim': 'sillTrim', 'Rear review E9 sill': 'sillTrim',
    'Roof.001': 'roof', 'Floor_slab.001': 'slab', 'Enclosure - dark ribbed finish': 'plant',
  };
  for (const [name, kind] of Object.entries(kinds)) assert.equal(exteriorMasonryKind(name), kind, name);
  for (const name of ['Glass_dark', 'Rear review E9 glass', 'Rear review E9 frame', 'Entrance plaster within recess'])
    assert.equal(exteriorMasonryKind(name), undefined, name);
});

test('wall shader blends by height, gains x1.30 at back capped, scales by front TOD ratio', () => {
  const { group, materials } = build(['Concrete_block.001', 'MAT_Canal_Render']);
  const captured = captureExteriorMasonry(group);
  for (const material of materials) assert.ok(material.color.equals(new Color(1, 1, 1)));
  const shader = shaderOf(materials[0]);
  assert.match(shader.fragmentShader, /smoothstep\(5\.5, 6\.1, vWallPos\.y\)/);
  assert.match(shader.fragmentShader, /vec3\(0.537000,0.469000,0.380000\), vec3\(0.530000,0.462000,0.372000\)/);
  assert.match(shader.fragmentShader, /mix\(1\.0, 1\.30, wallBack\)/);
  assert.match(shader.fragmentShader, /min\(wallMult, vec3\(1\.0\)\)/);
  const ratios = {
    morning: [0.37 / 0.31, 0.41 / 0.35], noon: [1, 1],
    golden: [0.35 / 0.31, 0.39 / 0.35], night: [1 / 0.31, 1 / 0.35],
  } as const;
  for (const [time, [lower, upper]] of Object.entries(ratios)) {
    setExteriorMasonryTime(captured, time as keyof typeof ratios);
    assert.equal(shader.uniforms.wallTodRatio.value.x, lower, time);
    assert.equal(shader.uniforms.wallTodRatio.value.y, upper, time);
  }
});

test('roof, terrace slab and plant are warm, darker than walls, TOD-scaled and capped', () => {
  const { group, materials } = build(['Roof.001', 'Floor_slab.001', 'Enclosure - dark ribbed finish']);
  const captured = captureExteriorMasonry(group);
  setExteriorMasonryTime(captured, 'noon');
  const noon = [roofSlabPlantNoon.roof, roofSlabPlantNoon.slab, roofSlabPlantNoon.plant];
  materials.forEach((material, i) => {
    assert.deepEqual([material.color.r, material.color.g, material.color.b], [...noon[i]]);
    assert.ok(material.color.r > material.color.g && material.color.g > material.color.b, 'warm');
    // Roof/plant multipliers are darker than the Noon upper-wall albedo
    // (0.216,0.193,0.154); slab is 55%-from-rollback absolute diffuse.
    assert.ok(material.color.r <= 0.31);
  });
  assert.ok(materials[2].color.r < materials[1].color.r, 'plant recessive vs slab');
  setExteriorMasonryTime(captured, 'night');
  materials.forEach((material, i) => {
    assert.ok(Math.abs(material.color.r - Math.min(1, noon[i][0] / 0.35)) < 1e-12);
    assert.ok(material.color.r <= 1);
  });
});

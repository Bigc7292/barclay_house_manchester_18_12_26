import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, Texture } from 'three';
import { captureExteriorMasonry, setExteriorMasonryTime } from './exteriorMasonry';

test('daylight only softens exterior stone and faience, with exact Night restoration', () => {
  const mesh = new Group();
  const geometry = new BoxGeometry();
  const originals = ['MAT_Facade_Limestone', 'MAT_Arch_Rustication', 'Portland_stone.001',
    'Portland stone carved entrance relief', 'Burmantofts_white_glazed_faience.001',
    'Dressed stone courses.001', 'F04 carved faience',
    'MAT_Canal_Render', 'Concrete_block', 'Concrete_block.001', 'Inferred painted masonry reveal', 'Floor_slab.001', 'Glass_dark', 'MAT_Mullions_DarkSteel', 'Roof.001', 'BH_Joint_Cavity_Test'];
  const albedo = new Texture();
  const normal = new Texture();
  const base = new Color(0.68, 0.61, 0.57);
  const materials = originals.map(name => new MeshStandardMaterial({
    name, color: base.clone(), map: albedo, normalMap: normal, roughness: 0.78,
  }));
  mesh.add(new Mesh(geometry, materials));
  mesh.add(new Mesh(geometry, materials[0]));
  const captured = captureExteriorMasonry(mesh);
  assert.equal(captured.size, 12);
  const samples = new Set<number>();
  for (const time of ['morning', 'noon', 'golden'] as const) {
    setExteriorMasonryTime(captured, time);
    samples.add(materials[0].color.r);
    for (const material of materials.slice(0, 12)) {
      assert.ok(material.color.r < base.r && material.color.r > base.r * 0.25);
      assert.equal(material.map, albedo);
      assert.equal(material.normalMap, normal);
      assert.equal(material.roughness, 0.78);
    }
    for (const material of materials.slice(12)) assert.ok(material.color.equals(base));
  }
  assert.equal(samples.size, 3);
  setExteriorMasonryTime(captured, 'noon');
  setExteriorMasonryTime(captured, 'noon');
  assert.equal(materials[0].color.r, base.r * 0.31);
  assert.equal(materials[4].color.r, base.r * 0.35);
  // Canal render: separate darker/warmer tint than side/rear render.
  assert.equal(materials[7].color.r, base.r * 0.48);
  assert.equal(materials[7].color.g, base.g * 0.45);
  assert.equal(materials[7].color.b, base.b * 0.36);
  // Terrace slab: darker warm stone-grey so top face does not read white.
  assert.equal(materials[11].color.r, base.r * 0.36);
  assert.equal(materials[11].color.g, base.g * 0.34);
  assert.equal(materials[11].color.b, base.b * 0.29);
  // Render walls: warm stone-grey tint only, texture/roughness preserved.
  for (const material of materials.slice(8, 11)) {
    assert.equal(material.color.r, base.r * 0.56);
    assert.equal(material.color.g, base.g * 0.53);
    assert.equal(material.color.b, base.b * 0.46);
  }
  setExteriorMasonryTime(captured, 'night');
  // Stone/faience restore at Night; render/canal keep warm tint (no white flash).
  for (const material of materials.slice(0, 7)) assert.ok(material.color.equals(base));
  assert.equal(materials[8].color.r, base.r * 0.56);
});

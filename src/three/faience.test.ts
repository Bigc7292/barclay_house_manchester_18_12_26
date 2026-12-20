import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {refurbish} from './refurbishment';

test('both heritage ceramic finishes retain their maps and leave limestone unchanged', () => {
  const glb = readFileSync('public/barclay-heritage.glb');
  const spec = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const group = new T.Group();
  const normalMap = new T.Texture();
  const surfaces: T.MeshStandardMaterial[] = [];
  for (const {name} of spec.materials) {
    if (!/^(Burmantofts|Portland_stone)/.test(name)) continue;
    const mat = new T.MeshStandardMaterial({name, normalMap, roughness: 0.92});
    mat.normalScale.setScalar(0.28);
    surfaces.push(mat);
    group.add(new T.Mesh(new T.BoxGeometry(), mat));
  }
  assert.equal(surfaces.filter(m => m.name.startsWith('Burmantofts')).length, 2);
  assert.ok(surfaces.some(m => m.name.startsWith('Portland_stone')));
  refurbish(group);
  refurbish(group);
  for (const mat of surfaces) {
    const ceramic = mat.name.startsWith('Burmantofts');
    assert.equal(mat.roughness, ceramic ? 0.59 : 0.92);
    assert.deepEqual(mat.normalScale.toArray(), ceramic ? [0.11, 0.11] : [0.28, 0.28]);
    assert.equal(mat.normalMap, normalMap);
    assert.equal(mat.metalness, 0);
  }
});

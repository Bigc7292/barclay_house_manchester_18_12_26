import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createG13KitchenMaps, G13_SPLASHBACK, kitchenMetricUv } from './g13KitchenFinishes';

test('G13 finishes use correctly tagged mipmapped deterministic PBR maps', () => {
  for (const finish of ['carcass', 'door', 'splashback'] as const) {
    const a = createG13KitchenMaps(finish, true, 8);
    const b = createG13KitchenMaps(finish, true, 8);
    for (const key of ['albedo', 'normal', 'roughness'] as const) {
      assert.equal(a[key].image.width, 512);
      assert.equal(a[key].image.height, 512);
      assert.equal(a[key].colorSpace, key === 'albedo' ? THREE.SRGBColorSpace : THREE.NoColorSpace);
      assert.equal(a[key].generateMipmaps, true);
      assert.equal(a[key].anisotropy, 1);
      assert.deepEqual(a[key].image.data, b[key].image.data);
      a[key].dispose(); b[key].dispose();
    }
  }
  const desktop = createG13KitchenMaps('door', false, 8);
  assert.equal(desktop.albedo.image.width, 1024);
  assert.equal(desktop.albedo.anisotropy, 4);
  Object.values(desktop).forEach(t => t.dispose());
});

test('metric UV projection leaves source untouched and preserves positions per triangle', () => {
  const source = new THREE.BoxGeometry(0.43, 0.74, 0.022);
  const before = Array.from(source.getAttribute('uv').array);
  const expected = source.toNonIndexed();
  const mapped = kitchenMetricUv(source);
  assert.deepEqual(Array.from(mapped.getAttribute('position').array), Array.from(expected.getAttribute('position').array));
  assert.deepEqual(Array.from(source.getAttribute('uv').array), before);
  assert.ok(mapped.getAttribute('uv').array.some(v => v < 0));
  const u = mapped.getAttribute('uv');
  for (let i=0;i<u.count;i+=3) {
    const area = (u.getX(i+1)-u.getX(i))*(u.getY(i+2)-u.getY(i))-(u.getY(i+1)-u.getY(i))*(u.getX(i+2)-u.getX(i));
    assert.ok(Math.abs(area)>0.000001);
  }
  source.dispose(); expected.dispose(); mapped.dispose();
});

test('proposed splashback clearances preserve existing upstand/upper cabinet and wall', () => {
  assert.ok(G13_SPLASHBACK.bottom > 0.990);
  assert.ok(G13_SPLASHBACK.top < 1.440);
  assert.ok(G13_SPLASHBACK.backZ > -0.340);
  assert.ok(G13_SPLASHBACK.backZ + G13_SPLASHBACK.depth < -0.325);
});

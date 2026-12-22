import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { assertNativeAsset, nativeMapsProjectAsset, nativeProjectAsset, preflightNativeAsset } from './nativeReplacement';

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const original = readFileSync('public' + nativeProjectAsset);
const derivative = readFileSync('public' + nativeMapsProjectAsset);
const split = (bytes: Buffer) => {
  const end = 20 + bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.subarray(20, end).toString('utf8')), bin: bytes.subarray(end) };
};

test('native Maps default reuses the exact reviewed four-carving AB; all non-target JSON and BIN unchanged', () => {
  assert.equal(sha(original), 'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80');
  assert.equal(sha(derivative), 'e8afb5c64ce036c2329dc441376f836ac1d7a696f94a541e6389e16399e72372');
  assertNativeAsset(Uint8Array.from(derivative).buffer);
  const {json: before, bin: oldBin} = split(original);
  const {json: after, bin: newBin} = split(derivative);
  assert.ok(oldBin.equals(newBin));
  const changed = structuredClone(before.materials[17]);
  assert.equal(changed.name, 'Portland_stone.002');
  const adjacent = before.materials[0].pbrMetallicRoughness;
  changed.pbrMetallicRoughness.baseColorTexture.index = adjacent.baseColorTexture.index;
  changed.pbrMetallicRoughness.metallicRoughnessTexture.index = adjacent.metallicRoughnessTexture.index;
  delete changed.normalTexture;
  assert.deepEqual(after.materials[17], changed);
  const owners: string[] = [];
  for (const [index, mesh] of before.meshes.entries()) {
    for (const p of mesh.primitives) {
      if (p.material !== 17) continue;
      const nodes = before.nodes.filter((n: {mesh?: number}) => n.mesh === index);
      assert.equal(nodes.length, 1);
      owners.push(nodes[0].name);
    }
  }
  assert.deepEqual(owners.sort(), ['EntranceLionMask_left','EntranceLionMask_right','HERO_end_RB_cartouche_left','HERO_end_RB_cartouche_right']);
  after.materials[17] = before.materials[17];
  assert.deepEqual(after, before);
});

test('reviewed native default satisfies bounded same-URL 206 preflight', async t => {
  const url = 'https://example.test' + nativeMapsProjectAsset;
  const response = new Response(Uint8Array.from(derivative.subarray(0, 131072)), {
    status: 206,
    headers: {'Content-Range': 'bytes 0-131071/' + derivative.length},
  });
  const request = t.mock.method(globalThis, 'fetch', async () => response);
  const signal = new AbortController().signal;
  await preflightNativeAsset(url, signal);
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(request.mock.calls[0].arguments, [url, {signal, headers: {Range: 'bytes=0-131071'}}]);
});

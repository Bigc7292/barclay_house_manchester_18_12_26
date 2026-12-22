import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

// Exact native renderer AB variant verified in fc1f854. This writes only a
// generated sibling; the legacy asset and every geometry/image byte stay put.
const input = 'public/hybrid/project-side-rear-geometry-v4.glb';
const output = 'public/hybrid/native-carving-review/v4-AB-alias-no-normal.glb';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const source = fs.readFileSync(input);
const expected = 'e8afb5c64ce036c2329dc441376f836ac1d7a696f94a541e6389e16399e72372';
assert.equal(sha(source), 'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80');
const end = 20 + source.readUInt32LE(12);
const json = JSON.parse(source.subarray(20, end));
const target = json.materials[17];
const adjacent = json.materials[0];
assert.equal(target.name, 'Portland_stone.002');
assert.equal(adjacent.name, 'Portland_stone.001');
target.pbrMetallicRoughness.baseColorTexture.index = adjacent.pbrMetallicRoughness.baseColorTexture.index;
target.pbrMetallicRoughness.metallicRoughnessTexture.index = adjacent.pbrMetallicRoughness.metallicRoughnessTexture.index;
delete target.normalTexture;
const meta = Buffer.from(JSON.stringify(json), 'utf8');
const aligned = Buffer.concat([meta, Buffer.alloc((4 - meta.length % 4) % 4, 32)]);
const header = Buffer.from(source.subarray(0, 20));
const native = Buffer.concat([header, aligned, source.subarray(end)]);
native.writeUInt32LE(native.length, 8);
native.writeUInt32LE(aligned.length, 12);
assert.equal(sha(native), expected, 'Renderer derivative differs from reviewed hosted AB bytes');
fs.mkdirSync('public/hybrid/native-carving-review', { recursive: true });
if (fs.existsSync(output)) {
  assert.equal(sha(fs.readFileSync(output)), expected, 'Preserve unexpected local output; use a fresh build directory');
} else {
  fs.writeFileSync(output, native, { flag: 'wx' });
}

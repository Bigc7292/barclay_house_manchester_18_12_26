import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const proof=read('docs/canonical-geometry-v2-pack-manifest.json'), contract=read('docs/canonical-geometry-v2-manifest.json');
const manifest=read('src/three/externalGeometryV2Manifest.json'), seed=read('src/three/reviewTextureSpeedV2Manifest.json');
assert.equal(hash(fs.readFileSync('docs/canonical-geometry-v2-manifest.json','utf8').replace(/\r\n/g,'\n')),proof.manifestSha256);
assert.equal(hash(fs.readFileSync('src/three/externalGeometryV2Manifest.json','utf8').replace(/\r\n/g,'\n')),proof.reviewManifestSha256);
assert.deepEqual(contract.addOrder,manifest.add);
assert.equal(proof.geometrySnapshotExact,true);assert.equal(proof.triangleCount,154255);assert.equal(proof.degenerateLocalFaces.length,0);
assert.equal(manifest.add.length,7);assert.equal(seed.assets.length,4);assert.equal(Object.keys(seed.shared).length,9);
assert.equal(manifest.add.filter(x=>x.url.includes('upper-registration-e1')).length,1);
const native=fs.readFileSync('public/hybrid/canonical-review/native-scene-v2-packed.glb');assert.equal(hash(native),proof.native.sha256);assert.equal(native.length,22419144);assert.equal(native.readUInt32LE(8),native.length);assert.ok(native.readUInt32LE(12)+28<=196608);
const doc=JSON.parse(native.subarray(20,20+native.readUInt32LE(12)).toString());assert.ok(!doc.extensionsUsed?.length&&!doc.extensionsRequired?.length);assert.ok(![...doc.buffers,...doc.images].some(x=>x.uri));
for(const x of manifest.add){const b=fs.readFileSync('public'+x.url);assert.equal(hash(b),x.sha256);assert.equal(b.length,x.bytes);}
for(const x of seed.assets){assert.deepEqual(manifest.add.find(a=>a.url===x.original.url),x.original);const b=fs.readFileSync('public'+x.derivative.url);assert.equal(hash(b),x.derivative.sha256);assert.equal(b.length,x.derivative.bytes);}
for(const [f,h] of Object.entries(contract.protected))assert.equal(hash(fs.readFileSync('public/'+f)),h);
console.log('PASS geometry v2 joined manifest, seed, native, five locks');

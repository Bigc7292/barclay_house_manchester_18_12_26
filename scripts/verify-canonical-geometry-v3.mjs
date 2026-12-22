import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const proof=read('docs/canonical-geometry-v3-pack-manifest.json'), contract=read('docs/canonical-geometry-v3-manifest.json');
const manifest=read('src/three/externalGeometryV3Manifest.json'), seed=read('src/three/reviewTextureSpeedV3Manifest.json');
assert.equal(hash(fs.readFileSync('docs/canonical-geometry-v3-manifest.json','utf8').replace(/\r\n/g,'\n')),proof.manifestSha256);
assert.equal(hash(fs.readFileSync('src/three/externalGeometryV3Manifest.json','utf8').replace(/\r\n/g,'\n')),proof.reviewManifestSha256);
assert.deepEqual(contract.addOrder,manifest.add);
assert.equal(proof.geometrySnapshotExact,true);assert.equal(proof.triangleCount,155053);assert.equal(proof.degenerateLocalFaces.length,0);
assert.equal(manifest.add.length,7);assert.equal(seed.assets.length,4);assert.equal(Object.keys(seed.shared).length,9);
assert.equal(manifest.add.filter(x=>x.url.includes('upper-registration-e1')).length,1);
const native=fs.readFileSync('public/hybrid/canonical-review/native-scene-v3-packed.glb');assert.equal(hash(native),proof.native.sha256);assert.equal(native.length,22511836);assert.equal(native.readUInt32LE(8),native.length);assert.ok(native.readUInt32LE(12)+28<=196608);
assert.equal(proof.native.sha256,'6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03');
assert.equal(proof.canonical.sha256,'2294eba293428d53a0fcfda6ba55e71042427121d2bc89bb14b173675efdc886');
assert.deepEqual(proof.geometryV3Ownership.map(x=>[x.mesh,x.primitive,x.ordinals??x.triangles,x.netTriangles]),[[49,0,[2,3,8,9],192],[44,0,[2,3],606]]);
assert.equal(hash(fs.readFileSync('docs/canonical-geometry-v3-snapshot.json','utf8').replace(/\r\n/g,'\n')),proof.fullParitySha256);
const doc=JSON.parse(native.subarray(20,20+native.readUInt32LE(12)).toString());assert.ok(!doc.extensionsUsed?.length&&!doc.extensionsRequired?.length);assert.ok(![...doc.buffers,...doc.images].some(x=>x.uri));
for(const x of manifest.add){const b=fs.readFileSync('public'+x.url);assert.equal(hash(b),x.sha256);assert.equal(b.length,x.bytes);}
for(const x of seed.assets){assert.deepEqual(manifest.add.find(a=>a.url===x.original.url),x.original);const b=fs.readFileSync('public'+x.derivative.url);assert.equal(hash(b),x.derivative.sha256);assert.equal(b.length,x.derivative.bytes);}
for(const [f,h] of Object.entries(contract.protected))assert.equal(hash(fs.readFileSync('public/'+f)),h);
console.log('PASS geometry v3 joined manifest, seed, native, five locks');

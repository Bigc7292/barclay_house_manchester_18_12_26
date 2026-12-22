import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import old from './externalFirstManifest.json';
import v2 from './externalGeometryV2Manifest.json';
import speed from './reviewTextureSpeedV2Manifest.json';
import {compactReviewManifest,verifiedCanonicalSlices} from './reviewTextureSpeed';
import {filteredIndices} from './externalFirstReview';
import {canonicalNativeAssetForSearch} from '../utils/nativeReplacement';
test('joined candidate front mask union, single E1 derivative and preserved old overlay order',()=>{
 const oldMasks=old.canonicalMasks.filter(x=>x.mesh===6), newMasks=v2.canonicalMasks.filter(x=>x.mesh===6);
 assert.deepEqual(newMasks.map(x=>[x.primitive,x.expectedTriangles,x.triangles.length]),[[0,12,12],[1,1164,684]]);
 for(const x of oldMasks)assert.ok(x.triangles.every(i=>newMasks.find(n=>n.primitive===x.primitive)!.triangles.includes(i)));
 const a=filteredIndices(Uint32Array.from({length:36},(_,i)=>i),newMasks[0]);assert.equal(a.length,0);
 assert.deepEqual(old.canonicalMasks.filter(x=>x.mesh!==6),v2.canonicalMasks.filter(x=>x.mesh!==6));
 assert.deepEqual(old.overlayMasks,v2.overlayMasks);
 assert.equal(v2.add.filter(x=>x.url.includes('upper-registration-e1')).length,1);
 assert.equal(v2.add[0].sha256,old.add[0].sha256);
 assert.equal(v2.add.length,7);
});
test('joined candidate seeded source and original rollback route are consistent',async()=>{
 const packed=compactReviewManifest(v2,speed);
 assert.equal(packed.add.filter(x=>x.url.startsWith('/review-speed/')).length,4);
 assert.equal(packed.add.length,7);
 assert.equal((await verifiedCanonicalSlices(Uint8Array.from(fs.readFileSync('public/stage/plain.glb')).buffer,speed)).length,9);
 assert.equal(canonicalNativeAssetForSearch('').path,'/hybrid/canonical-review/native-scene-v2-packed.glb');
 assert.equal(canonicalNativeAssetForSearch('?canonicalOriginal=1').path,'/hybrid/project-side-rear-geometry-v4.glb');
});
